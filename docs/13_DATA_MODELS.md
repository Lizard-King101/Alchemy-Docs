# Proposed Data Models

## Status

These are design-ready draft shapes for V2.1a and later milestones. They are not yet implemented schemas. Field names may change during implementation, but the separation of responsibilities should remain.

## Design conventions

- IDs use lowercase snake case.
- Definitions are authored data.
- Runtime instances have unique instance IDs.
- Hidden actual state and player-visible knowledge are separate.
- Random variation resolves once and is saved.
- Units remain explicit.
- Generated runtime data should be normalized and validation-friendly.

## Ingredient definition

```yaml
id: moonflower
name: Moonflower
maturity: concept
progression_tier: 0

lore:
  short: A pale marsh flower associated with sleep and vivid dreams.
  source_regions:
    - northern_marsh

matrix:
  id: delicate_petal
  base_mass_g: 10
  water_accessibility: 0.78
  ethanol_accessibility: 0.91
  oil_accessibility: 0.16
  heat_softening_c: 44
  heat_rupture_c: 72
  debris_profile: fine

baseline_compounds:
  - compound_id: somnine
    amount_range: [4.5, 6.0]
  - compound_id: veiloside
    amount_range: [3.0, 4.5]
  - compound_id: lunal_salt
    amount_range: [0.8, 1.4]

baseline_moisture_fraction: [0.55, 0.70]

forms:
  fresh:
    extraction_rate_multiplier: 1.0
    storage_rate_multiplier: 1.0
  dried:
    extraction_rate_multiplier: 1.15
    volatile_retention_multiplier: 0.92
    storage_rate_multiplier: 0.45
  crushed:
    extraction_rate_multiplier: 1.7
    oxidation_rate_multiplier: 1.2
    debris_multiplier: 1.4

variation_profiles:
  regions:
    northern_marsh:
      veiloside_multiplier: [1.05, 1.20]
  seasons:
    wet:
      moisture_add: [0.08, 0.15]
      veiloside_multiplier: [1.05, 1.15]
    dry:
      somnine_multiplier: [1.05, 1.12]
      thermal_fragility_multiplier: [1.05, 1.15]

observations:
  - condition: wet_season_high_moisture
    text: The petals are unusually dark and cool to the touch.
```

## Ingredient lot

```yaml
instance_id: lot_moonflower_000042
ingredient_id: moonflower
seed: 482913
created_at: 2026-08-24T18:00:00Z

source:
  region_id: northern_marsh
  season_id: wet
  supplier_id: old_marta
  grade_id: common

form:
  preparation: fresh
  crushed: false
  mass_g: 18.4
  moisture_fraction: 0.66

actual_compounds:
  somnine: 9.72
  veiloside: 8.11
  lunal_salt: 1.88

player_visible:
  display_name: Wet-season Moonflower
  known_source: true
  known_grade: true
  observations:
    - Dark petals
    - High moisture

commercial:
  purchase_price: 14
  acquired_at_day: 2
```

The `actual_compounds` field is hidden in Player Mode but required for deterministic simulation.

## Ingredient portion and processing loss

```yaml
portion_id: portion_lot_42_a
lot_id: lot_moonflower_000042
ingredient_id: moonflower
mass_g: 4.0
moisture_fraction: 0.66
preparation_form: whole
compounds:
  somnine: 1.54
  veiloside: 1.12
  lunal_salt: 0.26
preparation_history:
  - type: created_from_lot
    lot_id: lot_moonflower_000042
```

Drying returns a transformed portion and a separate loss record. Keeping the accounting record outside the portion prevents it from being duplicated when the dried portion is divided later.

```yaml
id: loss_drying_lot_42_a
type: drying_loss
process: drying
source_portion_id: portion_lot_42_a
moisture_mass_lost_g: 2.1
compounds:
  somnine: 0.03
  veiloside: 0.02
  lunal_salt: 0.004
from_moisture_fraction: 0.66
to_moisture_fraction: 0.12
```

## Ingredient source in a vessel

```yaml
source_id: portion_lot_42_a
lot_id: lot_moonflower_000042
ingredient_id: moonflower
matrix_id: delicate_petal
matrix_type: fibrous_petal
original_mass_g: 4.0
remaining_mass_g: 4.0
moisture_fraction: 0.66
preparation_form: crushed
particle_state: fine
reservoir_compounds:
  somnine: 1.54
  veiloside: 1.12
  lunal_salt: 0.26
retained_solvents_ml:
  water: 0.8
  ethanol: 0.2
  carrier_oil: 0.0
```

