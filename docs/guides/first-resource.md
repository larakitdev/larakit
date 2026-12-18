---
title: Your first resource
description: Build a screen for blog posts step by step, from the table in the database to a form, a filter and a button.
---

# Your first resource

A resource is a screen for one model: a table of its records, and a form to create and change them. In this guide
you build one for the posts of a blog. You make the `posts` table and the `Post` model, show the posts in a table,
add a form, search, sorting, a filter and a "Publish" button. The last section has the whole file, ready to copy.

It starts where [Installation](../introduction/installation.md) ends: an application named `blog` with a panel at
`/admin`, `laravel dev` running, and you signed in. Keep `laravel dev` running in its own terminal, and run the
commands of this guide in a second one, in the application's directory.

<img alt="A table of records with search, filters and actions" src="../images/table.png">

## 1. The posts table

A post has a title, a body, a status (`draft` or `published`), a publication date and an author, who is one of the
application's users. First make the table that keeps them. Make a migration:

```bash
laravel make:migration create_posts_table
```

<!-- go -->
It writes a file in `database/migrations/`, named with the date and time, such as
`database/migrations/2026_12_08_120000_create_posts_table.go`, and lists it in `database/migrations/migrations.go`.
Open the new file and give the table its columns:

```go
// database/migrations/2026_12_08_120000_create_posts_table.go
package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPostsTable(ctx context.Context) error {
	return schema.Create(ctx, "posts", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("title")
		table.Text("body")
		table.String("status").Default("draft")
		table.Timestamp("published_at").Nullable()
		table.Timestamps()
	})
}
```
<!-- /go -->
<!-- rust -->
It writes a file in `database/migrations/`, named with the date and time, such as
`database/migrations/2026_12_08_120000_create_posts_table.rs`. The application finds every file in that directory
by itself. Open the new file and give the table its columns:

```rust
// database/migrations/2026_12_08_120000_create_posts_table.rs
use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("posts", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("title");
            table.text("body");
            table.string("status").default("draft");
            table.timestamp("published_at").nullable();
            table.timestamps();
        })
        .await
}
```
<!-- /rust -->

`user_id` points at the `users` table, and deleting a user deletes their posts. The last line adds `created_at` and
`updated_at`. Then create the table:

```bash
laravel migrate
```

**You should see:**

```text
Migrating `2026_12_08_120000_create_posts_table`...
1 migration ran.
```

## 2. The Post model

The model is an ordinary model of your application. Larakit needs nothing extra on it.

<!-- go -->
Create `models/post.go`:

```go fragment
// models/post.go
package models

import "time"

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

Each field is a column of the table. The `User` field with `model:"belongs_to"` is the author, found by `UserID`.
`User` is the user model that came with the application, in `models/user.go`.
<!-- /go -->
<!-- rust -->
Create `src/models/post.rs`:

```rust
// src/models/post.rs
use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::User;

#[model]
pub struct Post {
    pub id: u64,
    pub user_id: u64,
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

Each field is a column of the table. The `#[belongs_to]` field is the author, found by `user_id`. `User` is the user
model that came with the application, in `src/models/user.rs`. Its id is a `u64`, so `user_id` is one too.

Then add the model to `src/models/mod.rs`, next to the user model:

```rust fragment
// src/models/mod.rs
mod post;
mod user;

pub use post::Post;
pub use user::{User, UserFactory};
```
<!-- /rust -->

**You should see** the application build again in the `laravel dev` terminal, with no errors. Nothing in the panel
changes yet.

## 3. A table of posts

A resource has a name, used in its address (`posts` is at `/admin/posts`), and a label for the menu. Its columns say
what the table shows.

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

A column's key names the field to show, and `user.name` follows the `User` relation. Larakit loads the authors of
a whole page at once, so a page takes the same few queries however many rows it has.

Then add the screen to the panel. In `admin/admin.go`, change the `Screens` line: the panel has the resources of
`admin/resources` already (see [larakit discover](../cli/discover.md)), and `Posts()` goes in front of them:

```go fragment
// admin/admin.go, in Panel()
Screens: append([]larakit.Screen{Posts()}, discoveredScreens()...),
```
<!-- /go -->
<!-- rust -->
Create `src/admin/posts.rs`. It is the module `posts` of the panel file `src/admin.rs`:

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

Each column reads its value with a closure. The query loads the authors with `.with(Post::user)`, for a whole page
at once, so a page takes the same few queries however many rows it has.

Then add the screen to the panel. In `src/admin.rs`, declare the module under the `use` lines, and add the screen
after `.auth(...)`:

```rust fragment
// src/admin.rs
mod posts;

// in panel(), after .auth(larakit::auth::<User>()):
.screen(posts::resource())
```
<!-- /rust -->

**You should see** "Posts" in the menu, with a page icon. It opens `/admin/posts`: a table with the headings Title,
Author, Status and Created, and "Nothing found.", because there are no posts yet. The next step adds a form to write
one.

When the application doesn't start after a change, the `laravel dev` terminal shows why. The panel checks every
column when it starts: a key that the model doesn't have stops it with a message that names the column.

## 4. A form

A form lets people create and change posts. It has two parts: the input it sends, with the rules that check it, and
the fields it shows. First the input. It is your application's usual validated input:

<!-- go -->
```go
// models/post_input.go
package models

import (
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
)

// PostInput is what the post form sends.
type PostInput struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Status string `json:"status"`
	UserID int64  `json:"user_id"`
}

func (f *PostInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(120)),
		rule.Field(&f.Body, rule.Required, rule.Max(5000)),
		rule.Field(&f.Status, rule.Required, rule.In("draft", "published")),
		rule.Field(&f.UserID, rule.Required, rule.Exists("users", "id")),
	)
}
```

Then add the form to the resource. This is the whole of `admin/posts.go` now:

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
		).
		Form(func(in models.PostInput, p *models.Post) {
			p.Title, p.Body, p.Status, p.UserID = in.Title, in.Body, in.Status, in.UserID
		},
			larakit.TextInput("title").Required(),
			larakit.Textarea("body").Rows(8).Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Default("draft").Required(),
		)
}
```

`Form` takes a function that copies the checked input into the post, and the fields. Larakit saves the post.
<!-- /go -->
<!-- rust -->
```rust
// src/models/post_input.rs
/// What the post form sends.
#[laravel::input]
#[validate(anyone)]
pub struct PostInput {
    #[validate(required, max_length(120))]
    pub title: String,
    #[validate(required, max_length(5000))]
    pub body: String,
    #[validate(required, one_of(["draft", "published"]))]
    pub status: String,
    #[validate(required, exists("users", "id"))]
    pub user_id: u64,
}
```

Add it to `src/models/mod.rs` too:

```rust fragment
// src/models/mod.rs
mod post;
mod post_input;
mod user;

