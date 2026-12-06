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
  <source media="(prefers-color-scheme: dark)" srcset="images/dashboard-dark.png">
  <img alt="A Larakit dashboard with stats, a line chart, bars, columns and a doughnut" src="images/dashboard.png">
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
			}, larakit.Text("title", "Title"), larakit.Text("user.name", "Author")).Link("View all", "posts"),
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Point, Stat, bar_chart, list, stats, text};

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
                    text("title", "Title", |p: &Post| p.title.clone()),
                    text("user.name", "Author", |p: &Post| p.user.name.clone()),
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

## Stats

A stats widget shows a row of numbers. This one counts the posts and the drafts, and shows the running Larakit
version:

```go
// admin/overview.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Overview counts the posts and the drafts, and shows the running Larakit.
func Overview() *larakit.Widget {
	return larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		posts, err := model.Query[models.Post]().Count(ctx)
		if err != nil {
			return nil, err
		}
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		return []larakit.Stat{
			{Label: "Posts", Value: posts, Icon: "file", Href: "posts"},
			{Label: "Drafts", Value: drafts, Icon: "edit", Href: "posts?filter.status=draft", Color: "warning", Note: "waiting to be published"},
			{Label: "Larakit", Value: larakit.Version(), Icon: "package"},
		}, nil
	}).Wide()
}
```

```rust
// src/admin/overview.rs
use larakit::{Stat, Widget, stats};

use crate::models::Post;

/// Counts the posts and the drafts, and shows the running Larakit.
pub fn widget() -> Widget {
    stats("overview", "Overview", || async {
        let posts = Post::query().count().await?;
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        Ok(vec![
            Stat::new("Posts", posts).icon("file").href("posts"),
            Stat::new("Drafts", drafts)
                .icon("edit")
                .href("posts?filter.status=draft")
                .color("warning")
                .note("waiting to be published"),
            Stat::new("Larakit", larakit::version()).icon("package"),
        ])
    })
    .wide()
}
```

The drafts' note shows in yellow, and a click on their number opens the posts screen with the drafts filter on. A
number is formatted in the visitor's language, and shortened when it is large (12.3K); the full number shows on hover.

