# UI, UX, and Presentation

## Presentation recommendation

Use compact, readable 2D scenes rather than a large walkable world for the first full game implementation.

The laboratory and shelf should feel physical, but the UI can remain information-rich and mouse-driven.

## Primary screens

### Shop counter

Purpose:

- meet customers;
- clarify requests;
- accept or decline commissions;
- deliver preparations;
- receive feedback;
- show reputation and relationship consequences.

### Laboratory bench

Purpose:

- process ingredients;
- control vessels and apparatus;
- observe reactions;
- sample, separate, filter, distill, bottle, and label.

### Storage shelves

Purpose:

- inspect filled containers;
- move them between environments;
- compare versions;
- search labels;
- decide what to keep;
- see visual history of the player’s work.

### Notebook or study

Purpose:

- read books;
- review claims and observations;
- inspect knowledge confidence;
- compare formulas;
- plan experiments;
- link stored samples.

### Market and town map

Purpose:

- buy lots and solvents;
- visit institutions;
- order supplies;
- access story scenes;
- communicate a larger world with limited art.

### Garden or greenhouse

Purpose:

- grow a small controlled ingredient supply;
- later experiment with cultivation conditions;
- create a calm visual counterpoint to the laboratory.

## Laboratory information hierarchy

The interface should answer four questions quickly:

1. What is physically in the vessel?
2. What is happening now?
3. What can the player control?
4. What evidence is visible at the player’s current knowledge level?

### Recommended layout

#### Left panel: Inputs and apparatus

- ingredient lots;
- solvents;
- known reagents;
- container selection;
- apparatus mode;
- process controls.

#### Center: Physical bench

- active vessel;
- polar and oil layers;
- solids;
- temperature;
- vapor or condenser;
- receiving vessel;
- visible labels and container positions.

#### Right panel: Context inspector

Tabs or modes:

- Overview;
- Observations;
- Known effects;
- Compounds, when knowledge allows;
- Reactions, in Developer Mode;
- Solids;
- History;
- Audit, in Developer Mode.

#### Bottom drawer: Timeline and log

Hidden by default or collapsible:

- temperature history;
- volume history;
- selected observation events;
- formula steps;
- reaction rates in Developer Mode.

## Player Mode and Developer Mode

### Player Mode

Shows only information justified by:

- direct observation;
- learned knowledge;
- available tools;
- assay results;
- formula history;
- book claims.

### Developer Mode

Shows:

- exact compounds;
- phase inventories;
- reaction rates;
- blockers;
- saturation;
- extraction reservoirs;
- hidden lot composition;
- conservation audit;
- offline stepping details.

Developer Mode is essential for tuning and explaining unexpected results.

## Avoiding overcrowding

The current prototypes prove that deep information can exist without remaining visible at all times.

Use:

- progressive disclosure;
- tabs;
- hover details;
- collapsible logs;
- pinned watch compounds or observations;
- compact status chips;
- contextual controls;
- default presets for simple actions;
- advanced panels for precision.

The player should be able to brew a basic infusion without reading a wall of numbers.

## Visual evidence

The vessel should communicate:

- layer colors;
- relative volumes;
- clarity;
- cloudiness;
- emulsion;
- suspended particles;
- settled solids;
- crystals;
- bubbles and vapor;
- temperature;
- active heating or cooling;
- transfer path.

Minimal art can still make this compelling through smooth interpolation and sound.

## Color as evidence

Color must be useful but not omniscient.

The UI should support:

- different colors by phase;
- color moving into crystals;
- subtle changes for silent degradation;
- pigment interference;
- darkness and opacity masking reactions;
- learned color annotations.

Accessibility should not rely on hue alone. Add:

- texture;
- brightness;
- labels;
- shape;
- pattern;
- optional color descriptions.

## Storage UI

The shelf should feel spatial while remaining searchable.

Each slot can show:

- container silhouette;
- label;
- fill level;
- phase layering;
- visible sediment;
- warning or favorite tag;
- recent-change marker.

Search and filters:

- label;
- date;
- ingredient lot;
- suspected family;
- color;
- storage location;
- formula;
- recently changed;
- commission link.

## Labeling interaction

Labeling should be quick.

Fields:

- freeform name;
- optional structured tags;
- warning icon;
- player notes;
- suspected compound or family;
- linked formula;
- date automatically recorded.

The player should be able to use humorous names without losing provenance.

## Overnight summary UI

A return screen should show:

- elapsed time;
- number of changed containers;
- the most significant observable changes;
- click-through to each container;
- no forced inspection of unchanged items.

Example card:

```text
Moonflower Extract #4
Open Shelf

- Violet crystals formed.
- Liquid became paler.
- Sediment settled into a distinct layer.
```

## Commission UI

Present the human request first, then translate known constraints into a compact brief.

Example:

```text
Customer: Night Watch Guard

Required
- Alertness: moderate+
- Duration: 6h+
- Confusion: trace max

Preferences
- Low volume
- Budget: 30 coins

Unknown
- Exact tolerance for bitterness
```

Clarifying questions can reveal or adjust constraints.

## Formula history UI

A formula comparison should highlight differences:

```text
Version 3 → Version 4

- Hold temperature: 68°C → 63°C
- Emberroot added before activation → after Veiline appeared
- Cooled before Lunal Salt addition

Observed result
- More Somnine preserved
- Higher Oneirite yield
- Less Umbrol
- Slower crystal formation
```

## Low-art strategy

Art effort can focus on high-value assets:

- shop and lab background scenes;
- equipment silhouettes;
- bottle and ingredient icons;
- customer portraits or busts;
- subtle vessel animations;
- labels and notebook typography;
- lighting and ambient effects;
- audio feedback.

Systems supply variety. The game does not need unique animation for every reaction.

## Audio

Sound can carry much of the tactile pleasure:

- gentle bubbling;
- glass clink;
- burner ignition;
- condenser drip;
- crystal chime or soft crackle;
- stirring;
- paper and label sounds;
- shelf placement;
- market ambience;
- muted overnight summary cue.

## Accessibility and comfort

- pause simulation at any time;
- adjustable time scale;
- clear unit labels;
- keyboard shortcuts;
- no essential color-only clues;
- reduced motion option;
- text size scaling;
- optional simplified numeric display;
- confirmation for discarding filled containers;
- formula auto-recording to reduce note-taking burden;
- no real-time login punishment.

## Godot scene recommendation

A future Godot implementation may use:

```text
Main
├── ShopCounter
├── Laboratory
├── Storage
├── Study
├── TownMap
└── OverlayUI
```

The chemistry engine and Codex should remain presentation-independent. Godot scenes read state and issue commands rather than reimplementing chemical logic.
