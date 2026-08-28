# Current Milestone: Alchemy Lab V2.1a

## Title

**Ingredients, Processing, and Persistent Storage**

## Current checkpoint, 2026-08-25

V2.1a is in milestone closeout. Its central player loop is working in both the source and standalone browser builds.

| Area | Status | Remaining gap |
|---|---|---|
| Codex ingredients and lot generation | Core complete | Four additional fixed lot fixtures and focused Emberroot/Bloodroot path coverage |
| Processing and extraction | Core complete | Optional pressing/retained-liquid refinement and composable dried-plus-crushed state |
| Containers, slots, transfers, and labels | Core complete | Notes, tags, warnings, linked-lot metadata, and modified timestamps |
| Save and offline simulation | Functional | Migration fixtures, unknown-ID policy coverage, and non-blocking large-inventory handling |
| Player-facing persistent lab | Functional | Developer reservoir inspector, comparison sweep, and campaign lot/run export |
| Provenance and formula runs | Partial | Formula-run aggregation and developer history view |
| Milestone acceptance | Partial | Automate the full two-path Moonflower exit scenario and validate the loop without exact compound visibility |

Recommended closeout order:

1. formula-run aggregation and event-history view;
2. Developer Mode reservoir inspection plus lot/run export;
3. missing lot fixtures and Emberroot/Bloodroot path tests;
4. richer label metadata and save migration fixtures;
5. large-inventory stepping/performance policy;
6. full two-path Moonflower end-to-end acceptance test and tuning review.

Pressing is not a blocker because the accepted scope requires filtering **or** pressing, and the auditable filtration path is complete. Knowledge-aware summary wording depends on the minimal V2.1b knowledge-stage model and may be completed at that boundary.

### Godot receiving-pour interoperability, 2026-08-27

The browser now exposes one dependency-free `gravity-transfer.js` command and
compound-level JSON fixture for the separately authorized Godot receiving-pour
vertical slice. The command moves requested polar/oil volume, enforces
destination capacity, and returns explicit accepted and spilled slices without
mutating caller snapshots. Godot mirrors only this frozen operation and runs
the same fixture in its bench self-check.

This does not change V2.1a's **full Godot port** exclusion. The browser remains
authoritative for reactions, extraction, storage, saves, and all wider
chemistry. Decision D-024 and Godot ADR-005 record the interoperability seam.

## Implementation progress

Completed on 2026-08-24 as the first narrow V2.1a slice:

- four starter ingredient definitions and structural/semantic validation;
- inline region, season, supplier, grade, and bounded lot profiles;
- normalized runtime and full debug compilation;
- ingredient schema and lot-generator version fields;
- deterministic, order-independent lot generation with resolved composition, mass, moisture, traits, and price inputs;
- generated ingredient summary and fixed wet-season common Moonflower fixture;
- 18 passing Codex tests and all 17 existing Lab V2 regressions.

This completed the scoped work in `planning/CODEX_FIRST_TASK.md`, not all of Workstreams A-D. Persistence and UI were completed in later slices recorded below.

Completed next engine slice on 2026-08-24:

- proportional, repeatable lot division with conserved compounds and source-lot lineage;
- whole, dried, and crushed portion state with one-way preparation history;
- serializable ingredient source reservoirs attached to vessel state;
- generic extraction from reservoir to polar/oil phases using authored matrix and form data;
- temperature, mixing, and solvent-character extraction modifiers;
- extraction before the frozen reaction snapshot, allowing extraction and ordinary chemistry to overlap;
- source-reservoir integration in the matter audit;
- 23 passing Lab engine tests alongside all 18 Codex tests.

Completed physical-processing slice on 2026-08-24:

- deterministic drying from whole to dried portions with authored volatile-retention behavior;
- typed drying-loss records that reconcile removed moisture and every affected compound;
- one-way crushing with preserved mass, composition, lineage, and preparation history;
- filtration of active ingredient matrices into an explicit vessel-owned filter cake;
- dissolved phases remain untouched while unextracted source reservoirs remain auditable in the cake;
- exact filter-cake serialization and source-ID collision protection;
- a Silver Moss timing regression proving that early filtration prevents later catalyst extraction;
- 27 passing Lab engine tests alongside all 18 Codex tests.

At that checkpoint, pressing, ingredient-facing UI, and offline persistence were still open. The UI and offline work were completed in later slices. Pressing and dried-plus-crushed combination state remain optional refinements.

Completed container and save-foundation slice on 2026-08-24:

