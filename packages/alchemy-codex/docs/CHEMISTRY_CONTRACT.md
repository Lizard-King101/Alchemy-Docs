# Alchemy Physical Chemistry Contract v0.1

**Status:** Proposed baseline for implementation  
**Scope:** Web chemistry engine first, Godot-compatible data model later  
**Primary goal:** Make outcomes emerge from composition, phase, process, time, and apparatus rather than hard-coded recipes

---

## 1. Purpose

This contract defines the rules that every compound, reaction, process, apparatus item, experiment, ingredient, and player-facing observation must obey.

It exists to prevent three common failures:

1. **Recipe camouflage**  
   A system appears chemical, but the engine is secretly checking whether a named ingredient combination is present.

2. **Data drift**  
   The document says one thing, the web prototype implements another, and the Godot version eventually invents a third.

3. **Arbitrary difficulty**  
   Advanced ingredients are difficult because of hidden exceptions rather than because they contain compounds whose ordinary physical behavior creates a recognizable trap.

The contract is not a claim of scientific accuracy. It is a fictional physical-chemistry grammar inspired by real ideas such as miscibility, extraction, volatility, phase partitioning, catalysis, thermal degradation, precipitation, crystallization, reflux, and distillation.

### 1.1 Design promise

A player should eventually be able to explain an outcome in sentences such as:

> The strong spirit extracted the veil resin, but it also reduced the salt's solubility. When the tincture cooled, the catalyst crystallized out before the synthesis step.

That is better than:

> This ingredient requires apparatus tier four because the designer marked it advanced.

---

## 2. Realism boundary

### 2.1 The simulation will model

- water, ethanol, and carrier oil as distinct solvent components;
- water and ethanol as a single miscible polar liquid phase;
- carrier oil as a separate nonpolar liquid phase;
- extraction from ingredient matrices;
- temperature-dependent reaction rates and degradation;
- solvent evaporation and vapor capture;
- phase partitioning and cross-phase contact;
- mixing, emulsion formation, settling, and separatory-funnel transfer;
- dissolved, suspended, crystallized, precipitated, settled, and vaporized material;
- temperature- and solvent-dependent solubility;
- supersaturation, nucleation, crystal growth, and redissolution;
- continuous, condition-gated, data-defined reactions;
- catalyst and inhibitor effects;
- competing reactions resolved from the same state snapshot;
- derived color, clarity, opacity, layers, and potion effects;
- filtration, decanting, sampling, transfer, reflux, and distillation as matter movement.

### 2.2 The initial simulation will not model

- atoms, bonds, molecular geometry, or balanced real chemical equations;
- real thermodynamic constants or laboratory-grade pH calculations;
- dangerous real-world synthesis instructions;
- pressure vessels, explosions, glass failure, or apparatus material compatibility;
- microbial growth, fermentation biology, or gas chemistry beyond generic vapor loss;
- detailed crystal lattice polymorphs;
- fluid dynamics or actual droplet-scale emulsions;
- pharmacokinetics more detailed than data-driven dose and release profiles.

The schemas preserve extension points for some deferred systems, but the prototype should not implement them until the simpler mechanics produce interesting decisions.

---

## 3. Canonical terminology

### 3.1 Compound

A named pseudo-chemical substance with physical properties, phase affinities, possible effects, and a stable ID.

A compound does **not** own its reactions. Reactions are independent records connecting compounds.

### 3.2 Solvent component

A liquid used to dissolve or transport compounds. The first contract includes:

- `water`
- `ethanol`
- `carrier_oil`

A commercial product such as Grain Spirit is a mixture of solvent components, not a fourth fundamental solvent.

### 3.3 Polar phase

The single miscible liquid phase formed by all water and ethanol in a vessel.

### 3.4 Oil phase

The carrier-oil liquid phase. It is immiscible with the polar phase under ordinary conditions.

### 3.5 Interface

The contact region between the polar and oil phases. Interface reactions require both phases and are accelerated by mixing or a phase-transfer catalyst.

### 3.6 Ingredient matrix

The remaining physical plant, mineral, fungal, animal, or magical material from which compounds are extracted.

An ingredient lot contains compounds trapped in one or more matrix compartments. Crushing, grinding, heat, solvent, and time alter extraction access but do not transform an ingredient directly into an effect.

### 3.7 Crystal

The solid state of the **same compound** that was previously dissolved. Crystallization is a reversible physical transition when conditions permit.

```text
Lunal Salt (dissolved) ⇌ Lunal Salt (crystal)
```

