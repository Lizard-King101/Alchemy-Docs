#!/usr/bin/env python3
"""Create a clean source archive of the consolidated repository."""
from __future__ import annotations

import argparse
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--name", default="alchemy-shop-source")
    parser.add_argument("--output", type=Path, default=ROOT.parent)
    args = parser.parse_args()

    output_base = args.output / args.name
    archive = shutil.make_archive(
        str(output_base),
        "zip",
        root_dir=ROOT.parent,
        base_dir=ROOT.name,
    )
    print(f"Created {archive}")


if __name__ == "__main__":
    main()
