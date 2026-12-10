# 0005 Settlements: one building kit, cities from recipes, four distance tiers

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A11, part of A1.
Amended 2026-12-10 (architect, user decision): the kit's machines are dwarven pump-houses and Goblin water-wheels (WORLD-14 build spec, items 34–37). Decision otherwise unchanged.

**In plain words:** houses are not modelled one by one. There is one "house machine" that can make any Flaumish building from a few numbers (width, floors, gable type, wood or brick, how worn), and a "town planner" that lays out each city from a short recipe. Up close you see every window and beam; from far away a city becomes a simpler shape and at the horizon a single silhouette, so seven cities of 30,000 people fit on an M1.

## Context
- Seven free cities of ~30,000 people each means about 5,000–6,000 buildings per city; with canal villages, farmsteads, pump-houses and water-wheels, roughly 50,000–60,000 buildings in Flauma.
- Each city must be recognisable (R-13) and Ruggia must feel the richest (WORLD-17). No belfries (R-11), so silhouettes rely on cloth halls, churches, the Key Holder's seat, harbour cranes and masts.
- Push-photoreal close up (DL1) is the main visual risk: walls within arm's reach must read as brick, plaster, timber, not noise.

## Options
- Buildings: (a) a unique generated mesh per building (memory explodes), (b) **parametric archetypes, instanced** (recommended: a few dozen archetype meshes built at load from the kit; per-instance numbers for size, gable, materials, colours, wear, sag), (c) boxes with painted facades (fails close-up realism).
- Layout: (a) hand-placed (impossible at this count), (b) **recipe-driven generator** (recommended), (c) pure noise placement (no street logic).

## Decision
- **Building kit (engine)**: archetypes for Flaumish wooden houses (plank and timber frame), brick step-gable and bell-gable houses, Goblin merchant-prince canal mansions (tall ornate fronts, gold and colour, warehouse floors with hoist beams), warehouses, smithies with forges and chimneys, farmsteads, barns, pump-houses and Goblin water-wheels (machines with a turning drive or wheel, set by a per-machine rate, not the wind), churches, bridges, sluices, quays, cranes. Geometry is generated at load for each detail level; per-instance parameters give variety. Windows carry a lit/unlit schedule (night windows, WORLD-16).
- **Landmarks (region content)**: each city's cloth hall and other unique buildings are built by small builder functions in `regions/flauma/` from the same kit parts, so they stay in style.
- **City generator (engine, runs in the worker)**: from a recipe (site, canal pattern, harbour side, core radius, wooden-quarter share, wealth, landmark list, character tags) it produces canals and quays, streets and squares, plots, buildings, market stalls, and the navigation graph for people and carts (ADR 0007). Each recipe is a few hundred bytes; the seven recipes live in `regions/flauma/cities.js`. Villages and farmsteads use the same generator with small recipes along canals and dikes.
- **Four distance tiers**: full kit meshes (to ~200 m on High) → simplified masses with roofs and window shading (to ~2 km) → merged block silhouettes per district (to ~20 km) → one impostor skyline per city beyond that. GPU culling against the view and a coarse occlusion buffer (dense streets hide most of the city).
- **No building interiors**; doors stay shut. Open market halls, the cloth hall's arcades and smithy fronts are seen into, not walked into.

## Consequences
- Close-up realism depends on the kit's materials; a close-up wall viewpoint belongs in every city build spec, and an early kit prototype is reviewed by `visual-critic` before WORLD-17.
- Only the city the player is in (and its neighbour villages) is at full detail; the others cost almost nothing.
- City *character* is a recipe and landmark job for `world-designer` (R-13); the engine does not need to change per city.
- Budget share: settlements 2.0 ms on M1 High (ADR 0004).
