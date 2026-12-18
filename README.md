<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img alt="Larakit" src="docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Admin panels for Laravel.</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="Try the live demo" src="docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="https://larakit.com/docs"><img alt="Read the docs" src="docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">

**English** · [Türkçe](docs/readme/README.tr.md) · [Español](docs/readme/README.es.md) · [Deutsch](docs/readme/README.de.md) · [Français](docs/readme/README.fr.md) · [日本語](docs/readme/README.ja.md) · [简体中文](docs/readme/README.zh-CN.md)

</p>

Larakit adds an admin panel to a [Laravel Go](https://laravel.com/go) or [Laravel Rust](https://laravel.com/rust)
application. You describe tables, forms, actions and dashboards in your server code. Larakit sends them as Inertia
pages, and your application's own React frontend draws them with the `@larakit/react` package, on the server too.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img alt="A Larakit dashboard with stats, a line chart, bars, columns and a doughnut" src="docs/images/dashboard.png">
</picture>

Larakit is before 1.0, so a minor version may still change the API. The [changelog](CHANGELOG.md) says what
changed.

## Quickstart

In a new Laravel Go or Laravel Rust project:

```bash
npx larakit install
```

It asks three questions (the panel's address, roles, the first admin), adds the panel and its pages to your
frontend, builds the application and creates the first admin. Start your application and open `/admin`.

Coming from Larakit 0.4? `npx larakit@latest upgrade` moves your application to 0.5 and lists what is left to do by hand.

## A screen in code

A panel with a dashboard and a screen of blog posts: a searchable table, a filter, a form and a "Publish" button.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Auth:    larakit.Auth[models.User](),
		Screens: []larakit.Screen{Posts()},
		Dashboard: []*larakit.Widget{
			larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
				posts, err := model.Query[models.Post]().Count(ctx)
				return []larakit.Stat{{Label: "Posts", Value: posts, Icon: "file", Screen: "posts"}}, err
			}),
		},
	}
}

// Posts is the screen of blog posts: a table, a filter, a form and a button.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").GloballySearchable().
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("created_at", "Created").DateTime().Sortable(),
		).
		DefaultSort("-created_at").
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"}, larakit.Choice{Value: "published", Label: "Published"}),
		).
		Form(func(in models.PostInput, p *models.Post) { p.Title, p.Status, p.UserID = in.Title, in.Status, in.UserID },
			larakit.TextInput("title").Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Default("draft").Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
		).
		Actions(
			action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
				p.Status = "published"
				return "Published.", model.Save(ctx, p)
			}).Icon("send").Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
		)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{
    Choice, Panel, Resource, Select, SelectFrom, Stat, TextInput, badge, items, select_filter, stats,
    text,
};
use laravel::model::{create, update};

use crate::models::{Post, PostInput, User};

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .screen(posts())
        .dashboard([stats("overview", "Overview", || async {
            let posts = Post::query().count().await?;
            Ok(vec![Stat::new("Posts", posts).icon("file").screen("posts")])
        })])
}

/// The screen of blog posts: a table, a filter, a form and a button.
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
                .date_time()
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
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
                    .default_value("draft"),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
            ],
            |input: PostInput| async move {
                create!(Post {
                    title: input.title,
                    status: input.status,
                    user_id: input.user_id
                })
                .await
            },
            |mut post: Post, input: PostInput| async move {
                update!(post {
                    title: input.title,
                    status: input.status,
                    user_id: input.user_id
                })
                .await?;
                Ok(post)
            },
        )
        .actions([Action::new("publish", "Publish", |mut post: Post| async move {
            update!(post {
                status: "published".to_string()
            })
            .await?;
            Ok("Published.".to_string())
        })
        .icon("send")
        .authorize(|_, post: &Post| post.status == "draft")])
}
```


The [documentation](https://larakit.com/docs) shows every page once for Go and once for Rust: installation, your
first screen, forms, actions, dashboards, roles, themes, layout parts, plugins and the command line.

## What's inside

- **Tables** with search, sorting, filters, tabs, summaries, inline editing, grouping, reordering and CSV export and
  import.
- **Forms** with more than twenty kinds of field, sections, tabs, grids and wizards, validated on the server.
- **Actions** for one record, for many, above the table, in the topbar, with a confirmation or a form of their own.
- **Dashboards** with stats, charts, lists, widget filters and a date filter.
- **Roles and permissions** in code or in the database, a Roles screen and a preview of the panel as a role.
- **Multi-tenancy**, sign-in pages, 64 languages with right-to-left, eight themes and dark mode.
- **Your own components** for any of the 24 parts of the layout, and **plugins** that add columns, fields, widgets,
  pages and parts.
- **Agent skills** for AI coding tools: `npx larakit skills install`.

## Requirements

| | Version |
|---|---|
| Go | 1.27.4 or later, with go.laravel.com v0.4 |
| Rust | 1.99 or later, with laravel-rust 0.2 |
| Node.js | 20.11 or later, for the application's frontend and the `larakit` command |
| Databases | SQLite, PostgreSQL and MySQL |

## Contributing

Larakit is made in this repository: `go` and `rust` hold the server packages, `ui` the `@larakit/core` and
`@larakit/react` packages, `cli` the `larakit` command, `skills` the agent skills, `docs` the documentation and
`protocol` the JSON protocol with the tests every language must pass.
[larakit-go](https://github.com/larakitdev/larakit-go) and [larakit-rust](https://github.com/larakitdev/larakit-rust)
are read-only copies. Issues and pull requests are welcome; for a larger change, please open an issue first.

Please report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## License

MIT. See [LICENSE](LICENSE). Laravel is a trademark of Laravel Holdings Inc. Larakit is an independent project, not
made by or affiliated with Laravel.
