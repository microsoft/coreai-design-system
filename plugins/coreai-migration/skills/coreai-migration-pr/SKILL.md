---
name: coreai-migration-pr
description: Use only when preparing or updating a pull request for a CoreAI design-system component migration, to add migration tracking (label, CoreAI-Migration line, upstream issues) on top of the repository's normal pull request workflow.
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
   `CoreAI-Migration: Accordion`), so the dashboard shows the open PR on that component. Use the
   dashboard's component name; parts such as `AccordionItem` are tracked with their parent. If
   the work began from a dashboard audit, also add `Started from: CoreAI migration dashboard` so
   teams can count dashboard-started PRs.
3. In the description, state:
   - which component family was migrated, and that every instance in scope was covered;
   - CoreAI props, variants, or tokens adopted and custom code or style overrides removed;
   - any gaps classified with the `coreai-ui-migration` compatibility gate, with links to the
     upstream `microsoft/coreai-design-system` issue and the product follow-up issue;
   - any style overrides kept on purpose, with the reason. Suggest the team record them with
     **Ignore** in the dashboard; don't edit `ignored` in the manifest yourself.
4. Always include before-and-after screenshots of the migrated component in the pull request,
   even when no visual change is expected. When no visual change is expected, say so explicitly
   next to the screenshots; do not omit them. When a visual change is expected, include both
   themes and follow the repository's screenshot guidance.
