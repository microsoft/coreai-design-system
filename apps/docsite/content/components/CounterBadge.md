---
id: counter-badge
title: CounterBadge
summary: Badge that displays a numerical count.
resources: []
related:
  - Badge
  - PresenceBadge
reference:
  component: components-badge-counter-badge
  omitDecorators: >-
    Storybook-only layout decorators are omitted. Examples use the documentation
    preview spacing instead.
---

## Best practices

### Do

- Use a counter badge to show a count of items that need attention, such as unread messages.
- Place the badge close to the item it counts.
- Set `overflowCount` to cap large numbers. By default, counts above 99 display as “99+.”
- Use the `dot` variant when the exact number doesn’t matter.

### Don't

- Show a zero count unless zero is meaningful. Zero is hidden by default unless you set `showZero`.
- Rely on the number alone to explain what’s being counted. Make the associated control’s text or tooltip say what the count means.
