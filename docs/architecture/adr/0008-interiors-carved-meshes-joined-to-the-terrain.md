# 0008 Interiors: the great tunnel, the dwarven halls and the Goblin tunnels as carved spaces joined to the terrain

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A6, A10.
Amended 2026-12-09 (architect) after the user's map v9 and travel/time/water decisions; decisions unchanged unless marked.

**In plain words:** you can walk into the great dwarven tunnel, the abandoned halls and the Goblin tunnels. They are carved out of rock the way Abyssal Garden carved its caves and arches, and fitted into the mountainside so you walk in without a loading screen. The giant dwarf statues are sculpted the same way, worn by age, which suits both the look and what code can sculpt well.

## Context
- The Wonder (R-6) is a 50 m high road tunnel through the **southern** part of the range with dwarf statues splitting the road; its lowland (north) mouth has no city for now (map v9). ~~Duergate stands at its lowland end.~~ Duergate, mostly Dwarves, stands at the abandoned **dwarven halls in the western range**. Its length depends on where it leads (content, *decide later*); the range may be 5–15 km wide.
- R-7/R-8/R-9: great abandoned dwarven halls and smaller Goblin ore tunnels, the place of unease (danger felt, not seen).
- The open terrain is a heightfield (ADR 0003) and cannot have caves.
- Abyssal Garden already turns a 3D density field into a mesh (surface nets) with arches and carved tunnels; that code is the starting point.

## Options
- (a) **Mouths only**: the openings are dark facades (cheap; the Wonder becomes a painting, and "walk the great route" is lost).
- (b) **Carved interiors as separate local spaces** (recommended): density fields per interior, meshed in segments on demand, with a hole cut into the terrain around each mouth.
- (c) Voxel world everywhere (rejected in ADR 0003).

## Decision
- **Interior pipeline (engine)**: each interior is a list of carving shapes (corridors, vaults, halls, pillars, stairs, niches, collapses) from region content, turned into a density field and meshed with surface nets in segments of ~200 m when the player comes within ~2 km. Long tunnels stream segment by segment like terrain tiles. The terrain clipmap gets a **cut mask** around every mouth so the carved mouth geometry replaces the hillside seamlessly.
- **Statues and carving**: dwarf statues, door surrounds and hall reliefs are sculpted from combined shapes, then **weathered** (erosion, chipping, moss, soot) so form reads from silhouette and wear, which is both the Codex look (deep age, DL2) and what procedural sculpture does well. The statue builder is region content; the sculpting tools are engine.
- **Lighting inside**: real light only (DL3): daylight shafts from the mouths and from carved light wells, a few fires or lamps where Dwarves remain, darkness elsewhere with the player's eyes adapting. Goblin tunnels are narrow and nearly dark.
- **Unease** is made with light, sound (audio zones with long reverb, distant drips, a faint unexplained sound; see `overview.md`) and space, never with visible threats.
- **Collision** with interiors uses the same density field, read back from the GPU near the player.

## Consequences
- Duergate is a city (ADR 0005) built against the halls' entrance, so the halls' mouth geometry and Duergate's plan share one site in the control map (WORLD-22, WORLD-18).
- The great tunnel's mouth, the statues and the first stretch inside are in WORLD-19; the full length can follow once "where it leads" is decided.
- A statue prototype (one 50 m dwarf statue at the mouth, seen at 300 m, 50 m and 5 m) is judged before WORLD-19 is built; it is the riskiest sculpture in the epic.
- Memory: interior pool ≤ 100 MB on High; only the interiors within ~2 km are resident.
- Later regions (Dwarves in other mountains, AR2.1) reuse this pipeline.
