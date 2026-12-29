---
id: horizontal-tab-list
title: TabList
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '7214:136202'
summary: >-
  A tablist allows people to switch between categories of related information
  without going to different pages.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=23575-138808
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/tablist/usage'
storybookTitles:
  - Components/TabList
related:
  - TabElevated
  - Breadcrumb
  - ReactRouterTabLinkList
reference:
  component: components-tablist
  aliases: [/horizontal-tab/, /vertical-tab/, /vertical-tab-list/]
---

## Best practices

### Do

- Use tabs to divide content-heavy pages into distinct but related categories that are easier to process and require less scrolling.
- Use tabs to navigate between a small set of closely related, frequently accessed pages.
- Make sure one tab, usually the first, is active on initial render.
- Keep labels brief, ideally one or two words, and grammatically and conceptually parallel.
- Use one label format (text only, text with an icon, or icon only) for every tab in the tablist.
- Use sentence case and no end punctuation in tab labels.

### Don't

- Use tabs for navigation beyond closely related categories; use links.
- Use tabs to initiate actions; use buttons.
- Use a tablist when limited space pushes several tabs into an overflow menu; consider an accordion or dropdown.

## Behavior and states

- Tablists are horizontal by default; vertical tablists place tabs in a column.
- Horizontal tabs don’t scroll or wrap to the next line.
- Use an overflow menu button when the container can’t show every tab.
- Icon-only tabs require an aria-label and a tooltip.
- Identify the current selection to screen readers using aria-current.
- CoreAI adds an elevated appearance that groups tabs on a shared background.
