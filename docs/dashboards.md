---
title: Dashboards
description: Stats, charts, lists and a date filter on the panel's first page.
---

# Dashboards

The dashboard is the panel's first page. It holds widgets: numbers, charts, short lists and widgets of your own from
plugins. Each widget loads on its own, so a slow or broken one never holds up the others. Numbers, bars, slices and
rows can link to the records behind them, and a date filter at the top can narrow every widget to the days a visitor
picks.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/dashboard-dark.png">
  <img alt="A Larakit dashboard with stats, a line chart, bars, columns and a doughnut" src="images/dashboard.png">
</picture>

A panel without widgets opens on its first screen instead.

## A first dashboard

This dashboard counts posts, shows them by status, and lists the latest five.

```go
Dashboard: []*larakit.Widget{
	larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		posts, err := model.Query[models.Post]().Count(ctx)
		return []larakit.Stat{{Label: "Posts", Value: posts, Icon: "file", Screen: "posts"}}, err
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
	}, larakit.Text("title", "Title"), larakit.Text("user.name", "Author")).Screen("posts").Link("View all", "posts"),
},
```

```rust
.dashboard([
    stats("overview", "Overview", || async {
        let posts = Post::query().count().await?;
        Ok(vec![Stat::new("Posts", posts).icon("file").screen("posts")])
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
        || Post::query().order_by(Post::created_at.desc()),
        [text("title", "Title", |p: &Post| p.title.clone())],
    )
    .screen("posts")
    .link("View all", "posts"),
])
```

<!-- go -->
Widgets go in `Panel.Dashboard`. The order is the order on the page.
<!-- /go -->
<!-- rust -->
`.dashboard(...)` takes the widgets. The order is the order on the page.
<!-- /rust -->

Every widget has a name and a label. The name is part of the widget's address and of its permission,
`widget.{name}`, so it must be unique and use lowercase letters, digits and dashes. The label is its title.

The function you pass runs each time the widget is shown, on the server, for the visitor who asked. If it
returns an error, only that widget shows a message.

## Kinds of widgets

<!-- go -->
| Function | Shows |
|---|---|
| `Stats` | One or more numbers, with an icon, a note and a small trend line |
| `LineChart` | How a value changes, oldest point first |
| `BarChart` | Values side by side |
| `ColumnChart` | Values in upright bars, often one for each day or month |
| `DoughnutChart` | How a whole is split |
| `PieChart` | How a whole is split into pie slices |
| `AreaChart` | Filled area chart over points |
| `LineSeries` | Up to 4 lines over the same labels |
| `BarSeries` | Up to 4 values for each label |
| `ColumnSeries` | Up to 4 upright bars for each label |
| `AreaSeries` | Up to 4 filled/stacked area series over the same labels |
| `List` | Up to 100 records of a model, in columns |
| `CustomWidget` | Data of yours, drawn by a plugin's component |
<!-- /go -->
<!-- rust -->
| Function | Shows |
|---|---|
| `stats` | One or more numbers, with an icon, a note and a small trend line |
| `line_chart` | How a value changes, oldest point first |
| `bar_chart` | Values side by side |
| `column_chart` | Values in upright bars, often one for each day or month |
| `doughnut_chart` | How a whole is split |
| `pie_chart` | How a whole is split into pie slices |
| `area_chart` | Filled area chart over points |
| `line_series` | Up to 4 lines over the same labels |
| `bar_series` | Up to 4 values for each label |
| `column_series` | Up to 4 upright bars for each label |
| `area_series` | Up to 4 filled/stacked area series over the same labels |
| `list` | Up to 100 records of a model, in columns |
| `custom_widget` | Data of yours, drawn by a plugin's component |
<!-- /rust -->

<!-- rust -->
Every widget constructor also has a `*_with_request` variant (`stats_with_request`, `bar_chart_with_request`, `line_chart_with_request`, `column_chart_with_request`, `doughnut_chart_with_request`, `pie_chart_with_request`, `area_chart_with_request`, `line_series_with_request`, `bar_series_with_request`, `column_series_with_request`, `area_series_with_request`, `list_with_request`, `custom_widget_with_request`) that passes `&Request` to the loader closure so you can read widget filters, the signed-in user, or the active tenant.
<!-- /rust -->

## Stats

<!-- go -->
`Stats` shows a row of numbers. Each `Stat` is one of them.
<!-- /go -->
<!-- rust -->
`stats` shows a row of numbers. Each `Stat` is one of them.
<!-- /rust -->

