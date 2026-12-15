# CoreAI migration plugin

A GitHub Copilot plugin that shows how far a portal has migrated to the
[CoreAI design system](https://microsoft.github.io/coreai-design-system/), and what to do next.

## What you get

- **A migration dashboard canvas.** See completed components, partial and remaining work, a
  prioritized queue grouped into needs attention, ready to start, and repository cleanup,
  blockers, regressions, approved exceptions, and migration pull requests that are open, draft,
  or closed without merging. Filter components by status and queue work by type, AI attention
  assessment, or complexity. Unassessed and unsupported assessments remain unknown. If filters
  match no work, the queue says so and offers to clear them. **Review recommendation** brings
  together the scanned locations, current UI screenshots, AI rationale when available, and
  what the work involves for component migrations and style overrides.
- **Compound components stay together.** Parts such as `AccordionItem` and `AccordionPanel` are
  tracked and migrated with `Accordion`, so a migration doesn't leave parts on the old package.
- **Pull requests and branches on each component.** Each component lists its migration PRs with
  their state, checks, branch, and a link to review the changes.
- **Review and verify.** When a component is fully migrated, **Review and verify** shows its
  PRs, the locations to check, and a design checklist. **Capture before and after** starts a
  separate session that runs the app before and after the migration, screenshots the pages that
  use the component, shows the pairs in the dialog, and attaches them to the migration PR. An
  open PR is compared against its own base; otherwise the target branch is compared against the
  commit before the migration. Migration PRs always include before-and-after screenshots, even
  when no visual change is expected; the PR should say so explicitly. Screenshots are static, not
  an interactive preview. Verification requires reviewing those screenshots or explicitly
  confirming a manual test, and is pinned to the scanned commit; if that commit changes, refresh
  and review it again.
- **Deterministic progress.** The progress bar and filters use the same exclusive migration state;
  blockers and regressions are shown as separate flags. Status comes from scanning the target
  branch's latest commit and checking pull requests with the GitHub CLI. Opening or refreshing
  the dashboard uses no AI.
- **Shared decisions.** Owners, priorities, scope, mappings, and exceptions live in
  `.github/coreai-migration.json` in the portal repository, so the team reviews them in pull
  requests. **Pass with note** sets aside a recommendation without marking it complete.
  **Passed recommendations** lets you review or reopen it. If the scanned source evidence
  changes, the recommendation returns to the active queue with the previous note.
- **Optional AI suggestions.** On request, Copilot proposes CoreAI replacements for custom
  components and triages style overrides. Each suggestion cites code and changes nothing until a
  person approves it. An approved intentional override is recorded as an exception; it does not
  change product code. **Assess work with AI** estimates complexity and whether attention is
  required, with source evidence. “May need no code change” remains a suggestion and never closes
  migration work by itself.
- **See current work before starting.** Opening the details for an unfinished component
  automatically starts a separate session that captures up to six current portal screens at the
  scanned commit. New pattern audits automatically start a similar evidence session after results
  are saved, comparing each finding with its published template when one is available. Screenshots
  appear in the dashboard and are not attached to a PR or counted as design verification. The
  first capture asks once how the portal gets past sign-in; fixture mode avoids real credentials
  and customer data. **Not now** dismisses automatic setup for the current visit; a designer can
  start a capture from a work item later.
- **Start a migration from the dashboard.** Choose **Start migration** on a component, confirm
  its details, and Copilot creates a separate worktree session that migrates it with
  `coreai-ui-migration`. The component shows **Migration requested** until its pull request
  appears. Components that are complete, excepted, blocked, or covered by an open pull request
  can't be started. Components with only CoreAI style overrides offer **Review overrides**
  instead; opening them shows the flagged code without starting a migration.
- **Check design-system patterns.** The **Patterns** tab lists every template from the published
  CoreAI `llms.txt` and reports whether the portal needs alignment, needs review, matches, or
  isn't checked automatically. React Router links and navigation handlers are checked from code;
  other patterns list name and composition matches for a person to review. **Audit code** asks
  Copilot to find likely instances by structure on the scanned commit and give its opinion of how
  close each one is: **Close**, **Some differences**, **Substantially different**, or **Can't
  judge**, with the main differences and their source locations. Ratings are an opinion from code;
  record your own decision with **Mark as reviewed**, and review the evidence because an audit can
  miss instances. Screenshots are captured automatically after a new audit; **Capture screenshots**
  can rerun them. A separate worktree session runs the portal
  at the audited commit, screenshots each finding next to the published template, and adds a
  visual rating. It doesn't change code or attach screenshots anywhere; open or download them from
  the dashboard. Expand **View published CoreAI template** to compare against the live reference.
  **Align to pattern** confirms the guidance and locations, then starts a separate worktree session.
- **Upgrade CoreAI with an issue and draft PR.** In **Package versions**, choose **Upgrade CoreAI**
  to review installed versions and the latest stable npm release. After confirmation, a separate
  worktree session reuses or creates a tracking issue, updates CoreAI declarations and lockfiles,
  runs the portal's checks, and opens a linked draft PR only if they pass. It stops for compatibility
  decisions; component migrations and unrelated dependency upgrades are out of scope.
- **Migration skills.** `coreai-ui-migration` migrates one component family; four
  migration-only skills add dashboard, pull request, verification, and package-upgrade steps. They have unique
  names, so they never replace skills already in your repository.

## Prerequisites

- GitHub Copilot with plugin and canvas support
- Git, and the [GitHub CLI](https://cli.github.com/) signed in for pull request status
- A portal repository hosted on GitHub or GitHub Enterprise Cloud (`*.ghe.com`)
- Access to npm's public registry for upgrade version checks. If the check fails, upgrading is
  disabled rather than falling back to an unverified version.

## Quickstart

1. Add this repository's marketplace and install the plugin:

   ```bash
   copilot plugin marketplace add microsoft/coreai-design-system
   copilot plugin install coreai-migration@coreai-design-system
   ```

   Until the plugin PR merges into `main`, use the preview branch when adding the marketplace:

   ```bash
   copilot plugin marketplace add microsoft/coreai-design-system#unthinkmedia-coreai-migration-plugin
   copilot plugin install coreai-migration@coreai-design-system
   ```

   For local development, register your clone's absolute path as the marketplace source instead.
   Its plugins load from the local files; start a new session after editing them. For remote
   installs, use `copilot plugin marketplace update coreai-design-system` followed by
   `copilot plugin update coreai-migration` to pick up published changes.

2. Start a new Copilot session in your portal repository and ask:

   ```text
   Open the CoreAI migration dashboard.
   ```

   You can also ask `Check migration status of Button` to open the dashboard focused on that
   component, or `Start migrating Label` to review its scanned uses and flags before confirming
   a separate migration session. The scanner shows observed imports and JSX uses; it does not
   predict runtime or behavior impact.

   Ask `Which CoreAI patterns do we match?`, `Check our empty states`, or
   `Align our navigation with ShellAndNavigation` to open the **Patterns** tab. Alignment starts
   only after you confirm it in the canvas.

   Ask `Upgrade CoreAI to the current version` to open the package-upgrade preview. The initial
   prompt does not publish an issue or PR: confirm **Create issue and draft PR** in the canvas.
   The plugin uses npm's stable `latest` tag, not the documentation version, and rechecks the
   confirmed target before requesting a session. A pending request stays visible until the
   target branch uses that version, or you clear it after inspecting the existing session.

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
complete only after someone chooses **Review and verify**, which records
`components.<Name>.verified` in the manifest. Commit the change to share it.

A pull request is linked to a component when its description has a line such as
`CoreAI-Migration: Accordion`, or when its number is in `components.<Name>.prs`. Sessions
started from the dashboard add both. Components whose names extend another component's name,
such as `AccordionItem`, are tracked with that component; list a name in
`standaloneComponents` to keep it separate.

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

When someone chooses **Mark as reviewed** on a pattern review item, the dashboard adds it to
`patternReviews` with `"decision": "matches"` or `"not-this-pattern"`. Commit the change to share
it. A review applies to that component name in that file, so new code is still flagged.

The first time someone captures before-and-after screenshots, the dashboard asks how the portal
gets past sign-in and saves it as `preview.auth`: `"fixtures"` (test fixtures and mock data) or
`"signed-in"` (the person's local development session). Add `preview.command`, `preview.url`, and
`preview.notes` to tell the capture session how to run the portal.

## Development

Run the plugin tests from the repository root:

```bash
node --test plugins/coreai-migration/test/*.test.mjs
```
