# 0007 Living things: one agent system for people, vehicles and animals, driven by timetables

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A3, A11 (crowd counts), A12.
Amended 2026-12-09 (architect) after the user's map v9 and travel/time/water decisions; decisions unchanged unless marked.

**In plain words:** every person in Flauma has a timetable (home, work, market, home) and walks the streets, dikes and quays to follow it. Because the timetable alone says where someone is at any hour, people far away need no computing at all; only those near you actually walk around each other and step aside. Carts, barges, sheep flocks and birds use the same machinery with their own habits.

## Context
- R-15: hundreds of people with daily routines (fields and quays at dawn, market at midday, home at dusk), carts and barges, credible from about 20 m, no face close-ups. R-21/R-22: sheep everywhere, water birds, farm and draft animals, some marsh life.
- A city of 30,000 has perhaps 2,000–4,000 people outdoors at midday, most hidden by buildings. "Hundreds in view" is the target, not 30,000.
- Simulating every inhabitant of seven cities every frame is impossible on an M1, and streaming a simulated state in and out would make people pop or teleport.

## Options
- (a) **Full simulation** of all agents (too costly; state must be saved when streamed out).
- (b) **Decorative crowds** placed randomly near the player (cheap, but no routines; people appear from nowhere and AC "walk to the fields at dawn" fails).
- (c) **Timetable agents** (recommended): each agent's position is a pure function of (agent seed, time of day, navigation graph). Far agents are evaluated only when drawn; near agents (within ~150 m) add local steering, avoidance, idling, turning to look at the player.

## Decision
- **One engine agent system** with behaviour types: *walker* (people), *vehicle* (carts on roads, barges on canals, ships at quays), *herd* (sheep, cows; flock motion around a shepherd or a field), *flock* (geese, gulls in the air: GPU boids), *idler* (herons, storks, dogs, pigs, frogs, otters, deer with small local routines). Agents are records in GPU buffers, updated in a compute pass; no per-frame JS allocation.
- **Timetables** come from region content (`regions/flauma/routines.js`): roles (weaver, smith, dock worker, shepherd, merchant, Goblin merchant-prince with guard, Key Holder's soldiers …) with day plans per season and weather (fewer people out in rain, skaters on frozen canals is a content option). Routes run on the navigation graphs from the city and polder generators (ADR 0003, 0005).
- **Counts per city** (M1 High): about 3,000 agents per city in the timetable pool, up to 2,000 drawn individually, beyond ~1.5 km the city reads as busy through motion at the impostor level. Polder countryside: shepherds and flocks per polder unit, carts on dike roads, barges on canals.
- **Figures and animals** are built procedurally from the kit at load: Human, Goblin and Dwarf body plans with variation (height, build, clothing layers, hoods, hats, aprons, carried sacks, baskets, tools, cloth bolts), period colours from the Codex palette; animals as real anatomy at real scale. Animation is computed in the vertex shader from a small procedural skeleton (walk, carry, stand, work, push cart, herd). Three distance tiers: full figure (≤ 40 m), simplified figure (≤ 300 m), moving points with silhouette shading (≤ 1.5 km).
- **Rideable horses and boardable barges** (user, 2026-12-09): a horse is a *herd/idler* agent that the player can take over: `E` at a saddled horse (stables, inns, farms: content) mounts it, `E` again dismounts; the player controller switches to horse movement (walk, trot, gallop; terrain slope and water limits), camera at rider eye height with the horse's neck and head in view, horse animation from the same procedural skeleton. A barge is a *vehicle* agent on the canal graph: `E` at a quay boards it, the barge follows its timetable route (stops at quays, waits at locks), the player can look around and step off at any stop. Neither needs new rendering, only a player mode and a small amount of state.
- **No faces close up**: the camera keeps its normal distance; faces are modelled as simple shaded forms, read at ~20 m.

## Consequences
- The credibility of walking procedural people at 20 m is the **largest visual risk of the epic**. A crowd prototype (one street, 200 walkers, midday and dusk) is judged by the user and `visual-critic` before WORLD-20 is built.
- Walk-up NPCs (ADR 0009) are ordinary agents with a dialogue id; they leave their timetable while the player talks.
- Budget: agents 0.9 ms on M1 High (ADR 0004), including compute update and drawing.
- Riding and barges need a home story: they fit WORLD-21 (horses) and WORLD-20 (barges), or a small new story the master may add.
- WORLD-20 and WORLD-21 share this system; building WORLD-20 first makes WORLD-21 mostly content.
