---
id: empty-state
title: EmptyState
reference:
  component: templates-empty-state
  route: templates/EmptyState
  aliases: [/empty-states/]
  sources:
    - src/stories/templates/EmptyState.tsx
    - src/stories/templates/DetailsList.tsx
navigation:
  group: Templates
  showInSidebar: true
storybookDefaultStory: Empty State
figmaPageId: '433307:79537'
summary: >-
  Empty state templates explain why content is unavailable and guide people
  toward the next useful action across empty, error, no-permission, and
  no-result scenarios.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=435338-91619
storybookTitles:
  - Templates/Empty State
---

## Best practices

### Do

- Explain why there’s no content and what people can do next, using a short heading and an optional description.
- Match the content to the scenario: first use, no results, no permissions, or an error.
- Use one primary action for the most useful next step, and add secondary actions or links only when they help.
- Suggest how to adjust the search or filters when a search returns no results.
- Offer a retry action when content fails to load so people can recover in place.
- Use a saved Illicon or other illustration only when it adds meaning or context.

### Don't

- Add a call to action to a no-results state when adjusting the search or filters is the way forward.
- Offer a primary creation action to people who don’t have permission; offer a secondary request-access action instead.
- Fill the empty state with every optional slot; include only the metrics, cards, actions, and links the scenario needs.
- Convert icons to Illicons while the empty state renders; save the grid data ahead of time.
