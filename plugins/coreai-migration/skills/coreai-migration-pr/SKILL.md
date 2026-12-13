---
name: coreai-migration-pr
description: Use only when preparing or updating a pull request for a CoreAI design-system component migration, to add migration tracking (label, manifest link, exceptions, upstream issues) on top of the repository's normal pull request workflow.
---

# CoreAI migration pull request

This skill adds migration tracking to a pull request. It does not replace the repository's or
user's pull request guidance.

## Defer to existing guidance

If the repository or user already has a pull request skill, template, or instructions, follow
them for the title, description structure, and review process. Always include migration
screenshots as specified below, even if the change is not expected to alter the UI. Apply only
the additions below. If other guidance conflicts, report the conflict and ask; never silently
override local guidance.

## Migration additions

1. Add the label named in `.github/coreai-migration.json` (`prLabel`, default
   `coreai-migration`). Create the label only with the user's approval.
2. Add a line `CoreAI-Migration: <Component>` to the description (for example
   `CoreAI-Migration: Accordion`), so the dashboard links the open PR to that component and
   shows its branch. Use the dashboard's component name; parts such as `AccordionItem` are
   tracked with their parent. Also add the PR number to `components.<Component>.prs` in the
   manifest, which keeps the link after the PR merges. Keep this to the migrated component's
   entry.
3. In the description, state:
   - which component family was migrated, and that every instance in scope was covered;
   - CoreAI props, variants, or tokens adopted and custom code removed;
   - any gaps classified with the `coreai-ui-migration` compatibility gate, with links to the
     upstream `microsoft/coreai-design-system` issue and the product follow-up issue;
   - any new or changed entries in `exceptions`, with their reason and review date.
4. Always include before-and-after screenshots of the migrated component in the pull request,
   even when no visual change is expected. When no visual change is expected, say so explicitly
   next to the screenshots; do not omit them. When a visual change is expected, include both
   themes and follow the repository's screenshot guidance.
5. Do not mark the component as verified in the manifest. Design verification is recorded
   separately by a person, using `coreai-migration-verify`.
