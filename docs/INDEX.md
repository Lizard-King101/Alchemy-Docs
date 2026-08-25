# Documentation Index

This directory is the curated source of truth for the game design around the working title **Alchemy Shop**. The chemistry implementation itself remains authoritative in `packages/alchemy-codex/` and `apps/alchemy-lab/`.

## Product and experience

1. [Game Overview](01_GAME_OVERVIEW.md)  
   Pitch, target experience, scope, audience, and what the game is not.

2. [Design Pillars](02_DESIGN_PILLARS.md)  
   The principles that should survive every feature and implementation decision.

3. [Gameplay Loops](03_GAMEPLAY_LOOPS.md)  
   Laboratory, commission, daily, weekly, discovery, and long-term loops.

4. [World and Story](04_WORLD_AND_STORY.md)  
   Confirmed narrative requirements, a recommended working premise, setting roles, and alternate story frames.

5. [Storyboard and Scene Flow](05_STORYBOARD_AND_SCENE_FLOW.md)  
   Opening experience, first-week beats, recurring scene grammar, and event templates.

## Core systems

6. [Alchemy System Overview](06_ALCHEMY_SYSTEM_OVERVIEW.md)  
   Player-facing explanation of compounds, solvents, phases, reactions, color, time, and apparatus.

7. [Ingredients, Processing, and Discovery](07_INGREDIENTS_PROCESSING_AND_DISCOVERY.md)  
   Ingredient matrices, lots, starter materials, fair traps, alternate products, and the Ingredient Forge.

8. [Persistent Lab, Storage, and Time](08_PERSISTENT_LAB_STORAGE_AND_TIME.md)  
   Clean or filled containers, slot-limited storage, labels, byproducts, offline simulation, and return summaries.

9. [Knowledge, Books, Reagents, and Assays](09_KNOWLEDGE_BOOKS_REAGENTS_AND_ASSAYS.md)  
   Sourced claims, manufactured test reagents, aliquots, evidence, confidence, and notebook progression.

10. [Economy, Customers, and Progression](10_ECONOMY_CUSTOMERS_AND_PROGRESSION.md)  
    Material acquisition, living prices, commission constraints, progression tracks, and replayability.

11. [UI, UX, and Presentation](11_UI_UX_AND_PRESENTATION.md)  
    Recommended scene structure, laboratory information hierarchy, Player Mode, Developer Mode, and low-art presentation.

## Engineering and planning

12. [Technical Architecture](12_TECHNICAL_ARCHITECTURE.md)  
    Repository structure, Codex pipeline, engine boundaries, save flow, web-first plan, and future Godot integration.

13. [Proposed Data Models](13_DATA_MODELS.md)  
    Draft schemas for ingredients, lots, containers, saves, storage, knowledge, books, assays, formulas, and commissions.

14. [Milestones and Roadmap](14_MILESTONES_AND_ROADMAP.md)  
    Completed prototypes and the path through V2.1, commissions, shop economy, Godot, and demo.

15. [Decision Log](15_DECISION_LOG.md)  
    Approved product and technical decisions with rationale.

16. [Open Questions](16_OPEN_QUESTIONS.md)  
    Topics that remain unresolved and should not be treated as canon.

17. [Brainstorming Archive](17_BRAINSTORMING_ARCHIVE.md)  
    Chronological evolution of the idea, useful alternatives, and concepts intentionally deferred.

18. [Glossary](18_GLOSSARY.md)  
    Shared terminology for chemistry, gameplay, data, and narrative discussion.

## Active work

- [Current Milestone: V2.1a](../planning/CURRENT_MILESTONE_V2_1A.md)
- [Prioritized Backlog](../planning/BACKLOG.md)
- [Acceptance Test Catalog](../planning/ACCEPTANCE_TESTS.md)
- [Coding Agent Guide](../AGENTS.md)
- [Codex First Task](../planning/CODEX_FIRST_TASK.md)
- [Project Status](../PROJECT_STATUS.md)

## Chemistry references

- [Physical Chemistry Contract](../packages/alchemy-codex/docs/CHEMISTRY_CONTRACT.md)
- [Codex Build Plan](../packages/alchemy-codex/docs/CODEX_BUILD_PLAN.md)
- [Codex Stage 1 and 2 Report](../packages/alchemy-codex/docs/STAGE_1_2_REPORT.md)
- [Generated Topology Summary](../packages/alchemy-codex/generated/topology-summary.md)
- [Generated Chemistry Audit](../packages/alchemy-codex/generated/chemistry-audit.md)
- [Interactive Reaction Map](../packages/alchemy-codex/generated/reaction-map-standalone.html)

## Documentation status language

- **Confirmed:** explicitly approved and safe to implement.
- **Recommended:** the current preferred direction, but still adjustable.
- **Proposed:** useful design work that has not been approved as canon.
- **Deferred:** intentionally postponed to protect scope.
- **Rejected:** discussed and intentionally excluded.
