---
title: Dashboards
description: Stats, charts, lists, widget filters and a date filter on the panel's first page, and widgets drawn by your own components.
---

# Dashboards

The dashboard is the panel's first page, at `/admin`. It holds widgets: numbers, charts, short lists, and widgets
that your own React components draw. Each widget loads on its own, so a slow or broken one never holds up the others.
Numbers, bars, slices and rows can link to the records behind them, and a date filter at the top can narrow every
widget to the days a visitor picks.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/dashboard-dark.png">
  <img alt="A Larakit dashboard with stats, a line chart, bars, columns and a doughnut" src="../images/dashboard.png">
</picture>

A panel without widgets opens on its first screen instead.

## A first dashboard

This panel opens on a dashboard of a blog: how many posts there are, the posts by status, and the latest five.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin, which opens on a dashboard of the blog's posts.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
		Dashboard: []*larakit.Widget{
			larakit.Stats("posts", "Posts", func(ctx context.Context) ([]larakit.Stat, error) {
				n, err := model.Query[models.Post]().Count(ctx)
				return []larakit.Stat{{Label: "Posts", Value: n, Icon: "file", Href: "posts"}}, err
			}).Wide(),
			larakit.BarChart("by-status", "Posts by status", func(ctx context.Context) ([]larakit.Point, error) {
				var points []larakit.Point
				for _, status := range []string{"draft", "published"} {
					n, err := model.Query[models.Post]().WhereEq("status", status).Count(ctx)
					if err != nil {
						return nil, err
					}
					points = append(points, larakit.Point{Label: status, Value: float64(n), Href: "posts?filter.status=" + status})
				}
				return points, nil
			}),
			larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
				return q.OrderByDesc("created_at")
			}, larakit.TextColumn("title"), larakit.TextColumn("user.name").Label("Author")).Link("View all", "posts"),
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Point, Stat, TextColumn, bar_chart, list, stats};

use crate::models::{Post, User};

/// The admin panel at /admin, which opens on a dashboard of the blog's posts.
pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .dashboard([
            stats("posts", "Posts", || async {
                let n = Post::query().count().await?;
                Ok(vec![Stat::new("Posts", n).icon("file").href("posts")])
            })
            .wide(),
            bar_chart("by-status", "Posts by status", || async {
                let mut points = Vec::new();
                for status in ["draft", "published"] {
                    let n = Post::query().filter(Post::status.eq(status)).count().await?;
                    points.push(Point::new(status, n).href(format!("posts?filter.status={status}")));
                }
                Ok(points)
            }),
            list(
                "latest",
                "Latest posts",
                5,
                || Post::query().with(Post::user).order_by(Post::created_at.desc()),
                [
                    TextColumn::make(Post::title),
                    TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author"),
                ],
            )
            .link("View all", "posts"),
        ])
}
```

Open `/admin`: the number of posts runs across the top, the bar chart and the list sit side by side below it. A click
on the number or on "View all" opens the posts screen, and a click on a bar opens the posts of that status.

<!-- go -->
Widgets go in `Dashboard`. The order is the order on the page; a wide widget takes a row of its own, the others
sit two to a row.
<!-- /go -->
<!-- rust -->
`.dashboard([...])` takes the widgets. The order is the order on the page; a wide widget takes a row of its own, the
others sit two to a row.
<!-- /rust -->

Every widget has a name and a label. The name is part of the widget's address and of its permission,
`widget.{name}`, so it must be unique and use lowercase letters, digits and dashes. The label is its title.

The function you give a widget runs on the server each time the widget is shown, for the visitor who asked. When it
returns an error, only that widget shows a message, with a button to try again.

A dashboard grows, so give each widget a file of its own, as `npx larakit make widget` does. The rest of this page
does that:
<!-- go -->
a widget is a function in `admin/<name>.go`, such as `func Overview() *larakit.Widget`, and the panel lists it in
`Dashboard: []*larakit.Widget{Overview()}`.
<!-- /go -->
<!-- rust -->
a widget is `pub fn widget() -> Widget` in `src/admin/<name>.rs`, and the panel lists it with `mod overview;` at the
top of `src/admin.rs` and `.dashboard([overview::widget()])`.
<!-- /rust -->

## Kinds of widgets

<!-- go -->
| Function | Shows |
|---|---|
| `Stats` | One or more numbers, each with an icon, a note and a small trend line |
| `LineChart` | How a value changes, oldest point first |
| `AreaChart` | The same, with the area under the line filled |
| `BarChart` | Values side by side, as bars across |
| `ColumnChart` | Values in upright bars, often one for each day or month |
| `DoughnutChart`, `PieChart` | How a whole is split |
| `LineSeries`, `AreaSeries`, `BarSeries`, `ColumnSeries` | Up to 4 values for each label, such as drafts and published posts per day |
| `List` | Up to 100 records of a model, in columns |
| `ComponentWidget` | Data of yours, drawn by a component of your app |
| `CustomWidget` | Data of yours, drawn by a plugin's component |
<!-- /go -->
<!-- rust -->
| Function | Shows |
|---|---|
| `stats` | One or more numbers, each with an icon, a note and a small trend line |
| `line_chart` | How a value changes, oldest point first |
| `area_chart` | The same, with the area under the line filled |
| `bar_chart` | Values side by side, as bars across |
| `column_chart` | Values in upright bars, often one for each day or month |
| `doughnut_chart`, `pie_chart` | How a whole is split |
| `line_series`, `area_series`, `bar_series`, `column_series` | Up to 4 values for each label, such as drafts and published posts per day |
| `list` | Up to 100 records of a model, in columns |
| `component_widget` | Data of yours, drawn by a component of your app |
| `custom_widget` | Data of yours, drawn by a plugin's component |

Each one has a `_with_request` twin, such as `stats_with_request`, whose function gets the `&Request`: to read the
widget's filters, the signed-in user or the tenant.
<!-- /rust -->

## Options of every widget

<!-- go -->
| Method | What it does |
|---|---|
| `Wide()` | Makes the widget as wide as the page |
| `Link(label, href)` | Adds a link to the widget's top corner, such as "View all". Call it again for more. A link to another site (`https://...`) opens in a new tab |
| `Screen(name)` | Makes a list's rows open their records on that screen. Lists only |
| `Poll(30 * time.Second)` | Loads the widget again and again while the page is visible. The shortest time is 5 seconds |
| `Empty(text)` | What the widget says when it has no data, in place of "No data" |
| `Filters(...)` | Filter controls of the widget's own; see [Widget filters](filters.md#widget-filters) |
| `DeferFilters()` | Waits for a click on Apply before it loads the widget with new filters |
| `Assistive(text)` | A description of the widget for screen readers |
| `Allow(func(ctx) bool)` | Decides who may see the widget. The default is everyone in the panel |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `.wide()` | Makes the widget as wide as the page |
| `.link(label, href)` | Adds a link to the widget's top corner, such as "View all". Call it again for more. A link to another site (`https://...`) opens in a new tab |
| `.screen(name)` | Makes a list's rows open their records on that screen. Lists only |
| `.poll(30)` | Loads the widget again and again while the page is visible, every so many seconds. The shortest time is 5 seconds |
| `.empty(text)` | What the widget says when it has no data, in place of "No data" |
| `.filters([...])` | Filter controls of the widget's own; see [Widget filters](filters.md#widget-filters) |
| `.defer_filters(true)` | Waits for a click on Apply before it loads the widget with new filters |
| `.assistive(text)` | A description of the widget for screen readers |
| `.stacked(true)` | Draws a series chart's series on top of each other |
| `.allow(\|request\| bool)` | Decides who may see the widget. The default is everyone in the panel |
<!-- /rust -->

