# Decision Log

This file records approved decisions and distinguishes them from recommendations or proposals. New implementation should follow confirmed decisions unless the log is intentionally updated.

## Status key

- **Confirmed:** approved direction.
- **Recommended:** current preferred direction, still adjustable.
- **Proposed:** documented option, not approved.
- **Deferred:** intentionally postponed.
- **Rejected:** intentionally excluded.

## Product and scope decisions

| ID | Status | Decision | Rationale |
|---|---|---|---|
| D-001 | Confirmed | Build and validate the systemic core on the web before moving into Godot. | Faster tuning, direct inspection, simple testing, and lower presentation cost while rules remain fluid. |
| D-002 | Confirmed | The potion system itself is the core game, not a secondary crafting menu. | The project’s strongest engagement comes from experimentation and process. |
| D-003 | Confirmed | Favor low-art, reusable systems over a content-heavy design. | Supports solo or small-team feasibility and replayability. |
| D-004 | Recommended | Use compact 2D scenes and an illustrated town map rather than a large walkable overworld for the initial game. | Preserves place and character while controlling art and technical scope. |
| D-005 | Deferred | Final commercial title, exact art direction, and final story premise. | Mechanics and player loop should be proven first. |
| D-006 | Rejected | Reduce brewing to selecting fixed recipes or combining effect-stat ingredients. | Removes experimentation, process history, and player ownership. |

## Chemistry decisions

| ID | Status | Decision | Rationale |
|---|---|---|---|
| D-010 | Confirmed | Model ingredients through pseudo-chemical compounds rather than exposed flat attributes. | Creates hidden potential, reactions, breakdowns, and internally consistent discovery. |
| D-011 | Confirmed | Build the chemical and reaction tree before fabricating the ingredient roster. | Ingredients should package existing chemistry rather than invent bespoke rules. |
| D-012 | Confirmed | A potion is the current physical and chemical state of matter in its vessels. | Establishes a continuous systemic foundation. |
| D-013 | Confirmed | Water and ethanol form one polar phase. Carrier oil forms a separate phase. | Provides intuitive extraction and separation behavior. |
| D-014 | Confirmed | A separatory funnel divides polar and oil phases. Distillation changes water and ethanol composition and captures volatiles. | Distinguishes two meaningful purification systems. |
| D-015 | Confirmed | Oil and polar cross-phase reactions depend on contact. Stirring increases contact but can create emulsions. | Gives mixing a tradeoff rather than making it a universal speed button. |
| D-016 | Confirmed | Heating can evaporate solvent and change solvent ratios. | Temperature should alter the environment, not only reaction rate. |
| D-017 | Confirmed | Crystallization depends on dynamic solubility and supersaturation, not one fixed concentration threshold. | Supports cooling, evaporation, antisolvent, seeding, and redissolution. |
| D-018 | Confirmed | Crystallization preserves chemical identity. Reactive precipitation creates a different compound. | Keeps physical and chemical transformations distinct. |
| D-019 | Confirmed | Competing reactions evaluate from one frozen snapshot and resolve simultaneously. | Prevents file order from determining chemistry. |
| D-020 | Confirmed | Matter transfers must be explicit and auditable. | Prevents silent deletion and supports debugging, storage, filtration, and distillation. |
| D-021 | Confirmed | Visual changes provide evidence but do not reveal every important transformation. | Preserves testing and reasoning. |
| D-022 | Confirmed | Some meaningful failures should remain visually subtle. | Supports hidden traps such as Somnine denaturation without arbitrary surprise. |
| D-023 | Confirmed | Chemistry is fictional and game-shaped, not a real chemistry simulator. | Enables readable consistency without unsafe or excessive realism. |
| D-024 | Confirmed | Godot may mirror the frozen gravity-transfer command through shared fixtures while the browser remains the chemistry authority; reactions stay browser-only. | Enables an auditable receiving-pour slice without creating a competing chemistry engine. |

## Codex and data decisions

| ID | Status | Decision | Rationale |
|---|---|---|---|
| D-030 | Confirmed | YAML is the human-authored chemistry source of truth. | Readable, diffable, portable, and independent from runtime language. |
| D-031 | Confirmed | JSON is generated for runtime consumption. | Efficient for web and future engine import. |
| D-032 | Confirmed | Documents and visualizations are generated outputs of authoritative data when possible. | Prevents divergence between prose, code, and runtime. |
| D-033 | Confirmed | Compounds describe identity. Reactions describe transformations. | Avoids duplication and ambiguous ownership. |
| D-034 | Confirmed | The generic engine must not contain named compound-specific branches. | Preserves extensibility and data-driven behavior. |
| D-035 | Confirmed | Every chemistry record has a maturity state such as concept, connected, simulated, tuned, or validated. | Separates topology completeness from balance confidence. |
| D-036 | Confirmed | Preserve historical prototypes and releases as immutable references. | Prevents consolidation from erasing proven milestones. |