- clean containers with no mixture state and filled containers that own one exact vessel snapshot;
- initial vial, bottle, and flask capacities plus typed workbench, shelf, cabinet, and cold-box slots;
- atomic storage moves with slot-class and capacity enforcement;
- exact full-container ownership transfer that returns the source to a truly clean state;
- explicit discard-loss records containing the complete removed mixture state;
- save schema and offline-step-policy versions in compiled Codex metadata;
- canonical versioned save serialization for lots, portions, processing losses, storage, labels, and exact vessel state;
- strict load validation and independent repeated deserialization without rerolling or advancing time;
- 33 passing Lab engine/model tests alongside all 18 Codex tests.

At that checkpoint, partial transfers, storage-time behavior, migrations, and player-facing persistence UI remained open.

Completed stored-matter and offline slice on 2026-08-24:

- proportional partial liquid transfers into clean containers with strict capacity enforcement;
- clear sampling that leaves suspended and settled solids behind;
- mixed sampling that requires explicit agitation and transfers proportional solid matter;
- transfer provenance with source, destination, volume, time, and sampling mode;
- generic environment modifiers for workbench, open shelf, dark cabinet, and cold box;
- exact vessel rehydration and matter-ledger rebasing before stored simulation;
- the same chemistry engine for foreground and offline stepping;
- safe passive storage state that disables active heating, distillation, and mixing;
- configurable elapsed-time caps that still update the timestamp atomically and idempotently;
- observable-only return summaries for solids, sediment, volume, layers, cloudiness, and color;
- one summarized provenance event per advanced filled container;
- deterministic shelf/cabinet/cold-box divergence and exact foreground/offline parity tests;
- 38 passing Lab engine/model tests alongside all 18 Codex tests.

At that checkpoint, player-facing inventory/storage UI, large-save stepping, knowledge-aware summary wording, and migrations were still open. The player-facing integration was completed in the next slice.

Completed player-loop integration slice on 2026-08-24:

- a dependency-free browser lot generator with byte-for-byte parity against the canonical Python Moonflower fixture;
- ingredient source-profile, visible-trait, drying, crushing, and vessel-allocation controls;
- exact bottling that removes matter from the source vessel rather than cloning it;
- preparation labels, typed location moves, clear/mixed partial sampling, vessel restoration, and explicit discard controls;
- canonical local campaign save/load with an in-memory fallback for restricted browser origins;
- manual elapsed-time preview and load-time advancement through the same capped offline policy;
- observable-only return summaries in the playable interface, with exact composition kept behind Developer details;
- source and standalone browser coverage for lot generation, processing, bottling, sampling, persistence, offline advancement, and restoration;
- 40 passing Lab engine/model tests alongside all 18 Codex tests.

The authoritative closeout list is the current-checkpoint table above. The largest remaining pieces are formula/provenance aggregation, developer inspection/export, missing fixtures and ingredient-path coverage, richer metadata, migrations, large-inventory handling, and the full milestone exit test.

## Milestone question

Can natural ingredients, limited physical storage, and deterministic elapsed time turn the proven chemistry engine into a compelling player loop?

## Product outcome

At the end of this milestone, the laboratory should no longer feel like a developer bench stocked with pure compounds. It should feel like a place where a player acquires uncertain natural materials, processes them, preserves mixtures and byproducts, labels their own work, and returns to find meaningful changes.

## In scope

- ingredient schema and validation;
- ingredient lots;
- deterministic lot generation;
- ingredient source matrices;
- drying;
- crushing;
- soaking and extraction through the existing vessel engine;
- filtering or pressing spent matrix;
- Moonflower;
- Emberroot;
- Silver Moss;
- Bloodroot;
- clean and filled containers;
- vial, bottle, and flask capacities;
- limited workbench and storage slots;
- open shelf, dark cabinet, and cold box;
- custom labels and notes;
- provenance foundation;
- versioned save format;
- foreground and offline persistence;
- observable return summary;
- formula-run recording foundation;
- basic Ingredient Forge or developer ingredient inspector;
- deterministic tests and migration fixtures.

## Out of scope

- cross-contamination;
- washing quality or residue;
- final book and knowledge UI;
- manufactured assay reagents;
- complete Player Mode information hiding;
- customer commissions;
- shop economy runtime;
- final story implementation;
- full Godot port;
- eight-ingredient roster;
- pressure or gas chemistry;
- detailed cultivation;
- automation or assistants.

## Non-negotiable rules

1. Containers are only `clean` or `filled`.
2. A clean container has no mixture state.
3. A filled container owns one exact vessel state.
4. Lot composition resolves once and is saved.
5. Extraction conserves compounds between ingredient reservoir and vessel phases.
6. Existing phase, reaction, solid, and audit behavior must remain generic.
7. No named ingredient branches in the engine.
8. Offline simulation is deterministic and idempotent.
9. Return summaries reveal observations, not hidden exact chemistry.
10. Existing Codex and Lab V2 tests continue to pass.

## Workstream A: Repository and schema foundation

### A1. Add ingredient directories and schemas

Deliverables:

