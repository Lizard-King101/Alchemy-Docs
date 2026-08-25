#!/usr/bin/env python3
"""Validate starter YAML examples against the package schemas.

This is deliberately small. The full Codex validator should add semantic checks,
network analysis, monotonic curve checks, progression reachability, and experiment
coverage.
"""
from pathlib import Path
import json
import sys
import yaml
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
SCHEMAS = ROOT / "schemas"
EXAMPLES = ROOT / "examples"


def load_yaml(path: Path):
    with path.open("r", encoding="utf-8") as handle:
        return yaml.safe_load(handle)


def load_schema(name: str):
    with (SCHEMAS / name).open("r", encoding="utf-8") as handle:
        return json.load(handle)


def validate_group(pattern: str, schema_name: str):
    validator = Draft202012Validator(load_schema(schema_name))
    errors = []
    loaded = []
    for path in sorted(EXAMPLES.glob(pattern)):
        data = load_yaml(path)
        loaded.append((path, data))
        for error in validator.iter_errors(data):
            location = ".".join(str(part) for part in error.absolute_path) or "<root>"
            errors.append(f"{path.relative_to(ROOT)}:{location}: {error.message}")
    return loaded, errors


def main() -> int:
    compound_rows, compound_errors = validate_group("compounds/*.yaml", "compound.schema.json")
    reaction_rows, reaction_errors = validate_group("reactions/*.yaml", "reaction.schema.json")
    solvent_rows, solvent_errors = validate_group("solvents/*.yaml", "solvent.schema.json")
    experiment_rows, experiment_errors = validate_group("experiments/*.yaml", "experiment.schema.json")

    errors = compound_errors + reaction_errors + solvent_errors + experiment_errors

    compound_ids = {data["id"] for _, data in compound_rows if isinstance(data, dict) and "id" in data}
    reaction_ids = set()

    for path, reaction in reaction_rows:
        rid = reaction.get("id")
        if rid in reaction_ids:
            errors.append(f"{path.relative_to(ROOT)}: duplicate reaction id {rid!r}")
        reaction_ids.add(rid)

        refs = []
        refs += [term.get("compound_id") for term in reaction.get("reactants", [])]
        refs += [term.get("compound_id") for term in reaction.get("products", [])]
        refs += [term.get("compound_id") for term in reaction.get("catalysts", [])]
        refs += [term.get("compound_id") for term in reaction.get("inhibitors", [])]
        for ref in refs:
            if ref and ref not in compound_ids:
                errors.append(f"{path.relative_to(ROOT)}: unknown compound reference {ref!r}")

        temp = reaction.get("conditions", {}).get("temperature_c", {})
        values = [temp.get(k) for k in ("minimum", "optimum", "maximum") if temp.get(k) is not None]
        if values != sorted(values):
            errors.append(f"{path.relative_to(ROOT)}: temperature values must be monotonic")

    for path, compound in compound_rows:
        profile = compound.get("solubility", {}).get("polar")
        if profile:
            temps = [p["temperature_c"] for p in profile.get("temperature_curve", [])]
            if temps != sorted(temps):
                errors.append(f"{path.relative_to(ROOT)}: solubility temperature curve must be sorted")
            mods = [p["fraction"] for p in profile.get("ethanol_fraction_modifier", [])]
            if mods != sorted(mods):
                errors.append(f"{path.relative_to(ROOT)}: ethanol modifier curve must be sorted")
            crystallization = profile.get("crystallization", {})
            seeded = crystallization.get("seeded_nucleation_ratio")
            spontaneous = crystallization.get("spontaneous_nucleation_ratio")
            if seeded is not None and spontaneous is not None and seeded > spontaneous:
                errors.append(f"{path.relative_to(ROOT)}: seeded threshold cannot exceed spontaneous threshold")

    # Validate that solvent product fractions sum to one.
    for path, catalog in solvent_rows:
        component_ids = {component["id"] for component in catalog.get("components", [])}
        for product in catalog.get("products", []):
            unknown = set(product.get("components", {})) - component_ids
            if unknown:
                errors.append(f"{path.relative_to(ROOT)}: product {product['id']!r} uses unknown components {sorted(unknown)}")
            total = sum(product.get("components", {}).values())
            if abs(total - 1.0) > 1e-9:
                errors.append(f"{path.relative_to(ROOT)}: product {product['id']!r} component fractions sum to {total}, expected 1")

    if errors:
        print("Validation failed:\n")
        for error in errors:
            print(f"- {error}")
        return 1

    print("Validation passed")
    print(f"  compounds:   {len(compound_rows)}")
    print(f"  reactions:   {len(reaction_rows)}")
    print(f"  solvent sets:{len(solvent_rows)}")
    print(f"  experiments: {len(experiment_rows)}")
    print("  cross-references and starter semantic checks: OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
