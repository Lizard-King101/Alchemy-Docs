# Knowledge, Books, Reagents, and Assays

## Core idea

The player should not receive perfect compound analysis for free.

Early understanding comes from:

- appearance;
- source and season;
- inherited notes;
- books;
- supplier claims;
- controlled experiments;
- customer feedback;
- player-manufactured reagents;
- small-scale assays.

Knowledge is accumulated evidence with source and confidence.

## Knowledge stages

```text
Unknown
Observed
Suspected
Identified
Characterized
Quantified
Mastered
```

### Unknown

The player has no useful record.

### Observed

A repeatable physical or effect clue has been seen.

### Suspected

The notebook links evidence to a family, compound, or process hypothesis.

### Identified

The player has enough evidence to name the compound or phenomenon.

### Characterized

Important conditions, interactions, and failure modes are known.

### Quantified

The player can estimate useful ranges, concentration bands, or rates.

### Mastered

The player has reliable formulas, known interferences, and multiple handling routes.

## Claims, evidence, and truth

The notebook should distinguish:

- **claim:** information asserted by a source;
- **observation:** something the player directly saw;
- **test result:** output from a controlled assay;
- **customer outcome:** practical biological evidence;
- **hypothesis:** the player’s current interpretation;
- **confirmed knowledge:** a threshold reached through evidence.

The hidden simulation truth remains separate.

## Books and instructions

Books add claims and procedures rather than magical unlock flags.

A source may provide:

- ingredient description;
- suspected compound family;
- extraction method;
- broad temperature window;
- warning;
- reagent formula;
- assay protocol;
- separation technique;
- named reaction;
- historical or cultural context.

### Source quality

Sources can differ through:

- precision;
- completeness;
- context;
- edition age;
- intended use;
- school of alchemy;
- author bias;
- translation quality.

Poor sources should not randomly lie.

They may be:

- vague;
- incomplete;
- based on a different ingredient variety;
- optimized for another product;
- written before a modern distinction was known;
- overly confident about a broad rule;
- missing a safety warning;
- imprecise about quantities or temperature.

Example:

```text
Folk pamphlet:
“Boil Moonflower until it becomes deeply purple.”

Modern laboratory text:
“Veil activation usually proceeds in warm water between approximately 55°C and 70°C. Deep indigo color may indicate thermal breakdown rather than increased dream activity.”
```

Both can be internally fair.

## Player-made reagents

Assay reagents are real chemical preparations.

The player must:

- discover or purchase a formula;
- obtain source ingredients;
- process them;
- produce the reagent;
- bottle and label it;
- store it appropriately;
- spend a real amount in each test.

A reagent can become:

- too dilute;
- exhausted;
- crystallized;
- degraded;
- in the wrong phase;
- contaminated by a deliberate mixed preparation, but not by invisible container residue;
- unsuitable for a specific sample matrix.

These states emerge from chemistry.

## Aliquots

Testing begins by drawing a small sample into a clean vial.

The transfer is real.

A sample contains a proportional share of:

- water;
- ethanol;
- oil droplets, depending on sampling and mixing;
- dissolved compounds;
- suspended particles;
- suspended crystals.

Settled crystals remain behind unless the source is stirred or shaken first.

This creates useful procedural distinctions:

- sample the clear upper phase;
- sample the lower phase;
- mix first and sample suspension;
- take an oil-layer sample;
- filter before testing;
- warm the sample before adding reagent.

## Assays use the same engine

An assay is a guided procedure composed of normal chemistry data.

It should not contain a hidden UI rule such as `if Veiline then purple`.

A data-driven assay may specify:

- recommended sample volume;
- acceptable sample phase;
- reagent and amount;
- mixing;
- temperature;
- duration;
- expected observable reactions;
- detection threshold;
- known interferences;
- interpretation rules.

The actual reaction still occurs through the ordinary engine.

## Initial assay families

### Alkaloid screen

