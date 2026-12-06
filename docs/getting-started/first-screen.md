---
title: Your first screen
description: Build a screen for blog posts step by step, with search, sorting, a filter, a form, an action and a dashboard.
---

# Your first screen

A screen shows the records of one model in a table, with a form to create and change them. In this tutorial you
build one for the posts of a blog: a table with search and sorting, a filter by status, a form that checks its input,
a "Publish" button and a small dashboard. At the end of the page is the whole file, ready to copy.

It starts from the panel that [Installation](installation.md) made, in <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->,
and puts the screen in a file of its own, <!-- go -->`admin/posts.go`<!-- /go --><!-- rust -->`src/admin/posts.rs`<!-- /rust -->.
Keep `laravel dev` running while you work: each time you save, the application restarts and the browser shows the
change.

<img alt="A table of records with search, filters and actions" src="../images/table.png">

## The models

The blog has users who write posts. These are ordinary models of your application; Larakit needs nothing extra on
them. A post has a title, a body, a status (`draft` or `published`), a publication date and an author:

<!-- go -->
In `models/post.go`:

```go fragment
type Post struct {
	ID          int64
	UserID      int64
	Title       string
	Body        string
	Status      string
	PublishedAt *time.Time
	CreatedAt   time.Time
	UpdatedAt   time.Time

	User *User `model:"belongs_to"`
}
```

The `User` field with `model:"belongs_to"` lets a column show the author's name. `User` is the user model of a new
application, with an `ID`, a `Name` and an `Email`. Your `posts` table needs the matching columns.
<!-- /go -->
<!-- rust -->
```rust
// src/models/post.rs
use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::User;

#[model]
pub struct Post {
    pub id: i64,
    pub user_id: i64,
    pub title: String,
    pub body: String,
    pub status: String,
    pub published_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub user: BelongsTo<User>,
}
```

The `#[belongs_to]` field lets a column show the author's name. The `User` model is the one of a new application,
with an `id`, a `name` and an `email`. Your `posts` table needs the matching columns.
<!-- /rust -->

## The quick way

The command line can write a starting resource for a model:

```bash
npx larakit make resource Post
```

<!-- go -->
It writes `admin/post.go` with a function `Post()`, a screen named `post` with an ID and a Name column, and adds
`Post()` to `Screens` in `admin/admin.go`. Change the columns to ones the model has (a post has a `title`, not a
`name`): the panel checks every column when the application starts, and stops it with a message that names the
column it can't find.
<!-- /go -->
<!-- rust -->
It writes `src/admin/post.rs` with a function `resource()`, a screen named `post` with an ID column, and prints the
two lines to add to `src/admin.rs`: `mod post;` at the top and `.screen(post::resource())` on the panel.
<!-- /rust -->

The rest of this page builds the screen by hand, one part at a time, so that you see what each part does.

## 1. A table of posts

A resource is a screen for one model. It has a name, used in its address (`posts` is at `/admin/posts`), and a label
for the menu. Columns say what the table shows.

<!-- go -->
Create `admin/posts.go`, next to the panel file:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts is the screen of the blog's posts, at /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status"),
			larakit.Text("created_at", "Created").DateTime(),
		)
}
```

A column's key names the field to show, and `user.name` follows the `User` relation. Larakit loads the relation for
the whole page at once, so a page takes the same few queries however many rows it has.

Then add the screen to the panel, in `Panel()` in `admin/admin.go`:

```go fragment
Screens: []larakit.Screen{Posts()},
```
<!-- /go -->
<!-- rust -->
Create `src/admin/posts.rs`:

```rust
// src/admin/posts.rs
use larakit::{Resource, badge, text};

use crate::models::Post;

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone()),
            text("created_at", "Created", |p: &Post| p.created_at.to_string()).date_time(),
        ])
}
```

Each column reads its value with a closure, and the query loads the author with `.with(Post::user)`, for the whole
page at once.

Then add the screen to the panel in `src/admin.rs`: `mod posts;` at the top, and the screen at the end of the chain in
`panel()`:

```rust fragment
mod posts;

