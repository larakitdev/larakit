---
title: Permissions
description: Decide who may enter the panel, and who may see and change what inside it, in code or with roles in the database.
---

# Permissions

Permissions decide who may enter the panel, and what each person may see and change inside it. Larakit asks three
kinds of questions, and every one of them is answered on the server:

1. **Who may enter**: may this visitor open the panel at all?
2. **Rules in code**: may they see this screen, this record, this field, this widget, or run this action?
3. **Permissions by name**: is `posts.update` one of theirs? You answer with one function, or keep roles in the
   database and manage them on a Roles screen.

Inside the panel, the rules in code and the permissions by name must both agree. The panel hides buttons and menu
entries that the server would refuse, but hiding is never the check: every address of the panel asks again.

## Who may enter

Every panel has an access rule, which runs on every request to it. It is required, so a panel is never open by
accident; `npx larakit install` writes one that lets in everyone who is signed in. A visitor it refuses gets 403.
With a sign-in, a guest goes to the sign-in page instead, and someone signed in whom it refuses still gets 403.

[Configuration](panel/configuration.md#access) shows how to write the rule, and [Signing in](panel/sign-in.md) how
guests sign in.

## Rules in code

Each rule is a function of the screen, a field, an action, a widget or a page. Without it, everyone in the panel is
allowed. Here only the author of a post may change it, a reader sees drafts only if they wrote them, only the user
with id 1 may feature a post or change its status, and only drafts can be published or deleted:

```go
// admin/admin.go
package admin

import (
	"context"
	"strconv"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

// isOwner is the person who runs the blog.
func isOwner(ctx context.Context) bool { return auth.ID(ctx) == "1" }

// wrote tells whether the visitor wrote the post.
func wrote(ctx context.Context, p *models.Post) bool {
	return strconv.FormatInt(p.UserID, 10) == auth.ID(ctx)
}

func isDraft(_ context.Context, p *models.Post) bool { return p.Status == "draft" }

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status")).
		Form(fillPost,
			larakit.TextInput("title", "Title").Required(),
			larakit.Select("status", "Status", "draft", "published").Default("draft").Required().
				AllowChange(isOwner),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Toggle("featured", "Featured").AllowSee(isOwner),
		).
		AllowViewRecord(func(ctx context.Context, p *models.Post) bool {
			return p.Status == "published" || wrote(ctx, p)
		}).
		AllowUpdate(wrote).
		Deletable().
		AllowDelete(isDraft).
		Actions(
			action.New("publish", "Publish", publish).Authorize(isDraft),
		)
}

func fillPost(in models.PostInput, p *models.Post) {
	p.Title, p.Status, p.UserID, p.Featured = in.Title, in.Status, in.UserID, in.Featured
}

func publish(ctx context.Context, p *models.Post) (string, error) {
	p.Status = "published"
	return "Published.", model.Save(ctx, p)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Panel, Resource, items, select, select_from, text, text_input, toggle};
use laravel::http::Request;
use laravel::model::{create, update};

use crate::models::{Post, PostInput, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

/// The person who runs the blog.
fn is_owner(request: &Request) -> bool {
    larakit::user_id(request) == Some("1")
}

/// Whether the visitor wrote the post.
fn wrote(request: &Request, post: &Post) -> bool {
    larakit::user_id(request) == Some(post.user_id.to_string().as_str())
}

fn is_draft(_: &Request, post: &Post) -> bool {
    post.status == "draft"
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
        .form(
            items![
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                select("status", "Status", &["draft", "published"], |p: &Post| {
                    p.status.clone()
                })
                .default_value("draft")
                .required()
                .allow_change(is_owner),
                select_from("user_id", "Author", User::query, User::name, |p: &Post| {
                    p.user_id
                })
                .required(),
                toggle("featured", "Featured", |p: &Post| p.featured).allow_see(is_owner),
            ],
            create_post,
            update_post,
        )
        .allow_view_record(|request, post: &Post| post.status == "published" || wrote(request, post))
        .allow_update(wrote)
        .deletable(Post::delete)
        .allow_delete(is_draft)
        .actions([Action::new("publish", "Publish", publish).authorize(is_draft)])
}

async fn create_post(input: PostInput) -> laravel::Result<Post> {
    create!(Post {
        title: input.title,
        status: input.status,
        user_id: input.user_id,
        featured: input.featured,
    })
    .await
}

async fn update_post(mut post: Post, input: PostInput) -> laravel::Result<Post> {
    update!(post {
        title: input.title,
        status: input.status,
        user_id: input.user_id,
        featured: input.featured,
    })
    .await?;
    Ok(post)
}

async fn publish(mut post: Post) -> laravel::Result<String> {
    update!(post {
        status: "published".to_string(),
    })
    .await?;
    Ok("Published.".to_string())
}
```

Sign in as someone other than user 1. The table shows the published posts and your own drafts. Only your own posts
have an Edit button. In the form, the status is shown but can't be changed, and there is no "Featured" switch. Only
drafts have Publish and Delete.

<!-- go -->
| Rule | Decides | When it says no |
|---|---|---|
| `AllowView(func(ctx) bool)` | Who may see the screen at all | No menu entry, and every address of the screen answers 403 |
| `AllowViewRecord(func(ctx, m) bool)` | Who may see a record | The record is left out of the table, and opening it answers 404 |
| `AllowCreate(func(ctx) bool)` | Who may create | No "New" button, and creating answers 403 |
| `AllowUpdate(func(ctx, m) bool)` | Who may change a record | No Edit button for it, and saving answers 403 |
| `AllowDelete(func(ctx, m) bool)` | Which records may be deleted, with `Deletable` | The record has no Delete button and is skipped by the bulk Delete |
| `Authorize(func(ctx, m) bool)` on an action | Whether an action may run on a record | The button is hidden for that record. A bulk action skips it and counts it |
| `AllowSee(func(ctx) bool)` on a field | Who sees a field | The field is left out: its value is neither sent nor written |
| `AllowChange(func(ctx) bool)` on a field | Who may change a field | The field is disabled, and the server keeps its value, whatever is sent |
| `Allow(func(ctx) bool)` on a widget | Who sees a widget | It is left out, and its address answers 403 |
| `Allow(func(ctx) bool)` on a [page](panel/pages.md) | Who may open the page | It is not in the menu, and its addresses answer 403 |

The functions get the request's `context.Context`, so `auth.ID(ctx)` and `auth.User[models.User](ctx)` work in them.
<!-- /go -->
<!-- rust -->
| Rule | Decides | When it says no |
|---|---|---|
| `.allow_view(\|request\| ...)` | Who may see the screen at all | No menu entry, and every address of the screen answers 403 |
| `.allow_view_record(\|request, m\| ...)` | Who may see a record | The record is left out of the table, and opening it answers 404 |
| `.allow_create(\|request\| ...)` | Who may create | No "New" button, and creating answers 403 |
| `.allow_update(\|request, m\| ...)` | Who may change a record | No Edit button for it, and saving answers 403 |
| `.allow_delete(\|request, m\| ...)` | Which records may be deleted, with `.deletable(...)` | The record has no Delete button and is skipped by the bulk Delete |
| `.authorize(\|request, m\| ...)` on an action | Whether an action may run on a record | The button is hidden for that record. A bulk action skips it and counts it |
| `.allow_see(\|request\| ...)` on a field | Who sees a field | The field is left out: its value is neither sent nor written |
| `.allow_change(\|request\| ...)` on a field | Who may change a field | The field is disabled, and the server keeps its value, whatever is sent |
| `.allow(\|request\| ...)` on a widget | Who sees a widget | It is left out, and its address answers 403 |
| `.allow(\|request\| ...)` on a [page](panel/pages.md) | Who may open the page | It is not in the menu, and its addresses answer 403 |

The functions get the `&Request`, and `larakit::user_id(request)` gives the id of the user who is signed in. They are
not async, so they can't load from the database; compare ids, or keep finer rules for permissions by name.
<!-- /rust -->

### Records a visitor may not see

The record rule runs on each page of the table after it is loaded. The records it hides still count in the total
and the number of pages. To keep records out entirely, narrow the screen's query instead. The query gets the
request, so it can narrow by visitor. In the screen above, a reader who is not user 1 would then see only their own
posts:

```go fragment
Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
	if auth.ID(ctx) == "1" {
		return q
	}
	return q.WhereEq("user_id", auth.ID(ctx))
}).
```

```rust fragment
.query(|request, q| {
    if larakit::user_id(request) == Some("1") {
        return q;
    }
    let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
    q.filter(Post::user_id.eq(id.unwrap_or_default()))
})
```

The query limits what the screen can reach at all: the table, the forms, the actions and global search. A record
outside it answers 404, even when someone types its address.

## Permissions by name

Every screen, action, widget and page also has a permission with a name. One function answers them all in one
place. It is asked before the rules in code, and both must agree. Without it, every permission is given.

| Name | Opens |
|---|---|
| `{screen}.view` | The screen in the menu and every address of it |
| `{screen}.create`, `{screen}.update` | The form, and adding an option to a select. Only screens with a form have them |
| `{screen}.action.{name}` | One action, and the bulk action of the same name. A screen whose records can be deleted has `{screen}.action.delete` |
| `{screen}.bulk.{name}` | A bulk action without an action of the same name |
| `widget.{name}` | A dashboard widget |
| `page.{page}` | A page of the panel, its widgets and its buttons, such as `page.reports` |
| `page.{page}.action.{name}` | One button of a page of the panel |
| `page.{page}.save` | Saving the form of a page of the panel |
| `{screen}.page.{page}` | A page of each record, such as `posts.page.history`, with `.action.{name}` for its buttons |
| `page.{plugin}/{page}` | A plugin's page, such as `page.reports/posts` |
| `notifications` | The bell in the topbar |

Give the panel the function. Here user 1 may do everything, and everyone else may look at everything and change
posts:

```go fragment
Can: func(ctx context.Context, permission string) bool {
	if auth.ID(ctx) == "1" {
		return true // the owner may do everything
	}
	return strings.HasSuffix(permission, ".view") || permission == "posts.update"
},
```

```rust fragment
.can(|request, permission| {
    if larakit::user_id(request) == Some("1") {
        return true; // the owner may do everything
    }
    permission.ends_with(".view") || permission == "posts.update"
})
```

<!-- go -->
`Permissions()` on the panel lists every permission, in the order of the menu, each with a `Name`, a `Label` and a
`Group` such as the screen's label. The list comes from the code, so it always matches it. It is ready once the panel
is checked. Use it to build a screen or a seeder that hands out permissions.
<!-- /go -->
<!-- rust -->
`.permissions()` on the panel lists every permission, in the order of the menu, each with a name, a label and a group
such as the screen's label. The list comes from the code, so it always matches it. Use it to build a screen or a
seeder that hands out permissions.
<!-- /rust -->

## Roles in the database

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
tables and their rows. See [The command line](cli.md).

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

### Super admins

Super admins come from code, never from the database, so nobody can make themselves one on the Roles screen. They
have every permission, in every [tenant](panel/tenancy.md), and the rules in code still apply to them. Without a
super admin, nobody can do anything until someone gives a role in code.

### The Roles screen

The Roles screen adds "Roles" to the menu. It lists the roles with how many permissions and people each has, and
opens a form to create or change one: its key, its name and its permissions, grouped by screen, page or widget, with
boxes that tick a whole group. Roles can be deleted there, one at a time or several at once.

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
		Columns(larakit.Text("title", "Title"))
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, Roles, RolesScreen, text};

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
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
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
`roles.action.delete`. A super admin always has them. With [multi-tenancy](panel/tenancy.md#roles-per-tenant), each
tenant has roles of its own.

The screen keeps its own rules, on the server, so nobody gets more than they have:

- A permission the visitor doesn't have is left out when they save a role. Unknown permissions are refused.
- A role that can do something the visitor can't is only shown. They can't change it or delete it, and a bulk delete
  leaves it alone.
- Saving a role needs the version the form was opened with, so two people never overwrite each other.

### Seeing the panel as a role

"See the panel as this role", in the ⋮ menu of a role's row, shows the panel as someone with only that role would see
it: the menu, the screens, the buttons and the widgets. A bar on top says so, with "End preview".

- **Nothing is saved.** Every request that would change something is refused with "This is a preview; nothing is
  saved.": saving a form, an action, a delete, an upload, marking notifications as read. What only reads, such as
  search and export, works.
- **Never more than you have.** The preview is offered only to someone who sees the Roles screen, and only for a role
  whose every permission they have. The rules in code still see who the visitor really is.
- **It is kept in the session.** A reload, a new tab and a link show the panel as the role until the preview ends.
  Other people see nothing of it.
- **It ends by itself** when the role is deleted, when you lose a permission it has, or when you choose another
  [tenant](panel/tenancy.md). Signing out works during a preview.

The button starts it with a POST to `{path}/preview`, such as `/admin/preview`, with `{"role": "editor"}` and the
CSRF token, and "End preview" sends a DELETE to the same address. The preview only covers the panel: your
application's own routes outside it are not affected.

### Roles in a person's form

A users screen can give roles too, with one field. Add it to the form's fields:

```go fragment
larakit.RolesField("Roles"),
```

```rust fragment
larakit::roles_field("Roles"),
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

### Giving roles in code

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

With [multi-tenancy](panel/tenancy.md#roles-per-tenant), they work in the tenant of the context. Outside the panel,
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

With [multi-tenancy](panel/tenancy.md#roles-per-tenant), they work in the active tenant of the request they run in.
Outside the panel, name the tenant with the `_for_tenant` functions, such as `give_role_for_tenant`.
<!-- /rust -->

A user is the same text that the roles setting gives, such as `"7"`. The permissions of a visitor are read once for
each request, with one query, so a role that is given or taken counts from their next request. If the permissions
can't be read, nothing is given.

## Every check runs on the server

Each address of the panel checks for itself: the table, a record, the form, every action, the options of a select,
uploads, files, widgets and pages. A request that the panel would never send, such as saving a field that is
disabled or running an action whose button is hidden, gets the same answer as the panel would give: 403, 404, or the
old value kept. Larakit's tests fail when a new address answers without asking for its permission.

A plugin's own routes are the exception: they check for themselves. See [Plugins](plugins.md#routes).
[Security](security.md) lists what else the panel does to stay safe.
