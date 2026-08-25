"""Deterministic ingredient-lot generation.

Modifier order is a versioned contract:

1. region
2. season
3. supplier
4. grade
5. bounded lot variation

Every draw is keyed by semantic identity rather than iteration position. Reordering
YAML files, compound records, profiles, or mapping keys therefore cannot reroll a
lot. Generated values are facts that future save files will store directly.
"""
from __future__ import annotations

import hashlib
import json
from typing import Any

LOT_GENERATOR_VERSION = "0.1.0"
MODIFIER_ORDER = ("region", "season", "supplier", "grade", "lot_variation")


class LotGenerationError(ValueError):
    """Raised when a lot request or ingredient definition is invalid."""


def _round(value: float) -> float:
    return round(float(value), 8)


def _unit_draw(seed: int, *key: str) -> float:
    payload = json.dumps(
        [LOT_GENERATOR_VERSION, seed, *key],
        ensure_ascii=True,
        separators=(",", ":"),
    ).encode("utf-8")
    raw = hashlib.sha256(payload).digest()[:8]
    return int.from_bytes(raw, "big") / float(1 << 64)


def _draw(value_range: dict[str, Any], seed: int, *key: str) -> float:
    minimum = float(value_range["minimum"])
    maximum = float(value_range["maximum"])
    if minimum > maximum:
        raise LotGenerationError(f"reversed range at {'.'.join(key)}")
    return minimum + (maximum - minimum) * _unit_draw(seed, *key)


def _selected_profiles(
    ingredient: dict[str, Any],
    *,
    region_id: str,
    season_id: str,
    supplier_id: str,
    grade_id: str,
) -> list[tuple[str, str, dict[str, Any]]]:
    profiles = ingredient.get("variation_profiles", {})
    selections = (
        ("region", "regions", region_id),
        ("season", "seasons", season_id),
        ("supplier", "suppliers", supplier_id),
        ("grade", "grades", grade_id),
    )
    selected: list[tuple[str, str, dict[str, Any]]] = []
    for kind, group_name, profile_id in selections:
        group = profiles.get(group_name, {})
        if profile_id not in group:
            raise LotGenerationError(
                f'ingredient {ingredient.get("id", "<missing-id>")} has no {kind} profile {profile_id}'
            )
        selected.append((kind, profile_id, group[profile_id]))
    if "lot_variation" not in profiles:
        raise LotGenerationError(
            f'ingredient {ingredient.get("id", "<missing-id>")} has no lot_variation profile'
        )
    selected.append(("lot_variation", "lot_variation", profiles["lot_variation"]))
    return selected


def resolve_lot_bounds(
    ingredient: dict[str, Any],
    *,
    region_id: str,
    season_id: str,
    supplier_id: str,
    grade_id: str,
) -> dict[str, Any]:
    """Return the legal extrema for one selected set of lot profiles."""
    selected = _selected_profiles(
        ingredient,
        region_id=region_id,
        season_id=season_id,
        supplier_id=supplier_id,
        grade_id=grade_id,
    )
    compounds = {
        item["compound_id"]: [
            float(item["amount_eu_range"]["minimum"]),
            float(item["amount_eu_range"]["maximum"]),
        ]
        for item in ingredient.get("baseline_compounds", [])
    }
    moisture_range = ingredient["baseline_moisture_fraction"]
    moisture = [float(moisture_range["minimum"]), float(moisture_range["maximum"])]
    mass_range = ingredient["matrix"]["base_mass_g_range"]
    mass = [float(mass_range["minimum"]), float(mass_range["maximum"])]
    base_price = float(ingredient["commercial"]["base_price"])
    price = [base_price, base_price]

    for _, _, profile in selected:
        for compound_id, multiplier in profile.get("compound_multipliers", {}).items():
            if compound_id not in compounds:
                raise LotGenerationError(
                    f"modifier references non-baseline compound {compound_id}"
                )
            compounds[compound_id][0] *= float(multiplier["minimum"])
            compounds[compound_id][1] *= float(multiplier["maximum"])
        addition = profile.get("moisture_fraction_add")
        if addition:
            moisture[0] += float(addition["minimum"])
            moisture[1] += float(addition["maximum"])
        mass_multiplier = profile.get("mass_multiplier")
        if mass_multiplier:
            mass[0] *= float(mass_multiplier["minimum"])
            mass[1] *= float(mass_multiplier["maximum"])
        price_multiplier = profile.get("price_multiplier")
        if price_multiplier:
            price[0] *= float(price_multiplier["minimum"])
            price[1] *= float(price_multiplier["maximum"])

    return {
        "actual_compounds": {
            compound_id: {"minimum": _round(bounds[0]), "maximum": _round(bounds[1])}
            for compound_id, bounds in sorted(compounds.items())
        },
        "moisture_fraction": {"minimum": _round(moisture[0]), "maximum": _round(moisture[1])},
        "mass_g": {"minimum": _round(mass[0]), "maximum": _round(mass[1])},
        "unit_price": {"minimum": _round(price[0]), "maximum": _round(price[1])},
    }