### 3.8 Precipitate

A new, poorly soluble compound created by a reaction.

```text
Mordrine + Verdant Salt → Mordate (precipitate)
```

Heating Mordate does not automatically recreate Mordrine and Verdant Salt. A reverse reaction must be explicitly defined if one exists.

### 3.9 Reaction

A data-defined transformation that consumes declared reactants and produces declared products under declared conditions.

Hydrolysis, synthesis, decomposition, oxidation, salt formation, complexation, esterification, and reactive precipitation all use the same reaction mechanism.

### 3.10 Process

A player or apparatus action that changes the physical environment or transfers matter: heating, cooling, stirring, filtering, distilling, settling, or separating.

A process is not allowed to conjure a named chemical result. It changes conditions; the chemistry engine decides what follows.

---

## 4. Units and numeric conventions

The first engine uses consistent fictional units.

| Quantity | Unit | Notes |
|---|---|---|
| Time | simulated seconds | Fixed-step simulation |
| Temperature | °C | Familiar player-facing scale |
| Liquid volume | mL | Water, ethanol, and oil tracked separately |
| Compound amount | equivalent units (`eu`) | Stoichiometric game unit analogous to amount of substance |
| Concentration | `eu / mL` | Calculated per phase |
| Mixing intensity | `0..1` | 0 still, 1 vigorous |
| Emulsion level | `0..1` | 0 clean layers, 1 persistent emulsion |
| Oxygen exposure | `0..1` | Apparatus and stirring dependent |
| Opacity / turbidity | `0..1` | Display abstraction |
| Acidity index | `0..14` | pH-like fictional condition scale |
| Effect load | abstract dose units | Derived from final composition and route |

### 4.1 Equivalent units

`eu` are used so reaction stoichiometry and concentration remain meaningful without assigning real molecular weights.

Rules:

- The engine never silently deletes `eu`.
- Reactants not converted by a reaction remain present.
- A reaction that creates waste, gas, tar, or residue must declare that product.
- Material may leave active vessels only through a declared transfer, filter cake, sample, receiver, spill, or environmental-loss record.
- Exact mass conservation is not claimed until compounds receive optional `mass_factor` data. Inventory conservation is mandatory.

### 4.2 Fixed time step

The canonical simulation step is fixed and deterministic. The recommended baseline is `0.10 s`.

Display speed may run at 1×, 5×, or 20×, but the engine should perform repeated fixed steps rather than increasing the physical time step. This prevents fast-forward from changing reaction outcomes.

---

## 5. Source of truth and determinism

### 5.1 Data ownership

The runtime must consume compiled chemistry data. The engine may contain generic algorithms, but must not contain compound-specific `if` statements such as:

```js
if (hasVeiline && hasEmbericAcid) makeOneirite();
```

The equivalent reaction must be a data record.

### 5.2 Stable identifiers

- IDs use lowercase `snake_case`.
- IDs are immutable after release.
- Display names may change without breaking saves or references.
- References use IDs, never display names.

### 5.3 Determinism

Given the same:

- compiled chemistry version;
- initial state;
- process command sequence;
- fixed step;
- random seed;

…the simulation must produce the same result.

Randomness is permitted for natural ingredient composition, nucleation delay, contamination, and apparatus variance, but every random draw must use an explicit seeded stream.

### 5.4 Replay log

Every prototype experiment should be serializable as:

```text
initial state + timestamped commands + chemistry version + random seed
```

This supports regression tests, bug reproduction, and shareable player formulas later.

---

## 6. Vessel and apparatus state

A simulation workspace may contain several vessels. A distillation pot and receiver are two vessels connected by apparatus, not one vessel with a special “receiver phase.”

### 6.1 Vessel state

Each vessel tracks at minimum:

```yaml
id: main_flask
capacity_ml: 250
actual_temperature_c: 22
environment_temperature_c: 22
heat_input: 0
cooling_input: 0
mode: open

solvents_ml:
  water: 80
  ethanol: 20
  carrier_oil: 0

mixing_intensity: 0
emulsion_level: 0
oxygen_exposure: 1

compound_inventory: {}
ingredient_lots: []
solid_inventory: {}
```

### 6.2 Compound locations

A compound can exist simultaneously in multiple locations:

- dissolved in polar phase;
- dissolved in oil phase;
- adsorbed to ingredient matrix;
- suspended as microcrystals;
- settled as crystals;
- suspended as precipitate;
- settled as precipitate;
- suspended as insoluble resin or debris;
- present in vapor transit;
- recorded as filtered cake or environmental loss.

