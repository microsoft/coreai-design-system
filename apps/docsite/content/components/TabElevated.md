---
id: tab-elevated
title: TabList Elevated
navigation:
  group: Components
  showInSidebar: true
storybookDefaultStory: Elevated Appearance
figmaPageId: '432771:25521'
summary: >-
  A tablist allows people to switch between categories of related information
  without going to different pages.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=432771-25797
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/tablist/usage'
storybookTitles:
  - Components/TabList
related:
  - TabList
reference:
  standalone: true
  route: components/TabElevated
  aliases: [/tab-elevated/]
---

## Preview

<!-- example: components-tablist--elevated-appearance -->

## Best practices

### Do

- Use the elevated appearance to visually group tabs as a single control.
- Make sure one tab, usually the first, is active on initial render.
- Use one label format (text only, text with an icon, or icon only) for every tab.
- Keep labels brief and parallel.

### Don't

- Use a tablist when limited space pushes several tabs into an overflow menu; consider an accordion or dropdown.
- Use tabs to navigate to unrelated pages or to initiate actions.

## Behavior and states

- The elevated appearance places all tabs on a shared, rounded background so they read as one group.
- The selected tab is highlighted with its own background.
