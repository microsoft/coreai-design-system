---
id: card-header
title: CardHeader
summary: 'Header region of a Card for a title, subtitle, image, and actions.'
resources: []
related:
  - Card
  - CardPreview
  - CardFooter
reference:
  component: components-card-cardheader
---

## Best practices

### Do

- Use the header for the card’s title and a short description, such as a person’s name and role.
- Add an image or icon in the `image` slot to help people recognize the item.
- Put a secondary action, such as a menu of more options, in the `action` slot.

### Don't

- Put long body content in the header. Place it in the body of the card.
- Crowd the header with actions. Put the card’s main actions in a `CardFooter`.
