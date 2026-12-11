# Flauma master handover

Updated by the master chat after each step. If a session stops (usage limit, restart), the next one resumes from here.

## Where we are (2026-12-11)
- Epic WORLD-13 Flauma; branch `region/flauma`.
- WORLD-26 (M1 test): merged, PR #4, In Review; user's M1 PASS (GPU 8.1 ms).
- WORLD-14 "Flauma: the wild lowland and its farm islands": spec approved 2026-12-10; building on `feature/WORLD-14-wild-lowland`; Jira In Progress.
  - world-dev round 1 done (commits 3c004e1, e8b3e29); visual critic round 1 FAIL; round 2 fixes running.
  - User decision 2026-12-11: views stay low and flat (no lookouts).
- Screenshots: scratchpad only (not durable); re-render with `cd source && node build.mjs flauma --dev`.

## Next steps
1. world-dev round 2, then visual-critic again; loop until PASS.
2. Show user screenshots + `flauma.html`; user runs B benchmark on M1.
3. reviewer: PR into `region/flauma`, Jira comment, WORLD-14 → In Review.
4. loremaster follow-ups: stolen magical dwarven metal (Codex C4, H1.5), pump-house in AR2.3, glossary Pump-house / Goblin wheel, P5.1a farmland share.
5. Jira follow-ups: WORLD-18 AC (Danverp at river mouth), WORLD-13 soften "quests/combat out of scope", WORLD-19/22 Duergate at the halls, WORLD-38 → pump-houses, water-wheels and animals; home for riding/barges.
6. Then WORLD-15 (the range) via world-designer.

## Working rule (user, 2026-12-11)
Work until the usage limit nears; then commit work in progress and update this file; resume when the limit resets.
