# Flauma: requirements

Owner: `requirements-analyst`. Author: the user. Branch: `region/flauma`. Jira epic: not created yet (created only after the user approves the draft).

Status: **interviewing**: round 1 asked, waiting for answers.

## Brief (user, 2026-12-04, verbatim)

> "this is an area in my world that we will be working on here, there are many cities, mountains, tunnels, and a lot of farmland. i want a lot of npc in the world and dynamic weather and everything"

## Already fixed by the World Codex (not asked again)

These bind the epic; questions build on them.

- **Place**: Flauma is the swampy, misty region on the west coast, east of the sea and west of the western great inland lake (glossary; GC2.2, GC4.1). The island with **The Silent Lake** and the Gnome forest lies north of Flauma and is not Flauma (RC3.1).
- **Climate**: wet and misty, rain and wind from the west; swamps with misty mornings (GC2.2, PL4.1). Four seasons; snow in the mountains (GC3).
- **Light and weather**: real day-night cycle (PL2); dynamic weather that depends on the area (PL3); golden afternoon as signature light for key viewpoints (PL5). The brief's "dynamic weather" is therefore already canon; what is open is *which* weather Flauma has.
- **Look**: push-photoreal, natural colour, no visible magic, real-world forms, fantasy only in scale (DL1–DL3, PL1).
- **Pillars**: Vastness wins conflicts (P1); everything old and worn (P2); at least one **Wonder**, mostly built (P3); unease at the edges (P4); every settlement reached is a **Haven**, people present everywhere, even if only at a distance (P5); no theme-park density (A.2).
- **Peoples in Flauma**: **Goblin tunnels**, old abandoned ore tunnels inside Flauma's mountains (AR8.1, RC4.1). Goblins live mainly in Flauma's bustling trade cities and towns, the wealthy in **Merchant-prince mansions** (Venice / Amsterdam canal-house wealth, warehouses below) (AR8.2, RC4.2–3). **Humans** build Havens with a Flauma-swamp variant (AR4.1). **Dwarves** build in Flauma too, in a local variant (AR1.1).
- **Ruins**: settlements stand on Ruins of the **Old Peoples**, which differ from Havens in scale, stone and shapes (P2.3, DL4). What the Ruins look like waits for WORLD-8 / WORLD-10.
- **Engine** (`.claude/skills/webgpu-world/SKILL.md`, WORLD-3 research): one self-contained HTML file per region, "few km across", far ranges as a cheap backdrop; people best shown at a distance or abstract; no interiors in early epics (research recommendation, not a Codex rule).

## Map reading (proposal, to confirm with the user)

From `world/map.webp` (north up): the "Flauma" label sits on the west coast, south of the Silent Lake island, west of the great inland lake. A chain of about seven mountain marks runs north-south along the coast. Two long lines run from the mountains east toward the great lake (rivers or roads: unknown). The southern edge of Flauma is not drawn clearly. All of this is **proposal** until the user confirms (branch B12).

## Tensions noticed in the brief

- **T1 NPCs vs. "people at a distance"**: the brief asks for "a lot of npc"; the Codex (P5.2) and the WORLD-3 research say people are present everywhere but credible only at a distance. Close-up or interactive NPCs would be a world-level change (and a big engine one) → asked in round 1, Q2.
- **T2 Swamp vs. farmland**: the Codex makes Flauma swampy and misty; the brief adds "a lot of farmland". Not a contradiction yet, but how the two coexist decides the whole terrain → round 1, Q3.
- **T3 "Many cities" vs. one HTML file a few km across vs. A.2 (no theme-park density)**: a region file can hold one or two settlements up close; "many cities" needs either distant backdrop cities or several slices → round 1, Q1.
- **T4 "and everything"**: open-ended. Pinned down by scope (Q1) and must / should / could later.

## Decision tree

| # | Branch | Status | Notes |
|---|---|---|---|
| B1 | Scope and scale: what the first build covers, how big, one file or several | **open** (R1-Q1) | T3, T4 |
| B2 | Land character: swamp vs. farmland, coast, lakeshore | **open** (R1-Q3) | T2 |
| B3 | Mountains: height, snow line, coastal cliffs, Dwarves' local variant | open (later) | AR1.1, AR2.2 |
| B4 | Tunnels and Flauma's **Wonder** | **open** (R1-Q4) | AR8.1, P3.1 |
| B5 | Cities and Havens: how many, sizes, which peoples, canals, mansions, Ruins underneath | open (round 2) | AR4, AR8.2, DL4; Ruins wait for WORLD-8/10 |
| B6 | People / NPCs: how many, how close, what they do | **open** (R1-Q2) | T1; possibly world-level |
| B7 | Weather, seasons and light for Flauma (which states, how often mist, rain, storms) | partly decided by Codex; details open (round 2–3) | PL3, PL4, GC2–3 |
| B8 | Farmland detail: crops, livestock, farmsteads, field patterns, seasonal look | open (round 2) | |
| B9 | Unease: abandoned Goblin tunnels as the uneasy place? | open (later) | Codex proposal in races-and-cultures.md |
| B10 | Creatures and plants of Flauma | open; **flag**: Flora and fauna chapter not started (world-level) | |
| B11 | Sound | open; Codex Sound chapter not started | |
| B12 | Map fidelity, boundaries, player start and route, sightlines (Silent Lake island, great lake, sea) | open (round 2) | |
| B13 | Engine capabilities needed (walking, day-night, weather, crowds, tunnel interiors) | parked for `architect` once B1, B4, B6 are decided | separate engine epics likely |

