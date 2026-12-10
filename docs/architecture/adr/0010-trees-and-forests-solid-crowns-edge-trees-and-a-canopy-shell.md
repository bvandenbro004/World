# 0010 Trees and forests: solid crowns, individual trees only where they can be seen, a canopy shell for the rest

Status: **proposed** (architect, 2026-12-10). Epic: Flauma (WORLD-13); first used by WORLD-14. Engine task: WORLD-32 (scope extended). Amends the ground-cover LOD chain of [0003](0003-terrain-water-and-ground-cover.md) for woody plants only. **Not in force until the user accepts it.**

**In plain words:** the user asked for dense forest over a large part of the lowland, and forest is the most expensive thing a game can draw. We make it affordable in three ways. Tree crowns are built as solid, leafy-looking masses rather than thousands of see-through leaf cards; close up (within about 60 m) they get ragged, leafy outlines. Inside a wood, beyond about 150 m, you cannot see individual trees anyway, so the middle of every wood is drawn as one continuous lumpy roof of crowns; only the trees along the edge of a wood, in small clumps and standing alone stay individual, out to about 1.5 km (tall poplars further). Light under the trees is worked out from that roof, so the forest floor is dim and green with moving sun flecks. What you might notice: from high in the air, the far part of a wood is a lumpy roof rather than separate trees; you cannot see sky through the inside of a crown, only at its edges and between crowns; sun flecks on the forest floor are a pattern, not the exact holes in the leaves above.

## Context
- User, 2026-12-10: the lowland is mostly wild, with **dense forest**: alder carr in the low ground and oak/beech woods on the higher ground, together about 45 % of the wild (region spec P14-11). Two of WORLD-14's six viewpoints look at tree walls, and the benchmark flies over canopy.
- The usual way to draw leaves is many small cards with a leaf cut-out (alpha test). On the M1, an Apple tile-based GPU, opaque surfaces are shaded once per pixel no matter how many lie behind each other (hidden-surface removal), but **any surface that cuts holes in itself (`discard`) switches that off** for its pixels: every layer of leaf cards is then shaded and blended. A forest of leaf cards is exactly that worst case. The designer's unmeasured estimate for leaf-card forest on M1 High was 3.0–3.5 ms for vegetation and 1.7–1.9 ms for shadows, a forest-edge frame of 11.0–11.8 ms against the 9.8 ms WORLD-14 may use (build spec WORLD-14, item 46).
- Classic distant-tree impostors (pre-rendered views of each tree in a texture atlas) cost 40–80 MB of GPU memory, must be generated at load (no image files allowed), and light poorly when the sun moves.
- A closed wood is seen from outside only by its edge and its roof; from inside, only by the nearest 100–150 m. Trees in the middle of a wood, beyond that distance, never show as individuals.
- Everything is procedural (ADR 0001): trees are generated from parameters at load; the same position hash must give the same tree for the renderer, the canopy roof, the player's trunk collision and the viewpoint snap.

## Options
1. **Leaf cards everywhere, impostor atlas for the mid distance** (the common approach). Best close-up leaf detail and see-through crowns; worst case for the M1's hidden-surface removal; 40–80 MB atlas; estimated 11.0–11.8 ms forest frames. Fits only by cutting the full-tree radius to ~60 m and most of the mid-distance trees.
2. **Solid crowns, individual trees where they can be seen, a canopy shell for the rest** (recommended). Crowns are opaque lobed meshes with leaf-cluster shading, plus a thin ring of cut-out leaf cards only on the crown outline within 60 m. Woods are split by distance to their edge: **edge trees** (the outer band, clumps, single trees, rows, lines) are individual meshes out to where they become too small to see; **interior trees** are individual only within 150 m of the camera and are otherwise a **canopy shell**, a second heightfield surface on the clipmap grid whose crown bumps come from the same position hash as the trees. No atlas.
3. **Canopy shell only, no individual trees beyond 60 m**. Cheapest; wood edges become smooth walls and single trees vanish at short range, against the spec (mantle, bays, outlier trees; dark carr clumps on the horizon).

