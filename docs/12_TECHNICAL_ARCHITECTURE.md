# Technical Architecture

## Architecture goal

Keep chemistry, game data, persistence, and presentation separated so the proven web systems can later move into Godot without rewriting the rules.

## Current repository layers

```text
packages/alchemy-codex/
    Human-authored chemistry data
    Schemas and validation
    Compiler and graph generation
    Runtime and debug JSON

apps/alchemy-lab/
    Generic continuous chemistry engine
    Static browser UI
    V2 tuning overlays and protocols
    Regression tests

scripts/
    Root build, test, synchronization, and packaging

docs/ and planning/
    Product source of truth and milestone specifications
```

## Current data flow

```text
YAML under packages/alchemy-codex/data/
        ↓
Schema and semantic validation
        ↓
Codex compilation
        ↓
chemistry.runtime.json
chemistry.debug.json
reaction graph and audits
        ↓
scripts/sync_codex_to_lab.py
        ↓
apps/alchemy-lab/codex-snapshot/
        ↓
V2 tuning and protocol overlays
        ↓
chemistry-data.js
        ↓
Generic AlchemyEngine
        ↓
Static web UI and tests
```

## Authoritative data

### Chemistry

Authoritative:

```text
packages/alchemy-codex/contract/
packages/alchemy-codex/data/
packages/alchemy-codex/schemas/
```

Generated, never hand-edited:

```text
packages/alchemy-codex/generated/
```

Synchronized runtime snapshot:

```text
apps/alchemy-lab/codex-snapshot/
```

### Product decisions

Authoritative:

```text
docs/15_DECISION_LOG.md
planning/CURRENT_MILESTONE_V2_1A.md
```

Proposals and alternatives must not silently become accepted behavior.

## Root commands

### Build

```bash
python scripts/build_all.py
```

Steps:

1. build and validate the Codex;
2. copy generated Codex outputs into the lab snapshot;
3. rebuild browser data;
4. rebuild the standalone HTML;
5. rebuild the lab manifest.

### Test

```bash
python scripts/test_all.py
```

Runs:

- Codex unit tests;
- deterministic chemistry-engine tests.

Optional browser smoke test:

```bash
python scripts/test_all.py --ui
```

### Serve

```bash
python apps/alchemy-lab/serve.py
```

## Current lab architecture

### `simulation.js`

Responsibilities:

- vessel state;
- temperature;
- solvents and phases;
- evaporation and vapor transfer;
- partitioning;
- reactions;
- reaction competition;
- solids and crystallization;
- emulsions;
- separation and filtration;
- derived effects and appearance;
- matter audit;
- deterministic stepping.

It must remain generic. Compound IDs may appear in data and tests, not named engine branches.

### `app.js`

Responsibilities:

- browser controls;
- rendering;
- protocol selection;
- user interaction;
- inspector panels;
- timeline and log;
- export.

### `campaign-ui.js`

Responsibilities:

- deterministic lot and preparation controls;
- container inventory, labels, storage moves, samples, and vessel transfer;
- local campaign save/load;
- elapsed-time preview and observable return summaries.

### `chemistry-data.js`

Generated browser module that combines:

- compiled Codex data;
- V2 tuning overlay;
- controlled protocol data.

### `data/v2-tuning.json`

Prototype-specific numerical overrides. These let simulation tuning change without mutating conceptual Codex topology prematurely.

### `data/presets.json`

Canonical protocols and controlled mixtures for regression, demonstration, and manual testing.

## V2.1a architecture additions

Implementation status as of 2026-08-24: `lot-generator.js` reproduces canonical deterministic lots in the browser. `ingredient-model.js` owns lot portions and physical preparation. `simulation.js` owns generic chemistry, environment modifiers, vessel rehydration, ledger rebasing, and exact removal of bottled vessel state. `storage-model.js` owns containers, typed slots, exact and partial transfers, sampling modes, and loss/provenance records. `save-model.js` owns schema-versioned canonical serialization and strict restoration. `offline-simulation.js` applies storage environments, advances filled containers through the foreground engine exactly once, and produces observable summaries. `campaign-ui.js` connects those boundaries to ingredient, container, local-persistence, and return-summary controls. Background stepping, knowledge-aware summaries, pressing, and migrations remain pending.

Module boundaries:

### Ingredient model

Responsibilities:

- ingredient definitions;
- preparation forms;
- source reservoirs;
- matrix extraction;
- drying and crushing state;
- lot generation;
- lot-visible and hidden properties.

### Container model

Responsibilities:

- clean or filled state;
- type and capacity;
- location and slot compatibility;
- label and player notes;
- contained vessel-state ownership.

### Storage model

Responsibilities:

- storage locations;
- slot enforcement;
- environmental conditions;
- moving containers;
- active bench positions.

### Save model

Responsibilities:

- versioning;
- Codex compatibility metadata;
- serialization and migration;
- timestamps;
- containers;
- lots;
- knowledge;
- formulas;
- inventory and progression.

