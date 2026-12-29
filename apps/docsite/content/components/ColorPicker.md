---
id: color-picker
title: ColorPicker
summary: >-
  Lets users browse and select a color across a spectrum. Subcomponents:
  ColorArea, ColorSlider, AlphaSlider.
resources: []
related:
  - SwatchPicker
reference:
  component: components-colorpicker
---

## Best practices

### Do

- Update the display of the selected color in real time as people use the color area and sliders.
- Show the selected value as text, such as a HEX code, so people don’t have to rely on color alone.
- Validate any HEX or RGB text inputs you add, and show clear error messages for invalid entries.

### Don't

- Mix color formats, such as HEX and RGB, without making clear which one each field uses.
- Use a color picker when people only need to choose from a small set of predefined colors. Use a swatch picker instead.
