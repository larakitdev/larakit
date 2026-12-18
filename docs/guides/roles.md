---
title: Roles
description: Turn roles on, make an Editor role on the Roles screen, and give it to someone, step by step.
---

# Roles

As installed, the panel lets in everyone who is signed in, and inside it everyone may do everything. Roles change
that. A role is a name and a list of permissions, such as "may see the posts" or "may publish a post". You keep the
roles in the database and manage them on the panel's Roles screen. Someone sees and does only what their roles
allow.

In this guide you turn roles on, make yourself the super admin, create an "Editor" role that may write and publish
posts, and give it to a second person. It starts where [Your first resource](first-resource.md) ends. When you also
followed [A page of your own](custom-page.md) and [A dashboard](dashboard.md), the Roles screen lists their
permissions too. Keep `laravel dev` running.

## 1. Turn roles on

Run:

```bash
npx larakit roles install
```

It asks for the user id of the first **super admin**. A super admin may do everything, whatever their roles. Make it
yourself: in a new application, the first admin that `npx larakit install` made has the id 1, and
`npx larakit make user` prints the id of each person it adds. Then it shows the file it will change and asks before
it changes it:

<!-- go -->
```text
User id of the first super admin, who may do everything: 1
larakit will change these files:
  change  admin/admin.go  (turn roles and the Roles screen on)
Go ahead? (Y/n) y
Done. The changes show in git, so you can undo them there.
```

It wrote the roles setting between the two `larakit:roles` lines of `admin/admin.go`, and turned the Roles screen
on. The panel is kept in `p`, so that the screen can be added to it:

```go fragment
// admin/admin.go, in Panel()
p := &larakit.Panel{
	// ... Name, Path, Access, Dashboard, Auth, Screens as before
	// larakit:roles
	// Roles keep who may do what in the database. Super admins may do everything, by their user id.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
	// larakit:roles end
}
// The Roles screen manages the roles and what each may do, from the menu.
return p.RolesScreen()
```
<!-- /go -->
<!-- rust -->
```text
User id of the first super admin, who may do everything: 1
larakit will change these files:
  change  src/admin.rs  (turn roles and the Roles screen on)
Go ahead? (Y/n) y
Done. The changes show in git, so you can undo them there.
```

It wrote the roles setting between the two `larakit:roles` lines of `src/admin.rs`, and turned the Roles screen on:

```rust fragment
// src/admin.rs, at the end of the chain in panel()
// larakit:roles
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// The Roles screen manages the roles and what each may do, from the menu.
.roles_screen()
// larakit:roles end
```
<!-- /rust -->

## 2. Make the roles tables

The roles live in three tables, `larakit_roles`, `larakit_role_permissions` and `larakit_role_users`. The panel
brings their migrations, so run them now:

```bash
laravel migrate
```

<!-- go -->
**You should see:**

```text
Migrating `2026_12_04_000001_create_larakit_roles`...
Migrating `2026_12_05_000001_scope_larakit_roles_by_tenant`...
2 migrations ran.
```
<!-- /go -->
<!-- rust -->
**You should see:**

```text
Migrating `2026_12_04_000001_create_larakit_roles`...
1 migration ran.
```
<!-- /rust -->

Don't skip this step. Without the tables, the Roles screen fails with "no such table: larakit_roles" (the words
depend on the database), and nobody but a super admin can do anything.

Reload the panel. **You should see** everything as before, because you are the super admin, and a new entry in the
menu: "Roles", with a shield icon. It opens `/admin/roles`, which says "No roles yet."

## 3. Make the Editor role

On the Roles screen, press "New". The form has three parts:

- **Key**: the role's name in code and in the database. Type `editor`.
- **Name**: what people read. Type `Editor`.
- **Permissions**: every permission of the panel, in one box for each screen, page and widget. A box's own checkbox
  ticks all of it.

Each permission has a name. A screen has `posts.view`, `posts.create` and `posts.update`, and one for each of its
actions, such as `posts.action.publish`. A page has `page.authors`, and a widget `widget.post-stats`. The Roles screen
has its own four, `roles.view`, `roles.create`, `roles.update` and `roles.action.delete`.

Tick the box of **Posts** and the box of **Dashboard**, and press "Create".

**You should see** the role in the table: key `editor`, name `Editor`, its number of permissions, and 0 people.

## 4. A second person

Add someone who will be an editor:

```bash
npx larakit make user --name Eddie --email eddie@example.com
```

It asks for a password, and prints their id:

<!-- go -->
```text
eddie@example.com can sign in at /admin/login. Their id is 2.
To let them do everything, add "2" to Roles.SuperAdmins.
```
<!-- /go -->
<!-- rust -->
```text
eddie@example.com can sign in at /admin/login. Their id is 2.
To let them do everything, add "2" to the roles' super admins.
```
<!-- /rust -->

