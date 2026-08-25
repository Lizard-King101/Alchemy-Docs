# Alchemy Chemistry Foundation v0.1

This package freezes the first **physical chemistry contract** for the alchemy game and lays out the build plan for the data-driven **Alchemy Codex**.

The contract is intentionally more important than any individual compound. It defines what the simulation is allowed to do, how matter moves through vessels and phases, how reactions compete, how solvents evaporate, and how crystals form. Compounds and ingredients can then be authored against one stable set of rules.

## Start here

1. Read [`CHEMISTRY_CONTRACT.md`](CHEMISTRY_CONTRACT.md).
2. Read [`CODEX_BUILD_PLAN.md`](CODEX_BUILD_PLAN.md).
3. Inspect the starter schemas and YAML examples.
4. Run the example validator:

```bash
python3 tools/validate_examples.py
```

No package installation is required in the supplied environment beyond Python, PyYAML, and `jsonschema`.

## What this package contains

- `CHEMISTRY_CONTRACT.md`  
  The authoritative simulation behavior, invariants, units, state model, process rules, and acceptance tests.

- `CODEX_BUILD_PLAN.md`  
  The proposed source-of-truth repository, authoring workflow, generated views, implementation stages, progression taxonomy, and first vertical slice.

- `contract/constants.yaml`  
  Machine-readable default units, tolerances, simulation cadence, and broad behavioral defaults.

- `contract/phases.yaml`  
  Canonical liquid, solid, vapor, and source-matrix states.

- `schemas/*.schema.json`  
  Starter JSON Schemas for compounds, reactions, solvent definitions, apparatus, and regression experiments.

- `examples/`  
  Small YAML records showing how Veiline, Lunal Salt, Oneirite formation, Somnine denaturation, the three solvent components, and a regression experiment fit the contract.

- `tools/validate_examples.py`  
  Validates the starter examples, cross-references compound IDs, and reports obvious data errors.

## Status

This is a **design contract and schema scaffold**, not the completed Codex and not a replacement for simulation testing. Numeric values in examples are provisional. The contract distinguishes between:

- rules we are committing to now;
- data hooks we want to preserve;
- systems intentionally deferred until a vertical slice proves they add meaningful decisions.

## Guiding sentence

> A potion is the current physical and chemical state of matter in its vessels, not the name of a recipe that was selected.
