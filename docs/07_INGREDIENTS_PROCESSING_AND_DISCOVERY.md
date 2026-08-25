# Ingredients, Processing, and Discovery

## Why ingredients come after the chemical tree

The compound and reaction network should define what is possible. Ingredients are then fabricated as natural bundles of those compounds, trapped in physical matrices and complicated by source variation.

This prevents ingredients from becoming flat effect tokens.

## Ingredient definition versus ingredient lot

### Ingredient definition

Describes the species or material in general:

- name and lore;
- matrix type;
- baseline compound ranges;
- preparation forms;
- moisture range;
- extraction modifiers;
- likely pigments and oils;
- known regional and seasonal modifiers;
- progression tier;
- observable traits.

### Ingredient lot

A persistent generated instance:

- exact resolved compound amounts;
- source region;
- season;
- supplier;
- grade;
- freshness;
- form;
- lot seed;
- purchase price;
- player-visible observations;
- actual hidden composition.

A lot is generated once and saved. Reloading never rerolls it.

## Structured variation

Variation should be understandable rather than noisy.

Recommended composition model:

```text
species baseline
× regional modifier
× seasonal modifier
× supplier and grade modifier
+ modest bounded lot variation
```

Examples:

### Wet-season Moonflower

- higher moisture;
- more Veiloside;
- slower spirit penetration until dried;
- greater chance of a mold-related impurity later;
- darker petals as a visible clue.

### Dry-season Moonflower

- lower mass and higher concentration;
- more consistent tincture extraction;
- greater fragility under heat;
- lighter, brittle petals.

### Common-grade Silver Moss

- more mineral debris;
- wider Argent Resin range;
- cheaper;
- more filtration burden.

### Apothecary-grade Silver Moss

- consistent catalyst content;
- expensive;
- less filler;
- better documented source.

## Ingredient matrices

Compounds remain in an ingredient reservoir until extracted or transformed.

Matrix properties may include:

- fibrous petal;
- woody root;
- resinous bark;
- porous fungus;
- mineral crust;
- oily seed;
- fleshy berry;
- moss or lichen mesh.

The matrix affects:

- solvent accessibility;
- crushing benefit;
- heat softening;
- rupture temperature;
- extraction rate;
- debris size;
- press yield;
- filtration behavior;
- retained solvent.

Two ingredients can contain the same compound but require different procedures because their matrices differ.

## Initial processing set

The first implementation should remain focused.

### Dry

Changes:

- water content;
- total mass;
- storage behavior;
- solvent penetration;
- compound concentration by mass;
- volatile retention;
- heat sensitivity.

Drying may happen actively or over time.

### Crush

Changes:

- surface area;
- extraction speed;
- matrix rupture;
- oxidation exposure;
- suspended debris;
- filtration burden.

Crushing should have degrees only when those degrees produce real decisions. A simple whole versus crushed state is sufficient for the first milestone.

### Soak or macerate

Uses:

- water;
- weak spirit;
- strong spirit;
- carrier oil;
- mixed solvents.

Time, temperature, and mixing remain controlled by the existing engine.

### Heat or infuse

Uses the current temperature and apparatus systems. The ingredient reservoir releases compounds while reactions may occur in the same vessel.

### Filter or press

Separates liquid from spent matrix and solids. Pressing may recover more liquid but carry more debris or oil.

## Starter ingredient roster

### 1. Moonflower

**Primary lessons:** water-dependent precursor activation, controlled heat, subtle degradation, crystallization.

Likely contents:

- Somnine;
- Veiloside;
- Lunal Salt;
- a low-impact lunar pigment;
- moisture and plant matrix.

Fair trap:

- visible violet chemistry may continue while Somnine quietly degrades into Somnalene.

Alternate products:

- sedative infusion;
- vivid dream preparation;
- Oneirite feedstock;
- Dreamglass crystals;
- poor-sedation vision tonic;
- reusable mother liquor.

### 2. Emberroot

**Primary lessons:** organic acids, reaction competition, spirit extraction, volatile warm compounds.

Likely contents:

- Emberic Acid;
- Vigilene;
- Pyrrhol;
- heat-stable pigment;
- woody matrix.

Fair trap:

- open heat removes useful volatile Pyrrhol while concentrating acid, which may redirect later reactions.

Alternate products:

- warming tincture;
- stimulant salt;
- dream-reaction reagent;
- distilled volatile fraction;
- concentrated acid intermediate.

### 3. Silver Moss

**Primary lessons:** catalysis, catalyst phase, filtration timing, oxidation.

Likely contents:

