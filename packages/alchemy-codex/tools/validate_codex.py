#!/usr/bin/env python3
from codex_lib import load_codex, validate_codex
codex = load_codex()
errors, warnings = validate_codex(codex)
for x in warnings: print(f'WARNING: {x}')
for x in errors: print(f'ERROR: {x}')
raise SystemExit(1 if errors else 0)
