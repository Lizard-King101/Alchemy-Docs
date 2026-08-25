# Changelog

## Unreleased V2.1a Processing Foundation

- Added serializable ingredient portions and proportional lot division.
- Added generic source-reservoir extraction into polar and oil phases.
- Added deterministic drying with explicit moisture and compound loss records.
- Added one-way, matter-conserving crushing with preparation history.
- Added ingredient-matrix filtration into an auditable vessel filter cake.
- Expanded the deterministic engine suite from 17 to 27 tests while preserving the V2 regressions.
- Added clean/filled container states, typed storage slots, and capacity enforcement.
- Added exact full-container ownership transfer and explicit discard-loss records.
- Added canonical versioned save serialization and strict load validation.
- Expanded the deterministic engine/model suite from 27 to 33 tests.
- Added proportional clear and mixed sampling with explicit solid-transfer rules.
- Added shelf, dark-cabinet, and cold-box environment modifiers.
- Added vessel rehydration, ledger rebasing, foreground-parity offline stepping, and idempotent elapsed-time caps.
- Added observable-only return summaries and offline provenance records.
- Expanded the deterministic engine/model suite from 33 to 38 tests.
- Added deterministic browser lot generation with canonical Python-fixture parity.
- Added the persistent-laboratory UI for ingredient processing, bottling, storage moves, sampling, labels, and discard.
- Added local campaign save/load, capped return preview, and observable-only stored-change summaries.
- Added browser coverage for the full lot-to-storage round trip and expanded the engine/model suite from 38 to 40 tests.

## V2.0.0 Prototype

- Replaced named V1 reaction logic with a generic Codex interpreter.
- Added water, ethanol, and carrier-oil phase behavior.
- Added open, covered, reflux, and distillation apparatus modes.
- Added receiver vessels and volatile fraction capture.
- Added continuous partitioning, interface contact, stirring, emulsions, settling, and funnel separation.
- Added simultaneous shared-reactant competition independent of reaction record order.
- Added dynamic solubility, supersaturation, nucleation, growth, settling, redissolution, and filtration.
- Added live compound, reaction, solid, timeline, and conservation inspectors.
- Added ten canonical protocols and three controlled reference mixtures.
- Added a one-file standalone browser build.
- Added 17 engine regression tests and a headless UI smoke test.
