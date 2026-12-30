---
id: vertical-nav-tabs
title: ShellAndNavigation
navigation:
  group: Templates
  showInSidebar: true
storybookDefaultStory: Shell and Navigation
figmaPageId: '282241:4033'
summary: >-
  Nav provides access to an application’s primary destinations through
  hierarchical links and categories.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=433143-30585
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/nav/usage'
storybookTitles:
  - Templates/Shell and Navigation
reference:
  component: templates-shell-and-navigation
  aliases: [/left-nav/]
  sources:
    - src/stories/templates/ShellAndNavigation.tsx
  route: templates/ShellAndNavigation
---

## Best practices

### Do

- Keep navigation labels brief, plain, and easy to scan, and use sentence case.
- Put the most important destinations first, and keep the order consistent.
- Group related links into labeled sections.
- Pair each nav item with a simple, recognizable icon, and use the filled icon for the active item.
- Show tooltips to the right of nav items when the sidebar is collapsed, not above them.
- Limit each nav item to one secondary action, using an overflow menu for additional actions.

### Don't

- Nest navigation more than one level deep; use a tree for deeper hierarchy.
- Treat search or pinning as a substitute for clear navigation.
- Put navigation links in the sidebar footer, where they can obscure other navigation content.

## Behavior and states

- When the shell is at least 1,024 pixels wide, people can expand and collapse the sidebar with the toggle button.
- Between 768 and 1,023 pixels, the sidebar collapses to icons automatically, and people can expand it again.
- Below 768 pixels, the sidebar becomes an overlay drawer that opens from the navigation button in the header.
- The active item shows a selected style and a filled icon.
- When the sidebar is collapsed, section labels are hidden and each item shows its name in a tooltip.
