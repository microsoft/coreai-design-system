---
name: coreai-migration-verify
description: Use only when design-verifying a CoreAI component migration that has merged, before it is recorded as verified in the CoreAI migration manifest.
---

# CoreAI migration verification

This skill adds a migration checklist to design review. It does not replace the repository's or
user's UX review guidance.

## Defer to existing guidance

If the repository or user already has a UX review, accessibility, or design QA skill, run it
first and add only the checks below. If they conflict, report the conflict and ask.

## Checklist

Check the migrated component in the running product, on the target branch, at every location
the dashboard lists for it:

1. **Fidelity:** it matches the CoreAI documentation for the component and variant used, with no
   leftover custom colors, spacing, or typography that override CoreAI.
2. **Themes:** light and dark themes render correctly, including hover, pressed, selected,
   disabled, and focus states.
3. **Accessibility:** keyboard access, visible focus, accessible names, and announcements are at
   least as good as before.
4. **Behavior:** every behavior inventoried during migration still works, or its change was
   approved as an exception or an accepted drop.
5. **Layout:** narrow and wide viewports, long text, and empty states still work.

## Record the result

- When the dashboard has before-and-after screenshots for the component, compare each pair
  against the checklist. They come from **Capture before and after** in the dashboard's
  **Review and verify** dialog. Screenshots don't show hover, focus, keyboard, or behavior, so
  still check those in the running product.
- If every check passes, ask the user to confirm before recording verification. The easiest
  way is the dashboard's **Review and verify** button on the component, which records the
  reviewer, date, and reviewed commit. Otherwise set `components.<Component>.verified` to
  `{ "by": "<reviewer>", "date": "<YYYY-MM-DD>" }` in `.github/coreai-migration.json` for
  review in a pull request.
- If any check fails, do not record verification. Report each failure with its location and
  expected CoreAI behavior so it can be fixed or recorded as an exception.
- State which checks were not performed, such as an unavailable theme or browser.
