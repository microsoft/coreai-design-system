---
name: coreai-migration-dashboard
description: Read and act on the CoreAI migration canvas, which shows components still using Fluent UI instead of CoreAI and style overrides on components. Use for "which components still use Fluent", "do we have style overrides", "check Button", or when the dashboard hands off a fix.
---

# CoreAI migration dashboard

The `coreai-migration` canvas scans a portal's target branch and reports two things:

- **Still using Fluent:** components imported from `@fluentui/*` or the retired
  `@coreai/fluentui-react` package instead of `@coreai-ds/react-components`.
- **Style overrides:** `className` or `style` on a CoreAI or Fluent component, and Fluent's
  internal `.fui-*` class selectors in CSS or style objects.

Results come from a deterministic scan of committed code. They are file and line evidence, not a
runtime dependency graph or a design review.

## Report status

1. Open the canvas with `open_canvas` (`canvasId: "coreai-migration"`). Pass `repoPath` only when
   the portal isn't the session's working directory. Pass `component` to focus one component.
2. Call `get_summary`. Call `refresh` only when the user asks for current data or nothing has
   been scanned; it runs `git fetch` and the GitHub CLI but no AI.
3. Report both lists with counts, any ignored items and their reasons, and the scanned commit.
   Say when the scan or PR check failed instead of presenting old data as current.
4. For one component, call `get_component`. A part such as `AccordionItem` returns its family.
5. Use `status_report` for a shareable Markdown summary.

## Auditing and ignoring

Don't edit files or create sessions from this conversation when someone asks to fix or ignore an
item. Show the focused canvas and point them to:

- **Audit with Copilot:** confirms a read-only audit, then asks this conversation to create a
  worktree session. The audit report and decision appear in that session's chat.
- **Ignore:** records a required reason in `.github/coreai-migration.json`. **Restore** undoes it.

## Hand off an audit

When the dashboard sends a request containing a brief between `<<<MIGRATION_BRIEF` and
`MIGRATION_BRIEF>>>`:

1. Find the named project with `list_repositories`. If none matches, say so instead of guessing.
2. Create one interactive worktree session with `create_session`, passing the brief unchanged as
   `kickoff.prompt`. Don't do the audit in the dashboard's conversation.
3. Reply briefly with a link to the new session. If creating it fails, say so.

The dashboard confirmation authorizes the audit only. The session reports its findings and asks
for explicit approval before editing code. Don't add publication steps.
