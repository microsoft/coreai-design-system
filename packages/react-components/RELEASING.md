# Releasing

Maintainers release `@coreai-ds/react-components` from
<https://github.com/microsoft/coreai-design-system> to <https://registry.npmjs.org/>.
The `release-package` skill prepares and opens a release PR. It never merges,
publishes, creates tags, or enables publishing.

## Release contract

1. Review and merge a PR updating the package version, root lockfile, and changelog.
2. The **CI** push run must succeed for that exact `main` commit.
3. **Publish npm package** checks whether the package version differs from that
   commit's first parent. Unchanged versions do nothing, even if npm is behind.
4. When enabled, the workflow builds and validates the exact commit, retains a release
   bundle for 90 days, then publishes that tarball using npm trusted publishing.
5. After unauthenticated npm metadata confirms the artifact integrity and dist-tag,
   it creates the Git tag `vVERSION` on that same commit. It does not create a
   GitHub Release.

For a merge commit, the first parent is the preceding `main` revision. Squash and
rebase merges are also supported; the tagged SHA is the version-changing push head.
Do not batch a release version change with later commits in one push: the workflow
compares the push head with its first parent. Merge a dedicated release PR.
Later merges cannot silently become the source of a failed release.

Stable versions use npm's `latest` dist-tag; prereleases use `next`. Version
comparisons use semantic versioning, not string ordering. Stable releases must
exceed published stable versions; prereleases must exceed all published versions.
The package must already exist on npm. A missing package, authentication errors,
malformed responses, rate limits, and network failures stop the workflow.
The first public version, **0.12.0**, must not be published again.

## Required publishing setup

Keep the **repository** Actions variable `NPM_PUBLISH_ENABLED` unset or `false`
until all prerequisites are approved. The workflow only runs for successful CI
from a `push` to `main` in exactly `microsoft/coreai-design-system`. PRs, forks,
tags, and manual CI dispatches do not publish. A publishing recovery dispatch
on `main` must select the successful CI push run for the same commit.

Before enabling publication:

1. Review the selected package's source, owners, consumers, license and access.
   Only `@coreai-ds/react-components` is selected; other workspaces are not published.
   Verify its MIT license and included license text. Repository documentation uses
   CC-BY-4.0; repository code uses MIT.
2. Verify ownership and publishing rights for the npm `@coreai-ds` scope and
   package name. Earlier versions were privately distributed under
   `@coreai/fluentui-react`; the public package starts at 0.12.0. Do not transfer
   ownership or change another package's access on assumption.
3. Protect `main` with required PR review and the **Validate** check from **CI**.
   Preserve these requirements; merging the release PR authorizes publication.
4. Create `npm-production` and restrict its deployment branches to `main`.
   Required environment reviewers add a final approval checkpoint; without them,
   the reviewed PR merge is the human approval and publication is automatic.
   Do not remove existing reviewer requirements without owner approval.
5. Configure npm trusted publishing as described below. Permit the publishing job's
   `GITHUB_TOKEN` to create tags (`contents: write`); it needs no PAT.
   If tag rules prevent creation, arrange narrowly scoped permission through
   repository administrators, not a blanket bypass of main protection.
6. Set repository variable `NPM_PUBLISH_ENABLED=true` only after reviewing this
   automatic-release behavior. Limit who can change the variable, workflow,
   environment, and secrets.

Disabling publication stops new runs; it does not cancel an already queued or
running job. Inspect those separately. Runs are serialized without cancelling an
active release; GitHub concurrency is not a durable queue for rapid successive
releases. Wait for the publishing workflow to start on the release commit before
merging another PR. Finish the release before merging the next version bump.
The workflow must be present on the default branch for `workflow_run` to trigger.

## Publisher authentication

### Trusted publishing for the next release

0.12.0 was published using a temporary granular npm token. The workflow now uses
OpenID Connect (OIDC). It does not read `NPM_TOKEN` or fall back to another token.

