---
id: teaching-popover
title: TeachingPopover
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '131806:454'
summary: >-
  A teaching popover is a versatile tool that helps people learn about a new
  feature.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=170592-76650
storybookTitles:
  - Components/TeachingPopover
related:
  - Popover
  - Tooltip
reference:
  component: components-teachingpopover
---

## Best practices

### Do

- Use a teaching popover to introduce a new or updated feature in context.
- Keep the title and body brief and focused on a single concept.
- Use a carousel to break longer learning content into short steps.
- Give people a clear way to dismiss the popover, such as a “Got it” button.

### Don't

- Put information people need to complete their task in a teaching popover.
- Show more than one teaching popover at a time.
- Nest popovers.

## Behavior and states

- Teaching popovers appear above the UI, positioned next to the element they describe.
- They can include a header, title, body, media such as an image or animation, and footer actions.
- Multi-step learning content uses a carousel with navigation and a page count.
- The component size flexes with its content to create a contextual learning experience.
