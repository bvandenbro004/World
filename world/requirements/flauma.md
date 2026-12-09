# Flauma: requirements

Owner: `requirements-analyst`. Author: the user. Branch: `region/flauma`. Jira epic: not created yet (created only after the user approves the draft).

Status: **interviewing**: round 1 answered (2026-12-09), round 2 asked.

**Interview rule (user, 2026-12-09):** the user is asked **only about content**: what Flauma is (places, peoples, history, economy, mood, weather, what can be seen and done). Scope, slicing, build size, files, engine and detail levels are decided by the master and the `architect`; they are never asked. Technical points that come up are listed under *For architect* below.

## Brief (user, 2026-12-04, verbatim)

> "this is an area in my world that we will be working on here, there are many cities, mountains, tunnels, and a lot of farmland. i want a lot of npc in the world and dynamic weather and everything"

## Already fixed by the World Codex (not asked again)

- **Place**: Flauma is the swampy, misty region on the west coast, east of the sea and west of the western great inland lake (glossary; GC2.2, GC4.1). The island with **The Silent Lake** and the Gnome forest lies north of Flauma and is not Flauma (RC3.1).
- **Climate**: wet and misty, rain and wind from the west; swamps with misty mornings (GC2.2, PL4.1). Four seasons; snow in the mountains (GC3).
- **Light and weather**: real day-night cycle (PL2); dynamic weather that depends on the area (PL3); golden afternoon as signature light (PL5). "Dynamic weather" from the brief is therefore canon; *which* weather Flauma has is open (B7).
- **Look**: push-photoreal, natural colour, no visible magic, real-world forms, fantasy only in scale (DL1–DL3, PL1).
- **Pillars**: Vastness wins conflicts (P1); everything old and worn (P2.1–2.2); at least one **Wonder**, mostly built (P3); unease at the edges (P4); every settlement reached is a **Haven**, people everywhere (P5); no theme-park density (A.2).
- **Peoples**: **Goblin tunnels**, old abandoned ore tunnels inside Flauma's mountains (AR8.1, RC4.1). Goblins live mainly in Flauma's trade cities and towns, the wealthy in **Merchant-prince mansions** (AR8.2, RC4.2–3). **Humans** build Havens with a Flauma variant (AR4.1). **Dwarves** build in Flauma in a local variant (AR1.1); how and where is open (B14).
- **Ruins** (P2.3 as changed 2026-12-09): Ruins of the Old Peoples exist in some regions only; settlements are **not** built on them. Whether Flauma has any is open (B15).
- **Flora and fauna** (FF1.1, 2026-12-09): decided per region, in `world/regions/flauma.md`.

## Map reading (proposal, to confirm with the user)

From `world/map.webp` (north up): the "Flauma" label sits on the west coast, south of the Silent Lake island, west of the great inland lake. A chain of about seven mountain marks runs north-south along the sea coast, in the west and south-west of Flauma. Two long lines run from the mountains east toward the great lake (rivers or roads: unknown). The southern edge is not drawn clearly. All **proposal** until confirmed (B12).

## Tensions

