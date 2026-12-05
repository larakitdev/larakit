---
title: Your first screen
description: Build a screen for blog posts step by step, with search, sorting, a filter, a form, an action and a dashboard.
---

# Your first screen

A screen shows the records of one model in a table, with a form to create and change them. In this tutorial you
build one for the posts of a blog: a table with search and sorting, a filter by status, a form that checks its input,
a "Publish" button and a small dashboard.

It starts from the panel that [Installation](installation.md) made, in <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->.

<img alt="A table of records with search, filters and actions" src="../images/table.png">

## The models

The blog has users who write posts. These are ordinary models of your application; Larakit needs nothing extra on
them<!-- go -->; the `User` field with `model:"belongs_to"` lets a column show the author's name<!-- /go -->.

```go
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

```rust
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

The user model has <!-- go -->an `ID`, a `Name` and an `Email`<!-- /go --><!-- rust -->an `id`, a `name` and an `email`<!-- /rust -->, as in a new
application. Your `posts` table needs the matching columns.

## 1. A table of posts

A resource is a screen for one model. It has a name, used in addresses such as `#/posts`, and a label for the menu.
Columns say what the table shows.

```go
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

```rust
pub fn posts() -> Resource<Post> {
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

<!-- go -->
A column's key names the field to show, and `user.name` follows the `User` relation. Larakit loads the relation for
the whole page at once, so a page takes the same few queries however many rows it has.
<!-- /go -->
<!-- rust -->
Each column reads its value with a closure, and the query loads the relation with `.with(Post::user)`.
<!-- /rust -->

Add the screen to the panel:

```go
Screens: []larakit.Screen{Posts()},
```

```rust
Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .screen(posts())
```

Start the application and open `/admin`. "Posts" is in the menu, with the `file` icon, and the table pages through
every post.

## 2. Search and sorting

Mark the title as searchable and sortable, and sort by the newest first. `-` in front of a key means descending.

```go
larakit.Text("title", "Title").Sortable().Searchable(),
larakit.Text("user.name", "Author"),
larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
larakit.Text("created_at", "Created").Since().Sortable(),
```

```rust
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

```go
DefaultSort("-created_at").GloballySearchable()
```

```rust
.default_sort("-created_at")
.globally_searchable()
```

The table now has a search box, and a click on a sortable heading sorts by it. <!-- go -->`Since`<!-- /go --><!-- rust -->`since`<!-- /rust --> shows the date as
"3 hours ago". <!-- go -->`GloballySearchable`<!-- /go --><!-- rust -->`globally_searchable`<!-- /rust --> also puts posts in the search box at the top of the panel, which
opens with ⌘K or Ctrl+K. [Columns](../resources/columns.md) lists every kind of column and format.

## 3. A filter

A filter narrows the table. This one picks posts by status:

```go
Filters(
	larakit.SelectFilter[models.Post]("status", "Status",
		larakit.Choice{Value: "draft", Label: "Draft"},
		larakit.Choice{Value: "published", Label: "Published"}),
)
```

```rust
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

An address can choose the filter too, such as `#/posts?filter.status=draft`, so you can link to the drafts.
[Filters](../resources/filters.md) has dates, yes/no and filters of your own.

## 4. A form

A form lets people create and change posts. First write the input it sends. It is your application's usual
validated input: <!-- go -->a struct with a `Rules()` method<!-- /go --><!-- rust -->a `#[laravel::input]` struct<!-- /rust -->.

```go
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

```rust
#[laravel::input]
#[validate(anyone)]
pub struct PostInput {
    #[validate(required, max_length(120))]
    pub title: String,
    #[validate(max_length(5000))]
    pub body: Option<String>,
    #[validate(required, one_of("draft", "published"))]
    pub status: String,
    #[validate(required, exists("users", "id"))]
    pub user_id: i64,
}
```

Then the form itself: its fields, and what to do with valid input.
<!-- go -->
One function copies the input into the model, and Larakit saves it.
<!-- /go -->
<!-- rust -->
One function creates a post and another updates one.
<!-- /rust -->

```go
Form(func(in models.PostInput, p *models.Post) {
	p.Title, p.Body, p.Status, p.UserID = in.Title, in.Body, in.Status, in.UserID
},
	larakit.TextInput("title", "Title").Required(),
	larakit.Textarea("body", "Body").Rows(8),
	larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
	larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
)
```

```rust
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
            body: input.body.unwrap_or_default(),
            status: input.status,
            user_id: input.user_id,
        })
        .await
    },
    |mut post: Post, input: PostInput| async move {
        update!(post {
            title: input.title,
            body: input.body.unwrap_or_default(),
            status: input.status,
            user_id: input.user_id,
        })
        .await?;
        Ok(post)
    },
)
```

The table now has a "New" button, and a click on a row opens the post to edit. The rules run on the server: when one
fails, the form shows the message under its field. <!-- go -->`Required()`<!-- /go --><!-- rust -->`required()`<!-- /rust --> only marks the field in the browser; the input's
rules are what count. "Author" is a select that searches users by name as you type.

<img alt="An edit form with sections, a toggle and a file drop zone" src="../images/form.png">

The form opens in a dialog. It can open in a drawer or on a page of its own instead; see
[Themes and layout](../panel/themes-and-layout.md). [Forms](../resources/forms.md) and [Fields](../resources/fields.md)
cover sections, tabs and every kind of field.

## 5. An action

An action is a button for one record. This one publishes a draft. <!-- go -->`Authorize`<!-- /go --><!-- rust -->`authorize`<!-- /rust --> decides for which posts it shows, and
the server checks it again when the button is pressed.

```go
Actions(
	action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
		now := time.Now()
		p.Status, p.PublishedAt = "published", &now
		return "Published.", model.Save(ctx, p)
	}).Icon("send").Confirm("Publish this post?").
		Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
)
```

```rust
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

