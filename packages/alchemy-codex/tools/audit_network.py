#!/usr/bin/env python3
from codex_lib import ROOT, audit_markdown, load_codex, validate_codex
codex=load_codex(); errors,warnings=validate_codex(codex)
text=audit_markdown(codex,errors,warnings)
(ROOT/'generated'/'chemistry-audit.md').write_text(text,encoding='utf-8')
print(text)
raise SystemExit(1 if errors else 0)