```text
packages/alchemy-codex/data/ingredients/
packages/alchemy-codex/data/ingredient-modifiers/
packages/alchemy-codex/schemas/ingredient.schema.json
packages/alchemy-codex/schemas/ingredient-lot-profile.schema.json
```

Requirements:

- validate baseline compounds against Codex IDs;
- validate preparation forms;
- validate matrix parameters;
- validate region, season, supplier, and grade modifiers;
- support maturity status;
- include author-facing design notes for intended route, trap, clues, and alternate product;
- keep authoring notes out of lean runtime bundle where appropriate.

### A2. Extend Codex compiler

Deliverables:

- ingredient definitions in debug bundle;
- normalized runtime ingredient data;
- ingredient source-file manifest;
- ingredient validation and duplicate-ID checks;
- generated ingredient coverage report.

Acceptance:

- modifying ingredient YAML changes generated runtime data without engine edits;
- broken compound references fail the build;
- deterministic compilation remains stable.

### A3. Add repository data-version fields

Deliverables:

- ingredient schema version;
- save schema version constant;
- lot-generation version;
- offline-step-policy version.

## Workstream B: Ingredient lots

### B1. Deterministic lot generator

Inputs:

- ingredient definition;
- region;
- season;
- supplier;
- grade;
- explicit seed.

Outputs:

- exact compound amounts;
- moisture;
- mass;
- visible traits;
- price inputs;
- lot ID and generation metadata.

Requirements:

- same inputs and seed produce identical output;
- generated output is saved, not regenerated during load;
- bounded variation cannot create negative quantities;
- visible traits derive from actual modifiers where possible.

### B2. Lot division

The player or developer can divide a lot into portions.

Requirements:

- mass and compounds split proportionally;
- no compound duplication or loss;
- portions retain source lot reference;
- each portion receives a unique instance ID;
- a portion may have its own preparation history.

### B3. Starter lot fixtures

Create deterministic fixtures for:

- wet-season common Moonflower;
- dry premium Moonflower;
- resin-rich Emberroot;
- low-grade mineral-heavy Silver Moss;
- common Bloodroot with substantial Mordrine.

## Workstream C: Ingredient matrices and processing

### C1. Source-matrix state

Add ingredient sources to vessel state.

Track:

- lot portion ID;
- matrix type;
- remaining mass;
- remaining compounds;
- retained solvents;
- moisture;
- preparation form;
- particle state;
- extraction modifiers;
- spent state.

### C2. Generic extraction step

For each compound in each ingredient source:

- calculate solvent accessibility;
- apply matrix and form modifiers;
- apply temperature and mixing modifiers;
- transfer compound from source reservoir into polar or oil phase;
- respect compound affinity and available phase volumes;
- audit matter.

Requirements:

- whole and crushed behave differently;
- water, spirit, and oil choices matter;
- matrix extraction can continue while reactions occur;
- extraction does not teleport the entire ingredient instantly;
- filtering can remove spent matrix without deleting dissolved compounds.

### C3. Drying

First implementation options:

- developer or UI action that advances a portion under a drying environment;
- deterministic moisture loss;
- compound-specific volatile retention;
- preparation-state update;
- history event.

### C4. Crushing

Requirements:

- whole to crushed state;
- extraction-rate increase;
- optional oxidation or debris modifiers;
- one-way for a portion;
- history event.

### C5. Filtering and pressing matrix

Filtering:

- removes source matrix and existing solids to filter cake according to current V2 rules;
- leaves dissolved phases.

Pressing, if included:

- recovers retained liquid;
- may carry more fine debris;
- remains a generic process.

## Workstream D: Four starter ingredients

### D1. Moonflower

Must demonstrate:

- water-assisted Veiloside activation;
- Somnine preservation under gentle heat;
- silent Somnine degradation under excessive heat;
- Lunal Salt crystallization potential;
- visible lot differences.

### D2. Emberroot

Must demonstrate:

- Emberic Acid extraction;
- Vigilene or stimulant branch presence;
- volatile Pyrrhol behavior;
- open-heat loss and acid concentration;
- competition with dream chemistry.

### D3. Silver Moss

Must demonstrate:

- Argent Resin catalysis;
- catalyst phase or suspension behavior;
- early-filtering trap;
- Verdant Salt utility;
- mineral-heavy lot variation.

### D4. Bloodroot

Must demonstrate:

- Vitae Glycoside activation;
- co-extracted Mordrine;
- purification with Verdant Salt;
- filterable Mordate;
- a useful restorative route and at least one alternate product.

## Workstream E: Containers and storage

### E1. Container definitions

Initial types:

- 5 mL test vial;
- 50 mL bottle;
- 150 mL storage flask.

Track:

- capacity;
- slot class;
- closure retention;
- light protection;
- active-apparatus compatibility;
- filled or clean state.