Eddie has no role yet. Someone without a role sees an empty panel: the heading "Dashboard", no menu entries and no
widgets.

## 5. A screen that gives roles

A role is given to a person in their form, with the roles field. Add a Users screen with that field. It lists the
people and lets you change their name and roles. It doesn't create people: `npx larakit make user` does.

The form needs an input, as the post form did:

<!-- go -->
```go
// models/user_input.go
package models

import (
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
)

// UserInput is what the users screen's form sends.
type UserInput struct {
	Name string `json:"name"`
}

func (f *UserInput) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(120)))
}
```

Then the screen:

```go
// admin/users.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Users lists the people who sign in, and gives them roles.
func Users() *larakit.Resource[models.User] {
	return larakit.For[models.User]("users", "Users").Icon("user").
		Columns(
			larakit.Text("name", "Name").Searchable(),
			larakit.Text("email", "Email"),
		).
		// People are added with npx larakit make user, not here.
		AllowCreate(func(context.Context) bool { return false }).
		Form(func(in models.UserInput, u *models.User) { u.Name = in.Name },
			larakit.TextInput("name").Required(),
			larakit.RolesField(),
		)
}
```

`RolesField` saves the roles itself, so the input has no field for them. Add the screen to `Screens` in
`admin/admin.go`:

```go fragment
Screens: []larakit.Screen{Posts(), Users()},
```
<!-- /go -->
<!-- rust -->
```rust
// src/models/user_input.rs
/// What the users screen's form sends.
#[laravel::input]
#[validate(anyone)]
pub struct UserInput {
    #[validate(required, max_length(120))]
    pub name: String,
}
```

Add it to `src/models/mod.rs` with `mod user_input;` and `pub use user_input::UserInput;`. Then the screen:

```rust
// src/admin/users.rs
use larakit::{Resource, RolesField, TextInput, items, text};
use laravel::model::update;

use crate::models::{User, UserInput};

/// Lists the people who sign in, and gives them roles.
pub fn resource() -> Resource<User> {
    Resource::new("users", "Users", User::query)
        .icon("user")
        .columns([
            text("name", "Name", |u: &User| u.name.clone()).searchable(User::name),
            text("email", "Email", |u: &User| u.email.clone()),
        ])
        // People are added with npx larakit make user, not here.
        .allow_create(|_| false)
        .form(
            items![TextInput::make(User::name).required(), RolesField::make()],
            |_: UserInput| async { Err(laravel::abort(403)) },
            |mut user: User, input: UserInput| async move {
                update!(user { name: input.name }).await?;
                Ok(user)
            },
        )
}
```

`RolesField` saves the roles itself, so the input has no field for them. Nobody can create a user here, so the
create closure only refuses. Add the screen to `src/admin.rs`:

```rust fragment
// src/admin.rs
mod users;

// in panel(), after .screen(posts::resource()):
.screen(users::resource())
```
<!-- /rust -->

**You should see** "Users" in the menu, with you and Eddie. Press "Edit" on Eddie's row. The form has Name, and
under "Roles" a checkbox for Editor. Tick it: "What they can do" under it lists the permissions the role gives. Press
"Save changes".

On the Roles screen, the Editor role now has 1 person.

## 6. Sign in as the editor

Open a private window of your browser, so that you stay signed in in the other one, and sign in at `/admin/login`
as `eddie@example.com`.

**You should see** "Dashboard" and "Posts" in the menu, and nothing else: no Users, no Roles, no Authors. Eddie can
write a post, edit one and publish a draft. When you didn't tick a permission, its button or widget is gone for him,
and its address answers "403 Forbidden". Try `/admin/users`.

The server checks every permission on every request. Hiding a button is only for the eye: a request that the role
doesn't allow is refused, whoever sends it.

## Super admins

Super admins come from code, never from the database, so nobody can make themselves one on the Roles screen. To add
one, put their id next to `"1"` in the roles setting. To turn roles off again, run `npx larakit roles remove`: it
takes the setting and the Roles screen out of the panel file, and keeps the tables and their rows.

A new project can have roles from the start: `npx larakit install --roles` turns them on, and makes the first admin
the super admin.

## Next

- [Roles](../users/roles.md): every option of roles and the Roles screen, and giving roles in code, such as in a
  seeder.
- [Permissions](../users/permissions.md): rules in code, such as "an author may only edit their own posts", which
  work with roles or without them.
- [Role preview](../users/role-preview.md): see the panel as a role sees it, without signing in as someone else.