The engine should store amounts by location rather than choosing one global phase label per compound.

### 6.3 Apparatus modes

The baseline modes are:

| Mode | Vapor behavior | Oxygen | Typical use |
|---|---|---:|---|
| Open | Vapor lost to environment | High | Reduction, aggressive heating |
| Covered | Most vapor returns; some escapes | Medium-low | Infusion |
| Reflux | Condensed vapor returns to source vessel | Low | Long hot reactions without concentration |
| Distillation | Condensed vapor moves to receiver | Low-medium | Solvent adjustment and volatile collection |

“Sealed pressure vessel” is deferred.

---

## 7. Solvent and liquid-phase contract

### 7.1 Fundamental components

#### Water

- belongs to the polar phase;
- strongly favors salts, sugars, and many glycosides;
- enables water-dependent hydrolysis;
- is less volatile than ethanol;
- generally improves crystallization of compounds that are ethanol-insoluble only when temperature and total volume permit.

#### Ethanol

- belongs to the same polar phase as water;
- favors many alkaloids, resins, pigments, and volatile essences;
- acts as a co-solvent, allowing some nonpolar compounds to remain in the polar phase;
- evaporates more readily than water;
- may act as an antisolvent for water-loving salts.

#### Carrier oil

- forms a separate liquid phase;
- favors nonpolar compounds and slow-release derivatives;
- is effectively nonvolatile in ordinary brewing ranges;
- requires interfacial contact for reactions with polar-phase compounds;
- can create emulsions when mixed with the polar phase.

### 7.2 Commercial solvent products

Player-facing products are recipes of components:

```yaml
weak_grain_spirit:
  water_fraction: 0.60
  ethanol_fraction: 0.40

strong_grain_spirit:
  water_fraction: 0.20
  ethanol_fraction: 0.80
```

The engine immediately resolves these into component volumes.

### 7.3 Miscibility invariant

Water and ethanol never form separable layers in the baseline system.

A separatory funnel may separate:

- polar phase from oil phase;
- settled solids from neither liquid phase only through prior filtration or decanting.

A funnel may **not** split water from ethanol. Distillation is the relevant operation.

### 7.4 Effective polar solvent character

The polar phase has continuously varying composition:

```text
water_fraction  = water_ml  / (water_ml + ethanol_ml)
ethanol_fraction = ethanol_ml / (water_ml + ethanol_ml)
```

Compound affinity for the polar phase is calculated from separate water and ethanol affinities. Authoring values are relative coefficients, not literal solubilities.

A recommended first approximation is logarithmic blending so a small amount of a highly favorable co-solvent matters without dominating linearly:

```text
ln(polar_affinity) =
    water_fraction  × ln(max(water_affinity, ε))
  + ethanol_fraction × ln(max(ethanol_affinity, ε))
```

The implementation may use a simpler interpolation during early tuning, but it must be centralized and generic.

---

## 8. Extraction from ingredients

An ingredient is a delivery matrix for source compounds, not a recipe token.

### 8.1 Ingredient lot state

Each lot may specify:

- total mass or serving count;
- freshness and grade;
- preparation state;
- moisture;
- matrix type;
- compound reservoirs;
- contamination or seasonal variation;
- surface-area multiplier;
- optional compartments released by different processing.

### 8.2 Extraction rate

Extraction from a matrix into a liquid phase is affected by:

- remaining amount in the matrix;
- compound affinity for the contacting phase;
- phase volume;
- particle size and surface area;
- temperature response;
- mixing/contact;
- matrix resistance;
- time.

A generic form is:

```text
rate = base_extraction_rate
     × remaining_fraction
     × solvent_affinity
     × surface_area_factor
     × temperature_factor
     × contact_factor
```

### 8.3 Preparation

Preparation changes physical access:

| Preparation | Extraction | Oxidation exposure | Filtration burden |
|---|---:|---:|---:|
| Whole | Slow | Low | Low |
| Chopped | Moderate | Moderate | Moderate |
| Crushed | Fast | High | High |
| Powdered | Very fast | Very high | Very high |

No preparation directly changes a compound into another compound unless a reaction record says pressure, air, or released enzymes cause it.

---

## 9. Temperature and heat transfer

### 9.1 Actual temperature

The player controls apparatus, not the number inside the liquid. Actual vessel temperature changes over time according to:

- heat input;
- cooling input;
- environmental exchange;
- liquid and solid thermal load;
- evaporative cooling.

The interface may offer a target temperature for convenience, but the engine must keep actual and target temperature distinct.

