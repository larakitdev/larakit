---
name: larakit-resources-and-tables
description: Complete guide to Larakit Resource & DataScreen/DataResource tables in Go and Rust — columns, formatting, tabs with live tabCounts, summaries, inline editing, row grouping, drag-and-drop reordering, CSV import/export, filters & layouts, bulk actions, page addresses (/admin/posts/7/edit), and cells or whole resource pages drawn by your own React components.
---

# Larakit Resources & Tables

## 1. Defining a Resource (`For[M]` / `Resource::new`)

```go
// Go
posts := larakit.For[models.Post]("posts", "Posts").
	Icon("file").
	Group("Content").
	GloballySearchable().
	DefaultSort("-created_at").
	PerPage(25, 50, 100).
	DefaultPerPage(25).
	Striped().
	Poll(30 * time.Second).
	Empty("No posts yet", "Create your first post to get started.").
	Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.WhereEq("tenant_id", larakit.TenantID(ctx))
	})
```

```rust
// Rust
let posts = Resource::new("posts", "Posts", || Post::query().with(Post::user))
    .icon("file")
    .group("Content")
    .globally_searchable()
    .default_sort("-created_at")
    .per_page([25, 50, 100])
    .default_per_page(25)
    .striped()
    .poll(std::time::Duration::from_secs(30))
    .empty("No posts yet", "Create your first post to get started.")
    .query(|request, q| {
        let tid = larakit::tenant_id(request).unwrap_or_default().to_owned();
        q.filter(Post::tenant_id.eq(tid))
    });
```

### Addresses (0.5: real Inertia pages, no `#/`)
The name is the address: `posts` lives at `/admin/posts` (lowercase letters, digits, dashes; unique among screens and pages).

| Address | What it shows |
|---|---|
| `/admin/posts` | The table (Inertia page `larakit/Resource/Index`) |
| `/admin/posts/create` | The form for a new record |
| `/admin/posts/7/edit` | The form of record 7 |
| `/admin/posts/7` | Record 7 read only with a view page (`Viewable`/`Infolist`), else redirects to `/edit` |
| `/admin/posts/7/history` | A record page named `history` (`RecordPages` / `.record_pages(...)`) |

The table's state is in the query string: `?tab=published&search=release&sort=-published_at&filter.status=draft&page=2&perPage=50&group=status&groupDir=desc`.
Dashboard links give the part after the panel path (`posts?filter.status=draft`). An unknown tab/filter/value is refused; an unsortable sort is left out.
Rows, actions, inline edits, reorder, CSV and relation managers use JSON under `/admin/api/posts/...`.

