# Alchemy Codex Build Plan v0.1

**Depends on:** Alchemy Physical Chemistry Contract v0.1  
**Purpose:** Create one machine-readable chemistry source that drives the simulator, generated documentation, visual audits, regression tests, and eventual Godot imports

---

## 1. Codex product definition

The Alchemy Codex is not merely an encyclopedia page shown to the player.

It is the complete authoring and analysis system for the fictional chemical universe:

```text
Human-authored YAML
        ↓
Schema + semantic validation
        ↓
Normalized compiled JSON
        ↓
┌───────────────────────────────────────────┐
│ Web simulation engine                     │
│ Generated developer codex                 │
│ Interactive reaction/state graph          │
│ Solvent, heat, and crystallization maps   │
│ Progression and trap audits               │
│ Regression experiment runner              │
│ Later Godot data import                    │
└───────────────────────────────────────────┘
```

The readable document is generated from the same data the engine consumes. It cannot silently drift away from implementation.

---

## 2. Goals

The Codex must make it easy to:

- add or edit a compound without touching engine code;
- see what produces and consumes any compound;
- inspect where a compound prefers to live physically;
- identify its heat, solvent, oxidation, and storage vulnerabilities;
- find every reaction sharing a reagent or catalyst;
- see which apparatus and knowledge tier a transformation requires;
- detect orphan compounds, dead-end products, unreachable reactions, and accidental loops;
- identify whether all reactions cluster around the same temperature;
- compare visible clues with hidden chemical importance;
- fabricate ingredients around intended routes and fair hidden traps;
- run canonical experiments after every data or engine change;
- compile a stable Godot-compatible runtime bundle later.

---

## 3. Non-goals for Codex v0.1

- A polished player-facing encyclopedia UI.
- A graphical drag-and-drop compound editor.
- Final economic balance.
- Final ingredient roster.
- Hundreds of compounds.
- Procedurally generated chemistry.
- Fully realistic nomenclature or molecular diagrams.

The first Codex should be pleasant to inspect but ruthlessly developer-focused.

---

## 4. Source repository structure

Recommended structure:

```text
alchemy-codex/
├── package.json
├── README.md
│
├── contract/
│   ├── constants.yaml
│   ├── phases.yaml
│   └── taxonomy.yaml
│
├── data/
│   ├── effects.yaml
│   ├── families.yaml
│   ├── solvent-components.yaml
│   ├── solvent-products.yaml
│   ├── apparatus.yaml
│   ├── processes.yaml
│   │
│   ├── compounds/
│   │   ├── dream-sleep.yaml
│   │   ├── healing-preservation.yaml
│   │   ├── stimulation-volatiles.yaml
│   │   ├── analgesia-toxins.yaml
│   │   ├── catalysts-reagents.yaml
│   │   └── wastes-byproducts.yaml
│   │
│   ├── reactions/
│   │   ├── dream-sleep.yaml
│   │   ├── healing-preservation.yaml
│   │   ├── stimulation-volatiles.yaml
│   │   ├── analgesia-toxins.yaml
│   │   ├── purification-separation.yaml
│   │   ├── cross-family.yaml
│   │   └── decomposition.yaml
│   │
│   ├── observations/
│   │   ├── visual.yaml
│   │   ├── instrument.yaml
│   │   └── outcome.yaml
│   │
│   └── experiments/
│       ├── contract/
│       ├── dream-sleep/
│       ├── separation/
│       └── regression/
│
├── schemas/
│   ├── compound.schema.json
│   ├── reaction.schema.json
│   ├── solvent.schema.json
│   ├── apparatus.schema.json
│   ├── process.schema.json
│   ├── observation.schema.json
│   └── experiment.schema.json
│
├── tools/
│   ├── validate.ts
│   ├── compile.ts
│   ├── run-experiments.ts
│   ├── generate-codex.ts
│   ├── generate-graph.ts
│   ├── generate-heat-map.ts
│   ├── generate-phase-map.ts
│   ├── generate-progression-map.ts
│   └── audit-network.ts
│
├── generated/
│   ├── chemistry.runtime.json
│   ├── chemistry.debug.json
│   ├── compound-codex.md
│   ├── codex.html
│   ├── reaction-map.html
│   ├── temperature-lanes.html
│   ├── phase-affinity-map.html
│   ├── progression-map.html
│   ├── chemistry-audit.md
│   └── experiment-report.html
│
└── viewer/
    ├── index.html
    ├── app.js
    └── styles.css
```