## Decision
Option 2.
- **One woody-plant builder** (engine) makes every tree and shrub from parameters: trunk and branch skeleton, crown as 3–12 lobes (ellipsoids displaced by noise), bark and leaf-cluster shading parameters, many-stemmed and pollard forms. Region data names the species (for Flauma: oak, beech, ash, hornbeam, alder, downy birch, grey willow, pollard willow, poplar, holly, hazel, hawthorn, blackthorn, veteran oak, standing and fallen dead wood). 4–6 variants per species are built in the worker at load; every instance also varies scale, lean, rotation and lobe offsets in the vertex shader, so no two trees match.
- **Levels of detail** (High; distances scale by the crown's size, so poplars reach further than willows):

  | | Distance | Make-up |
  |---|---|---|
  | L0 | ≤ 60 m | full skeleton, lobed opaque crown hull with leaf-cluster normals and flutter, cut-out leaf fringe on the outline only (≈ 1,000–1,500 triangles) |
  | L1 | ≤ 150 m | trunk, main limbs, hull (≈ 300) |
  | L2 | ≤ 600 m | trunk prism, 3–5 lobes (≈ 60) |
  | L3 | to the size limit (≈ 1.5 km for oaks, ≈ 3–6 km for poplar lines) | camera-facing lobed fan, opaque, lit with an analytic dome normal (≈ 12–20) |
  | Shell | interior trees beyond 150 m; whole woods beyond ≈ 1.5 km | canopy heightfield on the clipmap grid; whole-region backdrop map beyond the clipmap |

  Transitions are dithered over 20 % of each range (the temporal upscaler smooths the dither). Every LOD is opaque except the L0 fringe, which is drawn after all opaque geometry and fades out before its leaf pattern drops below two internal pixels, so it never crawls.
- **Edge trees and interior trees**: the land-cover generator gives every point its distance to the nearest wood edge. Trees within 25 m of an edge (and every tree in a clump under 50 m across, every single tree, row and line) are edge trees; the rest are interior trees. The shell is set back 12 m inside the edge near the camera, so the individual edge trees form the wood's outline (mantle, bays, outliers), and reaches the edge by 1.5 km, where edge trees end.
- **Canopy shell**: the terrain generator writes a canopy channel per clipmap texel (crown-top height above ground, crown id, species mix) from the same crown hash the trees use (3 × 3 cell search). The scatter system draws it only over clipmap tiles flagged as wooded, from 150 m out (dithered from 130 to 170 m). Its sides at a wood edge are dark (deep shade); its roof is shaded per crown (colour per tree, dome normal, dark gaps between crowns). The backdrop map stores canopy height and colour too, so woods on the horizon keep their silhouette.
- **Placement**: near trees (≤ 150 m) are regenerated every frame by a compute pass from the hash (≈ 1,000–2,000 cells; no storage, no streaming). Mid and far edge trees are built per 256 m tile when the tile streams in, compacted into a fixed instance pool; one indirect draw per species per LOD.
- **Shadows**: L0 and L1 hulls cast into cascade 0; trees cast into cascade 1 with their L2 meshes; cascade 2 (cached, refreshed in slices when the sun moves) holds the shell and L3. The leaf fringe casts no shadow: instead, where the shadow map says a receiver is under a crown, a **sun-fleck pattern** projected along the sun direction (moving with the wind) lets 5–20 % of the sun through. Sky light under the canopy comes from the canopy channel (5–15 % of open-ground light, as the region spec's *Under the canopy*).
- **Wind**: whole-crown sway in the vertex shader at every LOD (previous-frame phase written to the motion vectors); leaf flutter only in L0 normals.
- **Trunk collision and snapping**: the player module evaluates the same integer hash in JavaScript for the cells within 3 m of the player and pushes around trunk circles; viewpoint snapping uses it for its distance-to-trunk rule. The hash is integer-only (PCG-style) so WGSL and JavaScript agree bit for bit.
- **Detail levels**:

  | | High | Medium | Low |
  |---|---|---|---|
  | L0 with fringe | 60 m | 30 m | – (no fringe) |
  | Individual interior trees | 150 m | 100 m | 50 m |
  | Individual edge trees | ≈ 1.5 km | 1 km | 400 m |
  | Trees cast shadows | cascades 0–2 | cascades 0–1 | cascade 0 only |

## Consequences
- Forest fits the M1 budget without lowering the full-tree radius below the spec's 120–150 m. Estimated cost (unmeasured; to be checked on the user's M1 as soon as trees run, WORLD-14 build spec § K): trees and shell 0.7–1.1 ms in a forest-edge view, shadows unchanged at 1.4 ms.
- GPU memory for trees ≈ 20 MB (archetype meshes, instance pools, canopy channel) instead of 40–80 MB of impostor atlases. Bundle ≈ +12 KB.
- Crowns are not see-through except at their outline and between crowns. Close-up leaf detail is leaf clusters (about hand to arm size), not individual leaves.
- From high above a wood, the part beyond 150 m is a roof of crown bumps rather than separate trees; its crowns line up with the real trees where the two meet, so there is no jump at the change.
- **Winter is not solved here**: bare deciduous trees need branch geometry where this decision has solid crowns. WORLD-24 (winter) and WORLD-36 (seasons) must add a bare-branch form (fine branches as geometry at L0–L1, a twig-haze shading on the hull and shell beyond); flagged for them.
- The same system serves every later region's woods; region data only adds species parameters.

## If rejected
Option 1 with the cuts it needs on M1 High: full trees within 60 m, impostor cards to 600 m, canopy shell beyond; tree shadows in cascade 0 only; +40–80 MB memory. Woods look the same from afar; from the fields at 100–600 m the trees are flat cards that can show their edges when you walk past, and tree shadows end about 40 m from you.