<!-- go -->
| Field of `Stat` | What it does |
|---|---|
| `Label` | The text above the number |
| `Value` | A number, or text such as `larakit.Version()` |
| `Icon` | An icon beside the label, such as `file` or `users` |
| `Note` | Small text under the value |
| `Color` | Colors the note and the trend line: `gray`, `primary`, `info`, `success`, `warning` or `danger` |
| `Chart` | A small trend line under the number, oldest value first |
| `Screen` | The screen the number links to, by its name |
| `Href` | Where the number links to instead, such as `posts?filter.status=draft`; see [Links](#links-into-tables) |
<!-- /go -->
<!-- rust -->
| Method of `Stat` | What it does |
|---|---|
| `Stat::new(label, value)` | The text above the number, and the number, or text such as `larakit::version()` |
| `.icon(name)` | An icon beside the label, such as `file` or `users` |
| `.note(text)` | Small text under the value |
| `.color(tone)` | Colors the note and the trend line: `gray`, `primary`, `info`, `success`, `warning` or `danger` |
| `.chart(values)` | A small trend line under the number, oldest value first |
| `.screen(name)` | The screen the number links to, by its name |
| `.href(address)` | Where the number links to instead, such as `posts?filter.status=draft`; see [Links](#links-into-tables) |
<!-- /rust -->

Another color, or a trend value that is not a finite number, makes the widget fail with a message that names the
stat. There is no field for the change since the previous period: work it out with the
[date filter](#the-date-filter) and put it in the note, as the example there does.

## Charts

A chart takes a list of points. A point is one bar, one point of a line or one slice, with a label, a value and,
when you like, an address that a click on it opens. This doughnut shows a shop's orders by status:

```go
// admin/orders_by_status.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// OrdersByStatus splits the orders by their status. A click on a slice opens those orders.
func OrdersByStatus() *larakit.Widget {
	return larakit.DoughnutChart("orders-by-status", "Orders by status", func(ctx context.Context) ([]larakit.Point, error) {
		var points []larakit.Point
		for _, status := range []string{"pending", "paid", "shipped", "cancelled"} {
			n, err := model.Query[models.Order]().WhereEq("status", status).Count(ctx)
			if err != nil {
				return nil, err
			}
			points = append(points, larakit.Point{Label: status, Value: float64(n), Href: "orders?filter.status=" + status})
		}
		return points, nil
	})
}
```

```rust
// src/admin/orders_by_status.rs
use larakit::{Point, Widget, doughnut_chart};

use crate::models::Order;

/// Splits the orders by their status. A click on a slice opens those orders.
pub fn widget() -> Widget {
    doughnut_chart("orders-by-status", "Orders by status", || async {
        let mut points = Vec::new();
        for status in ["pending", "paid", "shipped", "cancelled"] {
            let n = Order::query().filter(Order::status.eq(status)).count().await?;
            points.push(Point::new(status, n).href(format!("orders?filter.status={status}")));
        }
        Ok(points)
    })
}
```

The doughnut shows the total in its middle and a legend. Under every chart but a bar chart, a table lists each label
and value, for screen readers and for exact numbers. A doughnut or pie can't have values below zero. Past 4 slices,
the smallest are shown together as "Other", and the table still lists each one. A value that is not a finite number
(NaN or infinity) makes the widget fail. A chart without points, or a doughnut whose values add up to 0, shows "No
data" in its place.

### Several values for each label

A series chart shows up to 4 values for each label, each in its own color with a legend: drafts and published posts
on each day, or this year's sales next to last year's. The function returns the labels and the series, and each
series has one value for each label, in the same order.

This column chart shows the drafts and the published posts written on each day of the
[date filter](#the-date-filter):

```go
// admin/posts_per_day.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// PostsPerDay shows the drafts and the published posts written on each day the dashboard shows.
func PostsPerDay() *larakit.Widget {
	return larakit.ColumnSeries("posts-per-day", "Posts per day", func(ctx context.Context) ([]string, []larakit.Series, error) {
		days := larakit.Dates(ctx).Days()
		labels := make([]string, len(days))
		drafts := larakit.Series{Label: "Drafts", Values: make([]float64, len(days))}
		published := larakit.Series{Label: "Published", Values: make([]float64, len(days))}
		for i, day := range days {
			labels[i] = day.Format("Jan 2")
			next := day.AddDate(0, 0, 1)
			onDay := func(status string) (float64, error) {
				n, err := model.Query[models.Post]().WhereEq("status", status).
					Where("created_at", ">=", day).Where("created_at", "<", next).Count(ctx)
				return float64(n), err
			}
			var err error
			if drafts.Values[i], err = onDay("draft"); err != nil {
				return nil, nil, err
			}
			if published.Values[i], err = onDay("published"); err != nil {
				return nil, nil, err
			}
		}
		return labels, []larakit.Series{drafts, published}, nil
	}).Wide()
}
```

```rust
// src/admin/posts_per_day.rs
use larakit::{Series, Widget, column_series, dates};
use laravel::time::civil::Date;
use laravel::time::tz::TimeZone;
use laravel::time::{Timestamp, ToSpan};

use crate::models::Post;

/// Shows the drafts and the published posts written on each day the dashboard shows.
pub fn widget() -> Widget {
    column_series("posts-per-day", "Posts per day", || async {
        let (mut labels, mut drafts, mut published) = (Vec::new(), Vec::new(), Vec::new());
        for day in dates().days() {
            let (from, until) = (midnight(day), midnight(day + 1.day()));
            let on = |status: &'static str| {
                Post::query()
                    .filter(Post::status.eq(status))
                    .filter(Post::created_at.ge(from))
                    .filter(Post::created_at.lt(until))
            };
            labels.push(day.strftime("%b %-d").to_string());
            drafts.push(on("draft").count().await?);
            published.push(on("published").count().await?);
        }
        Ok((
            labels,
            vec![Series::new("Drafts", drafts), Series::new("Published", published)],
        ))
    })
    .wide()
}

/// The start of a day, in UTC as the dashboard's days are.
fn midnight(day: Date) -> Timestamp {
    day.to_zoned_datetime(TimeZone::UTC)
        .expect("UTC has every midnight")
        .timestamp()
}
```

<!-- go -->
A `Series` can also choose its own `Color` (a tone), and for lines and areas `Fill` the area under it and `Smooth`
its curve. Series with the same `Stack` name are drawn on top of each other.
<!-- /go -->
<!-- rust -->
`.stacked(true)` on the widget draws the series on top of each other.
<!-- /rust -->
More than 4 series, or a series with another number of values than there are labels, makes the widget fail.

## Lists

A list shows up to a number of records of one model, from 1 to 100, in columns. Its query chooses and orders them,
and its columns are the same as a table's (see [Columns](resources/columns.md)).

```go
// admin/latest_posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// LatestPosts lists the five newest posts. A click on one opens it on the posts screen.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest-posts", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	},
		larakit.Text("title", "Title"),
		larakit.Text("user.name", "Author"),
		larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
		larakit.Text("created_at", "Written").Since(),
	).Screen("posts").Link("View all", "posts")
}
```

```rust
// src/admin/latest_posts.rs
use larakit::{Widget, badge, list, text};

use crate::models::Post;

/// Lists the five newest posts. A click on one opens it on the posts screen.
pub fn widget() -> Widget {
    list(
        "latest-posts",
        "Latest posts",
        5,
        || Post::query().with(Post::user).order_by(Post::created_at.desc()),
        [
            text("title", "Title", |p: &Post| p.title.clone()),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("created_at", "Written", |p: &Post| p.created_at.to_string()).since(),
        ],
    )
    .screen("posts")
    .link("View all", "posts")
}
```

<!-- go -->
Relationships in column keys, such as `user.name`, are loaded for the whole list at once. `Screen("posts")` makes
each row open its record on that screen. A visitor who may not see the posts screen doesn't see the list either.
<!-- /go -->
<!-- rust -->
Load the relationships the columns read in the query, as `.with(Post::user)` does here. `.screen("posts")` makes
each row open its record on that screen. A visitor who may not see the posts screen doesn't see the list either.
<!-- /rust -->
Only a list can open records this way.

## A widget drawn by your own component

When none of the kinds fits, send the data you like and draw it with a React component of your app. The command
line writes both files for you:

```bash
npx larakit make widget Revenue
```

<!-- go -->
It writes `admin/revenue.go` and `resources/js/larakit/components/widgets/Revenue.tsx`, and adds `Revenue()` to
`Dashboard` in `admin/admin.go`. Then fill them in. Here the server adds up the paid orders:
<!-- /go -->
<!-- rust -->
It writes `src/admin/revenue.rs` and `resources/js/larakit/components/widgets/Revenue.tsx`, and adds
`mod revenue;` and `revenue::widget()` to `.dashboard([...])` in `src/admin.rs`. Then fill them in. Here the server
adds up the paid orders:
<!-- /rust -->

```go
// admin/revenue.go
package admin

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Revenue is drawn by resources/js/larakit/components/widgets/Revenue.tsx, with what its function answers as data.
func Revenue() *larakit.Widget {
	return larakit.ComponentWidget("revenue", "Revenue", "widgets/Revenue", func(ctx context.Context) (map[string]any, error) {
		orders, err := model.Query[models.Order]().WhereEq("status", "paid").Count(ctx)
		if err != nil {
			return nil, err
		}
		cents, err := model.Query[models.Order]().WhereEq("status", "paid").Sum[int64](ctx, "total")
		return map[string]any{"cents": cents, "orders": orders}, err
	}).Poll(time.Minute)
}
```

```rust
// src/admin/revenue.rs
use larakit::{Widget, component_widget};
use serde_json::json;

use crate::models::Order;

/// Drawn by resources/js/larakit/components/widgets/Revenue.tsx, with what its function answers as data.
pub fn widget() -> Widget {
    component_widget("revenue", "Revenue", "widgets/Revenue", || async {
        let paid = || Order::query().filter(Order::status.eq("paid"));
        let orders = paid().count().await?;
        let cents: i64 = paid().sum(Order::total).await?.unwrap_or(0);
        Ok(json!({ "cents": cents, "orders": orders }))
    })
    .poll(60)
}
```

and the component gets that answer as `data`:

```tsx
// resources/js/larakit/components/widgets/Revenue.tsx
import type { ComponentWidgetProps } from '@larakit/react';

/** What the server's function answers. */
type Data = { cents: number; orders: number };

/** The revenue of the paid orders. Larakit draws the card and its title, this draws what is in it. */
export default function Revenue({ data }: ComponentWidgetProps<Data>) {
    const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR' });
    return (
        <div>
            <p className="text-3xl font-semibold tabular-nums">{money.format(data.cents / 100)}</p>
            <p className="muted mt-1 text-sm">from {data.orders} paid orders</p>
        </div>
    );
}
```

The widget is a card like the others, titled "Revenue", with the amount inside. Larakit draws the card, the title,
the links and the filters around your component, the placeholder while it loads and the message when it fails; it
asks again every minute, as the poll says. The widget takes every [option of a widget](#options-of-every-widget),
such as its width, links, filters and who sees it, and it works on a [page](panel/pages.md#widgets) as on the
dashboard.

`ComponentWidgetProps<T>` from `@larakit/react` types what the component gets, with `T` the shape of the data:
`data`, what the function answered for the dates and filters chosen, and `reload()`, which asks the server again. A
widget has no `run`: it shows data, and the buttons that change something belong on a page. To draw a whole page
with your component, see [A page of your own](panel/pages.md#a-page-of-your-own).

The name, `widgets/Revenue`, is the file's path in `resources/js/larakit/components` without `.tsx`;
`npx larakit doctor` says when the file is missing. While `laravel dev` runs, Vite updates the card as you change the
component.

<!-- go -->
`ComponentWidget` is the only way to make such a widget: `CustomWidget("component", ...)` is refused when the app
starts, as `CustomWidget` is for a plugin's widgets.
<!-- /go -->
<!-- rust -->
`component_widget` is the only way to make such a widget: `custom_widget("component", ...)` is refused when the app
starts, as `custom_widget` is for a plugin's widgets.
<!-- /rust -->

### Widgets from plugins

A plugin can bring a kind of widget of its own, such as the Stars plugin's average rating. The widget names the
plugin's component, `stars/average`, and sends it data:

```go fragment
larakit.CustomWidget("stars/average", "rating", "Average rating", func(ctx context.Context) (map[string]any, error) {
	return map[string]any{"average": 4.2, "max": 5}, nil
}),
```

```rust fragment
custom_widget("stars/average", "rating", "Average rating", || async {
    Ok(json!({ "average": 4.2, "max": 5 }))
}),
```

See [Plugins](plugins.md).

## Options of every widget

<!-- go -->
| Method | What it does |
|---|---|
| `Wide()` | Makes the widget as wide as the page |
| `Link(label, href)` | Adds a link to the widget's top corner, such as "View all". Call it again for more. A link to another site (`https://...`) opens in a new tab |
| `Screen(name)` | Makes a list's rows open their records on that screen. Lists only |
| `Poll(30 * time.Second)` | Loads the widget again and again while the page is visible. The shortest time is 5 seconds |
| `Empty(text)` | What the widget says when it has no data, in place of "No data" |
| `Filters(...)` | Filter controls of the widget's own; see [Widget filters](#widget-filters) |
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
| `.filters([...])` | Filter controls of the widget's own; see [Widget filters](#widget-filters) |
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
the permission `widget.{name}` is asked too; see [Permissions](permissions.md).

## Widget filters

A widget can have filters of its own: selects in its top corner that change only that widget. The function reads
the chosen value; when nothing is chosen, it gets the filter's default.

```go
// admin/order_count.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// OrderCount counts the orders of the status that its filter chooses.
func OrderCount() *larakit.Widget {
	return larakit.Stats("order-count", "Orders", func(ctx context.Context) ([]larakit.Stat, error) {
		q := model.Query[models.Order]()
		if status := larakit.WidgetFilter(ctx, "status"); status != "" {
			q = q.WhereEq("status", status)
		}
		n, err := q.Count(ctx)
		return []larakit.Stat{{Label: "Orders", Value: n, Icon: "cart"}}, err
	}).
		Filters(larakit.FilterSpec{
			Name: "status", Label: "Status", Default: "paid",
			Options: []larakit.Choice{
				{Value: "pending", Label: "Pending"},
				{Value: "paid", Label: "Paid"},
				{Value: "shipped", Label: "Shipped"},
			},
		}).
		Empty("No orders of this status").
		Assistive("The number of orders of the chosen status")
}
```

```rust
// src/admin/order_count.rs
use larakit::{Choice, Stat, Widget, select_filter, stats_with_request};

use crate::models::Order;

/// Counts the orders of the status that its filter chooses.
pub fn widget() -> Widget {
    stats_with_request("order-count", "Orders", |request| {
        let status = larakit::widget_filter(request, "status");
        async move {
            let mut q = Order::query();
            if let Some(status) = status {
                q = q.filter(Order::status.eq(status));
            }
            let n = q.count().await?;
            Ok(vec![Stat::new("Orders", n).icon("cart")])
        }
    })
    .filters([select_filter(
        "status",
        "Status",
        Order::status,
        [
            Choice::new("pending", "Pending"),
            Choice::new("paid", "Paid"),
            Choice::new("shipped", "Shipped"),
        ],
    )])
    .empty("No orders of this status")
    .assistive("The number of orders of the chosen status")
}
```

The widget gets a Status select in its corner. Choosing "Shipped" loads the widget again with the shipped orders;
the other widgets stay as they are. With <!-- go -->`DeferFilters()`<!-- /go --><!-- rust -->`.defer_filters(true)`<!-- /rust -->,
the widget waits until the visitor clicks Apply.

<!-- go -->
`WidgetFilter` reads the value the browser sent, or the filter's `Default`. Check it like any input before you use it
for more than a comparison.
<!-- /go -->
<!-- rust -->
`larakit::widget_filter` reads the value the browser sent, or `None`. Check it like any input before you use it for
more than a comparison.
<!-- /rust -->

## Links into tables

A stat's or a point's address, and a widget's links, take an address in the panel, such as `posts` or `posts/12`, or
one that starts with `http:`, `https:`, `mailto:` or `/`. A screen's address can choose what its table starts with:

```text
posts?search=release&sort=-created_at&filter.status=draft
```

`filter.{key}` is a filter of the screen, repeated for several values, as in
`posts?filter.status=draft&filter.status=published`. A date filter takes two days:
`posts?filter.created_at=2026-01-01&filter.created_at=2026-01-31`. Unknown filters and sorts are ignored.
See [Filters](resources/filters.md).

## The date filter

A date filter at the top of the dashboard lets the visitor choose the days that every widget shows. The panel turns
it on and says how many of the last days it starts with:

```go
// admin/admin.go
package admin

import (
	"context"
	"fmt"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin. Its dashboard starts with the last 30 days.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:      "Admin",
		Path:      "/admin",
		Access:    func(r *web.Request) bool { return auth.Check(r) },
		Auth:      larakit.Auth[models.User](),
		Dates:     30,
		Dashboard: []*larakit.Widget{NewPosts()},
	}
}

// NewPosts counts the posts of the chosen days, and compares them with as many days before.
func NewPosts() *larakit.Widget {
	return larakit.Stats("new-posts", "New posts", func(ctx context.Context) ([]larakit.Stat, error) {
		d := larakit.Dates(ctx)
		now, err := postsIn(d).Count(ctx)
		if err != nil {
			return nil, err
		}
		before, err := postsIn(d.Previous()).Count(ctx)
		if err != nil {
			return nil, err
		}
		color := "success"
		if now < before {
			color = "danger"
		}
		note := fmt.Sprintf("%+d on the %d days before", now-before, len(d.Days()))
		return []larakit.Stat{{Label: "New posts", Value: now, Icon: "file", Note: note, Color: color}}, nil
	})
}

// postsIn finds the posts created in a range of days.
func postsIn(d larakit.DateRange) *model.Builder[models.Post] {
	return model.Query[models.Post]().Where("created_at", ">=", d.From).Where("created_at", "<", d.Until)
}
```

```rust
// src/admin.rs
use larakit::{DateRange, Panel, Stat, Widget, dates, stats};
use laravel::db::Builder;

use crate::models::{Post, User};

/// The admin panel at /admin. Its dashboard starts with the last 30 days.
pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .dates(30)
        .dashboard([new_posts()])
}

/// Counts the posts of the chosen days, and compares them with as many days before.
fn new_posts() -> Widget {
    stats("new-posts", "New posts", || async {
        let d = dates();
        let now = posts_in(d).count().await?;
        let before = posts_in(d.previous()).count().await?;
        let change = now as i64 - before as i64;
        Ok(vec![
            Stat::new("New posts", now)
                .icon("file")
                .note(format!("{change:+} on the {} days before", d.days().len()))
                .color(if now < before { "danger" } else { "success" }),
        ])
    })
}

/// The posts created in a range of days.
fn posts_in(d: DateRange) -> Builder<Post> {
    Post::query()
        .filter(Post::created_at.ge(d.from()))
        .filter(Post::created_at.lt(d.until()))
}
```

The dashboard's heading gets a date filter, set to "Last 30 days". It also offers shorter ranges, this month, this
year, and "Custom" with two dates to pick. The widget shows the new posts of those days, with "+4 on the 30 days
before" in green under the number. When the visitor picks other days, every widget loads again for them. The choice
is kept for the browser tab, so it is still there when they come back to the dashboard.

The number of days is from 1 to 366; 0, the default, is no date filter. Each widget decides whether it uses the
dates.
<!-- go -->
It reads them with `larakit.Dates(ctx)`, which gives the last 7 days on a dashboard without a date filter.

| Field or method of `DateRange` | What it is |
|---|---|
| `From` | The start of the first day |
| `Until` | The start of the day after the last one, so compare with `<` |
| `Days()` | Each day, oldest first, at midnight |
| `Previous()` | The range of the same length right before this one, to compare with |
<!-- /go -->
<!-- rust -->
It reads them with `larakit::dates()`, which gives the last 7 days on a dashboard without a date filter.

| Method of `DateRange` | What it is |
|---|---|
| `.from()` | The start of the first day |
| `.until()` | The start of the day after the last one, so compare with `lt` |
| `.days()` | Each day, oldest first, as a `Vec<Date>` |
| `.previous()` | The range of the same length right before this one, to compare with |

`dates()` works in the widget's own task. A task that the widget spawns gets the last 7 days, so read the range
first and pass it along.
<!-- /rust -->

Days start at midnight UTC, and the first and the last day both count. The browser asks each widget with
`?from=2026-01-01&to=2026-01-31`. A wrong date, a first day after the last, or more than 10 years answers 422 before
your function runs.

## Draw the dashboard yourself

Three [layout parts](panel/parts.md) draw the dashboard, and your own components can take any of them over:

| Part | What it draws | Props type | What it gets |
|---|---|---|---|
| `dashboard` | The grid of widgets | `DashboardProps` | `widgets`, `Widget` |
| `widget` | One widget, around what it shows | `WidgetProps` | `widget`, `children` |
| `stat` | One number of a stats widget | `StatProps` | `stat`, `href?` |

Each also gets `Default`, Larakit's own drawing. This `stat` component puts a red frame around every number whose
color is `danger`, and leaves the others as they are:

```tsx
// resources/js/larakit/components/parts/Stat.tsx
import type { StatProps } from '@larakit/react';

/** A number of a stats widget: a red frame when it is bad news. */
export default function Stat(props: StatProps) {
    if (props.stat.color !== 'danger') return <props.Default {...props} />;
    return (
        <div className="rounded-(--lk-radius) p-2 ring-2 ring-red-500">
            <props.Default {...props} />
        </div>
    );
}
```

`npx larakit ui publish stat` writes the file and gives the part to it in the panel:

```go fragment
Parts: map[string]string{"stat": "parts/Stat"},
```

```rust fragment
.part("stat", "parts/Stat")
```

The date filter and the dashboard's heading stay Larakit's, whoever draws the parts.

## Keep it fast

A widget's function runs every time someone opens the dashboard, and again on every poll and every change of the
dates or the filters. Let the database do the counting:

- Count and add up in the database, <!-- go -->with `Count` and `Sum`,<!-- /go --><!-- rust -->with `count()` and `sum(...)`,<!-- /rust -->
  rather than loading every record and adding up in code.
- When you do need rows, select only the columns you use and only the chosen dates.
- Give the columns you filter on, such as `status` and `created_at`, an index.
- Poll only what changes, and choose the longest time that still feels fresh.

[Large tables](performance.md) has more.