- Argent Resin;
- Verdant Salt;
- inert mineral filler;
- moisture;
- fibrous mineral matrix.

Fair trap:

- early filtering removes a suspended catalyst before it can support a later reaction.

Alternate products:

- low-temperature catalyst source;
- toxin-binding reagent source;
- spent Grey Resin;
- mineral fraction;
- filtration aid or seed material later.

### 4. Bloodroot

**Primary lessons:** useful precursor and toxin extraction, precipitation, selective purification.

Likely contents:

- Vitae Glycoside;
- Mordrine;
- plant pigment;
- sugar or tannin byproducts;
- fleshy root matrix.

Fair trap:

- the solvent that extracts the restorative precursor may also extract the toxin.

Alternate products:

- water-activated restorative;
- purified healing preparation;
- oil-bound topical ester later;
- inert Mordate precipitate;
- concentrated toxin for legitimate specialized use only if the game supports it safely.

## Second-wave ingredient roster

These remain planned rather than active.

### Dreamcap

- oil-interface and volatile chemistry;
- Aetherol source;
- emulsion risk;
- alternate illusion products.

### Frostmint

- volatile cooling compounds;
- distillation and loss under open heat;
- anti-nausea support.

### Thornberry

- Dolorine and Thornic Acid;
- acid-base manipulation;
- analgesic phase migration.

### Sunleaf

- Vigilene and oxidative chemistry;
- hot aeration can create Acrylene;
- bright visible pigments that can conceal subtle damage.

## Fair hidden traps

A progression-minded ingredient should never rely on a hidden arbitrary flag such as `advanced = true`.

Its difficulty should emerge from chemistry.

Useful trap families:

- co-extracted toxin;
- heat-sensitive active beside heat-activated precursor;
- volatile active lost during open heating;
- catalyst crystallizes in strong spirit;
- useful active migrates into the oil layer;
- emulsifier makes separation slow;
- pigment hides a reaction color;
- impurity competes for a reagent;
- stabilizer crystallizes during storage;
- filter removes catalyst or active solid;
- delayed reaction changes a bottled product;
- distillation fractions overlap;
- seasonal impurity redirects a reaction.

## Alternate-product requirement

Every important ingredient should support:

- one obvious beginner use;
- one advanced use;
- one fair trap;
- one alternate useful result from a common mistake;
- more than one solution to its trap.

This reduces dead ends and keeps failed experiments valuable.

## Observable clues

A fair ingredient provides clues through:

- color;
- aroma;
- texture;
- moisture;
- source and season;
- known folklore;
- extraction behavior;
- sediment;
- phase color;
- reaction timing;
- customer feedback;
- assay results.

The player may miss a clue, but the game should not require invisible guessing.

## Ingredient Forge

The Ingredient Forge is a developer tool that shares the Codex and chemistry engine.

### Authoring features

- define compound ranges;
- select matrix type;
- define preparation states;
- add regional and seasonal modifiers;
- add supplier and grade profiles;
- define visible traits;
- mark progression tier;
- document intended route, trap, clues, and alternate products.

### Live extraction view

For a selected lot and procedure, display:

- remaining compound in matrix;
- extracted amount by phase;
- transformed amount;
- degraded amount;
- crystallized amount;
- vapor loss;
- filtered or pressed residue;
- final effects and appearance.

### Automated protocol sweep

Run standard procedures such as:

- cold water soak;
- hot water infusion;
- weak spirit tincture;
- strong spirit tincture;
- oil maceration;
- open boil;
- reflux;
- polar and oil extraction;
- concentration and cooling;
- filtration at different times;
- distillation;
- acid or base treatment.

### Audit questions

The Forge should flag:

- no viable useful route;
- one dominant route with no tradeoff;
- unavoidable toxicity;
- intended product unreachable;
- trap without a fair clue;
- trap without more than one solution;
- material that behaves identically under every process;
- compound that never enters play;
- accidental overpowered route;
- ingredient whose lot variation overwhelms learned knowledge.

## Discovery progression

The player should gradually move through:

```text
Unknown
Observed
Suspected
Identified
Characterized
Quantified
Mastered
```

A player can use practical knowledge before exact identification.

Example:

```text
Observed:
A violet compound appears when Moonflower is warmed in water.

Suspected:
The compound seems associated with vivid dreams.

Identified:
Veiline.

Characterized:
Forms from Veiloside in warm, water-containing mixtures and degrades under excessive heat.

Quantified:
Approximate useful temperature and concentration ranges are visible.

Mastered:
Reliable formula variants and known interferences are recorded.
```