YAML is the human source. JSON is a generated runtime artifact and must not be edited by hand.

---

## 5. Canonical data domains

### 5.1 Families

Families provide intuition and filtering, not inherited magic behavior.

Proposed initial families:

- alkaloid;
- organic acid;
- mineral salt;
- glycoside;
- veil compound;
- resin;
- volatile essence;
- catalyst;
- complex;
- ester;
- crystalline product;
- precipitate;
- degradation product;
- inert byproduct.

A family may suggest naming and typical behavior, but compounds retain explicit data. We should avoid hidden inheritance where “all alkaloids automatically do X” unless that generic behavior becomes a documented engine rule.

### 5.2 Effects

Initial effect axes:

- sedation;
- stimulation;
- dreaming;
- lucidity;
- healing;
- analgesia;
- nausea relief;
- nausea;
- confusion;
- toxicity;
- warmth;
- cooling;
- duration;
- onset;
- topical delivery;
- stability.

Effects are separate records so labels, icons, opposing axes, display thresholds, and player-facing descriptions remain centralized.

### 5.3 Solvent components and products

Fundamental components:

- water;
- ethanol;
- carrier oil.

Initial commercial products:

- clean water;
- weak grain spirit;
- strong grain spirit;
- rectified spirit;
- neutral carrier oil.

Products can later gain price, supplier, grade, contamination, and availability without changing the chemistry engine.

### 5.4 Compounds

A compound record owns:

- identity and family;
- descriptive lore;
- physical display properties;
- water, ethanol, and oil affinity;
- volatility;
- acidity contribution;
- solubility and crystallization data;
- stability sensitivities;
- effect contributions;
- progression tier;
- player knowledge stages;
- maturity status.

A compound record does not own incoming or outgoing reactions.

### 5.5 Reactions

A reaction record owns:

- reactants and products;
- locus and state requirements;
- temperature, solvent, acidity, oxygen, and mixing conditions;
- kinetics;
- catalysts and inhibitors;
- reverse behavior;
- visible and hidden observations;
- progression metadata;
- maturity status.

### 5.6 Apparatus and processes

Apparatus declares capabilities and precision. Processes declare commands and physical consequences.

Examples:

- kettle;
- covered infusion flask;
- precision burner;
- filter stand;
- separatory funnel;
- reflux condenser;
- simple still;
- fractionating still;
- crystallization dish;
- ice bath;
- analyzer.

### 5.7 Observations

Observations are independent of exact debug state. They can trigger from:

- compound concentration thresholds;
- rate thresholds;
- color change distance;
- opacity or emulsion thresholds;
- crystal appearance;
- phase separation;
- instrument access;
- final-use outcome.

This lets a transformation be chemically significant while visually quiet.

### 5.8 Experiments

Experiments are executable procedures with assertions. They serve as:

- engine tests;
- chemistry data tests;
- balance comparisons;
- tutorial candidates;
- reproducible bug reports;
- canonical examples in generated documentation.

---

## 6. Maturity model

Every compound and reaction receives one status:

| Status | Meaning |
|---|---|
| `concept` | Named and described, but connections or data incomplete |
| `connected` | Has valid incoming/outgoing topology and progression role |
| `simulated` | Runs through the engine and has regression coverage |
| `tuned` | Numeric behavior has been play-tested against alternatives |
| `validated` | Stable enough for ingredient and economy design |

Generated views must display maturity clearly. A rich concept graph should not masquerade as tuned chemistry.

---

## 7. Progression taxonomy

The Codex should tag compounds and reactions with the minimum meaningful player capability.

### Tier 0: Observation and simple extraction

- water or weak spirit;
- whole/crushed preparation;
- ambient infusion;
- obvious color and effect discovery.

### Tier 1: Controlled heat

- active temperature management;
- gentle activation versus degradation;
- timing and cooling;
- simple filtration.

### Tier 2: Solvent composition and purification

- water/ethanol ratio;
- antisolvent crystallization;
- salt formation;
- selective extraction;
- filter grades.

### Tier 3: Liquid-phase separation

- carrier oil;
- mixing and interface reactions;
- emulsions and settling;
- separatory funnel;
- acid/base form swapping through explicit reactions.

### Tier 4: Vapor and crystal control

- reflux;
- distillation;
- receiver fractions;
- volatile capture;
- evaporation concentration;
- seeding and controlled crystallization.

### Tier 5: Multistep synthesis

- isolated intermediates;
- competing reaction networks;
- catalyst recovery or protection;
- sequential phase changes;
- products that continue changing after bottling.