This widget counts the drafts every 30 seconds, for the user with id 1 only:

```go
// admin/draft_queue.go
package admin

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"

	"app/models"
)

// DraftQueue counts the drafts every 30 seconds, for the editor in chief.
func DraftQueue() *larakit.Widget {
	return larakit.Stats("draft-queue", "Drafts", func(ctx context.Context) ([]larakit.Stat, error) {
		n, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		return []larakit.Stat{{Label: "Waiting", Value: n, Icon: "clock"}}, err
	}).
		Poll(30 * time.Second).
		Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" })
}
```

```rust
// src/admin/draft_queue.rs
use larakit::{Stat, Widget, stats};

use crate::models::Post;

/// Counts the drafts every 30 seconds, for the editor in chief.
pub fn widget() -> Widget {
    stats("draft-queue", "Drafts", || async {
        let n = Post::query().filter(Post::status.eq("draft")).count().await?;
        Ok(vec![Stat::new("Waiting", n).icon("clock")])
    })
    .poll(30)
    .allow(|request| larakit::user_id(request) == Some("1"))
}
```

A widget that a visitor may not see is left out of their dashboard, and its address answers 403. Besides this rule,
the permission `widget.{name}` is asked too; see [Permissions](../users/permissions.md).

## Links into tables

A stat's or a point's address, and a widget's links, take an address in the panel, such as `posts` or `posts/12`, or
one that starts with `http:`, `https:`, `mailto:` or `/`. A screen's address can choose what its table starts with:

```text
posts?search=release&sort=-created_at&filter.status=draft
```

`filter.{key}` is a filter of the screen, repeated for several values, as in
`posts?filter.status=draft&filter.status=published`. A date filter takes two days:
`posts?filter.created_at=2026-01-01&filter.created_at=2026-01-31`. Unknown filters and sorts are ignored.
See [Filters](../tables/filters/overview.md).

## Keep it fast

A widget's function runs every time someone opens the dashboard, and again on every poll and every change of the
dates or the filters. Let the database do the counting:

- Count and add up in the database, <!-- go -->with `Count` and `Sum`,<!-- /go --><!-- rust -->with `count()` and `sum(...)`,<!-- /rust -->
  rather than loading every record and adding up in code.
- When you do need rows, select only the columns you use and only the chosen dates.
- Give the columns you filter on, such as `status` and `created_at`, an index.
- Poll only what changes, and choose the longest time that still feels fresh.

[Large tables](../advanced/large-tables.md) has more.