## Interview log

### Round 1 (2026-12-04): asked, waiting for answers

**R1-Q1 Scope of the first build (B1).** Options given: (a, recommended) one walkable slice a few km across that samples everything: a trade city with farmland around it, the coastal mountains behind with a tunnel mouth, more cities visible far off; (b) the whole region at lower detail, cities mostly seen from afar; (c) split Flauma into several slices, each its own file and story set (e.g. coast and mountains / farmland and cities).
Answer: _pending_

**R1-Q2 NPCs (B6, T1).** Options given: (a, recommended) living crowds seen at a distance: hundreds of figures, carts and boats following the day (to the fields at dawn, home at dusk, busy market at noon), credible from about 20 m, no talking; (b) people you can walk among in city streets, close up (Codex-compatible but a big engine risk with push-photoreal; needs an ADR); (c) interactive NPCs you can talk to or trade with (changes what the project is; a world-level ticket, not this epic).
Answer: _pending_

**R1-Q3 Swamp and farmland (B2, T2).** Options given: (a, recommended) lowland won from the swamp: flat fields cut by ditches and canals, dikes, wild swamp left at the edges, mist lying over the fields in the morning; (b) two belts: wild swamp on the low coast and lakeshore, farmland on drier rolling ground inland; (c) mostly rolling farmland, swamp only in pockets (river mouths, lakeshore).
Answer: _pending_

**R1-Q4 Tunnels and the Wonder (B4).** Options given: (a, recommended) Flauma's Wonder is the user's own example: a dwarven road tunnel 50 m high through the coastal mountains, statues of dwarves splitting the road; the abandoned Goblin tunnels are the smaller, uneasy places; (b) the tunnels are only the abandoned Goblin ore tunnels, and the Wonder is something else (user to name it); (c) the tunnels are still in use: roads or canals through the mountains that people travel today. Follow-up either way: does the player walk inside a tunnel, or only see its mouth?
Answer: _pending_

## Contradictions with earlier answers

None yet.

## Flags for the World Codex (not settled here)

- **F1** If the answer to R1-Q2 is (b) or (c), close-up or interactive people are a world-level decision: new World Codex ticket (Pillars P5.2 / Design language) plus an engine ADR.
- **F2** Flora and fauna chapter is not started but is a per-region gate: Flauma's plants and creatures need a World Codex ticket before region specs are written.
- **F3** Ruins of the Old Peoples (WORLD-8 / WORLD-10) must be decided before Flauma's cities can be specified (P2.3, DL4).

## Requirements

Not written yet: written once every branch in scope is decided or parked.

## User answers 2026-12-09 (on the flagged items)
- **Flora and fauna**: decided per region, in the region spec. The Codex keeps at most a short overview. (Codex follow-up: the Flora and fauna chapter's scope changes.)
- **Ruins**: Flauma's cities are **not** built on Ruins. Ruins of the Old Peoples exist across the world, but only in some regions; the user says per region where they are. The Old Peoples get defined in the Codex later, as backstory. (Codex follow-up: Pillar P2.3 says settlements stand on or among Ruins, which contradicts this.)
- **Talking NPCs**: user asked how it would work and what it costs in performance. Answered in chat; decision pending.

## Round 1b answers (user, 2026-12-09)
- **Hardware floor**: must run smoothly on a 2020 MacBook M1 and newer; "smooth, no waiting" (no long loads, no stutter). Architect to retune the frame budget to M1.
- **NPCs**: crowds + a few talkers. Hundreds of people with daily routines, credible from ~20 m; a few people the player can walk up to and get dialogue in a text box. No face close-ups. Free AI-written conversation is not part of this.

## The user's picture of Flauma (user, 2026-12-09), binding
- **Scope rule**: the user decides *what* Flauma is. How it is sliced, built and streamed is for the master and the architect; never ask the user about it.
- Flauma is a **whole region, as large as modern Flanders** (~13,500 km²).
- Modelled on **medieval Flanders**.
- **Many large cities** for the time, about **30,000 inhabitants** each.
- **Dikes and many waterways**, with reclaimed (drained) land.
- History: the region is a big swamp, so its first living was **herding flocks of sheep**. Now its people are mainly **traders**, in **trade towns run by Humans and Goblins**.
