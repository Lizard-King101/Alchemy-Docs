# Alchemy Shop

**Working title. Consolidated design and prototype repository.**

Alchemy Shop is a systems-first potion-shop game built around fictional chemistry. Ingredients contain pseudo-chemical compounds rather than fixed effects. Solvents, temperature, time, mixing, phase separation, crystallization, distillation, catalysts, and breakdown products determine what a preparation becomes.

The player is not selecting a recipe from a menu. They are developing procedures, testing hypotheses, labeling uncertain preparations, preserving useful failures, and learning how a living material economy behaves.

> A potion is the current physical and chemical state of matter in its vessels, not the name of a recipe that was selected.

## Current state

The repository consolidates four completed foundations:

1. **Alchemy Lab V1:** the first continuous reaction sandbox.
2. **Physical Chemistry Contract v0.1:** the simulation rules and invariants.
3. **Alchemy Codex v0.2.0:** 40 compounds and 36 data-driven reactions.
4. **Alchemy Lab V2:** a Codex-driven engine with water, ethanol, oil, evaporation, distillation, phase separation, emulsions, crystals, filters, and deterministic matter accounting.

The next active milestone is **V2.1a: Ingredients, Processing, and Persistent Storage**.

Its playable foundation includes deterministic ingredient lots and processing, source-matrix extraction and filtration, clean/filled containers, typed storage environments, exact and partial transfers, versioned save serialization, and idempotent offline advancement. The lab now exposes the ingredient, container, local persistence, and return-summary loop. V2.1a is in closeout: formula/provenance history, richer metadata, remaining lot fixtures and ingredient-path coverage, migration fixtures, large-inventory handling, developer inspection/export, and the full two-path acceptance scenario remain.

## Start here

- [Documentation index](docs/INDEX.md)
- [Project status](PROJECT_STATUS.md)
- [Consolidation report](CONSOLIDATION_REPORT.md)
- [Game overview](docs/01_GAME_OVERVIEW.md)
- [Current milestone specification](planning/CURRENT_MILESTONE_V2_1A.md)
- [Coding-agent guide](AGENTS.md)
- [Authoritative chemistry contract](packages/alchemy-codex/docs/CHEMISTRY_CONTRACT.md)
- [Codex build plan](packages/alchemy-codex/docs/CODEX_BUILD_PLAN.md)

## Run the current laboratory

The easiest route is to open:

```text
apps/alchemy-lab/alchemy-lab-v2-standalone.html
```

A local server is also available:

```bash
python apps/alchemy-lab/serve.py
```

Then open `http://127.0.0.1:8000/`.

On Windows PowerShell:

```powershell
./scripts/run-lab.ps1
```

## Build and test

Install the small Python dependency set:

```bash
python -m pip install -r requirements.txt
```

Build the Codex, synchronize it into the laboratory, and regenerate static outputs:

```bash
python scripts/build_all.py
```

Run deterministic Codex and chemistry-engine tests:

```bash
python scripts/test_all.py
```

The optional browser smoke test requires Playwright and a compatible Chromium installation:

```bash
python scripts/test_all.py --ui
```

Equivalent npm commands are available through the root `package.json`:

```bash
npm run build
npm test
npm run serve
```

## Repository map

```text
apps/alchemy-lab/             Active Codex-driven web laboratory
packages/alchemy-codex/       Authoritative YAML chemistry data and compiler
archive/alchemy-lab-v1/       Preserved first web prototype
archive/chemistry-foundation-v0.1/
                              Original contract and schema scaffold

docs/                         Product, narrative, systems, and technical docs
planning/                     Current milestone, backlog, and acceptance tests
scripts/                      Root build, test, sync, and packaging tools
releases/                     Immutable downloadable milestone archives
assets/previews/              Current screenshots and visual references
```

## Source-of-truth rules

- Chemistry is authored in YAML under `packages/alchemy-codex/data/`.
- Compiled Codex JSON is generated, not hand-edited.
- `apps/alchemy-lab/codex-snapshot/` is a synchronized runtime snapshot.
- The generic engine must not contain compound-name-specific behavior.
- Game-design decisions belong in `docs/15_DECISION_LOG.md`.
- Proposed ideas must be marked as proposed until approved.
- Historical builds remain untouched under `archive/` and `releases/`.

## Product direction

The intended game is likely a compact, scene-based 2D experience in Godot, but the simulation and data model are being proven on the web first. The project deliberately avoids a large overworld, combat, and art-heavy content production until the core laboratory, discovery, economy, and commission loops are demonstrated.

## Safety and fiction

The chemistry is fictional, game-oriented, and not laboratory guidance. It borrows intuitive concepts from chemistry while using invented compounds, simplified kinetics, abstract units, and deliberately game-shaped behavior.
