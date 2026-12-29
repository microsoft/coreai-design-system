---
id: spin-button
title: SpinButton
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '36789:211140'
summary: >-
  A spin button is a specialized input that lets someone easily increase or
  decrease a value within a set range, like dates in a month. Spin buttons are
  good for precise increments in small ranges.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=324095-17400
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/spin/usage'
storybookTitles:
  - Components/SpinButton
related:
  - Input
  - Slider
reference:
  component: components-spinbutton
---

## Best practices

### Do

- Use spin buttons for precise increments within small ranges.
- Choose increments that are reasonable for the represented value.

### Don't

- Use a spin button for very large ranges or for fewer than three values; use an input.
- Use a spin button when values can be imprecise and a visual representation of the range is helpful; use a slider.
- Place the default filled spin button on a surface with less than 3:1 contrast; use the outline or underline appearance instead.

## Behavior and states

- The increment and decrement buttons change the value by a set step.
- When the value reaches the minimum or maximum, the matching button is disabled while the input stays editable.
- CoreAI spin buttons use the filled-darker appearance by default.
