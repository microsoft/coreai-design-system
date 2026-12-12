---
name: coreai-migration-dashboard
description: Use only for CoreAI design-system migration tracking - opening the CoreAI migration dashboard canvas, answering questions about a portal's migration status, or completing a mapping, triage, or start-migration request sent by that dashboard.
---

# CoreAI migration dashboard

The `coreai-migration` canvas reports migration status from deterministic scans. Use it to read
status and to supply evidence-backed suggestions. Never treat your own judgment as completion.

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

## Hand off a migration request

The dashboard sends a request when a person confirms **Start migration**. It names the component
and includes a migration brief between `<<<MIGRATION_BRIEF` and `MIGRATION_BRIEF>>>`.

1. Find the named project with `list_repositories`. If none matches, report that instead of
   guessing.
2. Create one worktree session with `create_session`, passing the brief unchanged as
   `kickoff.prompt`. Don't migrate the component in the dashboard's conversation.
3. Reply briefly with a link to the new session. If creating it fails, say so; the person can
   clear the request in the dashboard and try again.

## Boundaries

- Do not edit files, approve suggestions, change the manifest, or open pull requests while
  completing a suggestion request or handing off a migration. A person approves suggestions in
  the dashboard, and the migration session asks before opening a pull request.
- If this repository has its own migration-tracking guidance, follow it first and report
  conflicts rather than overriding it.
