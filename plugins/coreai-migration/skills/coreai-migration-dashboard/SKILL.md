---
name: coreai-migration-dashboard
description: Use only for CoreAI design-system migration tracking - opening the dashboard, answering migration-status and scanned-impact questions, previewing a CoreAI package upgrade, guiding a confirmed migration or upgrade into a worktree session, or completing a mapping or triage request.
---

# CoreAI migration dashboard

The `coreai-migration` canvas reports migration status from deterministic scans. Use it to read
status and to supply evidence-backed suggestions. Never treat your own judgment as completion.

## Check a component or review migration scope

1. Open or focus the canvas with `open_canvas` (`canvasId: "coreai-migration"`) and input
   `{ "component": "<exact component name>" }`. Pass `repoPath` only when the portal is not the
   session's working directory.
2. Call `get_component` with the component name. If the inventory is empty, call `refresh` once and
   retry. If the name is not present after refresh, say it was not found rather than guessing at a
   similarly named component.
3. Report its status, legacy and CoreAI uses, files, owner, flags, linked PRs, migration blockers,
   and the scan commit/PR-check freshness. Treat the returned locations as static scan evidence:
   they are not a dependency graph or a prediction of runtime or behavior impact.
4. For requests like “start migrating Button,” do not edit files or create a session in this
   conversation. Show the focused canvas and explain that **Start migration** opens a confirmation
   with the scanned uses, style flags, warnings, and blockers. A session is handed off only after
   the person confirms in that dialog.

## Read status

1. Open the canvas with `open_canvas` (`canvasId: "coreai-migration"`). Pass `repoPath` only when
   the portal is not the session's working directory.
2. Call the `get_summary` action. Call `refresh` only when the user asks for current data or the
   summary has no scan; refreshing uses no AI but runs `git fetch` and the GitHub CLI.
3. Report totals with their freshness: the scanned commit and when PR status was checked. Say
   when either is stale or unavailable instead of presenting it as current.
4. Use `status_report` when the user wants a shareable Markdown summary.

## Complete a suggestion request

The dashboard sends a request naming the canvas instance and a `kind` (`mapping` or `triage`).

1. Call `get_ai_context` with that `kind`. Work only on the returned candidates.
2. Load the published `coreai-ds-fluentui-react` skill guidance before choosing CoreAI components.
   Do not invent components or props.
3. Read only the files needed to decide each candidate.
   - **mapping:** suggest a CoreAI component only for a clear equivalent. Cite the custom
     component's definition and at least one usage.
   - **triage:** classify each override as `likely-removable` (CoreAI props or tokens cover it),
     `likely-intentional` (product-specific need), or `needs-decision`. Cite the style definition.
4. Call `save_suggestions` once with all items. Give each a concise rationale, a confidence, and
   evidence as `{ path, line }` from the scanned commit. Skip candidates you cannot support.
5. Report how many were saved and any the dashboard rejected, with its reasons.

## Preview a package upgrade

For "upgrade CoreAI" or "create an issue and PR to update CoreAI," open the dashboard overview
and call `get_upgrade`. Follow `coreai-migration-upgrade` for the preview and confirmed work.
Do not create an issue, PR or session from the initial prompt; the user confirms publication in
the canvas's **Upgrade CoreAI** dialog.

## Hand off a migration or upgrade request

The dashboard sends a request when a person confirms **Start migration** or **Create issue and
draft PR** for a package upgrade. It includes a brief between `<<<MIGRATION_BRIEF` and
`MIGRATION_BRIEF>>>`. An upgrade brief explicitly authorizes creating/reusing an issue and
opening a draft PR after successful checks; an ordinary component brief does not.

1. Find the named project with `list_repositories`. If none matches, report that instead of
   guessing.
2. Create one worktree session with `create_session`, passing the brief unchanged as
   `kickoff.prompt`. Don't migrate the component in the dashboard's conversation.
3. Reply briefly with a link to the new session. If creating it fails, say so; the person can
   clear the request in the dashboard and try again.

## Boundaries

- Do not edit files, approve suggestions, change the manifest, create issues or open pull requests while
  completing a suggestion request or handing off work. A person approves suggestions in
  the dashboard. A component-migration session asks before opening a pull request; a confirmed
  upgrade session is already authorized to open a linked draft PR after successful checks.
- If this repository has its own migration-tracking guidance, follow it first and report
  conflicts rather than overriding it.
- Do not claim a complete blast-radius or breakage analysis: the scanner does not model runtime
  dependencies or behavior.
