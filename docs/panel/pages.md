---
title: Pages
description: Add pages of their own to the panel's menu, with widgets, buttons and a form, and give each record pages of its own.
---

# Pages

A page is an entry in the menu that is not a screen of records: a report, the settings of a shop, a set of tools.
Use one when what you want to show is not a list of records.

- **A page of the panel** has a heading, a line of text, buttons, [widgets](../dashboards.md) and a form. You
  describe it in code, like a screen, and Larakit draws it.
- **A page of your own** is drawn by a component of your application.
- **A plugin's page** comes with a [plugin](../plugins.md).
- **A page of a record**, such as its history, sits below each record of a screen.

## A page of the panel

Here is a page with the blog's numbers, a button that does something right away, and one that asks for an email
address first:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
		Pages:   []*larakit.Page{Reports()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Group("Blog").
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status"))
}

// Report is what the "Send report" button asks for.
type Report struct {
	Email string `json:"email"`
}

func (r *Report) Rules() validation.Rules {
	return validation.For(r, rule.Field(&r.Email, rule.Required, rule.Email))
}

func Reports() *larakit.Page {
	count := func(ctx context.Context, status string) (int, error) {
		return model.Query[models.Post]().WhereEq("status", status).Count(ctx)
	}
	return larakit.NewPage("reports", "Reports").
		Icon("chart").
		Group("Blog").
		Description("How the blog is doing.").
		Widgets(
			larakit.Stats("totals", "Totals", func(ctx context.Context) ([]larakit.Stat, error) {
				drafts, err := count(ctx, "draft")
				if err != nil {
					return nil, err
				}
				published, err := count(ctx, "published")
				return []larakit.Stat{
					{Label: "Drafts", Value: drafts, Href: "posts?filter.status=draft"},
					{Label: "Published", Value: published},
				}, err
			}).Wide(),
		).
		Actions(
			larakit.HeaderAction("refresh", "Refresh feed", func(ctx context.Context) (string, error) {
				return "The feed is up to date.", nil
			}).Icon("refresh"),
			larakit.HeaderAsk("send", "Send report", func(ctx context.Context, in Report) (string, error) {
				return "Sent to " + in.Email + ".", nil
			}, larakit.TextInput("email", "Email").Email().Required()).Icon("mail"),
		)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, nothing, stats, text, text_input};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .screen(posts())
        .page(reports())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .group("Blog")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
}

/// What the "Send report" button asks for.
#[laravel::input]
#[validate(anyone)]
pub struct Report {
    #[validate(required, email)]
    pub email: String,
}

