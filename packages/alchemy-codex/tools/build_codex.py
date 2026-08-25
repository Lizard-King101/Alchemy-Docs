#!/usr/bin/env python3
from codex_lib import CodexError, build_all

try:
    codex, errors, warnings = build_all()
except CodexError as exc:
    raise SystemExit(str(exc))
print(f'Built Alchemy Codex {codex.version}: {len(codex.compounds)} compounds, {len(codex.reactions)} reactions, {len(codex.ingredients)} ingredients, {len(warnings)} warnings.')
