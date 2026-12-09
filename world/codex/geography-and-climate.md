# Geography and climate

> why the climate is what it is (ranges, sea, winds); climate/biome zones over the map

Status: **done** (decided 2026-12-02, WORLD-6).

Biome overlay (rough, positions follow [`world/map.webp`](../map.webp)): [biome-map.png](biome-map.png)

![Biome zones over the continent map](biome-map.png)

## Rules

### GC1 North cold, south warm
- GC1.1 The continent lies like the northern hemisphere: temperature falls from south to north.
- GC1.2 The far north (the big forest and the mountains along the top of the map) is boreal taiga: snowy conifers and long winters.

### GC2 Wind and rain come from the west
- GC2.1 Prevailing winds and rain come from the west, off the sea.
- GC2.2 The west coast is wet and misty: **Flauma** has swamps with misty mornings; the **Shores of Dundurin** are wet and misty too.
- GC2.2a **Flauma** is a low, flat basin between its coastal range and the western **inland sea**. The range blocks the westerlies, so cold, damp air pools in the basin under a temperature inversion, fed by the inland sea and the rivers: misty mornings, long grey days with drizzle, hard winters. It is swampy because it lies low (poor drainage, high water table), not because of heavy rain. Sea storms break mostly on the seaward side of the range (user, 2026-12-09).
- GC1.9 Scale: the continent is about 1,400 km wide (≈0.7 km per pixel of `world/map.webp`); Flauma is about 200 km north to south (user, 2026-12-09).
- GC2.3 The land gets drier the further east it lies.

### GC3 Four seasons
- GC3.1 The continent has four seasons.
- GC3.2 Snow falls in the north and in the mountains.

### GC4 The inland sea and the great inland lakes
- GC4.1 The big outlined shape in the middle-west, east of **Flauma**, is an **inland sea**, salt water, like the Mediterranean: a sea, not a lake (user, 2026-12-09).
- GC4.2 The big outlined shape east of the central river, below the **Dragon mountains**, is a great inland lake. (~~is also a great inland lake~~ wording fixed 2026-12-09: since GC4.1 the western shape is an inland sea.)
- GC4.3 The river and delta between the **inland sea** and the eastern great inland lake connect them. (~~between the two great lakes~~ wording fixed 2026-12-09, after GC4.1.)
- GC4.4 The closed oval ring in the east, near the **Dragon mountains**, is a lake. Its history is decided later (WORLD-9, "What ancient events scarred the land?").

### GC5 Desert in the south-east
- GC5.1 The south-east of the map, where no rivers run, is desert: very dry and sunny.
- GC5.2 A mountain range in the south, as large as the Himalayas, blocks rain from the south.

## Background
- The desert is dry for two reasons together: the great southern range casts a rain shadow from the south, and it lies furthest from the western winds that bring the rain (GC2, GC5).
- The wet, misty west and dry east follow from the westerly winds: the sea air drops its rain on the coast first (GC2). This matches the misty mornings of Flauma and the sunny desert already set in [Palette and light](palette-and-light.md) (PL4.1).
- Snow and long winters in the north and in the mountains give regions there a winter look the south lacks (GC1, GC3).

## Open questions
- WORLD-9: what made the oval ring lake in the east (its history; GC4.4).
- ~~**proposal**: are the two great inland lakes fresh water or salt?~~ Half answered 2026-12-09: the western one is a salt **inland sea** (GC4.1). Still open: is the eastern great inland lake fresh or salt, and is the river between them fresh, brackish or tidal? This decides shorelines (reeds and beaches vs salt flats) and what lives in them.
- Flauma at the size of modern Flanders (~13,500 km², user, 2026-12-09) fixes the scale of the whole map (other regions, the inland sea, distances). Needs its own World Codex ticket (flag F4 in `world/requirements/flauma.md`).
- The **inland sea** and the ocean (from the WORLD-14 check, 2026-12-09): on `world/map.webp` the inland sea is a closed shape with no strait to the ocean, yet the user calls it a sea "like the Mediterranean" (salt, sea-going ships). Is it joined to the ocean somewhere (then its level is sea level and it may have a small tide), or closed like the Caspian (no tide, its own level)? WORLD-14 assumes sea level (P14-1) and asks about the tide (Q14-1); the answer is a Codex fact (GC4).
- Latitude: the Codex sets no latitude for the continent or its regions, but the real day-night cycle (PL2.1) and the seasonal sun path (ADR 0006) need one. Flauma, modelled on Flanders, reads as about 50–51° N. Decide per region or continent-wide.
- **proposal**: do the two great lakes, the oval ring lake and the great southern range get names? Today they have none on the map.
- **proposal**: where does the great southern range stand on the map: the mountain marks along the bottom edge, or mostly off the map's southern edge? Builders need this for skylines seen from the south.
