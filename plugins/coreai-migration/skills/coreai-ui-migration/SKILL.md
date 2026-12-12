---
name: coreai-ui-migration
description: Migrate one existing React UI element or component to the CoreAI design system (@coreai-ds/react-components) in any repository. Use for direct implementation requests. If the user asks for migration status, scanned impact, or to start through the migration dashboard, defer to the CoreAI migration dashboard skill first; do not begin edits before its dashboard confirmation.
---

# CoreAI UI migration

Migrate one UI element at a time to CoreAI guidance. Change every instance of that element,
preserve behavior and accessibility, and leave unrelated UI alone. This skill is portable:
discover repository specifics instead of assuming them.

## 1. Discover the repository

Before editing, find and record:

- **Package manager and lockfile** (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`) and the
  package root that owns the UI.
- **Installed versions** of `@coreai-ds/react-components` and `@fluentui/react-components`, from
  the lockfile or `node_modules/<pkg>/package.json`, not only the declared range.
- **Root provider and theme**: where the app renders `CoreAIFluentProvider` and which theme it
  passes. Tests and previews should match it.
- **Validation commands**: test, lint, typecheck, and build scripts, and the working directory
  they must run from (path aliases often fail from the repository root).
- **Local guidance**: `AGENTS.md`, `.github/copilot-instructions.md`, `.github/skills/`, and
  frontend or accessibility conventions. Follow them; this skill does not replace them.
- **Commit hooks and generated files**: hooks that regenerate localization, types, or snapshots.
- **PR template** under `.github/`.

## 2. Audit the element first

- Find every instance and check whether it already imports from `@coreai-ds/react-components`.
  The import is often already correct; the real delta is usually custom styling that overrides
  CoreAI defaults.
  _Example:_ an avatar already used CoreAI `Avatar`, but a custom `makeStyles` gradient and
  initials style replaced the design-system colors.
- Note interactive wrappers, focus handling, accessible names, and theme-specific overrides.
- Inventory every custom behavior the existing implementation provides (state, styling, timing,
  labels, announcements, edge cases). Each one needs a compatibility decision in step 3.

## 3. Load the CoreAI skill and check versions

- Load the published CoreAI skill, `coreai-ds-fluentui-react`, and follow it as the source of
  truth for component APIs, tokens, theming, the docs-version workflow, and fallbacks. Do not
  duplicate its guidance here.
- If the repository does not have that skill, read its official published source at
  <https://microsoft.github.io/coreai-design-system/source/package/SKILL.md> and follow its
  install, refresh, and version-check instructions.
- Through that skill, read the component page (for example
  `https://microsoft.github.io/coreai-design-system/components/Avatar.md`).
- Verify every prop you plan to use against the installed type declarations
  (`node_modules/@coreai-ds/react-components/**/*.d.ts`). Disclose any docs-versus-installed
  mismatch, and do not upgrade the package unless the task requires it.
- Confirm the documented version is installable from the project's configured registry, for
  example `npm view <package>@<docsVersion> version` (or the package manager's equivalent) run
  where the project's registry configuration applies. If it is unavailable, such as a 404 from an
  internal mirror or feed, treat the installed version as the target, apply the gate below to it,
  and report the feed gap instead of assuming an upgrade.

### Compatibility gate (stop if it fails)

- When defaults or behavior matter, read the installed component's compiled JS, not only its
  docs and types.
- Before calling any inventoried behavior unsupported, check Fluent's native facilities, not only
  the target component's props: current official Fluent docs, installed declarations, and source
  or runtime behavior when needed, plus related utilities, slot composition, and provider setup.
  Prefer CoreAI-exposed Fluent facilities over custom state, CSS, or live regions when the
  semantics match.
- Record evidence for each behavior and classify the finding as one of: supported but
  unconfigured, version-limited (available in a newer release), a genuine upstream defect or
  missing capability, or intentionally product-specific. "Not found" or "unknown" is not proof
  that support is missing; say what remains unverified.
  _Accessibility example:_ a tooltip labels a control; it does not announce an action's result.
  For result announcements, check Fluent's announcement utilities (such as `useAnnounce` and the
  `AriaLiveAnnouncer` provider it requires) and verify the installed version's actual behavior in
  supported browsers and screen readers. Types alone do not guarantee announcements.
- If the installed version lacks a documented prop, or hard-codes localized user-facing
  feedback, list the concrete behavior differences, including edge cases such as empty content.
- Do not silently change behavior, and do not add custom styling or state to cover the gap.
  Stop and use your ask-user tool to have the user classify each remaining gap, sharing the
  findings and evidence above:
  1. **Intentional, product-specific:** keep a thin product wrapper or call-site composition,
     with a doc comment explaining why.
  2. **Upstream-required:** behavior every consumer needs, such as accessibility, localization,
     or error feedback. File a generic issue in `microsoft/coreai-design-system`; it is public,
     so leave out private product details. Keep the existing product implementation as a
     temporary patch.
  3. **Acceptable to drop:** adopt CoreAI's behavior and say so in the PR.
- Track every patch. For each upstream-required gap:
  - Add a doc comment on the retained component naming the missing CoreAI behavior and linking
    the upstream issue and the product follow-up issue.
  - File a follow-up issue in the product repository, linking the upstream issue and listing
    acceptance criteria for removing the patch. Follow the repository's own issue-tracking
    workflow for assignment, labels, and milestones.
  - Record both links in the PR or handoff.
- Write both issues so a reader with no prior context understands why the change matters:
  - Start with **Why this matters**: who is affected and what they experience today, the
    consequence of leaving the gap, any standard or guidance that genuinely applies (only those,
    for example WCAG 2.2 SC 4.1.3 for status messages), and why per-consumer workarounds are
    worse (duplicated work, inconsistent behavior, or conflicting UI).
  - Include the evidence: versions checked, docs and declarations read, native facilities
    considered and why they do not cover the need, and anything still unverified.
  - Then list the requested changes, testable acceptance criteria, and explicit out-of-scope
    items, with a reason for each item that is dropped.
  - In the product follow-up, also state what the temporary patch preserves and the condition
    for removing it.
  - Keep public upstream issues generic, with no private product details.
- _Example:_ `CopyButton` 0.12.0 was installed while the docs described 0.12.1. The installed
  `.d.ts` had no `copiedMessage` even though the docs listed it, and the compiled JS showed a
  hard-coded English "Copied" tooltip for 1.5 s and skipped clipboard writes for empty strings.
  Localized feedback was classified upstream-required: the product kept its copy button with a
  doc comment linking the upstream issue (`<coreai-repo>#<n>`) and the product follow-up issue
  (`<product-repo>#<n>`).

## 4. Migrate

- Import the CoreAI component directly when its behavior matches. Keep an app wrapper only for
  genuinely shared app behavior or defaults.
- Prefer documented props and variants over custom CSS.
  _Example:_ drop the custom gradient and use `color="brand"`; make an interactive avatar a
  circular `appearance="subtle"` CoreAI `Button` instead of a styled `div`.
- Delete styles, classes, and helpers that become dead.
- When CSS must remain, use semantic design tokens, never raw colors or theme-specific values.
- Apply the same treatment to every instance so the element stays consistent
  (_example:_ header avatar and menu avatar).
- Preserve labels, keyboard behavior, focus order, and existing functionality.

## 5. Test

- Render component tests under the provider and theme the app uses (for example
  `CoreAIFluentProvider` with the app's theme), not a bare Fluent `FluentProvider`.
- Remove assertions that pinned deleted custom styles. Do not add tests that only restate
  styling or copy; keep tests that cover behavior, such as opening a menu or the accessible name.
- Run the focused test file with the repository's documented command and working directory.

## 6. Validate

- Run focused tests, lint on changed files, and the typecheck.
- Check the element in a browser in light and dark themes: rendering, hover and pressed states,
  keyboard focus visibility, and accessible name.
- If browser tooling is unavailable, state that and report the strongest check you did run.

## 7. Commit hygiene

- Inspect files changed by commit hooks. Restore unrelated generated output before pushing.
- Review the final diff for leftover dead styles, unrelated churn, and conflict markers.

## 8. Pull request

For design-visible changes, follow the repository PR template and include:

- **Problem**: the user-visible inconsistency, stated without relying on images.
- **Solution**: the CoreAI props, variants, or tokens adopted and the custom code removed.
- **UX Context**: before (base branch) and after screenshots, in both themes when theme matters,
  with descriptive alt text.

## 9. Report

State the CoreAI pages read, docs versus installed versions, any guidance gaps with their
classification and issue links, fallbacks chosen, and the checks actually run with results.
