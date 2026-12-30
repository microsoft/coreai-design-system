---
id: slider
title: Slider
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '5874:120283'
summary: >-
  A slider lets someone set a value from a given range. Sliders can take
  immediate effect, like a volume control, or can require a submission, like in
  a form.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=12126-152884
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/slider/usage'
storybookTitles:
  - Components/Slider
related:
  - SpinButton
  - Rating
reference:
  component: components-slider
  omitDecorators: >-
    Storybook-only layout decorators are omitted. Examples use the documentation
    preview spacing instead.
---

## Best practices

### Do

- Use a slider when approximate values are acceptable and seeing the value within the range is helpful.
- Add steps when values must snap to discrete points instead of any value between the minimum and maximum.
- Provide a label, even if it is visually hidden.

### Don't

- Use a slider for binary settings; use a switch or checkbox.
- Use a slider for very small ranges, such as fewer than three values, or a continuous slider for very large ranges.
- Use a slider for precise numerical input, like a dollar amount; use an input.

## Behavior and states

- Default sliders let someone choose any approximate value along an unmarked range.
- Step sliders divide a track into discrete values and snap the thumb to the closest value.
- Move the thumb along the track or select a point on the track for the thumb to jump to.
- Sliders are horizontal by default and can be laid out vertically when needed.
