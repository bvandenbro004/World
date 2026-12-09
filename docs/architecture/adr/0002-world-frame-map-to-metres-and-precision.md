# 0002 World frame: from the map to metres, floating origin, a curved earth

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A1, part of A7, A11.

**In plain words:** one game unit is one metre. The user's map is traced into a small set of lines and points (coast, mountains, rivers, cities), and the land is grown from those, so Flauma always matches the map. The ground curves away like a real planet, which makes the horizon over the inland sea look right and saves drawing work.

## Context
- `world/map.webp` is the source of truth for positions. At Flanders scale Flauma's outline spans about 340 × 290 map pixels, i.e. **about 0.45 km per map pixel**; this fixes the scale of the whole continent (flag F4 / Codex follow-up C6, not settled here).
- 32-bit floats on the GPU lose precision far from the origin: at 100 km a float can only step about 1 cm, which makes the camera and close geometry jitter, and noise functions fed with large coordinates break up visibly.
- Flat land at 2 m eye height has a real horizon about 5 km away. Long views from the range over the basin and over the inland sea are part of P1 Vastness.

## Options
- Coordinates: (a) plain world coordinates in f32 everywhere (simple; jitters beyond ~10 km), (b) **floating origin with tile-relative data** (recommended), (c) f64 emulation in shaders (slow).
- Map to land: (a) sample the map image at runtime (needs the image in the file; its ink lines are not terrain), (b) **hand-traced control map in code** (recommended), (c) fully random terrain with cities placed afterwards (ignores the map).
- Earth: flat, or **curved** (recommended).

## Decision
- **Units and axes**: 1 unit = 1 m; +x east, +y up, +z south; origin at the centre of Flauma's bounding box. Heights are metres above the open sea; polder levels sit around 0 to +3 m, the inland sea level is a region constant.
- **Precision**: the CPU keeps the camera, clock and tile origins in 64-bit JS numbers. The GPU only sees positions relative to a **render origin** that snaps to the camera every 1 km; generated data is stored tile-relative with a small per-tile offset table rewritten on each snap (no buffer rebuilds). Generation shaders get integer tile coordinates plus a local fraction, and noise is evaluated in that split form, so the land is equally sharp everywhere.
- **Control map** (`regions/flauma/controlmap.js`, a few KB): traced from `map.webp` as polylines and points in metres: coastline, range spine and passes, the great tunnel's line and mouths, rivers, main canals and dikes, the inland sea shore, the seven city sites, village and hall sites. A spatial grid index makes "nearest feature" queries cheap on CPU and GPU. Positions the user has not fixed (city sites, rivers vs. roads, B12) are **placeholders** until world-designer and the user set them; moving one is a data edit, not an engine change.
- **Curved earth**: radius 6,371 km applied in the vertex stage (cheap). Distant cities sink below the horizon from the polders and appear from high ground, as they would in reality.

## Consequences
- `world-designer` owns the control map's content; the architect owns its format. Every positional fact in `world/regions/flauma.md` must be expressible in it.
- Collision and gameplay positions are read back from GPU-generated data, never re-implemented in JS (one source of truth, no drift).
- With the curve, "see several cities from a high point" (WORLD-18) needs a high point of a few hundred metres and cities with tall landmarks; "see the tunnel mouth from far away" (WORLD-19) works to roughly 5 km in clear weather, as a 50 m opening at 20 km is only a few pixels.
