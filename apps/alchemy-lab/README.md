# Alchemy Lab V2

A static, data-driven proof of concept for the fictional chemistry system behind the potion-shop game. V2 executes a vertical slice of the **Alchemy Codex 0.2.0** with continuous solvent, phase, reaction, crystallization, separation, and apparatus behavior.

The simulation is intentionally a developer laboratory rather than the final shop game. It exposes enough of the machinery to answer the important question: can the same starting matter produce meaningfully different preparations through solvent choice, heat, time, mixing, order of operations, and purification?

## Quick start

The easiest entry point is:

```text
alchemy-lab-v2-standalone.html
```

Open it directly in a modern desktop browser. It contains the interface, Codex snapshot, and engine in one file. No installation, web server, framework, or internet connection is required.

The normal multi-file version also works by opening:

```text
index.html
```

An optional local server is included for browsers with unusually strict local-file settings:

```bash
python serve.py
```

A wide desktop window is recommended because this is an information-dense developer sandbox.

## What V2 simulates

- Water and ethanol as one continuously changing polar phase
- Carrier oil as a separate nonpolar phase
- Compound partitioning between polar and oil phases
- Open, covered, reflux, and distillation apparatus modes
- Preferential solvent evaporation and receiver collection
- Volatile compound transfer during distillation
- Still, gentle, and vigorous mixing
- Interface contact and emulsion formation
- Separatory-funnel transfers with contamination based on emulsion quality
- Data-driven synthesis, hydrolysis, decomposition, oxidation, complexation, and reversal reactions
- Catalysts, condition blockers, and shared-reactant competition
- Dynamic solubility, supersaturation, nucleation, crystal growth, settling, redissolution, and antisolvent crystallization
- Filtration into an auditable filter cake
- Serializable ingredient source reservoirs with proportional lot division
- Deterministic drying with explicit moisture and compound loss records
- One-way, matter-conserving crushing with preparation history
- Time-step extraction driven by matrix, form, solvent, temperature, and mixing data
- Ingredient-matrix filtration into a serializable filter cake without removing dissolved chemistry
- Clean and filled container ownership with vial, bottle, and flask capacities
- Typed workbench, shelf, cabinet, and cold-box slot enforcement
- Exact full-state container transfer and explicit discard-loss records
- Versioned canonical save/load for lots, portions, losses, storage, and filled vessels
- Proportional clear/mixed sampling with explicit settled-solid transfer rules
- Deterministic storage environments and foreground-parity offline advancement
- Idempotent elapsed-time caps, passive storage controls, observable summaries, and provenance
- Browser lot generation with byte-for-byte parity against the canonical Python fixture
- Player controls for ingredient preparation, bottling, labels, storage, partial samples, local saves, and returns
- Continuously derived color, cloudiness, acidity index, and potion effects
- A matter ledger covering every vessel, ingredient reservoir, receiver, filter cake, and recorded loss

The core engine contains no named branches for Somnine, Oneirite, Aetherveil, Dreamglass, or any other vertical-slice compound. Those outcomes come from compiled Codex data.

## Using the lab

### Start with a protocol

The protocol selector contains ten canonical setups. Select one and the lab loads it immediately. The card underneath explains the intended observation, but it does not prevent alternate outcomes.

### Change the environment

Use the temperature target, apparatus mode, and mixing controls. The **Run** button advances continuously at 1×, 5×, or 20×. The `+1s`, `+10s`, and `+60s` controls make repeatable comparisons easier while paused.

### Add matter

Solvent products contribute actual water, ethanol, and oil fractions. Reagents can be placed automatically or forced into a specific phase for engine testing. The three reference mixtures remain available as controlled inputs. The persistent-laboratory panel can also generate any of the four authored ingredients from a deterministic source profile, show its visible traits, dry or crush it, and add the resulting portion to the selected vessel.

### Store and return

Bottle the selected vessel to move its exact physical state into the smallest compatible clean container. Preparations can be labeled, moved among compatible storage locations, split as clear or explicitly mixed samples, returned to an empty vessel, or discarded into an explicit loss record. Local save/load preserves generated lots and container state; return preview advances filled containers through the same deterministic engine and reports only observable changes.

### Inspect what happened

The right-hand inspector exposes:

- overview and derived effects
- every compound by physical state
- active and blocked reactions with reasons
- saturation and solid inventories
- the global conservation audit

The central log records observed reactions, crystallization, transfers, apparatus changes, and subtle breakdown clues.

### Isolate products

Stop mixing and allow an emulsion to settle before using the layer-transfer controls. Distillation routes vapor to a chosen receiver. Filtration moves suspended and settled compounds plus any ingredient source matrices into explicit filter-cake state without deleting matter or removing dissolved chemistry.

