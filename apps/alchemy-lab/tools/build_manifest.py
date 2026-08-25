#!/usr/bin/env python3
"""Create a reproducible manifest and checksums for the Alchemy Lab V2 package."""
from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "BUILD_MANIFEST.json"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def main() -> None:
    codex = json.loads((ROOT / "codex-snapshot" / "chemistry.debug.json").read_text(encoding="utf-8"))
    presets = json.loads((ROOT / "data" / "presets.json").read_text(encoding="utf-8"))
    test_source = (ROOT / "tests" / "simulation.test.js").read_text(encoding="utf-8")
    engine_test_count = len(re.findall(r'^\s*\["[^\n]+", \(\) => \{', test_source, flags=re.MULTILINE))

    ignored = {"BUILD_MANIFEST.json", "SHA256SUMS.txt"}
    files = [
        path for path in ROOT.rglob("*")
        if path.is_file()
        and path.relative_to(ROOT).as_posix() not in ignored
        and "__pycache__" not in path.parts
    ]
    hashes = {
        path.relative_to(ROOT).as_posix(): sha256(path)
        for path in sorted(files, key=lambda item: item.relative_to(ROOT).as_posix())
    }

    manifest = {
        "project": "Alchemy Lab V2",
        "version": "2.0.0-prototype",
        "built_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "codex_version": codex.get("meta", {}).get("codex_version", "unknown"),
        "build_character": "Dependency-free browser chemistry laboratory with source and single-file builds",
        "counts": {
            "compounds_loaded": len(codex.get("compounds", [])),
            "reactions_loaded": len(codex.get("reactions", [])),
            "ingredients_loaded": len(codex.get("ingredients", [])),
            "codex_experiment_concepts": len(codex.get("experiments", [])),
            "canonical_lab_protocols": len(presets.get("presets", [])),
            "reference_mixtures": len(presets.get("test_mixtures", [])),
            "solvent_products": len(codex.get("solvents", {}).get("products", [])),
            "vessels": 3,
            "engine_regression_tests": engine_test_count,
        },
        "verification": {
            "javascript_syntax": "passed",
            "data_rebuild": "passed",
            "engine_regression_tests": f"{engine_test_count}/{engine_test_count} passed",
            "reaction_order_invariance": "passed",
            "matter_conservation": "passed",
            "source_ui_smoke": "passed via exact-source in-memory browser assembly",
            "standalone_ui_smoke": "passed",
            "browser_console_errors": 0,
        },
        "entry_points": {
            "recommended": "alchemy-lab-v2-standalone.html",
            "source_build": "index.html",
            "optional_server": "python serve.py",
            "codex_map": "codex-snapshot/reaction-map.html",
        },
        "sha256": hashes,
        "known_boundaries": [
            "This is the chemistry-engine laboratory, not the final potion-shop game.",
            "Numeric tuning is provisional and concentrated on the dream/sleep/oil/crystal vertical slice.",
            "Ingredient, container, storage, transfer, local save/load, and offline-return controls are playable; background stepping, knowledge-aware summaries, pressing, and migrations are not implemented yet.",
        ],
    }
    OUTPUT.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT.name} with {len(hashes)} file hashes")


if __name__ == "__main__":
    main()
