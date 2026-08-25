# Changelog

## Unreleased, V2.1a Ingredient Foundation

- Added validated YAML definitions for Moonflower, Emberroot, Silver Moss, and Bloodroot.
- Added region, season, supplier, grade, form, matrix, observation, and authoring-note data.
- Extended deterministic Codex debug/runtime compilation and source manifests with ingredients.
- Added versioned, order-independent ingredient-lot generation and a fixed Moonflower lot fixture.
- Added a generated ingredient summary and expanded the Codex suite from 7 to 18 tests.
- Preserved all 17 existing Lab V2 chemistry regressions without engine changes.
- Added immutable lot-portion creation, proportional division, source-lot lineage, and preparation history.
- Added serializable ingredient source reservoirs to vessel state and matter audits.
- Added generic matrix extraction driven by compound affinity, solvent character, preparation form, temperature, and mixing.
- Integrated extraction before the frozen reaction snapshot so extracted compounds can react during the same step.
- Expanded the Lab engine suite from 17 to 23 tests while preserving every prior regression.
- Added deterministic drying with authored volatile retention and explicit moisture/compound loss records.
- Added one-way, matter-conserving crushing actions and preparation-history events.
- Extended filtration to move ingredient source matrices into a serializable, auditable filter cake while preserving dissolved chemistry.
- Added a Silver Moss early-filtration timing regression and expanded the Lab engine suite from 23 to 27 tests.
- Added clean/filled containers with initial vial, bottle, and flask capacities.
- Added typed storage slots and atomic movement across the workbench, shelf, dark cabinet, and cold box.
- Added exact vessel-state filling, full ownership transfer, capacity rejection, and explicit discard-loss records.
- Added versioned canonical save serialization and validated exact restoration of lots, portions, losses, storage, and filled vessels.
- Added save-schema and offline-step-policy versions to compiled Codex metadata.
- Expanded the Lab engine/model suite from 27 to 33 tests.
- Added proportional clear and mixed container sampling with explicit agitation and settled-solid behavior.
- Added generic storage-environment modifiers for temperature, evaporation, oxidation, and reaction rate.
- Added exact vessel rehydration and ledger rebasing for stored chemistry.
- Added deterministic capped offline advancement through the foreground engine, safe passive controls, and idempotent timestamps.
- Added observable-only return summaries and offline provenance events.
- Expanded the Lab engine/model suite from 33 to 38 tests.
- Added a dependency-free browser lot generator with exact parity against the canonical Python fixture.
- Added player-facing ingredient generation, visible traits, drying, crushing, and vessel allocation.
- Added player-facing bottling, labels, storage moves, partial sampling, restoration, and explicit discard.
- Added local campaign save/load, elapsed-time preview, and observable return summaries.
- Added full source/standalone browser coverage and expanded the Lab engine/model suite from 38 to 40 tests.

## 0.1.0, Consolidated Repository

- Combined the active Alchemy Lab V2 source and Alchemy Codex v0.2.0 into one local repository.
- Preserved Alchemy Lab V1 and Chemistry Foundation v0.1 under `archive/`.
- Preserved milestone release archives under `releases/`.
- Added root build, test, Codex synchronization, and packaging scripts.
- Added full product, narrative, systems, architecture, data-model, roadmap, decision, and brainstorming documentation.
- Added a coding-agent handoff guide.
- Declared V2.1a, Ingredients, Processing, and Persistent Storage, as the active milestone.

## Alchemy Lab V2.0.0 Prototype

- Introduced the Codex-driven generic chemistry engine.
- Added water, ethanol, carrier oil, evaporation, reflux, distillation, interface reactions, emulsions, phase separation, crystallization, filtration, receiver vessels, and matter auditing.
- Added 10 canonical protocols and 17 deterministic engine tests.

## Alchemy Codex v0.2.0

- Added YAML source of truth, schema validation, deterministic compilation, audit tools, generated runtime bundles, and interactive reaction graph.
- Added 40 compounds and 36 reactions across five chemistry branches.

## Chemistry Foundation v0.1

- Established the Physical Chemistry Contract, phase definitions, invariants, starter schemas, and Codex build plan.

## Alchemy Lab V1

- Proved continuous pseudo-chemistry, extraction, temperature-dependent reactions, catalysts, filtering, emergent color, and useful failure in a dependency-free web sandbox.
