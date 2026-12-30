---
title: Role preview
description: See the panel as someone with only one role would see it.
---

# Role preview

"See the panel as this role", in the ⋮ menu of a role's row, shows the panel as someone with only that role would see
it: the menu, the screens, the buttons and the widgets. A bar on top says so, with "End preview".

- **Nothing is saved.** Every request that would change something is refused with "This is a preview; nothing is
  saved.": saving a form, an action, a delete, an upload, marking notifications as read or deleting them. What only reads, such as
  search and export, works.
- **Never more than you have.** The preview is offered only to someone who sees the Roles screen, and only for a role
  whose every permission they have. The rules in code still see who the visitor really is.
- **It is kept in the session.** A reload, a new tab and a link show the panel as the role until the preview ends.
  Other people see nothing of it.
- **It ends by itself** when the role is deleted, when you lose a permission it has, or when you choose another
  [tenant](../configuration/tenancy.md). Signing out works during a preview.

The button starts it with a POST to `{path}/preview`, such as `/admin/preview`, with `{"role": "editor"}` and the
CSRF token, and "End preview" sends a DELETE to the same address. The preview only covers the panel: your
application's own routes outside it are not affected.