Progression tier is descriptive, not a hard engine lock. A clever player may attempt an advanced route with crude apparatus and accept worse precision or yield.

---

## 8. First Codex topology target

The first broad topology should remain compact enough to understand as one universe.

Target range:

- **34–42 compounds**;
- **28–38 reactions**;
- **3 solvent components**;
- **4–6 solvent products**;
- **8–10 apparatus definitions**;
- **20–30 canonical experiments**.

Suggested compound allocation, allowing cross-branch overlap:

| Branch | Source / reagent compounds | Derived / waste compounds | Main mechanics |
|---|---:|---:|---|
| Dream and sleep | 5–6 | 6–8 | Hydrolysis, catalysis, crystallization, silent degradation |
| Healing and preservation | 4–5 | 5–6 | Activation, complexing, oil binding, shelf stability |
| Stimulation and volatiles | 4–5 | 4–5 | Oxidation, distillation, fast/slow release |
| Analgesia and toxins | 5–6 | 5–6 | Salt formation, phase extraction, precipitation, detoxification |
| Shared catalysts and wastes | 4–5 | 5–7 | Catalyst exhaustion, tar, sugar, inert solids |

The count is a guardrail, not a quota. A compound that does not create decisions should be cut.

---

## 9. Topology-first authoring pass

Before detailed tuning, every compound should answer:

1. How does it enter the chemical universe?
2. What meaningful job does it perform?
3. What can create it?
4. What can consume or destroy it?
5. Where does it prefer to live physically?
6. How can it be isolated, preserved, redirected, or removed?
7. What can the player observe?
8. Why would the player want it?
9. Why might the player want it gone?
10. Which progression capability makes it newly understandable?

During topology pass, numeric fields may use broad placeholders and `maturity: concept` or `connected`.

### 9.1 Network shape rules

- Every active final product needs at least one production route.
- Every advanced product should have at least one failure or diversion route.
- Most source compounds should support more than one useful outcome.
- Not every pair reacts; inert coexistence is the default.
- Shared reagents should create meaningful competition.
- Every catalyst should have a recovery, removal, or degradation consideration.
- Every toxic product should have at least one detection or mitigation path.
- Waste products may be terminal, but the audit should flag them deliberately.

---

## 10. Progression-minded ingredient fabrication

Ingredients are authored **after** the chemical topology exists.

Each ingredient is a bundle of source compounds plus extraction behavior.

A useful ingredient design template:

```yaml
id: provisional_ingredient
intended_tier: 3
matrix: waxy_leaf

compound_reservoirs:
  - compound_id: desired_precursor
    amount_range: [6, 9]
    accessibility: internal

  - compound_id: catalyst_salt
    amount_range: [2, 4]
    accessibility: surface

  - compound_id: oil_soluble_toxin
    amount_range: [1, 3]
    accessibility: internal

intended_route:
  - activate precursor in water
  - cool before oil wash
  - separate toxin into oil

hidden_trap:
  mechanism: esterification
  trigger: vigorous warm oil contact
  consequence: desired active migrates into discarded oil

alternate_success:
  product: topical_slow_release_medicine
  route: intentionally retain oil layer
```

### 10.1 Ingredient acceptance criteria

A progression ingredient should:

- be solvable from general chemistry rules;
- contain at least one useful primary path;
- allow at least one meaningful alternate product;
- have a trap that follows from existing physical behavior;
- provide clues before or after failure;
- avoid requiring a single exact second-by-second recipe;
- remain useful after the player “solves” it;
- vary economically through grade, season, supplier, or contamination without changing identity completely.

### 10.2 Trap categories for generated audits

The Codex should tag traps such as:

- co-extracted toxin;
- silent thermal breakdown;
- volatile loss;
- catalyst crystallization;
- active crystallization;
- unwanted salt formation;
- phase migration;
- emulsion lock;
- competing reagent consumption;
- delayed storage reaction;
- filter loss;
- distillation fraction overlap;
- seasonal impurity redirection.

A generated trap matrix will show whether the game relies too heavily on one trick.

---

## 11. Generated views

### 11.1 Developer compound codex

Each compound page should include:

- identity, family, maturity, and progression tier;
- color and physical behavior;
- water/ethanol/oil affinity;
- crystallization and volatility summary;
- effects and hazards;
- produced-by reactions;
- consumed-by reactions;
- catalysts and inhibitors affecting it;
- purification routes;
- observation methods;
- canonical experiments;
- unresolved design notes.

### 11.2 Interactive state-and-reaction graph

