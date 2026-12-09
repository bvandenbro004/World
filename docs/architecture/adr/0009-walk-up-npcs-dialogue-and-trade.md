# 0009 Walk-up NPCs: written dialogue and simple trade as data, shown in a page overlay

Status: **accepted** (user, 2026-12-09) (architect, 2026-12-09). Epic: Flauma (WORLD-13). Answers A4, A8.
Amended 2026-12-09 (architect) after the user's map v9 and travel/time/water decisions; decisions unchanged unless marked.

**In plain words:** some townsfolk can be talked to: walk up, press a key, and a text box shows what they say, with a few answers to pick. Some sell and buy simple goods for coins; what you carry is remembered on your computer. All lines are written by people (the user approves the lore), not made up by an AI.

## Context
- R-16/R-17: a few walk-up NPCs with text-box dialogue (daily life and trade, rumours and lore) and simple buy/sell; no free AI conversation, no face close-ups. Who they are, the goods and the currency are *decide later* (content).
- Text must be sharp and readable; no font files may be shipped.
- `E` is already "up" in free flight.

## Options
- Text rendering: (a) draw text on the GPU (needs a generated font atlas; hard to make crisp), (b) **HTML overlay** (recommended: the page's own text with system fonts, crisp, accessible, cheap).
- Dialogue storage: (a) code per NPC, (b) **a compact data format** (recommended): NPC id → lines and choices, with simple conditions (time of day, season, what the player has bought) and trade lists.

## Decision
- **Interaction**: while walking, looking at a talkable NPC within 3 m shows a small prompt; `E` (or a click / tap) opens the text box; walking away or `Esc` closes it. In free flight there is no talking, so `E` keeps its flight meaning. `E` is the one "use" key: talk, mount or dismount a horse, board or leave a barge (ADR 0007); the prompt says which. The NPC stops its timetable, turns toward the player and idles; the camera does not move in.
- **Text box and trade panel**: HTML overlay in the page (same as the menu), styled to suit the Codex (worn paper or dark wood, no glow). Trade panel: the NPC's goods with prices, the player's pack and purse; buy and sell. No crafting, no quests (out of scope).
- **Data** (`regions/flauma/dialogue.js`): written lines, choices and trade lists per NPC, a few dozen KB at most. Lore in it comes from `world/` and is approved by the user via `loremaster`; nothing is invented silently.
- **Persistence**: inventory, coins and which lines were heard are saved locally in the browser (localStorage), like the detail level.

## Consequences
- Very cheap at runtime (well under 0.1 ms; DOM only while the box is open).
- WORLD-23 needs content before it can be built: who the talkers are, their goods and the currency (parked content questions).
- The dwarf met in the halls (WORLD-22) uses the same system.
