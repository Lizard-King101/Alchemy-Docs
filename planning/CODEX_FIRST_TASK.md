# Codex First Task

**Status:** Complete on 2026-08-24. Implemented with 18 passing Codex tests and all 17 existing Lab V2 regressions.

## Goal

Implement the first narrow slice of V2.1a: **ingredient definitions and deterministic lot generation**, without changing the current laboratory UI or chemistry behavior.

This task should produce reviewable data and tests before source matrices or storage are added.

## Read first

- `AGENTS.md`
- `PROJECT_STATUS.md`
- `docs/07_INGREDIENTS_PROCESSING_AND_DISCOVERY.md`
- `docs/12_TECHNICAL_ARCHITECTURE.md`
- `docs/13_DATA_MODELS.md`
- `planning/CURRENT_MILESTONE_V2_1A.md`
- `packages/alchemy-codex/tools/codex_lib.py`
- `packages/alchemy-codex/schemas/compound.schema.json`

## Scope

### 1. Add ingredient authoring data

Create:

```text
packages/alchemy-codex/data/ingredients/
  moonflower.yaml
  emberroot.yaml
  silver_moss.yaml
  bloodroot.yaml
```

Each definition must include:

- ID and name;
- maturity;
- progression tier;
- lore summary;
- matrix data;
- baseline compound ranges;
- moisture range;
- whole, dried, and crushed form modifiers;
- at least one region modifier;
- at least one season modifier;
- supplier or grade hooks;
- visible observations;
- authoring notes for intended route, trap, clues, and alternate product.

Use existing compound IDs only.

### 2. Add schema validation

Create:

```text
packages/alchemy-codex/schemas/ingredient.schema.json
```

Validation must reject:

- unknown compound references through semantic validation;
- negative amount ranges;
- reversed ranges;
- invalid moisture fractions;
- duplicate ingredient IDs;
- unsupported maturity values;
- missing matrix data.

### 3. Extend Codex loading and compilation

Update the Codex model and compiler so:

- ingredients are loaded from YAML;
- ingredients validate structurally and semantically;
- debug JSON contains full ingredient authoring data;
- runtime JSON contains normalized engine-facing ingredient data;
- deterministic compilation includes ingredients;
- build manifest includes ingredient source files;
- current compound and reaction outputs remain stable except for intentionally added ingredient sections and hashes.

### 4. Add deterministic lot-generation library

Create a small engine-neutral Python module under `packages/alchemy-codex/tools/` or an appropriate new package location.

Inputs:

- ingredient ID;
- region ID;
- season ID;
- supplier or grade profile;
- explicit integer seed.

Outputs:

- exact compound amounts;
- moisture fraction;
- visible traits;
- generation metadata.

Requirements:

- same inputs and seed produce byte-equivalent normalized output;
- values remain inside authored bounds after modifiers;
- no negative amounts;
- modifier application order is documented and fixed;
- generated lot includes `generator_version`;
- generation does not depend on YAML file order.

This task does not require persistent saves yet. It only needs serializable lot output and fixtures.

### 5. Add tests

At minimum:

- four ingredient definitions validate;
- unknown compound reference fails;
- duplicate ingredient ID fails;
- invalid range fails;
- compilation remains deterministic;
- same lot seed yields identical output;
- different seed changes at least one bounded value;
- wet versus dry Moonflower modifiers create the intended directional difference;
- generated values remain in legal ranges;
- file-order change does not affect lot generation.

### 6. Generate a readable ingredient summary

Add a generated Markdown output that shows:

- ingredient;
- matrix;
- baseline compounds;
- modifiers;
- intended lesson;
- fair trap;
- clues;
- alternate products;
- maturity.

This is an output, not a second source of truth.

## Not in scope

- ingredient extraction;
- source reservoirs;
- lab UI;
- containers;
- storage;
- saves;
- offline simulation;
- books or assays;
- economy pricing;
- final balance values.

## Constraints

- Do not add named ingredient logic to `simulation.js`.
- Do not modify existing compound or reaction behavior to make the ingredients fit.
- Do not add a framework dependency.
- Do not hand-edit generated JSON.
- Preserve all existing tests.

## Verification

From repository root:

```bash
python scripts/build_all.py
python scripts/test_all.py
```

Add any new Codex tests to the normal root test path.

## Definition of done

- Build succeeds with zero structural errors.
- Existing 7 Codex tests and 17 lab tests pass.
- New ingredient and lot-generation tests pass.
- Four ingredients appear in generated runtime and debug data.
- The generated ingredient summary is readable.
- A fixed Moonflower lot fixture can be exported as JSON for the next extraction task.
- Documentation is updated only where implementation behavior now differs from the current plan.
