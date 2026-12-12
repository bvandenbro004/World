# Flauma: requirements

Owner: `requirements-analyst`. Author: the user. Branch: `region/flauma`. Jira epic: **WORLD-13** (created 2026-12-09 after the user approved the draft); stories WORLD-14 … WORLD-25.

Status: **interview closed** (2026-12-09): rounds 1–4 answered; everything still open is parked as *decide later* or *For architect*. Requirements written; Jira draft approved and created (WORLD-13 … WORLD-25).

**Interview rule (user, 2026-12-09):** the user is asked **only about content**: what Flauma is (places, peoples, history, economy, mood, weather, what can be seen and done). Scope, slicing, build size, files, engine and detail levels are decided by the master and the `architect`; they are never asked. Technical points that come up are listed under *For architect* below.

## Brief (user, 2026-12-04, verbatim)

> "this is an area in my world that we will be working on here, there are many cities, mountains, tunnels, and a lot of farmland. i want a lot of npc in the world and dynamic weather and everything"

## Already fixed by the World Codex (not asked again)

- **Place**: Flauma is the swampy, misty region on the west coast, east of the sea and west of the western **inland sea** (salt water, like the Mediterranean; GC4.1 as changed 2026-12-09). The island with **The Silent Lake** and the Gnome forest lies north of Flauma and is not Flauma (RC3.1).
- **Climate**: wet and misty, rain and wind from the west; swamps with misty mornings (GC2.2, PL4.1). Four seasons; snow in the mountains (GC3). Flauma is a **trapped basin** (GC2.2a, user, 2026-12-09): misty mornings, long low grey skies with drizzle, hard winters; sea storms break on the seaward side of the coastal range.
- **Light and weather**: real day-night cycle (PL2); dynamic weather that depends on the area (PL3); golden afternoon as signature light (PL5). "Dynamic weather" from the brief is therefore canon; *which* weather Flauma has is open (B7).
- **Look**: push-photoreal, natural colour, no visible magic, real-world forms, fantasy only in scale (DL1–DL3, PL1).
- **Pillars**: Vastness wins conflicts (P1); everything old and worn (P2.1–2.2); at least one **Wonder**, mostly built (P3); unease at the edges (P4); every settlement reached is a **Haven**, people everywhere (P5); no theme-park density (A.2).
- **Peoples**: **Goblin tunnels**, old abandoned ore tunnels inside Flauma's mountains (AR8.1, RC4.1). Goblins live mainly in Flauma's trade cities and towns, the wealthy in **Merchant-prince mansions** (AR8.2, RC4.2–3). **Humans** build Havens with a Flauma variant (AR4.1). **Dwarves** build in Flauma in a local variant (AR1.1): decided in round 2/4 (great abandoned halls; today a minority, mostly smiths in the cities).
- **Ruins** (P2.3 as changed 2026-12-09): Ruins of the Old Peoples exist in some regions only; settlements are **not** built on them. Flauma has **none** (round 4).
- **Flora and fauna** (FF1.1, 2026-12-09): decided per region, in `world/regions/flauma.md`.

## Map reading (proposal, to confirm with the user)

From `world/map.webp` (north up): the "Flauma" label sits on the west coast, south of the Silent Lake island, west of the inland sea. A chain of about seven mountain marks runs north-south along the sea coast, in the west and south-west of Flauma. Two long lines run from the mountains east toward the inland sea (rivers or roads: unknown). The southern edge is not drawn clearly. All **proposal** until confirmed (B12).

## Tensions

