---
id: breadcrumb
title: Breadcrumb
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '133245:6128'
summary: >-
  A breadcrumb helps people quickly understand where they are within the
  hierarchy of a large and complex site or app.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=133494-14993
  - label: Fluent guidance
    url: >-
      https://fluent2.microsoft.design/components/web/react/core/breadcrumb/usage
storybookTitles:
  - Components/Breadcrumb
related:
  - Link
  - TabList
  - ReactRouterBreadcrumbLink
reference:
  component: components-breadcrumb
---

## Best practices

### Do

- Make the first, or logo, breadcrumb return people to the homepage.
- Use breadcrumbs to reflect the information architecture of a project.
- Truncate item names longer than 30 characters, including spaces, and show the full name in a tooltip.
- Shorten names to avoid repetition or truncation.
- Keep the first and last items visible when the breadcrumb collapses into an overflow menu.

### Don't

- Wrap long item names.
- Use a dropdown link for any breadcrumb item that isn’t a project.
- Repeat names in ways that make the breadcrumb harder to scan.
- Use breadcrumbs to track session history.

## Behavior and states

- Breadcrumbs never wrap, but they may scroll horizontally if not constrained.
- When the breadcrumb exceeds its maximum width, collapse items into an overflow menu, starting with the second item.
- Use a disabled breadcrumb item to indicate a step in the hierarchy with no associated landing page.
- A breadcrumb can also act as compact secondary navigation, providing one-click access to higher levels of the hierarchy and back to the homepage.
