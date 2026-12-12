# CoreAI migration plugin

A GitHub Copilot plugin that shows how far a portal has migrated to the
[CoreAI design system](https://microsoft.github.io/coreai-design-system/), and what to do next.

## What you get

- **A migration dashboard canvas.** See completed components, partial and remaining work, a
  prioritized next-up list, blockers, regressions, approved exceptions, and migration pull
  requests that are open, draft, or closed without merging.
- **Deterministic progress.** Status comes from scanning the target branch's latest commit and
  checking pull requests with the GitHub CLI. Opening or refreshing the dashboard uses no AI.
- **Shared decisions.** Owners, priorities, scope, mappings, and exceptions live in
  `.github/coreai-migration.json` in the portal repository, so the team reviews them in pull
  requests.
- **Optional AI suggestions.** On request, Copilot proposes CoreAI replacements for custom
  components and triages style overrides. Each suggestion cites code and changes nothing until a
  person approves it.
- **Start a migration from the dashboard.** Choose **Start migration** on a component, confirm
  its details, and Copilot creates a separate worktree session that migrates it with
  `coreai-ui-migration`. The component shows **Migration requested** until a pull request is
  linked in the manifest. Components that are complete, excepted, or covered by an open pull
  request can't be started.
- **Migration skills.** `coreai-ui-migration` migrates one component family; three
  migration-only skills add dashboard, pull request, and verification steps. They have unique
  names, so they never replace skills already in your repository.

## Prerequisites

- GitHub Copilot with plugin and canvas support
- Git, and the [GitHub CLI](https://cli.github.com/) signed in for pull request status
- A portal repository hosted on GitHub or GitHub Enterprise Cloud (`*.ghe.com`)

## Quickstart

1. Install the plugin from a clone of this repository, using an absolute path:

   ```bash
   copilot plugin install /path/to/coreai-design-system/plugins/coreai-migration
   ```

   This installs a copy; reinstall it to pick up updates. Copilot is deprecating direct installs
   in favor of marketplace installs, so this step will change once the plugin is listed in a
   marketplace.

2. Start a new Copilot session in your portal repository and ask:

   ```text
   Open the CoreAI migration dashboard.
   ```

   You can also ask `Check migration status of Button` to open the dashboard focused on that
   component, or `Start migrating Label` to review its scanned uses and flags before confirming
   a separate migration session. The scanner shows observed imports and JSX uses; it does not
   predict runtime or behavior impact.

3. Select **Create manifest** to add `.github/coreai-migration.json`, then commit it. Add owners
   and priorities under `components`, and label migration pull requests `coreai-migration`.

The dashboard scans the target branch when it opens and whenever you select **Refresh**.
Uncommitted and unmerged changes do not count toward progress.

## How status is decided

| Status             | Meaning                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------- |
| Migrated           | Every use in scope resolves to `@coreai-ds/react-components`.                                 |
| Partially migrated | Some uses still come from Fluent directly, the retired package, or a mapped custom component. |
| Not started        | No uses come from CoreAI yet.                                                                 |
| Needs review       | CoreAI is used, but `className` or `style` overrides may replace its design.                  |
| Approved exception | Remaining differences are recorded as exceptions in the manifest.                             |

With the default `merged-and-verified` definition of done, migrated components count as
complete only after `components.<Name>.verified` is recorded.

When a `package.json` aliases the retired `@coreai/fluentui-react` name to the CoreAI package
(`"npm:@coreai-ds/react-components@..."`), those imports count as CoreAI. The dashboard lists them
once as a repository-wide rename task instead of as component work.

The scanner reads imports and JSX. It does not follow wrappers re-exported from other packages,
dynamic imports, or `require()`. Map custom components in the manifest to track them, and check
**Not assessed** for files it could not read.

## Manifest

See the [manifest schema](schema/coreai-migration.schema.json) for every field. A minimal example:

```json
{
  "$schema": "https://raw.githubusercontent.com/microsoft/coreai-design-system/main/plugins/coreai-migration/schema/coreai-migration.schema.json",
  "version": 1,
  "targetBranch": "main",
  "definitionOfDone": "merged-and-verified",
  "prLabel": "coreai-migration",
  "scope": { "include": ["src/"] },
  "components": {
    "Button": { "owner": "@octocat", "priority": 1, "prs": [42] }
  },
  "mappings": {},
  "exceptions": []
}
```

## Development

Run the plugin tests from the repository root:

```bash
node --test plugins/coreai-migration/test/*.test.mjs
```