### Edit-only resources (`Creatable(false)` / `.creatable(false)`)
A resource with a form creates by default (`Creatable(true)` / `.creatable(true)`; per request `AllowCreate(func(ctx) bool)` / `.allow_create(|request| bool)`).
`(*Resource[T]).Creatable(false)` (Go) / `Resource::creatable(false)` (Rust) keeps the form for editing only:
- `canCreate` is `false` for everyone (no New button), `{screen}.create` is left out of `Permissions()` / `.permissions()` (Roles screen), also for a relation manager's child resource.
- `GET /admin/{screen}/create`, the Inertia `POST /admin/{screen}` and `POST /admin/api/{screen}` (and a relation manager's `POST .../relations/{rel}`) answer `404`; `/import` too. Editing is unchanged.
- Start-up errors: with `AllowCreate` → `larakit: {screen}: it is not creatable, so AllowCreate has nothing to decide` (Rust: `allow_create`); with a create page (`CreatePage` in `Pages(...)`, deprecated `PageComponent("create", ...)`; Rust `ResourcePage::create` in `.pages([...])`, deprecated `.page_component("create", ...)`) → `larakit: {screen}: page create: the resource is not creatable`; with `Importable` → `larakit: {screen}: it is not creatable, so it can't be Importable` (Rust: `importable`).

---

## 2. Columns & Formatting

### Column Constructors
| Type | Go | Rust |
|---|---|---|
| Text | `larakit.TextColumn("title")` | `TextColumn::make(Post::title)` |
| Badge | `larakit.TextColumn("status").Badge()` | `TextColumn::make(Post::status).badge()` |
| Boolean | `larakit.IconColumn("published")` | `IconColumn::make(Post::published)` |
| Image | `larakit.ImageColumn("avatar")` | `ImageColumn::make(Post::avatar)` |
| Color | `larakit.ColorColumn("hex").Label("Color")` | `ColorColumn::make(Post::hex).label("Color")` |
| Plugin | `larakit.Custom("stars/stars", "rating", "Rating")` | `custom("stars/stars", "rating", "Rating", \|p: &Post\| p.rating)` |

*(In Go, dotted relation keys like `"user.name"` automatically eager-load the `User` relation via `With(...)`. In Rust, a value no single column holds is `TextColumn::computed("user.name", |p: &Post| p.user.name.clone())`, sorted and searched only with `sortable_by` / `searchable_by`. The older constructors with the label written out, Go `larakit.Text("title", "Title")` and Rust `text("title", "Title", |p: &Post| p.title.clone())` with `badge`, `boolean`, `image`, `color`, keep working; Rust data screens, whose rows aren't a model, use them.)*

### Column Look & Modifiers
- **Sort & Search:** `.Sortable()`, `.Searchable()` (Go); `.sortable()`, `.searchable()` on a column made from the model, or `.sortable_by(...)` / `.searchable_by(...)` (Rust).
- **Columns named once (Go):** `larakit.TextColumn("title")`, `IconColumn("featured")` (the field must be a `bool` or `*bool`; the panel check fails otherwise), `ImageColumn("cover")`, `ColorColumn("tint")` take only the key. The label is made from it (`published_at` is "Published at", `user.name` is "User name"), or is the app's text `labels.<key>` (`labels.published_at`, `labels.user.name`) in the visitor's language when there is one; `.Label("...")` replaces it and is never looked up and `.Badge()` turns a text column into a badge (only a text column; the panel check fails otherwise). They are plain `Column`s, so one `Columns(...)` list mixes them with `Text`, `Badge`... The label lives in the field `Column.Text` (`json:"label"`); it was `Column.Label` before 0.6.0.
- **Columns made from the model (Rust):** `TextColumn::make(Post::title)`, `IconColumn::make(Post::featured)` (a `bool` or `Option<bool>`), `ImageColumn::make(Post::cover)`, `ColorColumn::make(Post::color)` take a model column. The key is the column name, the label is made from it (`user.name` is "User name"), or is the app's text `labels.<key>` in the visitor's language when there is one (`.label("...")` replaces it and is never looked up), `.badge()` turns a text column into a badge, and `.sortable()` / `.searchable()` take no argument. Only `String` and `Option<String>` columns can be searched; the panel check fails otherwise. `TextColumn::computed(key, read)` is for values no single column holds (sort and search with `sortable_by` / `searchable_by`). A `columns([...])` list holds one kind; end these with `.into()` to mix them with plain ones (`text`, `badge`...), e.g. `TextColumn::make(Post::title).searchable().into()`.
- **Dates & Numbers:** `.Date()`, `.DateTime()` (`.date_time()` in Rust), `.Time()`, `.Since()`, `.Number(2)`, `.Money("EUR")`, `.Cents()`.
- **Text & Layout:** `.Prefix("$")`, `.Suffix(" kg")`, `.Limit(40)`, `.Center()`, `.End()`, `.NoWrap()` (`.no_wrap()`), `.Copyable()`, `.Description("subtitle")` (Go) / `.description(|p| p.subtitle.clone())` (Rust), `.Placeholder("—")`, `.Tooltip("Info")`.
- **Visibility:** `.Toggleable()`, `.Hidden()` (toggleable and hidden initially).
- **Badges & Images:** `.Colors(map/iter)`, `.Labels(map/iter)`, `.Round()`, `.Size(36)`.
- **Icons on Cells:** `.Icon("check")`, `.IconAfter()` (`.icon_after()`), `.IconColors(map/iter)` (`.icon_colors([...])`).

---

## 3. Tabs & Live `tabCounts`

Tabs filter the table and automatically return live `tabCounts` (scoped by active search & filters) in the index response.

```go
// Go
posts.Tabs(
	larakit.NewTab[models.Post]("all", "All").Icon("list").Default(),
	larakit.NewTab[models.Post]("drafts", "Drafts").Icon("edit").Color("warning").
		Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.WhereEq("status", "draft")
		}),
)
```

```rust
// Rust
posts.tabs([
    Tab::new("all", "All").icon("list").default(),
    Tab::new("drafts", "Drafts")
        .icon("edit")
        .color("warning")
        .query(|q| q.filter(Post::status.eq("draft"))),
])
```

---

## 4. Column Summaries (`Summarize`)

Aggregate calculations (`Sum`, `Avg`, `Min`, `Max`, `Count`) render in the table footer across all matching rows.
`Count` / `Summary::count()` counts the rows whose value is not null (both languages, resources and data screens).
On a resource the database computes them, so the key must be a model column; both check this at startup (Rust: a
non-dotted key must be in `M::META.columns`). Duplicate summary kinds on one column are refused. Go also refuses
`Sum`/`Avg` on a non-numeric field at startup; Rust data screens skip values that are not numbers.

```go
// Go
larakit.TextColumn("amount_cents").Label("Amount").Money("USD").Cents().
	Summarize(
		larakit.Sum().Label("Total").Money("USD").Cents(),
		larakit.Avg().Number(2),
		larakit.Count().HiddenLabel(),
	)
```

```rust
// Rust
use larakit::Summary;

TextColumn::make(Order::amount_cents)
    .label("Amount")
    .money("USD")
    .cents()
    .summarize([
        Summary::sum().label("Total").money("USD").cents(),
        Summary::avg().number(2),
        Summary::count().hidden_label(),
    ])
```

---

## 5. Inline Editable Columns

Edit cells directly in the table (`PATCH /api/{screen}/{id}/cell`), gated by `{screen}.update` + `AllowUpdate` + per-cell guards.

```go
// Go — direct model columns save automatically; use UpdateCell for custom/related saves
posts.Columns(
	larakit.ToggleColumn("featured", "Featured"),
	larakit.SelectColumn("status", "Status",
		larakit.Choice{Value: "draft", Label: "Draft"},
		larakit.Choice{Value: "published", Label: "Published"},
	),
	larakit.TextInputColumn("title", "Title"),
	larakit.TextColumn("priority").EditableNumber(),
).
	UpdateCell("status", func(ctx context.Context, p *models.Post, val any) error {
		p.Status = fmt.Sprint(val)
		return model.Save(ctx, p)
	}).
	AllowEditCell("status", func(ctx context.Context, p *models.Post) bool {
		return !p.Locked
	})
```

```rust
// Rust — each editable_* takes its async save callback
posts.columns([
    IconColumn::make(Post::featured)
        .editable_toggle(|mut p: Post, val: bool| async move {
            update!(p { featured: val }).await?;
            Ok(p)
        }),
    TextColumn::make(Post::status)
        .badge()
        .editable_select(
            [Choice::new("draft", "Draft"), Choice::new("published", "Published")],
            |mut p: Post, val| async move {
                let s = val.as_str().unwrap_or("draft").to_owned();
                update!(p { status: s }).await?;
                Ok(p)
            },
        )
        .allow_edit(|_req, p| !p.locked),
    TextColumn::make(Post::title)
        .editable_text(|mut p: Post, val: String| async move {
            update!(p { title: val }).await?;
            Ok(p)
        }),
    TextColumn::make(Post::priority)
        .editable_number(|mut p: Post, val: f64| async move {
            update!(p { priority: val as i64 }).await?;
            Ok(p)
        }),
])
```

---

## 6. Row Grouping & Drag-and-Drop Reordering

```go
// Go
posts.
	Groups(
		larakit.GroupBy{Key: "status", Label: "Status", Collapsible: true},
		larakit.GroupBy{Key: "user.name", Label: "Author"},
	).
	DefaultGroup("status", "asc").
	Reorderable("position")
```

```rust
// Rust
posts
    .groups([
        GroupBy::new("status", "Status").collapsible(true),
        GroupBy::new("user.name", "Author"),
    ])
    .default_group("status", "asc")
    .reorderable(Post::position) // or .reorderable_with(Post::position, |ids| async move { ... })
```

---

## 7. CSV Export & Import

- **Export:** `.Exportable()` (Go) / `.exportable()` (Rust) streams RFC-4180 UTF-8 CSV (BOM + formula-injection protection, up to 5000 rows, respects active search/filters/tab/selected IDs/visible columns).
- **Import:** `.Importable(columns, callback)` (Go) / `.importable(columns, callback)` (Rust) accepts multipart CSV up to 10 MB / 5000 rows (requires `{screen}.create`, so not with `Creatable(false)` / `.creatable(false)`).

```go
// Go
posts.Exportable().Importable(
	[]larakit.ImportColumn{
		{Key: "title", Label: "Title", Required: true},
		{Key: "status", Label: "Status"},
	},
	func(ctx context.Context, row map[string]string) error {
		return model.Create(ctx, &models.Post{Title: row["title"], Status: row["status"]})
	},
)
```

```rust
// Rust
posts.exportable().importable(
    [
        ImportColumn::new("title", "Title").required(),
        ImportColumn::new("status", "Status"),
    ],
    |row| async move {
        let title = row.get("title").cloned().unwrap_or_default();
        let status = row.get("status").cloned().unwrap_or_else(|| "draft".into());
        create!(Post { title, status }).await?;
        Ok(())
    },
)
```

---

## 8. Filters, Layouts, Bulk Actions & Delete

- **Filter constructors:**
  - Go: `SelectFilter`, `SelectFilterFrom`, `YesNoFilter`, `EmptyFilter`, `ToggleFilter`, `DateFilter`, and `.Query(...)` for custom filtering.
  - Rust: `select_filter`, `select_filter_from`, `yes_no_filter`, `empty_filter`, `toggle_filter`, `date_filter`, `custom_filter`.
- **Filter modifiers:** `.Multiple()`, `.Searchable()`, `.Native()`, `.Placeholder(...)`, `.Labels(yes, no)`, `.Default(...)` / `.default_value(...)`.
- **Filter layout & deferred apply:**
  - Go: `.FiltersLayout("popover" | "above" | "modal")`, `.DeferFilters()`.
  - Rust: `.filters_layout("popover" | "above" | "modal")`, `.defer_filters()`.
- **Bulk & Delete:** `.BulkActions(...)` / `.bulk_actions([...])` (`action.NewBulk` / `Bulk::new`), `.Deletable()` / `.deletable(Post::delete)` + `.AllowDelete(...)` / `.allow_delete(...)`.

---

## 9. Non-Model Tables (`Data` / `DataResource`)

Build tables backed by any slice, struct, API response, or metrics list without a database model:

```go
// Go
audit := larakit.Data("audit", "Audit Log", func(ctx context.Context) ([]AuditRow, error) {
	return loadAuditRows(ctx)
}).
	Columns(
		larakit.TextColumn("id").Label("ID"),
		larakit.TextColumn("actor").Sortable().Searchable(),
		larakit.TextColumn("level").Badge().Colors(map[string]string{"warn": "warning", "error": "danger"}),
	).
	Tabs(larakit.NewTab[AuditRow]("errors", "Errors").Filter(func(_ context.Context, r AuditRow) bool {
		return r.Level == "error"
	})).
	Exportable()
```

```rust
// Rust
let audit = DataResource::new("audit", "Audit Log", || async { load_audit_rows().await })
    .columns([
        json_column("id", "ID"),
        json_column("actor", "Actor").can_sort().can_search(),
        badge("level", "Level", |r: &AuditRow| r.level.clone())
            .colors([("warn", "warning"), ("error", "danger")]),
    ])
    .tabs([Tab::new("errors", "Errors").filter(|r: &AuditRow| r.level == "error")])
    .exportable();
```

Both sides have the same features (names follow each language):

| Feature | Go (`*DataScreen[Row]`) | Rust (`DataResource<R>`) |
| --- | --- | --- |
| Row actions (get the row load returns for the key; perm `{screen}.action.{name}`) | `Actions(action.New(...))` | `actions([Action::new(...)])`, `Action::ask` |
| Header actions (no row; names differ from row actions) | `HeaderActions(larakit.HeaderAction(...))` | `header_actions([Action::new(.., \|_: ()\| ..)])` |
| Grouping (in memory; server orders by group then sort) | `Groups(larakit.GroupBy{Key, Label})`, `DefaultGroup(key, "desc")` | `groups([GroupBy::new(key, label)])`, `default_group(key, "desc")` |
| Looks | `Striped()`, `IconActions()`, `TextButtons()`, `Poll(d)`, `Empty(h, t)` | `striped()`, `icon_actions()`, `text_buttons()`, `poll(d)`, `empty(h, t)` |
| Global search (needs a searchable column) | `GloballySearchable()` | `globally_searchable()` |
| JSON rows | `larakit.Data[map[string]any](...)`: column keys are map keys, dots go into nested maps | `json_column(key, label)`, `.json_columns([(key, label)])` on `Serialize` rows |
| Row key | `Key(fn)`, else an `ID` field / `id` map key, else place from 1 | `row_key(fn)`, else an `id` column, else place from 1 |

Rows answer `can: {update: false, actions: [...], bulk: []}`; the list answer includes `group: {key, dir}` when grouped.

---

## 10. Drawing It Your Own Way

- **One column's cells:** Go `larakit.TextColumn("title").Component("posts/Title").Props(map[string]any{"max": 40})`,
  Rust `TextColumn::make(Post::title).component("posts/Title").props(serde_json::json!({ "max": 40 }))` →
  `resources/js/larakit/components/posts/Title.tsx`:

```tsx
import type { ColumnCellProps } from '@larakit/react';

export default function Title({ value, data }: ColumnCellProps<{ max: number }, string>) {
    const title = value ?? '';
    return <span title={title}>{title.length > data.max ? title.slice(0, data.max) + '…' : title}</span>;
}
```

- **Every table:** replace the layout parts `table`, `cell`, `filters`, `pagination`, `tabs`, `empty`, `badge` (see `larakit-hooks-and-overrides`).
- **A whole page of the resource:** Go `Pages(larakit.EditPage[models.Order]("orders/Edit"))` (`ListPage`, `CreatePage`, `EditPage`, `ViewPage` → `*larakit.ResourcePage[T]`), Rust `.pages([ResourcePage::edit("orders/Edit")])` (`ResourcePage::list/create/edit/view` → `ResourcePage<M>`); a second call replaces the pages. Optional loader: Go `.Load(func(ctx context.Context, record *T) (map[string]any, error))` (record nil on list/create), Rust `.load(|| async { ... })` on list/create, `.load(|post: Post| async move { ... })` on edit/view (`.load_with_request(|request: &Request, post: Post| ...)`), returning `laravel::Result<serde_json::Value>`. The component gets `ResourcePageProps<R, T>` with `Default` (Larakit's page), `data: T` (`{}` without a loader) and `run(action, id?)`. `PageComponent` / `.page_component` are deprecated since 0.6.0. Not to be confused with `RecordPages` (extra pages of a record) or the panel's `Pages`. Scaffold: `npx larakit make page Edit --resource orders --type edit`. See `larakit-dashboards-and-widgets`.
- `npx larakit doctor` checks that every component a screen names exists. Saving, permissions and tenancy always stay on the server.

