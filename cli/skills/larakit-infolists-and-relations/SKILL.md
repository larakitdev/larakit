---
name: larakit-infolists-and-relations
description: Guide to standalone Larakit Infolists (all 11 entry types, shared layout groups, AllowSee, Form fallback) and HasMany / Relation managers (parent isolation, FK injection, Scope, full child CRUD inside record views).
---

# Larakit Infolists & Relation Managers

## 1. Standalone Infolists (`Infolist` / `infolist`)

Attach a dedicated read-only view layout to any `Resource` with `.Infolist(...)` (Go) or `.infolist(...)` (Rust). Setting an infolist automatically enables `.Viewable()` / `.viewable()`.

*(If you call `.Viewable()` / `.viewable()` **without** an infolist, Larakit falls back to rendering the resource's `Form` in read-only mode.)*

### All 11 Entry Types

| Entry Type | Go Constructor | Rust Constructor |
|---|---|---|
| `text` | `TextEntry(key, label)` | `text_entry(key, label, \|m\| ...)` |
| `badge` | `BadgeEntry(key, label)` | `badge_entry(key, label, \|m\| ...)` |
| `boolean` | `BoolEntry(key, label)` | `bool_entry(key, label, \|m\| ...)` |
| `icon` | `IconEntry(key, label)` | `icon_entry(key, label, \|m\| ...)` |
| `image` | `ImageEntry(key, label)` | `image_entry(key, label, \|m\| ...)` |
| `color` | `ColorEntry(key, label)` | `color_entry(key, label, \|m\| ...)` |
| `keyvalue` | `KeyValueEntry(key, label)` | `key_value_entry(key, label, \|m\| ...)` |
| `markdown` | `MarkdownEntry(key, label)` | `markdown_entry(key, label, \|m\| ...)` |
| `rich` | `RichEntry(key, label)` | `rich_entry(key, label, \|m\| ...)` |
| `code` | `CodeEntry(key, label)` | `code_entry(key, label, \|m\| ...)` |
| `repeatable` | `RepeatableEntry(key, label, entries...)` | `repeatable_entry(key, label, entries, \|m\| ...)` |

### Entry Modifiers & Layout Groups
- **Formatting:** `.Date()`, `.DateTime()` (`.date_time()`), `.Time()`, `.Since()`, `.Number(d)`, `.Money(curr)`, `.Cents()`, `.Prefix(...)`, `.Suffix(...)`, `.Limit(n)`, `.Copyable()`, `.Placeholder(...)`, `.Tooltip(...)`.
- **Visuals:** `.Colors(...)`, `.Labels(...)`, `.Round()`, `.Size(px)`, `.Icon(...)`, `.IconColor(...)` (`.icon_color(...)`), `.Tone(...)`, `.Bulleted()`, `.TrueIcon(...)` (`.true_icon(...)`), `.FalseIcon(...)` (`.false_icon(...)`).
- **Startup checks (identical in Go and Rust):** format only on text/badge; `Size`/`Round` only on image (size 0–1000); `Colors`/`Labels` only on badge, icon, boolean; `Tone` only on badge or icon; `Bulleted` only on text or badge; `TrueIcon`/`FalseIcon` only on boolean or icon; every tone (colors, tone, icon color) must exist; currency is three capitals, `Cents` needs `Money`, decimals 0–20; span −1 or 1–12, columns 1–12; a repeatable entry needs ≥1 sub-entry with unique keys, no nested repeatable, and sub-entry conditions must name a sibling sub-entry.
- **JSON (`look`):** tone → `color`, true/false icons → `icons: {"true", "false"}`, sub-entries → `fields`, icon color → `iconColor`.
- **Layout:** `.Span(n)`, `.SpanFull()` (`.span_full()`), `.Columns(n)` (on `RepeatableEntry`), plus `InfolistColumns(n)` / `infolist_columns(n)` on the resource.
- **Shared layout groups:** `Section`, `Fieldset`, `Grid`, `Tabs`/`Tab`, `Callout` (`section`, `fieldset`, `grid`, `tabs`/`tab`, `callout` in Rust).
- **Visibility & Security:** `.VisibleWhen` / `.HiddenWhen` (browser condition) and `.AllowSee(fn)` / `.allow_see(fn)` (**server-enforced** — hidden entries are omitted from both the infolist schema and record JSON payload).

### Go Example
```go
orders.InfolistColumns(2).Infolist(
	larakit.Section("Order Summary",
		larakit.TextEntry("number", "Order #").Copyable().Icon("tag"),
		larakit.BadgeEntry("status", "Status").Colors(map[string]string{
			"pending": "warning",
			"paid":    "success",
		}),
		larakit.TextEntry("total_cents", "Total").Money("USD").Cents(),
		larakit.TextEntry("user.name", "Customer"),
		larakit.TextEntry("internal_cost", "Margin").AllowSee(isAdmin),
	).Columns(2),
	larakit.RepeatableEntry("items", "Items",
		larakit.TextEntry("sku", "SKU"),
		larakit.TextEntry("quantity", "Qty").Number(0),
	).Columns(2).SpanFull(),
)
```

### Rust Example
```rust
use larakit::{
    badge_entry, infolist_items, repeatable_entry, section, text_entry,
};

orders.infolist_columns(2).infolist(infolist_items![
    section("Order Summary", [
        text_entry("number", "Order #", |o: &Order| o.number.clone()).copyable().icon("tag"),
        badge_entry("status", "Status", |o: &Order| o.status.clone())
            .colors([("pending", "warning"), ("paid", "success")]),
        text_entry("total_cents", "Total", |o: &Order| o.total_cents).money("USD").cents(),
        text_entry("internal_cost", "Margin", |o: &Order| o.internal_cost)
            .allow_see(|req| is_admin(req)),
    ]).columns(2),
    repeatable_entry("items", "Items", [
        text_entry("sku", "SKU", |_| ""),
        text_entry("quantity", "Qty", |_| 0),
    ], |o: &Order| serde_json::to_value(&o.items).unwrap_or_default())
    .columns(2)
    .span_full(),
])
```

*(In Go, you can also build a reusable standalone `*InfolistSpec` via `larakit.NewInfolist(items...).Columns(2)` and attach it with `.WithInfolist(spec)`.)*

---

## 2. Relation Managers (`HasMany` / `Relation`)

Relation managers embed a full child `Resource` (CRUD, search, filters, inline editing, row/bulk/header actions, CSV export, reorder) inside a parent record's page (`{path}/{parent}/{id}`), with JSON under `{path}/api/{parent}/{id}/relations/{rel}`.

### Security & Isolation Guarantees
1. **Parent Check First:** Every relation request first checks `parent.visible` and loads the parent via `parent.found` (including `Query` and `AllowViewRecord`), returning `403`/`404` if the visitor cannot access that parent record.
2. **Fail-Closed Query Scoping:** Child queries are automatically constrained to `child_table.{foreignKey} = parent_pk` (plus optional `.Scope` / `scope_query`). In Rust, `relation_manager` fails closed if queried without an authenticated `ParentContext`.
3. **Server-Side Foreign Key Injection:** On create and update, the parent's foreign key is injected on the server (so visitors cannot reassign a child to another parent).
4. **Permissions:** Child permissions use the child resource's prefix: `{child}.view` to see the card (no card otherwise), `{child}.create` for New, `{child}.update`, `{child}.action.delete`, `{child}.action.{name}`; the child's record rules apply too.

Go: `HasMany[Parent, Child](name, label, foreignKey, child)` (or `Relation[...]`, the same) puts the parent's key into the form's input as `foreignKey` before it is read (an input type with a required foreign key field works; the visitor's value is overwritten), and sets it on the child after the form's function ran. `larakit.ParentRecord[Parent](ctx)` returns the parent (and true) inside a request of the child. Relation managers are drawn below the record's form whether forms open as pages, dialogs or drawers. `Scope(...)` narrows further; `PrepareSetParent(...)` sets the parent your own way (e.g. a key that isn't a whole number or text).

### Go (`HasMany` / `Relation`)
```go
orders.Relations(
	larakit.HasMany[models.Order, models.OrderItem]("items", "Line Items", "order_id", orderItemsResource()).
		Icon("list").
		Scope(func(ctx context.Context, q *model.Builder[models.OrderItem], parent *models.Order) *model.Builder[models.OrderItem] {
			return q.OrderBy("position")
		}).
		PrepareSetParent(func(parentID string, item *models.OrderItem) {
			// Optional custom FK assignment (auto-handled for string/int fields)
			id, _ := strconv.ParseInt(parentID, 10, 64)
			item.OrderID = id
		}),
)
```

### Rust (`has_many` / `relation_manager` + `parent_record`)
`has_many::<Parent, Child, _>(name, label, foreign_key, child, attach)`: `attach(&mut Request, &Parent)` runs before
every request of the child. Use it to put the parent's key into what the form sends, so a new child gets it from the
page and never from the visitor:

```rust
use larakit::has_many;
use serde_json::json;

orders.relations([has_many::<Order, OrderItem, _>(
    "items",
    "Line Items",
    "order_id",
    order_items_resource(),
    // A new item belongs to the order whose page it is created on.
    |request, order| {
        let id = order.id;
        request.transform_input(move |input| {
            input.insert("order_id".into(), json!(id));
        });
    },
)
.icon("list")])
```

To narrow the child's query yourself, use `relation_manager::<Parent, Child, _, _>(name, label, child, |_, parent, q| q.filter(...), |_, _| {})`.
Inside any request of the child (form handlers, actions), `larakit::parent_record::<Order>()?` returns the verified parent record.

### Where it shows (0.5)
Relation managers are cards/tabs on the record's page, `/admin/orders/7` (an Inertia page); their table, forms and
actions talk to JSON endpoints under `/admin/api/orders/7/relations/items`. Their forms always open in a dialog. A
manager's name is unique among the parent's (lowercase letters, digits, dashes).
