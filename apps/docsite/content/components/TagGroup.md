---
id: tag-group
title: TagGroup
summary: Container for multiple Tag or InteractionTag controls.
resources: []
related:
  - Tag
  - InteractionTag
  - TagPicker
reference:
  component: components-tag-taggroup
---

## Best practices

### Do

- Use a tag group to display related tags together and handle their dismissal in one place.
- Set `size` on the tag group so every tag in it shares the same size and spacing.
- Allow the group to wrap when people need to see, edit, or remove every tag; tag groups don’t wrap by default.
- Represent hidden tags with an interaction tag labeled “+n,” where n is the number of tags not shown.

### Don't

- Mix tag sizes in the same group.
- Truncate tag text to fit more tags; let the group wrap or use an overflow tag.
