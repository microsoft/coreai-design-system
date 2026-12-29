---
id: avatar
title: Avatar
navigation:
  group: Components
  showInSidebar: true
storybookTitles:
  - Components/Avatar
  - Components/AvatarGroup
figmaPageId: '2070:48306'
summary: >-
  Represent one person or group with an image or text, plus optional presence
  and activity indicators. Use AvatarGroup for multiple avatars.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=306874-117056
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/avatar/usage'
related:
  - AvatarGroup
  - Persona
  - PresenceBadge
reference:
  component: components-avatar
  omitDecorators: >-
    Storybook-only layout decorators are omitted. Examples use the documentation
    preview spacing instead.
---

## Best practices

### Do

- Use an avatar to represent a single person or group. To represent several people, use an avatar group.
- Use the circular shape for individuals and the square shape for groups, such as teams or organizations.
- Provide a name so the avatar can show initials when no image is available.
- Use `color="neutral-alt"` when the default neutral background doesn’t have enough contrast with the surface behind the avatar.

### Don't

- Rely on the presence badge icon alone to communicate status on avatars of 32 px or smaller. Add a text status, such as in a tooltip.
- Add interactions to an avatar without also building in interaction states and keyboard support.
- Use avatars as decoration that doesn’t represent a person or group.

## Behavior and states

- Avatars can include presence badges to indicate the status of an associated person.
- Avatars can include activity rings to indicate when a person is currently collaborating in a shared activity.
- By default, avatars are static elements that don’t have states built in.
