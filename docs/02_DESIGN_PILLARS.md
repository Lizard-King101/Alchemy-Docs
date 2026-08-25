# Design Pillars

These pillars are implementation filters. A feature that conflicts with several of them should be redesigned or removed, even when it sounds attractive in isolation.

## 1. Alchemy is a system, not a recipe catalog

The player manipulates physical and chemical state:

- compounds;
- solvents;
- phases;
- temperature;
- time;
- mixing;
- apparatus;
- reactions;
- solids;
- storage conditions.

A recipe is a player-authored procedure for reproducing an outcome. It is not the primary source of truth.

### Implications

- Do not hard-code named potions as the result of ingredient combinations.
- Do not require one exact solution to most commissions.
- Allow alternate delivery forms and side-effect tradeoffs.
- Let addition order and preparation history matter.
- Keep the generic engine independent of compound names.

## 2. Knowledge is progression

The player begins with observations, folklore, incomplete books, and broad tests. Over time they identify compounds, characterize conditions, quantify behavior, and master reliable procedures.

Progression should unlock:

- better questions;
- better control;
- better evidence;
- more precise equipment;
- new transformations;
- access to more demanding customers.

It should not merely increase a crafting number.

### Implications

- The notebook tracks confidence and source.
- Books contribute claims, not omniscient truth.
- Assay reagents must be learned, produced, and spent.
- Developer Mode can show exact state, but Player Mode should expose evidence.
- A player who understands the system may attempt advanced chemistry early with crude tools.

## 3. Failure teaches or leaves useful matter

The simulation never creates an abstract `failed_potion` item. It creates a chemical state that did not satisfy the current intention.

A failed commission brew might still contain:

- a useful intermediate;
- a valuable oil layer;
- recoverable solvent;
- purified crystals;
- a catalyst;
- a different delivery form;
- evidence about a compound;
- a procedure worth revising.

### Implications

- Failure messages should explain observable consequences.
- Byproducts and fractions should be storable.
- Alternate products should exist for many mistakes.
- Total dead ends should be rare and chemically understandable.
- The player should often think, “That did not work for this, but it may work for something else.”

## 4. The laboratory remembers

The laboratory is a persistent physical backlog rather than a resettable crafting screen.

Filled containers can:

- settle;
- separate;
- crystallize;
- redissolve;
- age;
- react slowly;
- evaporate;
- oxidize;
- lose volatile material;
- improve or degrade.

The shelf becomes the player’s external memory and a source of future opportunities.

### Implications

- Storage space is limited.
- Containers are clean or filled, nothing more complicated.
- Labels and notes preserve player belief.
- Actual chemical state remains independent from the label.
- Offline elapsed time advances deterministically.
- Returning to the game should produce an observable change summary.

## 5. The economy changes the best answer

A chemically valid solution is not automatically the best commercial solution.

The player must balance:

- ingredient cost;
- lot quality;
- supplier reliability;
- processing time;
- solvent recovery;
- container availability;
- shelf stability;
- customer budget;
- market demand;
- side-effect tolerance;
- reputation risk.

### Implications

- Shortages and seasonal composition shifts matter.
- Cheap materials can become valuable through purification.
- Premium reagents buy consistency, not universal superiority.
- A formula should have substitutions and variants.
- The best procedure may change from one week to the next.

## 6. Depth comes from interaction, not content volume

The game should create many situations from a modest data set.

Depth comes from combining:

- compound networks;
- ingredient matrices;
- lot variation;
- solvent ratios;
- apparatus;
- customer constraints;
- storage conditions;
- market events;
- player knowledge.

### Implications

- Prefer reusable reaction families over bespoke scripted recipes.
- Prefer constraint-driven commissions over hundreds of unique quest items.
- Prefer a small number of well-connected ingredients over dozens of flat ones.
- Add new systems only when they interact with existing systems.
- Every major mechanic should influence at least two others.

## 7. Mystery comes from hidden information, not hidden rules

A player may not know what is in a vial, but the simulation must know. The same initial state and actions must produce the same result.

### Implications

- No random false-positive or false-negative assays.
- Inconclusive tests must have deterministic chemical causes.
- Ingredient lots resolve their variation once and store it.
- Poor instructions can be vague, incomplete, or optimized for another outcome, but should not lie randomly.
- Developer Mode must be able to explain every result.

## 8. Physical intuition should remain readable

The chemistry is fictional, but the rules should support useful intuition:

- heat speeds reactions but may destroy delicate compounds;
- solvent choice changes what dissolves;
- oil and polar layers separate;
- stirring increases contact but may create emulsions;
- evaporation concentrates nonvolatile matter;
- cooling or antisolvent addition may create crystals;
- volatile compounds can be lost or distilled;
- catalysts accelerate reactions without necessarily being consumed.

### Implications

- Fictional exceptions should be rare and clearly taught.
- Visuals should provide evidence without becoming a complete answer key.
- Player-facing terminology should be understandable without a chemistry degree.

## 9. Friction must create decisions, not chores

Limited storage, time, reagents, and glassware are useful. Repeated cleaning quality, microscopic contamination, and administrative busywork are not.

### Confirmed simplification

Containers have only two states:

```text
CLEAN
FILLED
```

Emptying, discarding, or fully transferring contents returns the container to clean. There is no residue or cross-contamination simulation.

## 10. Build the game around the strongest uncertainty first

The project uses web prototypes because they make systemic iteration fast. Godot presentation should follow once the core loop is proven.

### Implications

- Do not rush into a full world before the ingredient and discovery layer works.
- Preserve dependency-light tools for tuning.
- Generate documentation and visualizations from authoritative data.
- Treat the Codex as a product-development instrument, not merely runtime data.
