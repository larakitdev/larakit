---
name: larakit-dashboards-and-widgets
description: Guide to Larakit Dashboards, custom Pages, PageForms, RecordPages, all widget constructors (Stats, List, 6 single-series charts, 4 multi-series charts, CustomWidget), widget Filters/DeferFilters/Empty/Assistive, DateRange, and Rust *_with_request variants.
---

# Larakit Dashboards, Pages & Widgets

## 1. Dashboard & Date Range Filter

Attach widgets to `Panel.Dashboard` (Go) or `Panel::dashboard([...])` (Rust). Without widgets, the panel opens on the first visible resource.

- **Dashboard Date Filter:** Set `Panel.Dates = 30` (Go) or `.dates(30)` (Rust) — accepts `0..=366` days.
- **Read active date range in widgets:**
  - Go: `dr := larakit.Dates(ctx)` (`dr.From`, `dr.Until` — exclusive upper bound `< dr.Until`, `dr.Days()`, `dr.Previous()`).
  - Rust: `let dr = larakit::dates();` (`dr.from()`, `dr.until()`, `dr.days()`, `dr.previous()`).
  - Default when no filter is set: last 7 days.

---

## 2. All Widget Constructors

| Widget | Go Constructor | Rust Constructor (and `*_with_request`) | Payload |
|---|---|---|---|
| **Stats** | `Stats(name, label, fn)` | `stats` / `stats_with_request` | `[]Stat` (`Label`, `Value`, `Note`, `Screen`, `Href`, `Icon`, `Color`, `Chart`) |
| **List** | `List[M](name, label, limit, query, cols...)` | `list` / `list_with_request` | Up to `1..=100` records with `Column`s + optional `.Screen(...)` |
| **Bar Chart** | `BarChart(name, label, fn)` | `bar_chart` / `bar_chart_with_request` | `[]Point` (`Label`, `Value`, `Href`) |
| **Column Chart** | `ColumnChart(name, label, fn)` | `column_chart` / `column_chart_with_request` | `[]Point` |
| **Line Chart** | `LineChart(name, label, fn)` | `line_chart` / `line_chart_with_request` | `[]Point` (oldest point first) |
| **Area Chart** | `AreaChart(name, label, fn)` | `area_chart` / `area_chart_with_request` | `[]Point` |
| **Doughnut Chart** | `DoughnutChart(name, label, fn)` | `doughnut_chart` / `doughnut_chart_with_request` | `[]Point` (non-negative; >4 grouped as "Other") |
| **Pie Chart** | `PieChart(name, label, fn)` | `pie_chart` / `pie_chart_with_request` | `[]Point` (non-negative) |
| **Bar Series** | `BarSeries(name, label, fn)` | `bar_series` / `bar_series_with_request` | `(labels, series)` (up to 4 `Series`) |
| **Column Series** | `ColumnSeries(name, label, fn)` | `column_series` / `column_series_with_request` | `(labels, series)` (up to 4 `Series`) |
| **Line Series** | `LineSeries(name, label, fn)` | `line_series` / `line_series_with_request` | `(labels, series)` (up to 4 `Series`) |
| **Area Series** | `AreaSeries(name, label, fn)` | `area_series` / `area_series_with_request` | `(labels, series)` (up to 4 `Series`; Rust `.stacked(true)`) |
| **Custom Widget** | `CustomWidget(kind, name, label, fn)` | `custom_widget` / `custom_widget_with_request` | Plugin `"plugin/name"` + JSON map |

