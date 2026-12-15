# Documentation changelog

Each merge to main publishes current documentation. The component package has its own version and
[package changelog](../../packages/react-components/CHANGELOG.md). Only the current documentation is hosted;
these notes are not archived documentation snapshots.

Earlier changes remain recorded in Git history. These dated notes describe
meaningful changes, not documentation snapshots or npm package releases.

## Add migration work previews - 2026-12-15

- Capture current portal screenshots automatically when a designer opens the
  details of unfinished component work, and capture pattern evidence when a new
  structural audit completes. Evidence stays pinned to the scanned commit and
  does not count as design verification.
- Add on-demand AI estimates for work type, complexity, and whether attention
  is likely required, with evidence-backed unknowns and filters in the queue.
  Intentional no-code-change suggestions still require a human decision.
- Match actions to the work: style-only items open their override evidence rather
  than starting a migration, and every queue item can open its details. Empty
  filters now offer recovery, and dismissing screenshot setup keeps it closed
  until the designer starts a capture.
- Review a component migration or style override from **Next up** with its scanned
  locations, screenshots, AI rationale when available, and blockers in one view.
  Designers can pass with a note saved to the portal manifest without marking the
  work complete. They can reopen it manually, and changed source evidence brings
  the recommendation back with the previous note.

## Add the CoreAI migration plugin - 2026-12-12

- Add a Copilot plugin under `plugins/coreai-migration` with a migration dashboard
  canvas for portal repositories. It reports migrated and remaining components,
  a prioritized queue, blockers, exceptions, and migration pull requests from
  deterministic scans. It can also start a component migration in a separate
  worktree session, and capture before-and-after screenshots of a migrated
  component for design verification.
- Bundle the `coreai-ui-migration` skill and four migration-only skills. No
  documentation site or component package change.
- Support component-specific status and scope review from natural-language
  requests. The focused dashboard expands scanned locations and style flags;
  starting a migration still requires confirmation.
- Add a confirmed CoreAI package-upgrade handoff that checks npm's latest stable
  release and requests an isolated worktree session to reuse or create a tracking
  issue, update dependencies, validate, and open a linked draft PR.
- Add a Patterns tab that checks the portal against every template listed in the
  published `llms.txt` and can start a confirmed pattern-alignment session.
- Add an on-demand structural audit for likely pattern instances, with commit-pinned evidence,
  human review decisions, and an embedded live reference to the published template. The audit
  rates how close each instance is, and an optional screenshot session captures each finding next
  to the published template with a visual rating.
- Track compound components such as Accordion with their parts, show each
  component's pull requests and branches, add per-status filters, and let a
  person review and verify a migrated component to complete it.
  Review items can be marked as reviewed, which saves the decision to the
  manifest's `patternReviews`.
- Require before-and-after screenshots in migration PRs even when no visual
  change is expected; the PR should explicitly note when the UI is expected to
  remain unchanged.
- Add a repository marketplace catalog so the migration plugin can be discovered
  and installed through Copilot's marketplace.
- Simplify migration triage: group the queue into Needs attention, Ready to
  start, and Repository cleanup; show active filters with a Clear action; use one
  set of exclusive progress states for the bar, legend, and filters; and prevent
  blocked components from starting. Verification is pinned to the scanned commit
  and requires ready screenshots or a confirmed manual test.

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
