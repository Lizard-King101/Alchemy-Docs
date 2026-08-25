#!/usr/bin/env python3
"""Build the Codex, synchronize it into the lab, and rebuild static outputs."""
from __future__ import annotations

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
    run(sys.executable, "tools/build_codex.py", cwd=CODEX)
    run(sys.executable, str(ROOT / "scripts" / "sync_codex_to_lab.py"), cwd=ROOT)
    run(sys.executable, "tools/build_standalone.py", cwd=LAB)
    run(sys.executable, "tools/build_manifest.py", cwd=LAB)
    print("\nAll Codex and lab outputs built successfully.")


if __name__ == "__main__":
    main()
