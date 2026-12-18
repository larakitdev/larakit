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

[Configuration](../configuration/panel.md#access) shows how to write the rule, and [Signing in](../configuration/sign-in.md) how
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
			larakit.TextInput("title").Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Default("draft").Required().
				AllowChange(isOwner),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Toggle("featured").AllowSee(isOwner),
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
use larakit::{Choice, Panel, Resource, Select, SelectFrom, TextInput, Toggle, items, text};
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
                TextInput::make(Post::title).required(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
                    .default_value("draft")
                    .required()
                    .allow_change(is_owner),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
                Toggle::make(Post::featured).allow_see(is_owner),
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
| `Allow(func(ctx) bool)` on a [page](../configuration/pages.md) | Who may open the page | It is not in the menu, and its addresses answer 403 |

The functions get the request's `context.Context`, so `auth.ID(ctx)` and `auth.User[models.User](../ctx)` work in them.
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
| `.allow(\|request\| ...)` on a [page](../configuration/pages.md) | Who may open the page | It is not in the menu, and its addresses answer 403 |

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
| `{screen}.create`, `{screen}.update` | The form, and adding an option to a select. Only screens with a form have them, and a screen that isn't creatable has no `{screen}.create` |
| `{screen}.action.{name}` | One action, and the bulk action of the same name. A screen whose records can be deleted has `{screen}.action.delete` |
| `{screen}.bulk.{name}` | A bulk action without an action of the same name |
| `widget.{name}` | A dashboard widget |
| `page.{page}` | A page of the panel, its widgets and its buttons, such as `page.reports` |
| `page.{page}.action.{name}` | One button of a page of the panel |
| `page.{page}.save` | Saving the form of a page of the panel |
| `{screen}.page.{page}` | A page of each record, such as `posts.page.history`, with `.action.{name}` for its buttons |
| `page.{plugin}/{page}` | A plugin's page, such as `page.reports/posts` |
| `notifications` | The bell in the topbar |

The list comes from what a screen has, not from its rules in code. A screen with a form has `{screen}.create` even
when <!-- go -->`AllowCreate`<!-- /go --><!-- rust -->`allow_create`<!-- /rust --> says no to everyone: Larakit
can't know that ahead of time, because the rule runs for each request. Giving such a permission opens nothing, since
the rule in code must agree too. It still shows on the [Roles screen](roles.md). A screen that never creates says so with <!-- go -->`Creatable(false)`<!-- /go --><!-- rust -->`.creatable(false)`<!-- /rust -->: it has no `{screen}.create`,
and its create addresses answer 404 (see [edit only](../resources/creating-records.md#edit-only)).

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

## Every check runs on the server

Each address of the panel checks for itself: the table, a record, the form, every action, the options of a select,
uploads, files, widgets and pages. A request that the panel would never send, such as saving a field that is
disabled or running an action whose button is hidden, gets the same answer as the panel would give: 403, 404, or the
old value kept. Larakit's tests fail when a new address answers without asking for its permission.

A plugin's own routes are the exception: they check for themselves. See [Plugins](../plugins/server-part.md#routes).
[Security](../advanced/security.md) lists what else the panel does to stay safe.