### 9.2 Generic temperature response

Reactions, extraction, degradation, solubility, and evaporation may each use their own temperature response.

The standard reaction response is a smooth curve with:

- minimum meaningful temperature;
- optimum temperature;
- maximum productive temperature;
- optional high-temperature breakdown region.

There should be no universal rule that hotter is always faster and better.

### 9.3 Evaporative cooling

As volatile solvent leaves, the temperature rise is damped. The first engine does not require a full energy equation, but high evaporation must make a boiling mixture approach a plateau rather than climbing through its solvent range unchanged.

---

## 10. Evaporation, reflux, and distillation

### 10.1 Continuous evaporation

Evaporation occurs continuously rather than at a binary boiling threshold.

For each volatile component:

```text
evaporation_rate =
    volatility
  × liquid_fraction
  × temperature_factor
  × surface_area_factor
  × agitation_factor
  × apparatus_escape_factor
```

Ethanol should generally leave faster than water. Carrier oil should be negligible under normal conditions.

### 10.2 Open heating

In an open vessel, vapor enters an environmental-loss record.

Consequences:

- total volume falls;
- concentrations rise;
- ethanol fraction usually falls first;
- nonvolatile compounds become concentrated;
- volatile compounds may be lost;
- solvent composition may cross reaction or crystallization thresholds.

### 10.3 Covered heating

A cover returns most condensed solvent to the same vessel but is imperfect.

### 10.4 Reflux

A reflux condenser returns captured vapor to the source vessel.

Reflux must:

- preserve most solvent volume;
- preserve solvent ratio much better than open heating;
- permit prolonged high-temperature reactions;
- still allow small efficiency-dependent losses;
- not collect a product fraction.

### 10.5 Distillation

Distillation transfers condensed vapor to a connected receiver vessel.

Vapor composition is enriched according to relative volatility:

```text
vapor_share_i ∝ liquid_share_i × effective_volatility_i
```

The normalized vapor shares determine what enters the receiver after condenser efficiency and losses.

The system must allow:

- multiple receivers/fractions;
- volatile compounds traveling with solvent;
- nonvolatile compounds remaining in the pot;
- source-pot composition changing continuously;
- an optional ethanol-enrichment ceiling for ordinary apparatus;
- oil droplet carryover when boiling or mixing is excessive.

Distillation does not guarantee purity. It creates another mixture.

---

## 11. Phase partitioning

### 11.1 Equilibrium target

When polar and oil phases coexist, a dissolved compound has an equilibrium distribution determined by:

- water affinity;
- ethanol affinity;
- oil affinity;
- current solvent volumes;
- current polar composition;
- compound form;
- optional acidity modifier;
- optional complexation state.

The engine computes a target amount in each liquid phase, then moves toward it over time.

### 11.2 Transfer rate

Partitioning is not instantaneous.

```text
transfer_rate =
    distance_from_equilibrium
  × base_mass_transfer
  × contact_factor
```

Contact factor increases with:

- gentle or vigorous stirring;
- emulsion level;
- interface area;
- phase-transfer catalysts.

When still, transfer continues slowly at the resting interface.

### 11.3 Chemical form matters

Free alkaloid, salt, ester, and complex forms are represented as separate compound IDs when they behave differently.

For example:

```text
Dolorine       → oil-favoring
Dolorate salt  → polar-favoring
```

The baseline contract does not automatically derive protonation states from real pKa equations. Acid-base conversion is expressed through explicit reversible reactions. This keeps the system understandable and data-driven while preserving the purification gameplay.

---

## 12. Mixing, interfaces, and emulsions

### 12.1 Mixing intensity

Mixing is a continuous state from `0` to `1`.

It affects:

- extraction;
- heat uniformity;
- phase transfer;
- interface reactions;
- oxygen exposure in open vessels;
- emulsion generation;
- suspended-solid settling.

### 12.2 Cross-phase reactions

A reaction with `locus: interface` may consume reactants from different liquid phases only when both are present.

Its contact factor is low while settled, moderate under gentle stirring, and high under vigorous stirring or persistent emulsion.

No mixing means “slow,” not necessarily “impossible,” unless the reaction data declares a minimum contact threshold.

### 12.3 Emulsion generation

When oil and polar phases are mixed:

```text
emulsion_gain =
    mixing_intensity
  × phase_presence
  × emulsifier_factor
  × viscosity_factor
```

Ethanol and amphiphilic resins may increase or decrease persistence according to compound data.

### 12.4 Settling

