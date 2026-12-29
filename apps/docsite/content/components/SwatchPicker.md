---
id: swatch-picker
title: SwatchPicker
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '182179:455'
summary: >-
  A swatch picker lets people choose a color, image, or pattern in graphic and
  text editors.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=208407-2275
  - label: Fluent guidance
    url: >-
      https://github.com/microsoft/fluentui/blob/dfab5d732f028b0475663f5a945ede85e6ffc5c3/packages/react-components/react-swatch-picker/stories/src/SwatchPicker/SwatchPickerBestPractices.md
storybookTitles:
  - Components/SwatchPicker
related:
  - ColorPicker
reference:
  component: components-swatchpicker
  aliases: [/swatch/]
---

## Best practices

### Do

- Use no more than eight swatches in a row.
- Use a grid layout for more than four swatches, with no more than 64 swatches in an 8×8 grid.
- Show a tooltip for each color.
- Provide labels through aria-label or a tooltip.
- Keep at least 3:1 contrast between an icon and the swatch it sits on.

### Don't

- Use rounded corners in grid layouts; CoreAI swatches are rounded by default, so set `shape="square"`.
- Space extra-small swatches less than 4px apart.
- Display more than four disabled swatches.

## Behavior and states

- Swatches can be laid out in a single row or in a grid.
- A swatch picker can be used on its own or inside a popover.
