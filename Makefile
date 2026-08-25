.PHONY: build test test-ui serve codex

build:
	python scripts/build_all.py

test:
	python scripts/test_all.py

test-ui:
	python scripts/test_all.py --ui

serve:
	python apps/alchemy-lab/serve.py

codex:
	python packages/alchemy-codex/tools/build_codex.py
