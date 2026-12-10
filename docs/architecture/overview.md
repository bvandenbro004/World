# Architecture overview

Owner: `architect`. Living document: describes the engine as it is meant to be now; decisions and their reasons are in [`adr/`](adr/). ADRs 0001–0009 accepted by the user 2026-12-09; amended the same day for map v9 (~200 km N–S), horses, barges and map travel. ADR 0010 (trees and forests) accepted by the user 2026-12-10. ADR 0004 amendment A is still proposed; the WORLD-14 build follows it.

## Shape in one paragraph
One self-contained HTML file per region (`flauma.html`), built from `source/`. The file holds a reusable **engine** and one **region content** module. The region is one continuous world in metres, grown on the GPU from a small hand-traced control map and seeds, around the player, under fixed per-frame budgets ([0001](adr/0001-one-continuous-region-generated-around-the-player.md), [0002](adr/0002-world-frame-map-to-metres-and-precision.md)). Nothing is downloaded or pre-baked; everything is procedural, sound included.

## Code layout (target; today `source/src/` is still Abyssal Garden's single scene)
```
source/src/
  engine/
    core/        device, pipelines (all created at load), pools, frame loop, clock (f64), render origin
    quality/     detail levels, adaptive resolution and distance governor, budgets
    world/       control-map format + spatial index, tile scheduler, worker bridge
    terrain/     clipmap, backdrop map, generators (range, ground field, land cover, farm islands, dikes, canals, rivers, creeks, marsh), canopy channel, materials
    water/       seas, canals/ditches/rivers, reflections, shorelines, ice
    scatter/     ground cover and vegetation per tile, seasonal state; woody-plant builder, tree LODs, canopy shell (0010)
    settlements/ building kit, city/village generator (worker), LOD tiers, impostors; machines (pump-houses, water-wheels) with their drives
    agents/      timetable agents, navigation graphs, steering, figures, animals, birds, vehicles;
                 figure/animal body builders and vertex skeletons (first used by WORLD-14's draught animals)
    interiors/   carving shapes -> density -> surface nets, terrain cut masks, sculpting tools
    atmosphere/  sky, sun/moon/stars, clouds, mist froxels, precipitation, climate model, seasons
    render/      forward clustered shading, shadows, temporal upscaling, post
    player/      walking, riding, barge passage, collision from GPU read-back, free flight, viewpoints, map travel, touch
    ui/          menu, HUD, interaction prompt, dialogue box, trade panel
    audio/       zone beds, positional voice pool, generated reverb, synth instruments
    dev/         fly-through, benchmark route, stats (dev build only)
  regions/
    flauma/      controlmap, climate, cities (recipes + landmark builders), routines, dialogue,
                 palette, soundscape, interiors (tunnel, halls, Goblin tunnels), viewpoints
```
**Rule:** nothing under `engine/` may name a Flauma place, people or colour. Engine takes parameters and builder callbacks; region modules supply them. Reuse over copy: the next region adds `regions/<name>/` only.

## Data flow
1. **Load** (≤ 3 s on the M1 floor): create device and every pipeline; allocate all pools for the detail level; parse the control map; GPU builds the whole-region backdrop map; worker builds the start area's layouts; scene runs blurred behind the menu while the governor settles resolution.
2. **Each frame**: clock and climate step; tile scheduler picks work by distance and travel direction within the streaming budget; compute passes (terrain strips, scatter, agents, culling into indirect draws); render (shadows, opaque forward, water, sky/clouds/mist, particles, temporal upscale, post); audio parameters update; small async read-back around the player for collision.
3. **Worker** (inline code, no files): city and village plans, road/canal/navigation graphs, building lists, collision boxes; results uploaded in chunks ≤ 4 MB per frame.

## From the map to the world
`world/maps/flauma-sketch.png` (v9, agreed layout; `world/map.webp` for the continent) → traced by hand into `regions/flauma/controlmap.js` (polylines and points in metres; Flauma ~200 km N–S, ~260 × 200 km with the range; ~0.24 km per sketch pixel, ~0.7 km per `map.webp` pixel; +x east, +y up, +z south) → spatial index → generators. Details and precision rules: [0002](adr/0002-world-frame-map-to-metres-and-precision.md). Terrain, water and ground cover: [0003](adr/0003-terrain-water-and-ground-cover.md).

## Distance tiers (High, M1)
| | Near | Mid | Far | Horizon |
|---|---|---|---|---|
| Terrain | 0.25 m grid | clipmap rings | clipmap to ~30 km | backdrop map, curved earth |
| Ground cover | full plants ≤ 250 m | cards | shading only | – |
| Trees (0010) | full ≤ 60 m, simple ≤ 150 m | edge trees, clumps, rows as low-poly meshes to ~1.5 km (poplars further); wood interiors beyond 150 m as canopy shell | canopy shell in the clipmap | canopy in the backdrop map |
| Buildings | kit meshes ≤ 200 m | masses ≤ 2 km | district blocks ≤ 20 km | city impostor |
| People | full figure ≤ 40 m | simple ≤ 300 m | points ≤ 1.5 km | – |
| Draught animals at machines (WORLD-14) | full ≤ 40 m | simple ≤ 300 m | dropped | – |
| Interiors | resident within ~2 km | – | – | mouths only |