When mixing stops, emulsion level decays. Settling rate depends on:

- temperature;
- viscosity;
- phase-volume ratio;
- emulsifier compounds;
- apparatus assistance.

### 12.5 Separatory funnel eligibility

A funnel operation requires:

- both polar and oil phases;
- no active mixing;
- temperature within apparatus safety range;
- emulsion below a configured threshold, or acceptance of severe carryover.

### 12.6 Funnel result

The player chooses a layer cut. The operation transfers one liquid phase to another vessel, with cross-contamination based on:

- emulsion level;
- interface clarity;
- cut precision;
- operator/apparatus quality;
- phase volumes.

No matter is deleted. Carryover is explicitly transferred.

---

## 13. Acidity contract

The simulation uses an `acidity_index` from 0 to 14 as a readable fictional condition axis.

- lower values are more acidic;
- higher values are more basic;
- 7 is neutral-ish.

### 13.1 What acidity affects

A reaction may use acidity as:

- a minimum, maximum, or optimum condition;
- a catalyst or inhibitor multiplier;
- a solubility modifier;
- a partition modifier;
- a crystallization modifier.

### 13.2 What acidity does not do automatically in v0.1

The engine does not automatically protonate every alkaloid or calculate real buffer chemistry.

Acids and bases contribute to an aggregate acidity state using configurable strength and buffering values. Chemically important form changes remain explicit reactions such as:

```text
Somnine + Emberic Acid ⇌ Somnate
```

This is a deliberate abstraction boundary. A generalized acid-base speciation system may be added only if explicit salt reactions become too repetitive or inconsistent.

---

## 14. Reaction contract

### 14.1 Reactions are independent data records

Every reaction declares:

- stable ID and name;
- reaction kind;
- maturity status;
- reactants and stoichiometric coefficients;
- products and coefficients;
- reaction locus;
- environmental conditions;
- kinetics;
- catalysts and inhibitors;
- reverse behavior if reversible;
- player-observable signs;
- progression metadata.

### 14.2 Reaction loci

| Locus | Meaning |
|---|---|
| `polar` | All reactants must be available in the polar phase |
| `oil` | All reactants must be available in the oil phase |
| `interface` | Reactants may come from opposite liquid phases; contact matters |
| `solid_liquid` | At least one reactant is a solid in contact with a liquid |
| `vapor` | Reaction occurs during vapor transport or condensation |
| `any_liquid` | Each reactant must share a liquid phase, whichever one it is |

### 14.3 Generic rate model

The first engine may use a game-oriented rate law:

```text
desired_extent =
    base_rate
  × temperature_factor
  × condition_factors
  × catalyst_factor
  × inhibitor_factor
  × contact_factor
  × concentration_term
  × dt
```

The concentration term may be first-order or a configurable product of reactant concentrations. It need not be physically exact, but it must be consistent.

### 14.4 Catalysts

A catalyst:

- modifies reaction rate;
- is not consumed unless the record explicitly says otherwise;
- must be physically available at the reaction locus;
- may degrade through separate reactions;
- may be filtered or crystallized out before a later step.

### 14.5 Inhibitors

An inhibitor reduces rate or blocks a reaction above a configured concentration. It is represented separately from catalysts so the codex can expose both relationships.

### 14.6 Reversible reactions

A reversible reaction declares a reverse rate and reverse conditions. The engine calculates forward and reverse desired extents from the same state snapshot.

### 14.7 Decomposition

Thermal, oxidative, photochemical, and storage degradation are ordinary reactions. They must not be special-case timers hidden in compound code.

---

## 15. Simultaneous reaction resolution

File order must never decide which reaction gets shared reactants first.

Each fixed step follows this contract:

1. Take an immutable snapshot of all accessible compound amounts and conditions.
2. Calculate the desired forward and reverse extent of every eligible reaction.
3. Calculate total demand for every reactant in every required location.
4. If demand exceeds availability, scale competing reaction extents proportionally or by an explicitly declared priority mechanism.
5. Apply all consumption and production together.
6. Clamp numerical noise below tolerance.
7. Emit reaction events based on actual, not desired, extent.

### 15.1 Default competition policy

The default is proportional scaling. Reactions may not claim hidden priority based on definition order.

If a reaction genuinely dominates because it is faster, that dominance belongs in its rate data.

### 15.2 Numerical invariant

No location may become negative. If floating-point error produces an amount below the configured epsilon, it becomes zero and is included in the numerical audit.

---

## 16. Solubility and crystallization