Active sources live in `ingredient_sources`. Filtration moves the complete source record to `ingredient_filter_cake`, adds a filter-cake ID, simulation timestamp, and `filter_cake` disposition, and leaves dissolved compound phases unchanged. Both collections participate in the matter audit.

## Container definition

```yaml
id: bottle_50ml
name: Storage Bottle
capacity_ml: 50
slot_class: bottle
closure_retention: 0.92
light_protection: 0.10
supports_active_heating: false
supports_solids: true
```

## Container instance

Clean:

```yaml
instance_id: container_bottle_003
container_type_id: bottle_50ml
state: clean
location_id: open_shelf
slot_index: 2
```

Filled:

```yaml
instance_id: container_bottle_003
container_type_id: bottle_50ml
state: filled
location_id: open_shelf
slot_index: 2

label:
  name: Purple Extract #4
  tags:
    - moonflower
    - suspected_veil
  warning: do_not_boil
  notes: Strong color after 64 C hold. Try cooling.

mixture_state:
  vessel_state_version: 1
  temperature_c: 21
  solvents:
    water_ml: 22.4
    ethanol_ml: 11.7
    carrier_oil_ml: 0
  compounds_by_phase: {}
  ingredient_sources: []
  solids: {}
  emulsion: 0
  environment: passive

provenance_id: provenance_00091
formula_version_id: formula_purple_extract_v4
last_simulated_at: 2026-08-24T22:30:00Z
```

A clean container must not have `mixture_state`.

Partial transfer records include source and destination container IDs, requested liquid volume, liquid fraction, sampling mode, timestamp, and whether settled solids moved. A `clear` sample transfers proportional solvent and dissolved polar/oil compounds while leaving all solids and source matrices behind. A `mixed` sample requires explicit agitation, resuspends settled material, and transfers a proportional share as suspended solid. Filter cake and ingredient matrices do not move through ordinary liquid sampling.

## Storage location

```yaml
id: cold_box_small
name: Small Cold Box
environment:
  target_temperature_c: 7
  light_exposure: 0.05
  evaporation_multiplier: 0.35
  oxidation_multiplier: 0.35
  reaction_rate_multiplier: 0.25
slots:
  vial: 4
  bottle: 2
  flask: 0
```

The environment multipliers are implementation tuning. Temperature should still flow through the chemistry engine.

The current storage model provides distinct deterministic environment records for the workbench, open shelf, dark cabinet, and cold box. Filled containers retain the location ID, while offline stepping combines location modifiers with the container closure and writes the applied environment into the rehydrated vessel state.

## Save root

```yaml
save_version: 0.1.0
offline_step_policy_version: 0.1.0
game_version: 0.1.0
codex_version: 0.2.0
codex_hash: sha256:...
save_id: save_primary
created_at: 2026-08-24T18:00:00Z
saved_at: 2026-08-24T22:30:00Z
last_simulated_at: 2026-08-24T22:30:00Z

clock:
  game_day: 3
  game_time_minutes: 1110
  offline_time_cap_seconds: 172800

containers: []
ingredient_lots: []
loose_inventory: []
storage_locations: []
knowledge: []
books: []
formulas: []
formula_runs: []
commissions: []
economy_state: {}
progression: {}
settings: {}
migration_history: []
```

The current web save model canonicalizes object keys before serialization, validates storage and physical amounts, and restores independent deep-cloned state. Deserialization is observational: loading the same bytes repeatedly preserves `last_simulated_at` and does not advance chemistry.

## Offline simulation record

```yaml
from_timestamp: 2026-08-24T22:30:00Z
to_timestamp: 2026-08-25T12:12:00Z
elapsed_seconds: 49320
applied_seconds: 49320
step_policy: adaptive_v1
container_results:
  - container_instance_id: container_bottle_003
    observable_events:
      - event_id: crystal_formation
        significance: major
        text: Violet crystals formed.
      - event_id: color_lightened
        significance: medium
        text: The liquid became noticeably paler.
    hidden_audit:
      conservation_error: 0.0000003
```

## Knowledge subject

Subjects may represent:

- compound;
- reaction;
- ingredient;
- process;
- apparatus;
- assay;
- supplier pattern;
- seasonal pattern.

```yaml
subject_id: knowledge_compound_veiline
subject_type: compound
target_id: veiline
stage: suspected
confidence: 0.61
player_name: Unknown Violet Compound A

claims:
  - claim_id: claim_0044
    source_id: book_marsh_herbs_2e
    text: Warm water releases the flower's dream-bearing principle.
    precision: broad

observations:
  - observation_id: obs_0102
    source_run_id: run_moonflower_008
    text: Violet color appeared after holding at 64 C.

hypotheses:
  - hypothesis_id: hyp_0018
    text: The violet compound is Veiline.
    confidence: 0.61

known_properties:
  temperature_window:
    approximate: [55, 70]
  reacts_with:
    - emberic_acid

player_notes: Compare with strong-spirit extraction.
```

