---
id: persona
title: Persona
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '56607:166099'
summary: >-
  A persona is a representation of a person with additional contextual
  information.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=316233-1823
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/persona/usage'
storybookTitles:
  - Components/Persona
related:
  - Avatar
  - PresenceBadge
reference:
  component: components-persona
---

## Best practices

### Do

- Use a persona for brief, at-a-glance information about a person.
- Use presence-only presentation when layout space is confined.
- Add explicit states and keyboard behavior when adding interactions.

### Don't

- Overload text slots with detailed information.
- Add periods to persona text slots.
- Use a persona when only an image of the person is needed; use an avatar.

## Behavior and states

- Text slots wrap to the next line when the container becomes too small.
- With presenceOnly, the avatar is removed and the presence badge appears next to the person’s name.
- Personas are static by default and don’t have states built in.
- Personas usually include an avatar, a presence badge, and up to four lines of text content that provide additional data about that person.