### Widget Options, Filters & `WidgetFilter`
- `.Wide()` / `.wide()` — spans full dashboard grid width.
- `.Poll(10 * time.Second)` / `.poll(10)` — auto-refreshes (minimum 5 seconds).
- `.Link("View all", "orders")` / `.link("View all", "orders")` — header corner links; `https://` links open in a new tab.
- `larakit.Version()` / `larakit::version()` — the Larakit version the app is built with (Go: `dev` for a local replace), e.g. for a welcome stat.
- `.Screen("posts")` / `.screen("posts")` — makes `List` rows navigate to that screen's record.
- `.Empty("No orders in period")` / `.empty(...)` — custom empty-state text.
- `.Assistive("Monthly revenue breakdown")` / `.assistive(...)` — screen-reader / assistive helper text.
- `.Filters(...)` / `.filters([...])` & `.DeferFilters()` / `.defer_filters(true)` — attach filter controls directly to a widget!
- `.Allow(fn)` / `.allow(fn)` — per-request visibility (in addition to `widget.{name}` permission).

```go
// Go — Widget with Filters + DateRange + WidgetFilter
larakit.ColumnChart("orders-chart", "Orders", func(ctx context.Context) ([]larakit.Point, error) {
	dr := larakit.Dates(ctx)
	status := larakit.WidgetFilter(ctx, "status")
	// query between dr.From and < dr.Until filtered by status...
	return points, nil
}).
	Filters(larakit.FilterSpec{
		Name:    "status",
		Label:   "Status",
		Default: "paid",
		Options: []larakit.Choice{
			{Value: "paid", Label: "Paid"},
			{Value: "pending", Label: "Pending"},
		},
	}).
	DeferFilters().
	Empty("No matching orders").
	Assistive("Order volume by day")
```

```rust
// Rust — Request-aware widget reading widget_filter & dates()
use larakit::{Choice, Point, column_chart_with_request, dates, select_filter, widget_filter};

column_chart_with_request("orders-chart", "Orders", |req| {
    let dr = dates();
    let status = widget_filter(req, "status").unwrap_or_else(|| "paid".into());
    async move {
        let _ = (dr.from(), dr.until(), status);
        Ok(vec![Point::new("Mon", 12), Point::new("Tue", 18)])
    }
})
.filters([select_filter(
    "status",
    "Status",
    Order::status,
    [Choice::new("paid", "Paid"), Choice::new("pending", "Pending")],
).default_value("paid")])
.defer_filters(true)
.empty("No matching orders")
.assistive("Order volume by day")
```

*(Note: `widget_filter` checks `filter_<key>`, `filter.<key>`, and JSON `filters` query params; in Go `WidgetFilter` also falls back to `FilterSpec.Default`.)*

---

## 3. Custom Pages (`Page`), `PageForm` & `RecordPages`

### Custom Panel Pages (`#/{name}`)
Panel pages live in `Panel.Pages` / `Panel::page(...)` (permission `page.{name}`). They support `.Description`, `.Icon`, `.Group`, `.Widgets`, `.Actions` (`page.{name}.action.{action}`), `.Allow`, and `.Form(...)` (`page.{name}.save`).

```go
// Go
settings := larakit.NewPage("settings", "Settings").
	Icon("gear").
	Group("System").
	Description("Configure store defaults.").
	Form(larakit.NewPageForm(loadSettings, saveSettings,
		larakit.Section("General",
			larakit.TextInput("shop_name", "Shop Name").Required(),
			larakit.Toggle("open", "Accepting Orders"),
		),
	).Columns(2))
```

```rust
// Rust
let settings = Page::new("settings", "Settings")
    .icon("gear")
    .group("System")
    .description("Configure store defaults.")
    .form_with_request(
        items![
            section("General", [
                text_input("shop_name", "Shop Name", nothing).required(),
                toggle("open", "Accepting Orders", |_| true),
            ])
        ],
        |req| async move { load_settings(req).await },
        |req, input: SettingsInput| async move { save_settings(req, input).await },
    )
    .form_columns(2);
```

### Record Pages (`#/{resource}/{id}/{page}`)
Attach per-record subpages (e.g., `#/posts/42/history`) via `Resource.RecordPages(...)` (Go) or `Resource::record_pages([...])` (Rust). Read the current record inside widgets and actions with `larakit.Record[M](ctx)` (Go) or `larakit::record::<M>()` (Rust). Permissions: `{screen}.page.{name}` and `{screen}.page.{name}.action.{action}`.
