---
id: avatar-group
title: AvatarGroup
summary: >-
  Represent multiple people or groups with an avatar spread, stack, or compact
  pie; show overflow when space is limited.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=308130-4946
  - label: Fluent guidance
    url: >-
      https://fluent2.microsoft.design/components/web/react/core/avatargroup/usage
related:
  - Avatar
  - Persona
reference:
  component: components-avatargroup
  aliases: [/avatar-pie/]
---

## Best practices

### Do

- Use the spread layout by default, and the stack layout when you need a more condensed group.
- Use the pie layout only when space is extremely limited, like in a group chat list.
- Use `partitionAvatarGroupItems` to split people into inline avatars and overflow items.
- In the pie layout, show every person, including those shown inline, in the overflow popover.

### Don't

- Show more than three avatars in the pie layout.
- Show a long row of avatars when space is limited. Move extra people into the overflow instead.

## Behavior and states

- The avatar spread is the default configuration for multiple avatars.
- The avatar stack is a more condensed configuration in which the avatars overlap each other.
- If there are more than five people or groups to represent, the fifth avatar slot can show an overflow avatar to indicate an exact number of associated entities.
- Both the avatar spread and stack support displaying activity rings. The spread can also display presence badges.

### Avatar pie

- The avatar pie shows two to three avatars in a single circular container.
- The avatar pie is designed for places where space is extremely limited, like Teams group chats.
- The avatar pie can’t display activity or presence.
