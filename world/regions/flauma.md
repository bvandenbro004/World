# Flauma
> A vast, misty, mostly wild lowland of reed, marsh and dense wet forest under a low grey sky, where quarrelling free cities and their crooked farmland lie like islands, closed in the west by a rugged range full of old, empty dwarven halls.

(~~A vast, misty lowland of polders, canals and quarrelling free cities under a low grey sky, closed in the west by a rugged range full of old, empty dwarven halls.~~ superseded 2026-12-10 after the user's decision that the land is mostly wild.)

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
- ~~**Polders:** most of the basin is reclaimed land: flat fields cut by straight ditches and canals, held behind **dikes**, with many waterways.~~ superseded 2026-12-10 by the user:
- **Mostly wild** (user, 2026-12-10): most of the basin is untouched land: swamp, marsh, reed, wet woodland and **dense forest**, "not touched by human presence", with "lots of open untouched space".
- **Farm islands** (user, 2026-12-10): farmland is clusters of small, irregular, **crooked** fields with winding ditches, around the cities, villages and dikes, as islands of cultivation; never a grid to the horizon, **no long straight strips anywhere**. Dikes and canals are local and irregular.
- **Wild marsh:** reed beds and marsh throughout the wild, and in a wide band along the inland sea shore, where it is salt marsh grazed by sheep (canon, R-3).
- **Coastal range:** rugged, rising sharply out of the flat basin; passes cross it; the sea lies on its far side. Height and snow line: *decide later*. Real-world geology (DL2.1).
- **Proposal:** the seaward coast beyond the range is steep and storm-beaten; *decide later*.

### Wild lowland and farm islands (WORLD-14)
> Mood: a wide, wet, untouched land of reed, water and dark wood under a big grey sky, where people hold only small, crooked islands of fields, each with its willows and its old machine for grinding and draining. (2026-12-10: was "its mill"; no windmills, user.)

(Revised 2026-12-10 after the user's decisions; the 2026-12-09 polder-grid design is struck through below where it stood, or replaced. This section was titled *Polder lowland (WORLD-14)*.)

What is canon (user): the lowland is **mostly wild**: swamp, marsh, reed, wet woodland and **dense forest**, untouched by people, with lots of open untouched space (2026-12-10); **farmland** is clusters of small, irregular, **crooked** fields with winding ditches, around the cities, villages and dikes as **islands of cultivation**, never a grid to the horizon and **no long straight strips anywhere** (2026-12-10); dikes and canals are **local and irregular** (2026-12-10); ~~windmills, both **post mills and drainage mills** (P14-3 accepted 2026-12-10)~~ **no windmills** (user, later on 2026-12-10): **old dwarven pump-houses** on the western islands and **Goblin water-wheels and lifting screws** in the low east and along the sea, both grinding grain and draining water (see *Pump-houses and water-wheels (WORLD-14)*); **pollard willows, poplars and alders**, plus **wet alder carr** and woods on the higher ground (P14-10 accepted and extended 2026-12-10); a **very small tide** on the inland sea (Q14-1 accepted 2026-12-10); and from 2026-12-09: dikes, many waterways, fields of grain and flax, wild marsh and a wide band along the inland sea with salt marsh grazed by sheep, slow silting rivers from the range, misty mornings, canals freezing in winter, the player wades, swims and walks on ice. Everything else in this subsection is the designer's layout, and anything that adds to the world's lore is marked **PROPOSAL** with an id (P14-n) so the user can accept or reject it.

**How much is wild (reconciling the brief and Codex P5.1a).** The brief asked for "a lot of farmland" and Codex P5.1a makes Flauma the densely settled trade heartland. The user's decision of 2026-12-10 keeps the cities and their farmland; the wild dominates **between** them.
- **PROPOSAL P14-11 Land cover of the lowland** (outside the range): about **15–20 % cultivated** (each free city of ~30,000 sits in a farm ring 5–10 km across; each village in a farm island 1.5–4 km across, one every 5–10 km along the rivers, canals and on sandy rises), about **75–80 % wild**, the rest towns and open water. Of the wild: open fen and reed about 40 %, alder carr and wet woodland about 25 %, woods on the higher ground about 20 %, meres and open water about 10 %, wet meadow and sedge about 5 %. Seven cities in a farm ring of ~150–300 km² each, plus the villages, still make a lot of farmland in absolute terms (some 3,000–4,500 km²), while from most of the lowland no field is in sight. In the greybox, a 24 × 24 km window around one village island came out at 4 % farm, 16 % oak/beech, 18 % alder carr, 52 % open fen and reed, 10 % open water: what a stretch between cities should feel like. Flag for `loremaster`: P5.1a's "quiet polder stretches" should read "wild marsh and forest between the cities".

**Heights and water levels.** The engine's datum is the open sea (ADR 0002).
- ~~**PROPOSAL P14-1** The inland sea's mean level is 0 m. Polder fields lie at +0.5 to +2 m near the inland sea and rise very slowly westward to about +12 m at the foot of the range (a slope of about 1 : 10,000, which reads as dead flat). Canals and rivers are held **above** the fields between their dikes: canal water 1–1.5 m above the neighbouring fields, river water up to 3 m above them in the lower basin, because the rivers silt up their own beds (as the Po does). Ditch water stands 0.5–0.7 m below the field.~~ revised 2026-12-10 (the user wants local, irregular dikes):
- **PROPOSAL P14-1 (revised)** The inland sea's mean level is 0 m. The **natural ground** of the wild lowland lies at +0.5 to +2 m near the inland sea and rises very slowly westward to about +12 m at the foot of the range (about 1 : 10,000, dead flat to the eye). It is not a plane: **backswamps** lie 0.3–1 m lower than the ground around them and hold meres and carr; **natural levees** along the rivers stand 0.5–1.5 m higher for 100–300 m on each side; **sandy rises** (low ridges and domes of wind-blown sand, 1–5 m above the marsh, 0.3–3 km across) carry the woods of the higher ground and many of the villages. The water table stands at or just below the surface in the wild, so the ground is wet underfoot almost everywhere. Rivers run **at natural level** between their levees (no river held above the land by dikes). Farm islands sit on the higher ground (levees and rises); where an island pushes into wet ground its fields are drained by ditches 0.5–0.7 m below the field and held behind a **local ring dike**, and the island's pump-house or water-wheel lifts the ditch water over the dike into a creek or river (~~a drainage mill lifts the ditch water over the dike into the fen or a creek~~ no windmills, 2026-12-10).
- From a ring dike (eye about 4 m above the fen) the horizon is about 7 km away; reed tops stand only 1–2 m below eye height, so the wild reads as a wide plain of reed with open water glinting in it, dark lines of carr and wood, and the sky over all of it.

**The wild (WORLD-14).** Canon: swamp, marsh, reed, wet woodland, dense forest, untouched (user, 2026-12-10). Kinds of wild land and where they lie (layout, real lowland ecology; the species beyond reed, willow, poplar and alder are **PROPOSAL P14-12**, see *Ground cover*):
- **Open fen and reed beds**: common reed 2–3.5 m in wide beds, sedge and rush in the wetter hollows, scattered single alders and willow scrub; on the lowest, wettest ground everywhere between the islands.
- **Meres**: open shallow lakes 0.3–1.5 m deep, 50 m to 2 km across, ringed by reed; dark, peat-stained water that mirrors the sky.
- **Alder carr** (wet woodland): alders 12–20 m tall standing in black water and on tussocks, a few willows and birches, tussock sedge and ferns below; dense, dim, impassable except by wading; in the backswamps and along creeks and rivers.
- **Woods on the higher ground**: dense, old, tall woods 22–32 m on the sandy rises and on the western rise toward the range (more forest toward the range, more fen toward the inland sea); oak and beech (**proposal P14-12**); a dense edge (mantle) of hazel, hawthorn, blackthorn and bramble 2–6 m where they meet open ground; primeval in feel (Codex P2.4).
- **Wet meadow and sedge** in clearings and on the levees, grazed in places by sheep from the islands (canon: sheep everywhere in the countryside).
- **Creeks**: winding natural channels 3–15 m wide, 0.5–1.5 m deep, draining the fen and carr to the rivers.
- Edges between these are never clean lines: reed gives way to carr through willow scrub and single alders; wood edges are ragged with bays and outliers.

**Farm islands (WORLD-14).** Canon: small, irregular, crooked fields with winding ditches, around cities, villages and dikes; no straight strips (user, 2026-12-10).
- ~~Land is divided into **polder units** of 2–6 km across, each ringed by a **dike** and drained to one outlet. Neighbouring units share dikes; some dikes carry a canal between two dike banks.~~ superseded 2026-12-10 (user: local, irregular dikes; islands of cultivation).
- ~~**PROPOSAL P14-2** Two field patterns, showing the order of reclamation: in the **west** of the basin (older, higher land nearer the range) the units are irregular, with blocky fields of 100–250 m and slightly crooked ditches; in the **centre and east** (reclaimed later, toward the inland sea) the units are long rectangles with **straight strip fields**. This is a story about how the swamp was won, west to east; reject it and every unit uses straight strips.~~ **rejected by the user 2026-12-10**: no straight strips anywhere.
- ~~**Strip fields** (centre and east): 40–70 m wide (mean 55 m), 400–900 m long, all strips in a unit parallel, mostly running east–west (draining toward the inland sea).~~ superseded 2026-12-10.
- **A farm island** is one irregular patch of fields: around a **village** 1.5–4 km across (3–10 km²), around a **city** a ring 5–10 km across that thins out into the wild. Islands sit on levees, sandy rises and along the rivers and canals; their outline is lobed and ragged, never a circle or a polygon. Between villages lie 5–10 km of wild land.
- **Fields**: small, crooked polygons of **0.3–3 ha** (sides 40–200 m, mean about 1.2 ha), no two alike, with bent and kinked sides and no edge running straight for more than about 150 m. Neighbouring fields differ in crop, so an island reads as a patchwork, not stripes.
- **Ditches**: around most fields, winding with the field edges: 2–3 m wide at the top, banks about 1 m, water 0.4–0.8 m deep (wadeable), slumped and uneven; a 1–3 m grass margin on each side; about one ditch in four lined with **pollard willows**.
- **Edge of an island**: the fields fray into the wild over 100–350 m: rough grazing with rushes, then scrub and single trees, then reed, carr or wood. Where the island meets a wood, the fields run up to the wood's mantle.
- **Lanes**: unpaved, rutted lanes 2.5–3 m wide wander between the fields, often along a ditch or a willow row, and link the village, the island's pump-house or water-wheel, and the fields.
- Every island looks used and old (P2.1–2.2): slumped ditch banks, patched dike slopes, old willow pollards, silted corners where reeds have crept back.

**Dikes and canals (local, irregular).** Canon: dikes and many waterways; local and irregular (user, 2026-12-10).
- **Ring dikes** only where a farm island pushes into wet ground: 1.5–3 m above the fields, crown 3–4 m wide, grass slopes about 1 : 3, following the island's lobed edge (crooked in plan, never ruler-straight), with a lane on the crown. Outside the dike, a grazed **foreland** 30–80 m wide (sheep keep the reeds down), so from the crown the fen and its open water are in view.
- **Short dikes** along a river or creek where it passes a farm island or a town; **harbour dikes** at the ports. No continuous river dikes, canal dikes or sea dike.
- **Canals**: few, and only where people need them: short cuts that link a city or village to its river or the inland sea, and the barge routes between the cities (ADR 0003), mostly following old river arms and creeks; 10–25 m wide, 1.5–2.5 m deep, winding with the land, banks of old timber piling at the villages; outside the farm islands they run through the wild with reed on both banks.
- ~~**PROPOSAL P14-4** The dikes are the roads: an unpaved, rutted cart track (2.5 m, two wheel ruts, a grassy middle strip, puddles after rain) runs along the crown of most dikes; a few lanes run along field ends at field level.~~ revised 2026-12-10:
- **PROPOSAL P14-4 (revised)** Tracks and causeways: an unpaved, rutted cart track (2.5 m, two wheel ruts, a grassy middle strip, puddles) runs along each ring dike and between the fields; between farm islands the roads follow the **levees** and **sandy rises**, and where they must cross the fen they run on a low **causeway** of earth and brushwood 1–1.5 m above the marsh. Most travel between cities is by barge (canon: barges on the canals).

**Rivers (WORLD-14).** The user: slow rivers from the mountains spread out and silt up as they cross the basin (canon). Which lines on the map are rivers: **PROPOSAL P14-5** (replaces "two lines" above; not decided yet): the four thin lines on sketch v9 are Flauma's main rivers, all flowing from the range east to the inland sea:

| River (no names yet) | From → to (sketch v9 points, metres) | Notes |
|---|---|---|
| R1 | range foothills north-east of Duergate (−31,920, −55,200) → (−16,320, −43,920) → past Gwandul (480, −35,040) → (12,480, −39,600) → (38,880, −42,240) → (65,280, −41,520) → mouth beside Danverp (~(101,000, −37,900)) | Danverp at its mouth (user: Danverp at a river mouth) |
| R2 | foothills (−49,200, −9,120) → (−35,520, −12,480) → (−9,120, −18,720) → (18,000, −28,320) → (38,880, −29,520) → (64,560, −23,520) → mouth (74,160, −18,720) | passes north of Macalin |
| R3 | southern range (−14,640, 40,560) → (−4,320, 24,480) → (11,760, 10,080) → (22,800, −4,320) → (35,760, −11,520) → (46,800, −9,840) → mouth (62,880, −1,200) | the showcase farm island F1 lies on it |
| R4 | southern range near the great tunnel (45,360, 61,200) → (64,560, 56,400) → (78,960, 50,160) → (93,360, 40,560) → (102,960, 37,200) → mouth (123,600, 38,880) | ends in the southern marsh bay |

- Each river **meanders** around the map line (sinuosity 1.3–1.8; meander wavelength about 10–14 times the channel width), 40 m wide near the range, widening to 80–120 m near the mouth; water 2–5 m deep, silty grey-brown, surface drift 0.3–0.6 m/s.
- ~~Each runs between **river dikes** set 100–400 m back from the channel; between channel and dike lies a strip of wet meadow, reeds and old cut-off meander loops (oxbow pools). On the outer bends the channel swings right against the dike foot (cut bank), so a walker on the dike sees open river water at least every 2–3 km; elsewhere a reed fringe hides it (greybox finding, 2026-12-09).~~ revised 2026-12-10 (no continuous river dikes):
- Each river runs **free through the wild**, at natural level, between low natural levees, with no dikes except short ones where it passes a farm island or a town. Along its banks: a reed fringe 10–20 m wide with gaps, mud and sand bars on the inner bends, steep cut banks on the outer bends, old cut-off loops (oxbow meres) and alder carr in the backswamps behind the levees. Near the mouths a river splits into a few arms through the marsh.
- Silting shows: mud and sand bars on the inner bends, reed-grown banks, the raised natural levee along the channel (where the villages and their fields sit).
- Near the range the rivers are narrower and a little faster; the range itself is WORLD-15.

**Great fens and the inland sea shore (WORLD-14).** Canon: wild marsh and reed beds remain in patches and in a wide band along the inland sea, where it is salt marsh grazed by sheep.
- ~~**PROPOSAL P14-6** The two grey-green ovals inside the basin on sketch v9 are large **wild marsh tracts** never reclaimed: north tract centred (12,480, −83,520), about 19 × 10 km; central tract centred (43,680, 5,280), about 19 × 7 km. Inside: reed beds, open shallow meres, alder thickets on the drier ground, winding channels. Polder dikes stop at their edges, so the ditches run straight up to a wall of reeds.~~ revised 2026-12-10 (the whole lowland is wild now):
- **PROPOSAL P14-6 (revised)** The two grey-green ovals inside the basin on sketch v9 are Flauma's two **great fens**, the widest open water and reed in the basin, with no farm island inside them: north fen centred (12,480, −83,520), about 19 × 10 km; central fen centred (43,680, 5,280), about 19 × 7 km. Inside: wide reed beds, large meres (up to 2–3 km), reed islands, alder carr only on the few higher spots, winding channels. Elsewhere the wild is the mix described above.
- ~~**Small reed patches** scattered among the polders: 0.5–50 ha (most under 5 ha), about one per 20–30 km², in low corners of units, along the main drains and in old silted ditches.~~ superseded 2026-12-10: reed is everywhere in the wild; inside the farm islands, reed only creeps into silted ditches and wet field corners.
- **Inland sea shore**: no continuous sea dike (2026-12-10). Behind the shore lies a band **1–3 km wide** of marsh: reed beds on the landward, brackish side and around every river mouth; seaward of them **salt marsh** (short, sheep-cropped turf with salt-marsh plants), cut by branching creeks 3–30 m wide with mud banks; then a fringe of mudflat 100–500 m wide before open water. Low natural shore ridges of sand and shell (1–2 m) run along parts of the shore. Harbour dikes only at the ports (WORLD-17, -18).
- **PROPOSAL P14-7** (not decided yet) The map's "marsh" label south of Macalin marks a **marsh bay**: the whole bay between the mouths of R3 and R4, from about (55,000, 0) to (125,000, 38,000), is salt marsh, reed islands and shallow lagoon, the widest marsh on the shore (up to 8 km).
- **Tide** (Q14-1, accepted by the user 2026-12-10): the inland sea has a very small tide, under 0.5 m (like the Mediterranean), so the salt marsh floods only in storms and high water and the mudflat fringe stays narrow.

## Vegetation and ground cover
- Fields of **grain** and **flax** (user).
- **Reed beds** and marsh plants in the wild and along the inland sea (user).
- **Trees** (user, 2026-12-10): **pollard willows, poplars and alders** (P14-10 accepted), and **dense forest**: wet **alder carr** in the low ground and woods on the **higher ground**. Which trees make those woods: **proposal** (P14-12).
- Flora is decided per region (Codex FF1.1). ~~**Proposal:** pollard willows along ditches; alders and poplars along canals and dikes; wet meadow grass on the polders; heather and scrub on the lower slopes of the range. *Decide later* with the user.~~ trees decided 2026-12-10 (above); **proposal**, still open: wet meadow grass on the farm islands; heather and scrub on the lower slopes of the range.

### Ground cover (WORLD-14)
(Was *Polder ground cover (WORLD-14)*; revised 2026-12-10.) Canon (user): grain, flax, reed beds, salt marsh grazed by sheep; pollard willows, poplars and alders; dense forest with wet alder carr and woods on the higher ground. Every other plant named below (wild flowers, sedges, rushes, duckweed, water-lilies, salt-marsh plants, thistles, nettles, ferns, and every tree species except willow, poplar and alder) is **proposal** (R-23): real lowland botany as a default.
- ~~**PROPOSAL P14-8 Field mix** per polder unit: grain 40 %, flax 15 %, meadow and pasture 35 % (where the sheep of WORLD-21 will graze), hay and fallow 10 %. Neighbouring strips differ, so the land reads as a fine striped weave, not as big blocks of one colour. Grains: wheat, rye, barley and oats (real-world crops).~~ revised 2026-12-10:
- **PROPOSAL P14-8 (revised) Field mix** per farm island: grain 35 %, flax 10 %, meadow and pasture 35 % (sheep, cows; WORLD-21), hay and fallow 15 %, and next to the village small gardens, orchards and hemp or vegetable plots 5 %. Fields are small and crooked and neighbours differ, so an island reads as a **patchwork** of gold, green, blue and hay colour, crossed by willow rows. Toward the island's edge pasture and rough grazing take over from crops. Riychsel's farm ring (the linen city) has far more flax (WORLD-18). Grains: wheat, rye, barley and oats (real-world crops).
- **PROPOSAL P14-9 Season shown in this build: high summer** (early July; not decided yet). Barley and rye are gold, wheat and oats green-gold, flax in bloom in later-sown fields and green or in seed in earlier ones, hay meadows mown in some fields and standing in others; reeds green with fresh plumes, the woods in full dark leaf. Seasons change later (WORLD-16, WORLD-24).
- **Grain**: 0.9–1.2 m tall (rye up to 1.6 m), dense, moving in waves under wind; flattened (lodged) patches after rain. **Flax**: 0.6–1.0 m, thin stems, sky-blue flowers that open in the morning and drop by mid-afternoon (so blue is strongest in morning views). A flax field in bloom must keep its green stems showing through the blue: in the first greybox a flat blue strip read as a lake.
- **Meadow and pasture**: wet meadow grass 0.1–0.4 m with buttercup and sorrel; rushes in wet hollows; darker, lusher grass along the ditches.
- **Ditch edges**: sedges, reed fringes, meadowsweet, water mint; duckweed and water-lily pads on still ditch water; slumped, muddy banks where the water is reached.
- **Dikes**: rough, tussocky grass, drier and paler than the meadows, thistles and nettles at the foot, bare earth on the track.
- **Reed beds**: common reed 2–3.5 m tall, dense, green in summer with purple-brown plumes, straw-coloured in autumn and winter; reedmace and sedge at the edges; open water pools inside; willow scrub and single alders scattered through them.
- **Salt marsh**: short turf of salt-marsh grass, sea lavender (lilac in summer), glasswort (green, turning red in autumn), silvery sea purslane along creek edges.
- **Pollard willows** (accepted): along about one ditch in four on the farm islands and along the lanes, 5–15 m apart; trunk 2–3 m, a knobbly head and a crown of straight young shoots, silvery green. Old, hollow, leaning, some split (P2.1). In the greybox, willow rows enclose fields and **block long sightlines at eye height**: viewpoints on the islands must be chosen with a clear line (greybox finding, 2026-12-10).
- **Poplars** (accepted): tall (20–30 m), narrow lines along the lanes into the villages and along canal banks at the villages; landmarks that show where an island is from far across the fen.
- **Alders** (accepted): single trees and clumps along rivers and creeks and in the reed; and the **alder carr**: alders 12–20 m on tussocks in black water, close-set, many-stemmed, with moss on the stems.
- **PROPOSAL P14-12 Trees of the wet and dry woods** beyond willow, poplar and alder: in the **carr**, a few downy birches and grey willows, tussock sedge, ferns (royal fern, lady fern) and marsh marigold below; in the **woods on the higher ground**, **oak** (pedunculate) and **beech**, with ash and hornbeam, holly and hazel in the understorey, bracken and bramble on the floor; a dense **mantle** of hazel, hawthorn, blackthorn, elder and bramble 2–6 m where wood meets open ground. Old trees 25–32 m tall, some huge veteran oaks, dead wood standing and fallen (primeval, Codex P2.4). If rejected, the higher-ground woods use only alder, willow and poplar, which reads wetter and lower.

## Palette and light
- Natural, real-world colour; natural, camera-like grade, never a stylising or desaturating one (Codex PL1, DL1.4).
- Typical light: soft, diffuse, grey under low cloud and mist; long views fade into haze. Clear spells give golden afternoon light over the fen and the fields.
- **Proposal** (reference values for `world-designer`, not canon): polder grass #6E7B45, ripe grain #C9A85A, flax in bloom #8FA3C8, reed beds #A89A6A, canal water under grey sky #6F7A78, worn cobblestone #7D746A, dark timber #4A3B2E, range rock #6C6A66.

### Lowland palette (WORLD-14)
(Was *Polder palette*; rows added 2026-12-10 for the wild and the woods, marked *new*; all values are design reference, not canon.) Reference albedo values under neutral daylight for the build; natural colour, no grade (PL1, DL1.4). The light changes them, the values do not.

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
| Weathered timber (Goblin wheels, sheds; was mill timber) | #5E5248 | Dark timber (existing) | #4A3B2E |
| ~~Old sail cloth~~ (no windmills) | ~~#C9BEA4~~ | Old timber piling, wet | #3A332C |
| Willow foliage, silvery | #8A9670 | Poplar | #5C6E3E |
| Alder | #4F5E36 | Duckweed | #7E9A3C |
| Oak canopy (*new*, P14-12) | #4A5A2E | Beech canopy (*new*, P14-12) | #5A6B32 |
| Alder carr water, peat-black (*new*) | #3B3A30 | Tussock sedge, rough grazing (*new*) | #6B7440 |
| Wood mantle, scrub (*new*) | #4E5A34 | Leaf litter, forest floor (*new*) | #6A5440 |
| Oak bark (*new*) | #4B4438 | Beech bark (*new*) | #8A8579 |
| Alder bark, wet (*new*) | #3F3A33 | Moss on stems and roofs (*new*) | #5F6B32 |
| Dwarven pump-house stone, weathered (*new*, P14-14) | #6A6761 | Pump-house stone, shaded and wet (*new*) | #5B5853 |
| Lichen on old stone (*new*) | #8A8A6E | ~~Ancient metal, body~~ (none left, user 2026-12-10) | ~~#2F2E2C~~ |
| ~~Ancient metal, worn teeth and axles~~ (none left) | ~~#8E826C~~ | Patched Goblin planks, fresher (*new*) | #7A5E44 |
| Unweathered stone where metal fittings were (*new*, theft sign) | #76736B | Trodden floor and animal track (*new*) | #4E4236 |
| Draught ox, dun / pale (*new*) | #7B6248 / #A08C70 | Draught horse, bay (*new*) | #5C4030 |
| Rope lashing (*new*) | #9A8A68 | Common iron strap, rusted (*new*) | #7A4A32 |
| Faded paint on salvaged planks (*new*, P14-17) | #8A4A3E / #A8884A | Falling and white water (*new*) | #C8CCC8 |

**Light and sky over the lowland** (reference for the three moods this build shows; the moods themselves are canon, the numbers are design):
- **Grey day** (the usual Flauma day): unbroken low cloud, base 300–600 m, underside #8E9497, sky near the horizon #A9AEB0; soft, shadowless light; water reads as pale grey sheets; visibility 6–12 km, the far fen and woods dissolve into grey, no hard horizon line.
- **Misty morning**: radiation mist 2–10 m deep lying in the fields, over the fen and the meres, and thickest in the carr, #C8CCCB; dike crowns, pump-house towers and Goblin wheels, willow heads and the woods rise out of it; above it a pale clear or hazy sky; sun low in the east-north-east, warm #F2D7B0 where it lights the mist top; below the mist top, visibility 50–200 m.
- **Golden afternoon** (PL5, a clear spell): sun low in the west; in high summer (this build) a low afternoon sun stands in the **west-north-west**, in spring and autumn in the west-south-west (real sun path, PL2.1); warm #FFD9A0; clear sky deepening from #C9CFD0 at the horizon to #6F93BE overhead, with a few high, thin clouds; long shadows of dikes, pump-houses and wheels, willow rows and wood edges across the fields and the reed; haze still softens everything beyond 6–8 km (the basin's damp air never gives crisp distance).
- The **sky fills most of the frame** in open views over the fen and the farm islands: nothing in the basin rises above the horizon except dikes, trees and woods, the squat pump-houses in the west and the tall Goblin wheels in the east, and, far off, the range and the cities with their great cloth halls (the user chose no belfry; any other city towers are not canon). Woods and carr are the big dark masses of the land: on a grey day they read as near-black bands on the horizon, in golden light their sunlit edges glow and their shade is deep.
- **Under the canopy** (*new*, 2026-12-10): in the carr and the woods the light is dim and green, 5–15 % of open-ground light on a grey day, with sun flecks on clear days; mist lingers longest in the carr; the edge of a wood is a sharp step from open, bright fields into shade.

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

### ~~Windmills and dikes~~ (superseded 2026-12-10: no windmills)
- ~~Windmills stand on the dikes across the polders (user). (2026-12-10: the dikes are now local; the mills stand on the farm islands, on their ring dikes and on low mounds among their fields.)~~ superseded by the user later on 2026-12-10: **WORLD-14 has no windmills.**

#### ~~Windmills (WORLD-14)~~ (superseded 2026-12-10)
- ~~**Two kinds of mill** (P14-3, **accepted by the user 2026-12-10**), both timber: **Post mill** (grinds grain; whole timber body about 5 × 7 m, 8–9 m tall, on a post and trestle on a mound; ridge 12–14 m; four lattice sails 22–24 m; tail pole) and **Drainage mill** (thatched or boarded pyramid base 5–6 m with a turning cap, sails 16–18 m, scoop wheel and outlet sluice on the ring dike).~~
- ~~**Placement**: mills only on the farm islands: one or two post mills per village island, more around the cities; a drainage mill at each ring-dike outlet; 0–6 mills in sight; never two closer than 300 m. (Earlier: a mill every 1–3 km along the main dikes.)~~
- ~~**Sails turn** when there is wind (above about 3 m/s), 8–14 turns a minute, facing the wind; about one in four stands still. Every mill old: grey weathered boards (#5E5248), sagging sail cloth (#C9BEA4), moss on the north side.~~
(Full earlier text in git history, commit e47c48a.)

### Pump-houses and water-wheels (WORLD-14)
Canon (user, 2026-12-10, "Both, by place"): **no windmills**. Near the mountains, on the **western** farm islands, stand **old dwarven pump-houses**: squat stone towers built long ago. They still work, but **no one can repair them, because the metal ran out**. In the **low east and along the sea** stand **Goblin water-wheels and lifting screws**: tall, crooked wooden wheels that Goblins build and patch, driven by the creeks and the small tide. **Both do both jobs: they grind grain and drain water.**

Canon (user, later on 2026-12-10): "most of them are now powered by oxen or horses but they used to be powered by the powerful dwarven metal (unnamed) but that metal was stolen over time", and "there is no more dark dragon metal". So the pump-houses are **driven by oxen or horses walking a circle inside the tower**; the dwarven metal that once drove them was **stolen over time** and **none of it is left or seen anywhere**. About **1 in 8 pump-houses is broken and silent**, its island slowly going back to reed (P14-16, accepted). The **Goblin water-wheel** is accepted as proposed (P14-17). (~~with slow gears of the old dragon-forged metal~~, superseded 2026-12-10.) Everything else below is layout or **PROPOSAL**.

- **PROPOSAL P14-13 Where each kind stands** (not asked yet). By distance from the foot of the range (west **and** south: the great tunnel shows the Dwarves worked in the southern range too):
  - **Pump-house belt**: farm islands within about **40 km of the range foot**. Duergate's farm ring, the showcase island F1 (about 25–30 km out) and, by distance, Riychsel's ring (about 37 km from the southern range).
  - **Mixed belt**, 40–60 km out: each island has one kind or the other, pump-houses rarer toward the east; Gwandul's ring (about 55 km) has both.
  - **Wheel belt**: farther than 60 km from the range foot, and anywhere within 15 km of the inland sea shore: Ruggia, Macalin, Scluiys and Danverp rings, the shore islands and the marsh bay.
  - A Goblin wheel needs **flowing water** (a river, creek or tidal creek) to turn. A pump-house, now animal-driven, needs only **somewhere to pour its water**: a creek, river or mere just outside the island's dike (~~both kinds need flowing water~~, 2026-12-10). An island that needs no draining, such as F2 on its sandy rise, has no machine; its people carry their grain to the next island's.
  - **Numbers**: no new pump-house can be built, so a western island has the one (rarely two) it had when the Dwarves left, and a western city ring has 2–6. Goblin wheels are many and cheap: one or two per eastern village island, 4–12 in a city ring, and odd ones standing alone on tidal creeks. Never two machines within 300 m. From an open view over the fen, 0–4 are in sight, nearly all of them tiny.
  - If rejected: the user names the line between west and east.
- **P14-14 The dwarven pump-house** (changed by the user 2026-12-10: animal drive; the shape and deep age below are the layout of the changed proposal).
  - **Shape**: a squat **octagonal** tower of dressed stone, about **11 m across** and **9 m to the cornice**, its walls battered (leaning in about 1 : 8), with a heavy corbelled cornice and a low stepped stone cap to about **13–14 m**. It stands astride the island's **ring dike** (or on its river bank where there is none), so it reads as a block, not a slender tower. A band of plain, deep-cut geometric carving under the cornice, worn almost smooth. Stone from the range, grey (#6A6761), darker and wet at the foot (#5B5853), lichen (#8A8A6E) and moss on the north side.
  - **How it is driven** (user): **oxen or horses** walk a circle inside the tower. Layout (**proposal**): the floor inside is about 8.4 m across; the animals walk a **3 m-radius circle**, each yoked to a timber **sweep** on a tall vertical timber shaft; high on the shaft a big timber **crown wheel** (about 5 m across, wooden cogs) turns the millstones on the upper floor and a **chain of timber buckets on rope** that lifts the island's ditch water out of the **collecting pool** at the tower's island-side foot and pours it from the **stone spout** on the creek side, a steady fall of white water (#C8CCC8) 2–3 m into an **outfall ditch** (stone-lined, 3–4 m wide) that runs to the creek. The gearing is all **human timber work** (#4A3B2E, #5E5248) with rope and **rusted common iron** straps (#7A4A32). Two animals work at a time on opposite sweeps (a single one in a small house), about 0.6 m/s, so the shaft turns about **2 times a minute**. **Oxen** (dun to pale, #7B6248 / #A08C70) or **horses** (bay, #5C4030), by island (**proposal**: oxen on most, horses on the richer ones). They work **from dawn to dusk**; at night the house is still and the spout dry (**proposal**). A **second pair rests** in a small railed paddock beside the lean-to, with a water trough (**proposal**: shift change). (~~Creek current through a weir, leat and undershot wheel~~, withdrawn 2026-12-10 by the user's answer.)
  - **What the player sees move**: through the tall arched opening on the island side (about 4.5 × 7.5 m), the **animals plodding round** and the **crown wheel turning** above them in the dim inside; the trodden ring of the floor; water pouring from the spout on the creek side; the resting pair in the paddock. Sound (WORLD-25): creak and knock of timber cogs, hooves on the trodden floor, the driver's call, buckets slopping, falling water.
  - **Signs of the theft** (user: "that metal was stolen over time"; to be **subtle**, never a looted ruin): rows of **empty bolt sockets** in the stone on the lintel and round the arch; **paler, unweathered patches** (#76736B against #6A6761) in the shape of the plates and brackets that once sat there; a big round **empty bearing seat** in the stone above the arch inside, its edge polished by old turning and scarred by **pry marks**, now bridged by a timber beam; old **metal-sized slots** packed with timber wedges; the spout's lost metal lining replaced by a **timber trough**. Nothing says who took it (not canon; see the loremaster follow-up).
  - **Deep age**: the stone is dwarven and precise but old; everything working in it now is human and later: a timber lean-to store against the north side, a replaced wooden door, patches of brick and rough fieldstone in the stonework, a worn path from the arch to the paddock, a tethering post. Human millers keep it running.
  - It must read as a **working machine**, never as a ruin, keep or chapel: the animals at work, the falling water, the trodden path and the lean-to are what tell it apart.
- ~~**PROPOSAL P14-15 The look of the ancient metal**: dark, blue-black to bronze-black (#2F2E2C), never rusted, worn to a dull sheen (#8E826C) on the gear teeth and axles; no glow, no runes, no heat colours.~~ **Changed by the user 2026-12-10**: "there is no more dark dragon metal". **The metal is not visible anywhere on screen**; it is all gone. Only its absence shows (sockets, pale patches, the empty bearing seat). Any metal the player sees is later common iron, and it rusts (#7A4A32).
- **P14-16 Silent pump-houses** (accepted by the user 2026-12-10). About **one in eight** pump-houses is broken and silent: no animals, the gearing still, the spout dry, the outfall silting up, and its island is slowly going back to the wild: reed creeping into the lower fields, ditches choked, willows unpollarded. Why each one stopped is **proposal** (a broken shaft or crown wheel no one mended, the island's people gone); it is never shown as the metal failing, since there is none. None in WORLD-14's viewpoints.
- **P14-17 The Goblin water-wheel** (accepted as proposed by the user 2026-12-10).
  - **Shape**: a tall, crooked timber **undershot wheel**, **10–14 m across** and 1.5–2.5 m wide, standing in a timber race on a creek, river arm or tidal creek at the island's edge, its axle on two leaning timber trestles; the rim out of round, spokes of different woods, paddles mismatched and some missing, rope lashings (#9A8A68) and rusted iron straps (#7A4A32), a visible wobble as it turns. Beside it, on the bank, a **grinding shed on stilts** (about 8 × 6.5 m, two storeys, steep roof patched with boards and reed), joined to the axle by a crooked shaft and wooden gears; and one or two **lifting screws** (wooden Archimedes screws, 0.9–1.2 m across, 6–9 m long, at about 30° in open timber troughs) lifting the island's ditch water over its low dike into the creek. Overall 12–16 m high, so the wheels mark the eastern islands from afar.
  - **Driven** by the creek current; on tidal creeks by the **ebb** (the small tide, under 0.5 m, empties the creeks with a steady pull). Tide wheels **stand still at slack water and on the flood**, twice a day (the build shows them turning: ebb). 2–5 turns a minute, with dripping paddles and spray at the bottom.
  - **Goblin touch**: Goblin wheelwrights build, own and patch the wheels and take a share of the grain as toll; human farmers use them. Patches are fresher planks (#7A5E44) among grey ones (#5E5248), and a few salvaged planks still carry faded paint from city work (#8A4A3E, #A8884A); some wheels carry a small showy flourish, a carved and once-gilded finial or a painted sign of the owner (Goblin taste for show, Codex AR8.2), now faded. Never new, never bright (P2.1).
- **Placement and look are the same everywhere in the belt**; local variety comes from size, wear and patches, not from new types.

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
- Sheep flocks with shepherds; fields of grain and flax; ~~windmills on the dikes~~ (no windmills, user 2026-12-10: dwarven pump-houses in the west, Goblin water-wheels in the east and along the sea, see *Pump-houses and water-wheels*); **wooden villages along the canals** with barge traffic (user).

### People and daily life
- **Hundreds of people** with **daily routines**: out to the fields and quays at dawn, crowded markets at midday, home at dusk; carts on the roads and barges on the canals. Believable from about 20 m; no face close-ups (user).

### Walk-up townsfolk
- A few people the player can walk up to: dialogue in a **text box** about **daily life and trade**, and **rumours and lore**; some of them **trade** (buy and sell simple goods). No free AI-written conversation (user).
- Which goods and what money: *decide later*. **Proposal:** wool, cloth, linen, flax, bread, smithed tools.

## Creatures
- **Sheep** everywhere in the countryside and on the salt marsh (user).
- **Water birds:** herons, storks, geese, gulls (user).
- **Farm and draft animals:** barge and cart horses, cows, dogs, pigs (user); **oxen or horses** working the dwarven pump-houses (user, 2026-12-10).
- **Wild marsh life:** frogs, otters, deer (user).
- **Dragons** lived in the range in the past and gave the fire to forge the ancient metal; none live there now (implied by the user; to confirm). Codex history: [H1.4](../codex/history.md). **Proposal:** real-world anatomy for all animals; the Codex does not decide creature anatomy yet (open question in Design language; DL2 covers landforms and plants only).

## Ambient effects and sound
- Mist banks that lie over the fields at dawn and lift; drizzle; frozen canals in winter (user).
- **Proposal** (sound, *decide later* with the user): wind in the reeds, water birds, sheep and their bells, ~~creaking windmill sails~~ (no windmills, 2026-12-10) the creak of timber cogs, hooves, a driver's call and falling water at the dwarven pump-houses (~~the deep slow grind~~, 2026-12-10), the creak, splash and drip of Goblin wheels, barges and cart wheels on cobbles, market bustle, smith hammers; silence, dripping water and echoes in the tunnels and halls.

## Player route
- **Decide later:** start point, route, sightlines and focal points. **Proposal:** start on a dike in the countryside with Ruggia's cloth hall on the horizon to the east and the coastal range to the west, the great tunnel's mouth visible in the range.
- What the player does: walk, talk to townsfolk and trade (user). ~~Riding or taking barges: *decide later*.~~ decided 2026-12-09 (user): walk, ride a horse, take canal barges, and map travel between cities.
- Water is not a wall (user, 2026-12-09): ditches are **waded**, canals and rivers **swum** slowly, frozen water **walked on** in winter.

### Farm island route (WORLD-14)
(Was *Polder route (WORLD-14)*; revised 2026-12-10. The 2026-12-09 showcase polder with canals C1, C2, dikes D1–D3 and mills M1–M5 is withdrawn with the polder grid. Later on 2026-12-10 the mills M1–M3 of F1 were replaced by the dwarven pump-house PH1, and the Goblin wheel GW1 was added at the VP5 shore: no windmills, user.)
- **Start** (for this build): on the ring dike RD1 of the **showcase farm island F1**, at its north-west corner, looking north-west over the wild fen: grazed foreland and the mere ME1 below, reed to the horizon, dark lines of carr and wood, the poplars of the next island (F2) a few dark strokes on the horizon. Turn round and the island lies behind: crooked fields, willow rows, and at the dike's south-west end the squat stone pump-house PH1. (~~the mill of the next island (F2) tiny on the horizon~~; ~~two post mills and the drainage mill on the dike~~: no windmills, 2026-12-10.) The world is open in every direction.
- **Showcase farm island** (layout only, no lore; positions in metres, *Map frame* above): on the north-west levee of river R3, about 30 km east of the range foot (sketch v9 around px 680, 633). It is part of the generated land, with these features fixed in the control map so that the viewpoints always find them:

| Feature | Where (metres) | Size |
|---|---|---|
| Farm island F1 | centred (−2,000, 20,500), long axis along R3 (SW–NE, heading 48°) | about 3.4 × 2.0 km (5–6 km²), lobed edge ±150 m; about 450 fields |
| Village site V1 (empty until WORLD-18; a grazed green in this build) | (−1,500, 21,300), on R3's levee | 170 m radius |
| Ring dike RD1 | along F1's north-west and west edge, from about (−2,300, 19,400) round to (−3,300, 21,700) | about 3 km; crown +2.2 m above the fields; lane on the crown; grazed foreland 40 m outside |
| ~~Post mill M1, drainage mill M2, post mill M3~~ | withdrawn 2026-12-10 (no windmills) | |
| Dwarven pump-house PH1 (F1's only machine: grinds F1's grain and lifts its ditch water over RD1 into K1; worked by two oxen, a second pair resting) | astride RD1 on its south-west stretch, (−3,516, 21,368); arch faces the island (east-north-east), spout faces K1 (west); paddock against the lean-to on the north side | tower 11 m across, cap 13.5 m; animal circle 3 m radius; crown wheel about 5 m; paddock about 9 × 8 m |
| PH1's outfall ditch | from the spout about 120 m to K1 at (−3,606, 21,449) (~~weir, leat and tail race~~: withdrawn 2026-12-10, the pump-house is no longer water-driven) | 3–4 m wide, 1 m deep, stone-lined |
| Mere ME1 | outside RD1, centred (−2,980, 19,430) | 900 × 520 m, ragged edge; grazed margin between dike and water |
| Open fen FN1 | north-west of F1, centred (−5,800, 16,800) | about 12 × 10 km of reed, meres and small carr clumps, no wood |
| Farm island F2 (a small island on a sandy rise in FN1; on its sandy rise it needs no draining, so no machine **[P14-13]**; a poplar line along its lane) | centred about (−8,900, 13,400) (~~with post mill~~, 2026-12-10) | island about 1.8 × 1.4 km |
| Oak/beech wood W1 on a sandy rise | centred (0, 18,350), long axis SW–NE; its south-west end meets F1's north-east fields | about 3.6 × 1.4 km; canopy 22–32 m |
| Alder carr C1 | west of F1, centred (−4,250, 21,860), along creek K1 | about 2.0 × 1.8 km |
| Creek K1 | from FN1 south past F1's west end, through C1, into R3 at about (−2,800, 22,750) | 8–10 m wide, winding |
| Creek K1 at PH1 | K1 swings to within about 120 m of RD1's south-west stretch, below PH1 | 8–10 m wide |
| R3 reach beside F1 | channel about 70 m wide meandering 250–350 m either side of the line (−4,320, 24,480) → (11,760, 10,080) | inner-bend mud bars, reed fringe |

- **Sightlines**: from RD1 over the fen to the horizon (sky 50–60 % of the frame, flat-ground estimate); PH1 against the dark carr C1 behind it; poplar lines mark the other islands across the fen (and, in the east, the tall Goblin wheels); the dark wall of W1 closes the island's north-east side; the range closes the western horizon as a pale band (WORLD-15). Eye-catchers: (~~turning sails~~) the oxen plodding round inside PH1's arch and its falling water (~~PH1's turning gear~~, 2026-12-10), the bright water of meres and the river, the dark mass of the woods, the low sun through mist.
- **Walk**: along RD1 from the start south to PH1 at its south-west stretch (about 30 minutes on foot; ~~past M2~~), past the oxen in their paddock and the arch where the working pair walk their circle, round the tower to the spout and its outfall ditch to K1 (~~the leat and the weir~~, 2026-12-10), back down into the fields, along a lane between willow rows east to the edge of W1, south to the village site V1, down to R3 to wade in the shallows. (~~along a lane to M1 … V1 and M3~~, 2026-12-10.) Further afield, the viewpoints jump to the inland sea shore.
- **Shore island and Goblin wheel (VP5; layout only)**: so that one viewpoint shows the eastern machine, a small village island **S1** (about 1.4 × 1.0 km, on the higher ground just behind the shore ridge, centred about (58,500, 12,200), behind the VP5 camera and out of its frame) drains through a cut in the ridge into a tidal creek that runs **north–south** behind the reed fringe. The Goblin wheel **GW1** **[P14-17]** stands on that creek at about **(59,404, 12,440)**, 130 m east-north-east of the VP5 camera, its wheel plane north–south so it faces the camera; grinding shed on stilts on the west bank just north of the wheel; one lifting screw south of it. Fixed in the control map like F1's features.
- **Hidden boundary in this build**: there is none inside the basin. On the inland sea the player can wade out over the mudflat to about 1 m depth and is then gently stopped (ADR 0003: the open sea stops at the shore). The range (WORLD-15) is the western edge; north and south edges are *decide later*. Dense carr and wood slow the player (wading, undergrowth) but never wall them in.

- Hidden boundary: the sea beyond the range, the inland sea in the east; the north and south edges *decide later*.

## Build slice
The whole region is in scope (master's decision, 2026-12-09); how it is sliced is the architect's job. Stories under **WORLD-13**:
- WORLD-14 polder lowland under a big sky (title change proposed 2026-12-10: "the wild lowland and its farm islands"; see `world/requirements/flauma.md`). **Build spec: `world/build-specs/WORLD-14-flauma-polders.md`** (world-designer, 2026-12-09, revised 2026-12-10 for the wild lowland); greybox prototype `world/prototypes/flauma-polders.html` (revision 3, 2026-12-10: windmills replaced by a dwarven pump-house and a Goblin wheel; revision 4, 2026-12-10: PH1 driven by oxen, no metal, no weir or leat).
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