When the next release PR is ready, sign in as an owner of
[`@coreai-ds/react-components`](https://www.npmjs.com/package/@coreai-ds/react-components).
Open **Settings > Trusted publishing**, add a trusted publisher, and enter:

| npm trusted-publisher field | Value                  |
| --------------------------- | ---------------------- |
| Provider                    | GitHub Actions         |
| Organization or user        | `microsoft`            |
| Repository                  | `coreai-design-system` |
| Workflow filename           | `publish-package.yml`  |
| Environment                 | `npm-production`       |
| Allowed actions             | **Allow npm publish**  |

The direct-publish action does not require separate npm approval for every version.
Leave standalone `npm dist-tag` permission off; the publish command sets the
channel. The first successful publish must happen **within two days** of saving
the configuration. If it expires, delete it and add it again when ready to publish.
See [npm's current requirements](https://docs.npmjs.com/trusted-publishers/).

The publishing job uses GitHub-hosted Ubuntu, Node.js 22, and a reviewed
`npm@11.21.1` client (OIDC requires at least npm 11.5.1 and Node 22.14).
Only that job has `id-token: write`. The completion-only workflow has no npm
publishing identity. The publish command clears setup-node's placeholder
`NODE_AUTH_TOKEN`; authentication must come from OIDC, not a personal secret.
The workflow publishes the verified local tarball with `--access public --ignore-scripts`.
Consumer installs require no authentication.

After a successful trusted publication, confirm that npm provenance shows the
same commit as the Git tag. Then revoke the bootstrap token, remove the unused
`NPM_TOKEN` environment secret, and restrict token-based publishing in npm
package settings. These are owner actions.
Do not weaken account-wide 2FA or add a personal token to bypass an OIDC error.

## Preparing the release PR

1. Start from current `origin/main` on a release branch. Do not push directly to
   main. Confirm the intended version and check npm for existing versions.
2. Reconcile every user-visible change against `## [Unreleased]` in
   [CHANGELOG.md](CHANGELOG.md). Review:

   ```bash
   git log --oneline <last-tag>..HEAD
   git log --merges --first-parent <last-tag>..HEAD
   git diff <last-tag>..HEAD -- packages/react-components/src
   ```

   Explain omitted documentation/test-only changes in the PR. Breaking entries
   need before/after behavior and consumer migration instructions.
   If a published version lacks a Git tag, use the verified publication record to
   establish its exact source commit. Do not guess from the current manifest.
   Provider circular-dependency fix `567dc9a` was merged in PR #9 on 2026-10-01;
   the exact privately published 0.11.2 source commit is unconfirmed. Do not
   fabricate a retrospective tag.

3. Bump explicitly from the repo root:

   ```bash
   npm version VERSION --workspace packages/react-components --no-git-tag-version
   ```

   Replace `VERSION` with the approved version. Follow
   [update-docs-changelog](../../.github/skills/update-docs-changelog/SKILL.md)
   for this PR's dated documentation notes, just like every other PR to main.
   No documentation version bump or skill synchronization is needed: the build
   derives the documented package version and stamps the published skill.
   Commit the component manifest and root lockfile together.
   Roll `[Unreleased]` into `[VERSION] - YYYY-MM-DD`, add a fresh
   `[Unreleased]`, and update heading anchors. Add comparison links only when both
   referenced tags/commits actually exist.

4. Run focused checks from the repository root:

   ```bash
   node --test .github/workflows/scripts/release-package.test.mjs
   npm --workspace apps/docsite test
   npm run check:public-source
   npm run license:check
   npm run test:package --workspace packages/react-components
   npm run test:tree-shaking --workspace packages/react-components
   ```

   Use existing dependencies. Run `npm ci --ignore-scripts` only when restoring
   missing dependencies or after dependency-manifest changes. Run the repository's
   formatting/lint checks for edited files and require normal PR CI before merging.

5. Inspect the actual tarball and included license. Package checks validate compiled
   JS/declaration exports, relative imports, and an allowlist excluding tests,
   secrets, unapproved source, and **all font binaries**. Manifest entry points must
   already target `dist`; do not rely on `publishConfig` to rewrite them.
   Only local-font registration CSS is shipped, never locally installed Aptos.
   Source checks screen known private-link, font, metadata and credential patterns;
   they are not exhaustive secret/license/history audits.
6. Open the PR against `main` with the version, baseline evidence, reconciled
   changelog, checks/results, and publishing readiness/blockers. Stop for review.
   A cold-start skill test opens this same PR; closing it without merging cannot
   publish the package.

## Verification and recovery

The workflow checks the exact release tarball's SHA-512 integrity against npm's
public metadata and verifies `latest`/`next` before creating the Git tag.
It rejects an existing Git tag pointing at another commit; it never moves tags.

After publication, also verify public access, tarball contents, and a clean
unauthenticated consumer install:

```bash
npm install @coreai-ds/react-components@VERSION
```

Run this in a temporary consumer directory, not the monorepo. Record the
verification result in the release PR.

### Stage reporting and retained artifacts

Publication, public verification, and Git tagging are separate
steps with a final job summary. If npm accepts a publication but verification
fails, the summary says **Published to npm** and identifies the incomplete stages.
The job still fails; it never reports an incomplete release as success.

Before any publish command, `npm-release-ATTEMPT` is uploaded to the publishing run.
It contains the verified `.tgz` and `release.json` with package/version, original
source SHA, SHA-512 checksum, and channel. Upload failure prevents
publication. Artifacts are retained for 90 days, subject to repository retention
limits. Each attempt gets its own immutable artifact. Do not delete the original
bundle while recovery is pending.

The workflow runs the actual local-tarball command with `--dry-run` before publishing.
This tests the package and npm arguments without uploading a version. It does not
validate OIDC permissions. Use the next authorized release for that check, not a
throwaway patch.

Public verification queries the exact version endpoint and the dist-tags endpoint
separately. It logs HTTP status and selected cache headers (not response bodies or
credentials). It retries 404/408/429, server and transport failures, and a channel
still pointing at an older version. Nine attempts include 315 seconds of backoff;
each HTTP request has a 30-second timeout. The stage remains bounded.
Authorization failures, malformed metadata, checksum mismatches, and channels
already advanced to a newer version fail without replaying publication.

### Complete a published release without rebuilding or publishing

If publication succeeded but public verification or tagging failed, use
the **Complete npm release** workflow on `main`:

```bash
gh workflow run complete-package-release.yml --repo microsoft/coreai-design-system --ref main \
  -f publish_run_id=PUBLISH_RUN_ID \
  -f 'confirmation=complete @coreai-ds/react-components@VERSION'
```

Use the original **publishing** run ID, not its CI run ID. The workflow requires a
finished publishing run from this repository on `main`, downloads its newest
non-expired `npm-release-ATTEMPT` artifact, and never builds or publishes a package.
It validates checksum, package/version confirmation, release metadata against Git
source, and ancestry on main before checking public npm integrity and channel.
Only then does it create the Git tag on the bundle's original source SHA if needed.
There is no npm token or OIDC publishing permission in this workflow.

If the artifact is missing, expired, mismatched, or no longer public at the expected
channel, completion fails explicitly. Have maintainers reconcile the historical
record with original evidence; do not automatically rebuild or republish.
The [0.12.0 publishing run](https://github.com/microsoft/coreai-design-system/actions/runs/39481639101)
predates artifact retention. Its npm checksum matches the tarball logged in the
run. If `v0.12.0` is still missing, a maintainer can tag the original
[CI-approved commit](https://github.com/microsoft/coreai-design-system/commit/24fee07fbbe36e480efde8f0b14902be06191bb8)
before 0.12.1. Do not republish 0.12.0 or tag current `main` for it.

If publication itself failed, inspect npm first: a failed publish command can still
have reached the registry. Prefer completion with the retained artifact when the
version exists. Only retry publication once non-publication is established.
Do not merge an unrelated change to retry, move tags, delete published versions,
or bump versions solely to repair release records.

### Retry an unpublished release

For an unpublished version, rerun the original **Publish npm package** run if
its workflow commit matches the release source. A rerun uses its original
workflow definition. If `main` is still the release commit, you can also
dispatch the workflow with the original successful **CI push run ID** and exact
package/version confirmation:

```bash
gh workflow run publish-package.yml --repo microsoft/coreai-design-system --ref main \
  -f ci_run_id=CI_RUN_ID \
  -f 'confirmation=publish @coreai-ds/react-components@VERSION'
```

npm generates provenance from the workflow's commit (`GITHUB_SHA`), not the
checkout override. The publish step will not run if the two commits differ.
If there is no matching run because main advanced, don't replay an older commit
with mismatched provenance. Confirm the old version was not published before
preparing a new release PR. For a published version, use completion-only recovery.
Opening or merging a workflow-only fix does not publish an unchanged version.

Versions are immutable. If a newer release has advanced the channel, an old run
fails verification rather than moving `latest` or `next` backward. Have maintainers
reconcile historical release records explicitly instead of replaying publication.

This is a single-package process with plain `vVERSION` tags. Adding another
publishable workspace requires a separate release design and access review.