### 16.1 Solubility capacity

A crystallizable compound declares how much can remain dissolved in a specific phase under current conditions.

For the polar phase:

```text
capacity =
    phase_volume
  × temperature_solubility(T)
  × ethanol_fraction_modifier
  × acidity_modifier
  × optional_co_solute_modifier
```

The first implementation requires temperature and ethanol-fraction modifiers. Other modifiers are optional hooks.

### 16.2 Saturation ratio

```text
saturation_ratio = dissolved_amount / max(capacity, ε)
```

- `< 1.0`: undersaturated; crystals may redissolve.
- `≈ 1.0`: saturated.
- `> 1.0`: supersaturated; crystallization is possible.

### 16.3 Metastable region

Supersaturation does not guarantee immediate visible crystals.

Each compound declares:

- seeded nucleation threshold;
- spontaneous nucleation threshold;
- induction behavior;
- nucleation rate;
- growth rate;
- redissolution rate.

### 16.4 Seeding

Adding a seed crystal or retaining existing crystal nuclei lowers the nucleation threshold. Seeding changes when crystallization begins, not the final equilibrium capacity.

### 16.5 Crystal compartments

The baseline tracks:

- dissolved amount;
- suspended microcrystal amount;
- settled crystal amount.

Cooling-rate effects on exact crystal size and purity are deferred, but schemas preserve optional fields.

### 16.6 Growth and settling

Once nuclei exist:

- excess dissolved material moves into microcrystals;
- microcrystals grow and settle over time;
- stirring keeps more crystals suspended;
- slow settling produces clearer layers;
- filtration efficiency depends on the suspended crystal size class and filter grade.

### 16.7 Redissolution

When conditions become undersaturated, crystals redissolve toward capacity. Heat, water addition, or solvent-ratio change can therefore reverse crystallization.

### 16.8 Crystallization versus precipitation

Crystallization is handled by the physical-state engine.

Reactive precipitation is handled by reactions that produce a low-solubility product.

This distinction is mandatory in data and UI.

---

## 17. Filtration, decanting, sampling, and transfer

### 17.1 Filtration

Filtration transfers eligible solids into a filter-cake inventory.

A filter declares capture efficiency by solid class:

- ingredient debris;
- resin particles;
- microcrystals;
- large crystals;
- precipitates;
- tar.

Dissolved compounds are not removed unless the filter has a declared adsorption behavior.

### 17.2 Decanting

Decanting transfers a chosen amount of liquid while leaving a configurable fraction of settled solids behind. It may also disturb some solids.

### 17.3 Sampling

Sampling creates a child vessel or sample record by transferring a real portion of every phase and suspended material according to sampling method. It does not clone matter.

A debug-only “non-destructive snapshot” may exist but must be clearly distinct from an in-world sample.

### 17.4 General transfer

All transfers specify:

- source vessel;
- destination vessel;
- amount or fraction;
- included phases;
- carryover rules;
- loss/spill amount if any.

---

## 18. Derived effects

Effects are derived from the final compound amounts, location, concentration, and intended administration route.

### 18.1 Chemistry versus pharmacology

Two compounds may chemically coexist but biologically oppose one another.

For example, Somnine and Vigilene do not need to react chemically for sedation and stimulation to counteract in the final effect profile.

### 18.2 Baseline effect calculation

A first approximation:

```text
effect_load =
    bioavailable_amount
  × compound_effect_potency
  × route_modifier
  × release_modifier
  / administered_volume
```

The effect system may then apply:

- saturation curves;
- antagonism;
- synergy;
- toxicity thresholds;
- duration and onset modifiers.

### 18.3 Solid actives

Crystals and oil-bound derivatives may contribute delayed or route-specific effects rather than immediate dissolved potency. The chemistry state must preserve enough information for the later pharmacology layer to distinguish them.

---

## 19. Visual-state contract

Visuals are diagnostic clues, not authoritative labels.

### 19.1 Per-phase color

The polar and oil phases calculate color independently from compounds dissolved in that phase.

A concentration-sensitive, Beer-Lambert-inspired approximation is recommended:

1. Convert each authored display color and color strength into an absorption contribution.
2. Sum contributions by concentration and optical path factor.
3. Convert resulting transmission back to display RGB.

A simpler weighted color model is allowed during prototyping, but it must remain concentration-dependent and phase-specific.

### 19.2 Solids

Suspended solids contribute:

- turbidity;
- opacity;
- sparkle or particulate appearance;
- color.

Settled solids appear in a separate sediment/crystal layer.

