# Alchemy System Overview

This document explains the alchemy design at the game level. The authoritative simulation details live in [the Physical Chemistry Contract](../packages/alchemy-codex/docs/CHEMISTRY_CONTRACT.md).

## Core proposition

Ingredients do not directly carry flat effects such as `sleep +4` or `healing +3`.

They contain fictional compounds. Those compounds may be:

- active;
- inactive precursors;
- catalysts;
- stabilizers;
- pigments;
- toxins;
- volatile essences;
- salts;
- resins;
- breakdown products;
- precipitates;
- crystallizable products.

A final preparation’s effects derive from the compounds and physical states actually present at the time it is used.

## Three conceptual layers

### Ingredient

A natural material such as Moonflower, Emberroot, Silver Moss, or Bloodroot.

An ingredient has:

- a compound composition range;
- a physical matrix;
- moisture and freshness;
- preparation states;
- extraction behavior;
- source, season, grade, and supplier variation.

### Compound

A pseudo-chemical substance that can dissolve, partition, react, crystallize, evaporate, degrade, or contribute an effect.

Examples:

- Somnine;
- Veiloside;
- Veiline;
- Emberic Acid;
- Oneirite;
- Argent Resin;
- Lunal Salt;
- Mordrine.

### Reaction or transformation

A rule that consumes or moves matter under specific conditions.

Examples:

```text
Veiloside + water + controlled heat
→ Veiline + Saccharum
```

```text
Veiline + Emberic Acid
→ Oneirite
```

```text
Somnine + excessive heat
→ Somnalene
```

```text
Mordrine + Verdant Salt
→ Mordate precipitate
```

## Solvent model

The simulation tracks three solvent components:

- water;
- ethanol, presented to the player as spirit;
- carrier oil.

### Water and spirit

Water and ethanol form one polar liquid phase. Their ratio affects what the phase extracts and holds.

Water tends to favor:

- salts;
- sugars;
- glycosides;
- many polar medicinal compounds;
- hydrolysis and precipitation routes.

Spirit tends to favor:

- alkaloids;
- resins;
- pigments;
- volatile essences;
- broad tincture extraction.

Commercial spirit products are mixtures, not abstract pure buttons.

Examples:

```text
Weak Grain Spirit
60% water, 40% ethanol

Strong Grain Spirit
20% water, 80% ethanol

Rectified Spirit
5% water, 95% ethanol
```

### Carrier oil

Oil forms a separate phase and favors nonpolar compounds.

Oil enables:

- topical delivery;
- slow-release products;
- oil extraction;
- interface reactions;
- separatory-funnel purification;
- preservation of some nonpolar actives.

## Phase behavior

Every compound can exist across physical inventories such as:

- ingredient matrix;
- polar liquid;
- oil liquid;
- suspended crystal;
- settled crystal;
- suspended precipitate;
- settled precipitate;
- vapor;
- distillation receiver;
- filter cake;
- explicit environmental loss.

The same compound may move between polar and oil phases without changing identity. This is partitioning, not a reaction.

## Continuous simulation

The laboratory advances in deterministic time steps.

A typical tick:

1. updates temperature;
2. evaporates or transfers solvent and volatile compounds;
3. updates solvent composition;
4. extracts compounds from ingredient matrices;
5. repartitions dissolved compounds;
6. evaluates all eligible reactions from one snapshot;
7. resolves competition for shared reactants;
8. applies products and consumption;
9. recalculates solubility;
10. nucleates, grows, settles, or dissolves solids;
11. updates emulsions and interface contact;
12. derives appearance, effects, and observable events;
13. audits matter conservation.

## Temperature

Temperature is a continuous control rather than a binary process.

Higher temperature can:

- accelerate extraction;
- accelerate reactions;
- activate precursors;
- increase solubility;
- destroy delicate compounds;
- increase evaporation;
- remove spirit faster than water;
- drive volatile compounds into vapor;
- alter which route wins a competition.

The useful question is not “Should this be heated?” It is “What temperature history preserves the desired path?”

## Time

Reactions and physical changes can occur over:

- seconds during active brewing;
- minutes while settling;
- hours while stored;
- days while aging;
- real elapsed time while the game is closed.

A bottled preparation is not frozen unless a specific game rule says so.

## Mixing

Mixing affects:

- ingredient extraction;
- heat uniformity;
- phase transfer;
- interface reactions;
- oxygen exposure;
- suspended-solid behavior;
- emulsion formation.

Modes can remain simple:

```text
None
Gentle
Vigorous
```

