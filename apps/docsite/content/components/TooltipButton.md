---
id: tooltip-button
title: TooltipButton
summary: An icon-only button that uses its action label as both tooltip text and accessible name.
resources: []
reference:
  component: components-button-tooltipbutton
---

## Best practices

- Use TooltipButton for compact icon-only actions. Use a Button with
  visible text when people need the label to understand the action.
- Supply a short, localized `label` that describes the action, such as
  “Close panel,” rather than the icon, such as “X.”

## Behavior and states

- The tooltip shows the label on pointer hover or keyboard focus.
- The label names the button for assistive technology even when the
  tooltip is closed.
