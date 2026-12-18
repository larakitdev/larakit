---
name: larakit-dashboards-and-widgets
description: Guide to Larakit Dashboards, custom Pages (widgets, buttons, PageForm, or the app's own React component with Load and Calls), RecordPages, resource pages drawn by your component with server data (Resource Pages with ListPage/CreatePage/EditPage/ViewPage and Load), all widget constructors (Stats, List, 6 single-series charts, 4 multi-series charts, ComponentWidget, CustomWidget), widget Filters/DeferFilters/Empty/Assistive, DateRange, and Rust *_with_request variants.
---

# Larakit Dashboards, Pages & Widgets

## 1. Dashboard & Date Range Filter

Attach widgets to `Panel.Dashboard` (Go) or `Panel::dashboard([...])` (Rust; it sets the whole list, `Panel::widget(w)` appends one). Without widgets, the panel opens on the first visible resource.

- **Discovered widgets and pages:** `admin/widgets/*.go` (package `widgets`) / `src/admin/widgets/*.rs` (`pub fn widget()`) and `admin/pages/*.go` (package `pages`) / `src/admin/pages/*.rs` (`pub fn page()`) are listed in the generated `admin/discovered.go` / `src/admin/discovered.rs` (`npx larakit make` and `npx larakit discover` rewrite it). Go: `Dashboard: append([]*larakit.Widget{...}, discoveredWidgets()...)`, `Pages: discoveredPages()`; Rust: `.dashboard([...]).discovered()` puts them after the dashboard's own widgets. For an order of your own, Go: a `Dashboard` list without `discoveredWidgets()`; Rust: `.discovered().dashboard([...])` (the later call replaces the list). `doctor` warns about a folder widget then on the dashboard neither way.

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
| **Component Widget** | `ComponentWidget(name, label, "widgets/Revenue", fn)` | `component_widget` / `component_widget_with_request` | JSON map, drawn by the app's `resources/js/larakit/components/widgets/Revenue.tsx` (props `ComponentWidgetProps`: `data`, `reload`; no `run`); Larakit draws the card, title, links, filters, loading and errors. `CustomWidget("component", ...)` / `custom_widget("component", ...)` is refused at start |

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

### Custom Panel Pages (`{path}/{name}`, e.g. `/admin/settings`)
Panel pages live in `Panel.Pages` / `Panel::page(...)` (permission `page.{name}`), drawn as the Inertia page `larakit/Page`. They support `.Description`, `.Icon`, `.Group`, `.Widgets`, `.Actions` (`page.{name}.action.{action}`), `.Allow`, and `.Form(...)` (`page.{name}.save`).

**Menu group order:** the menu shows entries without a group first, then groups in the order of their first entry, and screens always come before pages. To put a group of pages above a group of screens, list the headings: `MenuGroups: []string{"Dashboards", "User management"}` on `larakit.Panel` (Go) / `.menu_groups(["Dashboards", "User management"])` on `Panel` (Rust). Unlisted groups follow in their usual order; entries keep their code order within a group. `Panel.Check` / `Panel::check` refuses an empty heading, one listed twice, or one no screen or page uses as its group. The server sends the Inertia `menu` already in that order; `/api/panel` doesn't carry it.

```go
// Go
settings := larakit.NewPage("settings", "Settings").
	Icon("gear").
	Group("System").
	Description("Configure store defaults.").
	Form(larakit.NewPageForm(loadSettings, saveSettings,
		larakit.Section("General",
			larakit.TextInput("shop_name").Label("Shop Name").Required(),
			larakit.Toggle("open").Label("Accepting Orders"),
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
                TextInput::keyed("shop_name").label("Shop Name").required(),
                Toggle::keyed("open").label("Accepting Orders"),
            ])
        ],
        |req| async move { load_settings(req).await },
        |req, input: SettingsInput| async move { save_settings(req, input).await },
    )
    .form_columns(2);
```

### A page drawn by your own component (`Component` + `Load` + `Calls`)
`npx larakit make page Report` writes the server file (`admin/pages/report.go` / `src/admin/pages/report.rs`, listed for the panel by the generated discovered file) and `resources/js/larakit/components/pages/Report.tsx`. Larakit
draws the menu, heading, description and the buttons of `Actions`; the component draws the body (a page with a
component has no widgets or form):

```go
// Go
larakit.NewPage("report", "Report").
	Component("pages/Report"). // resources/js/larakit/components/pages/Report.tsx
	Load(func(ctx context.Context) (map[string]any, error) { return map[string]any{"total": 42}, nil }).
	Calls(larakit.Call("recount", "Recount", func(ctx context.Context, in RecountInput) (string, error) {
		return "Recounted.", nil
	}))
```

```rust
// Rust
Page::new("report", "Report")
    .component("pages/Report")
    .load(|| async { Ok(json!({ "total": 42 })) })
    .calls([Action::call("recount", "Recount", |_: RecountInput| async { Ok("Recounted.".to_owned()) })])
```

```tsx
// resources/js/larakit/components/pages/Report.tsx
import type { PageProps } from '@larakit/react';

export default function Report({ data, run }: PageProps<{ total: number }>) {
  return <button onClick={() => run('recount')}>{data.total}</button>;
}
```

`PageProps`: `data` (the `Load`/`.load(...)` answer, drawn on the server too), `run(name, payload?)` (runs an action or
call with CSRF, shows the message as a toast, reloads `data`; never throws), `reload()`, `path`/`href` (for plugin
pages). `run` answers `RunResult` (`{ ok: true, message }` or `{ ok: false, status, message, errors }`, 422 field
errors) and asks no confirmation. Calls and buttons share one namespace and the permission
`page.{page}.action.{name}`; a call runs at `POST {path}/api/{page}/actions/{name}`, not during a role preview. A call
without a payload can be any `HeaderAction` / `Action::new(name, label, |_: ()| async {...})`. Rust also has
`.load_with_request(...)` and `Action::call_with_request(...)`.

Refused at start: a component path outside `resources/js/larakit/components` (such as `../P`); a page with a
component and widgets or a form; `Load`/`.load` or `Calls`/`.calls` without a component; two actions/calls with one
name; a component on a record page (`RecordPages`/`.record_pages`). A missing `.tsx` shows a red box naming it, and
`larakit:doctor` reports it.

A plugin's page lives at `{path}/{plugin}/{page}` (permission `page.{plugin}/{page}`); see `larakit-plugins-and-cli`.

### A resource's own pages drawn by your component (`Pages`)
Go `Pages(larakit.EditPage[models.Order]("orders/Edit"))` on a `Resource` (`ListPage`, `CreatePage`, `EditPage`,
`ViewPage`, each `*larakit.ResourcePage[T]`), Rust `.pages([ResourcePage::edit("orders/Edit")])`
(`ResourcePage::list/create/edit/view`, all `ResourcePage<M>`); each page once, a second call replaces the list (like
`Columns`/`.columns`). Page names: Go `larakit.ResourcePages`, Rust `larakit::RESOURCE_PAGES`. Optional loader, run
each time the page opens; its answer is the component's `data`:
Go `.Load(func(ctx context.Context, record *T) (map[string]any, error))`, `record` being the shown record on edit/view
(found within the resource's Query, tenancy and who may see it) and nil on list/create; Rust `.load(|| async { ... })`
on list/create and `.load(|post: Post| async move { ... })` on edit/view (write the argument type), or
`.load_with_request(|request: &Request| ...)` / `.load_with_request(|request: &Request, post: Post| ...)`, returning
`laravel::Result<serde_json::Value>`. Only the page being shown runs its loader; an error fails the page.
`Pages` (the resource's own four pages) is not `RecordPages` (extra pages of a record) nor the panel's `Pages`.
Go `PageComponent(page, component)` / Rust `.page_component(page, component)` still work but are deprecated since
0.6.0 (no loader). Scaffold with `npx larakit make page Edit --resource orders --type edit`: Go
`admin/resources/orders/pages/edit.go` + `Pages(pages.Edit())`, Rust `src/admin/resources/orders/pages/edit.rs` +
`pages/mod.rs` + `.pages([pages::edit::page()])`, and `resources/js/larakit/components/orders/Edit.tsx`. The component
gets `ResourcePageProps<R = FormRecord, T = Record<string, unknown>>` (`page`, `screen`, `table`, `query`, `id`,
`record`, `data: T` (`{}` without a loader), `errors`, `path`, `href`, `Default`, `run(action, id?)`, `reload`), e.g.
`ResourcePageProps<FormRecord, { words: number }>` (`FormRecord` from `@larakit/core`), and usually draws
`<Default />` with its own additions; `data` is server-rendered, and `reload()`/`run()` reload the whole page, data
included. Saving, validation, permissions and tenancy stay on the server. A custom create,
edit or view page is always a page of its own, even when the panel's forms open in a dialog or drawer. Building blocks
exported by `@larakit/react` for laying it out yourself: `ResourceTable` (Larakit's list), `RecordForm` (a record's
form/view; `only={['status']}` draws just those field keys, the rest are saved as they were), `InfolistView`, plus `PageHeader`, `Breadcrumb`, `Table`, `Filters`, `Form`, `Section`, `ActionButton`.
`Default` on edit/view includes the relation managers; custom relation managers are not in 0.5. Refused at start: a
page other than `list|create|edit|view`, an empty component name, a path outside `resources/js/larakit/components`,
a page given twice (`larakit: posts: page edit is given twice`, also across `Pages` and `PageComponent`), a `view`
page on a resource that isn't `Viewable`/`.viewable()` (which itself needs a form or an infolist), and in Rust a load
of the wrong kind (`larakit: posts: page list: the page has no record, so its load takes none: || async { ... }`, or
`... page edit: its load takes the record the page shows: |record| async move { ... }`).

### Record Pages (`{path}/{resource}/{id}/{page}`)
Attach per-record subpages (e.g., `/admin/posts/42/history`) via `Resource.RecordPages(...)` (Go) or `Resource::record_pages([...])` (Rust). Read the current record inside widgets and actions with `larakit.Record[M](ctx)` (Go) or `larakit::record::<M>()` (Rust). Permissions: `{screen}.page.{name}` and `{screen}.page.{name}.action.{action}`.
