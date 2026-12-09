# 0006 Sky, time, weather and seasons: one climate system driven by the region's climate table

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A5, A9, R-18–R-20, Codex PL2–PL4, GC2.2a, GC3.
Amended 2026-12-09 (architect) after the user's map v9 and travel/time/water decisions; decisions unchanged unless marked.

**In plain words:** the weather is not a list of random "scenes". The engine tracks a few real quantities (moisture, cloud, wind, temperature, how strongly cold air is trapped in the basin) and lets them change over the day and the seasons, so mist forms on calm clear nights and lifts by late morning, grey drizzle settles in for days in winter, and storms hit the sea side of the mountains while the basin stays calm.

## Context
- The user wants weather that **makes meteorological sense** (round 3): a trapped basin under an inversion, misty mornings, long grey days with drizzle, hard winters with frozen canals, sea storms that break on the seaward side and only push through passes.
- PL2/PL3: a real day-night cycle and dynamic, area-dependent weather everywhere on the continent, so this is an engine system that every later region reuses with its own climate table.
- Golden afternoon (PL5) must still happen and be reachable for screenshots and viewpoints.

## Options
- (a) **Weather presets** with cross-fades (cheap, but transitions look arbitrary and do not explain mist timing or seaward storms).
- (b) **A few physical variables evolving with simple rules, plus spatial fields** (recommended): believable cause and effect at small cost.
- (c) A real atmospheric simulation on a grid (far beyond budget and scope).

## Decision
- **Clock**: one game clock in the engine. **Decided by the user 2026-12-09:** one in-game day = 48 real minutes; short seasons of about 2 in-game days each (a year ≈ 6.5 real hours). Time and season continue from where the player left (saved locally). The menu has a time-of-day and season chooser, and every viewpoint fixes its own time and weather (default golden afternoon) so builds can be compared.
- **Weather state**: humidity, cloud cover and base height, wind, temperature, precipitation and **inversion strength**, evolving over game time from the region's **climate table** (`regions/flauma/climate.js`: seasonal means, how fast things change, how often fronts come in from the west). Rules give the cause and effect: clear calm night + damp ground → radiation mist at dawn that burns off by late morning; winter + strong inversion → low stratus and drizzle for days; front from the west → storm on the seaward side.
- **Spatial fields**: weather is evaluated per place from the control map: distance and side relative to the range spine, which runs along the west and the south (seaward = storm side, basin = sheltered), height above the water level, nearness to water and low ground (mist pools in hollows and along canals), passes (storms push through).
- **Rendering**: physical sky with sun, moon and stars; aerial perspective; low cloud decks and fair-weather cumulus as a cheap 2.5D layer raymarched at quarter resolution with temporal accumulation; **basin mist** as volumetric fog in a froxel grid lit by sun and sky (High/Medium), analytic height fog on Low; rain, drizzle and snow as particles around the camera; wet and snowy surfaces as shader inputs to every material; lightning and thunder for seaward storms.
- **Seasons**: season drives vegetation state, field state (bare, green, ripe, stubble), snow line and cover, sun path, frozen water and day length. All are shader inputs; nothing is rebuilt when the season changes.
- **Golden afternoons**: the climate table guarantees clear spells, more often in late spring and summer (how often: content, *decide later*); viewpoints can request them.

## Consequences
- Every material and the water shader read the same wetness, snow and frost inputs; this is a shared engine contract.
- Lit windows at night belong to the settlement kit (ADR 0005); WORLD-16's "lit windows in towns" can only be checked once a town exists (suggest moving that criterion to WORLD-17).
- Budget: sky, clouds, mist and precipitation 1.6 ms on M1 High (ADR 0004). Volumetric mist is the riskiest line and is part of the first M1 spike.
- Later regions reuse it with their own climate table (desert, taiga) without engine changes.
