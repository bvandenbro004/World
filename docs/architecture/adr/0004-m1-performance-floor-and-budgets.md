# 0004 The M1 floor: budgets, detail levels, temporal upscaling, no-stutter rules

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A2, R-26.
Amended 2026-12-09 (architect) after the user's map v9 and travel/time/water decisions; decisions unchanged unless marked.

**In plain words:** the reference machine is the weakest 2020 MacBook Air M1. The picture is drawn at a lower resolution and sharpened up to the screen, the way modern console games do, and each part of the world gets a fixed slice of every frame. All slow preparation happens before you press Enter, and building the world while you walk is cut into small pieces so it never causes a hitch.

## Context
- Floor (user, binding): 2020 MacBook M1, "smooth, no waiting". We take the weakest variant: MacBook Air M1, 7-core GPU, 8 GB shared memory, 2560×1600 screen, Chrome. Safari 26 should work but is not the reference.
- The M1 GPU is roughly a quarter to a fifth of the RTX-class desktop the skill's budget (≤ 11 ms at 2560×1440) was written for, and it is memory-bandwidth-bound: full-screen passes and fat render targets cost the most.
- In WebGPU the usual causes of stutter are shader pipeline compilation mid-game, large buffer uploads and long main-thread JavaScript.
- We cannot measure on an M1 ourselves: headless runs use a software GPU. The user's M1 is the only real measurement.

## Options
- Resolution: (a) native 2560×1600 (impossible within budget), (b) plain lower resolution + bilinear upscale (blurry; thin ditches and grass shimmer), (c) **temporal upscaling** (recommended: render ~0.45–0.65 of screen size, accumulate detail over frames with motion vectors; also the anti-aliasing).
- Shading: (a) deferred G-buffer (bandwidth-heavy on M1), (b) **forward shading with clustered lights** (recommended; few full-screen passes; effects like fog, clouds and reflections at half or quarter resolution).

## Decision
**Frame targets on the M1 floor (High, default on M1):** 60 fps; GPU ≤ 13.0 ms average, p99 ≤ 16.7 ms; **no frame over 33 ms** while walking, streaming, entering a city or changing weather; main-thread JS ≤ 6 ms per frame. Desktop RTX reference keeps the skill's ≤ 11 ms at native 2560×1440.

**GPU budget per system, M1 High (ms):**

| System | ms |
|---|---|
| Terrain (clipmap, materials) | 1.6 |
| Ground cover and vegetation | 2.0 |
| Water (sea, canals, reflections, ice) | 1.0 |
| Settlements (buildings, landmarks) | 2.0 |
| Agents (people, animals, vehicles, birds) | 0.9 |
| Shadows (cascades, far ones cached) | 1.4 |
| Sky, clouds, mist, precipitation | 1.6 |
| Post (temporal upscale, tonemap, grain) | 0.8 |
| Streaming generation (time-sliced compute) | 0.7 |
| Headroom | 1.0 |
| **Total** | **13.0** |

**Detail levels** (same world, less in it; the governor lowers internal resolution first, then detail distances, then the level):

| | High | Medium | Low |
|---|---|---|---|
| Default on | M1 and newer Macs, desktops | weak laptops, 8 GB phones | other phones, ≤ 4 GB devices |
| Internal resolution (adaptive, on M1) | 0.65 → floor 0.45 of screen | 0.55 → 0.40 | 480p start |
| Full-detail ground cover radius | 250 m | 150 m | 70 m |
| Full building detail / simplified to | 200 m / 2 km | 120 m / 1.2 km | 60 m / 600 m |
| People drawn individually, max | 2,000 | 1,000 | 400 |
| Mist and fog | volumetric (froxels) | volumetric, coarse | analytic height fog |
| Reflections | screen-space, half-res | screen-space, quarter-res | sky only |
| Shadow cascades | 3 × 2048 | 3 × 1536 | 2 × 1024 |
| GPU memory | ≤ 1.0 GB | ≤ 700 MB | ≤ 400 MB |
| Backdrop map (200 km region) | 4096 × 3072 | 4096 × 3072 | 2048 × 1536 |

**Draw calls:** ≤ 400 per frame (GPU culling writes indirect draw arguments; one draw per archetype per LOD).

**Memory rules:** all pools allocated at load per level; no single buffer over 128 MB (WebGPU default binding limit).

**Load and streaming:**
- Scene running behind the start menu ≤ 3 s after opening the file on M1 (as Abyssal Garden: the governor tunes resolution before the player enters).
- **Every render pipeline is created at load** (asynchronously, before the menu); none is ever created during play.
- Per frame: ≤ 0.7 ms GPU and ≤ 2 ms main-thread CPU for streaming; heavy layout in a worker; uploads chunked to ≤ 4 MB per frame.
- Viewpoint or map-travel jump: full detail at the player ≤ 2 s behind a fade.
- Movement speeds: walk 1.4 m/s, Shift run 5 m/s; horse walk 1.8, trot 4, gallop 12 m/s; canal barge 1.5–2.5 m/s; flight up to 60 m/s (Shift 150 m/s, dev only above that). Streaming keeps full detail up to gallop speed.

**Bundle:** `flauma.html` ≤ 600 KB minified (estimate: engine ~350 KB, Flauma content incl. dialogue ~150 KB).

**Verification:** the dev build's benchmark (`B`) flies a fixed route (polders → Ruggia market at noon → western range pass in a storm → Duergate and the dwarven halls → map travel to the southern great tunnel) and prints one copyable line (avg / p99 / max GPU ms, worst hitch, memory, level, resolution). The user runs it on their M1 when a story touches performance; headless numbers are only indicative.

## Consequences
- Fine detail must survive temporal upscaling: thin features (ditches, rigging, fences) need stable, non-flickering shading; moving crowds need motion vectors so they do not smear.
- Each story's build spec gets its budget share from this table; a story that needs more must take it from another line or from headroom, recorded in the build spec.
- An early **M1 performance spike** (greybox polders + mist + 2,000 walkers + one city block) on the user's machine is the first engine task, before WORLD-14 is built. If it misses the budget, this ADR is revised before content work starts.