// at the end of the chain in panel():
.screen(posts::resource())
```
<!-- /rust -->

Open `/admin`. "Posts" is in the menu, with the `file` icon. A click on it opens `/admin/posts`, a table that pages
through every post.

## 2. Search and sorting

Mark the title as searchable and sortable, and sort by the newest first. `-` in front of a key means descending.

```go fragment
larakit.Text("title", "Title").Sortable().Searchable(),
larakit.Text("user.name", "Author"),
larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
larakit.Text("created_at", "Created").Since().Sortable(),
```

```rust fragment
text("title", "Title", |p: &Post| p.title.clone())
    .sortable(Post::title)
    .searchable(Post::title),
text("user.name", "Author", |p: &Post| p.user.name.clone()),
badge("status", "Status", |p: &Post| p.status.clone())
    .colors([("draft", "warning"), ("published", "success")]),
text("created_at", "Created", |p: &Post| p.created_at.to_string())
    .since()
    .sortable(Post::created_at),
```

Then, on the resource:

```go fragment
DefaultSort("-created_at").GloballySearchable()
```

```rust fragment
.default_sort("-created_at")
.globally_searchable()
```

The table now has a search box, and a click on a sortable heading sorts by it. The status shows as a yellow or green
badge, and the date as "3 hours ago". Posts also show up in the search box at the top of the panel, which opens with
⌘K or Ctrl+K. [Columns](../resources/columns.md) lists every kind of column and format.

## 3. A filter

A filter narrows the table. This one picks posts by status:

```go fragment
Filters(
	larakit.SelectFilter[models.Post]("status", "Status",
		larakit.Choice{Value: "draft", Label: "Draft"},
		larakit.Choice{Value: "published", Label: "Published"}),
)
```

```rust fragment
.filters([select_filter(
    "status",
    "Status",
    Post::status,
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
)])
```

The table gets a filter button. An address can choose the filter too: `/admin/posts?filter.status=draft` opens the
drafts, so you can link to them. [Filters](../resources/filters.md) has dates, yes/no and filters of your own.

## 4. A form

A form lets people create and change posts. First write the input it sends. It is your application's usual
validated input:

<!-- go -->
```go
// models/post_input.go
package models

import (
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
)

type PostInput struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Status string `json:"status"`
	UserID int64  `json:"user_id"`
}

func (f *PostInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(120)),
		rule.Field(&f.Body, rule.Max(5000)),
		rule.Field(&f.Status, rule.Required, rule.In("draft", "published")),
		rule.Field(&f.UserID, rule.Required, rule.Exists("users", "id")),
	)
}
```
<!-- /go -->
<!-- rust -->
```rust
// src/models/post_input.rs
#[laravel::input]
#[validate(anyone)]
pub struct PostInput {
    #[validate(required, max_length(120))]
    pub title: String,
    #[serde(default)]
    #[validate(max_length(5000))]
    pub body: String,
    #[validate(required, one_of("draft", "published"))]
    pub status: String,
    #[validate(required, exists("users", "id"))]
    pub user_id: i64,
}
```
<!-- /rust -->

Then the form itself: its fields, and what to do with valid input.
<!-- go -->
One function copies the input into the model, and Larakit saves it.
<!-- /go -->
<!-- rust -->
One closure creates a post and another updates one.
<!-- /rust -->

```go fragment
Form(func(in models.PostInput, p *models.Post) {
	p.Title, p.Body, p.Status, p.UserID = in.Title, in.Body, in.Status, in.UserID
},
	larakit.TextInput("title", "Title").Required(),
	larakit.Textarea("body", "Body").Rows(8),
	larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
	larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
)
```

```rust fragment
.form(
    items![
        text_input("title", "Title", |p: &Post| p.title.clone()).required(),
        textarea("body", "Body", |p: &Post| p.body.clone()).rows(8),
        select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
            .required(),
        select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
            .default_value("draft")
            .required(),
    ],
    |input: PostInput| async move {
        create!(Post {
            title: input.title,
            body: input.body,
            status: input.status,
            user_id: input.user_id,
        })
        .await
    },
    |mut post: Post, input: PostInput| async move {
        update!(post {
            title: input.title,
            body: input.body,
            status: input.status,
            user_id: input.user_id,
        })
        .await?;
        Ok(post)
    },
)
```

The table now has a "New" button, which opens the form at `/admin/posts/create`, and a click on a row opens the post
to edit at `/admin/posts/7/edit`. The rules run on the server: when one fails, the form shows the message under its
field. Marking a field as required only shows it as required in the browser; the input's rules are what count.
"Author" is a select that searches users by name as you type.

<img alt="An edit form with sections, a toggle and a file drop zone" src="../images/form.png">

The form opens in a dialog over the table. It can open in a drawer or on a page of its own instead; see
[Themes and layout](../panel/themes-and-layout.md). [Forms](../resources/forms.md) and [Fields](../resources/fields.md)
cover sections, tabs and every kind of field.

## 5. An action

An action is a button for one record. This one publishes a draft. Its authorization decides for which posts the
button shows, and the server checks it again when the button is pressed.

```go fragment
Actions(
	action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
		now := time.Now()
		p.Status, p.PublishedAt = "published", &now
		return "Published.", model.Save(ctx, p)
	}).Icon("send").Confirm("Publish this post?").
		Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
)
```

```rust fragment
.actions([Action::new("publish", "Publish", |mut post: Post| async move {
    update!(post {
        status: "published".to_string(),
        published_at: Some(Timestamp::now()),
    })
    .await?;
    Ok("Published.".to_string())
})
.icon("send")
.confirm("Publish this post?")
.authorize(|_, post: &Post| post.status == "draft")])
```

Drafts now have a "Publish" button. It asks "Publish this post?" first, and the text the action returns is shown as
a message after it runs. [Actions](../resources/actions.md) covers actions for many records, actions above the table
and actions with a form of their own.

## 6. A dashboard

With widgets, the panel opens on a dashboard. Here are two numbers and the latest posts. Add them to the posts file:

```go fragment
// PostCounts counts the drafts and the published posts.
func PostCounts() *larakit.Widget {
	return larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		published, err := model.Query[models.Post]().WhereEq("status", "published").Count(ctx)
		return []larakit.Stat{
			{Label: "Drafts", Value: drafts, Icon: "edit", Screen: "posts"},
			{Label: "Published", Value: published, Icon: "check", Screen: "posts"},
		}, err
	}).Wide()
}

