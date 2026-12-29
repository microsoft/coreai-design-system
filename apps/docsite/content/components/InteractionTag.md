---
id: interaction-tag
title: InteractionTag
summary: >-
  A tag is a representation of a value that someone has picked, like recipients
  for an email or categories on a planner task.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=175028-86039
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/tag/usage'
related:
  - Tag
  - TagGroup
  - TagPicker
reference:
  component: components-tag-interactiontag
---

## Best practices

### Do

- Use a TagGroup to group multiple tags and handle dismissing them.
- Make sure the primary action relates directly to the object the tag represents.
- Use a Tag instead when the tag has no primary action.

### Don't

- Add more than one primary action to a tag.
- Use media and an icon together on the same tag.
- Use tags for system-generated data that people can’t change; use a badge instead.

## Behavior and states

- Interaction tags can include one primary action in addition to dismissal.
- The secondary action is always dismiss.
- Interaction states are always enabled because interaction tags always have actions.
- Tags create a visual pattern that lets people know they can change or remove the selection.