Nodes represent compounds. Edges represent reactions and physical transitions.

Filters:

- branch;
- maturity;
- progression tier;
- reaction type;
- reaction locus;
- catalyst required;
- reversible only;
- temperature band;
- visible versus hidden;
- solid, volatile, polar, or oil behavior.

Selecting a compound highlights incoming and outgoing paths and displays process requirements.

Physical transitions such as crystallization and partitioning should use a distinct edge style from chemical reactions.

### 11.3 Temperature lanes

Plot every reaction, degradation, evaporation region, and solubility transition on a shared temperature axis.

Audit questions:

- Are too many reactions optimized at 65°C?
- Is there a meaningful low-temperature branch?
- Do delicate compounds overlap with desired synthesis windows?
- Are any reactions impossible with available apparatus?

### 11.4 Phase-affinity map

Plot compounds in a water–ethanol–oil triangle or comparable 2D projection.

Audit questions:

- Does the funnel have useful separations to perform?
- Are too many compounds universally soluble?
- Does strong spirit erase oil/polar distinctions too often?
- Are salt forms meaningfully separated from free forms?

### 11.5 Crystallization map

Show crystallizable compounds by:

- temperature curve;
- ethanol antisolvent sensitivity;
- seeded/spontaneous thresholds;
- crystal color;
- filtration difficulty;
- progression tier.

### 11.6 Progression map

Show what each apparatus unlocks and which compounds/reactions become newly controllable rather than merely more efficient.

### 11.7 Trap coverage matrix

Rows are ingredients or reaction paths. Columns are trap categories. This prevents every advanced puzzle from becoming “do not overheat it.”

### 11.8 Chemistry audit report

Automated warnings:

- unknown references;
- duplicate IDs;
- orphan compounds;
- unreachable compounds;
- dead-end products;
- reactions with no valid temperature range;
- reactions requiring absent phases;
- catalysts with no source;
- products with no removal or use;
- compounds with no visual, instrument, or outcome clue;
- crystallizable compounds with invalid curves;
- progression loops;
- all-purpose solvents or compounds with suspiciously high affinity everywhere;
- no regression coverage for simulated/tuned records;
- maturity claims inconsistent with test coverage.

---

## 12. Build stages

### Stage 0: Freeze the physical contract

**Deliverables**

- accepted terminology;
- accepted phase and vessel model;
- accepted simulation-step order;
- accepted invariants;
- accepted regression experiment list;
- schema scaffold.

**Exit gate**

The dream/sleep/oil/crystal slice can be represented without compound-specific engine exceptions.

### Stage 1: Codex repository and validation pipeline

**Deliverables**

- repository structure;
- JSON Schemas;
- YAML loader;
- cross-reference validator;
- normalized compiler;
- deterministic output ordering;
- basic audit report;
- continuous test command.

**Exit gate**

Invalid IDs, missing compounds, impossible ranges, and malformed records fail clearly. Valid data compiles into one runtime JSON bundle.

### Stage 2: Taxonomy and topology pass

**Deliverables**

- effects, families, processes, apparatus, and solvent records;
- 34–42 conceptual compounds;
- 28–38 conceptual reactions;
- maturity and progression tags;
- generated graph and orphan audit.

**Exit gate**

Every nonterminal compound has a meaningful place in the network, and the graph is understandable before detailed tuning.

### Stage 3: Generated developer views

**Deliverables**

- Markdown compound codex;
- interactive graph;
- temperature lanes;
- phase-affinity map;
- crystallization map;
- progression map;
- audit report.

**Exit gate**

A designer can answer “what happens to Veiline?” and “what can this apparatus unlock?” without opening raw YAML.

### Stage 4: Parameterize one vertical slice

Use the dream/sleep branch to validate the entire contract.

**Initial slice**

Compounds:

- Somnine;
- Somnalene;
- Veiloside;
- Veiline;
- Emberic Acid;
- Oneirite;
- Umbrol;
- Argent Resin;
- Aetherol;
- Aetherveil;
- Lunal Salt;
- Dreamglass;
- optional Grey Resin and Saccharum as byproducts.

Processes:

- water/ethanol/oil addition;
- heat and cooling;
- gentle/vigorous mixing;
- settling;
- filtration;
- separatory funnel;
- open, covered, reflux, and distillation modes;
- receiver switching;
- crystal seeding.

**Exit gate**

All contract regression experiments for the slice pass, and the same source materials can yield several useful and failed products through process differences.

### Stage 5: Integrate Codex runtime with web prototype v2

