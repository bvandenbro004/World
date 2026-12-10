# 0004 The M1 floor: budgets, detail levels, temporal upscaling, no-stutter rules

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A2, R-26.
Amended 2026-12-09 (architect) after the user's map v9 and travel/time/water decisions; decisions unchanged unless marked.
**Proposed amendment A** (architect, 2026-12-09, after the WORLD-26 M1 test): post line, resolution governor, how budgets are measured, load target. See the end of this ADR; **not in force until the user accepts it**. *Note (architect, 2026-12-10): the user has not explicitly accepted amendment A, so it stays proposed; the WORLD-14 build spec (§ K, approved by the user 2026-12-10) is planned on it (post 1.2 ms, settlements 1.8, agents 0.7, frame-total sign-off, load 3 s / 5 s). If the user rejects it, WORLD-14 falls back as in* If rejected *below.*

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

## Proposed amendment A: after the WORLD-26 M1 test (architect, 2026-12-09)

Status: **proposed**. The user accepts or rejects it; until then the table above stands. The WORLD-14 build follows it (architect, 2026-12-10; see the note at the top).

**In plain words:** the test on your MacBook passed, but one step was far over its slice: the last step that sharpens the small picture up to your full screen and adds the film look. It costs about 6 ms where 0.8 ms was planned, because it works on every one of the screen's 4 million pixels, and making the inner picture smaller does not help it. We will rebuild that step so it does most of its work on the small picture and only a little per screen pixel. Even done well, it needs about 1.2 ms on your screen, so we propose giving it 1.2 ms and taking the extra 0.4 ms from the town and people slices, which came in well under theirs in the test. If the rebuilt step still does not fit, the game draws its final picture at 80 % of your screen size and lets the browser stretch it, which is a little softer but hard to notice on a Retina screen. Loading took 3.4 s against 3 s; we keep the 3 s promise for every time you open the file again, and allow up to 5 s the very first time, when the browser has to translate all the graphics programs for your Mac once.

### What the test showed
`int 0.65 1664x1040: GPU avg 8.1 p99 12.3 max 15.3 ms (agents 0.01 shadows 0.96 mist 1.04 opaque 3.02 post 5.91)`; at 0.45: avg 7.9, p99 14.8, post 5.50; 160 MB; load 3.4 s; Chrome 158, 2560×1600 (user's M1, WORLD-26 comment).
- **Post scales with the output, not the internal resolution** (5.9 → 5.5 ms when internal pixels drop by half). The WORLD-26 resolve does per output pixel a 3×3 neighbourhood with colour, depth and velocity loads (≈ 27 fetches), a 5-tap history and an rgba16float history write: at 0.65 each internal pixel's neighbourhood is recomputed ~2.4 times, at 0.45 ~5 times. Memory traffic alone for a full-screen temporal resolve at 2560×1600 (history read + write + display write) is ≈ 0.7–0.9 ms on the M1, so **0.8 ms was never reachable at full output resolution**.
- **Per-pass timestamps overlap on Apple GPUs**: the passes sum to 10.9 ms while the frame measured 8.1 ms (tile-based GPUs run neighbouring passes at the same time). Per-pass numbers overstate each pass; only the frame total is exact.
- **Everything except post came in far under its lines**: the opaque pass (greybox terrain, ~200 city houses, 2,000 walkers, sky) measured at most 3.0 ms against ≥ 4.5 ms of lines; shadows 0.96 of 1.4; mist 1.04 of 1.6. Most of that slack is greybox and will be used up by real content, so it cannot be spent on post permanently, except in the two lines where the test content was already close to final (city block, walkers).
- **p99 sits 4–7 ms above the average.** At the 13.0 ms average budget that spread would break p99 ≤ 16.7 ms. The headroom line (1.0 ms) therefore stays untouched, and every story's benchmark reports p99 against 16.7 ms, not only the average.

### Changes (proposed)
1. **Budget lines** (total stays 13.0 ms, headroom stays 1.0 ms): **Post 0.8 → 1.2 ms**, **Settlements 2.0 → 1.8 ms**, **Agents 0.9 → 0.7 ms**. All other lines unchanged.
2. **Post is rebuilt** (WORLD-29) so per-output-pixel work is small: a compute pre-pass at internal resolution produces the neighbourhood clip box and the closest-depth velocity once per internal pixel; the full-resolution resolve then reads ≈ 8 values per pixel (bilinear current, box, velocity, 5-tap history), writes history as `rg11b10ufloat` where the adapter supports it (`rgba16float` otherwise) and writes the display colour in the same pass. Tonemap, vignette and grain stay fused into it. **Rule:** at most one full-output-resolution pass per frame on every level; any later screen effect folds into it.
3. **Governor ladder:** internal resolution (0.65 → 0.45) → **output resolution (1.0 → 0.8 of the screen; the canvas is scaled by the browser)** → detail distances → detail level. If the rebuilt post still measures over 1.2 ms on the user's M1, High on that machine starts at output 0.8.
4. **How budgets are judged:** the frame total (avg, p99, max) is the sign-off; per-system cost is the difference in frame total with that system switched off (`?skip=<system>` in the dev build), because per-pass timestamps overlap on Apple GPUs. Per-pass timestamps stay in the result line as a guide.
5. **Load:** scene running behind the menu ≤ **3 s on a repeat open** (browser shader cache warm), ≤ **5 s on the first open on a machine**. The result line reports load split into device, pipelines, generation and first frame, so the two cases can be told apart. Pipelines and generation run in parallel from the first moment; the menu appears with the first rendered frame and the governor settles behind it (no blocking warm-up).

### If rejected
Post keeps 0.8 ms; the only way to reach it is output resolution 0.75 of the screen on M1 High by default (post cost scales with output pixels: about 0.56 × the rebuilt pass). Load stays ≤ 3 s on every open; if first-open shader compilation alone exceeds that, the first open shows the menu over a simpler scene while the rest compiles.