pub fn reports() -> Page {
    Page::new("reports", "Reports")
        .icon("chart")
        .group("Blog")
        .description("How the blog is doing.")
        .widgets([stats("totals", "Totals", || async {
            let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
            let published = Post::query()
                .filter(Post::status.eq("published"))
                .count()
                .await?;
            Ok(vec![
                Stat::new("Drafts", drafts).href("posts?filter.status=draft"),
                Stat::new("Published", published),
            ])
        })
        .wide()])
        .actions([
            Action::new("refresh", "Refresh feed", |_: ()| async move {
                Ok("The feed is up to date.".to_string())
            })
            .icon("refresh"),
            Action::ask(
                "send",
                "Send report",
                [text_input("email", "Email", nothing).email().required()],
                |_: (), input: Report| async move { Ok(format!("Sent to {}.", input.email)) },
            )
            .icon("mail"),
        ])
}
```

Open `/admin/reports`, or "Reports" under "Blog" in the menu. The page has the heading "Reports", the line "How the
blog is doing.", the two numbers, and the buttons "Refresh feed" and "Send report" next to the heading. A click on
"Drafts" opens the posts, filtered to drafts. "Send report" opens a dialog that asks for the email address.

The page lives at the panel's path and its name, here `/admin/reports`. Its name shares one list with the screens,
so a screen and a page can't have the same name, and `panel`, `dashboard`, `plugins`, `notifications`, `page` and
`widget` are taken.

<!-- go -->
| Method | What it does |
|---|---|
| `NewPage(name, label)` | The page, with its label in the menu and as its heading |
| `.Description(text)` | A line of text under the heading |
| `.Widgets(...)` | Widgets, as on the [dashboard](../dashboards.md). Each name is used once on the page |
| `.Actions(...)` | Buttons next to the heading. See [Buttons](#buttons) |
| `.Form(...)` | A form with a Save button, such as settings. See [A form](#a-form) |
| `.Icon(name)` | Its icon in the menu. See [Navigation](navigation.md#icons) |
| `.Group(heading)` | Puts it below a heading in the menu |
| `.Allow(check)` | Who may open it. The default is everyone in the panel |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Page::new(name, label)` | The page, with its label in the menu and as its heading |
| `.description(text)` | A line of text under the heading |
| `.widgets([...])` | Widgets, as on the [dashboard](../dashboards.md). Each name is used once on the page |
| `.actions([...])` | Buttons next to the heading. See [Buttons](#buttons) |
| `.form([...], load, save)` | A form with a Save button, such as settings. See [A form](#a-form) |
| `.icon(name)` | Its icon in the menu. See [Navigation](navigation.md#icons) |
| `.group(heading)` | Puts it below a heading in the menu |
| `.allow(check)` | Who may open it. The default is everyone in the panel |
<!-- /rust -->

### Widgets

A page takes every widget the dashboard does: stats, charts, lists and widgets of your own, with their settings
for width, a link, polling and who sees them. Each widget loads on its own. The dashboard's date filter is not on a
page, so the date range a widget there reads is the last 7 days.

### Buttons

<!-- go -->
The buttons are the ones [above a table](../resources/actions.md#kinds-of-actions): `HeaderAction` runs right away,
and `HeaderAsk` opens its form in a dialog first. `Confirm`, `Danger`, `Color`, `IconOnly` and `Authorize` work as
they do there.
<!-- /go -->
<!-- rust -->
The buttons are the ones [above a table](../resources/actions.md#kinds-of-actions): `Action::new` on `()` runs right
away, and `Action::ask` opens its form in a dialog first. `confirm`, `danger`, `color`, `icon_only` and `authorize`
work as they do there.
<!-- /rust -->
The message the function returns is shown to the visitor, and the page's widgets load again, as the button may have
changed what they show.

### A form

A page can hold a form with a Save button, such as the settings of a shop. One function gives the values the form
starts with, by the names of the fields. Another gets what was typed, checked by the rules of the input, as an
action with a form does, and returns the message shown after saving.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Shop",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Pages:  []*larakit.Page{Settings()},
	}
}

// ShopSettings is what the settings form sends.
type ShopSettings struct {
	Name string `json:"name"`
	Open bool   `json:"open"`
}

func (s *ShopSettings) Rules() validation.Rules {
	return validation.For(s, rule.Field(&s.Name, rule.Required, rule.Max(50)))
}

func Settings() *larakit.Page {
	return larakit.NewPage("settings", "Settings").
		Icon("gear").
		Form(larakit.NewPageForm(loadSettings, saveSettings,
			larakit.TextInput("name", "Shop name").Required(),
			larakit.Toggle("open", "Open for orders"),
		))
}

func loadSettings(ctx context.Context) (ShopSettings, error) {
	// Read them from where you keep them, such as a table.
	return ShopSettings{Name: "Bean There", Open: true}, nil
}

func saveSettings(ctx context.Context, in ShopSettings) (string, error) {
	// Keep in.Name and in.Open where you keep them.
	return "Settings saved.", nil
}
```

```rust
// src/admin.rs
use larakit::{Page, Panel, nothing, text_input, toggle};
use serde_json::{Value, json};

pub fn panel() -> Panel {
    Panel::new("Shop", "/admin", |request| larakit::user_id(request).is_some()).page(settings())
}

/// What the settings form sends.
#[laravel::input]
#[validate(anyone)]
pub struct ShopSettings {
    #[validate(required, max_length(50))]
    pub name: String,
    #[serde(default)]
    pub open: bool,
}

pub fn settings() -> Page {
    Page::new("settings", "Settings").icon("gear").form(
        [
            text_input("name", "Shop name", nothing).required(),
            toggle("open", "Open for orders", |_: &()| false),
        ],
        load_settings,
        save_settings,
    )
}

async fn load_settings() -> laravel::Result<Value> {
    // Read them from where you keep them, such as a table.
    Ok(json!({ "name": "Bean There", "open": true }))
}

async fn save_settings(input: ShopSettings) -> laravel::Result<String> {
    // Keep input.name and input.open where you keep them.
    let _ = (input.name, input.open);
    Ok("Settings saved.".to_string())
}
```

Open `/admin/settings` and the form shows "Bean There", with "Open for orders" switched on. Empty the name and save,
and the form says the field is required. Save a name, and "Settings saved." appears.

<!-- rust -->
`load` returns anything that turns into a JSON object, such as `json!` or a struct that derives `Serialize`.
`.form_with_request(...)` is the same, with the request passed to both functions, such as to read the active tenant.
<!-- /rust -->

A field of a page's form can't upload files, be hidden or load its options from the server. A password field starts
empty. The rules for who sees and changes a field work as in a screen's form: a field someone may not see isn't sent
to them, and one they may not change keeps the value the load function gives. A page can have a form, widgets and
buttons together; the form comes first.

#### Arrange the form

A page's form takes the same groups as a screen's form: sections, fieldsets, tabs and grids, which
[Forms](../resources/forms.md#layout) explains. The form's columns put that many fields or groups side by side at the
top of the form; the default is 1. In the example above, put the two fields in a section, next to a second one:

```go fragment
Form(larakit.NewPageForm(loadSettings, saveSettings,
	larakit.Section("Shop",
		larakit.TextInput("name", "Shop name").Required(),
		larakit.Toggle("open", "Open for orders"),
	),
	larakit.Section("Look",
		larakit.TextInput("color", "Brand color").Color(),
	),
).Columns(2))
```

```rust fragment
Page::new("settings", "Settings")
    .icon("gear")
    .form(
        items![
            section(
                "Shop",
                items![
                    text_input("name", "Shop name", nothing).required(),
                    toggle("open", "Open for orders", |_: &()| false),
                ],
            ),
            section("Look", [text_input("color", "Brand color", nothing).color()]),
        ],
        load_settings,
        save_settings,
    )
    .form_columns(2)
```

<!-- rust -->
Call `form_columns` after `form`.
<!-- /rust -->

A new field needs a place in the input and in what the load function gives, here a `color`.

### Who may open it

A page the visitor may not open is left out of the menu, and its address, its widgets and its buttons answer 403.
Two things decide, and both must agree:

- The page's own rule, <!-- go -->`.Allow(...)`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust -->.
- The permission `page.{name}`, here `page.reports`, when the panel uses permissions by name or roles. Each button
  has one too: `page.reports.action.send`. A form needs `page.{name}.save` to save; without it, the form is shown
  read only. See [Permissions](../permissions.md#permissions-by-name).

## A page of your own

When widgets, buttons and a form are not what the page needs, a component of your application can draw the whole
page, with data that your server code gives it. This section is being written for this release.

## A plugin's page

A [plugin](../plugins.md) can bring pages of its own, drawn by the plugin's components. They come in the menu after
the pages of the panel, live at the panel's path, the plugin's id and the page's name, such as
`/admin/reports/posts`, and have the permission `page.{plugin}/{page}`, such as `page.reports/posts`.
[Plugins](../plugins.md#pages) explains how a plugin adds one.

## Pages of a record

A screen can give each record pages of its own, built the same way as a page of the panel: a heading, a line of text,
buttons and widgets. Here each post has a "History" page:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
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

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title")).
		RecordPages(History())
}

// History is a page of each post.
func History() *larakit.Page {
	return larakit.NewPage("history", "History").
		Icon("clock").
		Widgets(larakit.Stats("about", "About", func(ctx context.Context) ([]larakit.Stat, error) {
			p := larakit.Record[models.Post](ctx)
			return []larakit.Stat{
				{Label: "Status", Value: p.Status},
				{Label: "Created", Value: p.CreatedAt.Format("2 Jan 2006")},
			}, nil
		})).
		Actions(larakit.HeaderAction("remind", "Remind the author", func(ctx context.Context) (string, error) {
			p := larakit.Record[models.Post](ctx)
			return "Reminded the author of " + p.Title + ".", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, stats, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
        .record_pages([history()])
}

/// A page of each post.
pub fn history() -> Page {
    Page::new("history", "History")
        .icon("clock")
        .widgets([stats("about", "About", || async {
            let post = larakit::record::<Post>()?;
            Ok(vec![
                Stat::new("Status", post.status),
                Stat::new("Created", post.created_at.strftime("%-d %b %Y").to_string()),
            ])
        })])
        .actions([Action::new("remind", "Remind the author", |_: ()| async {
            let post = larakit::record::<Post>()?;
            Ok(format!("Reminded the author of {}.", post.title))
        })])
}
```

Each row of the posts table has "History" in its ⋮ menu. It opens `/admin/posts/7/history` for post 7, with the
post's status and date, and a "Remind the author" button.

The widgets and buttons read the record with <!-- go -->`larakit.Record`<!-- /go --><!-- rust -->`larakit::record`<!-- /rust -->. The
record is the one the address names, read as the screen reads it, so a visitor who can't see the record gets a 404.
<!-- go -->
Outside a page of a record, `Record` is nil. That includes the `Authorize` check on a button, which runs without a
record when the panel lists the buttons.
<!-- /go -->
<!-- rust -->
Outside a page of a record, `record` is a 404. That includes the `authorize` check on a button, which runs without a
record when the panel lists the buttons.
<!-- /rust -->

A page of a record has no form, and its name can't be `edit` or `new`. The visitor needs to see the screen, and the
permission `{screen}.page.{name}`, here `posts.page.history`. Each button has one too:
`posts.page.history.action.remind`.