### 19.3 Emulsion

Emulsion blends the apparent colors of oil and polar phases and increases turbidity. As it settles, distinct phase colors reappear.

### 19.4 Silent changes

A compound may have near-zero color strength. Important degradation may therefore occur with little visible change.

The system must support:

- obvious transformations;
- subtle transformations;
- transformations visible only through instruments, later reactions, or customer results.

### 19.5 Observation events

Player-facing observation text is triggered by state thresholds with hysteresis to avoid log spam.

Examples:

- a new violet hue becomes visible;
- the mixture clouds;
- crystals begin forming;
- two liquid layers become distinct;
- the upper layer loses color;
- no visible change despite a hidden reaction.

Debug mode may expose exact amounts and rates.

---

## 20. Canonical simulation-step order

The fixed-step engine executes in this order:

1. **Apply control state**  
   Heater, cooler, mixing, apparatus mode, transfers queued at this timestamp.

2. **Update temperature**  
   Include environmental exchange and evaporative cooling.

3. **Evaporate or transfer vapor**  
   Update source solvent composition and receiver contents.

4. **Update liquid phase volumes and composition**  
   Recalculate water fraction, ethanol fraction, and phase presence.

5. **Extract from ingredient matrices**  
   Move accessible source compounds into contacting phases.

6. **Repartition dissolved compounds**  
   Move toward polar/oil equilibrium based on current contact.

7. **Evaluate all reactions from one snapshot**  
   Calculate forward and reverse desired extents.

8. **Resolve reaction competition simultaneously**  
   Apply scaled consumption and production.

9. **Recalculate solubility capacities**  
   Use the post-reaction, post-evaporation state.

10. **Nucleate, grow, or redissolve crystals**

11. **Settle or resuspend solids**  
    Account for stirring and density-like behavior.

12. **Update emulsion state**

13. **Derive acidity, effects, color, opacity, layers, and observations**

14. **Audit invariants and emit events**

The precise order is part of the contract. Changing it requires a contract version bump and regression review because it can alter outcomes.

---

## 21. Process-command contract

The engine should accept timestamped commands rather than direct UI mutations.

Baseline commands:

```text
add_solvent_product
add_solvent_component
add_ingredient_lot
add_compound_debug
set_heat_input
set_target_temperature
set_cooling_input
set_mixing_intensity
set_apparatus_mode
connect_receiver
switch_receiver
add_seed_crystal
wait
filter
settle
transfer_phase
use_separatory_funnel
sample
reset
```

Each command must validate apparatus, capacity, and state prerequisites. Invalid commands return an explicit reason and do not partially mutate state.

---

## 22. Progression hooks preserved by the contract

The chemistry engine should support progression without embedding progression rules into reaction code.

### 22.1 Apparatus progression

Equipment changes available controls and precision:

- basic kettle: open heating, poor temperature control;
- covered infusion vessel: reduced vapor loss;
- precision burner: tighter temperature control;
- filtration set: selectable filter grades;
- separatory funnel: phase transfer;
- reflux condenser: long controlled heating;
- still: distillation and fraction collection;
- crystallization dish: controlled cooling and seeding;
- advanced analyzer: more exact observations.

### 22.2 Knowledge progression

The engine always knows exact state. Player visibility may progress through:

- unknown behavior;
- sensory observation;
- compound family guess;
- compound identification;
- qualitative property knowledge;
- quantitative characterization;
- mastered reaction and purification paths.

### 22.3 Ingredient progression

Ingredients become advanced through their composition and matrix behavior:

- useful compound plus co-extracted toxin;
- catalyst that crystallizes under the desired solvent ratio;
- active that migrates into the phase a novice discards;
- desired precursor sharing a degradation window with another active;
- volatile reagent lost by open heating;
- emulsifier that makes separation difficult;
- seasonal impurity that redirects a reaction;
- valuable alternate product obtainable through a different path.

No ingredient requires bespoke engine logic.

---

## 23. Required invariants

Every implementation must continuously enforce or audit these invariants:

1. **No negative inventory.**
2. **No silent matter deletion.**
3. **Water and ethanol share one polar phase.**
4. **Oil is separate unless no oil remains or an authored derivative changes chemical form.**
5. **A funnel never separates water from ethanol.**
6. **Distillation transfers matter to a receiver or loss record.**
7. **Filtration removes eligible solids, not arbitrary dissolved compounds.**
8. **Crystallization does not change compound identity.**
9. **Precipitation products are explicit compounds.**
10. **Reaction definition order does not change competition results.**
11. **Catalysts are not consumed unless declared.**
12. **Fast-forward does not change outcomes beyond configured numerical tolerance.**
13. **Visuals and effects are derived from state, never assigned by recipe name.**
14. **Every compound-specific transformation comes from data.**
15. **Every random outcome is seed-reproducible.**

