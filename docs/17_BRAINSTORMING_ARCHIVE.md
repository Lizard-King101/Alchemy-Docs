# Brainstorming Archive

This document preserves the useful evolution of the project, including options that are not current priorities.

## Origin: low-art systemic indie concepts

The initial design goal was:

- Godot implementation;
- 2D or 3D still open;
- limited art burden;
- technically approachable;
- engaging reusable mechanics;
- replayability without repetitive authored content.

Several systemic concepts were considered:

- paranormal property inspector;
- dungeon janitor;
- strange night-shift convenience store;
- modular wizard spell laboratory;
- spaceship salvage crew;
- monster observation station;
- goblin engineering workshop;
- potion shop with chemistry;
- disaster control room;
- dungeon ecosystem;
- procedural delivery routing;
- creature-behavior preserve.

The potion shop stood out because it could combine:

- low-art interface-driven presentation;
- a deep reusable central system;
- cozy fantasy appeal;
- economic decisions;
- knowledge progression;
- combinatorial content;
- small scene count;
- expansion through data rather than handcrafted levels.

## Early potion-shop shape

The first framing used ingredients with properties and processes that transformed them.

Early questions:

- How are materials acquired?
- Is there a world to walk through?
- How physical is brewing?
- How realistic is the chemistry?
- How is experimentation promoted?
- What is progression?
- What creates challenge?
- How does replayability avoid content soup?

Early answers:

- use suppliers, traveling merchants, contracts, customer trades, garden, and special orders;
- prefer compact 2D scenes and a town map over a full overworld;
- make the potion system the main game;
- borrow chemistry concepts without simulating real molecules;
- ask customers for effects and constraints instead of named potions;
- make knowledge, equipment, reputation, and specialization overlap;
- use potency, side effects, toxicity, stability, duration, cost, taste, and delivery as constraints;
- generate replayability from compounds, processes, lots, market conditions, and customer needs.

## Shift from attributes to pseudo-compounds

A major design improvement replaced direct ingredient attributes with pseudo-chemicals.

Instead of:

```text
Moonflower
Sedative +4
Dream +2
```

The ingredient contains:

```text
Somnine
Veiloside
Lunal Salt
trace pigments and impurities
```

Veiloside may be inactive until transformed. It can react with another compound to produce a new effect. This created:

- latent properties;
- hidden interactions;
- precursor chains;
- purification;
- context-dependent behavior;
- a more convincing discovery fantasy.

The design deliberately rejected atom-level or molecular-structure simulation. The goal became “chemistry-shaped alchemy.”

## Continuous reaction prototype

The first web sandbox was proposed as an unpolished developer laboratory.

Core ideas:

- a vessel with continuously changing temperature;
- extraction from ingredient solids;
- reactions over time;
- thermal breakdown;
- emergent color;
- opacity and sediment;
- exact compound inspector;
- reaction log;
- graphs and samples.

The success test was:

> Can Moonflower and Emberroot produce several meaningfully different preparations from the same starting ingredients through temperature, timing, order, and solvent?

Alchemy Lab V1 confirmed that they could.

## Early compound examples

### Somnine

- sedative;
- delicate under heat;
- denatures into weaker nauseating Somnalene;
- little visible change.

### Veiloside

- inactive precursor;
- converts to Veiline in warm water;
- spirit changes extraction and activation behavior.

### Veiline

- violet dream-active compound;
- reacts with Emberic Acid;
- degrades into Umbrol under excessive heat.

### Oneirite

- lucid-dream compound;
- forms from Veiline and Emberic Acid;
- catalyzed by Argent Resin;
- can form Dreamglass with Lunal Salt.

### Mordrine

- toxin;
- can be bound by Verdant Salt into filterable Mordate.

These examples established a design language of active compounds, precursors, catalysts, salts, toxins, and breakdown products.

## Solvent expansion

The design expanded from water and spirit to:

- water;
- ethanol or spirit;
- carrier oil.

Important correction:

- water and ethanol are one polar phase;
- oil is a separate nonpolar phase;
- funnel separates polar and oil layers;
- distillation changes water and ethanol ratio and captures volatile fractions.

This enabled:

- mixed water, spirit, and oil brews;
- interface reactions;
- stirring-dependent cross-phase contact;
- emulsions;
- acid-base and phase-transfer purification;
- topical or slow-release products.

## Crystallization and evaporation

The design then added:

- temperature-dependent solubility;
- supersaturation;
- metastable clear solutions;
- seeding;
- spontaneous nucleation;
- crystal growth;
- settling;
- filtration;
- redissolution;
- cooling crystallization;
- evaporation crystallization;
- spirit as antisolvent.

