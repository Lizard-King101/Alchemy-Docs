# Game Overview

## Working title

**Alchemy Shop**

The title is a repository label, not a final commercial name.

## Elevator pitch

Run a small alchemy shop where potions are not fixed recipes. Natural ingredients contain hidden pseudo-chemical compounds. The player chooses solvents, processing methods, temperatures, timing, catalysts, separation techniques, and storage conditions to create preparations that satisfy customer needs.

Every flask is a real simulated mixture. A weak result may become valuable after aging. A vivid potion may hide silent thermal damage. An unexpected crystal may be a purified active rather than a failure. The player gradually turns uncertain observations into reliable procedures, a personal formula book, and a thriving specialist shop.

## Genre

- Systems-driven crafting and shop management
- Experimental puzzle sandbox
- Knowledge-progression game
- Light economic simulation
- Cozy or lightly mysterious fantasy, depending on final narrative tone

## Target experience

The ideal player feeling is:

> “I understand why that happened, and I have three ideas for what to try next.”

The game should create curiosity, ownership, and competence rather than ask the player to memorize an external recipe list.

A satisfying session may involve:

- inspecting yesterday’s bottles for changes;
- deciding which old experiments deserve limited shelf space;
- purchasing a suspicious but affordable ingredient lot;
- testing a hypothesis with a small aliquot;
- preparing a commission through a procedure the player developed;
- salvaging a byproduct that becomes useful later;
- updating a label or formula with a new observation;
- ending the day with several unfinished chemical questions still whispering from the shelf.

## Core fantasy

The player is not a button-clicking crafter. They are a practical alchemist who:

- reasons from incomplete evidence;
- manages a physical laboratory;
- invents and revises procedures;
- learns what materials contain and how they behave;
- balances potency, safety, cost, time, stability, and customer needs;
- develops a reputation through reliable results;
- builds a personal body of knowledge.

## Product pillars at a glance

1. **Alchemy is the game, not a crafting submenu.**
2. **Knowledge is progression.**
3. **Failure should produce information or reusable matter.**
4. **The laboratory remembers.**
5. **The economy changes the best solution.**
6. **A small amount of data should generate a large solution space.**
7. **Mystery comes from hidden information, never arbitrary hidden rules.**

See [Design Pillars](02_DESIGN_PILLARS.md) for the full version.

## Recommended presentation scope

The current recommendation is a compact, scene-based 2D game in Godot after the web systems are proven.

Likely primary scenes:

- shop counter;
- laboratory bench;
- storage shelves and cabinets;
- notebook or study;
- garden or greenhouse;
- illustrated town map;
- supplier and institution screens;
- end-of-day or overnight summary.

A fully walkable town is not required for the core experience. Small illustrated scenes can create a strong sense of place while keeping art and technical scope controlled.

## Platform and engine direction

- **Current implementation:** dependency-light web prototypes for rapid simulation work.
- **Intended game engine:** Godot.
- **Likely initial platform:** desktop PC.
- **Input:** mouse-first interface, keyboard shortcuts, controller support evaluated later.
- **Save model:** local persistent saves with deterministic elapsed-time simulation.

## Scope target

The project should behave like a compact systems game that can grow through data and interactions rather than a content furnace.

A viable first commercial or public demo does not require:

- a large world;
- combat;
- hundreds of ingredients;
- voice acting;
- elaborate character animation;
- fully simulated real chemistry;
- a long linear campaign.

It does require:

- a robust ingredient and chemistry loop;
- fair observation and discovery;
- meaningful commissions;
- persistent storage and time;
- a living material economy;
- a satisfying notebook or formula history;
- a clear progression arc;
- enough narrative framing to make the shop feel inhabited.

## What makes it distinctive

Many potion games ultimately reduce brewing to ingredient matching. This design instead treats the final preparation as the result of a process history.

Two players can use the same ingredient lot and obtain different useful products because they:

- dried it differently;
- crushed it or left it whole;
- chose different solvent ratios;
- used open heat or reflux;
- changed addition order;
- preserved or removed a catalyst;
- separated the oil phase;
- distilled different fractions;
- cooled at different times;
- stored the result under different conditions.

The player’s formula is therefore a procedure, not an ingredient list.

## Intended tone

The laboratory should feel thoughtful, tactile, and occasionally strange. The game can be cozy without being frictionless. Good alchemy should produce quiet tension:

- Is the purple bloom the desired active or a breakdown product?
- Is the oil layer waste or where the medicine migrated?
- Is the crystal sediment damage or purification?
- Is the cheap lot merely weak, or does it contain a useful impurity?

Humor can emerge through labels, customer needs, questionable books, and the player’s own experiments rather than constant scripted jokes.

## Audience

Likely audiences include players who enjoy:

- potion and witch-shop fantasies;
- systemic crafting;
- Zachtronics-adjacent reasoning without hard programming;
- management games with small spaces and deep decisions;
- notebook discovery;
- cozy games with mechanical teeth;
- experimentation and optimization;
- games where mistakes remain interesting.

## The game is not

- A realistic chemistry simulator
- A recipe-memorization game
- A farming game with alchemy attached
- A full open-world RPG
- A twitch combat game
- A cleaning or cross-contamination simulator
- A hidden dice-roll identification game
- A shop idle game where brewing happens automatically
- A linear puzzle game with one sacred solution per request

## High-level release shape

A strong vertical slice could include:

- one shop and laboratory;
- four to eight natural ingredients;
- a focused set of compound branches;
- several processing and separation methods;
- limited persistent storage;
- books and player-made assay reagents;
- a notebook and formula history;
- a small living market;
- repeatable generated commissions plus authored story requests;
- one or two weeks of in-game progression;
- a soft narrative mystery or shop-rebuilding arc.
