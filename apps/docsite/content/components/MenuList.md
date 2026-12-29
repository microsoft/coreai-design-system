---
id: menu-list
title: MenuList
summary: >-
  Standalone list of menu actions, usually rendered inside a Menu.
  Subcomponents: MenuDivider, MenuGroup, MenuGroupHeader, MenuItem,
  MenuItemCheckbox, MenuItemLink, MenuItemRadio, MenuSplitGroup.
resources: []
related:
  - Menu
  - List
reference:
  component: components-menu-menulist
---

## Best practices

### Do

- Render `MenuList` as the only child of `MenuPopover` for standard menus.
- Use a standalone `MenuList` only when the actions should stay visible on a custom surface.
- Organize related items with `MenuGroup` and `MenuGroupHeader`, and separate groups with `MenuDivider`.
- Use `hasIcons` or `hasCheckmarks` to align items when only some items have icons or are selectable.

### Don't

- Put buttons, links, or other interactive elements inside menu items.
- Mix checkbox and radio items without `MenuGroup`.
- Use verbose secondary content in menu items.
