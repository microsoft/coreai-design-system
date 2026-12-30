---
id: spinner
title: Spinner
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '2070:49489'
summary: >-
  Spinners visually communicate that something is processing. They’re used for
  loading states that take more than a second.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=7234-133747
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/spinner/usage'
storybookTitles:
  - Components/Spinner
related:
  - ProgressBar
  - Skeleton
reference:
  component: components-spinner
---

## Best practices

### Do

- Use a spinner for processing or loading states that last more than one second.
- Center the spinner over the section of the page that’s loading.
- Add a label when a process will take longer than three seconds.
- Keep labels brief and specific, three words or fewer, using a descriptive verb such as “Saving” or “Updating.”

### Don't

- Use a spinner for immediate tasks.
- Show more than one spinner at a time.
- Block interaction with unrelated sections of the page while one section loads.
- Use a spinner to communicate measurable progress; use a determinate progress bar.

## Behavior and states

- Spinners show that a process is underway but don’t show how much time is left before it’s done.
- Spinners can appear with or without a label.