A broad reagent forms cloudiness or precipitate with accessible free alkaloids.

Possible interpretation:

> At least one accessible alkaloid is probably present.

It does not distinguish Somnine, Vigilene, Mordrine, or Dolorine by itself.

### Veil-family screen

A reagent creates a colored ring, bloom, or precipitate with veil-family compounds.

Possible observations:

- pale violet ring;
- strong violet bloom;
- dark indigo precipitate;
- no visible response;
- response obscured by pigment.

### Free-acid indicator

Distinguishes accessible free organic acid from acid already consumed in a salt or complex.

This is commercially useful because a brew may contain acid-derived products while lacking free acid for another reaction.

### Mordrine screen

A small Verdant reagent dose forms a recognizable inert precipitate when accessible Mordrine is present.

This test also teaches the preparative detoxification route at miniature scale.

### Crystallization assay

A tiny sample is cooled or given strong spirit.

The player observes:

- whether crystals form;
- nucleation delay;
- crystal color;
- whether warming redissolves them;
- whether the liquid loses color.

## Positive, negative, and inconclusive results

### Positive

A reaction or observation crosses a known threshold.

Positive results should generally be trustworthy.

### Negative

No qualifying response occurred under the test conditions.

A negative means:

> The target was not detected in this sample under these conditions.

It does not always mean total absence.

### Inconclusive

The game identifies a deterministic reason that interpretation is unreliable.

Examples:

- target concentration below detection threshold;
- target resides mostly in the oil phase while polar sample was tested;
- target bound into another form;
- pigment masks the color;
- opacity prevents visual confirmation;
- reagent consumed by a competing compound;
- sample acidity destroys the reagent;
- emulsion prevents adequate contact;
- crystals were left behind during sampling.

The UI should state the limitation when the player’s knowledge allows it.

## Early, middle, and advanced testing

### Early laboratory

- visual inspection;
- broad family reagents;
- crude acidity indicator;
- controlled microheat;
- simple crystallization dish;
- smell and color descriptions.

### Middle laboratory

- selective precipitation;
- phase-transfer tests;
- reference standards;
- improved measuring tools;
- controlled microheating;
- basic optical or magical spectrum viewer.

### Advanced laboratory

- concentration bands;
- compound-specific standards;
- automated titration;
- solvent-composition measurement;
- comparative spectral traces;
- more precise stability estimates.

Developer-level exact numbers may remain inaccessible or require exceptional late-game equipment.

## Notebook design

Each knowledge record should contain:

- subject;
- current name or placeholder;
- stage;
- evidence entries;
- source claims;
- known conditions;
- known reactions;
- known interferences;
- linked ingredients;
- linked formulas;
- linked stored samples;
- player notes;
- confidence.

Example:

```text
Unknown Violet Compound A
Stage: Suspected

Evidence:
- Appeared after warming wet-season Moonflower in water.
- Veil assay positive.
- Strong spirit sample produced less of it.
- Customer reported vivid dreams.

Hypothesis:
Likely Veiline.

Open questions:
- Does it survive reflux?
- Is the dark indigo product the same compound at higher concentration?
```

## Formula and notebook relationship

A formula is a procedure. A notebook entry is knowledge.

A formula can link to:

- the claims used to design it;
- observed results;
- assay results;
- ingredient lots;
- saved samples;
- customer outcomes;
- later revisions.

This lets the player revisit why a formula was believed to work.

## Economic role of knowledge

Knowledge can save:

- ingredients;
- reagents;
- containers;
- time;
- failed commissions;
- storage space;
- reputation.

Books and testing equipment therefore compete economically with raw stock and shop upgrades.

## Exploitable chemistry is allowed

Because assay reagents are real substances, clever players may discover preparative uses for them at larger scale.

A detection reagent might also:

- precipitate a toxin;
- bind a family of compounds;
- seed crystals;
- alter phase preference;
- catalyze a reaction.

The game should permit this when the chemistry data supports it.
