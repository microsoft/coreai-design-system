---
id: link-button
title: LinkButton
summary: 'A native anchor styled with Fluent Button chrome for a real, navigable link.'
resources: []
related:
  - Link
  - Button
  - ReactRouterLinkButton
reference:
  component: components-button-linkbutton
---

## Best practices

### Do

- Use LinkButton when a navigation link needs to look like a button, such as a call to action that opens another page.
- Set external for destinations outside the product, so the button shows an external-link icon and opens in a new tab.
- Use the React Router LinkButton template for in-app routes.
- Make it clear where the link goes; usually a short verb phrase, such as “View details,” is best.
- Use sentence case and no end punctuation.

### Don't

- Use LinkButton for actions that don’t navigate; use Button instead.
- Use LinkButton for links within body text; use Link instead.
- Open a new tab or window without the external prop or another visible warning.
