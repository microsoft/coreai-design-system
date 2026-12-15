# CoreAI migration plugin

A GitHub Copilot plugin that shows designers where a portal isn't using the
[CoreAI design system](https://microsoft.github.io/coreai-design-system/) yet.

## What you get

A dashboard canvas that answers two questions about a portal:

- **Is anything still using Fluent?** Components imported from `@fluentui/react-components` (or
  its per-component packages, Fluent UI v8, or the retired `@coreai/fluentui-react` package)
  instead of `@coreai-ds/react-components`. Fluent packages CoreAI doesn't include, such as
  charts and icons, aren't listed.
- **Is anything overriding styles?** `className` or `style` on a CoreAI or Fluent component, and
  CSS or style objects that target Fluent's internal `.fui-*` classes.

Each row expands to the exact files and lines, and shows any open migration pull request for that
component. Compound parts such as `AccordionItem` are listed with `Accordion`.

From a row you can:

- **Audit with Copilot:** start a read-only audit in a separate worktree session. In that session's
  chat, Copilot explains the findings, distinguishes recommended fixes from optional cleanup, and
  shows a screenshot of the current screen for each finding when the portal can run on test data.
  You then choose **Fix now**, **Design review first**, **Keep as is**, **Defer**, or **Need more
  evidence** for each finding; Copilot changes code only for **Fix now**.
- **Ignore:** hide the row with a reason. The reason and the evidence snapshot are saved in the
  portal's `.github/coreai-migration.json`, so the team sees it after you commit. If a source file
  behind the finding changes, the row returns with the previous reason and changed file(s) so the
  team can review the decision again. **Restore** brings back an unchanged ignored row.

The plugin also includes the `coreai-ui-migration` skill, which does the migration work, and
skills for the dashboard and migration pull requests.

## Prerequisites

- GitHub Copilot with plugin and canvas support
- Git, and the [GitHub CLI](https://cli.github.com/) signed in to show pull requests

## Quickstart

1. Add this repository's marketplace and install the plugin:

   ```bash
   copilot plugin marketplace add microsoft/coreai-design-system
   copilot plugin install coreai-migration@coreai-design-system
   ```

2. Start a Copilot session in your portal repository and ask:

   ```text
   Open the CoreAI migration dashboard.
   ```

   Or ask `Which components still use Fluent?` or `Check Button`.

The dashboard scans the latest commit on the target branch when it opens and when you select
**Refresh**. Uncommitted and unmerged changes aren't included.

## What the scan covers

The scan reads imports, JSX, and `.fui-*` selectors in JavaScript, TypeScript, CSS, and SCSS.
It doesn't follow dynamic imports, `require()`, or components re-exported from other packages,
and it doesn't judge whether an override is intentional; that's what **Ignore** is for. Only
components are listed: hooks, tokens, and styling utilities such as `makeStyles` aren't
migration work, and neither are Fluent packages CoreAI doesn't include, such as icons and charts.
When a `package.json` aliases `@coreai/fluentui-react` to `@coreai-ds/react-components`, those
imports count as CoreAI.

A pull request appears on a component when its description has a line such as
`CoreAI-Migration: Accordion`, or when its number is listed in `components.<Name>.prs`. Pull
requests opened from an audit also include `Started from: CoreAI migration dashboard`, so you can
count them with `gh search prs "Started from: CoreAI migration dashboard"`.

## Manifest

The manifest is optional. The dashboard creates it the first time you ignore something. See the
[schema](schema/coreai-migration.schema.json) for every field:

```json
{
  "$schema": "https://raw.githubusercontent.com/microsoft/coreai-design-system/main/plugins/coreai-migration/schema/coreai-migration.schema.json",
  "version": 1,
  "targetBranch": "main",
  "scope": { "include": ["src/"] },
  "ignored": [
    {
      "component": "Button",
      "type": "override",
      "reason": "Marketing hero uses brand spacing."
    }
  ]
}
```

## Development

Run the plugin tests from the repository root:

```bash
node --test plugins/coreai-migration/test/*.test.mjs
```
