# Alchemy Lab V2 Implementation Report

## Purpose

V2 proves that the Alchemy Codex can drive a continuous physical-chemistry simulation without compound-specific branches in the engine. The prototype deliberately uses controlled reagents rather than final natural ingredients so the solvent, phase, apparatus, reaction, solid, and conservation systems can be evaluated in isolation.

## Runtime data flow

```text
Codex debug snapshot
        +
V2 tuning overlay
        +
protocol/test-mixture data
        ↓
tools/build_data.py
        ↓
chemistry-data.js
        ↓
Generic AlchemyEngine
        ↓
Static browser laboratory
```

A reaction can be changed in Codex data and rebuilt without adding named logic to `simulation.js`.

## Simulation state

Each vessel tracks:

- temperature and target temperature
- apparatus and mixing mode
- water, ethanol, and carrier-oil volumes
- emulsion level
- every compound in polar liquid, oil liquid, suspended solid, settled solid, vapor, and filter-cake states
- crystal seeding and nucleation state
- saturation capacities and ratios
- active and blocked reaction diagnostics
- derived color, opacity, cloudiness, and effect profile
- timeline history

The laboratory contains a main vessel and two fully simulated receivers. A receiver can be inspected, heated, mixed, distilled again, filtered, or used as the source of another separation.

## Canonical tick order

```text
1. Move vessel temperature toward its target
2. Evaporate solvent and volatile compounds
3. Route returned vapor or distillate
4. Update emulsion contact
5. Repartition dissolved compounds between polar and oil phases
6. Evaluate all eligible reactions from a frozen state snapshot
7. Scale reactions competing for shared reactants
8. Apply all reaction consumption and production together
9. Recalculate solubility and crystallization
10. Settle or resuspend solids
11. Derive appearance and biological effects
12. Record timeline history and audit matter
```

This order is intentionally deterministic. Reversing the compiled reaction list produces the same chemical result in the regression suite.

## Reaction execution

The generic interpreter supports:

- reactant and product stoichiometry
- polar, oil, interface, vapor, and solid loci
- temperature, acidity, water-fraction, ethanol-fraction, oxygen, contact, and solvent-volume conditions
- catalysts and required catalyst phases
- multiple phase variants
- mass-action and first-order rate models
- simultaneous shared-reactant competition
- player-facing blockers and observations

The UI exposes both the desired rate and final competition-adjusted rate through reaction diagnostics.

## Physical systems proven in V2

### Solvent drift

Open heating preferentially removes spirit and gradually changes the extraction environment. Covered and reflux apparatus return increasing fractions of vapor. Distillation transfers vapor into a chosen receiving vessel.

### Oil-polar behavior

Compounds continuously repartition according to water, spirit, and oil affinity. Interface reactions depend on contact. Stirring increases contact but also creates an emulsion that makes later funnel separation less clean.

### Crystallization

Crystallizable compounds receive temperature- and ethanol-dependent capacities. Supersaturation can remain metastable until seeded or beyond a spontaneous nucleation threshold. Crystals grow, suspend, settle, filter, and redissolve when conditions allow.

### Conservation

All additions, reaction net changes, evaporation losses, and matter remaining in vessels are reconciled by the audit. Filtration and layer transfer move matter rather than deleting it.

## Vertical-slice behaviors

The current slice demonstrates:

- gentle Veiloside activation while preserving Somnine
- silent Somnine degradation into Somnalene
- visible Veiline and Oneirite degradation into Umbrol
- Argent Resin catalysis and catalyst exhaustion
- simultaneous competition for Emberic Acid
- oil-interface Aetherveil formation
- emulsion generation and settling
- funnel enrichment of an oil-soluble product
- Aetherol distillation and fraction capture
- Lunal Salt antisolvent crystallization
- Dreamglass formation, crystal growth, settling, and filtration
- Somnate reversal with Calx and Calxate production

## Verification

The packaged build includes:

- 17 deterministic engine regression tests
- reaction-order invariance testing
- refresh-without-matter-mutation testing
- open-versus-reflux comparison
- conservation checks after reaction, separation, and filtration
- headless browser tests covering protocol loading, stepping, active reactions, emulsions, crystals, filtering, distillation, receivers, export, layout width, and console errors

## Best next stage

The next major task is **ingredient fabrication on top of the proven chemistry**, not another engine rewrite.

That stage should add:

1. Ingredient matrices that release compounds at different rates.
2. Preparation states such as whole, chopped, crushed, dried, and aged.
3. Hidden impurities, natural catalysts, pigments, oils, and emulsifiers.
4. Batch quality and seasonal composition ranges.
5. Progression-minded ingredients with intended routes, fair traps, alternate products, and observable clues.
6. A generated ingredient-to-compound coverage map.
7. Canonical extraction experiments that prove each ingredient can be handled in more than one useful way.

Once that ingredient layer survives the laboratory, the same data can move into the potion-shop loop with suppliers, customer constraints, notebook discovery, and living economics.