## Budgets
Per-system GPU budget, detail levels, memory, load, streaming and bundle: [0004](adr/0004-m1-performance-floor-and-budgets.md). Summary for Flauma on the M1 floor: 60 fps, GPU ≤ 13 ms avg, p99 ≤ 16.7 ms, no frame > 33 ms; ≤ 1 GB GPU memory on High; scene behind menu ≤ 3 s; jump ≤ 2 s; `flauma.html` ≤ 600 KB. **Proposed amendment A** (after the WORLD-26 M1 test, not explicitly accepted by the user; WORLD-14 is planned on it): post 0.8 → 1.2 ms paid by settlements and agents, an output-resolution step in the governor, budgets judged on frame totals and `?skip=` differences, load ≤ 3 s on repeat opens and ≤ 5 s on the first. Per-story shares live in each build spec (WORLD-14: `world/build-specs/WORLD-14-flauma-polders.md` § K; revised 2026-12-10 for dense forest: WORLD-14 frame ≤ 9.8 ms in every view, vegetation ≤ 2.4 ms with vegetation + water ≤ 3.0 ms, shadows ≤ 1.4 ms, machines incl. their draught animals ≤ 0.3 ms, forest check on the M1 as soon as trees run).

## Systems decided elsewhere
- Trees and forests: [0010](adr/0010-trees-and-forests-solid-crowns-edge-trees-and-a-canopy-shell.md) (accepted 2026-12-10): opaque crowns (cut-out leaves only on the outline within 60 m, because cut-outs defeat the M1's hidden-surface removal), individual trees only near the camera and along wood edges, a canopy shell for wood interiors, one position hash shared by trees, shell, trunk collision and snapping.
- Settlements: [0005](adr/0005-settlements-building-kit-and-city-generator.md). Sky, weather, seasons: [0006](adr/0006-sky-time-weather-and-seasons.md). People, animals, vehicles: [0007](adr/0007-living-things-one-agent-system-with-timetables.md). Interiors: [0008](adr/0008-interiors-carved-meshes-joined-to-the-terrain.md). Dialogue and trade: [0009](adr/0009-walk-up-npcs-dialogue-and-trade.md).

## Audio
Web Audio synthesis only, as in Abyssal Garden. Three layers: **zone beds** (polder wind and reeds, city bustle, coast surf, range wind, tunnel silence) cross-faded by the player's position and the weather; **positional voices** from nearby agents and objects (sheep and bells, pump-house gearing creak and hooves, Goblin wheel splash, cart wheels on cobbles, smith hammers, water birds, drips) from a fixed pool of ~24 voices, nearest first; **space** via convolution reverb with impulse responses generated at load (open air, street canyon, great tunnel, hall, narrow tunnel). Market murmur is formant-shaped noise, never words. Budget: audio work off the render path; ≤ 1 ms main-thread per frame.

## Controls
As the skill: WASD, mouse look, Shift faster, Esc menu, `1`–`6` viewpoints, `H` stats, `M` sound, `F` free flight (Q/E down/up). Added for Flauma: `E` is the use key while walking: talk to a walk-up NPC, mount/dismount a horse, board/leave a barge ([0009](adr/0009-walk-up-npcs-dialogue-and-trade.md)); menu gains time-of-day and season choosers ([0006](adr/0006-sky-time-weather-and-seasons.md)). Travel (user, 2026-12-09): walk, ride, canal barge, and **map travel** (a menu map drawn from the control map; pick a city, fade, ≤ 2 s jump). Water (user): ditches waded, canals swum slowly, frozen water walked on ([0003](adr/0003-terrain-water-and-ground-cover.md)).

## Build outputs
- `npm run build -- flauma` → `flauma.html` (minified, size reported). `npm run build:dev -- flauma` → `flauma-dev.html` (fly-through, benchmark `B` with a copyable result line).
- Verification per story as in the `webgpu-world` skill; performance sign-off for R-26 comes from the user's M1 run of the dev benchmark, not from headless numbers.

## Open technical risks (Flauma)
1. Credible procedural people at 20 m (prototype before WORLD-20).
2. Volumetric basin mist inside the M1 budget (M1 spike, first task).
3. Close-up realism of the building kit (prototype before WORLD-17).
4. 50 m weathered dwarf statues (prototype before WORLD-19).
5. Dense forest on the M1 (WORLD-14 forest check; ADR 0010). Bare winter trees are not yet designed (WORLD-24 / WORLD-36).
6. ~~Scale of travel~~ resolved 2026-12-09: horse, barge and map travel ([0001](adr/0001-one-continuous-region-generated-around-the-player.md), [0007](adr/0007-living-things-one-agent-system-with-timetables.md)).