- **T1 NPCs vs. "people at a distance"**: **resolved 2026-12-09**: crowds credible from ~20 m plus a few people the player can walk up to for text-box dialogue; no face close-ups (round 1b). P5.2 allows this; the talkers are an engine matter (*For architect*).
- **T2 Swamp vs. farmland**: **resolved 2026-12-09**: Flauma was a big swamp; it is now dikes, many waterways and reclaimed land (user's picture). Wild swamp left over is still open (B2).
- **T3 "Many cities" vs. build size**: **closed for the interview**: decided by master: the whole region, Flanders scale; slicing is the architect's job.
- **T4 "and everything"**: pinned down through the content branches below and the must / should / could list.
- **T5 Mountains and tunnels vs. a Flanders model** (new): medieval Flanders is flat, but the brief and the map have mountains and tunnels. Where they stand and what they are → round 2, Q1–Q2.
- **T6 Flanders scale vs. the map** (new): Flauma as large as Flanders (~13,500 km²) sets a scale for the whole continent map. World-level → flag F4.

## Decision tree

| # | Branch | Status | Notes |
|---|---|---|---|
| B1 | Size and extent of Flauma | **decided** 2026-12-09: whole region, as large as modern Flanders (~13,500 km²), modelled on medieval Flanders | build slicing: *For architect* |
| B2 | Land character | **mostly decided** 2026-12-09: former big swamp, now dikes, many waterways, reclaimed land. Open: how much wild swamp is left, coast type (dunes? cliffs?), lakeshore | round 3 |
| B3 | Mountains: where, how high, snow, what lives there | **open** (R2-Q1) | T5; map shows a coastal chain |
| B4 | Tunnels and Flauma's **Wonder** | **open** (R2-Q2) | AR8.1, P3.1; the dwarven tunnel is the user's own Codex example, not yet placed |
| B5 | Cities: look and signature sights of a trade city | **open** (R2-Q4) | many large cities (~30,000 each), run by Humans and Goblins; AR8.2 |
| B5b | Cities: how many, names, which is the capital, where on the map | open (round 3) | |
| B6 | People / NPCs | **decided** 2026-12-09: hundreds with daily routines, credible from ~20 m; a few walk-up talkers with text-box dialogue; no face close-ups; no free AI conversation | Open content: what the talkers say and who they are (round 3) |
| B7 | Weather, seasons and light for Flauma | partly decided by Codex; Flauma's weather states open (round 3) | PL3, PL4, GC2–3 |
| B8 | Farmland and economy | partly decided 2026-12-09: history of sheep herding; today mainly traders. Open: what is traded (wool, cloth?), crops, livestock today, farmsteads, windmills | R2-Q4 touches trade goods; rest round 3 |
| B9 | Unease: where Flauma feels old, wrong or watched (Goblin tunnels?) | open (round 3) | Codex proposal in races-and-cultures.md |
| B10 | Plants and creatures of Flauma | open (round 3–4); now per region (FF1.1) | |
| B11 | Sound | open (later); Codex Sound chapter not started | |
| B12 | Map: boundaries, rivers vs. roads, neighbours seen from Flauma (sea, Silent Lake island, great lake) | open (round 3) | |
| B13 | What the player can do (walk, ride, boat?) and where they start | open (round 3) | content only; controls are *For architect* |
| B14 | Peoples beyond Humans and Goblins (Dwarves; others?) | **open** (R2-Q3) | AR1.1, AR2 |
| B15 | Ruins of the Old Peoples in Flauma: any, and where | open (round 3) | P2.3 as changed 2026-12-09 |
| B16 | History beyond sheep → trade: why so rich, wars, rulers | open (round 3–4) | world-level parts → Codex History |

## Interview log

### Round 1 (asked 2026-12-04, answered 2026-12-09)

**R1-Q1 Scope of the first build (B1).** Withdrawn from the user (interview rule). **Decided by master** 2026-12-09: the whole region at Flanders scale; slicing is the architect's.

**R1-Q2 NPCs (B6).** Answered: crowds plus a few talkers (see *Round 1b answers*). Close to option (a) plus a few dialogue NPCs; no Codex ticket needed for close-up crowds (F1 closed).

**R1-Q3 Swamp and farmland (B2).** Answered through the user's picture: dikes, many waterways, reclaimed land (option (a) in substance).

**R1-Q4 Tunnels and the Wonder (B4).** Not answered; asked again as content in round 2 (Q2). The "walk inside or only see the mouth" follow-up is dropped (build question, *For architect*).

### Round 2 (asked 2026-12-09): waiting for answers

**R2-Q1 Mountains (B3, T5).** Options given: (a, recommended) a rugged range along the sea coast, as on the map: the flat reclaimed lowland lies behind it and slopes east to the great lake, so ships trade on the rivers and the great lake; (b) the mountains are a border range on Flauma's southern edge, and the sea coast is open, flat, with dunes and sea dikes; (c) a lone range rising out of the flat land inside Flauma.
Answer: _pending_

**R2-Q2 Tunnels and the Wonder (B4).** Options given: (a, recommended) the user's own example: a dwarven road tunnel 50 m high through the mountains, statues of dwarves splitting the road, the great route between the lowland and the far side; the Goblin ore tunnels are smaller and abandoned; (b) the Wonder is a colossal dwarven-built sea dike and sluice gate holding back the water; the tunnels are only the abandoned Goblin ore tunnels; (c) the user names another Wonder.
Answer: _pending_

**R2-Q3 Who else lives in Flauma (B14).** Options given: (a, recommended) Dwarves live in the mountains, in carved halls with a dwarven town in front of a mountain gate, and trade stone and ore with the lowland cities; (b) Dwarves live only as a minority in the trade cities (stonemasons, dike builders), with no mountain halls; (c) both. Follow-up: any other peoples in Flauma (Elves, Gnomes from the island, Sea creatures)?
Answer: _pending_

**R2-Q4 What makes a Flaumish trade city recognisable (B5, B8)** (multi-select). Options given: (recommended) a tall belfry over a big market square; a huge cloth hall (wool and cloth as the trade that grew from the sheep); canals through the centre lined with Goblin merchant-prince mansions, barges and wooden cranes on the quays; (others) a harbour with sea-going ships; thick city walls with gates and moats; windmills on the dikes around the city.
Answer: _pending_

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

## Contradictions with earlier answers

- The "Talking NPCs: decision pending" line above is superseded by *Round 1b answers* (crowds + a few talkers), same day.
- Codex P2.3 vs. the Ruins answer: already fixed in the Codex (P2.3 rewritten 2026-12-09).
- Medieval Flanders has no mountains; the brief and map do (T5): not a contradiction, Flauma is *modelled on* Flanders, not a copy. Resolved by R2-Q1.

## For architect (technical, never asked to the user)

- **A1** A region the size of Flanders (~13,500 km²) against "one HTML file per region, few km across": slicing, streaming, what is walkable vs. backdrop.
- **A2** Hardware floor: 2020 MacBook M1, smooth, no long loads, no stutter; retune the frame budget.
- **A3** Crowds: hundreds of people with daily routines, credible from ~20 m.
- **A4** A few walk-up NPCs with text-box dialogue (no face close-ups): UI, interaction, how dialogue is stored.
- **A5** Day-night cycle and per-area dynamic weather engine (Codex PL2–PL3); Flauma's weather states come from B7.
- **A6** Whether tunnels are walkable inside, once B4 is decided.
- **A7** Water everywhere: canals, rivers, dikes, a sea and a great lake in one region.

## Flags for the World Codex (not settled here)

- ~~**F1** close-up or interactive people need a Codex ticket~~ closed 2026-12-09: crowds at ~20 m and a few text-box talkers fit P5.2.
- ~~**F2** Flora and fauna chapter not started~~ closed 2026-12-09: per region (FF1.1).
- ~~**F3** Ruins must be decided before cities~~ closed 2026-12-09: cities are not built on Ruins (P2.3).
- **F4** Flauma at Flanders scale (~13,500 km²) fixes the scale of the whole continent map (the other regions, the great lakes, the distances between them). Needs a World Codex ticket (Geography and climate).
- **F5** Sheep herding to trade, and Human-Goblin rule of the trade towns, may belong in Codex History and Races and cultures (RC4) if they reach beyond Flauma.

## Requirements

Not written yet: written once every branch in scope is decided or parked.

## Round 2 answers (user, 2026-12-09)
- **Mountains**: a rugged coastal range along the sea, as on the map; the flat reclaimed lowland lies behind it and slopes east to the great lake.
- **Wonder**: the great dwarven road tunnel (50 m high, dwarf statues splitting the road) through the coastal range, the great route out of the lowland. The Goblin ore tunnels are smaller and abandoned.
- **Peoples**: Humans and Goblins run the trade towns; **Dwarves live as a minority in the cities** (no mountain halls).
- **Cities**, in the user's words: "there are many harbours and canals. the cities are cobblestone cities with beautiful goblin mansions, however many other parts of their cities are still predominantly wooden structures. the cities are often not walled." Plus a **huge cloth hall** and **canals lined with Goblin mansions**. No belfry chosen.

## Round 3 answers (user, 2026-12-09)
- **Swamp**: mostly reclaimed polders; wild marsh and reed beds remain in patches and along the great lake, still grazed by sheep (salt marsh).
- **Weather must make meteorological sense** (user, important). Chosen model: **trapped basin** (like the Po Valley). Flauma is a low, flat basin at or near sea level between the coastal range (west) and the great inland lake (east). Swampy because it lies low: poor drainage, slow rivers from the mountains spreading and silting, high water table, little evaporation. The range blocks the westerlies, so cold damp air pools in the basin under a temperature inversion, fed by moisture from the lake and rivers. Result: **misty mornings, long low grey skies with drizzle, hard winters with frozen canals**. Sea storms mostly break on the seaward side of the range and only push through passes.
- **Countryside**: sheep flocks and shepherds; fields of grain and flax; windmills on the dikes; wooden villages along canals with barge traffic.
- **Unease**: the abandoned Goblin tunnels in the coastal mountains.

## Round 4 answers (user, 2026-12-09)
- **No Ruins of the Old Peoples** in Flauma. User's history, in their words: "this was always a swampy land, hard to live in. goblins used to live in the mountains and humans lived in small towns where they attended to their flock of sheep. trade picked up when goblins left their old tunnels and used their riches in wool trade. the real 'ruins' are the old dwarven halls that used to be great, magnificent where an ancient strong metal was sourced and dragons lived who provided the fire to forge this metal. when that supply dried up, they left and went to other parts of this world. some dwarves still remain but the old halls are for a large part abandoned. that is why many dwarves now work as smiths in the bustling cities of flauma".
  - Consequence: the coastal range holds **great abandoned dwarven halls** (once a source of an ancient strong metal, forged with dragon fire). This refines round 2: no *living* mountain halls; few Dwarves remain there; most work as **smiths** in the cities.
  - Dragons lived here in the past; none now (implied; confirm when creatures come up).
- **Walk-up NPCs talk about**: daily life and trade; rumours and lore; and they **trade** (buy/sell simple goods).
- **Fauna besides sheep**: water birds (herons, storks, geese, gulls); farm and draft animals (barge and cart horses, cows, dogs, pigs); wild marsh life (frogs, otters, deer).
- **City names and capital**: requirements-analyst proposes Flemish-sounding names and a capital, marked **proposal**.
