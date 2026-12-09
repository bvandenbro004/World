# Flauma
> A vast, misty lowland of polders, canals and quarrelling free cities under a low grey sky, closed in the west by a rugged range full of old, empty dwarven halls.

Status: lore agreed with the user 2026-12-09 (requirements interview, `world/requirements/flauma.md`). Jira epic **WORLD-13**. The user's words are canon; anything marked **proposal** is not canon until the user accepts it. Detailed layout, viewpoints and build specs are added per story by `world-designer`.

Modelled on **medieval Flanders**, not a copy of it: Flanders has no mountains, Flauma does.

## Place on the map
- West coast of the continent (`world/map.webp`), south of the island with **The Silent Lake** (a separate region, the Gnomes' forest), between the western sea and the **inland sea** (the big outlined shape in the middle-west, salt water, like the Mediterranean; Codex GC4.1).
- ~~As large as modern Flanders, about **13,500 km²** (user).~~ superseded 2026-12-09 by the user: about **200 km north to south**, about 25,000–30,000 km² (Codex GC1.9).
- Agreed layout: `world/maps/flauma-sketch.png` (map v9, user, 2026-12-09): coastal range along the west and south, polder basin up to the inland sea, seven cities, dwarven halls and Goblin tunnels in the western range, great tunnel in the southern range.
- A rugged **coastal range** runs along the sea in the west, as drawn on the map (about seven mountain marks along the coast in the west and south-west of Flauma). East of it lies the flat basin, sloping gently down to the shore of the inland sea.
- **Proposal:** the two long lines on the map running from the mountains east toward the inland sea are rivers; the southern edge is not drawn clearly. Both *decide later*. (2026-12-09, world-designer: the v9 sketch shows **four** such lines; see *Rivers (WORLD-14)* below.)

### Map frame (WORLD-14; working values for the control map, ADR 0002)
- Sketch v9 pixel (px, py) → metres: **x = (px − 688) × 240**, **z = (py − 548) × 240** (+x east, +z south, origin at the centre of the region's bounding box; 1 sketch pixel ≈ 240 m). Every position in this file is given in these metres unless stated.
- These are layout values owned by `world-designer` (ADR 0002), not lore; moving a point is a data edit.

## Climate, weather, time of day
- **Trapped basin** (Codex GC2.2a, user): Flauma is a low, flat basin at or near sea level between the coastal range (west) and the inland sea (east). The range blocks the westerlies, so cold, damp air pools in the basin under a temperature inversion, fed by moisture from the inland sea and the slow rivers.
- **Weather:** misty mornings; long, low grey skies with drizzle; **hard winters with frozen canals**. Sea storms break mostly on the seaward side of the range and push into the basin only through passes. Weather must make meteorological sense (user).
- Real day-night cycle and dynamic weather (Codex PL2, PL3). Four seasons (GC3); snow on the high parts of the range in winter.
- Golden afternoon (PL5) still happens on clear afternoons; how often is *decide later*.
- **Seasons:** winter freezes the canals and ditches and whitens the range. **Proposal:** summer brings grain and flax ripening, autumn brings ploughed fields and heavier mist.

## Terrain and geology
- **The basin:** flat, low, swampy because it lies low (poor drainage, high water table, little evaporation), not because of heavy rain. Slow rivers from the mountains spread out and silt up as they cross it.
- **Polders:** most of the basin is reclaimed land: flat fields cut by straight ditches and canals, held behind **dikes**, with many waterways.
- **Wild marsh:** reed beds and marsh remain in patches among the polders and in a wide band along the inland sea shore, where it is salt marsh grazed by sheep.
- **Coastal range:** rugged, rising sharply out of the flat basin; passes cross it; the sea lies on its far side. Height and snow line: *decide later*. Real-world geology (DL2.1).
- **Proposal:** the seaward coast beyond the range is steep and storm-beaten; *decide later*.

### Polder lowland (WORLD-14)
> Mood: a flat, drained land ruled by straight lines of water, where the dikes are the only high ground and the sky takes most of the view.

What is canon (user): reclaimed swamp, polders behind dikes, many waterways, windmills on the dikes, fields of grain and flax, wild marsh in patches and in a wide band along the inland sea, salt marsh grazed by sheep, slow silting rivers from the range, misty mornings, canals freezing in winter, the player wades, swims and walks on ice. Everything else in this subsection is the designer's layout, and anything that adds to the world's lore is marked **PROPOSAL** with an id (P14-n) so the user can accept or reject it.

**Heights and water levels.** The engine's datum is the open sea (ADR 0002).
- **PROPOSAL P14-1** The inland sea's mean level is 0 m. Polder fields lie at +0.5 to +2 m near the inland sea and rise very slowly westward to about +12 m at the foot of the range (a slope of about 1 : 10,000, which reads as dead flat). Canals and rivers are held **above** the fields between their dikes: canal water 1–1.5 m above the neighbouring fields, river water up to 3 m above them in the lower basin, because the rivers silt up their own beds (as the Po does). Ditch water stands 0.5–0.7 m below the field.
- The flatness is the point: from a dike crown (eye about 5.5 m above the fields) the horizon is about 8–9 km away, and nothing natural rises above it in the basin.

**Polder units.**
- Land is divided into **polder units** of 2–6 km across, each ringed by a **dike** and drained to one outlet. Neighbouring units share dikes; some dikes carry a canal between two dike banks.
- **PROPOSAL P14-2** Two field patterns, showing the order of reclamation: in the **west** of the basin (older, higher land nearer the range) the units are irregular, with blocky fields of 100–250 m and slightly crooked ditches; in the **centre and east** (reclaimed later, toward the inland sea) the units are long rectangles with **straight strip fields**. This is a story about how the swamp was won, west to east; reject it and every unit uses straight strips.
- **Strip fields** (centre and east): 40–70 m wide (mean 55 m), 400–900 m long, all strips in a unit parallel, mostly running east–west (draining toward the inland sea).
- **Ditches** between every pair of strips: 2–3 m wide at the top, banks 1 m high above the water, water 0.4–0.8 m deep (wadeable).
- **Main drain** in each unit, across the strips: 6–10 m wide, water 1.0–1.3 m deep (wade at the edges, swim in the middle), running to the outlet.
- **Outlet**: a timber **sluice** through the dike, and (**PROPOSAL P14-3**, see *Windmills*) a drainage mill lifting the water into the canal.
- **Dikes**: polder dikes 3–4 m above the fields, crown 4 m wide, grass slopes of about 1 : 3, base 22–28 m; river dikes 5–7 m; the sea dike on the inland sea 6–7 m with a gentler seaward slope (1 : 5). Dike crowns are worn, slightly uneven, never ruler-straight in height.
- **PROPOSAL P14-4** The dikes are the roads: an unpaved, rutted cart track (2.5 m, two wheel ruts, a grassy middle strip, puddles after rain) runs along the crown of most dikes; a few lanes run along field ends at field level.
- **Canals**: 15–30 m wide, water 2–3 m deep (swim), held between two dikes, straight for 2–8 km then bending at a shallow angle; banks reinforced in places with old timber piling, black and rotten at the waterline. Canals follow the main lines of the control map (ADR 0002) and the barge network (ADR 0003; barges come with WORLD-20).
- Every unit looks used and old (P2.1–2.2): slumped ditch banks, patched dike slopes, old piling, silted corners where reeds have crept back.

**Rivers (WORLD-14).** The user: slow rivers from the mountains spread out and silt up as they cross the basin (canon). Which lines on the map are rivers: **PROPOSAL P14-5** (replaces "two lines" above): the four thin lines on sketch v9 are Flauma's main rivers, all flowing from the range east to the inland sea:

| River (no names yet) | From → to (sketch v9 points, metres) | Notes |
|---|---|---|
| R1 | range foothills north-east of Duergate (−31,920, −55,200) → (−16,320, −43,920) → past Gwandul (480, −35,040) → (12,480, −39,600) → (38,880, −42,240) → (65,280, −41,520) → mouth beside Danverp (~(101,000, −37,900)) | Danverp at its mouth (user: Danverp at a river mouth) |
| R2 | foothills (−49,200, −9,120) → (−35,520, −12,480) → (−9,120, −18,720) → (18,000, −28,320) → (38,880, −29,520) → (64,560, −23,520) → mouth (74,160, −18,720) | passes north of Macalin |
| R3 | southern range (−14,640, 40,560) → (−4,320, 24,480) → (11,760, 10,080) → (22,800, −4,320) → (35,760, −11,520) → (46,800, −9,840) → mouth (62,880, −1,200) | |
| R4 | southern range near the great tunnel (45,360, 61,200) → (64,560, 56,400) → (78,960, 50,160) → (93,360, 40,560) → (102,960, 37,200) → mouth (123,600, 38,880) | ends in the southern marsh bay |

- Each river **meanders** around the map line (sinuosity 1.3–1.8; meander wavelength about 10–14 times the channel width), 40 m wide near the range, widening to 80–120 m near the mouth; water 2–5 m deep, silty grey-brown, surface drift 0.3–0.6 m/s.
- Each runs between **river dikes** set 100–400 m back from the channel; between channel and dike lies a strip of wet meadow, reeds and old cut-off meander loops (oxbow pools). On the outer bends the channel swings right against the dike foot (cut bank), so a walker on the dike sees open river water at least every 2–3 km; elsewhere a reed fringe hides it (greybox finding, 2026-12-09).
- Silting shows: mud and sand bars on the inner bends, reed-grown banks, a slightly raised natural bank along the channel.
- Near the range the rivers are narrower and a little faster; the range itself is WORLD-15.

**Wild marsh (WORLD-14).** Canon: wild marsh and reed beds remain in patches among the polders and in a wide band along the inland sea, where it is salt marsh grazed by sheep.
- **PROPOSAL P14-6** The two grey-green ovals inside the basin on sketch v9 are large **wild marsh tracts** never reclaimed: north tract centred (12,480, −83,520), about 19 × 10 km; central tract centred (43,680, 5,280), about 19 × 7 km. Inside: reed beds, open shallow meres, alder thickets on the drier ground, winding channels. Polder dikes stop at their edges, so the ditches run straight up to a wall of reeds.
- **Small reed patches** scattered among the polders: 0.5–50 ha (most under 5 ha), about one per 20–30 km², in low corners of units, along the main drains and in old silted ditches. Wet, tussocky, with a little open water.
- **Inland sea shore**: outside the sea dike lies a band **1–3 km wide** of marsh: reed beds on the landward, brackish side and around every river mouth; seaward of them **salt marsh** (short, sheep-cropped turf with salt-marsh plants), cut by branching creeks 3–30 m wide with mud banks; then a fringe of mudflat 100–500 m wide before open water.
- **PROPOSAL P14-7** The map's "marsh" label south of Macalin marks a **marsh bay**: the whole bay between the mouths of R3 and R4, from about (55,000, 0) to (125,000, 38,000), is salt marsh, reed islands and shallow lagoon, the widest marsh on the shore (up to 8 km).
- **Question for the user (Q14-1):** does the inland sea have a tide? The design assumes a very small one (less than 0.5 m, like the Mediterranean), so the salt marsh floods only in storms and high water and the mudflat fringe stays narrow. The Codex leaves this open (GC4).

## Vegetation and ground cover
- Fields of **grain** and **flax** (user).
- **Reed beds** and marsh plants in the wild patches and along the inland sea (user).
- Flora is decided per region (Codex FF1.1). **Proposal:** pollard willows along ditches; alders and poplars along canals and dikes; wet meadow grass on the polders; heather and scrub on the lower slopes of the range. *Decide later* with the user.

### Polder ground cover (WORLD-14)
Canon (user): grain, flax, reed beds, salt marsh grazed by sheep. Every other plant named below (wild flowers, sedges, rushes, duckweed, water-lilies, salt-marsh plants, thistles, nettles) is **proposal** (R-23): real lowland botany as a default; the user parked plants beyond crops and reeds (B10).
- **PROPOSAL P14-8 Field mix** per polder unit: grain 40 %, flax 15 %, meadow and pasture 35 % (where the sheep of WORLD-21 will graze), hay and fallow 10 %. Neighbouring strips differ, so the land reads as a fine striped weave, not as big blocks of one colour. Grains: wheat, rye, barley and oats (real-world crops).
- **PROPOSAL P14-9 Season shown in this build: high summer** (early July). Barley and rye are gold, wheat and oats green-gold, flax in bloom in later-sown strips and green or in seed in earlier ones, hay meadows mown in some strips and standing in others. Seasons change later (WORLD-16, WORLD-24).
- **Grain**: 0.9–1.2 m tall (rye up to 1.6 m), dense, moving in waves under wind; flattened (lodged) patches after rain. **Flax**: 0.6–1.0 m, thin stems, sky-blue flowers that open in the morning and drop by mid-afternoon (so blue is strongest in morning views). A flax field in bloom must keep its green stems showing through the blue: in the greybox a flat blue strip read as a lake.
- Grain hides the ditches beside it; the straight ditch lines that run to the horizon are seen along pasture strips and along the 1–3 m grass margins every ditch keeps (greybox finding, 2026-12-09).
- **Meadow and pasture**: wet meadow grass 0.1–0.4 m with buttercup and sorrel; rushes in wet hollows; darker, lusher strips along the ditches.
- **Ditch edges**: sedges, reed fringes, meadowsweet, water mint; duckweed and water-lily pads on still ditch water; slumped, muddy banks where the water is reached.
- **Dikes**: rough, tussocky grass, drier and paler than the meadows, thistles and nettles at the foot, bare earth on the cart track.
- **Reed beds**: common reed 2–3.5 m tall, dense, green in summer with purple-brown plumes, straw-coloured in autumn and winter; reedmace and sedge at the edges; open water pools inside.
- **Salt marsh**: short turf of salt-marsh grass, sea lavender (lilac in summer), glasswort (green, turning red in autumn), silvery sea purslane along creek edges.
- **Trees** (still the open **proposal** above, repeated here as **PROPOSAL P14-10**, the user decides): rows of **pollard willows** along about one in four ditches and along lanes; lines of **poplars** along some canal dikes; **alder** thickets in the marsh tracts and along rivers; otherwise the polders are open, without hedges. If rejected, the polders have no trees at all, which reads barer and more like a fen.

## Palette and light
- Natural, real-world colour; natural, camera-like grade, never a stylising or desaturating one (Codex PL1, DL1.4).
- Typical light: soft, diffuse, grey under low cloud and mist; long views fade into haze. Clear spells give golden afternoon light over the polders.
- **Proposal** (reference values for `world-designer`, not canon): polder grass #6E7B45, ripe grain #C9A85A, flax in bloom #8FA3C8, reed beds #A89A6A, canal water under grey sky #6F7A78, worn cobblestone #7D746A, dark timber #4A3B2E, range rock #6C6A66.

### Polder palette (WORLD-14)
Reference albedo values under neutral daylight for the build; natural colour, no grade (PL1, DL1.4). The light changes them, the values do not.

| Surface | Hex | Surface | Hex |
|---|---|---|---|
| Meadow grass (existing) | #6E7B45 | Dike grass, tussocky | #7A8050 |
| Lush ditch-side grass | #5E7038 | Rushes, sedge | #5F6E3E |
| Green grain (wheat, oats) | #8A9A4E | Ripe grain (barley, rye) (existing) | #C9A85A |
| Mown hay, stubble | #B9A47A | Flax foliage | #6F8C5A |
| Flax in bloom (existing) | #8FA3C8 | Reed, summer green | #7C8A4C |
| Reed plumes | #7A5E4E | Reed, straw (autumn/winter) (existing) | #A89A6A |
| Ditch water, grey sky (existing) | #6F7A78 | Ditch water, clear sky | #7F95A3 |
| River water, silty | #79745F | Inland sea, grey day | #5D6E72 |
| Wet mud, bank, mudflat | #5A5045 | Dry mud, cart track | #7A6A55 |
| Salt-marsh turf | #6D7A4F | Sea lavender | #8E7FA8 |
| Glasswort (summer / autumn) | #7E8A4A / #9A4E3E | Sea purslane | #9AA393 |
| Weathered mill timber | #5E5248 | Dark timber (existing) | #4A3B2E |
| Old sail cloth | #C9BEA4 | Old timber piling, wet | #3A332C |
| Willow foliage, silvery | #8A9670 | Poplar | #5C6E3E |
| Alder | #4F5E36 | Duckweed | #7E9A3C |

**Light and sky over the polders** (reference for the three moods this build shows; the moods themselves are canon, the numbers are design):
- **Grey day** (the usual Flauma day): unbroken low cloud, base 300–600 m, underside #8E9497, sky near the horizon #A9AEB0; soft, shadowless light; water reads as pale grey sheets; visibility 6–12 km, the far polders dissolve into grey, no hard horizon line.
- **Misty morning**: radiation mist 2–10 m deep lying in the fields and over ditches and canals, #C8CCCB; dike crowns, mill bodies and tree tops rise out of it; above it a pale clear or hazy sky; sun low in the east-north-east, warm #F2D7B0 where it lights the mist top; below the mist top, visibility 50–200 m.
- **Golden afternoon** (PL5, a clear spell): sun low in the west; in high summer (this build) a low afternoon sun stands in the **west-north-west**, in spring and autumn in the west-south-west (real sun path, PL2.1); warm #FFD9A0; clear sky deepening from #C9CFD0 at the horizon to #6F93BE overhead, with a few high, thin clouds; long shadows of dikes and mills across the fields; haze still softens everything beyond 6–8 km (the basin's damp air never gives crisp distance).
- The **sky fills most of the frame** in polder views: nothing in the basin rises above the horizon except dikes, mills, trees and, far off, the range and the cities with their great cloth halls (the user chose no belfry; any other city towers are not canon).

## Landmarks
All positions on the map are *decide later* unless stated.

### The free cities (user, round 5)
Large cities for the time, about **30,000 inhabitants** each. Each is the counterpart of a real medieval Flemish city. They are **free cities**: there is **no capital**, they keep much independent power and often fight each other over riches.

| City | Counterpart | Role (user) |
|---|---|---|
| **Ruggia** | Brugge | The biggest and richest free city, with the most trade |
| **Gwandul** | Gent | Wool manufacturing |
| **Macalin** | Mechelen | Seat of the **Key Holder** |
| **Danverp** | Antwerp | The largest port, at a river mouth on the inland sea, like Antwerp on the Scheldt (user, 2026-12-09) (~~on the inland sea: **proposal**~~ answered by the user 2026-12-09) |
| **Scluiys** | Sluis | A port city |
| **Riychsel** | Lille | The linen city |
| **Duergate** | none | The city at the dwarven gates: it stands at the **abandoned dwarven halls** in the western range (map v5, user, 2026-12-09); mostly the remaining Dwarves live there, the last dwarven town of Flauma (user, 2026-12-09). (~~the lowland end of the great tunnel~~ superseded 2026-12-09 by the user, map v5: the tunnel's lowland mouth has no city for now.) |

**Proposal** (for `world-designer`): Ruggia's harbour reaches the inland sea by a canal; Gwandul shows dye works and fulling mills along its rivers; Riychsel lies among the flax fields with bleaching greens; Macalin shows the Key Holder's soldiers and his great house; Duergate is built against the foot of the range, with smoke from dwarven forges.

### The great dwarven tunnel (Wonder)
- A dwarven road tunnel through the coastal range, about **50 m high**, with statues of **Dwarves** standing in the middle of the road and splitting it (user; Codex P3.1). The great route out of the lowland. It runs through the **southern** range (map v4, user). (~~**Duergate** stands at its lowland end.~~ superseded 2026-12-09 by the user, map v5: Duergate stands at the dwarven halls; the tunnel's lowland mouth has no city for now.)
- Carved, worn stone, real-world form at fantasy scale (DL2); no visible magic.
- Where it leads on the far side: *decide later*.

### Abandoned dwarven halls
- Great dwarven halls in the coastal range, once magnificent, where an **ancient strong metal** was mined and forged with the fire of **dragons** who lived there (user). When the supply dried up, most Dwarves left for other parts of the world; the halls are for a large part abandoned, and a few Dwarves remain (user).
- They are Flauma's "ruins" (user). There are **no Ruins of the Old Peoples** in Flauma (user; Codex P2.3).
- They lie in the **western** range, and **Duergate**, the last dwarven town of Flauma, stands at them (map v5, user, 2026-12-09; Codex AR2.3).
- **Proposal:** they share the unease of the Goblin tunnels: empty, echoing, too big for the few who remain.

### Goblin tunnels
- Old ore tunnels dug by Goblins in the coastal mountains, smaller than the dwarven works, long **abandoned** (Codex AR8.1, RC4.1). The place of **unease** in Flauma: old, dark, watched; danger felt more than seen (user; Codex P4).

### Windmills and dikes
- Windmills stand on the dikes across the polders (user).

#### Windmills (WORLD-14)
- **PROPOSAL P14-3 Two kinds of mill**, both timber, both on the dikes:
  - **Post mill** (grinds grain; the medieval Flemish mill): a whole timber body, about 5 × 7 m in plan and 8–9 m tall, with a steep pitched roof, set on a heavy timber post and trestle on brick piers, standing on a small mound on the dike's widened shoulder; total height to the roof ridge 12–14 m; four lattice sails spanning 22–24 m, cloth spread on some, bare on others; a long tail pole with a ladder at the back, which the miller pushes to turn the whole body into the wind.
  - **Drainage mill** (lifts water out of a polder into the canal): smaller, a thatched or boarded pyramid base 5–6 m wide and high with a small turning body on top; sails 16–18 m; a scoop wheel in a timber race on the polder side of the dike, beside the outlet sluice. One at the outlet of most polder units.
  - Reject P14-3 and all mills are post mills.
- **Spacing**: a mill every 1–3 km along the main dikes; in an open view from a dike, 10–40 mills are in sight out to the haze, most of them tiny. Never two mills closer than 300 m (no theme-park clustering, A.2).
- **Sails turn** when there is wind (above about 3 m/s): 8–14 turns a minute, faster in stronger wind, always facing the wind. (~~west in most weather~~ **proposal**, not canon: the trapped basin (GC2.2a) keeps surface winds light under the inversion; the wind's usual strength and direction in the basin belong to the climate table, ADR 0006.) About one in four mills stands still with bare sails crossed (the miller is not working); in a calm mist all stand still.
- Every mill is old: grey weathered boards (#5E5248), patched planks of a fresher brown, sagging sail cloth (#C9BEA4) with darker patches, moss on the north side of the roof, the mound worn bare around the steps.

## Inhabitants and architecture

### Peoples
- **Humans** and **Goblins** run the trade towns (user).
- **Goblins** used to live in the mountains; trade picked up when they left their old tunnels and put their riches into the **wool trade** (user). The wealthy live in **Merchant-prince mansions** (Codex AR8.2).
- **Dwarves** are a minority in the cities, most of them working as **smiths**; a few still live in the old halls (user).
- **History** (user, in brief; Codex [H1](../codex/history.md)): Flauma was always a swampy land, hard to live in. Humans lived in small towns tending their flocks of **sheep**; trade grew out of wool. Today its people are mainly **traders**.

### Rule
- One leader, the **Key Holder**, a **Goblin**, seated in **Macalin**. His power rests on his wealth and his private army; the free cities keep much independent power (user).

### Cities
- **Cobblestone** cores with beautiful **Goblin mansions** (tall, ornate fronts, showy gold and colour, warehouses below) lining the **canals** (user; AR8.2).
- Many other parts of the cities are still predominantly **wooden** structures (user).
- The cities are often **not walled** (user).
- **Many harbours and canals**; a **huge cloth hall** for the wool and cloth trade (user). No belfry (user's choice).
- Dwarven **smithies** with forge smoke (from the user's account of Dwarves as smiths).
- Everything old, worn, patched and lived-in (Codex P2.1–2.2).

### Countryside
- Sheep flocks with shepherds; fields of grain and flax; windmills on the dikes; **wooden villages along the canals** with barge traffic (user).

### People and daily life
- **Hundreds of people** with **daily routines**: out to the fields and quays at dawn, crowded markets at midday, home at dusk; carts on the roads and barges on the canals. Believable from about 20 m; no face close-ups (user).

### Walk-up townsfolk
- A few people the player can walk up to: dialogue in a **text box** about **daily life and trade**, and **rumours and lore**; some of them **trade** (buy and sell simple goods). No free AI-written conversation (user).
- Which goods and what money: *decide later*. **Proposal:** wool, cloth, linen, flax, bread, smithed tools.

## Creatures
- **Sheep** everywhere in the countryside and on the salt marsh (user).
- **Water birds:** herons, storks, geese, gulls (user).
- **Farm and draft animals:** barge and cart horses, cows, dogs, pigs (user).
- **Wild marsh life:** frogs, otters, deer (user).
- **Dragons** lived in the range in the past and gave the fire to forge the ancient metal; none live there now (implied by the user; to confirm). Codex history: [H1.4](../codex/history.md). **Proposal:** real-world anatomy for all animals; the Codex does not decide creature anatomy yet (open question in Design language; DL2 covers landforms and plants only).

## Ambient effects and sound
- Mist banks that lie over the fields at dawn and lift; drizzle; frozen canals in winter (user).
- **Proposal** (sound, *decide later* with the user): wind in the reeds, water birds, sheep and their bells, creaking windmill sails, barges and cart wheels on cobbles, market bustle, smith hammers; silence, dripping water and echoes in the tunnels and halls.

## Player route
- **Decide later:** start point, route, sightlines and focal points. **Proposal:** start on a dike in the polders with Ruggia's cloth hall on the horizon to the east and the coastal range to the west, the great tunnel's mouth visible in the range.
- What the player does: walk, talk to townsfolk and trade (user). ~~Riding or taking barges: *decide later*.~~ decided 2026-12-09 (user): walk, ride a horse, take canal barges, and map travel between cities.
- Water is not a wall (user, 2026-12-09): ditches are **waded**, canals and rivers **swum** slowly, frozen water **walked on** in winter.

### Polder route (WORLD-14)
- **Start** (for this build): on the crown of a long, straight polder dike in the **showcase polder** (below), looking east along it: canal on the left, strip fields on the right, mills one behind the other down the dike. The world is open in every direction.
- **Showcase polder** (layout only, no lore; positions in metres, *Map frame* above): in the south-west of the central basin, between rivers R2 and R3, about 25 km east of the range foot (sketch v9 around px 640, 600). It is part of the generated polders, with these features fixed in the control map so that the viewpoints always find them:

| Feature | Where (metres) | Size |
|---|---|---|
| Canal C1, with main dike D1 as its south bank | C1 centred on z = 11,800, straight east–west from x = −15,000 to x = −5,000; D1 crown at z ≈ 11,822 | 10 km; canal 24 m wide; dike crown +3.5 m |
| Cross dike D2 (between the west and east units) | north–south at x = −10,000, from D1 to D3 | 4.6 km; crown +3.5 m |
| Canal C2, with south dike D3 as its north bank | C2 centred on z = 16,400, east–west from x = −15,000 to x = −5,000; D3 crown at z ≈ 16,378 | 10 km; canal 18–24 m wide |
| West unit (strips east–west, 55 m) | x −15,000 to −10,000, between D1 and D3 | 5 × 4.6 km; main drain north–south at x ≈ −10,420 |
| East unit (strips east–west, 50 m) | x −10,000 to −5,000, between D1 and D3 | 5 × 4.6 km |
| Post mill M1 | on D1's field-side shoulder, (−13,250, 11,830) | sails 23 m |
| Post mill M2 | on D1, (−11,900, 11,830) | sails 23 m |
| Drainage mill M3 (outlet of the west unit's main drain into C1) | on D1, (−10,420, 11,830) | sails 17 m |
| Post mill M4 | on D2's east shoulder, (−9,992, 13,080) | sails 24 m |
| Post mill M5 | on D3's field-side shoulder, (−10,150, 16,370) | sails 23 m |
| Reed patch RP1 | west unit, centred (−12,000, 14,200) | 300 × 180 m, three ditches end in its pool |
| Crops by D2 | strips between z 12,400 and 14,000: grain on the west side of D2, flax on the east side | so a walk along D2 has grain on one hand and flax on the other |

- **Sightlines**: along D1 the dike, canal and mills run straight to the vanishing point; from any dike the ditches converge on the horizon; the range closes the western horizon as a pale band (WORLD-15); the strongest eye-catchers are the turning sails, the bright water lines of the ditches and canals, and in the morning the mill tops standing out of the mist.
- **Walk**: east along D1 past M1, M2 and M3 (3.4 km, about 40 minutes on foot), south along D2 past M4 between grain and flax, down off the dike into the west unit to wade a ditch and reach RP1. Further afield, the viewpoints jump to the central marsh tract, the river R2 near the range and the marsh bay on the inland sea.
- **Hidden boundary in this build**: there is none inside the basin. On the inland sea the player can wade out over the mudflat to about 1 m depth and is then gently stopped (ADR 0003: the open sea stops at the shore). The range (WORLD-15) is the western edge; north and south edges are *decide later*.

- Hidden boundary: the sea beyond the range, the inland sea in the east; the north and south edges *decide later*.

## Build slice
The whole region is in scope (master's decision, 2026-12-09); how it is sliced is the architect's job. Stories under **WORLD-13**:
- WORLD-14 polder lowland under a big sky. **Build spec: `world/build-specs/WORLD-14-flauma-polders.md`** (world-designer, 2026-12-09); greybox prototype `world/prototypes/flauma-polders.html`.
- WORLD-15 the coastal range behind the polders
- WORLD-16 misty mornings and grey days in the basin
- WORLD-17 Ruggia, the richest free city
- WORLD-18 the free cities and villages across the region
- WORLD-19 the great dwarven tunnel
- WORLD-20 people going about their day
- WORLD-21 sheep, birds and animals
- WORLD-22 the abandoned dwarven halls and Goblin tunnels
- WORLD-23 talking and trading with townsfolk
- WORLD-24 hard winters
- WORLD-25 the sound of the lowland
