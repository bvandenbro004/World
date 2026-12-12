# Flauma master handover

Updated by the master chat after each step. If a session stops (usage limit, restart), the next one resumes from here.

## Where we are (2026-12-12, paused at the user's 70% usage mark)
- Epic WORLD-13 Flauma; branch `region/flauma`.
- Delivery: builds are published to the claude.ai artifact "Flauma: the wild lowland and its farm islands" (slug f423d746-ea69-4e68-9d2f-df6b3a6ec582, last version 1797080643-2608). The user checks looks on the M1; no screenshot/critic loop.
- WORLD-26 (M1 test): merged, PR #4, In Review.
- WORLD-14 (wild lowland): built on `feature/WORLD-14-wild-lowland` (round 3 at 2add101: trees, distant woods, mist). Jira In Progress. Not yet reviewed or merged; waiting for the user's OK on the look.
- WORLD-46 (traveller, hippogriff ride and flight, M map): built on `feature/WORLD-46-traveller-hippogriff` (branched from WORLD-14, latest d4f19ce + any WIP snapshot). Jira In Progress.
  - OPEN BUG: M opens the map only while walking on foot (index.js keydown: `mode === 'walk' && !jumping`). Make it work while riding, flying and in free flight; check createMap errors and iframe focus. A world-dev fix was stopped mid-way.
  - Proposals for the user: hippogriff look, traveller look, flight speed ADR 0004 amendment (approved by master), map city names from sketch v9.

## Next steps
1. Fix the M map bug (world-dev), rebuild, republish the artifact.
2. User walks WORLD-14 + WORLD-46; collect feedback; fix rounds.
3. reviewer: WORLD-14 PR into `region/flauma`, then WORLD-46 PR; Jira to In Review.
4. loremaster: hippogriffs in the Codex; stolen magical dwarven metal (C4, H1.5); pump-house in AR2.3; glossary Pump-house / Goblin wheel; P5.1a farmland share.
5. Jira follow-ups: WORLD-18 AC (Danverp at river mouth), WORLD-13 quests/combat wording, WORLD-19/22 Duergate at the halls, WORLD-38 pump-houses/wheels/animals; riding/barges now partly in WORLD-46.
6. Then WORLD-15 (the range).

## Working rule (user, 2026-12-11)
Work until the usage limit nears; then commit work in progress and update this file; resume when the limit resets.
