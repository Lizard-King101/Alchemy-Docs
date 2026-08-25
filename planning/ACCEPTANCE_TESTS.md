# Acceptance Test Catalog

This catalog defines behavioral fixtures for V2.1a and future parity testing.

## Test conventions

- Every test uses explicit seeds and timestamps.
- Amount comparisons use documented numeric tolerance.
- Hidden state is inspected in automated tests even when Player Mode conceals it.
- Observable-event assertions remain separate from chemical-state assertions.
- No test depends on file ordering.

## Existing V2 regression group

All current engine tests remain required:

- complete Codex topology loads;
- gentle activation preserves Somnine;
- overheating creates Somnalene and Umbrol;
- Argent Resin catalyzes Oneirite;
- shared Emberic Acid divides across reactions;
- Aetherveil requires interface contact;
- emulsion settles;
- funnel enriches oil product;
- Dreamglass crystallizes and filters;
- Lunal Salt responds to antisolvent;
- Aetherol distills;
- Somnate liberates with Calx;
- open and reflux differ;
- matter audit reconciles;
- reaction order does not alter outcome.

## Ingredient schema tests

### I-SCHEMA-001: valid Moonflower definition

Expected:

- schema passes;
- all compound references resolve;
- matrix and form IDs resolve;
- runtime bundle contains normalized ingredient.

### I-SCHEMA-002: unknown compound reference

Expected:

- build fails with ingredient ID and unknown compound ID.

### I-SCHEMA-003: invalid negative range

Expected:

- build fails before runtime compilation.

### I-SCHEMA-004: missing design notes

Depending on policy:

- warning for missing intended route, trap, clue, or alternate product;
- not necessarily a structural failure during early authoring.

## Lot-generation tests

### I-LOT-001: deterministic seed

Given identical ingredient, modifiers, and seed:

- exact compounds match;
- moisture matches;
- visible traits match;
- price inputs match.

### I-LOT-002: different seed within bounds

- output differs in at least one bounded field;
- every value remains inside legal ranges.

### I-LOT-003: save and load does not reroll

- stored actual composition remains exact;
- generator is not called during ordinary load.

### I-LOT-004: modifier order is canonical

- region, season, supplier, grade, and lot variation apply in one documented order;
- changing YAML file order does not change result.

## Lot-division tests

### I-DIV-001: equal split

- mass halves within tolerance;
- every compound halves;
- total across portions equals original;
- source lot reference preserved.

### I-DIV-002: unequal split

- split by requested mass fraction;
- no negative remainder;
- unique portion IDs.

### I-DIV-003: repeated division

- conservation holds across a chain of divisions.

## Extraction tests

### I-EXT-001: crushed extracts faster than whole

Same Moonflower lot, water, temperature, mixing, and time:

- crushed portion releases more target compounds;
- total extracted plus reservoir remains conserved.

### I-EXT-002: solvent choice matters

Same portion and conditions:

- water-rich phase favors water-accessible compounds;
- strong spirit favors spirit-accessible compounds;
- oil favors nonpolar compounds.

### I-EXT-003: drying changes extraction

- dried and fresh portions differ according to authored matrix data;
- drying losses are explicit.

### I-EXT-004: extraction and reaction overlap

- Veiloside can extract and begin conversion during the same simulation;
- source reservoir and products reconcile.

### I-EXT-005: filter spent matrix

- source matrix transfers to filter cake or spent-material ledger;
- dissolved compounds remain;
- no silent deletion.

## Starter ingredient behavior

### I-MOON-001: gentle fresh Moonflower

- Veiline forms;
- most Somnine survives;
- visual violet observation occurs;
- outcome differs from pure-compound protocol only through matrix timing and lot composition.

### I-MOON-002: open overheat

- Somnalene rises;
- visible veil breakdown may occur;
- spirit volume falls;
- return remains explainable.

### I-EMBER-001: open heat loses volatile

- Pyrrhol or designated volatile leaves source vessel;
- source acidity concentration increases as solvent falls.

### I-SILVER-001: filtering before reaction removes catalyst benefit

- early-filtered trial produces less Oneirite than retained-catalyst trial.

### I-BLOOD-001: co-extraction

- useful precursor and Mordrine both enter brew under a broad extraction;
- no arbitrary safety filter.

### I-BLOOD-002: Verdant purification

