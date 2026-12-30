---
id: carousel-nav
title: CarouselNav
summary: Index-based pagination control for a Carousel.
resources: []
related:
  - Carousel
reference:
  component: components-carousel-carouselnav
---

## Best practices

### Do

- Use the default `CarouselNavButton` for most carousels.
- Use `CarouselNavImageButton` for image-based carousels or when people benefit from a preview of each slide.
- Use `appearance="brand"` when the default grayscale style isn’t appropriate for the context.

### Don't

- Remove the transparent underlay behind the navigation buttons. It keeps them visible over non-neutral backgrounds.
- Hide the navigation or show it only on hover.
