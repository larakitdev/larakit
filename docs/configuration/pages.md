---
title: Pages
description: Add pages of their own to the panel's menu, with widgets, buttons, a form or your own React component.
---

# Pages

A page is an entry in the menu that is not a screen of records: a report, the settings of a shop, a set of tools.
Use one when what you want to show is not a list of records.

- **A page of the panel** has a heading, a line of text, buttons, [widgets](../widgets/overview.md) and a form. You
  describe it in code, like a screen, and Larakit draws it.
- **A page of your own** has the heading and buttons of a page of the panel, and a React component of your
  application draws the rest, with data that your server code loads.
- **A plugin's page** comes with a [plugin](../plugins/using.md).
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
			}, larakit.TextInput("email").Email().Required()).Icon("mail"),
		)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, TextInput, stats, text};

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
                [TextInput::keyed("email").email().required()],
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
| `.Widgets(...)` | Widgets, as on the [dashboard](../widgets/overview.md). Each name is used once on the page |
| `.Actions(...)` | Buttons next to the heading. See [Buttons](#buttons) |
| `.Form(...)` | A form with a Save button, such as settings. See [A form](page-forms.md) |
| `.Component(name)` | Your component draws the page. See [A page of your own](custom-pages.md#a-page-of-your-own) |
| `.Load(f)` | The data your component gets |
| `.Calls(...)` | What your component runs on the server, besides the buttons |
| `.Icon(name)` | Its icon in the menu. See [Navigation](navigation.md#icons) |
| `.Group(heading)` | Puts it below a heading in the menu |
| `.Allow(check)` | Who may open it. The default is everyone in the panel |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Page::new(name, label)` | The page, with its label in the menu and as its heading |
| `.description(text)` | A line of text under the heading |
| `.widgets([...])` | Widgets, as on the [dashboard](../widgets/overview.md). Each name is used once on the page |
| `.actions([...])` | Buttons next to the heading. See [Buttons](#buttons) |
| `.form([...], load, save)` | A form with a Save button, such as settings. See [A form](page-forms.md) |
| `.component(name)` | Your component draws the page. See [A page of your own](custom-pages.md#a-page-of-your-own) |
| `.load(f)` | The data your component gets |
| `.calls([...])` | What your component runs on the server, besides the buttons |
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
The buttons are the ones [above a table](../actions/overview.md#kinds-of-actions): `HeaderAction` runs right away,
and `HeaderAsk` opens its form in a dialog first. `Confirm`, `Danger`, `Color`, `IconOnly` and `Authorize` work as
they do there.
<!-- /go -->
<!-- rust -->
The buttons are the ones [above a table](../actions/overview.md#kinds-of-actions): `Action::new` on `()` runs right
away, and `Action::ask` opens its form in a dialog first. `confirm`, `danger`, `color`, `icon_only` and `authorize`
work as they do there.
<!-- /rust -->
The message the function returns is shown to the visitor, and the page's widgets load again, as the button may have
changed what they show.

### Who may open it

A page the visitor may not open is left out of the menu, and its address, its widgets and its buttons answer 403.
Two things decide, and both must agree:

- The page's own rule, <!-- go -->`.Allow(...)`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust -->.
- The permission `page.{name}`, here `page.reports`, when the panel uses permissions by name or roles. Each button
  has one too: `page.reports.action.send`. A form needs `page.{name}.save` to save; without it, the form is shown
  read only. See [Permissions](../users/permissions.md#permissions-by-name).