def generate_lot(
    ingredient: dict[str, Any],
    *,
    region_id: str,
    season_id: str,
    supplier_id: str,
    grade_id: str,
    seed: int,
) -> dict[str, Any]:
    """Generate a serializable lot from one ingredient definition and explicit seed."""
    if isinstance(seed, bool) or not isinstance(seed, int):
        raise LotGenerationError("seed must be an integer")

    ingredient_id = ingredient.get("id")
    if not ingredient_id:
        raise LotGenerationError("ingredient is missing an id")
    selected = _selected_profiles(
        ingredient,
        region_id=region_id,
        season_id=season_id,
        supplier_id=supplier_id,
        grade_id=grade_id,
    )

    compounds: dict[str, float] = {}
    for item in sorted(ingredient.get("baseline_compounds", []), key=lambda value: value["compound_id"]):
        compound_id = item["compound_id"]
        if compound_id in compounds:
            raise LotGenerationError(f"duplicate baseline compound {compound_id}")
        compounds[compound_id] = _draw(
            item["amount_eu_range"], seed, ingredient_id, "baseline", "compound", compound_id
        )

    moisture = _draw(
        ingredient["baseline_moisture_fraction"],
        seed,
        ingredient_id,
        "baseline",
        "moisture_fraction",
    )
    mass = _draw(
        ingredient["matrix"]["base_mass_g_range"],
        seed,
        ingredient_id,
        "baseline",
        "mass_g",
    )
    base_price = float(ingredient["commercial"]["base_price"])
    unit_price = base_price
    attributes: dict[str, float] = {}
    visible_trait_ids = set(ingredient.get("baseline_visible_trait_ids", []))
    applied_modifiers: list[dict[str, Any]] = []

    for kind, profile_id, profile in selected:
        resolved: dict[str, Any] = {"kind": kind, "profile_id": profile_id}
        compound_values: dict[str, float] = {}
        for compound_id, value_range in sorted(profile.get("compound_multipliers", {}).items()):
            if compound_id not in compounds:
                raise LotGenerationError(
                    f"modifier references non-baseline compound {compound_id}"
                )
            value = _draw(
                value_range,
                seed,
                ingredient_id,
                kind,
                profile_id,
                "compound_multiplier",
                compound_id,
            )
            compounds[compound_id] *= value
            compound_values[compound_id] = _round(value)
        if compound_values:
            resolved["compound_multipliers"] = compound_values

        addition_range = profile.get("moisture_fraction_add")
        if addition_range:
            value = _draw(
                addition_range,
                seed,
                ingredient_id,
                kind,
                profile_id,
                "moisture_fraction_add",
            )
            moisture += value
            resolved["moisture_fraction_add"] = _round(value)

        mass_range = profile.get("mass_multiplier")
        if mass_range:
            value = _draw(
                mass_range, seed, ingredient_id, kind, profile_id, "mass_multiplier"
            )
            mass *= value
            resolved["mass_multiplier"] = _round(value)

        price_range = profile.get("price_multiplier")
        if price_range:
            value = _draw(
                price_range, seed, ingredient_id, kind, profile_id, "price_multiplier"
            )
            unit_price *= value
            resolved["price_multiplier"] = _round(value)

        attribute_values: dict[str, float] = {}
        for attribute_id, value_range in sorted(profile.get("attribute_multipliers", {}).items()):
            value = _draw(
                value_range,
                seed,
                ingredient_id,
                kind,
                profile_id,
                "attribute_multiplier",
                attribute_id,
            )
            attributes[attribute_id] = attributes.get(attribute_id, 1.0) * value
            attribute_values[attribute_id] = _round(value)
        if attribute_values:
            resolved["attribute_multipliers"] = attribute_values

        traits = sorted(profile.get("visible_trait_ids", []))
        if traits:
            visible_trait_ids.update(traits)
            resolved["visible_trait_ids"] = traits
        applied_modifiers.append(resolved)

    bounds = resolve_lot_bounds(
        ingredient,
        region_id=region_id,
        season_id=season_id,
        supplier_id=supplier_id,
        grade_id=grade_id,
    )
    if not 0 <= moisture <= 1:
        raise LotGenerationError(
            f"resolved moisture fraction {moisture} is outside 0..1"
        )
    if mass <= 0:
        raise LotGenerationError(f"resolved mass {mass} must be positive")
    if unit_price < 0 or any(value < 0 for value in compounds.values()):
        raise LotGenerationError("resolved lot contains a negative value")

    observations = {item["id"]: item["text"] for item in ingredient.get("observations", [])}
    unknown_traits = sorted(visible_trait_ids - observations.keys())
    if unknown_traits:
        raise LotGenerationError(f"unknown visible trait IDs: {', '.join(unknown_traits)}")

    context = {
        "ingredient_id": ingredient_id,
        "region_id": region_id,
        "season_id": season_id,
        "supplier_id": supplier_id,
        "grade_id": grade_id,
        "seed": seed,
        "generator_version": LOT_GENERATOR_VERSION,
    }
    lot_digest = hashlib.sha256(
        json.dumps(context, sort_keys=True, separators=(",", ":")).encode("utf-8")
    ).hexdigest()

    result = {
        "lot_id": f"lot_{ingredient_id}_{lot_digest[:16]}",
        "ingredient_id": ingredient_id,
        "seed": seed,
        "source": {
            "region_id": region_id,
            "season_id": season_id,
            "supplier_id": supplier_id,
            "grade_id": grade_id,
        },
        "mass_g": _round(mass),
        "moisture_fraction": _round(moisture),
        "actual_compounds": {
            compound_id: _round(value) for compound_id, value in sorted(compounds.items())
        },
        "resolved_attributes": {
            attribute_id: _round(value) for attribute_id, value in sorted(attributes.items())
        },
        "visible_traits": [
            {"id": trait_id, "text": observations[trait_id]}
            for trait_id in sorted(visible_trait_ids)
        ],
        "price_inputs": {
            "base_price": _round(base_price),
            "resolved_unit_price": _round(unit_price),
        },
        "generation": {
            "generator_version": LOT_GENERATOR_VERSION,
            "modifier_order": list(MODIFIER_ORDER),
            "applied_modifiers": applied_modifiers,
            "legal_bounds": bounds,
        },
    }
    return result


def normalized_lot_json(lot: dict[str, Any]) -> str:
    """Return the canonical byte-equivalent JSON representation used by fixtures."""
    return json.dumps(lot, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