- Mordate forms;
- filtration lowers accessible Mordrine;
- restorative chemistry remains meaningfully present.

## Container lifecycle tests

### C-001: create clean container

- state is `clean`;
- no mixture-state field exists.

### C-002: fill container

- capacity is respected;
- state becomes `filled`;
- exact transferred matter appears in destination.

### C-003: partial transfer

- source remains filled;
- destination becomes filled;
- total matter reconciles.

### C-004: full transfer

- source becomes clean;
- source has no residual mixture state;
- destination contains all transferred matter.

### C-005: explicit discard

- container becomes clean;
- discarded solvents and compounds enter explicit loss ledger;
- confirmation behavior tested at UI level.

### C-006: overflow prevention

- transfer exceeding capacity is rejected or clamped through an explicit user choice;
- no matter is lost.

### C-007: settled-solid sampling

- clear liquid sample leaves settled crystals behind;
- mixed sample transfers proportional suspended solids after agitation.

## Storage tests

### S-001: slot enforcement

- vial cannot occupy bottle-only slot;
- capacity cannot be exceeded;
- moving frees prior slot atomically.

### S-002: open shelf versus cold box

Same filled state and elapsed time:

- cold-box reaction and evaporation rates differ predictably;
- outcomes remain deterministic.

### S-003: dark cabinet

- light-sensitive pathway slows compared with open shelf once light chemistry exists;
- ordinary non-light behavior remains comparable.

### S-004: no auto-deletion

- expired or degraded preparation remains in its container.

## Save tests

### SAVE-001: round trip

- serialized and restored state matches within tolerance;
- labels, notes, slots, lot IDs, and timestamps match exactly.

### SAVE-002: unknown ID

- load fails safely or migrates through a documented alias;
- no matter is silently dropped.

### SAVE-003: invalid amount

- negative, NaN, or infinite amount is rejected.

### SAVE-004: clean invariant

- a clean container carrying mixture state is rejected or normalized through an explicit migration.

### SAVE-005: Codex metadata

- save records Codex version and hash.

## Offline simulation tests

### OFF-001: foreground parity

Advance one container in foreground for a fixed duration and another through offline stepping.

Expected:

- solvents, compounds, solids, and observations match within tolerance.

### OFF-002: idempotent reload

Load at timestamp T, save `last_simulated_at = T`, then reload again at T.

Expected:

- no second advancement.

### OFF-003: safe passive state

- burners and stirring do not continue while closed;
- storage environment still applies.

### OFF-004: elapsed cap

- durations beyond configured cap apply only the allowed amount;
- summary reports the applied duration clearly if needed.

### OFF-005: large-duration performance

- representative shelf of filled containers advances within acceptable local runtime;
- no numeric instability or negative state.

## Return-summary tests

### SUM-001: crystal formation

- before state has no visible crystals;
- after state has crystals above observation threshold;
- summary reports formation without exact compound name unless known.

### SUM-002: volume loss

- only report when relative or absolute change exceeds readability threshold.

### SUM-003: unchanged container

- does not appear in primary summary.

### SUM-004: hidden reaction

- exact hidden reaction may occur;
- summary reports only observable consequence.

### SUM-005: knowledge-aware text

- same state may produce broader or more specific wording depending on knowledge stage.

## Provenance tests

### P-001: transfer lineage

- destination references source container and transfer event.

### P-002: lot lineage

- formula run traces final preparation back to ingredient lot portions.

### P-003: offline event

- elapsed-time advancement records one summarized provenance event without fabricating manual steps.

## End-to-end acceptance test

### E2E-V2.1A-001: Two Moonflower paths

1. Load known fixture save.
2. Acquire wet-season Moonflower lot with fixed seed.
3. Divide equally.
4. Dry and crush portion A.
5. Leave portion B fresh and whole.
6. Extract A in strong spirit under covered warmth.
7. Extract B in water-rich solvent under gentle heat.
8. Bottle both.
9. Label both.
10. Store A on open shelf and B in cold box.
11. Save at timestamp T0.
12. Reload at T1 after a fixed elapsed duration.
13. Confirm exactly one offline advance.
14. Confirm distinct physical and chemical outcomes.
15. Confirm return-summary wording.
16. Transfer crystals or selected phase into a clean vial.
17. Discard one remaining preparation.
18. Confirm reclaimed clean bottle.
19. Confirm conservation and explicit losses.
20. Confirm event histories and lot lineage.
