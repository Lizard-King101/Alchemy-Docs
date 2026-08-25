# Persistent Lab, Storage, and Time

## Core idea

The laboratory is a persistent physical archive of the player’s work.

Mixtures, layers, distillation fractions, crystals, mother liquors, reagents, and uncertain byproducts remain real simulated matter when they leave the active bench.

## Confirmed container simplification

Containers have only two states:

```text
CLEAN
FILLED
```

There is no residue, washing-quality, sterility, or cross-contamination system.

### Clean

- has no mixture state;
- is available for use;
- occupies a storage or inventory slot if owned;
- retains only container identity, type, and location.

### Filled

- contains one exact simulated vessel state;
- cannot accept a second unrelated preparation unless the player deliberately pours into it;
- may be relabeled and moved;
- continues to change over time.

### Returning to clean

A filled container becomes clean when:

- all contents are transferred;
- the player explicitly discards all contents;
- the contents are delivered or sold and the container returns, depending on packaging rules.

No cleaning minigame is required.

## Container types

The first milestone should use a small set.

### Test vial

- capacity around 5 mL;
- used for aliquots, reagents, tiny crystals, and assay samples;
- fits vial racks;
- easy to compare side by side.

### Bottle

- capacity around 50 mL;
- used for finished preparations, extracts, and useful fractions;
- fits ordinary shelf and cabinet slots.

### Storage flask

- capacity around 150 mL;
- used for bulk intermediates and mother liquor;
- occupies larger workbench or storage slots.

### Crystallization dish

Potential later or V2.1a special container:

- shallow exposed geometry;
- encourages evaporation and cooling;
- holds solids well;
- poor closure and volatile retention.

## Container properties

Keep properties focused:

- capacity;
- closure quality;
- light protection;
- compatible storage slot;
- whether it can be actively heated or attached to apparatus;
- whether solids are easy to inspect or recover.

Avoid microscopic glass material simulation unless it creates a clear gameplay decision.

## Storage locations

### Workbench

- immediate access;
- limited flask and vial positions;
- supports active setup and recent work;
- ambient light and temperature;
- visually communicates clutter.

### Open shelf

- ordinary room temperature;
- ordinary light exposure;
- normal aging, settling, and oxidation;
- inexpensive capacity.

### Dark cabinet

- strongly reduced light exposure;
- ambient temperature;
- protects light-sensitive chemistry;
- limited slots.

### Cold box

- reduced temperature;
- slower reactions and degradation;
- lower evaporation;
- may promote cold crystallization;
- may delay beneficial aging or reactions.

Cold storage is not universally superior.

## Slot limits

Storage is constrained by physical slots rather than abstract weight.

Provisional starting capacity:

```text
Workbench
- 2 flask positions
- 6 vial positions

Open shelf
- 8 bottle positions
- 12 vial positions

Dark cabinet
- 4 bottle positions
- 6 vial positions

Cold box
- 2 bottle positions
- 4 vial positions
```

Exact counts are tuning values.

## Why limited storage matters

The player will accumulate:

- several versions of the same extract;
- unknown crystals;
- reagent stock;
- a valuable oil fraction;
- mother liquor;
- a half-finished commission;
- old inherited samples;
- failed preparations with salvage potential.

Limited space creates the question:

> Is this material worth preserving?

The answer depends on current knowledge, future demand, rarity, and available glassware.

## Labels and player belief

A container has two identities.

### Actual state

Known to the simulation:

- exact compounds;
- phase distribution;
- solvent volumes;
- solids;
- temperature history;
- storage environment;
- stability;
- reaction progress;
- true effects.

### Player label

Known and authored by the player:

- custom name;
- suspected contents;
- intended purpose;
- ingredient lot references;
- date;
- warning icons;
- confidence;
- notes;
- linked formula or experiment.

Examples:

```text
Purple Extract #4
Moonflower Lot MF-12
Suspected Veiline
Do not boil
```

```text
Oneirite Mother Liquor
Low Somnine
Residual Lunal Salt
Try cooling again
```

```text
Why Is It Warm
Unknown oil fraction
Not for customers
```

