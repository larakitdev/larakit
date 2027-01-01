---
title: Roles
description: Keep roles in the database, manage them on the Roles screen, and give them in a person's form or in code.
---

# Roles

In place of a function, the panel can keep roles in the database. A role is a name, a label and a list of
permission names. A visitor may do what one of their roles gives, and the rules in code still apply. A visitor
without a role sees an empty panel.

`npx larakit install --roles` turns them on for a new panel, and makes the first admin it creates a super admin. In
a panel that `npx larakit install` made without them, turn them on with:

```bash
npx larakit roles install --super 1
```

`--super` lists the ids of super admins, who may do everything, separated by commas. The command adds one setting
to <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->, and turns the
[Roles screen](#the-roles-screen) on, which manages the roles from the menu:

```go fragment
p := &larakit.Panel{
	// ...
	// Roles keep who may do what in the database. Super admins may do everything, by their user id.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
}
// The Roles screen manages the roles and what each may do, from the menu.
return p.RolesScreen()
```

```rust fragment
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// The Roles screen manages the roles and what each may do, from the menu.
.roles_screen()
```

Then run the migrations:

<!-- go -->
```bash
go run . migrate
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- migrate
```
<!-- /rust -->

The panel brings the migration itself, only when roles are on. It creates three tables: `larakit_roles`,
`larakit_role_permissions` and `larakit_role_users`. `npx larakit roles remove` turns roles off again, and keeps the
tables and their rows. See [The command line](../cli/overview.md).

In a panel you wrote yourself, add the [Roles screen](#the-roles-screen) to manage roles without code.

<!-- go -->
A panel takes `Roles` or `Can`, not both, and `Roles` needs `User`.

| Field of `Roles` | What it does |
|---|---|
| `User` | Gives the visitor's id, as kept with their roles. `""` is nobody, who gets nothing. `auth.ID` uses the id of the user who is signed in |
| `SuperAdmins` | Users who may do everything, by id |
| `Super` | Decides in code who may do everything |
<!-- /go -->
<!-- rust -->
A panel takes `.roles(...)` or `.can(...)`, not both.

| Method | What it does |
|---|---|
| `Roles::logged_in()` | Uses the id of the user who is signed in |
| `Roles::new(\|request\| async { ... })` | Gives the visitor's id, as kept with their roles. `None` is nobody, who gets nothing |
| `.super_admins(["1"])` | Users who may do everything, by id |
| `.super_admin(\|request\| async { ... })` | Decides in code who may do everything |
<!-- /rust -->

## Super admins

Super admins come from code, never from the database, so nobody can make themselves one on the Roles screen. They
have every permission, in every [tenant](../configuration/tenancy.md), and the rules in code still apply to them. Without a
super admin, nobody can do anything until someone gives a role in code.

## The Roles screen

The Roles screen adds "Roles" to the menu. It lists the roles with how many permissions and people each has, and
opens a form to create or change one: its key, its name and its permissions, grouped by screen, page or widget, with
boxes that tick a whole group. Roles can be deleted there, one at a time or several at once. The question before that
says how many people have each role, since they lose it. To delete roles of several pages at once, tick them page by page.

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	p := &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Auth:    larakit.Auth[models.User](),
		Roles:   &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
		Screens: []larakit.Screen{Posts()},
	}
	return p.RolesScreen(larakit.RolesScreenGroup("Team"))
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.TextColumn("title"))
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, Roles, RolesScreen, TextColumn};

