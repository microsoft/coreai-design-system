---
id: rating-display
title: RatingDisplay
summary: Read-only display of an average rating with stars and count.
resources: []
related:
  - Rating
reference:
  component: components-ratingdisplay
---

## Best practices

### Do

- Show the rating value alongside the stars.
- Show the total number of ratings with `count` when it's known.
- Use each rating display to represent only one thing.

### Don't

- Show an empty rating display or one with no value.
- Use a rating display to collect feedback; use Rating.
