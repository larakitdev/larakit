---
title: Custom pages
description: Add a page of your own to the panel's menu, with data from your server and a component that draws it.
---

# Custom pages

A custom page is an entry in the menu with a page of your own: a report, an overview of one part of the app, a set of
tools. There are two kinds:

- **A page of the panel** has a heading, a line of text, buttons and [widgets](../dashboards.md). You write it
  in <!-- go -->Go<!-- /go --><!-- rust -->Rust<!-- /rust --> only, like a screen.
- **A plugin's page** shows whatever you draw. Your server code loads its data, and a small React component in plain
  JavaScript draws it. Use it when widgets and buttons are not enough.

A screen can also give each record pages of its own, such as its history; see [Pages of a record](#pages-of-a-record).

Both have an icon, a group in the menu and a check of who may open them.

## A page of the panel

Here is a page with the blog's numbers, a button that does something right away, and one that asks for an email
address first.

```go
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
            let published = Post::query().filter(Post::status.eq("published")).count().await?;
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

Add it to the panel:

```go
Pages: []*larakit.Page{Reports()},
```

```rust
.page(reports())
```

The page lives at `#/reports`. Its name shares one list with the screens, so a screen and a page can't have the same
name, and `panel`, `dashboard`, `plugins` and `notifications` are taken.

<!-- go -->
| Method | What it does |
|---|---|
| `NewPage(name, label)` | The page, with its label in the menu and as its heading |
| `.Description(text)` | A line of text under the heading |
| `.Widgets(...)` | Widgets, as on the [dashboard](../dashboards.md). Each name is used once on the page |
| `.Actions(...)` | Buttons next to the heading |
| `.Form(...)` | A form with a Save button, such as settings. See below |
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
| `.actions([...])` | Buttons next to the heading |
| `.form([...], load, save)` | A form with a Save button, such as settings. See below |
| `.icon(name)` | Its icon in the menu. See [Navigation](navigation.md#icons) |
| `.group(heading)` | Puts it below a heading in the menu |
| `.allow(check)` | Who may open it. The default is everyone in the panel |
<!-- /rust -->

### Widgets

A page takes every widget the dashboard does: stats, charts, lists and plugin widgets, with their
settings <!-- go -->`Wide`, `Link`, `Poll` and `Allow`<!-- /go --><!-- rust -->`.wide()`, `.link(...)`, `.poll(...)` and `.allow(...)`<!-- /rust -->. Each loads on its own, from
`{path}/api/{page}/widgets/{widget}`. The dashboard's date filter is not on a page, so the date range a widget there
gets from <!-- go -->`larakit.Dates(ctx)`<!-- /go --><!-- rust -->`larakit::dates()`<!-- /rust --> is the last 7 days.

### Buttons

<!-- go -->
The buttons are the same as [above a table](../resources/actions.md#actions-above-the-table): `HeaderAction` and
`HeaderAsk`. One with a form opens it in a dialog first, and `Confirm`, `Danger`, `Color`, `IconOnly` and `Authorize`
work as they do there.
<!-- /go -->
<!-- rust -->
The buttons are the same as [above a table](../resources/actions.md#actions-above-the-table): `Action::new` and
`Action::ask` on `()`. One with a form opens it in a dialog first, and `confirm`, `danger`, `color`, `icon_only` and
`authorize` work as they do there.
<!-- /rust -->
The message the function returns is shown to the user, and the page's widgets load again, as the button may have
changed what they show.

### A form

A page can hold a form with a Save button, such as the settings of a shop. `load` gives the values it starts with,
by the names of the fields, and `save` gets what was typed, checked by the rules of the input, as an action with a form
does. Its message is shown after saving.

```go
type ShopSettings struct {
	Name string `json:"name"`
	Open bool   `json:"open"`
}

func (s *ShopSettings) Rules() validation.Rules {
	return validation.For(s, rule.Field(&s.Name, rule.Required, rule.Max(50)))
}

func settings() *larakit.Page {
	return larakit.NewPage("settings", "Settings").Icon("gear").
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
	// Keep in.Name and in.Open.
	return "Settings saved.", nil
}
```

```rust
#[laravel::input]
#[validate(anyone)]
pub struct ShopSettings {
    #[validate(required, max_length(50))]
    pub name: String,
    pub open: bool,
}

fn settings() -> Page {
    Page::new("settings", "Settings").icon("gear").form(
        [
            text_input("name", "Shop name", nothing).required(),
            toggle("open", "Open for orders", |_: &()| false),
        ],
        || async {
            // Read them from where you keep them, such as a table.
            Ok(serde_json::json!({ "name": "Bean There", "open": true }))
        },
        |input: ShopSettings| async move {
            // Keep input.name and input.open.
            Ok("Settings saved.".to_string())
        },
    )
}
```

<!-- rust -->
`load` returns anything that turns into a JSON object, such as `json!` or a struct that derives `Serialize`.
<!-- /rust -->
The fields are those of an action's form, so a field can't upload files, be hidden or load its options from the server.
A password field starts empty. <!-- go -->`AllowSee` and `AllowChange`<!-- /go --><!-- rust -->`allow_see` and `allow_change`<!-- /rust --> work as in a screen's
form: a field someone may not see isn't sent to them, and one they may not change keeps the value `load` gives. A page
can have a form, widgets and buttons together; the form comes first.

#### Arrange the form

A page's form takes the same groups as a resource's form: `Section`, `Fieldset`, `Tabs` and `Grid`, which [forms
and layout](../resources/forms.md#layout) explains. <!-- go -->`Columns(n)`<!-- /go --><!-- rust -->`form_columns(n)`<!-- /rust --> puts that many
fields or groups side by side at the top of the form; the default is 1.

```go
Form(larakit.NewPageForm(loadSettings, saveSettings,
	larakit.Section("Shop",
		larakit.TextInput("name", "Shop name").Required(),
		larakit.Toggle("open", "Open for orders"),
	).Columns(2),
	larakit.Section("Look",
		larakit.TextInput("color", "Brand color").Color(),
	),
).Columns(2))
```

```rust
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
            )
            .columns(2),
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

### Who may open it

A page the visitor may not open is left out of the menu, and its widgets and buttons answer 403. Two things decide:

- <!-- go -->`Allow`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust --> on the page.
- The permission `page.{name}`, here `page.reports`, when the panel uses `Can` or roles. Each button has one too:
  `page.reports.action.send`. A form needs `page.{name}.save` to save; without it, the form is shown read only. See
  [Permissions](../permissions.md).

## Pages of a record

A screen can give each record pages of its own, built the same way: a heading, a line of text, buttons and widgets.
They live below the record, such as `#/posts/7/history`, and are in the ⋮ menu of each row. Their widgets and buttons
read the record with <!-- go -->`larakit.Record`<!-- /go --><!-- rust -->`larakit::record`<!-- /rust -->.

```go
func history() *larakit.Page {
	return larakit.NewPage("history", "History").Icon("clock").
		Widgets(larakit.Stats("about", "About", func(ctx context.Context) ([]larakit.Stat, error) {
			p := larakit.Record[models.Post](ctx)
			return []larakit.Stat{{Label: "Status", Value: p.Status}, {Label: "Created", Value: p.CreatedAt.Format("2 Jan 2006")}}, nil
		})).
		Actions(larakit.HeaderAction("remind", "Remind the author", func(ctx context.Context) (string, error) {
			p := larakit.Record[models.Post](ctx)
			return "Reminded the author of " + p.Title + ".", nil
		}))
}

larakit.For[models.Post]("posts", "Posts").RecordPages(history())
```

```rust
fn history() -> Page {
    Page::new("history", "History")
        .icon("clock")
        .widgets([stats("about", "About", || async {
            let post = larakit::record::<Post>()?;
            Ok(vec![Stat::new("Status", post.status)])
        })])
        .actions([Action::new("remind", "Remind the author", |_: ()| async {
            let post = larakit::record::<Post>()?;
            Ok(format!("Reminded the author of {}.", post.title))
        })])
}

Resource::new("posts", "Posts", Post::query).record_pages([history()])
```

The record is the one the address names, read as the screen reads it, so a visitor who can't see the record gets a 404.
Outside a page of a record, <!-- go -->`Record` is nil<!-- /go --><!-- rust -->`record` is a 404<!-- /rust -->. That
includes the <!-- go -->`Authorize`<!-- /go --><!-- rust -->`authorize`<!-- /rust --> check on a button, which runs without a record when the panel lists
the buttons. A page of a record has no form; its name can't be `edit` or `new`.

The visitor needs to see the screen, and the permission `{screen}.page.{name}`, here `posts.page.history`. Each button
has one too: `posts.page.history.action.remind`.

## A plugin's page

A plugin's page belongs to a [plugin](../plugins.md), because the plugin is what brings browser code into the panel.
The plugin can live inside your application; it does not have to be a package of its own. Larakit draws the title,
the loading state and errors around it, and checks who may open it.

### Start one

The quickest way is to let the command make a plugin with an example page, and change it:

<!-- go -->
```bash
npx larakit plugin new reports --lang go
```
<!-- /go -->
<!-- rust -->
```bash
npx larakit plugin new reports --lang rust
```
<!-- /rust -->

That creates `larakit-reports` with a column, a field, a widget and a page; delete what you don't need.
[The command line](../cli.md#plugin-new) has the options. The rest of this page builds a page by hand, inside the
application.

### A page by hand

A plugin with one page has three parts: its `larakit.json`, a script, and the server code. Here is a page that counts
the blog's posts, in a `reports` folder of the application.

#### `larakit.json`

The manifest names the plugin and lists its pages. Every name in `pages` needs a page in the server code and a
component in the script.

<!-- go -->
```json
{
  "id": "reports",
  "name": "Reports",
  "version": "1.0.0",
  "protocol": 1,
  "languages": ["go"],
  "script": "plugin.js",
  "pages": ["posts"]
}
```
<!-- /go -->
<!-- rust -->
```json
{
  "id": "reports",
  "name": "Reports",
  "version": "1.0.0",
  "protocol": 1,
  "languages": ["rust"],
  "script": "plugin.js",
  "pages": ["posts"]
}
```
<!-- /rust -->

#### `assets/plugin.js`

The script is a JavaScript module with no build step. Its default export is called once, with the panel's `React`
and a `page` function that adds a page component.

```js
export default function ({ React, page }) {
  const h = React.createElement;
  page('posts', ({ data, reload }) => h('div', null,
    h('p', null, `${data.drafts} drafts, ${data.published} published.`),
    h('button', { className: 'btn', onClick: reload }, 'Count again')));
}
```

The component gets:

| Name | What it is |
|---|---|
| `data` | What the server code answered, a JSON object |
| `reload()` | Loads `data` again |
| `path` | The rest of the address after the page, such as `42` in `#/reports/posts/42`. Empty without one |
| `href(path)` | A link to the page with that path, such as `href('42')`. `href()` is the page's own address |

The page lives at `#/{plugin}/{page}`, here `#/reports/posts`. The component starts anew when the path changes.
`path` is as it is in the address, so encode what you put in.

#### The server code

<!-- go -->
`NewPage` takes the page's name from `larakit.json` and a label for the menu. `Load` is the function that loads its
data. It runs each time the page is opened, and on `reload()`.
<!-- /go -->
<!-- rust -->
`Page::new` takes the page's name from `larakit.json` and a label for the menu. `.load(...)` is the function that
loads its data. It runs each time the page is opened, and on `reload()`.
<!-- /rust -->

```go
// Package reports adds a page about posts to the panel.
package reports

import (
	"context"
	"embed"
	"io/fs"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"

	"app/models"
)

//go:embed larakit.json
var manifest []byte

//go:embed assets
var assets embed.FS

func Plugin() *larakit.Plugin {
	files, err := fs.Sub(assets, "assets")
	if err != nil {
		panic(err)
	}
	return &larakit.Plugin{
		Manifest: manifest,
		Files:    files,
		Pages: []*larakit.Page{
			larakit.NewPage("posts", "Post report").Load(func(ctx context.Context) (map[string]any, error) {
				drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
				if err != nil {
					return nil, err
				}
				published, err := model.Query[models.Post]().WhereEq("status", "published").Count(ctx)
				return map[string]any{"drafts": drafts, "published": published}, err
			}).Icon("chart").Group("Blog").Allow(func(ctx context.Context) bool {
				return auth.ID(ctx) == "1"
			}),
		},
	}
}
```

```rust
use larakit::{Page, Plugin};
use serde_json::json;

use crate::models::Post;

pub fn plugin() -> Plugin {
    Plugin::new(include_str!("larakit.json"))
        .files(laravel::embed!("src/reports/assets"))
        .page(
            Page::new("posts", "Post report").load(|| async {
                let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
                let published = Post::query().filter(Post::status.eq("published")).count().await?;
                Ok(json!({ "drafts": drafts, "published": published }))
            })
            .icon("chart")
            .group("Blog")
            .allow(|request| larakit::user_id(request) == Some("1")),
        )
}
```

<!-- go -->
`Files` is the folder that holds the files the manifest names. `languages` in `larakit.json` must list the language
of your application.

| Method | What it does |
|---|---|
| `NewPage(name, label)` | The page. `name` is in `pages` of `larakit.json` |
| `.Load(load)` | Loads the data that the component gets |
| `.Icon(name)` | Its icon in the menu. See [Navigation](navigation.md#icons) |
| `.Group(heading)` | Puts it below a heading in the menu |
| `.Allow(check)` | Who may open it. The default is everyone in the panel |

`load` gets the request's context, so it can ask who is signed in or read the active tenant.
<!-- /go -->
<!-- rust -->
The code is in `src/reports/mod.rs`, next to `larakit.json` and `assets`. `include_str!` reads a path from the source
file's folder, and `laravel::embed!` a path from the crate's root. `languages` in `larakit.json` must list the
language of your application.

| Method | What it does |
|---|---|
| `Page::new(name, label)` | The page. `name` is in `pages` of `larakit.json` |
| `.load(load)` | Loads the data that the component gets |
| `.icon(name)` | Its icon in the menu. See [Navigation](navigation.md#icons) |
| `.group(heading)` | Puts it below a heading in the menu |
| `.allow(check)` | Who may open it. The default is everyone in the panel |

`load` takes no arguments; use `.load_with_request(|request| async move { ... })` when your loader needs `&Request`,
such as to ask who is signed in or read the active tenant.
<!-- /rust -->

#### Add it to the panel

```go
Plugins: []*larakit.Plugin{reports.Plugin()},
```

```rust
.plugin(crate::reports::plugin())
```

The page is in the menu after the screens and the pages of the panel. With <!-- go -->`.Group("Blog")`<!-- /go --><!-- rust -->`.group("Blog")`<!-- /rust --> it sits under the same heading as the blog's
screens. See [Navigation](navigation.md#order) for the order of the menu.

### Who may open a plugin's page

As with a page of the panel, it is left out of the menu, and its data answers 403. Two things decide:

- <!-- go -->`Allow`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust --> on the page.
- The permission `page.{plugin}/{page}`, here `page.reports/posts`, when the panel uses `Can` or roles. See
  [Permissions](../permissions.md).

Both must agree. The check covers the page and its data only. If the plugin adds routes of its own, such as for a
button that saves something, those routes must check for themselves.

### Asking the server more

A page often needs more than the data it opens with, such as a button that does something. The plugin can add routes
below `{path}/api/plugins/{id}`, and the script calls them with `api`, which sends the CSRF token. Only people allowed
into the panel can reach these routes. [Plugins](../plugins.md) explains routes, `api` and the rest of what a plugin
can bring.

### Testing it

```bash
npx larakit plugin test reports
```

The command checks the manifest and that the script adds the page it lists, then draws the page in a real browser,
light and dark.
<!-- go -->
Then it runs the tests: a plugin inside your application has no `go.mod` of its own, so the command uses the
application's, and tests the plugin's folder.
<!-- /go -->
<!-- rust -->
Then it runs the tests: a plugin inside your application has no `Cargo.toml` of its own, so the command uses the
application's, and tests the whole crate.
<!-- /rust -->
Give the command data to draw in `larakit.test.json`, next to `larakit.json`:

```json
{
  "pages": {
    "posts": [{ "data": { "drafts": 3, "published": 12 }, "path": "" }]
  }
}
```

Call <!-- go -->`Plugin().Check()`<!-- /go --><!-- rust -->`plugin().check()`<!-- /rust --> in a test, so the panel's own checks
run on the plugin too. [The command line](../cli.md#plugin-test) has the options.
