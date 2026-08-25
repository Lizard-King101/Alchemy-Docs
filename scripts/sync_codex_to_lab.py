#!/usr/bin/env python3
"""Copy the current compiled Alchemy Codex into the lab app and rebuild browser data.

The Codex YAML under packages/alchemy-codex is authoritative. The lab keeps a
snapshot so it can remain a static, directly-openable application.
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CODEX = ROOT / "packages" / "alchemy-codex"
LAB = ROOT / "apps" / "alchemy-lab"
SNAPSHOT = LAB / "codex-snapshot"

FILES = {
    CODEX / "generated" / "chemistry.runtime.json": SNAPSHOT / "chemistry.runtime.json",
    CODEX / "generated" / "chemistry.debug.json": SNAPSHOT / "chemistry.debug.json",
    CODEX / "generated" / "reaction-map-standalone.html": SNAPSHOT / "reaction-map.html",
    CODEX / "generated" / "topology-summary.md": SNAPSHOT / "topology-summary.md",
    CODEX / "generated" / "chemistry-audit.md": SNAPSHOT / "chemistry-audit.md",
    CODEX / "generated" / "ingredient-summary.md": SNAPSHOT / "ingredient-summary.md",
    CODEX / "generated" / "fixtures" / "moonflower_wet_common_seed_482913.json": SNAPSHOT / "fixtures" / "moonflower_wet_common_seed_482913.json",
    CODEX / "docs" / "STAGE_1_2_REPORT.md": SNAPSHOT / "CODEX_STAGE_1_2_REPORT.md",
}


def run(*args: str, cwd: Path) -> None:
    subprocess.run(args, cwd=cwd, check=True)


def main() -> None:
    missing = [str(source) for source in FILES if not source.exists()]
    if missing:
        raise SystemExit(
            "Compiled Codex outputs are missing. Run `python scripts/build_all.py` "
            "or build packages/alchemy-codex first. Missing:\n- " + "\n- ".join(missing)
        )

    SNAPSHOT.mkdir(parents=True, exist_ok=True)
    for source, destination in FILES.items():
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
        print(f"Synced {source.relative_to(ROOT)} -> {destination.relative_to(ROOT)}")

    run(sys.executable, "tools/build_data.py", cwd=LAB)
    print("Lab browser data rebuilt from the current Codex snapshot.")


if __name__ == "__main__":
    main()