## Ingredient decisions

| ID | Status | Decision | Rationale |
|---|---|---|---|
| D-040 | Confirmed | Ingredient difficulty must emerge from compound composition, matrix, and process interaction. | Avoids arbitrary advanced-item flags. |
| D-041 | Confirmed | Ingredient lots vary through structured region, season, supplier, grade, and bounded lot modifiers. | Creates living economics while preserving learned intuition. |
| D-042 | Confirmed | Lot composition resolves once and is saved. | Reloading must not reroll reality. |
| D-043 | Confirmed | Initial processing should stay focused on drying, crushing, soaking or maceration, heating, and filtering or pressing. | Tests the core without creating a kitchen-action catalog. |
| D-044 | Confirmed | The first real ingredient set is Moonflower, Emberroot, Silver Moss, and Bloodroot. | Covers activation, degradation, acids, catalysis, toxin removal, filtration, and crystallization. |
| D-045 | Confirmed | Important ingredients should have an obvious use, an advanced use, a fair trap, an alternate useful result, and more than one trap solution. | Keeps progression deep and failure productive. |

## Persistence and storage decisions

| ID | Status | Decision | Rationale |
|---|---|---|---|
| D-050 | Confirmed | Containers have only two states: clean or filled. | Storage decisions are valuable; cross-contamination chores are not. |
| D-051 | Rejected | Container residue, rinse quality, and cross-contamination simulation. | Adds administrative friction without supporting the desired fantasy. |
| D-052 | Confirmed | Filled containers preserve exact chemical state. | Mixtures and byproducts remain real matter. |
| D-053 | Confirmed | Storage is limited by physical vial, bottle, and flask slots. | Creates backlog pressure and a physical laboratory identity. |
| D-054 | Confirmed | Initial storage environments include workbench, open shelf, dark cabinet, and cold box. | Creates distinct time and stability decisions. |
| D-055 | Confirmed | Stored mixtures continue to change deterministically. | Enables settling, crystallization, aging, degradation, and return curiosity. |
| D-056 | Confirmed | Closing and reopening advances chemistry from elapsed time. | Makes the laboratory feel alive between sessions. |
| D-057 | Confirmed | Return summaries report observable changes rather than hidden exact truth. | Supports player discovery while avoiding manual shelf inspection. |
| D-058 | Confirmed | Players can label concoctions, fractions, byproducts, and failed experiments for later use. | Supports ownership, memory, and salvage. |
| D-059 | Confirmed | The game never stores an abstract `failed_potion` state. | A failure remains a chemical preparation with possible value. |

## Knowledge and testing decisions

| ID | Status | Decision | Rationale |
|---|---|---|---|
| D-060 | Confirmed | Early testing requires player-made reagents rather than free perfect analyzers. | Connects knowledge, ingredients, economy, storage, and procedure. |
| D-061 | Confirmed | Reagent formulas may come from purchased books or instructions of varying quality. | Knowledge acquisition becomes an economic and narrative system. |
| D-062 | Confirmed | Books contribute sourced claims, not automatic truth unlocks. | Preserves evidence and disagreement. |
| D-063 | Confirmed | Poor sources are incomplete, imprecise, or context-limited rather than randomly deceptive. | Keeps the system fair and deterministic. |
| D-064 | Confirmed | Assays use real aliquots and ordinary chemistry-engine reactions. | Prevents disconnected identification minigames. |
| D-065 | Confirmed | Inconclusive tests have deterministic physical or chemical causes. | Mystery comes from hidden information, not hidden dice. |
| D-066 | Confirmed | The next implementation order is ingredients and processing, then persistence and storage, then books, reagents, and assays. | Testing systems need real materials and storage to matter. |

## Narrative decisions

| ID | Status | Decision | Rationale |
|---|---|---|---|
| D-070 | Confirmed | Story problems should resolve through laboratory, economic, and knowledge systems whenever possible. | Keeps narrative aligned with the core game. |
| D-071 | Recommended | Frame the game around reopening or inheriting an old shop with incomplete notes and uncertain stored materials. | Naturally supports labels, books, persistence, relationships, and mystery. |
| D-072 | Proposed | Add a light licensing or guild-evaluation layer to the inherited-shop premise. | Provides structure without requiring a grand plot. |
| D-073 | Deferred | Exact identity and fate of the prior proprietor. | Needs narrative exploration and tone approval. |
