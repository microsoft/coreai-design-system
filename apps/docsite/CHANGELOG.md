# Documentation changelog

Each merge to main publishes current documentation. The component package has its own version and
[package changelog](../../packages/react-components/CHANGELOG.md). Only the current documentation is hosted;
these notes are not archived documentation snapshots.

Earlier changes remain recorded in Git history. These dated notes describe
meaningful changes, not documentation snapshots or npm package releases.

## Faster pages - 2026-12-30

- Load full-text search content once, when search first opens, instead of
  embedding it in every page. Title and summary search work immediately.
- Load the custom-brand theme generator only for visitors who chose a custom
  brand. Together these cut published HTML from about 38 MB to 14 MB.
- Point Fluent accessibility links at the pinned Fluent source on GitHub.
- Remove unused styles and the retired single-page preview app.
- Disable the library select on CoreAI-only components and explain that
  Fluent UI React v9 has no equivalent.
- Show Skeleton, ProgressBar and horizontal Divider examples at full width;
  they previously collapsed to nothing or a sliver in the centered preview.
- Keep Overflow demo items on one line; they now move into the overflow menu
  instead of shrinking and wrapping as the resizable area narrows.
- Select the first tab in the TabList demo, and stop the animated tab
  indicator from leaving a stale underline under the previous tab.

## Make the docs easier to navigate - 2026-12-29

- Add a Get started page with suggested reading paths for designers, product
  managers and engineers.
- Add a Components overview page that lists every component with a name filter
  and an origin filter (CoreAI, Customized Fluent or Fluent).
- Show an origin label on each component page header, linked to Variations from
  Fluent, plus Preview or Deprecated labels when a page declares a status.
- Add Related components cards to each component's Guidelines tab.
- Outline each component's parts in a numbered Anatomy figure on the
  Specifications tab, generated from the live example.
- Add previous and next page links and a Back to top button.

## Improve component guidance - 2026-12-29

- Add Do and Don't best practices to every component page that lacked them,
  adapted from Fluent UI React v9 (MIT) where available and tailored to CoreAI
  defaults.
- Reconcile existing best practices with Fluent, remove duplicated guidance and
  correct inaccurate behavior descriptions.
- Fix grammar, sentence case and outdated source paths across the docs.
- Correct the Variations from Fluent guide and add FileUpload, Illicon, theme
  exports and the fonts stylesheet to its inventory.

## Redesign component pages and search - 2026-12-28

- Open search from the side navigation as a modal, with keyboard shortcuts.
- Lay out every component page with a full-width title row, a library card
  with GitHub and Storybook links, and Guidelines, Specifications, Code and
  Accessibility tabs with per-tab contents. Specifications and Accessibility are
  generated from CoreAI sources and adapted from Fluent UI React v9 (MIT).
- Add example actions on the Code tab: show code, open in a new tab, open in
  StackBlitz and an in-site playground.
- Keep the contents navigation on narrow screens as an "On this page" disclosure.
- Keep the static search shortcut and Home starter action stable through hydration.

## Improve docsite typography - 2026-12-10

- Fix Aptos loading in the published docs and clarify the font fallbacks on the
  Typography page.

## Improve Azure dark theme text contrast - 2026-12-07

- Adjust specific Azure dark-theme link and brand text/background pairs to meet
  WCAG AA contrast. The light theme is unchanged.

## Preserve documentation deployment artifacts - 2026-12-07

- Maintenance only: update the Pages artifact uploader while preserving hidden
  site files, including `.nojekyll`. No component or package version change.

## Stabilize browser checks - 2026-12-02

- Maintenance only: wait for router link state to update and verify that the
  docsite leaves modified clicks to the browser. No product or release workflow changes.

## Document the Illicon package release - 2026-12-01

- Update the documented component package version to `0.12.1` and show the
  canonical package release notes in the site changelog.

## npm publishing and tag recovery - 2026-12-01

- Maintenance only: publish the verified npm tarball using GitHub Actions identity
  instead of a stored token. Record the verified version with a Git tag only.
- Retain release artifacts and add a completion workflow to recover a missing tag
  after npm has accepted a version. No component or package version change.

## Documentation experience and agent guidance - 2026-11-18

- Improve navigation, search, theme settings, content guidance, and live examples
  across the documentation site.
- Combine site updates and package releases in one chronological changelog.
- Use the current Markdown agent guidance and skill download in onboarding links.
- Keep publishing link updates within the docsite without changing Storybook or package sources.

## Retire local Storybook MCP - 2026-11-17

- Remove the Storybook MCP server, packages, and setup guidance. Prototype agents
  use the existing HTTPS documentation; Storybook's static export remains available.
- Restore the docsite Vite minimum to 6.4.6 after the documentation metadata update.

## Component and template page names - 2026-11-17

- Match navigation, heading, search, and agent-index titles to component and
  template code names, including AvatarGroup, DataGrid, DetailsList, and CardLink.
- Remove the standalone toMountNodeProps utility page without changing the
  exported library API.

## Accessible Markdown discovery - 2026-11-17

- Advertise each page's Markdown and the agent index near the beginning of every
  HTML page, including the homepage, with screen-reader-accessible links that
  reveal on keyboard focus. Keep a visible page Markdown link in the footer
  alongside the build timestamp and documentation changelog.
- Publish Markdown alternate metadata and synchronize it during client navigation.
  Preserve the agent hint when switching component page tabs.

## Native pull request stacking workflow - 2026-11-17

- Maintenance only: add a reusable skill for ordering existing PRs, resolving
  shared-file conflicts before review, validating native GitHub stack membership,
  and handing off an approved tranche for an ordered atomic merge.
- Preserve existing PR changes and review requirements; do not merge automatically
  or bump documentation or component package versions.

## Build timestamps and dated documentation notes - 2026-11-17

- Replace documentation semantic versions and per-PR bump checks with one UTC
  build timestamp shared by metadata, the footer, and published agent guidance.
- Link the footer and skill to these notes. Agents check timestamps, review
  dated changes, and verify the hash of the published skill before updating.
- Consolidate dated documentation notes in `apps/docsite/CHANGELOG.md`, included
  in the published documentation changelog without copying the notes.
- Remove duplicate curated package summaries and their legacy presentation and
  data files. Keep the separate canonical package changelog and public history.
  Preserve the unique 0.1.x historical notes in the canonical package changelog.
- Keep component npm versions independent and unchanged.

## Dependency maintenance - 2026-11-17

- Maintenance only: update Vite and align Storybook dependencies, and regenerate
  the workspace lockfile.

## Public npm migration guide - 2026-11-16

- Add a migration guide from the retired `@coreai/fluentui-react` Azure Artifacts
  package to `@coreai-ds/react-components` on public npm.
- Link the migration guide from the package guide, READMEs, and package changelog.

## Documentation maintenance workflow - 2026-11-16

- Introduce documentation changelog notes for PRs to main, including maintenance.
- Add reusable maintainer guidance and CI validation for documentation changes.