### Offline simulation

Responsibilities:

- elapsed-time calculation;
- safe stepping policy;
- storage environment application;
- idempotence;
- observable-change diff;
- return summary.

### Formula history

Responsibilities:

- event recording;
- procedure versions;
- comparisons;
- links to lots, containers, outcomes, and knowledge.

## Ingredient extraction integration

Ingredient compounds should enter the existing engine through a source-matrix inventory.

Implemented engine flow:

```text
Ingredient lot portion
→ ingredient source object in vessel
→ current preparation form and matrix accessibility
→ extraction-rate calculation per compound
→ transfer from source reservoir to polar or oil phase
→ ordinary chemistry engine takes over
```

Matter conservation includes both active ingredient source reservoirs and filtered matrix reservoirs. Drying returns a separate typed loss record so removed moisture and compounds stay explicit without attaching a duplicable accounting record to portions that may later be divided.

The engine should not create a special result when a named herb is added. It only evaluates matrix and compound data.

## Persistent-state strategy

A filled container owns a serializable vessel state.

Conceptually:

```text
Container
├── metadata and label
├── storage location
└── VesselState
    ├── solvents
    ├── compounds by phase
    ├── solids
    ├── source matrices
    ├── apparatus-safe passive state
    ├── environment
    └── history references
```

A clean container has no `VesselState`.

## Save versioning

Every save should include:

- save schema version;
- game build version;
- Codex version;
- Codex hash;
- created timestamp;
- last simulated timestamp;
- migration history.

Avoid copying full compound definitions into the save. Store IDs and physical state. A migration layer handles renamed or retired IDs.

## Deterministic randomness

Randomness is allowed for generating context, but it must become saved fact.

Examples:

- ingredient lot composition;
- supplier stock;
- customer generation;
- market event selection.

Use:

- explicit seed;
- deterministic generator;
- resolved output stored in save;
- no reroll on load.

Chemistry stepping itself should not require random rolls for core outcomes.

## Offline stepping strategy

Potential approach:

1. calculate elapsed seconds;
2. clamp to a configurable maximum for safety;
3. divide into periods based on current rates and event horizons;
4. step deterministically;
5. record major observable events;
6. compare before and after snapshots;
7. update `last_simulated_at` atomically.

For the first implementation, fixed larger steps with convergence tests may be sufficient. Performance optimization should follow correctness tests.

## Matter audit extension

The V2 audit currently accounts for vessels, receivers, compound filter cake, active ingredient reservoirs, filtered matrix reservoirs, additions, and losses.

V2.1a should add:

- stored containers;
- discard ledger;
- delivered or sold material ledger;
- exact transfers between containers;
- offline simulation consistency.

## Web-first rationale

The web prototype remains useful because it offers:

- fast reloads;
- direct data inspection;
- simple standalone distribution;
- automated Node tests;
- easy graphing and debug panels;
- low friction for Codex iteration.

This is not a commitment to ship the final game in the browser.

## Godot integration direction

Two viable paths exist later.

### Option A: Port the engine to GDScript

Pros:

- native Godot debugging;
- no JavaScript bridge;
- straightforward save and scene integration.

Cons:

- duplicate implementation risk;
- requires strong cross-language regression fixtures.

### Option B: Keep a shared language runtime

Potentially use C#, GDExtension, or another shared core.

Pros:

- closer code reuse;
- one engine implementation.

Cons:

- higher technical complexity;
- may be unnecessary for an indie-scale project.

### Current recommendation

Keep the data formats engine-neutral and postpone the language decision. When the Godot vertical slice begins, use canonical experiments and serialized fixtures to verify parity.

## Canonical experiment fixtures

Every meaningful chemical rule should have a repeatable fixture specifying:

- starting state;
- actions;
- elapsed time;
- expected outcome ranges;
- observable events;
- conservation tolerance.

The same fixtures can validate:

- web engine;
- offline stepping;
- save round trips;
- future Godot implementation.

## Dependency philosophy

Prefer dependency-light tooling while systems are evolving.

Current required Python packages:

- PyYAML;
- jsonschema.

Node is used for engine tests. The lab itself has no runtime package dependency.

Frameworks may be introduced later only when they solve a concrete problem such as complex authoring tools, not as a default rewrite.

## Security and save integrity

For a local single-player prototype:

- prioritize stable serialization and migration;
- validate loaded IDs and amounts;
- reject negative or non-finite values;
- retain backup saves before migration;
- include checksums or hashes for corruption detection later;
- do not treat local save tampering as a primary threat.

## Documentation generation

The Codex should eventually generate:

- compound pages;
- reaction graph;
- temperature lanes;
- solvent-affinity map;
- crystallization map;
- ingredient-to-compound coverage;
- trap coverage matrix;
- progression map;
- canonical experiment report.

Generated documents should remain outputs. Human-maintained product decisions live separately.