## Book definition and instance

```yaml
id: herbs_northern_marsh_second_edition
name: Herbs of the Northern Marsh, Second Edition
author: Ilyra Fen
quality:
  precision: 0.65
  completeness: 0.72
  context_age: modern
claims:
  - claim_template_id: moonflower_gentle_water
procedures:
  - procedure_id: crude_veil_screen
commercial:
  base_price: 45
  rarity: uncommon
```

A book instance may track edition condition, annotations, and acquisition source, but its claims are deterministic.

## Reagent definition

A reagent may simply be a formula tagged for testing use. A dedicated definition can add protocol metadata.

```yaml
id: argent_veil_reagent
name: Argent Veil Reagent
formula_id: formula_argent_veil_reagent
recommended_storage: dark_cabinet
known_stability_seconds: 172800
assay_ids:
  - veil_family_screen
```

The actual bottle remains an ordinary filled container.

## Assay protocol

```yaml
id: veil_family_screen
name: Veil Family Screen
knowledge_requirement:
  procedure_claim_id: procedure_crude_veil_screen
sample:
  recommended_volume_ml: 1.0
  accepted_phases:
    - polar
reagent_additions:
  - reagent_definition_id: argent_veil_reagent
    amount_ml: 0.15
procedure:
  mixing: gentle
  target_temperature_c: 38
  duration_seconds: 20
interpretation:
  positive_reaction_ids:
    - veiline_assay_complex
  detection_threshold: 0.04
  possible_interferences:
    - condition_id: heavy_pigment
      consequence: color_obscured
    - condition_id: high_oil_fraction
      consequence: poor_contact
```

## Formula definition

```yaml
formula_id: formula_pale_moon_restorative
name: Pale Moon Restorative
current_version_id: formula_pale_moon_restorative_v4
tags:
  - sleep
  - moonflower
versions:
  - version_id: formula_pale_moon_restorative_v4
    parent_version_id: formula_pale_moon_restorative_v3
    authored_at: 2026-08-24T20:15:00Z
    intended_constraints:
      sedation_min: 0.6
      confusion_max: 0.1
    procedure_steps: []
    player_notes: Add Emberroot after violet activation.
    critical_steps:
      - Hold below 68 C.
```

## Formula run

A run records what actually occurred, including deviations.

```yaml
run_id: run_pale_moon_0017
formula_version_id: formula_pale_moon_restorative_v4
started_at: 2026-08-24T20:20:00Z
completed_at: 2026-08-24T20:31:00Z
ingredient_lot_ids:
  - lot_moonflower_000042
events: []
final_container_ids:
  - container_bottle_003
observations: []
assay_result_ids: []
customer_outcome_id: null
```

## Commission definition

```yaml
commission_id: commission_night_watch_004
customer_id: guard_mira
created_at_day: 4
due_at_day: 5
status: accepted

narrative:
  request_text: I need to stay alert through the storm watch without seeing things in the rain.

constraints:
  required:
    alertness:
      minimum: 0.55
    duration_hours:
      minimum: 6
    confusion:
      maximum: 0.08
    volume_ml:
      maximum: 20
  preferences:
    bitterness:
      maximum: 0.5

commercial:
  budget: 30
  base_payment: 24
  bonus_conditions: []

clarifications:
  available_questions:
    - tolerance_for_jitters
    - preferred_onset
```

## Economy state

```yaml
market_day: 4
active_events:
  - frost_northern_marsh
supplier_inventories:
  old_marta:
    lot_ids:
      - lot_moonflower_000051
    price_modifiers:
      moonflower: 1.8
commodity_indexes:
  water: 1.0
  ethanol: 1.2
  carrier_oil: 0.9
```

## Provenance graph

A separate append-only provenance log is recommended.

Event types:

- ingredient divided;
- ingredient dried with explicit loss;
- ingredient crushed;
- material added;
- solvent added;
- temperature changed;
- apparatus changed;
- mixing changed;
- filtered;
- separated;
- distilled;
- sampled;
- transferred;
- bottled;
- labeled;
- stored;
- simulated offline;
- delivered;
- discarded.

The provenance graph supports formula reconstruction without duplicating full state at every action.

## Migration rules

- Never silently drop unknown compound IDs.
- Preserve a backup before migration.
- Maintain ID alias maps for renamed records.
- Record migrations in the save.
- Validate all amounts as finite and nonnegative.
- Preserve actual material state even when player knowledge records change.
- Codex balancing changes may alter future rates, but should not rewrite historical provenance.