### E2. Exact transfers

Requirements:

- choose source, destination, and amount;
- enforce capacity;
- transfer solvents, dissolved compounds, suspended material, and sampled phases correctly;
- settled solids remain unless deliberately suspended or transferred;
- source and destination audits reconcile;
- full transfer returns source container to clean;
- explicit discard returns container to clean and records a loss event.

### E3. Storage locations

Initial locations:

- workbench;
- open shelf;
- dark cabinet;
- cold box.

Requirements:

- typed slot capacity;
- move validation;
- environment values;
- UI or developer representation;
- no silent overflow.

### E4. Labels and notes

Track:

- freeform name;
- tags;
- warning;
- notes;
- linked lot IDs;
- linked formula run;
- created and modified timestamps.

Labels do not alter actual state.

## Workstream F: Save and offline simulation

### F1. Versioned save model

Minimum save fields:

- save version;
- game version;
- Codex version and hash;
- created, saved, and last-simulated timestamps;
- containers;
- ingredient lots and portions;
- storage locations;
- formula-run foundation;
- settings;
- migration history.

### F2. Serialization round trip

Requirements:

- exact compound and solvent state restored within numeric tolerance;
- no reaction occurs merely from rendering or loading;
- IDs validated;
- invalid negative or non-finite values rejected;
- backup or test fixture strategy documented.

### F3. Offline stepping

Requirements:

- elapsed time calculated once;
- active controls enter safe passive state;
- storage environment applied;
- large duration handled without freezing the UI;
- foreground versus offline result parity within tolerance;
- `last_simulated_at` updated only after successful simulation and save;
- no double advancement on immediate reload.

### F4. Return summary

Compare player-observable state before and after.

Initial event classes:

- crystal formation;
- crystal redissolution;
- sediment settling;
- layer separation;
- emulsion clearing;
- meaningful volume loss;
- color shift;
- opacity shift;
- known reaction completion;
- stability estimate change, only when knowledge permits.

## Workstream G: Formula and provenance foundation

### G1. Event recording

Record:

- lot division;
- preparation changes;
- additions;
- heat targets;
- apparatus;
- mixing;
- transfers;
- filtration;
- storage moves;
- offline advancement;
- label changes;
- discard.

### G2. Formula-run view

First version may be developer-facing.

Must show:

- source lots;
- ordered events;
- final containers;
- duration;
- important observations;
- run ID.

Version comparison UI can remain V2.1b if the event model exists now.

## Workstream H: Ingredient Forge foundation

The first Forge may be a panel inside the lab or a small separate static page.

Required features:

- choose ingredient definition and lot modifiers;
- enter or generate seed;
- inspect actual hidden composition;
- add a portion to a vessel;
- compare whole versus crushed;
- compare solvent choices;
- display remaining reservoir and extracted amount;
- run a small protocol sweep;
- export lot and run state for tests.

## UI minimum

The milestone may retain developer styling.

It must make these concepts understandable:

- ingredient lots and visible traits;
- whole, dried, or crushed state;
- container capacity;
- clean or filled state;
- storage slots;
- custom labels;
- last changed time;
- overnight summary;
- source reservoir versus extracted chemistry in Developer Mode.

## Test plan

See [Acceptance Test Catalog](ACCEPTANCE_TESTS.md).

Minimum automated groups:

- Codex ingredient validation;
- deterministic lot generation;
- lot division conservation;
- extraction behavior;
- matrix filtration;
- container transfer and capacity;
- clean or filled lifecycle;
- storage slot enforcement;
- save round trip;
- offline parity and idempotence;
- return-summary events;
- existing V2 regression suite.

## Milestone exit scenario

The following end-to-end scenario must work:

1. Generate or acquire one wet-season Moonflower lot.
2. Divide it into two equal portions.
3. Dry one portion and leave one fresh.
4. Crush one and leave one whole.
5. Extract them using different solvent ratios.
6. Bottle each result in a clean container.
7. Give each a custom label.
8. Store one on the open shelf and one in the cold box.
9. Save and close.
10. Advance a known elapsed duration.
11. Reload exactly once.
12. See a return summary with distinct observable changes.
13. Inspect crystal, layer, volume, or color differences.
14. Transfer useful solids or liquid into another clean container.
15. Discard the least useful preparation and recover its clean bottle.
16. Confirm total matter and explicit losses reconcile.
17. Review the event history explaining the two procedures.

## Definition of done

- All in-scope data validates.
- Root build succeeds.
- Root deterministic tests pass.
- No named ingredient logic exists in the generic engine.
- Existing V2 protocols behave within accepted ranges.
- Save and offline fixtures are stable.
- Documentation and decision log reflect implemented behavior.
- A packaged standalone or local build is available for hands-on testing.