## Canonical protocols

| Protocol | Main system under test |
|---|---|
| Blank Lab | Freeform construction |
| Gentle Veil Activation | Water-assisted activation while preserving a delicate sedative |
| Open-Vessel Overheat | Preferential spirit loss plus visible and silent thermal breakdown |
| Catalyzed Oneirite | Low-temperature catalyst advantage |
| Shared-Acid Competition | Simultaneous demand for a limited reagent |
| Aetherveil Interface | Oil-polar interface chemistry, stirring, and emulsions |
| Dreamglass Crystallization | Product formation followed by crystal growth and settling |
| Lunal Antisolvent | Spirit-induced salt crystallization |
| Aetherol Distillation | Solvent and volatile capture in a real receiving vessel |
| Somnate Liberation | Basic reversal, phase redistribution, and Calxate production |

## Useful experiments

- Compare **Open-Vessel Overheat** under Open and Reflux modes for the same time.
- Run **Aetherveil Interface**, stop stirring, let it settle, then decant the oil into Receiver A.
- Run **Dreamglass Crystallization**, filter the crystals, then inspect the Audit and Solids tabs.
- Add Rectified Spirit to **Lunal Antisolvent** and watch a clear solution become supersaturated.
- Load **Shared-Acid Competition**, change the amount or addition order of Somnine and Veiline, and compare the products.
- Distill **Aetherol Distillation** into Receiver A, switch to Receiver B midway, and compare the fractions.

## Project layout

```text
index.html                         Multi-file interface
alchemy-lab-v2-standalone.html    Single-file playable build
styles.css                        Interface styling
app.js                            UI controller only
campaign-ui.js                   Persistent-laboratory controls and local campaign state
lot-generator.js                 Canonical deterministic browser lot generation
ingredient-model.js               Lot portions, division, drying, crushing, and loss records
simulation.js                     Generic data-driven chemistry engine
storage-model.js                  Containers, typed slots, ownership transfer, and discard
save-model.js                     Versioned canonical persistence and load validation
offline-simulation.js             Stored environments, elapsed-time stepping, and return summaries
chemistry-data.js                 Browser-ready compiled Codex and V2 tuning

data/
  v2-tuning.json                  Simulation overlays and focus compounds
  presets.json                    Protocols and controlled test mixtures

codex-snapshot/
  chemistry.runtime.json          Engine-oriented Codex bundle
  chemistry.debug.json            Full authoring/debug bundle
  reaction-map.html               Interactive topology map
  topology-summary.md             Human-readable topology summary
  chemistry-audit.md              Codex network audit
  ingredient-summary.md           Generated starter-ingredient coverage
  fixtures/                       Deterministic lot fixtures for later engine work

tools/
  build_data.py                   Rebuild browser data from Codex + tuning
  build_standalone.py             Generate the one-file build
  build_manifest.py               Recalculate build metadata and hashes

tests/
  simulation.test.js              Deterministic engine regression suite
  ui_smoke.py                     Headless interaction and rendering smoke test
```

## Build and verification

No third-party JavaScript packages are required.

For the optional browser smoke test, install its Python dependency from the repository root:

```bash
python -m pip install -r apps/alchemy-lab/requirements-ui.txt
```

```bash
npm run build
npm test
npm run test:ui
```

The suite now contains 40 deterministic engine/model tests. `test:ui` also runs the headless interaction/rendering smoke test using Python Playwright and a local Chromium installation, including the complete ingredient-to-storage round trip; the engine/model tests need only Node.js.

## Current boundaries

- Numeric rates and thresholds are prototype tuning, not final balance.
- Controlled compounds and reference mixtures remain Developer Mode inputs alongside the new ingredient-lot controls.
- Local campaign persistence covers lots, loose portions, processing losses, container storage, labels, and stored vessel chemistry. Filesystem save slots and migrations belong to later slices.
- Offline stepping is currently synchronous and capped by caller policy. Background-worker stepping for very large saves remains open.
- Return summaries intentionally stay observable-only; knowledge-aware specificity remains open.
- Pressing and combined dried-and-crushed states are deferred until retained liquid and composable preparation properties are modeled explicitly.
- Pressure vessels and detailed gas behavior are intentionally outside V2.
- “Acidity index” is a readable fictional control variable, not laboratory pH.
- The chemistry is fictional and should not be treated as real-world laboratory guidance.

## Included Codex

This build carries a frozen snapshot of Alchemy Codex 0.2.0:

- 40 compounds
- 36 reactions
- 10 canonical protocols
- 3 solvent components
- 5 solvent products

Open `codex-snapshot/reaction-map.html` for the interactive network view.