<!-- go -->
| Field | What it does |
|---|---|
| `Label` | The text above the number |
| `Value` | A number, which the browser formats in the visitor's language, or text |
| `Icon` | An icon beside the label, such as `file` or `users` |
| `Note` | Small text under the value |
| `Color` | Colors the note and the trend line: `gray`, `primary`, `info`, `success`, `warning` or `danger` |
| `Chart` | A small line under the number, oldest value first |
| `Screen` | The screen the number links to |
| `Href` | Where the number links to instead of `Screen`, such as `posts?filter.status=draft` |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| first argument of `Stat::new` | The text above the number |
| second argument of `Stat::new` | A number, which the browser formats in the visitor's language, or text |
| `.icon(name)` | An icon beside the label, such as `file` or `users` |
| `.note(text)` | Small text under the value |
| `.color(tone)` | Colors the note and the trend line: `gray`, `primary`, `info`, `success`, `warning` or `danger` |
| `.chart(values)` | A small line under the number, oldest value first |
| `.screen(name)` | The screen the number links to |
| `.href(address)` | Where the number links to instead of `.screen`, such as `posts?filter.status=draft` |
<!-- /rust -->

```go
larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
	posts, err := model.Query[models.Post]().Count(ctx)
	if err != nil {
		return nil, err
	}
	drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
	return []larakit.Stat{
		{Label: "Posts", Value: posts, Icon: "file", Screen: "posts"},
		{Label: "Drafts", Value: drafts, Icon: "file", Href: "posts?filter.status=draft", Color: "warning", Note: "waiting to be published"},
	}, err
}).Wide(),
```

```rust
stats("overview", "Overview", || async {
    let posts = Post::query().count().await?;
    let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
    Ok(vec![
        Stat::new("Posts", posts).icon("file").screen("posts"),
        Stat::new("Drafts", drafts)
            .icon("file")
            .href("posts?filter.status=draft")
            .color("warning")
            .note("waiting to be published"),
    ])
})
.wide(),
```

A color that is not one of the six tones, or a chart value that is not a finite number, makes the widget fail with
a message that names the stat.

