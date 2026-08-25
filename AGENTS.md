# Coding Agent Guide

This file is the primary handoff for OpenAI Codex and other coding agents working in this repository.

## Product north star

Build a systemic alchemy-shop game where the player learns a fictional chemistry through experimentation. Ingredients contain compounds, physical processes alter their state, reactions emerge from data, and knowledge is earned rather than exposed by default.

The current active target is **Alchemy Lab V2.1a: Ingredients, Processing, and Persistent Storage**.

## Read before editing

1. `PROJECT_STATUS.md`
2. `docs/INDEX.md`
3. `docs/15_DECISION_LOG.md`
4. `planning/CURRENT_MILESTONE_V2_1A.md`
5. `packages/alchemy-codex/docs/CHEMISTRY_CONTRACT.md`
6. `docs/12_TECHNICAL_ARCHITECTURE.md`
7. `docs/13_DATA_MODELS.md`

## Non-negotiable design rules

- A potion is a physical and chemical state, not a selected recipe.
- Chemistry must be data driven.
- Do not add compound-specific conditionals to the generic engine.
- Water and ethanol form one polar phase. Oil forms a separate phase.
- Phase movement is physical transfer, not a chemical reaction.
- Competing reactions evaluate from one frozen snapshot and resolve together.
- Matter must move to another inventory or an explicit loss record. It must not disappear silently.
- Crystallization preserves compound identity. Reactive precipitation creates a new compound.
- All stored mixtures advance deterministically from elapsed time.
- Ingredient-lot randomness is resolved once, stored, and never rerolled on load.
- Containers are only `clean` or `filled`. Do not add residue, washing quality, or cross-contamination simulation.
- Storage pressure should come from limited slots and meaningful materials, not cleaning chores.
- Failed experiments are chemical states, not a `failed_potion` item type.
- Poor books may be incomplete or imprecise, but results must remain deterministic and explainable.
- The chemistry is fictional and must not be presented as real laboratory instruction.

## Source-of-truth layout

- `packages/alchemy-codex/data/`: authoritative YAML chemistry data
- `packages/alchemy-codex/generated/`: generated runtime and developer outputs
- `apps/alchemy-lab/`: active static web laboratory and generic engine
- `apps/alchemy-lab/codex-snapshot/`: synchronized compiled Codex snapshot
- `docs/`: product and architecture documentation
- `planning/`: milestone task specifications and acceptance tests
- `archive/`: preserved historical source
- `releases/`: immutable milestone bundles

## Standard workflow

From the repository root:

```bash
python -m pip install -r requirements.txt
python scripts/build_all.py
python scripts/test_all.py
python apps/alchemy-lab/serve.py
```

Before committing a chemistry-data change:

1. Edit YAML in `packages/alchemy-codex/data/`.
2. Run `python scripts/build_all.py`.
3. Run `python scripts/test_all.py`.
4. Review generated audit and topology outputs.
5. Update the decision log or milestone notes when behavior changes intentionally.

## Current implementation boundaries

The active web app is intentionally static and dependency-light. Avoid framework migration during V2.1a unless a specific accepted requirement cannot be met cleanly.

The current V2 engine is stable. Extend it through generic systems:

- ingredient matrices;
- ingredient-source reservoirs;
- time-step extraction;
- persistent vessel serialization;
- container and storage abstractions;
- elapsed-time stepping;
- event summaries.

Do not rewrite phase, reaction, solid, or conservation systems merely to add ingredients.

## Expected V2.1a modules

Suggested boundaries:

```text
apps/alchemy-lab/
  ingredient-model.js
  storage-model.js
  save-model.js
  offline-simulation.js
  formula-history.js

packages/alchemy-codex/
  data/ingredients/
  schemas/ingredient.schema.json
  schemas/ingredient-lot.schema.json
```

Exact filenames may change, but responsibilities should stay separated.

## Required tests for new work

- Ingredient lot generation is deterministic from its stored seed.
- The lot does not reroll after save and load.
- Whole, dried, and crushed forms extract differently from the same lot.
- Extraction conserves compounds between ingredient matrix and vessel phases.
- Filled containers serialize and restore exact state.
- Emptying a container makes it clean and transfers or explicitly discards all contents.
- Clean containers contain no mixture state.
- Slot limits are enforced by container type or location.
- Offline simulation matches equivalent foreground simulation within tolerance.
- Repeated loading at the same timestamp does not advance state twice.
- Shelf, dark cabinet, and cold box produce distinct deterministic outcomes.
- Return summaries report observable changes without revealing hidden compound truth.
- Existing V2 regression tests continue to pass.

## Documentation discipline

- Confirmed product decisions go in `docs/15_DECISION_LOG.md`.
- Unresolved topics go in `docs/16_OPEN_QUESTIONS.md`.
- New feature ideas that are not accepted go in `docs/17_BRAINSTORMING_ARCHIVE.md` or the backlog.
- Do not silently turn a proposal into canon through implementation.
- Keep the current milestone document synchronized with completed work.

## Quality bar

Prefer small, deterministic, inspectable systems over opaque convenience logic. Every surprising result should be explainable in Developer Mode. Every player-facing mystery should arise from hidden information, not hidden rules.
