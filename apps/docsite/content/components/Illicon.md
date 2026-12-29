---
id: illicon
title: Illicon
summary: Render saved dot-grid illustrations, convert icons in the browser, and export editable SVG.
resources: []
related:
  - Image
reference:
  component: components-illicon
  api: [Illicon, iconToDotGrid, dotGridToSvg]
  exclude:
    CustomSvgDev: Verification-only story marked !manifest.
    EmptyGridDev: Verification-only story marked !manifest.
    SourceRecreationDev: Verification-only source comparison marked !manifest.
    Catalog: Local searchable gallery marked !manifest; reviewed artwork is listed below.
---

## Best practices

### Do

- Save grid data ahead of time and render it with the data prop, instead of converting icons each time the illustration renders.
- Use the native 20px Fluent icon at 2x for new Illicons, and prefer Filled icons unless the illustration needs an outline.
- Keep the default 1px radius and 5px pitch unless the design needs a different rendering treatment.
- Use currentColor in custom SVG artwork so fills and strokes follow the theme.
- Handle conversion errors and show a loading state when converting in the browser.

### Don't

- Resize a 16px or 24px icon to imitate the 20px source.
- Pass raw SVG markup strings to Illicon; use trusted inline SVG or an SVG component as children.
- Supply both grid data and SVG children to the same Illicon.
- Run conversion during server rendering; use saved grid data instead.

<!-- include: illicon-guidance -->

## Reviewed artwork

The `illicons` package export provides artwork metadata and original SVG image
sources, not saved dot-grid data. There is no `Illicon name` prop. Download the
original SVGs below for design tools; existing artwork is not resampled.

<!-- generated: illicon-catalog -->

## Contributing artwork

<!-- include: illicon-contributing -->
