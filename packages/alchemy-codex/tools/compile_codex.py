#!/usr/bin/env python3
from codex_lib import ROOT, debug_bundle, load_codex, runtime_bundle, validate_codex, write_json
codex = load_codex(); errors, _ = validate_codex(codex)
if errors: raise SystemExit('\n'.join(errors))
out = ROOT / 'generated'; out.mkdir(exist_ok=True)
write_json(out/'chemistry.debug.json', debug_bundle(codex))
write_json(out/'chemistry.runtime.json', runtime_bundle(codex))
print('Compiled deterministic runtime and debug bundles.')