Heating became a double-edged operation:

- it increases reaction rates and hot solubility;
- it evaporates solvent and changes composition;
- cooling a concentrated hot solution can produce sudden crystals.

This created progression traps such as:

- a stabilizer crystallizing out;
- a catalyst crashing out in strong spirit;
- healing migrating into an oil layer that the player discards;
- solvent drift changing the reaction path before anything visibly decomposes.

## Chemistry Contract and Codex

The project recognized that a flat document would not be the best source for data-driven chemistry.

The agreed solution:

- YAML as human-authored source;
- schemas and semantic validation;
- compiled runtime JSON;
- generated compound documents;
- reaction graph;
- temperature and phase maps;
- audit and coverage reports;
- future Godot import.

The big chemistry document became an output of the Codex rather than a competing manual truth.

Alchemy Codex v0.2.0 established 40 compounds and 36 reactions.

## Lab V2

V2’s goal was not to add more named chemistry. It was to prove the contract.

It added:

- water, ethanol, and oil;
- apparatus modes;
- solvent drift;
- vapor and receivers;
- partitioning;
- interface reactions;
- emulsions;
- funnel separation;
- dynamic crystals;
- simultaneous reaction competition;
- matter audit;
- generic Codex interpretation.

The result became compelling enough to play as a sandbox for extended periods.

## Ingredient and discovery direction

The next major insight was that ingredients should be fabricated after chemistry.

An ingredient became:

- a compound bundle;
- a physical matrix;
- a preparation state;
- a region and season pattern;
- a supplier and grade profile;
- a fair hidden trap;
- a source of alternate products.

The proposed first eight were:

- Moonflower;
- Emberroot;
- Silver Moss;
- Bloodroot;
- Dreamcap;
- Frostmint;
- Thornberry;
- Sunleaf.

The active first four are Moonflower, Emberroot, Silver Moss, and Bloodroot.

## Persistent laboratory insight

The project then moved beyond a one-vessel sandbox.

Key ideas:

- mixtures and byproducts persist;
- old vials compete for space;
- the player labels their own uncertain materials;
- fractions, mother liquors, crystals, and failed experiments can be saved;
- stored preparations continue to change;
- closing and returning later advances chemistry deterministically;
- overnight changes create a daily ritual.

An initial contamination and cleaning concept was discussed, then simplified.

### Rejected detail

- rinsed versus contaminated containers;
- solvent-specific washing;
- residual cross-contamination.

### Confirmed simplification

Containers are only:

```text
CLEAN
FILLED
```

The challenge comes from limited slots and deciding what to keep.

## Testing and knowledge insight

The player should not begin with free exact compound analysis.

Instead:

- purchase or find books and instructions;
- learn formulas for test reagents;
- manufacture and store those reagents;
- take a real aliquot into a vial;
- add reagent;
- observe a real reaction;
- interpret positive, negative, or deterministic inconclusive evidence.

Books may be good, poor, incomplete, old, or context-specific. They contribute claims rather than automatic truth.

## Current project shape

The project now has a clear sequence:

```text
Chemistry contract and Codex
→ generic laboratory engine
→ natural ingredients and processing
→ persistent storage and offline time
→ books, reagents, assays, and notebook
→ customer commissions
→ living shop economy
→ Godot presentation
```

## Useful deferred concepts

These ideas remain potentially valuable later.

### Small gathering scenes

Could add flavor for rare materials without becoming the main loop.

### Cultivation variation

Greenhouse conditions might influence ingredient composition.

### Aging cabinet

A warm controlled storage environment could promote beneficial slow reactions.

### Publishing formulas

The player could sell, license, or publish procedures, with risks if lot variation makes them unreliable.

### Schools of alchemy

Different traditions may use different names and explanations for the same underlying compounds.

### Assistant or apprentice

Could automate already-mastered procedures while preserving manual experimentation for new chemistry.

### Customer-provided mystery samples

A customer brings an unknown liquid, crystal, or oil for analysis and possible replication.

### Specialized buyers for byproducts

Institutions may buy recovered solvent, catalysts, precipitates, or unusual fractions.

### Signature formula

The player develops a personally named preparation with several variants and a story reputation.

## Ideas intentionally held back

- full open world;
- combat;
- detailed real chemistry;
- hundreds of ingredients before the first four work;
- cross-contamination chores;
- pressure disasters;
- a fixed recipe list;
- exact analyzer available at the beginning;
- random test lies;
- art-heavy cinematic storytelling;
- Godot migration before the game loop is proven.