// LatestPosts lists the five newest posts.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	}, larakit.Text("title", "Title"), larakit.Badge("status", "Status")).
		Screen("posts").Link("View all", "posts")
}
```

```rust fragment
/// Counts the drafts and the published posts.
pub fn counts() -> Widget {
    stats("overview", "Overview", || async {
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        let published = Post::query().filter(Post::status.eq("published")).count().await?;
        Ok(vec![
            Stat::new("Drafts", drafts).icon("edit").screen("posts"),
            Stat::new("Published", published).icon("check").screen("posts"),
        ])
    })
    .wide()
}

/// Lists the five newest posts.
pub fn latest() -> Widget {
    let newest = || Post::query().order_by(Post::created_at.desc());
    let columns = [
        text("title", "Title", |p: &Post| p.title.clone()),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ];
    list("latest", "Latest posts", 5, newest, columns)
        .screen("posts")
        .link("View all", "posts")
}
```

Then put them on the dashboard, in place of the two widgets the installer put there:

```go fragment
Dashboard: []*larakit.Widget{PostCounts(), LatestPosts()},
```

```rust fragment
.dashboard([posts::counts(), posts::latest()])
```

`/admin` now shows how many drafts and published posts there are, and the five newest posts. A click on a number
opens the posts, a click on a post opens it, and "View all" opens the table. The counting happens in the database, so
the dashboard stays fast however many posts there are. [Dashboards](../dashboards.md) has charts and the date filter.

## The whole screen

<!-- go -->
The panel in `admin/admin.go` names the screen and the widgets:

```go fragment
// admin/admin.go, in Panel()
Auth:      larakit.Auth[models.User](),
Screens:   []larakit.Screen{Posts()},
Dashboard: []*larakit.Widget{PostCounts(), LatestPosts()},
```

and this is the whole of `admin/posts.go`, ready to copy:

```go
// admin/posts.go
package admin

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
	"go.laravel.com/model"

	"app/models"
)

// Posts is the screen of the blog's posts, at /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").GloballySearchable().
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("created_at", "Created").Since().Sortable(),
		).
		DefaultSort("-created_at").
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"}),
		).
		Form(func(in models.PostInput, p *models.Post) {
			p.Title, p.Body, p.Status, p.UserID = in.Title, in.Body, in.Status, in.UserID
		},
			larakit.TextInput("title", "Title").Required(),
			larakit.Textarea("body", "Body").Rows(8),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
		).
		Actions(
			action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
				now := time.Now()
				p.Status, p.PublishedAt = "published", &now
				return "Published.", model.Save(ctx, p)
			}).Icon("send").Confirm("Publish this post?").
				Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
		)
}

