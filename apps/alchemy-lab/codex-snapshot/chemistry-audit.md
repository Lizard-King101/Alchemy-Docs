# Alchemy Codex Topology Audit

**Codex version:** 0.2.0
**Maturity:** Stage 2 connected topology; numeric rates are provisional.

## Exit-gate summary

- Compounds: **40**
- Reactions: **36**
- Ingredients: **4**
- Orphan compounds: **0**
- Unreachable compounds: **0**
- Structural/semantic errors: **0**
- Design warnings: **0**

## Errors

None. The Codex compiles cleanly.

## Design warnings

None.

## Compound distribution by branch

- `analgesia_toxins`: 8
- `dream_sleep`: 15
- `healing_preservation`: 10
- `shared_reagents_wastes`: 13
- `stimulation_volatiles`: 11

## Reaction distribution by branch

- `analgesia_toxins`: 5
- `dream_sleep`: 11
- `healing_preservation`: 7
- `shared_reagents_wastes`: 5
- `stimulation_volatiles`: 8

## Reaction kinds

- `complexation`: 3
- `decomposition`: 15
- `esterification`: 1
- `hydrolysis`: 3
- `neutralization`: 5
- `oxidation`: 3
- `reactive_precipitation`: 1
- `salt_formation`: 3
- `synthesis`: 2

## Shared-reactant competition points

- `calx` is consumed by 5 reactions.
- `emberic_acid` is consumed by 4 reactions.
- `veiline` is consumed by 3 reactions.
- `vitaene` is consumed by 3 reactions.

## Temperature-optimum distribution

- 10-19 C: 2 reactions
- 100-109 C: 5 reactions
- 110-119 C: 1 reactions
- 120-129 C: 1 reactions
- 130-139 C: 3 reactions
- 20-29 C: 1 reactions
- 30-39 C: 5 reactions
- 40-49 C: 5 reactions
- 50-59 C: 4 reactions
- 60-69 C: 5 reactions
- 80-89 C: 2 reactions
- 90-99 C: 2 reactions

## Intentional cycles

- aetherol → aetherveil → aetherol
- azure_salt → frostaline → azure_salt
- frostaline → mentharin → frostaline
- azure_salt → vitacline → azure_salt
- vitacline → vitaene → vitacline
- viteryl_ester → oleic_resin → viteryl_ester
- vitaene → viteryl_ester → vitaene
- dolorine → dolorate → dolorine
- somnine → somnate → somnine
- vigilene → vigilate → vigilene
- dreamglass → lunal_salt → dreamglass
- dreamglass → oneirite → dreamglass
- mordate → mordrine → mordate
- mordate → verdant_salt → mordate

These cycles are expected for reversible form-swapping and complex release. They remain explicit rather than being hidden engine behavior.

## Orphans and reachability

- Orphans: none
- Unreachable from source/reagent/catalyst records: none

## Stage 2 interpretation

The graph is structurally connected and supports pathway competition, reversible form changes, catalysts, hidden degradation, oil-interface reactions, crystallization-capable products, precipitation, and terminal waste streams.

Passing this audit does **not** mean rates are balanced. Stage 4 will parameterize and simulate the dream/sleep/oil/crystal vertical slice before other branches are tuned.
