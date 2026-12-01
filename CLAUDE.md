# The Continent (fork of Abyssal Garden)

A fantasy continent you can walk through in the browser, built region by region with Abyssal Garden's technique: WebGPU, no engine, everything procedural, one HTML file per region. Engine conventions: `.claude/skills/webgpu-world/SKILL.md`. Architecture and decisions: `docs/architecture/`. World bible: `world/`; its top layer is the **World Codex** (`world/codex/`), binding for everything else.

## Planning: Jira
- Site: brechtvandenbroeck8.atlassian.net, Kanban project **WORLD** ("Magical-World"). Conventions: `.claude/skills/jira-stories/SKILL.md`.
- **Epic** = a region or a cross-cutting engine capability (e.g. "Flauma & the western ranges", "Engine: walking on terrain").
- **Story** = one buildable, viewable slice ("Flauma: coastal mountain range terrain", "Silent Lake water"). Each story names its region spec section and has acceptance criteria the user can check by walking through it.
- **Task** = engine or tooling work that isn't directly visible.
- Board columns: To Do → In Progress → In Review → Done. The master moves cards; the user moves cards into Done after walking through the build.

## How we work: one master chat per region epic
The master plans, talks with the user, updates Jira and `world/`, and delegates to the agents in `.claude/agents/`. It doesn't write engine code itself. **Jira and `world/` are the memory, not the chat.**

### Phase 0: World Codex (before any region)
Built together with the user via the `wayfinder` skill. The map is the Jira epic **World Codex** (WORLD-1) (label `wayfinder:map`); each child Task is one decision ticket. Run in its own master chat: `/wayfinder` with the map, one ticket per session. `loremaster` prepares questions and prototypes and writes the outcome into `world/codex/`; the master asks the user and posts the resolution. Gate: no region requirements start until the gate chapters in `world/codex/README.md` are done. World-level questions that come up later become new tickets on the map.

### Starting or resuming an epic
1. Ask which epic this is. Read its Jira epic, `world/requirements/<epic>.md` and `world/regions/<region>.md`.
2. If `region/<name>` doesn't exist, create it from `main` and push it.

### Requirements first (every new epic, and any big new idea)
1. `requirements-analyst` runs the `grill-with-docs` interview: it returns a few questions at a time, the master asks the user, and feeds the answers back. The log lives in `world/requirements/<epic>.md`, so the interview can span many chats.
2. When every branch is decided or parked, it writes the requirements and drafts the epic and stories. **The user approves the draft**, then it creates them in Jira.
3. `loremaster`: checks the requirements and draft stories against the Codex.
4. `architect`: feasibility check of the requirements, engine tasks needed, and proposed ADRs for big decisions. **The user accepts the ADRs.**

### For each story
1. `world-designer`: region spec section and build spec with 6 fixed viewpoints, from the requirements, with a throwaway `prototype` greybox when scale or mood is uncertain. `loremaster` checks it against the Codex; `architect` adds the implementation outline and budget. **The user approves it.**
2. Branch `feature/<JIRA-KEY>-<short-name>` from `region/<name>`. Move the card to *In Progress*.
3. `world-dev`: builds, screenshots, benchmarks.
4. `visual-critic`: judges screenshots only. Send blockers/majors back to `world-dev`; loop until PASS.
5. Show the user the screenshots and the playable build (published as an Artifact or the HTML file).
6. `reviewer`: review; if clean, commits, opens a PR, merges it into `region/<name>`, comments the PR link on the story and moves it to *In Review*.
7. The user walks through it and moves the card to *Done*.

### Ending an epic
Open the PR `region/<name>` → `main` and merge it once the epic's stories are Done. The master may merge into `main` (user decision, 2026-12-01). World Codex and setup changes go to `main` through a PR too.

## Rules
- Work step by step: after each step, show the result and wait for the user.
- The user is the play-tester and the author of the world. Never invent lore silently; mark proposals.
- Changes reach `main` only through a merged PR, never a direct push. Nobody force-pushes.

## Agent skills

### Issue tracker
Jira, project WORLD; wayfinder maps are epics labelled `wayfinder:map`. See `docs/agents/issue-tracker.md`.

### Domain docs
Single-context: glossary `world/codex/glossary.md`, ADRs `docs/architecture/adr/`. See `docs/agents/domain.md`.