pub use post::Post;
pub use post_input::PostInput;
pub use user::{User, UserFactory};
```

Then add the form to the resource. This is the whole of `src/admin/posts.rs` now:

```rust
// src/admin/posts.rs
use larakit::{Choice, Resource, Select, SelectFrom, TextInput, Textarea, badge, items, text};
use laravel::model::{create, update};

use crate::models::{Post, PostInput, User};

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
        .form(
            items![
                TextInput::make(Post::title).required(),
                Textarea::make(Post::body).rows(8).required(),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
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
}
```

`.form(...)` takes the fields, a closure that creates a post from the checked input, and one that updates a post.
<!-- /rust -->

**You should see** a "New" button above the table. It opens the form "Create post" at `/admin/posts/create`, with
Title, Body, Author and Status, which starts at Draft. "Author" is a select that searches the users by name as you
type. Write a post, choose yourself as the author and press "Create". The dialog closes and the post is in the table.
Each row has an "Edit" button, which opens the same form at an address such as `/admin/posts/1/edit`.

Press "Create" with an empty title: the form stays open, with a message under the title. The rules run on the
server. Marking a field as required only shows a star in the browser; the input's rules are what count.

<img alt="An edit form with sections, a toggle and a file drop zone" src="../images/form.png">

The form opens in a dialog over the table. It can open in a drawer or on a page of its own instead; see
[Themes and layout](../styling/themes-and-layout.md). [Forms](../forms/overview.md) and [Fields](../forms/fields/overview.md)
cover sections, tabs and every kind of field.

## 5. Search, sorting and a filter

Write two or three more posts, so that there is something to search. Then mark the title as searchable and sortable,
color the status, and show the date as a time ago. Replace the columns with these:

```go fragment
Columns(
	larakit.Text("title", "Title").Sortable().Searchable(),
	larakit.Text("user.name", "Author"),
	larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
	larakit.Text("created_at", "Created").Since().Sortable(),
).
```

```rust fragment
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
```

Then, after the columns, sort by the newest first, and add a filter that picks posts by status. `-` in front of a
key means newest first:

```go fragment
DefaultSort("-created_at").
Filters(
	larakit.SelectFilter[models.Post]("status", "Status",
		larakit.Choice{Value: "draft", Label: "Draft"},
		larakit.Choice{Value: "published", Label: "Published"}),
).
```

```rust fragment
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
```

<!-- go -->
Last, add `GloballySearchable()` after `Icon("file")`, so that posts show up in the search box at the top of the
panel. These need no new imports.
<!-- /go -->
<!-- rust -->
Last, add `.globally_searchable()` after `.icon("file")`, so that posts show up in the search box at the top of the
panel. `select_filter` and `Choice` are new: add them to the `use larakit::{...}` line.
<!-- /rust -->

**You should see** a search box above the table. A click on the Title or the Created heading sorts by that column,
and a second click turns the order around. The status is a yellow or green badge, and the date reads "5 minutes
ago". The filter button at the right of the search box picks drafts or published posts, and the address follows it:
`/admin/posts?filter.status=draft` opens the drafts, so you can link to them. ⌘K or Ctrl+K opens the panel's search,
which finds posts by title.

[Columns](../tables/columns/overview.md) lists every kind of column and format, and [Filters](../tables/filters/overview.md)
has dates, yes/no and filters of your own.

## 6. A button that publishes

An action is a button on each row. This one publishes a draft. Its authorization decides for which posts the button
shows, and the server checks it again when the button is pressed. Add it after the form:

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

<!-- go -->
It needs four imports: `context`, `time`, `github.com/larakitdev/larakit-go/action` and `go.laravel.com/model`. The
whole file below has them.
<!-- /go -->
<!-- rust -->
It needs two imports: `use larakit::action::Action;` and `use laravel::time::Timestamp;`. The whole file below has
them.
<!-- /rust -->

**You should see** a "Publish" button on each draft, next to "Edit". It asks "Publish this post?" first. After it
runs, the message "Published." shows at the top right, the badge turns green, and the button is gone from that row.

[Actions](../actions/overview.md) covers actions for many records, actions above the table and actions with a form of
their own.

## The whole file

<!-- go -->
This is the whole of `admin/posts.go`, ready to copy. When a step above doesn't build, compare your file with it.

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
			larakit.TextInput("title").Required(),
			larakit.Textarea("body").Rows(8).Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Default("draft").Required(),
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
```

The files of this guide are `database/migrations/…_create_posts_table.go`, `models/post.go`, `models/post_input.go`,
`admin/posts.go`, and the `Screens` line in `admin/admin.go`.
<!-- /go -->
<!-- rust -->
This is the whole of `src/admin/posts.rs`, ready to copy. When a step above doesn't build, compare your file with it.

```rust
// src/admin/posts.rs
use larakit::action::Action;
use larakit::{
    Choice, Resource, Select, SelectFrom, TextInput, Textarea, badge, items, select_filter, text,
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
                TextInput::make(Post::title).required(),
                Textarea::make(Post::body).rows(8).required(),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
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
```

The files of this guide are `database/migrations/…_create_posts_table.rs`, `src/models/post.rs`,
`src/models/post_input.rs`, `src/models/mod.rs`, `src/admin/posts.rs`, and the two lines in `src/admin.rs`.
<!-- /rust -->

## Next time, the quick way

For your next model, write the model and its migration as in steps 1 and 2, then let the command line write the
resource from the model's fields:

```bash
npx larakit make resource Category
```

It reads the model `Category` from its source, and writes a table with a column for each of its fields, and a form
with a field for each field that people fill in: text, yes or no, numbers, dates, and a select of the related row for
a belongs-to.

<!-- go -->
It writes the resource in a folder of its own, the package `category`: `admin/resources/category/resource.go` has a
function `Resource()`, a screen named `category`, `table.go` its columns and `form.go` its fields. The form sends
`models.CategoryInput` when there is one, as `PostInput` above, or an `Input` that `form.go` writes, with a `Rules`
method for the required fields. A field of the input that goes to the model's field of the same name needs no `fill`.
`admin/admin.go` doesn't change: the command lists `category.Resource()` in `admin/discovered.go`, whose
`discoveredScreens()` the panel has in `Screens`.
<!-- /go -->
<!-- rust -->
It writes the resource in a folder of its own, the module `resources::category`: `src/admin/resources/category/mod.rs`
has a function `resource()`, a screen named `category`, `table.rs` its columns and `form.rs` its fields, with the
functions that create and update a category. The form sends `CategoryInput` of `crate::models` when there is one, as
`PostInput` above, or an `Input` that `form.rs` writes. `src/admin.rs` doesn't change: the command lists it in
`src/admin/resources/mod.rs` with `pub mod category;`, and in `src/admin/discovered.rs` with
`.screen(resources::category::resource())`, which the panel's `.discovered()` adds.
<!-- /rust -->

The files are a start: drop the columns and fields you don't want, and add the rules your data needs. For the post of
this guide, `npx larakit make resource Post` writes the fields of step 4, with a text input for the status and "User"
for the author, and sends `PostInput`.

This guide kept the posts in one file, registered by hand, which works just as well. The folder gives the table, the
form and the resource's own pages files of their own as the resource grows, and the panel finds it with no line of its
own. A resource you write into the folder by hand, or an AI agent does, joins the list with `npx larakit discover`.
See [make](../cli/make.md).

## Next

- [A page of your own](custom-page.md): a page of authors, drawn by your own React component.
- [A dashboard](dashboard.md): the number of posts, a chart and the latest posts on the first page.
- [Roles](roles.md): let an editor write posts without seeing the rest.
- [Resources](../resources/overview.md), [Tables](../tables/overview.md), [Forms](../forms/overview.md) and
  [Actions](../actions/overview.md) for everything a screen can do, such as a cover image for each post with
  [File uploads](../forms/file-uploads.md).
