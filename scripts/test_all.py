#!/usr/bin/env python3
"""Run deterministic Codex and laboratory tests from the repository root."""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CODEX = ROOT / "packages" / "alchemy-codex"
LAB = ROOT / "apps" / "alchemy-lab"


def run(*args: str, cwd: Path) -> None:
    print(f"\n> {' '.join(args)}  [cwd={cwd.relative_to(ROOT)}]")
    subprocess.run(args, cwd=cwd, check=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--ui",
        action="store_true",
        help="also run the optional Playwright browser smoke test",
    )
    args = parser.parse_args()

    run(sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v", cwd=CODEX)
    run("node", "tests/simulation.test.js", cwd=LAB)
    if args.ui:
        run(sys.executable, "tests/ui_smoke.py", cwd=LAB)
    print("\nAll requested tests passed.")


if __name__ == "__main__":
    main()