**Deliverables**

- remove hard-coded compound and reaction definitions from `simulation.js`;
- load compiled chemistry JSON;
- implement multiphase vessel state;
- implement simultaneous reaction solver;
- implement evaporation and apparatus modes;
- implement crystallization and separations;
- expose a debug inspector and experiment recorder.

**Exit gate**

The prototype runs solely from compiled data, and reordering YAML records does not alter chemistry.

### Stage 6: Expand and tune remaining branches

Order:

1. healing and preservation;
2. analgesia and toxins;
3. stimulation and volatiles;
4. cross-family chemistry;
5. waste and catalyst recovery.

Each branch moves through `connected → simulated → tuned` with experiments.

### Stage 7: Fabricate progression ingredient families

Create ingredients only after their underlying compounds are at least `simulated`.

Recommended first ingredient family per tier:

- Tier 0: readable single-purpose herb with one precursor;
- Tier 1: heat-window herb with silent degradation;
- Tier 2: mixed-solubility herb requiring solvent choice;
- Tier 3: oil-bearing ingredient with phase-migration trap;
- Tier 4: volatile ingredient requiring reflux/distillation;
- Tier 5: multi-step ingredient with catalyst protection and alternate product.

### Stage 8: Living economy hooks

Once ingredient chemistry is stable, add:

- supplier lots;
- grade and purity;
- seasonal composition ranges;
- contamination tables;
- solvent recovery costs;
- apparatus wear and fuel;
- market demand by effect profile;
- waste resale or disposal.

Economy data should consume ingredient and process outputs rather than modifying chemistry rules.

### Stage 9: Godot import path

Compile a Godot-safe JSON or generated Resource format from the same source.

Requirements:

- stable IDs;
- version metadata;
- deterministic numeric serialization;
- no web-only functions in data;
- shared experiment fixtures usable by JavaScript and GDScript test harnesses.

---

## 13. First vertical-slice questions

The dream/sleep slice must answer these before broad expansion:

1. Does water fraction make Veiloside activation meaningfully different from spirit extraction?
2. Does oil create useful phase behavior rather than mere inventory clutter?
3. Is Aetherveil formation clearly mixing-dependent?
4. Can a player intentionally preserve Somnine while making Oneirite?
5. Can Lunal Salt crystallize through cooling and through spirit antisolvent addition?
6. Is Dreamglass purification useful enough to justify the process?
7. Does open heating alter solvent composition in a way the player can understand?
8. Does reflux feel like a new capability rather than a passive upgrade?
9. Does distillation create interesting pot-versus-receiver decisions?
10. Are emulsions informative friction rather than dead time?
11. Can the same starting compounds create at least four meaningfully different final profiles?
12. Can a failure teach a general rule that applies to later ingredients?

---

## 14. Suggested first four outcomes from the same source set

Starting source chemistry:

- Somnine;
- Veiloside;
- Emberic Acid;
- optional Argent Resin;
- optional Aetherol;
- optional Lunal Salt.

Expected branches:

### Preserved dreaming sedative

Gentle water-rich activation preserves Somnine and creates Veiline.

### Lucid Oneirite tonic

Controlled reaction with Emberic Acid, improved by Argent Resin at safe heat.

### Oil-bound Aetherveil extract

Aetherol in oil plus interface mixing redirects Veiline into a volatile oil-phase product.

### Stable Dreamglass preparation

Oneirite is concentrated, cooled or antisolvent-crashed with Lunal Salt, then collected or redissolved.

Failure branches:

- Somnalene from overheating;
- Umbrol from veil degradation;
- catalyst loss through premature filtration or crystallization;
- volatile Aetherol lost under open heating;
- emulsion preventing clean phase separation;
- desired active discarded in the wrong layer.

If this one network is compelling, the Codex architecture is justified.

---

## 15. Definition of Codex v0.1 complete

The Codex v0.1 milestone is complete when:

- YAML is the only human-edited source of chemistry truth;
- all records validate structurally and semantically;
- the broad topology exists at `concept` or `connected` maturity;
- the dream/sleep vertical slice is `simulated` with regression tests;
- the web engine loads compiled data rather than hard-coded definitions;
- generated views expose network, temperature, phase, crystallization, progression, and trap coverage;
- ingredient design can begin without adding engine exceptions;
- a future Godot importer can consume the same IDs and normalized records.

The next artifact after this plan should be the **Codex repository scaffold plus taxonomy files**, followed by the full topology pass before prototype v2 implementation.
