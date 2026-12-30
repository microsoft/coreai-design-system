---
id: presence-badge
title: PresenceBadge
summary: Presence indicates the user's current availability and status.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=2746-98970
related:
  - Avatar
  - Badge
  - StatusIndicator
reference:
  component: components-badge-presencebadge
  omitDecorators: >-
    Storybook-only layout decorators are omitted. Examples use the documentation
    preview spacing instead.
---

## Best practices

### Do

- Place a presence badge on or next to an avatar to show a person's availability.
- Use the status that reflects the person's current availability, such as available, away, or busy.
- Set `outOfOffice` to show out-of-office styling alongside the current status.
- Match the badge size to the avatar or text it accompanies.

### Don't

- Use a presence badge for the status of a job, service, or other non-person item; use a badge or StatusIndicator.
- Rely on the badge's color alone to communicate status; pair it with text where the status matters.
- Show presence when it can't be kept up to date.
