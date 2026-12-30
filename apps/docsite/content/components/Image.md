---
id: image
title: Image
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '412650:7889'
summary: >-
  Images, like photos and illustrations, help reinforce a message and express
  your product or app's style.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=417322-8489
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/image/usage'
storybookTitles:
  - Components/Image
related:
  - Illicon
  - CardPreview
reference:
  component: components-image
---

## Best practices

### Do

- Use images to reinforce a message or express the style of your product or app.
- Write alt text that briefly describes the image and the context it appears in.
- Describe the function in alt text when an image acts as a control or link.

### Don't

- Start alt text with phrases such as "image of" or "picture of."
- Repeat information in alt text that already appears on the page.
- Apply shadows to many images in the same layout; too many shadows make the layout look busy.

## Behavior and states

- Use the shadow prop to make an image appear elevated and give it additional prominence.
- Use the alt prop to provide a text alternative for images that convey information.
- If an image is solely decorative, use role="presentation" to hide it from assistive technologies.
