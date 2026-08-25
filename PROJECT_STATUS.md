# Project Status

**Repository version:** 0.1.0 consolidated foundation  
**Current product stage:** systems prototype  
**Current milestone:** Alchemy Lab V2.1a, Ingredients, Processing, and Persistent Storage  
**Status updated:** 2026-08-25

## Current checkpoint

The V2.1a material loop is now playable in the static browser lab. A player can generate a deterministic ingredient lot, inspect visible traits, dry or crush it, extract it in the chemistry engine, bottle the exact result, label and store it, take partial samples, save locally, advance stored chemistry, review observable changes, and restore the preparation to a vessel.

The underlying contract is well covered: 18 Codex tests and 40 Lab engine/model tests pass, and the source plus standalone browser flows pass headless smoke coverage. V2.1a is therefore in **milestone closeout**, not foundation construction.

## Proven foundations

### Continuous chemistry is engaging

Alchemy Lab V1 demonstrated that temperature, timing, solvent choice, processing order, catalysts, decomposition, color, and filtration can create multiple meaningful outcomes from the same starting materials.

### The chemistry has a stable physical contract

The Physical Chemistry Contract defines:

- water and ethanol as one polar phase;
- carrier oil as a separate phase;
- evaporation and vapor transfer;
- open, covered, reflux, and distillation apparatus modes;
- dynamic phase partitioning;
- interface reactions and emulsions;
- crystallization versus reactive precipitation;
- simultaneous competition for shared reactants;
- deterministic simulation order;
- conservation and matter-transfer invariants.

### The Codex is data driven

Alchemy Codex v0.2.0 currently contains:

- 40 compounds;
- 36 reactions;
- 5 chemistry branches;
- 14 compound families;
- 16 effect axes;
- 14 processes;
- 10 apparatus definitions;
- 3 solvent components;
- 5 solvent products;
- 12 conceptual experiments;
- 4 authored starter ingredients with deterministic lot profiles.

All current records are connected in the reaction topology. Numeric values remain prototype tuning rather than final balance.

### Lab V2 executes the contract

The V2 engine supports:

- water, ethanol, and oil;
- solvent drift under heat;
- open, covered, reflux, and distillation modes;
- polar and oil phase partitioning;
- interface reactions;
- stirring and emulsions;
- separatory-funnel transfer;
- crystallization, settling, filtration, and redissolution;
- two receiving vessels;
- simultaneous reaction competition;
- phase-aware compound inventories;
- derived appearance and effects;
- deterministic regression tests;
- matter-conservation audits.

## Approved direction for the current stage

The next feature layer is not more raw chemistry. It is the player-facing material loop:

1. Natural ingredients contain compounds through data-driven matrices.
2. Ingredient lots vary by region, season, supplier, grade, and bounded lot variation.
3. Processing includes drying, crushing, soaking or maceration, heating, and filtering or pressing.
4. Preparations and byproducts persist in real containers.
5. Containers have only two states: **clean** or **filled**.
6. Storage space is limited by vial, bottle, and flask slots.
7. Every filled container retains real chemical state.
8. Stored mixtures continue to age, settle, react, evaporate, crystallize, and degrade deterministically.
9. Closing and reopening the game advances stored chemistry from elapsed time.
10. The player can label mixtures, byproducts, fractions, and uncertain experiments.
11. Reagents and assays come after ingredients and storage, because the player should manufacture testing tools rather than receive perfect analysis for free.

## V2.1a core implementation now complete

- Ingredient schema and semantic validation
- Moonflower, Emberroot, Silver Moss, and Bloodroot authoring data
- Region, season, supplier, grade, and bounded lot modifiers
- Versioned deterministic lot generation
- Runtime/debug ingredient compilation, generated summary, and fixed Moonflower fixture
- Proportional lot division with stable lot lineage and unique portion IDs
- Serializable ingredient source reservoirs inside vessel state
- Generic time-step extraction driven by matrix, form, solvent, temperature, and mixing data
- Matter audits that reconcile unextracted reservoirs with vessel phases and reactions
- Deterministic drying with moisture removal and compound-specific, explicit loss records
- One-way crushing with conserved matter and preparation history
- Ingredient-matrix filtration into a serializable, auditable vessel filter cake
- Clean and filled container states for 5 mL vials, 50 mL bottles, and 150 mL flasks
- Typed slot enforcement across workbench, shelf, cabinet, and cold-box locations
- Exact full-state filling and ownership transfer with capacity rejection
- Explicit discard records that preserve the complete removed mixture state
- Versioned, canonical save serialization with exact lot, portion, loss, storage, and vessel restoration
- Proportional clear and mixed liquid sampling with explicit settled-solid rules
- Generic shelf, dark-cabinet, and cold-box environment modifiers
- Stored-vessel rehydration with matter-ledger rebasing
- Deterministic offline advancement through the foreground chemistry engine
- Elapsed-time caps, safe passive controls, provenance events, and idempotent reloads
- Observable return summaries that do not reveal hidden compound identities
- Browser-side lot generation that matches the canonical Python fixture byte for byte
- Player-facing lot selection, visible traits, drying, crushing, and vessel allocation
- Player-facing bottling, labels, storage moves, clear/mixed sampling, transfer, and explicit discard
- Local campaign save/load with capped elapsed-time advancement and a visible return summary

## Remaining to close V2.1a

- Add the four missing deterministic lot fixtures: dry premium Moonflower, resin-rich Emberroot, mineral-heavy Silver Moss, and common Bloodroot
- Exercise Emberroot and Bloodroot ingredient paths with focused deterministic tests
- Complete container metadata beyond a name: notes, tags, warnings, linked lots, and modified timestamps
- Add formula-run aggregation and a developer-facing history view with source lots, ordered events, final containers, observations, duration, and run ID
- Complete Developer Mode reservoir inspection, lot/run export, and a small ingredient/solvent comparison sweep
- Add save migration fixtures and documented handling for unknown or renamed IDs
- Handle representative large stored inventories without freezing the interface
- Add knowledge-aware return-summary wording once the minimal knowledge-stage model exists
- Automate the complete two-path Moonflower milestone exit scenario

Pressing with retained-liquid recovery and composable dried-plus-crushed preparation state are useful V2.1a refinements, but pressing is optional under the accepted “filtering or pressing” scope and filtration already satisfies the required matrix-removal path.

## Beyond V2.1a

- Full Player Mode information hiding and knowledge progression
- Formula version comparison
- Books and sourced knowledge claims
- Player-made assay reagents
- Aliquot sampling and tests
- Customer commissions
- Shop sales and living economy runtime
- Narrative implementation
- Godot client

## Main uncertainty to resolve during closeout

The implementation now proves that natural ingredients, limited storage, and persistent time can operate as one deterministic loop. The remaining product question is whether two or more contrasting ingredient paths remain understandable and satisfying without relying on Developer Mode's exact compound visibility.

## Immediate success story

The next milestone is successful when a player can:

1. acquire a specific Moonflower lot;
2. process portions differently;
3. create two distinct extracts;
4. bottle and label both;
5. store them in different environments;
6. leave the application;
7. return after elapsed time;
8. observe deterministic differences such as settling, crystal formation, color drift, or volume loss;
9. preserve a useful solid or byproduct;
10. empty an unhelpful preparation and reclaim its container;
11. understand the result through history and visible clues.
