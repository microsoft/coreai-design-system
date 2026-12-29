---
id: tag
title: Tag
navigation:
  group: Components
  showInSidebar: true
storybookTitles:
  - Components/Tag/Tag
  - Components/Tag/InteractionTag
figmaPageId: '133557:2279'
summary: >-
  A tag is a representation of a value that someone has picked, like recipients
  for an email or categories on a planner task.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=174111-15541
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/tag/usage'
related:
  - InteractionTag
  - TagGroup
  - Badge
reference:
  component: components-tag-tag
---

## Best practices

### Do

- Use a tag group to display multiple tags together.
- Enable dismissal when people need to undo their choices.
- Use an interaction tag when a tag needs an action besides dismissal, and make its primary action directly relate to the object it represents.
- Show the most relevant information, such as a person’s name instead of their alias.
- Allow tags to wrap when people need to see, edit, or remove every tag.

### Don't

- Include actions that are irrelevant or disruptive to the current task.
- Truncate tag content.
- Use `media` and `icon` together on one tag.
- Use tags for system-generated data that people can’t change; use a badge.

## Behavior and states

- Tags are optionally dismissible.
- Non-dismissible tags communicate that a selection isn’t editable in the current context.
- Tags can reflow onto the next line when they can’t fit the container; a tag group doesn’t wrap unless you allow it.
- Static tags have no interaction states; dismissible tags enable hover and focus states.
- Tags create a visual pattern that lets people know they can change or remove the selection.
