# Alchemy Codex v0.2.0

Stages **1 and 2** of the Alchemy Codex are implemented here.

## What is complete

- YAML is the human-authored source of truth.
- JSON Schema and semantic validation cover compounds, reactions, solvents, apparatus, processes, effects, and families.
- Ingredient schema and semantic validation cover four starter ingredients, matrices, forms, modifiers, visible traits, and Codex compound references.
- Cross-reference checks reject missing compounds, families, effects, branches, apparatus, and solvent components.
- Compilation is deterministic and emits separate runtime and debug bundles.
- Versioned ingredient-lot generation is deterministic and independent of YAML record order.
- Save-schema and offline-step-policy versions are compiled into runtime compatibility metadata.
- The topology contains **40 compounds** and **36 reactions** across five branches.
- The network audit detects orphans, unreachable compounds, dead ends, cycles, solvent-affinity concerns, and shared-reactant competition points.
- A locally openable interactive reaction graph visualizes compounds, reactions, catalysts, branches, and progression tiers.
- Unit tests cover counts, validation, reachability, deterministic compilation, broken references, Emberic Acid competition, ingredient validation, and lot generation.

All chemistry records are `maturity: connected`. Rates, thresholds, affinities, and effect strengths are deliberately provisional until Stage 4 simulation.

## Build

```bash
python -m pip install -r requirements.txt
python tools/build_codex.py
```

Or:

```bash
npm run build
```

## Test

```bash
python -m unittest discover -s tests -v
```

## Main outputs

- `generated/chemistry.runtime.json`: lean engine-facing bundle
- `generated/chemistry.debug.json`: complete data plus topology indexes
- `generated/chemistry-audit.md`: Stage 2 exit-gate report
- `generated/ingredient-summary.md`: readable starter-ingredient and design-intent coverage
- `generated/fixtures/moonflower_wet_common_seed_482913.json`: fixed lot fixture for the extraction workstream
- `generated/topology-summary.md`: generated readable topology
- `generated/reaction-map.html`: interactive local graph with editable split assets
- `generated/reaction-map-standalone.html`: the same graph bundled into one directly shareable file
- `generated/reaction-map.mmd`: Mermaid source
- `generated/build-manifest.json`: hashes of every source file

Open `generated/reaction-map-standalone.html` directly in a browser for the simplest one-file view. Neither graph build fetches network resources.

## Source layout

- `contract/`: frozen physical grammar and taxonomy
- `data/compounds/`: compound identity and physical behavior
- `data/reactions/`: transformations, conditions, catalysts, and progression
- `data/ingredients/`: starter ingredient definitions and lot variation profiles
- `data/`: effects, families, processes, apparatus, and solvents
- `schemas/`: structural contracts
- `tools/`: loader, validator, compiler, audit, and graph generator
- `tests/`: validation and determinism checks
- `viewer/`: ungenerated graph UI source
- `generated/`: build products; do not edit manually

## Next stage

Ingredient processing, exact and partial container transfers, typed storage environments, canonical save/load, and idempotent offline simulation now consume these definitions in Alchemy Lab. The persistent-laboratory UI exposes lot generation, preparation, bottling, storage, sampling, local persistence, and return summaries. Remaining V2.1a Codex work is four additional fixed lot fixtures plus focused Emberroot and Bloodroot path coverage; migrations, large-inventory stepping, and richer developer inspection remain application-level closeout work. Pressing remains an optional processing refinement.
