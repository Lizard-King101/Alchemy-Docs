# Milestones and Roadmap

## Roadmap philosophy

Each milestone should answer one major uncertainty before the project takes on more presentation or content work.

## Completed: Concept selection

### Question

Can a low-art, technically manageable indie game create deep replayability from reusable systems?

### Outcome

The potion-shop concept was selected because compounds, processes, customer constraints, living economics, and knowledge progression can recombine without requiring hundreds of levels or bespoke quests.

## Completed: Alchemy Lab V1

### Question

Can continuous fictional chemistry be fun before any shop game exists?

### Delivered

- four ingredients;
- water and grain spirit;
- extraction from whole or crushed materials;
- temperature and time;
- catalysts;
- thermal breakdown;
- filtering;
- emergent color and effects;
- sample comparison;
- deterministic engine tests.

### Result

Yes. The same ingredients produced meaningfully different results through process history.

## Completed: Physical Chemistry Contract v0.1

### Question

Can the chemistry rules be formalized before the compound universe grows?

### Delivered

- phase model;
- solvent model;
- evaporation;
- apparatus modes;
- partitioning;
- emulsions;
- reactions;
- reaction competition;
- crystallization;
- precipitation;
- matter invariants;
- Codex plan and schemas.

## Completed: Alchemy Codex v0.2.0, Stages 1 and 2

### Question

Can chemistry become one validated, visualized, data-driven source of truth?

### Delivered

- YAML authoring;
- JSON Schemas;
- validation and audit;
- deterministic compilation;
- runtime and debug bundles;
- 40 compounds;
- 36 reactions;
- interactive reaction map;
- topology tests.

## Completed: Alchemy Lab V2

### Question

Can the Codex drive the full physical chemistry contract without compound-specific engine logic?

### Delivered

- water, ethanol, and oil;
- open, covered, reflux, and distillation modes;
- solvent drift and volatile transfer;
- phase partitioning;
- interface reactions;
- stirring and emulsions;
- separatory funnel;
- crystallization and redissolution;
- filtration;
- receiver vessels;
- simultaneous reaction competition;
- matter audit;
- 10 protocols;
- 17 deterministic tests.

### Result

Yes. The current laboratory is already compelling as a sandbox.

## Completed: Repository consolidation v0.1.0

### Question

Can the prototypes, Codex, product direction, story work, and milestone plans become one agent-friendly local repository?

### Delivered

- active Codex and V2 laboratory in one tree;
- historical archives preserved;
- root build and test commands;
- Codex synchronization;
- full design documentation;
- coding-agent guide;
- detailed V2.1a specification.

## Active: V2.1a, Ingredients, Processing, and Persistent Storage

### Primary question

Do natural ingredients, limited storage, and deterministic time turn the laboratory engine into a satisfying game loop?

### Scope

- ingredient schema;
- ingredient lots;
- source matrices;
- drying and crushing;
- extraction from natural material;
- four starter ingredients;
- clean and filled containers;
- limited shelf, cabinet, and cold-box slots;
- labels and notes;
- versioned saves;
- offline deterministic simulation;
- return summary;
- basic Ingredient Forge;
- formula and provenance foundation.

### Exit gate

A player can process one lot in different ways, bottle the results, store them under different conditions, return later, observe deterministic changes, preserve useful byproducts, and reclaim containers.

See [Current Milestone V2.1a](../planning/CURRENT_MILESTONE_V2_1A.md).

## Next: V2.1b, Knowledge, Reagents, and Assays

### Primary question

Can a player reason about hidden chemistry using manufactured evidence rather than full debug visibility?

### Scope

- Player Mode;
- knowledge stages;
- sourced claims;
- books and instructions;
- reagent formulas;
- player-made reagent bottles;
- aliquot sampling;
- four initial assay families;
- deterministic interference and inconclusive results;
- notebook links to formulas and stored samples.

### Exit gate

A new player can identify or practically characterize a hidden material through observation, a book claim, controlled processing, and a manufactured reagent without exact compound numbers.

## Next: V2.2, Commission Bench

### Primary question

Can the chemistry produce satisfying outcome-based requests rather than fixed recipe orders?

### Scope

- commission schema;
- customer constraints;
- clarification questions;
- dosage and delivery form;
- stability and side-effect evaluation;
- payment and reputation outcomes;
- six to twelve laboratory briefs;
- generated commission variants;
- authored story commissions;
- customer feedback as evidence.

### Exit gate

The same request can be completed through several valid chemical routes, and different ingredient lots or market conditions change the best choice.

## Next: V3, Shop and Living Economy

### Primary question

Can material acquisition, customers, storage, and progression sustain a daily management loop?

### Scope

- shop counter;
- suppliers;
- lot pricing;
- shortages and seasonal events;
- purchasing and special orders;
- reputation;
- customer relationships;
- storage and equipment upgrades;
- garden or greenhouse foundation;
- daily and weekly loop;
- story-event hooks.

### Exit gate

A multi-day playtest produces meaningful economic tradeoffs, changing formulas, storage pressure, and varied commissions without a content-heavy quest list.

## Next: Godot vertical slice

### Primary question

Can the proven systems translate into a charming, readable game presentation?

### Scope

- Godot project foundation;
- Codex import;
- chemistry-engine parity or integration;
- laboratory scene;
- shelf scene;
- shop-counter scene;
- notebook UI;
- town map;
- save integration;
- audio and basic art direction;
- one week of vertical-slice progression.

### Required before starting

- stable ingredient and save schemas;
- stable Player Mode information model;
- proven commission loop;
- canonical experiment fixtures for parity tests.

## Later: Narrative and content alpha

### Scope

- approved story premise;
- recurring customer cast;
- first chapter;
- supplier relationships;
- books and schools of alchemy;
- eight or more ingredients;
- broader commission catalog;
- tuning of economy and progression;
- first complete visual pass.

## Later: Public demo

Potential demo shape:

- seven to fourteen in-game days;
- four to eight ingredients;
- one complete chemistry specialization plus cross-branch interactions;
- persistent storage and offline changes;
- books and assays;
- shop economy;
- recurring customers;
- one narrative arc;
- strong save stability;
- onboarding and accessibility;
- telemetry or structured playtest logging.

## Systems intentionally deferred

- full walkable overworld;
- combat;
- detailed gathering exploration;
- pressure-vessel simulation;
- gas chemistry beyond useful vapor abstraction;
- container contamination and cleaning quality;
- real molecular structures;
- hundreds of ingredients;
- multiplayer;
- voice acting;
- complex character animation;
- full automation before manual procedures are proven.

## Milestone discipline

A feature enters the current milestone only when it supports the milestone’s primary question. Other useful ideas remain documented in the backlog rather than smuggling scope into implementation.