<!-- go -->
There is no field for the change since the previous period. Work it out with [`Previous`](#the-date-filter) and put it
in `Note`, with `Color` for up or down. The example under [the date filter](#the-date-filter) does that.
<!-- /go -->
<!-- rust -->
There is no field for the change since the previous period. Work it out with [`previous`](#the-date-filter) and put it
in `.note`, with `.color` for up or down. The example under [the date filter](#the-date-filter) does that.
<!-- /rust -->

To show which Larakit the application runs, give a stat <!-- go -->`larakit.Version()`<!-- /go --><!-- rust -->`larakit::version()`<!-- /rust -->,
such as `0.5.0`.
<!-- go -->
It is `dev` when Go doesn't know the version, as with a Larakit replaced by a local copy in `go.mod`.
<!-- /go -->

## Charts

<!-- go -->
`LineChart`, `BarChart`, `ColumnChart`, `DoughnutChart`, `PieChart` and `AreaChart` take a list of points.
<!-- /go -->
<!-- rust -->
`line_chart`, `bar_chart`, `column_chart`, `doughnut_chart`, `pie_chart` and `area_chart` take a list of points.
<!-- /rust -->
A `Point` is one point of a line or area, one bar or one slice.

<!-- go -->
| Field | What it does |
|---|---|
| `Label` | The label on the axis or in the legend |
| `Value` | A finite number |
| `Href` | Where a click on the bar, point or slice goes |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| first argument of `Point::new` | The label on the axis or in the legend |
| second argument of `Point::new` | A finite number, of any type, such as a `u64` or an `f64` |
| `.href(address)` | Where a click on the bar, point or slice goes |
<!-- /rust -->

A doughnut or pie chart's values can't be below zero. Past 4 slices, the smallest are shown together as "Other", and the
chart's table shows each one. A value that is not a finite number (NaN or infinity) makes the widget fail.

```go
larakit.DoughnutChart("by-author", "Posts by author", func(ctx context.Context) ([]larakit.Point, error) {
	users, err := model.Query[models.User]().Get(ctx)
	if err != nil {
		return nil, err
	}
	var points []larakit.Point
	for _, u := range users {
		n, err := model.Query[models.Post]().WhereEq("user_id", u.ID).Count(ctx)
		if err != nil {
			return nil, err
		}
		points = append(points, larakit.Point{Label: u.Name, Value: float64(n)})
	}
	return points, nil
}),
```

```rust
doughnut_chart("by-status-share", "Posts by status", || async {
    let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
    let published = Post::query().filter(Post::status.eq("published")).count().await?;
    Ok(vec![Point::new("Draft", drafts), Point::new("Published", published)])
}),
```

### Series

<!-- go -->
`LineSeries`, `BarSeries`, `ColumnSeries` and `AreaSeries` show up to four values for each label, such as drafts and published
posts on each day. The function returns the labels and the series. A `Series` has a label and one value for each
label, in the same order. `Series` also supports `Color`, `Fill`, `Smooth`, and `Stack`. More than 4 series, or a series with the wrong number of values, makes the widget fail.
<!-- /go -->
<!-- rust -->
`line_series`, `bar_series`, `column_series` and `area_series` show up to four values for each label, such as drafts and published
posts on each day. The function returns the labels and the series. A `Series` has a label and one value for each
label, in the same order. `.stacked(true)` on the widget stacks the series. More than 4 series, or a series with the wrong number of values, makes the widget fail.
<!-- /rust -->

```go
larakit.LineSeries("by-status-per-day", "Drafts and published per day", func(ctx context.Context) ([]string, []larakit.Series, error) {
	days := larakit.Dates(ctx).Days()
	labels := make([]string, len(days))
	drafts := larakit.Series{Label: "Drafts", Values: make([]float64, len(days))}
	published := larakit.Series{Label: "Published", Values: make([]float64, len(days))}
	for i, day := range days {
		labels[i] = day.Format("Jan 2")
		one := larakit.DateRange{From: day, Until: day.Add(24 * time.Hour)}
		d, err := inRange(one).WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, nil, err
		}
		p, err := inRange(one).WhereEq("status", "published").Count(ctx)
		if err != nil {
			return nil, nil, err
		}
		drafts.Values[i], published.Values[i] = float64(d), float64(p)
	}
	return labels, []larakit.Series{drafts, published}, nil
}),
```

```rust
line_series("by-status-per-day", "Drafts and published per day", || async {
    let mut labels = Vec::new();
    let (mut drafts, mut published) = (Vec::new(), Vec::new());
    for day in dates().days() {
        let on_day = || Post::query().filter(Post::created_at.date().eq(day));
        labels.push(day.to_string());
        drafts.push(on_day().filter(Post::status.eq("draft")).count().await?);
        published.push(on_day().filter(Post::status.eq("published")).count().await?);
    }
    Ok((labels, vec![Series::new("Drafts", drafts), Series::new("Published", published)]))
}),
```

<!-- go -->
`inRange` and `Dates` are explained under [the date filter](#the-date-filter).
<!-- /go -->
<!-- rust -->
`dates()` is explained under [the date filter](#the-date-filter).
<!-- /rust -->

## Lists

<!-- go -->
`List` shows up to `limit` records of one model, from 1 to 100. The query function chooses and orders them, and the
columns are the same as a table's (see [Columns](resources/columns.md)). Relationships in column keys, such as
`user.name`, are loaded up front.
<!-- /go -->
<!-- rust -->
`list` shows up to `limit` records of one model, from 1 to 100. The query function chooses and orders them, and the
columns are the same as a table's (see [Columns](resources/columns.md)). Load relationships in the query, such as
`Post::query().with(Post::user)`.
<!-- /rust -->

<!-- go -->
`.Screen("posts")` makes each row open its record on that screen, for visitors who may see it. Only a list can open
records this way.
<!-- /go -->
<!-- rust -->
`.screen("posts")` makes each row open its record on that screen, for visitors who may see it. Only a list can open
records this way.
<!-- /rust -->

## Widgets of your own

<!-- go -->
`CustomWidget` sends any data you like to a component that a plugin draws. Its first argument is the component,
`plugin/name`, such as `stars/average`. See [Plugins](plugins.md).
<!-- /go -->
<!-- rust -->
`custom_widget` sends any data you like to a component that a plugin draws. Its first argument is the component,
`plugin/name`, such as `stars/average`. See [Plugins](plugins.md).
<!-- /rust -->

```go
larakit.CustomWidget("stars/average", "rating", "Average rating", func(ctx context.Context) (map[string]any, error) {
	return map[string]any{"average": 4.2, "max": 5}, nil
}),
```

```rust
custom_widget("stars/average", "rating", "Average rating", || async {
    Ok(json!({ "average": 4.2, "max": 5 }))
}),
```

## Options of every widget

<!-- go -->
| Method | What it does |
|---|---|
| `.Wide()` | Makes the widget as wide as the page |
| `.Link(label, href)` | Adds a link to the widget's top corner, such as "View all". Call it again for more. A link to another site (`https://...`) opens in a new tab |
| `.Screen(name)` | Makes a list's rows open their records on that screen. Lists only |
| `.Poll(30 * time.Second)` | Loads the widget again and again while the page is visible. The shortest time is 5 seconds |
| `.Empty(msg)` | Custom message shown when the widget has no data |
| `.Filters(...)` | Attaches filter controls directly to the widget |
| `.DeferFilters()` | Waits to refresh the widget until the visitor clicks Apply |
| `.Assistive(text)` | Accessible / screen-reader description text for the widget |
| `.Allow(func(ctx) bool)` | Decides who may see the widget. The default is everyone in the panel |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `.wide()` | Makes the widget as wide as the page |
| `.link(label, href)` | Adds a link to the widget's top corner, such as "View all". Call it again for more. A link to another site (`https://...`) opens in a new tab |
| `.screen(name)` | Makes a list's rows open their records on that screen. Lists only |
| `.poll(30)` | Loads the widget again and again while the page is visible, every so many seconds. The shortest time is 5 seconds |
| `.empty(msg)` | Custom message shown when the widget has no data |
| `.filters([...])` | Attaches filter controls directly to the widget |
| `.defer_filters(true)` | Waits to refresh the widget until the visitor clicks Apply |
| `.assistive(text)` | Accessible / screen-reader description text for the widget |
| `.stacked(true)` | Stacks multi-series charts |
| `.allow(\|request\| bool)` | Decides who may see the widget. The default is everyone in the panel |
<!-- /rust -->

### Widget filters

<!-- go -->
Attach per-widget filter controls with `Filters` and read active values inside the loader via `larakit.WidgetFilter(ctx, key)`:
<!-- /go -->
<!-- rust -->
Attach per-widget filter controls with `.filters(...)` and read active values inside the loader via `larakit::widget_filter(request, key)`:
<!-- /rust -->

```go
larakit.Stats("orders-summary", "Orders", func(ctx context.Context) ([]larakit.Stat, error) {
	status := larakit.WidgetFilter(ctx, "status")
	q := model.Query[models.Order]()
	if status != "" {
		q = q.WhereEq("status", status)
	}
	n, err := q.Count(ctx)
	return []larakit.Stat{{Label: "Orders", Value: n}}, err
}).
	Filters(larakit.FilterSpec{
		Name: "status", Label: "Status", Default: "paid",
		Options: []larakit.Choice{
			{Value: "paid", Label: "Paid"},
			{Value: "pending", Label: "Pending"},
		},
	}).
	DeferFilters().
	Empty("No matching orders").
	Assistive("Order count filtered by status")
```

```rust
stats_with_request("orders-summary", "Orders", |request| {
    let status = larakit::widget_filter(request, "status");
    async move {
        let mut q = Order::query();
        if let Some(s) = status {
            q = q.filter(Order::status.eq(s));
        }
        let n = q.count().await?;
        Ok(vec![Stat::new("Orders", n)])
    }
})
.filters([select_filter(
    "status",
    "Status",
    Order::status,
    [Choice::new("paid", "Paid"), Choice::new("pending", "Pending")],
)])
.defer_filters(true)
.empty("No matching orders")
.assistive("Order count filtered by status")
```

```go
larakit.Stats("queue", "Drafts", func(ctx context.Context) ([]larakit.Stat, error) {
	n, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
	return []larakit.Stat{{Label: "Drafts", Value: n}}, err
}).Poll(30 * time.Second).Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" }),
```

```rust
stats("queue", "Drafts", || async {
    let n = Post::query().filter(Post::status.eq("draft")).count().await?;
    Ok(vec![Stat::new("Drafts", n)])
})
.poll(30)
.allow(|request| larakit::user_id(request) == Some("1")),
```

A widget that a visitor may not see is left out of their dashboard, and its address answers 403. <!-- go -->Besides `Allow`,<!-- /go --><!-- rust -->Besides `.allow`,<!-- /rust -->
the permission `widget.{name}` is asked too; see [Permissions](permissions.md).

## Links into tables

<!-- go -->
`Href` of a stat or a point, and `Link`, take an address in the panel, such as `posts/12`, or one that starts with
`http:`, `https:`, `mailto:`, `/` or `#`. A screen's address can choose what its table starts with:
<!-- /go -->
<!-- rust -->
`.href` of a stat or a point, and `.link`, take an address in the panel, such as `posts/12`, or one that starts with
`http:`, `https:`, `mailto:`, `/` or `#`. A screen's address can choose what its table starts with:
<!-- /rust -->

```text
posts?search=release&sort=-created_at&filter.status=draft
```

`filter.{key}` is a filter of the screen, repeated for several values, as in
`posts?filter.status=draft&filter.status=published`. A date filter takes two days:
`posts?filter.created_at=2026-01-01&filter.created_at=2026-01-31`. Unknown filters and sorts are ignored.
See [Filters](resources/filters.md).

## The date filter

<!-- go -->
`Dates: 30` puts a date filter at the top of the dashboard. It starts with the last 30 days, and the visitor can
choose others. The number can be from 1 to 366; 0 is no filter.
<!-- /go -->
<!-- rust -->
`.dates(30)` puts a date filter at the top of the dashboard. It starts with the last 30 days, and the visitor can
choose others. The number can be from 1 to 366; 0 is no filter.
<!-- /rust -->

<!-- go -->
Each widget decides whether it uses the dates. It reads them with `larakit.Dates(ctx)`. Without a date filter, it
gives the last 7 days.
<!-- /go -->
<!-- rust -->
Each widget decides whether it uses the dates. It reads them with `larakit::dates()`. Without a date filter, it gives
the last 7 days.
<!-- /rust -->

<!-- go -->
| Method | What it is |
|---|---|
| `d.From` | The start of the first day |
| `d.Until` | The start of the day after the last one, so compare with `<` |
| `d.Days()` | Each day, oldest first, as `[]time.Time` at midnight |
| `d.Previous()` | The range of the same length right before this one, to compare with |
<!-- /go -->
<!-- rust -->
| Method | What it is |
|---|---|
| `d.from()` | The start of the first day |
| `d.until()` | The start of the day after the last one, so compare with `lt` |
| `d.days()` | Each day, oldest first, as a `Vec<Date>` |
| `d.previous()` | The range of the same length right before this one, to compare with |
<!-- /rust -->

Days start at midnight UTC. The first and the last day both count.

This widget counts the posts of the chosen days and compares them with the days before:

```go
// inRange finds the posts created in a range of days.
inRange := func(d larakit.DateRange) *model.Builder[models.Post] {
	return model.Query[models.Post]().Where("created_at", ">=", d.From).Where("created_at", "<", d.Until)
}

larakit.Stats("new-posts", "New posts", func(ctx context.Context) ([]larakit.Stat, error) {
	d := larakit.Dates(ctx)
	now, err := inRange(d).Count(ctx)
	if err != nil {
		return nil, err
	}
	before, err := inRange(d.Previous()).Count(ctx)
	if err != nil {
		return nil, err
	}
	color := "success"
	if now < before {
		color = "danger"
	}
	return []larakit.Stat{{Label: "New posts", Value: now, Icon: "file",
		Note: fmt.Sprintf("%+d on the %d days before", now-before, len(d.Days())), Color: color}}, nil
}),
```

```rust
// Finds the posts created in a range of days.
fn in_range(d: DateRange) -> Builder<Post> {
    Post::query()
        .filter(Post::created_at.ge(d.from()))
        .filter(Post::created_at.lt(d.until()))
}

stats("new-posts", "New posts", || async {
    let d = dates();
    let now = in_range(d).count().await?;
    let before = in_range(d.previous()).count().await?;
    let change = now as i64 - before as i64;
    Ok(vec![
        Stat::new("New posts", now)
            .icon("file")
            .note(format!("{change:+} on the {} days before", d.days().len()))
            .color(if now < before { "danger" } else { "success" }),
    ])
}),
```

<!-- rust -->
`dates()` works in the widget's own task. A task that the widget spawns gets the last 7 days, so read the range first
and pass it along.
<!-- /rust -->

The browser asks each widget with `?from=2026-01-01&to=2026-01-31`. A wrong date, a first day after the last, or more
than 10 years answers 422, before your function runs.

## Keep it fast

A widget's function runs every time someone opens the dashboard, and again on every poll. Let the database do the
counting:

- Count and sum in the database, <!-- go -->with `Count` and `Sum`,<!-- /go --><!-- rust -->with `count()` and `sum`,<!-- /rust --> rather than loading every record
  and adding up in code.
- When you do need rows, such as for a value per day, select only the columns you use and only the chosen dates.
- Give the columns you filter on, such as `status` and `created_at`, an index.

[Large tables](performance.md) has more.
