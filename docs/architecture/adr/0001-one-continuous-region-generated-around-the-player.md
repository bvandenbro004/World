# 0001 Flauma is one continuous world in one file, generated around the player

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A1, A14.

**In plain words:** the whole of Flauma is one world you can walk across without loading screens. Nothing is downloaded while you travel; the land is *built* by the graphics card a little at a time around you, and the far distance is always there in coarse form.

## Context
- The user wants Flauma as large as Flanders (~13,500 km², roughly 160 × 130 km including the seaward strip), one continuous region, "smooth, no waiting" on a 2020 MacBook M1 (R-26).
- The engine convention is "one self-contained HTML file per region, everything procedural". Abyssal Garden builds its whole ~300 m scene at load. That does not scale: Flauma is about 150,000 times larger in area.
- Procedural content costs **code**, not bytes per km²: seven cities share one city generator; a polder looks like the next polder. So file size is driven by the *kinds* of things, not by the area.

## Options
1. **Many files**: one HTML per area (Ruggia, the range, the polders …) with a loading transition between them. Simple per build, but breaks continuity, the long views (P1 Vastness: the range must be seen from the polders, cities from a pass) and "no waiting".
2. **Pre-baked data**: bake heightmaps and city layouts offline and ship them. Breaks "no external assets", and the file would grow to tens of MB.
3. **One file, deterministic generation around the player** (recommended): the file holds the engine, a small hand-traced *control map* of Flauma (coast, range spine, rivers, main canals, city sites; a few KB) and region recipes. Everything else is generated from seeds on demand, near the player first, in fixed-size pools.

## Decision
Option 3.
- **One HTML file**: `flauma.html`, built from `source/` (engine modules + `regions/flauma/`). Bundle budget in ADR 0004.
- **Always-present backdrop**: at load the GPU builds a coarse whole-region height and land-use map (about 2048² texels, ~80 m each). The horizon, the range, the inland sea shore and every city's silhouette exist from the first frame.
- **Detail streams in rings**: terrain detail, ground cover, buildings, people and animals are generated per tile around the camera, nearest and "in the direction of travel" first, under a fixed per-frame time budget, into preallocated pools (no per-frame allocation, no growth). CPU-heavy layout work (city plans, road and canal graphs, navigation graphs) runs in a Web Worker created from inline code.
- **Determinism**: every tile is a pure function of (region seed, tile coordinates, season). Leaving and returning rebuilds exactly the same place; nothing about the land needs saving.
- **Jumping**: viewpoints `1`–`6` and any future travel menu cold-start a new place in ≤ 2 s behind a short fade (ADR 0004).
- **Code layout**: `source/src/engine/` (no Flauma names in it) and `source/src/regions/flauma/` (control map, climate table, city recipes, landmark builders, dialogue, sound recipe, viewpoints). See `docs/architecture/overview.md`. Abyssal Garden is not kept alive as a second region; its code is reused by refactoring (renderer, quality ladder, noise, surface nets, audio synthesis, benchmark) and the original stays in git history.

## Consequences
- The first Flauma story (WORLD-14) carries most of the large-world engine; engine Tasks must land before or with it.
- **Scale of travel (content flag for the master):** walking 120 km at 1.4 m/s takes about a day of real time. The engine supports fast movement and jumps, but *how the traveller crosses Flauma* (only on foot, by horse or barge, or a map to travel between cities) is a content question (B13, parked) the master should put to the user. Until then: viewpoints, Shift-run and free flight.
- Flight speed is capped (ADR 0004) so streaming keeps up; at full flight speed near detail may lag behind for a moment, the backdrop never does.
- Later regions reuse the engine unchanged and ship their own `regions/<name>/`. Seeing a neighbouring region (the Silent Lake island) is backdrop-only, from that region's control map.
