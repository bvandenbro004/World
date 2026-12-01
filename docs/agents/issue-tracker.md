# Issue tracker: Jira

Issues live in Jira Cloud, site `brechtvandenbroeck8.atlassian.net` (cloudId `e20a4b23-9d9e-445c-8b52-41ff65bde180`), project **WORLD**. Use the Atlassian MCP tools (`createJiraIssue`, `editJiraIssue`, `getJiraIssue`, `searchJiraIssuesUsingJql`, `addOrEditJiraIssueComment`, `transitionJiraIssue`; `createJiraIssueLink` via `executeWrite`). Story/epic conventions: `.claude/skills/jira-stories/SKILL.md`.

The user's accountId (the "driving dev" for claims): `712020:70020821-77f3-4f6d-89be-6b9fe634632c`.

## Wayfinding operations
Used by `/wayfinder`.
- **Map**: an **Epic** labelled `wayfinder:map`. Its description holds Destination / Notes / Decisions so far / Not yet specified / Out of scope.
- **Child ticket**: a **Task** whose `parent` is the map epic, labelled `wayfinder:<type>` (`research` / `prototype` / `grilling` / `task`) and nothing else.
- **Blocking**: native Jira link `Blocks` (`createJiraIssueLink`, linkType `Blocks`, inwardIssue = blocker, outwardIssue = blocked). Create all tickets first, then wire links in a second pass.
- **Frontier query**: JQL `parent = <MAP-KEY> AND statusCategory != Done AND assignee IS EMPTY ORDER BY rank ASC`; drop any whose `is blocked by` links point at an issue that isn't Done (check with `getJiraIssue` view `evidence`, `fields.issuelinks`). First remaining wins.
- **Claim**: set assignee to the user's accountId — the session's first write.
- **Resolve**: post the answer as a comment, transition to **Done**, then append `- [<title>](<url>): <gist>` to the map's Decisions so far.