The text the action returns is shown as a message after it runs. [Actions](../resources/actions.md) covers actions
for many records, actions above the table and actions with a form of their own.

## 6. A dashboard

With widgets, the panel opens on a dashboard. Here are two numbers and the latest posts. A click on a stat opens the
posts screen.

```go
Dashboard: []*larakit.Widget{
	larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		published, err := model.Query[models.Post]().WhereEq("status", "published").Count(ctx)
		return []larakit.Stat{
			{Label: "Drafts", Value: drafts, Icon: "edit", Screen: "posts"},
			{Label: "Published", Value: published, Icon: "check", Screen: "posts"},
		}, err
	}).Wide(),
	larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	}, larakit.Text("title", "Title"), larakit.Badge("status", "Status")).Screen("posts").Link("View all", "posts"),
},
```

```rust
.dashboard([
    stats("overview", "Overview", || async {
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        let published = Post::query().filter(Post::status.eq("published")).count().await?;
        Ok(vec![
            Stat::new("Drafts", drafts).icon("edit").screen("posts"),
            Stat::new("Published", published).icon("check").screen("posts"),
        ])
    })
    .wide(),
    list(
        "latest",
        "Latest posts",
        5,
        || Post::query().order_by(Post::created_at.desc()),
        [
            text("title", "Title", |p: &Post| p.title.clone()),
            badge("status", "Status", |p: &Post| p.status.clone()),
        ],
    )
    .screen("posts")
    .link("View all", "posts"),
])
```

The counting happens in the database, so the dashboard stays fast however many posts there are.
[Dashboards](../dashboards.md) has charts and the date filter.

## The whole screen

Put together, the resource reads like this:

```go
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
```

```rust
pub fn posts() -> Resource<Post> {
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
                    body: input.body.unwrap_or_default(),
                    status: input.status,
                    user_id: input.user_id,
                })
                .await
            },
            |mut post: Post, input: PostInput| async move {
                update!(post {
                    title: input.title,
                    body: input.body.unwrap_or_default(),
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

<!-- go -->
The file imports `context`, `time`, `github.com/larakitdev/larakit-go` as `larakit`,
`github.com/larakitdev/larakit-go/action`, `go.laravel.com/model` and your models.
<!-- /go -->
<!-- rust -->
The file uses `larakit::action::Action`, `larakit::{Choice, Resource, badge, items, select, select_filter,
select_from, text, text_input, textarea}` (and `Stat`, `stats`, `list` for the dashboard), and
`laravel::model::{create, update}`.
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