Vigorous mixing is not universally better. It may accelerate a desired cross-phase reaction while creating an emulsion that makes later separation difficult.

## Apparatus

### Open vessel

- high oxygen exposure;
- solvent escapes;
- volatile compounds may be lost;
- concentration increases over time.

### Covered vessel

- much of the vapor returns;
- less oxygen exposure;
- limited volatile loss.

### Reflux

- vapor condenses back into the same vessel;
- supports long heating without major solvent loss;
- preserves solvent ratio and many volatiles.

### Distillation

- vapor moves to a receiving vessel;
- changes the source vessel’s composition;
- captures solvent and volatile fractions;
- allows heads, hearts, and tails style separation.

### Separatory funnel

- separates the polar and oil layers;
- works best after settling;
- emulsion creates deterministic cross-contamination between layers;
- transfers matter into another real vessel.

### Filter

- transfers suspended and settled solids to filter cake;
- does not remove dissolved chemistry;
- may remove a useful catalyst or active crystal if used at the wrong time.

## Crystallization

Crystallization occurs when dissolved amount exceeds current solubility capacity.

Capacity depends on:

- solvent volume;
- temperature;
- water-to-spirit ratio;
- acidity or other modifiers;
- compound-specific behavior.

A compound can be:

- undersaturated;
- saturated;
- supersaturated but still clear;
- nucleating;
- growing as suspended crystals;
- settled as crystals;
- redissolving.

Crystallization preserves chemical identity.

```text
Lunal Salt dissolved
⇌ Lunal Salt crystal
```

Reactive precipitation creates a different compound.

```text
Mordrine + Verdant Salt
→ Mordate precipitate
```

## Evaporation and solvent drift

Heating changes more than reaction speed.

An open water-and-spirit mixture may lose ethanol faster than water. A spirit-rich tincture can gradually become water-rich, which may:

- release or precipitate resins;
- redissolve salts;
- change phase affinity;
- begin a water-dependent reaction;
- suppress a spirit-dependent extraction;
- alter color and clarity.

Evaporation can also concentrate salts enough that they crystallize after cooling.

## Reaction competition

Shared reagents create meaningful tradeoffs.

Emberic Acid may participate in:

- Oneirite formation;
- Somnate formation;
- Vigilate formation;
- neutralization with Calx.

Every eligible route requests its share from the same state snapshot. If total demand exceeds supply, reactions are proportionally scaled. JSON or file order must never decide chemistry.

## Catalysts

Catalysts accelerate selected reactions without necessarily being consumed.

They can still be:

- filtered out;
- oxidized;
- crystallized;
- partitioned into the wrong phase;
- deactivated;
- unavailable at the interface.

This makes catalyst handling a procedural decision rather than a permanent upgrade.

## Appearance

Potion color, opacity, layers, solids, and bubbles emerge from current state.

Compounds contribute:

- color;
- color strength;
- opacity;
- fluorescence or iridescence later;
- crystal appearance;
- phase-specific coloration.

Visual changes provide evidence, not certainty.

Examples:

- Veiloside conversion can shift yellow toward violet.
- Umbrol may darken a brew to indigo.
- Somnine denaturation can remain visually subtle.
- crystal formation can drain color from the liquid and move it into sediment.
- caramelized byproduct may brown a preparation without destroying every active compound.

## Effects

Effects derive from current compound inventory and form.

Possible dimensions include:

- sedation;
- alertness;
- dreaming;
- lucidity;
- healing;
- analgesia;
- nausea;
- toxicity;
- confusion;
- duration;
- onset;
- shelf stability;
- topical usefulness;
- oral compatibility.

A compound’s chemical form can modify delivery. An oil ester might provide slow topical healing while offering poor immediate oral effect.

## Current chemistry branches

The Codex v0.2.0 includes:

- dream and sleep;
- healing and preservation;
- stimulation and volatiles;
- analgesia and toxins;
- shared catalysts, reagents, wastes, and byproducts.

See the [interactive reaction map](../packages/alchemy-codex/generated/reaction-map-standalone.html) for the full network.

## Player information layers

### Developer Mode

Shows:

- exact compound amounts;
- phase distribution;
- reaction rates;
- blockers;
- saturation;
- matter audit;
- hidden state.

### Player Mode

Shows information based on knowledge and instruments:

- color;
- clarity;
- layers;
- sediment;
- aroma or broad observations;
- known family activity;
- approximate acidity;
- test results;
- learned compound identities;
- confidence and source.

## Fairness rule

The simulation may conceal information. It may not conceal the rules from the developer or change them arbitrarily for the player.