use crate::models::{Post, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .roles(Roles::logged_in().super_admins(["1"]))
        .screen(posts())
        .roles_screen_with(RolesScreen::new().group("Team"))
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([TextColumn::make(Post::title)])
}
```

Sign in as user 1 and "Roles" is in the menu under "Team", at `/admin/roles`. Create a role "Editor" with the
permissions of the posts screen. Saving a changed role first shows what changes: the permissions it gets and loses,
and how many people have it.

<!-- go -->
`RolesScreen()` with no options adds it with its defaults: the address `/admin/roles`, the label "Roles" and the icon
`shield`.

| Option | What it does |
|---|---|
| `RolesScreenSlug(slug)` | The address, `roles` by default |
| `RolesScreenLabel(label)` | The name in the menu |
| `RolesScreenIcon(icon)` | The icon in the menu |
| `RolesScreenGroup(group)` | The group in the menu |
| `RolesScreenAllow(fn)` | Who may use it, on top of its permissions |
<!-- /go -->
<!-- rust -->
`.roles_screen()` adds it with its defaults: the address `/admin/roles`, the label "Roles" and the icon `shield`.

| Method of `RolesScreen` | What it does |
|---|---|
| `.slug(slug)` | The address, `roles` by default |
| `.label(label)` | The name in the menu |
| `.icon(icon)` | The icon in the menu |
| `.group(group)` | The group in the menu |
| `.allow(fn)` | Who may use it, on top of its permissions |
<!-- /rust -->

It has four permissions, which are in the list with the others: `roles.view`, `roles.create`, `roles.update` and
`roles.action.delete`. A super admin always has them. With [multi-tenancy](../configuration/tenancy.md#roles-per-tenant), each
tenant has roles of its own.

The screen keeps its own rules, on the server, so nobody gets more than they have:

- A permission the visitor doesn't have is left out when they save a role. Unknown permissions are refused.
- A role that can do something the visitor can't is only shown. They can't change it or delete it, and a bulk delete
  leaves it alone.
- Saving a role needs the version the form was opened with, so two people never overwrite each other.

## Roles in a person's form

A users screen can give roles too, with one field. Add it to the form's fields:

```go fragment
larakit.RolesField(),
```

```rust fragment
larakit::RolesField::make(),
```

It lists the roles as checkboxes and keeps them for the record's id, which must be the id that the roles setting
gives. The form's input needs no field for it: the panel saves the roles in the same transaction as the record.

It needs the Roles screen, and keeps its rules: only someone who may update roles sees the field, a role that can do
something the visitor can't is shown but can't be ticked or unticked, and nobody can change their own roles. A form
that doesn't send the field leaves the roles as they are.

Under the roles, "What they can do" lists every permission the ticked roles give, grouped like the Roles screen, with
the roles that give each. It follows the boxes as they are ticked, before anything is saved. A super admin by id is
shown as one, who can do everything. A check in code can't be asked about someone else, so for them the list shows
what their roles give.

## Giving roles in code

Roles can also be created and given in code, such as in a seeder:

```go
// database/seeders/roles.go
package seeders

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
)

// Editors creates the editor role and gives it to user 7.
func Editors(ctx context.Context) error {
	err := larakit.SaveRole(ctx, larakit.Role{
		Name:        "editor",
		Label:       "Editor",
		Permissions: []string{"posts.view", "posts.update", "posts.action.publish"},
	})
	if err != nil {
		return err
	}
	return larakit.GiveRole(ctx, "7", "editor")
}
```

```rust
// src/seeders.rs
use larakit::Role;

/// Creates the editor role and gives it to user 7.
pub async fn editors() -> laravel::Result<()> {
    larakit::save_role(&Role {
        name: "editor".into(),
        label: "Editor".into(),
        permissions: vec![
            "posts.view".into(),
            "posts.update".into(),
            "posts.action.publish".into(),
        ],
    })
    .await?;
    larakit::give_role("7", "editor").await
}
```

<!-- go -->
| Function | What it does |
|---|---|
| `SaveRole(ctx, role)` | Creates a role, or replaces its label and permissions |
| `DeleteRole(ctx, name)` | Deletes a role. The people who had it lose what it gave |
| `GiveRole(ctx, user, role)` | Gives a role to a user |
| `TakeRole(ctx, user, role)` | Takes a role from a user |
| `RolesOf(ctx, user)` | The names of a user's roles, sorted by name |
| `ListRoles(ctx)` | Every role, with its permissions |
| `GetRole(ctx, name)` | One role with its permissions, or nil |

With [multi-tenancy](../configuration/tenancy.md#roles-per-tenant), they work in the tenant of the context. Outside the panel,
give the context a tenant with `WithTenant` first.
<!-- /go -->
<!-- rust -->
| Function | What it does |
|---|---|
| `save_role(&role)` | Creates a role, or replaces its label and permissions |
| `delete_role(name)` | Deletes a role. The people who had it lose what it gave |
| `give_role(user, role)` | Gives a role to a user |
| `take_role(user, role)` | Takes a role from a user |
| `roles_of(user)` | The names of a user's roles, sorted by name |
| `list_roles()` | Every role, with its permissions |
| `get_role(name)` | One role with its permissions, or `None` |

With [multi-tenancy](../configuration/tenancy.md#roles-per-tenant), they work in the active tenant of the request they run in.
Outside the panel, name the tenant with the `_for_tenant` functions, such as `give_role_for_tenant`.
<!-- /rust -->

A user is the same text that the roles setting gives, such as `"7"`. The permissions of a visitor are read once for
each request, with one query, so a role that is given or taken counts from their next request. If the permissions
can't be read, nothing is given.
