# Codex Stages 1 and 2 Completion Report

**Version:** 0.2.0  
**Status:** Implemented and validated

## Stage 1: Repository and validation pipeline

Delivered:

- canonical repository layout;
- YAML loader;
- JSON Schema validation;
- semantic and cross-reference validation;
- deterministic runtime/debug compilation;
- source hashing and build manifest;
- topology audit;
- repeatable unit-test command;
- locally openable split graph build plus a self-contained single-file graph.

The compiler fails clearly for malformed records, missing references, duplicate IDs, invalid solubility curves, impossible temperature ordering, unknown apparatus, and invalid solvent mixtures.

## Stage 2: Taxonomy and topology

Delivered:

- 5 chemistry branches;
- 14 compound families;
- 16 effect axes;
- 14 processes;
- 10 apparatus records;
- 3 solvent components and 5 commercial solvent products;
- 40 connected compounds;
- 36 connected reactions;
- progression tiers and maturity tags;
- 12 proposed canonical experiments for later simulation;
- graph, reachability, competition, cycle, and orphan analysis.

## Network design highlights

- Emberic Acid competes among Oneirite, Somnate, Vigilate, and neutralization pathways.
- Calx reverses multiple acid salts and creates a shared Calxate waste stream.
- Argent Resin and Brume Resin provide distinct catalyst behavior, including catalyst exhaustion and emulsion traps.
- Dreamglass and Frostaline model valuable chemically formed crystals, while Lunal, Azure, Verdant, and Calxate also support physical crystallization through solubility data.
- Mordate provides reactive precipitation plus an acid-remobilization trap.
- Viteryl Ester creates a purposeful healing-to-oil migration route and alternate topical success.
- Somnalene and Nocylene provide visually quiet failures; Umbrol, Bitter Ash, Acrylene, and Resin Tar provide louder failures.
- Reversible product cycles are explicit reaction records rather than hidden engine exceptions.

## Deliberately deferred

- final rate constants;
- final equilibrium behavior;
- executable vessel simulation;
- final effect balance;
- ingredient records;
- economy values;
- player-facing knowledge unlocks;
- polished UI.

These are deferred so the topology can be inspected and altered cheaply before implementation pressure turns provisional numbers into accidental law.

## Verification snapshot

The packaged Stage 1–2 build was checked with:

- JSON Schema plus semantic validation: **0 errors, 0 warnings**;
- topology audit: **0 orphans, 0 unreachable compounds**;
- unit tests: **7 passing**;
- Python and JavaScript syntax checks: passing;
- standalone reaction-map browser smoke test: **40 compounds, 36 reactions, no console errors**;
- repeated compiler build: deterministic runtime/debug data.
