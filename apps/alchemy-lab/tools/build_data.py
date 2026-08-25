#!/usr/bin/env python3
"""Compile the Codex snapshot and V2 tuning into a browser/Node data module."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]


def load(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def dump_compact(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--codex", type=Path, default=ROOT / "codex-snapshot" / "chemistry.debug.json")
    parser.add_argument("--tuning", type=Path, default=ROOT / "data" / "v2-tuning.json")
    parser.add_argument("--presets", type=Path, default=ROOT / "data" / "presets.json")
    parser.add_argument("--output", type=Path, default=ROOT / "chemistry-data.js")
    args = parser.parse_args()

    codex = load(args.codex)
    tuning = load(args.tuning)
    presets = load(args.presets)

    overrides = tuning.get("compound_overrides", {})
    compounds = []
    for compound in codex["compounds"]:
        merged = dict(compound)
        merged["simulation"] = dict(overrides.get(compound["id"], {}))
        compounds.append(merged)

    payload = {
        "meta": {
            "lab_version": "2.0.0-prototype",
            "codex_version": codex.get("meta", {}).get("codex_version", "unknown"),
            "schema_version": codex.get("meta", {}).get("schema_version", "unknown"),
            "ingredient_schema_version": codex.get("meta", {}).get("ingredient_schema_version", "unknown"),
            "lot_generator_version": codex.get("meta", {}).get("lot_generator_version", "unknown"),
            "save_schema_version": codex.get("meta", {}).get("save_schema_version", "unknown"),
            "offline_step_policy_version": codex.get("meta", {}).get("offline_step_policy_version", "unknown"),
            "source": "Alchemy Codex compiled debug bundle + V2 tuning overlay",
        },
        "taxonomy": codex.get("taxonomy", {}),
        "families": codex.get("families", []),
        "effects": codex.get("effects", []),
        "solvents": codex["solvents"],
        "apparatus": codex["apparatus"],
        "processes": codex["processes"],
        "compounds": compounds,
        "reactions": codex["reactions"],
        "experiments": codex.get("experiments", []),
        "ingredients": codex.get("ingredients", []),
        "tuning": tuning,
        "presets": presets["presets"],
        "test_mixtures": presets["test_mixtures"],
    }

    js = (
        "(function(root,factory){const data=factory();"
        "if(typeof module==='object'&&module.exports)module.exports=data;"
        "root.AlchemyCodexData=data;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';return "
        + dump_compact(payload)
        + ";});\n"
    )
    args.output.write_text(js, encoding="utf-8")
    print(f"Wrote {args.output} ({len(compounds)} compounds, {len(codex['reactions'])} reactions)")


if __name__ == "__main__":
    main()