- **T1 NPCs vs. "people at a distance"**: **resolved 2026-12-09**: crowds credible from ~20 m plus a few people the player can walk up to for text-box dialogue; no face close-ups (round 1b). P5.2 allows this; the talkers are an engine matter (*For architect*).
- **T2 Swamp vs. farmland**: **resolved 2026-12-09**: Flauma was a big swamp; it is now dikes, many waterways and reclaimed land (user's picture). Wild swamp left over: decided in round 3 (B2). **Revisited 2026-12-10 by the user**: the land is mostly wild (swamp, marsh, dense forest); farmland lies in small crooked islands around cities, villages and dikes (see *WORLD-14 spec decisions (user, 2026-12-10)*).
- **T3 "Many cities" vs. build size**: **closed for the interview**: decided by master: the whole region, Flanders scale; slicing is the architect's job.
- **T4 "and everything"**: pinned down through the content branches below and the must / should / could list.
- **T5 Mountains and tunnels vs. a Flanders model** (new): medieval Flanders is flat, but the brief and the map have mountains and tunnels. **Resolved** in round 2: a coastal range along the sea, with the great dwarven tunnel.
- **T6 Flanders scale vs. the map** (new): Flauma as large as Flanders (~13,500 km²) sets a scale for the whole continent map. World-level → flag F4.

## Decision tree

| # | Branch | Status | Notes |
|---|---|---|---|
| B1 | Size and extent of Flauma | **decided** 2026-12-09: whole region, as large as modern Flanders (~13,500 km²), modelled on medieval Flanders | slicing: *For architect* A1 |
| B2 | Land character | **decided** 2026-12-09 (picture, round 3): low flat basin, mostly reclaimed polders, dikes, many waterways; wild marsh and reed beds in patches and along the inland sea, grazed by sheep | seaward coast type: *decide later* |
| B3 | Mountains | **decided** round 2: rugged coastal range along the sea, as on the map; lowland behind it slopes east to the inland sea | height, snow line: *decide later* (snow in winter from GC3.2) |
| B4 | Tunnels and Wonder | **decided** round 2: Wonder = great dwarven road tunnel (50 m high, dwarf statues splitting the road) through the coastal range; Goblin ore tunnels smaller, abandoned | where the tunnel leads: *decide later*; walkable inside: *For architect* A6 |
| B5 | Cities: look | **decided** round 2: cobblestone cores, Goblin mansions on canals, large wooden quarters, often unwalled, many harbours and canals, a huge cloth hall; no belfry | |
| B5b | Cities: names, roles, rule | **decided** round 5: seven named free cities, no capital; the Goblin **Key Holder** rules from Macalin (see *City names (user)*) | positions on the map, smaller towns: *decide later* |
| B6 | People / NPCs | **decided**: crowds with daily routines credible from ~20 m; a few walk-up talkers (text box: daily life and trade, rumours and lore) who also trade simple goods; no face close-ups; no free AI conversation | who the talkers are, goods, currency: *decide later*; systems: *For architect* A3, A4, A8 |
| B7 | Weather, seasons, light | **decided** round 3 + GC2.2a: trapped basin, misty mornings, low grey skies with drizzle, hard winters with frozen canals, storms break seaward | how often clear golden afternoons: *decide later* |
| B8 | Farmland and economy | **decided** round 3/4: sheep and shepherds; grain and flax; ~~windmills on dikes~~ (superseded 2026-12-10: no windmills; dwarven pump-houses in the west, Goblin water-wheels in the east, see *Mills replaced*); wooden canal villages with barges; wool and cloth trade | other trade goods: *decide later* |
| B9 | Unease | **decided** round 3: the abandoned Goblin tunnels in the coastal mountains | the abandoned dwarven halls likely share it (**proposal**) |
| B10 | Plants and creatures | fauna **decided** round 4 (sheep, water birds, farm and draft animals, marsh life); plants beyond crops and reeds: *decide later* | dragons only in the past |
| B11 | Sound | **parked**: *decide later* (proposal in R-23) | Codex Sound not started |
| B12 | Map: boundaries, rivers vs. roads, what is seen from Flauma | **parked**: *decide later* | |
| B13 | What the player does, where they start | **partly decided**: walk, talk, trade; start point, riding, boats: *decide later* | |
| B14 | Peoples | **decided** round 2/4: Humans and Goblins run the trade towns; Dwarves a minority, mostly smiths in the cities; few remain in the old halls | other peoples: none named |
| B15 | Ruins of the Old Peoples | **decided** round 4: none in Flauma; the abandoned dwarven halls are Flauma's "ruins" | |
| B16 | History | **decided** round 4 (user's account) | world-level parts → Codex follow-ups C1–C4 |

## Interview log

### Round 1 (asked 2026-12-04, answered 2026-12-09)

**R1-Q1 Scope of the first build (B1).** Withdrawn from the user (interview rule). **Decided by master** 2026-12-09: the whole region at Flanders scale; slicing is the architect's.

**R1-Q2 NPCs (B6).** Answered: crowds plus a few talkers (see *Round 1b answers*). Close to option (a) plus a few dialogue NPCs; no Codex ticket needed for close-up crowds (F1 closed).

**R1-Q3 Swamp and farmland (B2).** Answered through the user's picture: dikes, many waterways, reclaimed land (option (a) in substance).

**R1-Q4 Tunnels and the Wonder (B4).** Not answered; asked again as content in round 2 (Q2). The "walk inside or only see the mouth" follow-up is dropped (build question, *For architect*).

### Round 2 (asked 2026-12-09; answered 2026-12-09, see *Round 2 answers* below)

**R2-Q1 Mountains (B3, T5).** Options given: (a, recommended) a rugged range along the sea coast, as on the map: the flat reclaimed lowland lies behind it and slopes east to the great lake, so ships trade on the rivers and the great lake; (b) the mountains are a border range on Flauma's southern edge, and the sea coast is open, flat, with dunes and sea dikes; (c) a lone range rising out of the flat land inside Flauma.
Answer: option (a).

**R2-Q2 Tunnels and the Wonder (B4).** Options given: (a, recommended) the user's own example: a dwarven road tunnel 50 m high through the mountains, statues of dwarves splitting the road, the great route between the lowland and the far side; the Goblin ore tunnels are smaller and abandoned; (b) the Wonder is a colossal dwarven-built sea dike and sluice gate holding back the water; the tunnels are only the abandoned Goblin ore tunnels; (c) the user names another Wonder.
Answer: option (a).

**R2-Q3 Who else lives in Flauma (B14).** Options given: (a, recommended) Dwarves live in the mountains, in carved halls with a dwarven town in front of a mountain gate, and trade stone and ore with the lowland cities; (b) Dwarves live only as a minority in the trade cities (stonemasons, dike builders), with no mountain halls; (c) both. Follow-up: any other peoples in Flauma (Elves, Gnomes from the island, Sea creatures)?
Answer: option (b), refined in round 4 (great abandoned halls, Dwarves now mostly smiths in the cities). No other peoples named.

**R2-Q4 What makes a Flaumish trade city recognisable (B5, B8)** (multi-select). Options given: (recommended) a tall belfry over a big market square; a huge cloth hall (wool and cloth as the trade that grew from the sheep); canals through the centre lined with Goblin merchant-prince mansions, barges and wooden cranes on the quays; (others) a harbour with sea-going ships; thick city walls with gates and moats; windmills on the dikes around the city.
Answer: cloth hall and canals with Goblin mansions; harbours; not walled; no belfry; plus the user's own words on cobblestone cores and wooden quarters.

### Rounds 3 and 4 (2026-12-09)
Asked by the master; answers recorded in *Round 3 answers* and *Round 4 answers* at the end of this file. Interview closed after round 4.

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
- Round 2 said Dwarves live in the cities with "no mountain halls"; round 4 adds great **abandoned** dwarven halls in the range where a few Dwarves remain. Read together: no living dwarven cities in the mountains; the halls are mostly abandoned. Round 4 wins where they differ.
- Round 3 names the Goblin tunnels as the place of unease; round 4 calls the abandoned dwarven halls Flauma's "ruins". Both are kept; the halls as a second uneasy place is a **proposal**.
- Codex AR2.1 ("Dwarves truly live inside mountains") vs. Flauma's Dwarves living as smiths in cities: allowed by AR1.1 (local variants) and AR2.2, but the reason (the halls ran dry, Dwarves left) is new lore → Codex follow-up C2.
- Codex PL5 (golden afternoon as signature light) vs. a basin of long grey days: not a contradiction (PL5.2: a moment, not a state), but key viewpoints need clear afternoons to happen; how often is *decide later*.
- The brief's "many cities" vs. Codex P5.1 ("settlements may be few and far between") and A.2 (no theme-park density): P5.1 says *may*; Flauma is the dense, urban exception, with polders between cities as the quiet stretches. Flag for `loremaster` to confirm. → **Resolved** 2026-12-09: Codex P5.1a makes Flauma the dense exception.

## For architect (technical, never asked to the user)

- **A1** A region the size of Flanders (~13,500 km²) against "one HTML file per region, few km across": slicing, streaming, what is walkable vs. backdrop.
- **A2** Hardware floor: 2020 MacBook M1, smooth, no long loads, no stutter; retune the frame budget.
- **A3** Crowds: hundreds of people with daily routines, credible from ~20 m.
- **A4** A few walk-up NPCs with text-box dialogue (no face close-ups): UI, interaction, how dialogue is stored.
- **A5** Day-night cycle and per-area dynamic weather engine (Codex PL2–PL3); Flauma's weather states come from B7.
- **A6** Whether tunnels are walkable inside, once B4 is decided.
- **A7** Water everywhere: canals, rivers, dikes, a sea and an inland sea in one region.
- **A8** Simple trade with walk-up NPCs: buy/sell, what the player carries, how goods and money are shown.
- **A9** Seasons in the engine: frozen canals and snow on the range in winter; how the season cycle relates to the day-night cycle.
- **A10** Interiors: the great tunnel, the abandoned dwarven halls and Goblin tunnels (walkable inside or seen from the mouth).
- **A11** Many cities of ~30,000 people each across the region: which are walkable up close, which are distant silhouettes; crowd counts per city.
- **A12** Animals and birds at scale: sheep flocks, bird flocks over the polders, draft animals with carts and barges.
- **A13** Procedural sound for polders, cities, smithies and tunnels (Web Audio synthesis).
- **A14** Engine tasks to list in Jira (not stories): large-world terrain and streaming; water and canals; day-night, weather and seasons; crowd simulation; NPC dialogue and trade UI; interiors; animal and bird instancing; audio; M1 frame budget and loading.

## Flags for the World Codex (not settled here)

- ~~**F1** close-up or interactive people need a Codex ticket~~ closed 2026-12-09: crowds at ~20 m and a few text-box talkers fit P5.2.
- ~~**F2** Flora and fauna chapter not started~~ closed 2026-12-09: per region (FF1.1).
- ~~**F3** Ruins must be decided before cities~~ closed 2026-12-09: cities are not built on Ruins (P2.3).
- **F4** Flauma at Flanders scale (~13,500 km²) fixes the scale of the whole continent map (the other regions, the great lakes and the inland sea, the distances between them). Needs a World Codex ticket (Geography and climate).
- **F5** Sheep herding to trade, and Human-Goblin rule of the trade towns, may belong in Codex History and Races and cultures (RC4) if they reach beyond Flauma. → folded into C1, C5.

### Codex follow-ups (new World Codex tickets, not settled here)
- **C1 History: Flauma's past** → written into Codex History H1 (loremaster, 2026-12-09); continent-level parts still open there. (user, round 4): always a swampy land, hard to live in; Goblins lived in the mountains, Humans in small shepherd towns; trade picked up when Goblins left their old tunnels and put their riches into the wool trade. Which parts are continent history (Codex History) and which stay in the region file.
- **C2 Races and cultures / Architecture: the Dwarves of Flauma** → written into Codex RC5 and AR2.3 (2026-12-09); where they went is still open. (user, round 4): great dwarven halls in Flauma's range, once magnificent; when the metal ran out, Dwarves left for other parts of the world; a few remain; many now work as smiths in Flauma's cities. Where did they go? Touches AR2.1/AR2.2.
- **C3 Dragons in the past** (user, round 4): dragons once lived in Flauma's mountains and gave the fire to forge the metal; none there now (implied; to confirm). Do dragons exist anywhere today? Is there a link to the **Dragon mountains**? Creatures follow real anatomy? (open DL proposal). Codex History + Flora and fauna overview.
- **C4 The ancient strong metal**: its name, what it is, why it ran out; it must not show as visible magic (DL3). Codex History / Magic.
- **C5 Goblins** (RC4) → Flauma part written as Codex RC4.4 (2026-12-09); whether it holds beyond Flauma is open: riches from the old tunnels funded the wool trade; Goblins and Humans jointly run the trade towns. Update RC4 if the user confirms it holds beyond Flauma.
- **C6 Map scale** (= F4): Flauma ~13,500 km² sets the continent's scale.
- **C7 Glossary** → done 2026-12-09 (city names, Free city, Key Holder, Inland sea, Polder, Cloth hall, Dwarven halls (Flauma), Great dwarven tunnel, Dragons); the metal's name once given.
- ~~**C8 Pillar P5.1 / A.2 and a dense urban region**~~ resolved 2026-12-09: Codex P5.1a.
- **C9 The Key Holder and the free cities** → Flauma part written as Codex RC4.5 and glossary (2026-12-09) (round 5): a Goblin leader with wealth and a private army over independent, quarrelling free cities. Races and cultures (RC4, Goblins) / History if it reaches beyond Flauma.

## Requirements

Written 2026-12-09 from rounds 1–4 and the Codex. **Must** = the epic is not done without it; **should** = expected, may slip to a follow-up; **could** = nice to have. "(proposal)" marks anything the user did not say.

### Scope
The whole region of Flauma, modelled on medieval Flanders and as large as modern Flanders (~13,500 km²): the low reclaimed basin between the coastal range and the western **inland sea**, its free trade cities and villages, the coastal range with the great dwarven tunnel, the abandoned dwarven halls and Goblin tunnels, its people, animals, weather, seasons and sound. How it is sliced, streamed and built is for the master and `architect` (A1–A14).

### Out of scope
- The island with **The Silent Lake** and the Gnomes (its own region; may be visible from Flauma, *decide later*).
- Ruins of the Old Peoples (none in Flauma).
- Living dwarven cities in the mountains; dragons today.
- Face close-ups; free AI-written conversation.
- Quests, combat, owning property (proposal: not asked; the user named only walking, talking and simple trade).

### Land and water
- **R-1 (must)** Flauma is a low, flat basin at or near sea level between a rugged coastal range in the west and the western **inland sea** (salt water) in the east; the land slopes gently east to its shore. Positions follow `world/map.webp`.
- ~~**R-2 (must)** Most of the basin is reclaimed polder: flat fields cut by ditches and canals, held by dikes, with many waterways and slow, silting rivers coming down from the range.~~ superseded 2026-12-10 by the user (see *WORLD-14 spec decisions (user, 2026-12-10)*):
- **R-2 (must)** Most of the basin is **wild, untouched land**: swamp, marsh, reed, wet woodland and dense forest, with slow, silting rivers coming down from the range. **Farmland** lies in clusters of small, irregular, crooked fields with winding ditches, as islands of cultivation around the cities, villages and dikes; never a grid to the horizon, never long straight strips. Dikes and canals are local and irregular.
- **R-3 (must)** Wild marsh and reed beds remain in patches and along the inland sea shore, grazed by sheep (salt marsh).
- ~~**R-4 (must)** Countryside: sheep flocks with shepherds; fields of grain and flax; windmills on the dikes (2026-12-10: and on the farm islands; post mills and drainage mills, user accepted P14-3); wooden villages along canals with barge traffic.~~ superseded 2026-12-10 by the user (no windmills; see *Mills replaced (user, 2026-12-10)*):
- **R-4 (must)** Countryside: sheep flocks with shepherds; fields of grain and flax; **no windmills**: the farm islands grind their grain and drain their fields with **old dwarven pump-houses** in the west, near the mountains (now driven by oxen or horses inside the tower; the dwarven metal that once drove them was stolen over time and none is left, user 2026-12-10), and **Goblin water-wheels and lifting screws** in the low east and along the sea; wooden villages along canals with barge traffic.

### Mountains, Wonder, unease
- **R-5 (must)** A rugged coastal range runs along the sea, as on the map, rising sharply out of the flat basin; snow on its high parts in winter (GC3.2). Height and snow line: *decide later*.
- **R-6 (must)** **Wonder**: the great dwarven road tunnel through the coastal range, about 50 m high, with statues of Dwarves splitting the road; the great route out of the lowland. Carved, worn stone at fantasy scale, real form (DL2).
- **R-7 (must)** Great abandoned **dwarven halls** in the range, once magnificent, where an ancient strong metal was mined and forged with dragon fire; now largely empty, a few Dwarves remain. They are Flauma's "ruins" (deep age).
- **R-8 (must)** Abandoned **Goblin tunnels** in the coastal mountains: smaller, old ore tunnels; the place of **unease** (old, dark, watched; danger felt, not seen; P4).
- **R-9 (should, proposal)** The abandoned dwarven halls share that unease: empty, echoing, too big for the few who remain.

### Cities and villages
- **R-10 (must)** Many large **free cities** (~30,000 inhabitants each), run by Humans and Goblins, plus wooden villages along the canals; Flauma is the continent's densely settled trade heartland (P5.1a), with quiet polder stretches between cities. Each city reached is a busy, warm **Haven** (P5.1). Seven are named (round 5): **Ruggia**, **Gwandul**, **Macalin**, **Danverp**, **Scluiys**, **Riychsel**, **Duergate** (see *City names (user)*). Positions: *decide later*.
- **R-10a (must)** There is **no capital**. The free cities keep much independent power and often fight each other over riches. Flauma's one leader is the **Key Holder**, a Goblin whose power rests on his wealth and private army; his seat is **Macalin**.
- **R-11 (must)** A Flaumish trade city: a **cobblestone core**; beautiful Goblin **Merchant-prince mansions** lining the canals (AR8.2); large quarters still mostly **wooden**; **canals** and **harbours** with barges and ships; a **huge cloth hall** for the wool and cloth trade; **usually no city wall**; no belfry.
- **R-12 (must)** Dwarves live in the cities as a minority, mostly as **smiths**; smithies with forge smoke are part of the cityscape.
- **R-13 (must)** Each named city has its own role and character (round 5): Ruggia the richest with the most trade, Gwandul wool-making, Macalin the Key Holder's seat, Danverp the largest port (on the inland sea: **proposal**), Scluiys a port, Riychsel linen, Duergate at the dwarven gates. How each looks different: **proposal** for `world-designer`.
- **R-14 (must)** Everything is old and lived-in: worn, patched, centuries old (P2.1–2.2); nothing new or shiny.

### People
- **R-15 (must)** Hundreds of people with **daily routines** (to the fields and quays at dawn, market at midday, home at dusk), plus carts and barges moving; credible from about 20 m; no face close-ups.
- **R-16 (must)** A few **walk-up NPCs**: the player walks up to them and gets dialogue in a **text box** about daily life and trade, and rumours and lore. Written dialogue, no free AI conversation.
- **R-17 (must)** Some walk-up NPCs **trade**: the player can buy and sell simple goods. Goods, prices and currency: *decide later* (proposal: wool, cloth, flax, bread, smithed tools).

### Weather, light, seasons
- **R-18 (must)** Weather makes meteorological sense as a **trapped basin** (GC2.2a): misty mornings, long low grey skies with drizzle, hard winters; sea storms break on the seaward side of the range and only push through passes.
- **R-19 (must)** Real day-night cycle and dynamic weather (PL2, PL3); **four seasons** visible, with **frozen canals** and snow on the range in winter.
- **R-20 (should)** Clear **golden afternoons** still happen, so key viewpoints can be shown in the signature light (PL5). How often: *decide later*.

### Animals and plants
- **R-21 (must)** Sheep everywhere in the countryside and on the salt marsh.
- **R-22 (must)** Water birds (herons, storks, geese, gulls); farm and draft animals (barge and cart horses, cows, dogs, pigs); wild marsh life (frogs, otters, deer).
- ~~**R-23 (should, proposal)** Plants beyond grain, flax and reeds follow real lowland botany, e.g. pollard willows along ditches, alders and poplars along canals; *decide later* with the user.~~ partly decided 2026-12-10:
- **R-23 (must)** Trees: **pollard willows, poplars and alders** (user accepted P14-10, 2026-12-10) and **dense forest** (user, 2026-12-10): wet alder carr in the low ground, and woods on the higher ground (oak and beech there are a **proposal**). Other plants beyond grain, flax and reeds still follow real lowland botany as a **proposal**, *decide later*.

### Sound
- **R-24 (should, proposal)** Region sound: wind in the reeds, water birds, sheep and their bells, ~~creaking windmill sails~~ (no windmills, 2026-12-10) ~~the deep slow grind of dwarven gears~~ (no metal left, 2026-12-10) the creak of timber gearing, hooves and a driver's call, and falling water at the pump-houses, creaking and splashing Goblin water-wheels, barges and cart wheels on cobbles, market bustle, smith hammers; silence and dripping water in the tunnels. *Decide later* with the user.

### Look and performance
- **R-25 (must)** Codex look: push-photoreal, natural colour, no visible magic, real-world forms (DL1–DL3, PL1); Vastness wins conflicts (P1): long views over the flat polders to the range and the inland sea, big skies.
- **R-26 (must)** Runs **smoothly on a 2020 MacBook M1** and newer: no long loads, no stutter ("smooth, no waiting").

### Parked: decide later (content)
City positions and smaller towns; how the cities' rivalry shows (proposal: none visible beyond the Key Holder's soldiers); where the great tunnel leads; the seaward coast; range height and snow line; how often clear golden afternoons come; plants; sound; goods and currency; who the walk-up NPCs are; the player's start point and whether they ride or take barges; rivers vs. roads on the map; whether the Silent Lake island is visible.

## City names (proposal, 2026-12-09), withdrawn
~~Lakenburg (capital), Meerhaven, Westerzande, Smeedwerve, Guldersluis, Vlaskerke, Moervoorde, Rietmonde~~ withdrawn 2026-12-09 by the user, who named the cities in round 5 (see *City names (user, 2026-12-09), binding* at the end of this file).

## Jira (approved by the user 2026-12-09; created as WORLD-13 … WORLD-25)

### Epic: Flauma (WORLD-13)
**Vision.** Flauma is a vast, misty lowland in the west, modelled on medieval Flanders and as large as modern Flanders: reclaimed polders cut by canals and dikes, windmills and sheep (2026-12-10: the lowland is now mostly wild with farm islands, and has no windmills; see the decisions at the end of this file), busy, unwalled free cities of cobblestone and wood (Ruggia, Gwandul, Macalin, Danverp, Scluiys, Riychsel, Duergate), run by Humans and Goblins, where Goblin merchant-princes build mansions on the canals and Dwarves work as smiths. There is no capital: the cities keep their own power and quarrel over riches, under a Goblin leader, the Key Holder, who rules from Macalin by wealth and a private army. East lies the shore of the inland sea. Behind it rises a rugged coastal range, pierced by the great dwarven tunnel and hollowed by abandoned dwarven halls and Goblin tunnels. A trapped-basin climate gives misty mornings, grey drizzle and hard winters with frozen canals.
**Links:** `world/requirements/flauma.md`, `world/regions/flauma.md` (to be written by `world-designer`).
**Scope / out of scope:** as in *Requirements*. Labels: `flauma`.

### Stories (in build order)
Every story ends with the AC "Runs smoothly on a 2020 MacBook M1: no long load, no stutter" (R-26, replaces the template's 60 fps / phone line) and "Everything looks old and worn; no visible magic" (R-14, R-25). These two are not counted below.

1. **Flauma: polder lowland under a big sky** (WORLD-14) (`terrain`, `water`, `vegetation`). Flat reclaimed fields, ditches, canals, dikes, ~~windmills~~ (none, user 2026-12-10), grain and flax, reed patches. Refs R-1–R-4, R-25. AC (4):
   - [ ] From a dike I see flat fields cut by straight ditches and canals to the horizon, with the sky filling most of the view.
   - [ ] ~~Walking along a dike I pass windmills whose sails turn, with grain and flax fields on either side.~~ (superseded 2026-12-10: no windmills; new wording proposed in *WORLD-14 spec decisions* and *Mills replaced*)
   - [ ] I find patches of reed beds and marsh among the polders, and a wide band of them along the inland sea shore.
   - [ ] Rivers from the range wander slowly across the basin toward the inland sea.
2. **Flauma: the coastal range behind the polders** (WORLD-15) (`terrain`). Rugged range rising sharply out of the flat basin along the sea. Refs R-5, R-25. AC (3):
   - [ ] From the middle of the polders the range closes the western horizon.
   - [ ] Walking west, the flat land ends abruptly in rugged foothills and steep rock.
   - [ ] From a pass I see the sea on one side and the flat basin on the other.
3. **Flauma: misty mornings and grey days in the basin** (WORLD-16) (`sky`). Day-night cycle and trapped-basin weather. Refs R-18–R-20. AC (5):
   - [ ] At dawn, mist lies over the fields and canals and lifts as the morning goes on.
   - [ ] Over a day the weather changes on its own: low grey cloud, drizzle, sometimes a clear spell.
   - [ ] Sometimes the afternoon clears into golden light over the polders.
   - [ ] Standing on a pass in a storm, the seaward side is wild while the basin stays grey and calm.
   - [ ] The sun rises, crosses the sky and sets; nights are dark with lit windows in towns.
4. **Flauma: Ruggia, the richest free city** (WORLD-17) (`set-piece`). One city up close: the biggest and richest free city, with the most trade: cobblestone core, cloth hall, canals lined with Goblin mansions, harbour, wooden quarters, smithies, no wall. Refs R-10, R-11–R-14. AC (7):
   - [ ] Walking in from the polders I enter the city without passing a wall.
   - [ ] The outer quarters are mostly wooden houses; the core is cobblestone.
   - [ ] A huge cloth hall stands over the central square and is visible from far outside the city.
   - [ ] Canals run through the centre, lined with tall, ornate Goblin mansions with warehouses below.
   - [ ] The harbour has quays, barges and ships.
   - [ ] I find a Dwarven smithy with forge smoke.
   - [ ] Its market, quays and mansions feel the busiest and richest of any city in Flauma.
5. **Flauma: the free cities and villages across the region** (WORLD-18) (`set-piece`). The other free cities (Gwandul, Macalin, Danverp, Scluiys, Riychsel, Duergate), each with its own role, and wooden canal villages between them. Refs R-4, R-10, R-10a, R-13. AC (4):
   - [ ] From a high point I see several cities on the plain, each recognisable by its silhouette.
   - [ ] Following a canal I pass wooden villages with barges moored.
   - [ ] Each city I reach has its own character (e.g. Danverp's great port on the inland sea, Gwandul's wool works, Riychsel's linen, Duergate at the dwarven gates).
   - [ ] Between cities there are long quiet stretches of polder.
6. **Flauma: the great dwarven tunnel** (WORLD-19) (`set-piece`). The Wonder, with Duergate at its lowland end. Refs R-6, R-13. AC (5):
   - [ ] From the polders I can see the tunnel's mouth in the range from far away.
   - [ ] At the mouth, the opening is about 50 m high and dwarfs everything around it.
   - [ ] Statues of Dwarves stand in the middle of the road and split it in two.
   - [ ] The stone is carved, old and worn, with no visible magic.
   - [ ] The city of Duergate stands at the tunnel's lowland end, at the dwarven gates.
7. **Flauma: people going about their day** (WORLD-20) (`creatures`). Crowds with daily routines, carts and barges. Refs R-15. AC (5):
   - [ ] In the morning I see people walk out to the fields and quays; at dusk they head home.
   - [ ] At midday the city square and market are crowded.
   - [ ] Carts move on the roads and barges on the canals.
   - [ ] Shepherds move with their flocks on the polders and the salt marsh.
   - [ ] From about 20 m away the people look believable; I never see a face close up.
8. **Flauma: sheep, birds and animals** (WORLD-21) (`creatures`). Refs R-21, R-22. AC (4):
   - [ ] Sheep graze in flocks on the polders and the salt marsh.
   - [ ] Herons and storks stand in the ditches; geese and gulls fly over.
   - [ ] Horses pull carts and barges; cows, pigs and dogs are around farms and villages.
   - [ ] In the marsh I come across frogs, otters or deer.
9. **Flauma: the abandoned dwarven halls and Goblin tunnels** (WORLD-22) (`set-piece`). Unease. Refs R-7–R-9. AC (4):
   - [ ] In the range I find the entrance to a great dwarven hall, once magnificent, now empty and worn.
   - [ ] I find smaller Goblin tunnel mouths, old ore tunnels long abandoned.
   - [ ] Near and inside them it feels old and watched, though nothing attacks me.
   - [ ] I may meet one of the few Dwarves who remain.
10. **Flauma: talking and trading with townsfolk** (WORLD-23) (`controls`). Walk-up NPCs with text-box dialogue and simple trade. Refs R-16, R-17. AC (4):
    - [ ] In a city I can walk up to some people and a text box opens with what they say.
    - [ ] They talk about daily life and trade, or tell rumours and lore of Flauma.
    - [ ] Some of them let me buy and sell simple goods.
    - [ ] Leaving them closes the text box and I walk on.
11. **Flauma: hard winters** (WORLD-24) (`sky`, `water`). Seasons, frozen canals, snow on the range. Refs R-19. AC (3):
    - [ ] In winter the canals and ditches freeze over.
    - [ ] Snow covers the high parts of the range.
    - [ ] The seasons change over time: fields, trees and light differ between summer and winter.
12. **Flauma: the sound of the lowland** (WORLD-25) (`audio`). Refs R-24 (content *decide later*). AC (3):
    - [ ] On the polders I hear wind in the reeds, birds, sheep and ~~windmill sails~~ the pump-houses and water-wheels (no windmills, 2026-12-10).
    - [ ] In a city I hear market bustle, wheels on cobbles and smith hammers.
    - [ ] In the tunnels it goes quiet, with dripping water and echoes.

### For architect (engine tasks, not stories)
See A1–A14: large-world terrain and streaming; water and canals; day-night, weather and seasons; crowd simulation; dialogue and trade UI; tunnel and hall interiors; animal and bird instancing; procedural audio; M1 frame budget and loading.

## Round 2 answers (user, 2026-12-09)
- **Mountains**: a rugged coastal range along the sea, as on the map; the flat reclaimed lowland lies behind it and slopes east to the great lake.
- **Wonder**: the great dwarven road tunnel (50 m high, dwarf statues splitting the road) through the coastal range, the great route out of the lowland. The Goblin ore tunnels are smaller and abandoned.
- **Peoples**: Humans and Goblins run the trade towns; **Dwarves live as a minority in the cities** (no mountain halls).
- **Cities**, in the user's words: "there are many harbours and canals. the cities are cobblestone cities with beautiful goblin mansions, however many other parts of their cities are still predominantly wooden structures. the cities are often not walled." Plus a **huge cloth hall** and **canals lined with Goblin mansions**. No belfry chosen.

## Round 3 answers (user, 2026-12-09)
- **Swamp**: mostly reclaimed polders; wild marsh and reed beds remain in patches and along the great lake, still grazed by sheep (salt marsh).
- **Weather must make meteorological sense** (user, important). Chosen model: **trapped basin** (like the Po Valley). Flauma is a low, flat basin at or near sea level between the coastal range (west) and the great inland lake (east). Swampy because it lies low: poor drainage, slow rivers from the mountains spreading and silting, high water table, little evaporation. The range blocks the westerlies, so cold damp air pools in the basin under a temperature inversion, fed by moisture from the lake and rivers. Result: **misty mornings, long low grey skies with drizzle, hard winters with frozen canals**. Sea storms mostly break on the seaward side of the range and only push through passes.
- **Countryside**: sheep flocks and shepherds; fields of grain and flax; ~~windmills on the dikes~~ (superseded by the user 2026-12-10: no windmills); wooden villages along canals with barge traffic.
- **Unease**: the abandoned Goblin tunnels in the coastal mountains.

## Round 4 answers (user, 2026-12-09)
- **No Ruins of the Old Peoples** in Flauma. User's history, in their words: "this was always a swampy land, hard to live in. goblins used to live in the mountains and humans lived in small towns where they attended to their flock of sheep. trade picked up when goblins left their old tunnels and used their riches in wool trade. the real 'ruins' are the old dwarven halls that used to be great, magnificent where an ancient strong metal was sourced and dragons lived who provided the fire to forge this metal. when that supply dried up, they left and went to other parts of this world. some dwarves still remain but the old halls are for a large part abandoned. that is why many dwarves now work as smiths in the bustling cities of flauma".
  - Consequence: the coastal range holds **great abandoned dwarven halls** (once a source of an ancient strong metal, forged with dragon fire). This refines round 2: no *living* mountain halls; few Dwarves remain there; most work as **smiths** in the cities.
  - Dragons lived here in the past; none now (implied; confirm when creatures come up).
- **Walk-up NPCs talk about**: daily life and trade; rumours and lore; and they **trade** (buy/sell simple goods).
- **Fauna besides sheep**: water birds (herons, storks, geese, gulls); farm and draft animals (barge and cart horses, cows, dogs, pigs); wild marsh life (frogs, otters, deer).
- **City names and capital**: requirements-analyst proposes Flemish-sounding names and a capital, marked **proposal**.

## Round 5 answers (user, 2026-12-09), binding
- **The "great lake" east of Flauma is an inland sea**, like the Mediterranean (salt water, sea-going ships). Read every "lake" in this file about it as "inland sea". Codex GC4.1 updated.
- **No capital.** Flauma's cities are **free cities** that often fight each other over riches. There is one leader, the **Key Holder**, a Goblin; his power rests on his wealth and private army, while the cities keep much independent power.
- **Cities**, each the counterpart of a real medieval Flemish city. Names must also work in English, derived from the real ones (like "Ganda" from Gent, "Portus"):
  - Brugge counterpart: the biggest and richest city, the most trade.
  - Gent counterpart: the wool-manufacturing city.
  - Mechelen counterpart: seat of the Key Holder.
  - Antwerp counterpart: the largest port city.
  - Sluis counterpart: a port city.
  - Lille counterpart: the linen city.
  - A city at the dwarven gates (the great tunnel), with no real-world counterpart.
- The earlier proposed names (Lakenburg etc.) are withdrawn.

## City names (user, 2026-12-09), binding
| City | Counterpart | Role |
|---|---|---|
| **Ruggia** | Brugge | biggest and richest free city, most trade |
| **Gwandul** | Gent | wool manufacturing |
| **Macalin** | Mechelen | seat of the Key Holder |
| **Danverp** | Antwerp | largest port ("on the inland sea": **proposal**, the user said only "the largest port city") |
| **Scluiys** | Sluis | port city |
| **Riychsel** | Lille | linen city |
| **Duergate** | (none) | city at the dwarven gates, the lowland end of the great tunnel |

Story "the capital trade city" becomes **Ruggia**. Density vs Codex pillars (few settlements): ~~**proposal**, to be confirmed~~ resolved 2026-12-09 by Codex P5.1a (Flauma is the densely settled exception).

## Answers on the Codex check (user, 2026-12-09)
- **Danverp**: at a river mouth on the inland sea (like Antwerp on the Scheldt).
- **Duergate**: mostly the remaining Dwarves; the last dwarven town of Flauma.
- **Dragons today**: left open for the Dragon mountains epic.
- **Map / where the basin is**: user asked for a sketch map of how we envision it before deciding.

## Map and experience answers (user, 2026-12-09)
- **Map**: the sketch `world/maps/flauma-sketch.png` (v2) is the agreed layout: coastal range along the west and south, polder basin up to the inland sea, Scluiys a port on the inland-sea coast right next to Ruggia (its outport, like Sluis for Brugge; v3), Danverp at a river mouth.
- **Size**: about **200 km north to south** (not 120 km). Architect: rescale (map scale, Codex C6).
- **Travel**: walk, ride a horse, take canal barges, and **map travel** between cities.
- **Time**: 48 real minutes per day, short seasons (~2 days each); a time/season chooser in the menu.
- **Water**: wade through ditches, swim slowly in canals, walk on ice in winter.
- **Map v4 (user, 2026-12-09)**: the abandoned **dwarven halls** lie in the western range (west of the basin); the **great tunnel** runs through the southern range, east of the halls' old v3 spot, and **Duergate** stands at its lowland (north) end. Where the tunnel leads south: decide later.
- **Map v5 (user, 2026-12-09)**: **Duergate stands at the dwarven halls** (western range), not at the tunnel. Ruggia moved further west; Scluiys lies east of Ruggia on the inland-sea coast. The great tunnel's lowland mouth has no city for now.
- **Map v9 accepted**; architect's ADRs 0001–0009 accepted (user, 2026-12-09).
- **Size settled (user, 2026-12-09)**: Flauma is ~200 km north–south (comparable to Flanders' 200+ km east–west); area ~25,000–30,000 km². The continent is massive: ~1,400 km wide (≈0.7 km per pixel of map.webp).

## WORLD-14 spec decisions (user, 2026-12-10), binding
Recorded by `world-designer` from the master's hand-off of the user's answers on the WORLD-14 proposals (P14-n, Q14-1).

The user's words, verbatim: "honestly, this is a non industrialized medieval fantasy world. there should mainly be non touched land with swamps, dense forests etc. not touched by human presence. so [no] straight strips because i do not believe this happened back then. i like the crookedness and lots of open untouched space."

- **The lowland is mostly wild**: swamp, marsh, reed, wet woodland and dense forest, untouched by people. Lots of open, untouched space.
- **Farmland** is clusters of small, irregular, crooked fields with winding ditches, sitting around the cities, villages and dikes as **islands of cultivation**, not a grid running to the horizon.
- **No long straight strips anywhere.** P14-2 (two field patterns, straight strips in the east) is **rejected**.
- Dikes and canals become **local and irregular**. P14-1 (levels) and P14-8 (field mix) are to be revised to fit (still proposals).
- ~~**P14-3 accepted**: both mill kinds (post mills grinding grain, drainage mills lifting water).~~ superseded later on 2026-12-10: **no windmills** (see *Mills replaced*).
- **P14-10 accepted**: pollard willows, poplars and alders. **Dense forest added** (user): wet alder carr, and woods on the higher ground. Species beyond willow, poplar and alder (oak, beech and others) are **proposal**.
- **Q14-1 answered**: the inland sea has a very small tide (accepted as designed, under 0.5 m).
- **Not decided yet**, kept as proposals and adjusted to fit: P14-4 (tracks), P14-5 (the four rivers), P14-6 (great fens), P14-7 (marsh bay), P14-9 (high summer in this build).

### Consequences (for the master, `requirements-analyst` and `loremaster`)
- **R-2** is rewritten above (old text struck through). **R-23** is partly decided. **R-3** still holds: wild marsh and reed beds along the inland sea shore and in patches, now inside a land that is wild almost everywhere.
- **Brief "a lot of farmland" and Codex P5.1a (Flauma is densely settled)**, reconciled as **proposal**: the seven free cities and their villages stay, and each city and village sits in its own farm island; together they still make a lot of farmland in absolute terms, but the **wild dominates between them**. Working share (proposal, region spec *Wild lowland and farm islands*): about 15–20 % of the lowland cultivated (city farm rings and village islands), about 75–80 % wild, the rest towns and open water. The phrase "quiet polder stretches between cities" in P5.1a and R-10 becomes "wild marsh and forest between cities".
- **WORLD-14 acceptance criteria** were written for a polder grid ("flat fields cut by straight ditches and canals to the horizon"). They no longer match the user's decision and need rewording before the user approves the spec. Proposed wording (for the master to put to the user and then update in Jira; `requirements-analyst` owns the text):
  1. From a low dike or rise I look out over wild marsh, reed, open water and wet woodland to the horizon, with the sky filling most of the view.
  2. ~~I walk onto a farm island: small, crooked fields of grain and flax with winding ditches and pollard willows, and a windmill whose sails turn.~~ (no windmills, 2026-12-10) I walk onto a farm island: small, crooked fields of grain and flax with winding ditches and pollard willows, and an old dwarven pump-house whose great gears turn slowly while water pours from its spout.
  6. (new, 2026-12-10) Down by the inland sea, a tall, crooked Goblin water-wheel turns in a creek.
  3. At the edge of the farmland a dense forest begins: alder carr in the wet ground, tall woods on the higher ground.
  4. Reed beds and salt marsh form a wide band along the inland sea shore.
  5. Rivers from the range wander slowly through the wild toward the inland sea.
  Story title, proposal: "Flauma: the wild lowland and its farm islands" (was "polder lowland under a big sky").
- **Codex follow-ups for `loremaster`** (not edited here): P5.1a wording ("quiet polder stretches" → wild land between cities); glossary **Polder** ("most of Flauma's basin" no longer true; polders are now local, diked parts of farm islands) and **Dike** (no canal or sea dikes as a system; local ring dikes, short river and harbour dikes); Flora and fauna overview (sheep "on the polders" → on the farm islands and salt marsh; add alder carr and the higher-ground woods; P2.4 "forests read as primeval" now applies to Flauma too).


### WORLD-14 proposals decided (user, 2026-12-10)
- P14-11 accepted: about 3/4 of the lowland wild (fen, marsh, forest), about 1/5 farm islands around villages and cities.
- P14-12 accepted: dense oak and beech woods on higher ground, undergrowth in the wet alder woods.
- P14-4 accepted: rutted dirt cart tracks; causeways across wet ground.
- P14-9 accepted: this build shows high summer (early July).

### Mills replaced (user, 2026-12-10), binding
Recorded by `world-designer` from the master's hand-off of the user's decision on WORLD-14. The user's choice: **"Both, by place."**

- **No windmills in WORLD-14** (user). This supersedes P14-3 (post mills and drainage mills, accepted earlier the same day), the round-3 answer "windmills on the dikes" and the old R-4 wording.
- **Old dwarven pump-houses** near the mountains, on the **western** farm islands (user): squat stone towers built long ago, with slow gears of the old dragon-forged metal (the ancient strong metal of H1.4) (~~gears of the metal~~: superseded later on 2026-12-10, the metal was stolen and none is left; oxen or horses drive them now, see *Pump-houses: animals, the stolen metal, silent houses*). They still work, but **no one can repair them, because the metal ran out** (user; H1.5).
- **Goblin water-wheels and lifting screws** in the **low east and along the sea** (user): tall, crooked wooden wheels that Goblins build and patch, driven by the creeks and the small tide.
- **Both do both jobs**: they grind grain and drain water (user).
- Everything beyond these lines (sizes, the dividing belt, how the pump-houses are driven, the look of the metal, who owns the wheels, which viewpoints show them) is **PROPOSAL P14-13 to P14-17**, in `world/regions/flauma.md` § *Pump-houses and water-wheels (WORLD-14)*.

**Consequences**
- **R-4** and **R-24** rewritten above (old text struck through).
- **WORLD-14 AC 2** (proposed wording, still to go to the user and Jira, owned by `requirements-analyst`): "I walk onto a farm island: small, crooked fields of grain and flax with winding ditches and pollard willows, and an old dwarven pump-house whose great gears turn slowly while water pours from its spout." **Proposed new AC 6**: "Down by the inland sea, a tall, crooked Goblin water-wheel turns in a creek." (Or fold it into AC 4.)
- **WORLD-38** (engine task "windmills only" in the build spec) becomes "pump-houses and water-wheels"; the master renames it in Jira.
- **WORLD-25** (sound) AC 1 reworded above.
- **For `architect`** (outside `world/`, not edited here): `docs/architecture/adr/0003-terrain-water-and-ground-cover.md` ("Windmills, farmsteads, bridges, sluices"), `docs/architecture/adr/0005-settlements-building-kit-and-city-generator.md` and `docs/architecture/overview.md` (audio zone beds) still name windmills; the WORLD-14 budget line for machines (build spec section K) needs a re-check for the gear, wheels and the small water effects at spout, weir and leat.
- **For `loremaster`** (Codex follow-ups, not edited here): (1) this is the first time the **ancient metal** appears on screen; its look (PROPOSAL P14-15: dark, unrusted, a dull sheen where worn) and whether "dragon-forged" is its usual epithet belong to the open history question C4; it must never show as visible magic (DL3). (2) **AR2.1** says Dwarves build mostly into the rock; free-standing stone pump-houses on the lowland islands are a Flauma variant (AR1.2, AR2.3) and should be added to AR2.3. (3) **Glossary**: *Windmill* (if it has an entry) and *Dike* no longer imply mills on dikes; candidate new entries *Pump-house* and *Goblin wheel*. (4) Flora and fauna overview line "sheep everywhere on the polders" was already flagged above.

### Forest method (user, 2026-12-10), binding
- **ADR 0010 accepted** (architect's forest approach): distant woods are drawn as a **solid canopy**; trees **near the camera and at the edges** of woods, clumps and rows are **individual** trees. The ADR file's status (`docs/architecture/adr/0010-trees-and-forests-solid-crowns-edge-trees-and-a-canopy-shell.md`) is to be set to *accepted* by `architect` or the master (outside `world/`).
- P14-4, P14-9, P14-11 and P14-12 accepted (recorded above, *WORLD-14 proposals decided*).

### Pump-houses: animals, the stolen metal, silent houses (user, 2026-12-10), binding
Recorded by `world-designer` from the master's hand-off of the user's answers on WORLD-14 proposals P14-14 to P14-17.

- **P14-14 changed** (user). In the user's words: "most of them are now powered by oxen or horses but they used to be powered by the powerful dwarven metal (unnamed) but that metal was stolen over time". So:
  - The pump-houses are **driven by oxen or horses walking a circle inside the tower** (user).
  - They **used to be driven by the dwarven metal**; that metal **was stolen over time** (user). The metal has **no name** yet (user: "unnamed").
  - The creek, weir and leat drive (the earlier proposal) is **withdrawn**. Water stays only where drainage needs it: the spout and an outfall to the creek.
  - The rest of P14-14 (squat octagonal stone tower on the ring dike, deep age, human patches, a working machine and not a ruin) stands as the layout of the changed proposal; nothing in the user's answer rejects it.
- **P14-15 changed** (user): "there is no more dark dragon metal". The metal is **not visible anywhere on screen**; it is all gone. (The earlier look, dark and unrusted with a worn sheen, is withdrawn.)
- **P14-16 accepted** (user): about **1 in 8 pump-houses is broken and silent**, and its island is slowly going back to reed.
- **P14-17 accepted as proposed** (user): the Goblin water-wheel (shape, drive by creek current and ebb, Goblin wheelwrights who own and patch the wheels and take a toll).
- **P14-13 (where each kind stands) not asked yet**: stays a proposal.

**How this fits the earlier canon** (world-designer's reading, for `loremaster` to confirm): the user said earlier the same day that "no one can repair them, because the metal ran out" (H1.5). Both hold together: the metal in the pump-houses was stolen piece by piece, and since no more can be had, the stolen parts could never be replaced; the millers put animals and timber gearing in their place.

**Consequences**
- Region spec § *Pump-houses and water-wheels* and the F1 table (PH1: weir and leat withdrawn, outfall kept) and build spec items 5, 34, 36, 37, VP2, VP3, section I, J, K rows updated (2026-12-10).
- **WORLD-14 AC 2** (proposed wording, still to go to the user and Jira, owned by `requirements-analyst`): ~~"… an old dwarven pump-house whose great gears turn slowly while water pours from its spout."~~ → "I walk onto a farm island: small, crooked fields of grain and flax with winding ditches and pollard willows, and an old dwarven pump-house where oxen walk their slow circle inside while water pours from its spout."
- **WORLD-25** (sound): the pump-house sound is now the creak of the timber gearing, hooves on the trodden floor, a driver's call and falling water (no grinding metal).
- **Animals in WORLD-14**: the oxen or horses at work are the first animals this story needs; animals were planned for WORLD-21. For `architect` (see the hand-off): a simple looping animal at each working pump-house in WORLD-14, or only the trodden track until WORLD-21. The user allowed either ("animals at work (or an animal track)").
- **For `loremaster`** (Codex follow-ups, not edited here): the theft of the metal is **new history** and touches open question **C4** (the ancient metal) and H1.5 (the metal ran out). Open points: who stole it, when and why (not stated by the user, not to be invented); what "powered by the powerful dwarven metal" means (a mechanism of metal parts, or the metal itself giving power, which would bring in magic and DL3); the metal's name (the user calls it "dark dragon metal" and says it is unnamed). The earlier follow-up on the metal's on-screen look (P14-15) is void: it never appears.

### WORLD-14 approved (user, 2026-12-10)
- P14-13 accepted: pump-houses within ~40 km of the mountains, mixed belt around Gwandul, goblin wheels further east and within 15 km of the sea.
- The stolen dwarven metal gave power itself (it was magical); that is why it was stolen. Who stole it, when and how stays open.
- WORLD-14 spec "Flauma: the wild lowland and its farm islands" approved for building, including the proposed AC 2 / AC 6 wording and the remaining designer proposals in the build spec.

### Low viewpoints (user, 2026-12-11)
- "Keep it low and flat": Flauma is seen from low dikes and rises; the wild fen and salt marsh read as a vast flat horizon and are something you walk into, not overlook. No lookout towers or mounds added for views. VP1, VP2 and VP5 are judged on what a low eye height can show.

### User walk-through of WORLD-14 (user, 2026-12-12), binding
Delivery: builds are published as a claude.ai artifact from now on (WebGPU confirmed working there); the user does the look check on the M1, no screenshot/critic loop.
Fixes for WORLD-14:
- Trees are blobs; they must be detailed (trunk, branches, readable leaf masses).
- From afar, groups of reed or trees read as one blob, almost a mountain; they must read distinctly as vegetation from a distance.
- Mist is too dense and reads as water; it must read as mist.
New (user's words): "make my person not pov but like a real character that runs around and i see the character like in a video game. give him also the option of a horse so i can travel faster, and it is not a normal horse but a hippogriff and i also want to fly with it so i can explore the map faster"; "make a map view so i can see where i am".
- Third-person playable character: a human traveller (cloaked wanderer).
- Mount: a hippogriff, always with the player (whistle to call), ridden on the ground and flown.
- Map view showing the player's position on the Flauma map.
Codex follow-up (loremaster): hippogriffs exist in the world; record it in flora-and-fauna / glossary.
