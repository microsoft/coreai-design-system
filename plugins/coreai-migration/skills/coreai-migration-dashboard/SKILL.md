---
name: coreai-migration-dashboard
description: Use only for CoreAI design-system migration tracking - opening the dashboard, answering migration-status, scanned-impact, and design-system pattern-match questions, previewing a CoreAI package upgrade, guiding a confirmed migration, pattern alignment, or upgrade into a worktree session, or completing a mapping or triage request.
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
4. Opening the details of an unfinished component automatically requests current-UI screenshots
   in a separate worktree session, pinned to the scanned commit. The first capture asks how the
   portal gets past sign-in. These images show current work, not a proposed result or design
   verification.
5. **View work details** in the queue opens the component's scanned locations, blockers, and
   available screenshots. **Review overrides** opens style-only work without starting a migration;
   the person can review the flagged location and decide whether to change code or approve an
   exception. For requests like “start migrating Button,” do not edit files or create a migration
   session in this conversation. Explain that **Start migration** is offered only when legacy
   imports need migration and opens a confirmation with scanned uses, style flags, warnings, and
   blockers. A migration session is handed off only after the person confirms in that dialog.

## Read status

1. Open the canvas with `open_canvas` (`canvasId: "coreai-migration"`). Pass `repoPath` only when
   the portal is not the session's working directory.
2. Call the `get_summary` action. Call `refresh` only when the user asks for current data or the
   summary has no scan; refreshing uses no AI but runs `git fetch` and the GitHub CLI.
3. Report totals with their freshness: the scanned commit and when PR status was checked. Say
   when either is stale or unavailable instead of presenting it as current.
4. Use `status_report` when the user wants a shareable Markdown summary.

## Complete a suggestion request

The dashboard sends a request naming the canvas instance and a `kind` (`mapping`, `triage`, or
`complexity`).

1. Call `get_ai_context` with that `kind`. Work only on the returned candidates.
2. Load the published `coreai-ds-fluentui-react` skill guidance before choosing CoreAI components.
   Do not invent components or props.
3. Read only the files needed to decide each candidate.
   - **mapping:** suggest a CoreAI component only for a clear equivalent. Cite the custom
     component's definition and at least one usage.
   - **triage:** classify each override as `likely-removable` (CoreAI props or tokens cover it),
     `likely-intentional` (product-specific need), or `needs-decision`. Cite the style definition.
     Approving `likely-intentional` records an exception and does not change product code; the person
     must make that decision.
   - **complexity:** estimate attention as `required`, `intentional-no-change`, `blocked`, or
     `unknown`, and complexity as `low`, `medium`, `high`, or `unknown`. Base both on the cited
     scanned source; use `unknown` when evidence is insufficient. `intentional-no-change` is only a
     suggestion and never approves an exception or completes work.
4. Call `save_work_assessments` once for `complexity`, or `save_suggestions` for `mapping` and
   `triage`. Give each a concise rationale, confidence where supported, and evidence as
   `{ path, line }` from the scanned commit. Skip candidates you cannot support.
5. Report how many were saved and any the dashboard rejected, with its reasons.

## Check or align a design-system pattern

Patterns are the templates listed in the published CoreAI `llms.txt`, such as EmptyState,
FilterableList, React Router, and ShellAndNavigation.

1. For "which patterns do we match?", open the canvas with no `pattern` input and call
   `get_patterns`. For one pattern, open it with `{ "pattern": "<name>" }` and call
   `get_pattern`. If the name isn't documented, say so and list the documented patterns.
2. Report each status with its check type. Only mismatches come from reliable code signals;
   review items are name or composition matches a person must confirm, and "Not checked
   automatically" means the plugin has no rules for it. Say when the catalog is the bundled
   fallback or the scan is stale. If someone says a flagged item is fine, point them to
   **Mark as reviewed** on that location; don't edit `patternReviews` yourself.
3. Use **Audit code** when someone wants implementations found by structure rather than names, or
   wants to know how close the portal is to a pattern. The audit is read-only and pinned to the
   current scan commit, and rates each finding from code with its main differences. Present the
   ratings as Copilot's opinion, not a verdict; a missing result does not prove absence, and the
   person records decisions with **Mark as reviewed**. A separate screenshot session starts
   automatically when a new audit finishes and shows each finding next to the published template
   when available. **Capture screenshots** reruns it. Don't take or attach screenshots yourself.
4. For "align our empty states" or similar, don't edit files or create a session in this
   conversation. Show the focused canvas and explain that **Align to pattern** opens a
   confirmation with the guidance and locations; a session is handed off only after the person
   confirms.

## Preview a package upgrade

For "upgrade CoreAI" or "create an issue and PR to update CoreAI," open the dashboard overview
and call `get_upgrade`. Follow `coreai-migration-upgrade` for the preview and confirmed work.
Do not create an issue, PR or session from the initial prompt; the user confirms publication in
the canvas's **Upgrade CoreAI** dialog.

## Hand off a migration, alignment, or upgrade request

The dashboard sends a request when a person confirms **Start migration**, **Start alignment**,
or **Create issue and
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

- Never verify a component yourself. A person records design verification with **Review and
  verify** in the canvas after checking the running product; point them to it and to
  `coreai-migration-verify` for the checklist.
- Do not edit files, approve suggestions, change the manifest, create issues or open pull requests while
  completing a suggestion request or handing off work. A person approves suggestions in
  the dashboard. A component-migration session asks before opening a pull request; a confirmed
  upgrade session is already authorized to open a linked draft PR after successful checks.
- If this repository has its own migration-tracking guidance, follow it first and report
  conflicts rather than overriding it.
- Do not claim a complete blast-radius or breakage analysis: the scanner does not model runtime
  dependencies or behavior.