// PostCounts counts the drafts and the published posts.
func PostCounts() *larakit.Widget {
	return larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		published, err := model.Query[models.Post]().WhereEq("status", "published").Count(ctx)
		return []larakit.Stat{
			{Label: "Drafts", Value: drafts, Icon: "edit", Screen: "posts"},
			{Label: "Published", Value: published, Icon: "check", Screen: "posts"},
		}, err
	}).Wide()
}

// LatestPosts lists the five newest posts.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	}, larakit.Text("title", "Title"), larakit.Badge("status", "Status")).
		Screen("posts").Link("View all", "posts")
}
```
<!-- /go -->
<!-- rust -->
The panel in `src/admin.rs` names the screen and the widgets:

```rust fragment
// src/admin.rs
mod posts;

// in panel(), in place of the installer's .dashboard(...):
.dashboard([posts::counts(), posts::latest()])
.auth(larakit::auth::<User>())
.screen(posts::resource())
```

and this is the whole of `src/admin/posts.rs`, ready to copy:

```rust
// src/admin/posts.rs
use larakit::action::Action;
use larakit::{
    Choice, Resource, Stat, Widget, badge, items, list, select, select_filter, select_from, stats,
    text, text_input, textarea,
};
use laravel::model::{create, update};
use laravel::time::Timestamp;

use crate::models::{Post, PostInput, User};

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .globally_searchable()
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("created_at", "Created", |p: &Post| p.created_at.to_string())
                .since()
                .sortable(Post::created_at),
        ])
        .default_sort("-created_at")
        .filters([select_filter(
            "status",
            "Status",
            Post::status,
            [
                Choice::new("draft", "Draft"),
                Choice::new("published", "Published"),
            ],
        )])
        .form(
            items![
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                textarea("body", "Body", |p: &Post| p.body.clone()).rows(8),
                select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
                    .required(),
                select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
                    .default_value("draft")
                    .required(),
            ],
            |input: PostInput| async move {
                create!(Post {
                    title: input.title,
                    body: input.body,
                    status: input.status,
                    user_id: input.user_id,
                })
                .await
            },
            |mut post: Post, input: PostInput| async move {
                update!(post {
                    title: input.title,
                    body: input.body,
                    status: input.status,
                    user_id: input.user_id,
                })
                .await?;
                Ok(post)
            },
        )
        .actions([Action::new("publish", "Publish", |mut post: Post| async move {
            update!(post {
                status: "published".to_string(),
                published_at: Some(Timestamp::now()),
            })
            .await?;
            Ok("Published.".to_string())
        })
        .icon("send")
        .confirm("Publish this post?")
        .authorize(|_, post: &Post| post.status == "draft")])
}

/// Counts the drafts and the published posts.
pub fn counts() -> Widget {
    stats("overview", "Overview", || async {
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        let published = Post::query().filter(Post::status.eq("published")).count().await?;
        Ok(vec![
            Stat::new("Drafts", drafts).icon("edit").screen("posts"),
            Stat::new("Published", published).icon("check").screen("posts"),
        ])
    })
    .wide()
}

/// Lists the five newest posts.
pub fn latest() -> Widget {
    let newest = || Post::query().order_by(Post::created_at.desc());
    let columns = [
        text("title", "Title", |p: &Post| p.title.clone()),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ];
    list("latest", "Latest posts", 5, newest, columns)
        .screen("posts")
        .link("View all", "posts")
}
```
<!-- /rust -->

## Where to go next

- [Resources](../resources/overview.md): what a screen allows, and who may see it.
- [Tables](../resources/tables.md), [Columns](../resources/columns.md) and [Filters](../resources/filters.md).
- [Forms](../resources/forms.md), [Fields](../resources/fields.md),
  [Selects and relations](../resources/selects-and-relations.md) and [File uploads](../resources/uploads.md),
  such as a cover image for each post.
- [Actions](../resources/actions.md) and [Dashboards](../dashboards.md).
- [Configuration](../panel/configuration.md), [Navigation](../panel/navigation.md) and
  [Themes and layout](../panel/themes-and-layout.md) for the panel around your screens.
- [Permissions](../permissions.md): who may see and change what.
