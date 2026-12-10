# 0003 Terrain, water and ground cover: a heightfield clipmap with water levels, streamed on the GPU

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A7, part of A1, A9, A12.
Amended 2026-12-09 (architect) after the user's map v9 and travel/time/water decisions; decisions unchanged unless marked.

**In plain words:** the ground is a single stretchy sheet that is very fine at your feet and coarse at the horizon, and it follows you as you walk. Fields, ditches, dikes and canals are cut into it by rules (like a surveyor laying out polders), and every ditch knows its own water level, so water sits exactly where the land says.

## Context
- Abyssal Garden carves a 3D density grid and meshes it once (surface nets). That allows caves but costs memory per cubic metre and cannot cover 13,500 km².
- Flauma is almost all flat land with sharp man-made detail (ditches 1–3 m wide every few tens of metres, dike profiles, canals, roads) and one rugged range. Caves only exist as the tunnel, halls and Goblin tunnels (ADR 0008).
- Water is everywhere and at **different levels**: polder ditches below the dikes, canals and rivers above them, the sea and the inland sea. Flat canal water mirroring the houses is central to the Flemish look.

## Options
- Terrain: (a) voxel chunks everywhere (caves for free, very costly), (b) **heightfield clipmap** (recommended: about 10 nested rings of the same grid, each twice as coarse, rebuilt incrementally as the camera moves), (c) quadtree of terrain patches (similar cost, more seams and bookkeeping).
- Polder layout: (a) noise only (reads as random, not engineered), (b) **rule-based layout evaluated per point** (recommended): polder units bounded by dikes and canals from the control map, each split into long strip fields aligned to its drainage direction, ditches between strips, roads on dike tops.
- Water: (a) one global water plane (wrong for polders), (b) **a water-level channel next to the height** (recommended).

## Decision
- **Clipmap**: ~10 levels of a 256-vertex grid, 0.25 m spacing at the player to ~128 m at ~30 km; beyond that the whole-region backdrop map (ADR 0001). Levels update in place (toroidal), only the strip that scrolled in is regenerated. Each texel holds height, water surface level, material id (crop, pasture, reed, mud, road, cobble, dike grass, rock, snow-capable) and a parcel id for variation.
- **Generators** (engine, parametrised by region data): range (ridged erosion-like noise along the spine, scree and rock strata), basin slope toward the inland sea, polder layout, dikes, canals, meandering silting rivers, marsh and salt-marsh patches, city ground (streets, quays, plots stamped from the city plan, ADR 0005).
- **Shading**: procedural materials in the fragment shader as in Abyssal Garden (triplanar noise, strata, wear, wetness), with analytic anti-aliasing for thin straight features so ditches do not shimmer at distance; beyond ~2 km ditches and field edges are shading only, not geometry.
- **Water**: one water pass over tiles that contain water. Sea and inland sea: sum-of-waves surface with foam and shore break, calm or stormy from the weather. Canals, ditches, rivers: near-flat surfaces at their own level, ripples from wind and rain. Reflections: half-resolution screen-space reflections with a sky fallback. Frozen state per water body type (ditches and canals freeze, rivers partly, the seas not) drives an ice shader and makes ice walkable (ADR 0006 for the season clock).
- **Ground cover** (grass, grain, flax, reeds, sedges, pollard willows, alders, poplars, hedges): GPU scatter per tile from the material id, as in Abyssal Garden, in fixed pools with distance LOD (full plants → simplified cards → shading only). Seasonal state (growth, ripeness, bare branches, snow load) is a shader input, not a rebuild. *(Trees and shrubs: see [0010](0010-trees-and-forests-solid-crowns-edge-trees-and-a-canopy-shell.md), which replaces cards with low-poly meshes and adds a canopy shell for wood interiors; accepted by the user 2026-12-10.)*
- The **canal and river network is also the barge network**: the generator emits it as a navigation graph with quays and locks (ADR 0007).
- **Pump-houses and Goblin water-wheels, farmsteads, bridges, sluices** are placed by the same layout rules and drawn by the settlement kit (ADR 0005). *(Amended 2026-12-10, user decision.)*

## Consequences
- No overhangs or caves in the open terrain; the tunnel and halls are separate carved meshes joined to it (ADR 0008).
- Player height and water depth come from a small patch read back from the GPU around the player.
- **Water is not a wall** (user, 2026-12-09): ditches are waded, canals and rivers swum slowly, frozen water is walked on in winter; the open sea stops at the shore. Otherwise the player would be boxed into a single field by ditches.
- Budget share on M1 High: terrain 1.6 ms, ground cover 2.0 ms, water 1.0 ms (ADR 0004).