---

## 24. Required regression experiments

The contract is not considered implemented until the following automated experiments pass.

### 24.1 Fixed-step consistency

The same procedure at 1× and 20× produces equivalent results within tolerance.

### 24.2 Reaction-order independence

Reordering reaction records does not change final amounts when all other data is identical.

### 24.3 Shared-reactant competition

Somnine, Vigilene, and Veiline compete for limited Emberic Acid according to rates rather than file order.

### 24.4 Open evaporation

Heating an open water/ethanol mixture reduces volume and enriches the remaining pot in water relative to ethanol.

### 24.5 Reflux conservation

The same hot hold under reflux preserves substantially more solvent and volatile compound than open heating.

### 24.6 Distillation enrichment

An early receiver fraction is richer in ethanol and a configured volatile essence than the source pot.

### 24.7 Funnel separation

A settled polar/oil mixture separates with low carryover. A heavily emulsified mixture produces high carryover or blocks clean separation.

### 24.8 Mixing-dependent interface reaction

Aetherveil formation is much faster with vigorous mixing than in settled layers, while the same total reactants are present.

### 24.9 Cooling crystallization

A hot concentrated Lunal Salt solution remains clear, then becomes supersaturated and crystallizes when cooled.

### 24.10 Antisolvent crystallization

Adding strong spirit to a water-rich Lunal Salt solution lowers capacity and induces crystallization without requiring lower temperature.

### 24.11 Seeded nucleation

A seeded supersaturated solution begins crystallizing earlier than an unseeded solution at the same conditions.

### 24.12 Redissolution

Adding water or reheating an undersaturated crystal slurry redissolves crystals toward equilibrium.

### 24.13 Crystals versus precipitate

Lunal Salt crystals retain the Lunal Salt ID and can redissolve. Mordate precipitate retains the Mordate ID and does not reverse without an explicit reaction.

### 24.14 Silent degradation

Somnine can materially convert to Somnalene without a large color change.

### 24.15 Filter selectivity

A coarse filter removes ingredient debris and large crystals while allowing dissolved compounds and configured microcrystals to pass.

### 24.16 Inventory audit

Every experiment reports input, active-vessel inventory, receiver inventory, filter cake, samples, and environmental loss. The totals reconcile within tolerance.

---

## 25. Deferred systems and extension rules

The following are explicitly deferred but should remain possible:

- true pressure and sealed apparatus;
- generalized acid-base speciation;
- gas-phase reactions;
- fermentation and biological cultures;
- light-driven reactions;
- apparatus contamination and cleaning;
- crystal purity, trapped mother liquor, and polymorphs;
- exact viscosity and density simulation;
- continuous-flow apparatus;
- magical fields as a fourth environmental axis.

A deferred system may be added only when:

1. an existing design goal cannot be achieved cleanly through current mechanics;
2. it produces a new player decision rather than another number to monitor;
3. it can be expressed generically and data-driven;
4. it receives regression experiments and generated Codex views;
5. the contract version is updated.

---

## 26. Contract versioning

The compiled chemistry bundle includes:

```yaml
contract_version: 0.1.0
chemistry_data_version: 0.1.0
schema_version: 0.1.0
```

### Patch change

- wording clarification;
- bug fix that does not intentionally alter outcomes;
- additional validation.

### Minor change

- new optional data field;
- new apparatus or reaction capability;
- additive behavior that may alter new content but preserves old semantics.

### Major change

- changed phase model;
- changed simulation-step order;
- changed reaction competition policy;
- changed unit meaning;
- outcome-breaking reinterpretation of existing data.

Saved experiments and formulas record all three versions.

---

## 27. Definition of “contract complete”

Version 0.1 is ready to drive the Codex when:

- the terminology and invariants are accepted;
- the starter schemas can represent the dream/sleep vertical slice;
- the required regression experiments have unambiguous expected behavior;
- no compound-specific rule is required in engine code;
- water, ethanol, and oil behavior is settled conceptually;
- crystallization, precipitation, filtration, funnel separation, reflux, and distillation have distinct semantics;
- the Codex plan can author content without reopening fundamental engine questions.

At that point, numeric tuning remains flexible, but the world’s physical grammar is stable enough to populate.