The game should allow personality without sacrificing useful metadata.

## Automatic provenance

The simulation quietly records:

- source vessel;
- transfer time;
- amount transferred;
- source mixing state;
- ingredient lots;
- additions;
- process history;
- apparatus changes;
- storage moves;
- label changes;
- assay links;
- formula links.

The player sees a readable history. Developer Mode can expose the full ledger.

## Stored chemistry

Filled containers can continue to:

- react slowly;
- oxidize;
- separate into layers;
- settle;
- crystallize;
- redissolve;
- evaporate through imperfect closure;
- lose volatile compounds;
- become more or less stable;
- change color or opacity;
- form sediment;
- age into a useful product.

The same deterministic engine should govern foreground and stored behavior.

## Safe exit rules

When the application closes or the in-game day ends:

- burners turn off;
- manual cooling stops unless the vessel is moved to cold storage;
- stirring stops;
- separatory and filtration actions stop;
- apparatus enters a safe passive state;
- stored containers retain current state;
- the save records a timestamp.

No active unattended burner disasters are required for the core game.

## Offline simulation

Implementation status as of 2026-08-25: the web model rehydrates each filled vessel, applies its typed storage environment and container closure, forces passive controls, rebases the matter ledger, and advances through the same engine used in foreground play. Advancement supports a caller-configured cap, records one provenance event per filled container, updates the timestamp once, and returns only observable change classes. The persistent-laboratory UI now exposes local save/load, storage moves, partial samples, elapsed-time preview, restoration, and return summaries. Non-blocking handling for representative large inventories, migrations, and knowledge-aware summary specificity remain open.

On load:

```text
elapsed time = current timestamp - last simulated timestamp
```

Each filled container advances under its stored environment.

### Determinism requirements

- no new random rolls during elapsed-time stepping;
- lot composition already resolved;
- same starting state plus same elapsed duration produces the same result;
- the save records the last simulated time after a successful update;
- reloading again at the same timestamp does not double-advance;
- large elapsed periods may use safe adaptive stepping or analytical shortcuts, but must match foreground results within tolerance.

## Real-time versus game-time policy

Current recommendation:

- use real elapsed time for the prototype because it creates an immediately delightful return loop;
- apply a configurable cap for progression balance and save migration safety;
- let in-game days also advance chemistry when the player chooses to end a day;
- avoid punishment that requires daily login.

The exact cap remains an open question.

## Return summary

After offline advancement, compare observable before and after state.

Report changes such as:

- visible crystals formed;
- sediment settled;
- layers separated;
- volume changed noticeably;
- color shifted;
- cloudiness increased or decreased;
- aroma weakened;
- stability estimate changed, if known;
- known reaction completed;
- a label warning may now be relevant.

Do not reveal exact hidden compounds unless the player has the knowledge and instrument access.

## Backlog management tools

To avoid hoarder paralysis:

- sortable racks;
- search by custom label;
- filter by ingredient lot;
- filter by date;
- filter by color or physical state;
- player tags;
- favorites;
- warning marks;
- recently changed filter;
- formula and experiment links;
- duplicate comparison suggestions;
- explicit bulk discard for selected confirmed waste.

The game should never delete a stored preparation automatically.

## Useful byproducts to preserve

- oil layer;
- polar mother liquor;
- isolated crystals;
- filter cake;
- distillation heads;
- distillation heart;
- distillation tails;
- recovered solvent;
- spent catalyst;
- precipitated toxin;
- partially reacted intermediate;
- unknown sample;
- aged preparation.

## Representative player story

A player stores a bottle labeled `Moonflower #2, too weak`.

After elapsed time:

- violet crystals settle;
- the liquid becomes pale;
- the return summary reports both changes.

The player later learns or manufactures a veil-family assay.

They:

1. sample the clear liquid and get a weak result;
2. shake the bottle;
3. sample the suspension and get a strong result;
4. warm the sample in spirit;
5. observe the crystals dissolve;
6. update the notebook;
7. filter and preserve the crystals;
8. use them in a compact traveling dream preparation.

The weak potion was an unidentified physical state, not a dead failure.
