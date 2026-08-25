# Alchemy Reaction Sandbox

A deliberately plain, dependency-free web prototype for testing a continuous pseudo-chemistry potion system before moving the design into Godot.

The prototype is not a recipe matcher. Ingredients contain compounds, processes change extraction and reaction rates, compounds transform over simulated time, and the final effects and color are calculated from the vessel's current composition.

## Run it

The simplest option is to open `index.html` directly in a modern browser.

A tiny local server also works:

```bash
cd alchemy-web-prototype
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

No install, bundler, package manager, framework, or network connection is required.

## What is implemented

### Ingredients

- **Moonflower:** Somnine and latent Veiloside
- **Emberroot:** Emberic Acid and Vigilene
- **Silver Moss:** catalytic Argent Resin and detoxifying Verdant Salt
- **Bloodroot:** restorative Vitae Glycoside and toxic Mordrine

Each added ingredient remains as a solid reservoir. Crushed ingredients extract more quickly than whole ingredients.

### Solvents

- **Water:** better for salts, medicinal compounds, and glycosides
- **Grain spirit:** better for resins and veil compounds

The base solvent locks after the first ingredient is added.

### Processes

- Add ingredients whole or crushed
- Set a continuously approached target temperature
- Stir to accelerate extraction
- Apply an ice bath for rapid cooling
- Filter remaining solids and suspended material
- Run continuously at 1x, 5x, or 20x speed
- Advance time manually in fixed steps
- Record samples for side-by-side comparisons

### Continuous chemistry

The simulation advances in small time steps. During each step it:

1. Moves actual temperature toward the selected target.
2. Extracts compounds from ingredient solids according to solvent, heat, particle size, and stirring.
3. Calculates reaction and decomposition rates from temperature and current compound amounts.
4. Consumes reactants and produces new dissolved or suspended compounds.
5. Recalculates potion effects, pH-ish acidity, color, opacity, clarity, and profile.

### Implemented reaction chains

- `Veiloside → Veiline`
- `Somnine → Somnalene` when overheated
- `Veiline + Emberic Acid → Oneirite`
- `Oneirite → Umbrol` when overheated
- `Veiline → Umbrol` under extreme heat
- `Vitae Glycoside → Vitaene`
- `Vitaene → Bitter Ash` when overheated
- `Mordrine + Verdant Salt → Mordate precipitate`

Argent Resin catalyzes Oneirite formation without being consumed. In water, much of the resin remains suspended, so filtering it too early changes later reactions.

## Useful experiments

### Gentle Moonflower

1. Use water.
2. Add crushed Moonflower.
3. Start stirring.
4. Hold near 60 to 65°C.
5. Run for roughly 90 to 150 simulated seconds.

Veiloside should convert into violet Veiline while most Somnine remains intact.

### Overheated Moonflower

Repeat the same experiment near 100°C. Somnine quietly becomes weak, nauseating Somnalene, while veil compounds darken into disorienting Umbrol. The color changes dramatically, but the Somnine damage itself is intentionally subtle.

### Catalyzed dream tonic

Combine crushed Moonflower, Emberroot, and Silver Moss near 65°C. Argent Resin should produce more Oneirite at this relatively safe temperature than Moonflower and Emberroot alone.

To test order of operations, extract Silver Moss first and filter it before adding Emberroot. Removing the suspended catalyst should reduce Oneirite formation.

### Bloodroot detoxification

Combine crushed Bloodroot and Silver Moss around 55 to 65°C. Verdant Salt binds Mordrine into pale suspended Mordate. Filtering removes the precipitate and suspended resin, improving clarity.

## Automated checks

The core simulation is separated from the UI and can be tested with Node.js:

```bash
node simulation.test.js
```

The checks currently verify:

- Gentle heat releases Veiline while preserving Somnine.
- Excessive heat creates Somnalene and Umbrol and lowers sedation.
- Argent Resin increases low-temperature Oneirite production.
- Silver Moss reduces Bloodroot toxicity and forms Mordate.
- Filtering removes solids and suspended compounds without deleting dissolved chemistry.

## File structure

- `index.html`: static interface
- `styles.css`: intentionally restrained layout and flask visualization
- `simulation.js`: data definitions and continuous reaction engine
- `app.js`: browser controls, rendering, inspector, log, and sample recorder
- `simulation.test.js`: Node-based behavior checks

## Intentional prototype limitations

- Quantities are abstract units rather than real concentrations.
- Temperature kinetics are game-oriented approximations, not physical chemistry.
- Volume, pressure, evaporation, dosage, container material, and oxidation are not simulated yet.
- Filtering is intentionally simplified to remove all solids and suspended compounds.
- Color mixing uses weighted RGB contributions rather than a physical absorbance model.
- Compounds and reaction rules are fully visible for tuning. A game version would reveal them through research and experimentation.
- State and recorded samples are not saved between page refreshes.

## Best next questions

The prototype is built to answer these before adding art or a shop loop:

1. Can the same ingredients produce several clearly different outcomes through temperature, timing, solvent, order, and filtering?
2. Do color and clarity provide useful clues without revealing every important transformation?
3. Are failures informative enough that the player wants to run another experiment?
4. Which controls feel meaningful, and which merely add ceremony?
5. How much exact compound information should remain hidden in the player-facing game?
