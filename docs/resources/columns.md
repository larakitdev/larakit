---
title: Columns
description: Every kind of column in a resource's table, and every way to format its value.
---

# Columns

A column shows one value of each record in a resource's [table](tables.md): text, a badge, a check or a cross, a
picture or a color. Methods on the column format the value as money, a date or "3 hours ago", put an icon or text
around it, let people edit it in the table, or add a total below it. You need this page whenever you choose what a
table shows.

## A complete example

This is the posts screen of a blog, with a column of each common kind.

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts is the screen of the blog's posts, at /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.Image("cover", "Cover").Size(48),
			larakit.Text("title", "Title").Sortable().Searchable().Limit(40).Description("slug"),
			larakit.Text("user.name", "Author").Sortable().Icon("user"),
			larakit.Text("category.name", "Category").Placeholder("None"),
			larakit.Badge("status", "Status").
				Colors(map[string]string{"draft": "warning", "published": "success"}).
				Labels(map[string]string{"draft": "Draft", "published": "Published"}),
			larakit.Bool("featured", "Featured").Center(),
			larakit.Text("views", "Views").Number(0).End().Sortable().Summarize(larakit.Sum().Label("Total")),
			larakit.Text("published_at", "Published").Date().Sortable(),
			larakit.Text("updated_at", "Updated").Since().Hidden(),
		).
		DefaultSort("-published_at")
}
```

```rust
// src/admin/posts.rs
use larakit::{Resource, Summary, badge, boolean, image, text};

use crate::models::Post;

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || {
        Post::query().with(Post::user).with(Post::category)
    })
    .icon("file")
    .columns([
        image("cover", "Cover", |p: &Post| p.cover.clone()).size(48),
        text("title", "Title", |p: &Post| p.title.clone())
            .sortable(Post::title)
            .searchable(Post::title)
            .limit(40)
            .description(|p: &Post| p.slug.clone()),
        text("user.name", "Author", |p: &Post| p.user.name.clone()).icon("user"),
        text("category.name", "Category", |p: &Post| {
            p.category.as_ref().map(|c| c.name.clone())
        })
        .placeholder("None"),
        badge("status", "Status", |p: &Post| p.status.clone())
            .colors([("draft", "warning"), ("published", "success")])
            .labels([("draft", "Draft"), ("published", "Published")]),
        boolean("featured", "Featured", |p: &Post| p.featured).center(),
        text("views", "Views", |p: &Post| p.views)
            .number(0)
            .end()
            .sortable(Post::views)
            .summarize([Summary::sum().label("Total")]),
        text("published_at", "Published", |p: &Post| {
            p.published_at.map(|t| t.to_string())
        })
        .date()
        .sortable(Post::published_at),
        text("updated_at", "Updated", |p: &Post| p.updated_at.to_string())
            .since()
            .hidden(),
    ])
    .default_sort("-published_at")
}
```

At `/admin/posts` each row starts with a small cover picture. The title is cut after 40 letters, with the slug in
small text below it. The author has a person icon, a post without a category shows "None", and the status is a
yellow "Draft" or a green "Published" badge. Featured posts have a check, the views are right-aligned with their
total in the table's footer, and the date reads like "Mar 4". The Updated column ("3 hours ago") is hidden until
someone turns it on with the Columns button.

## Keys and values

Each column has a key and a label. The label is the column's heading. The key names the column in the table's
[address](tables.md#addresses), such as `sort=-published_at`, and in the CSV export.

<!-- go -->
The key is a column of the model, in snake case: `published_at` is the field `PublishedAt`, or the field whose `db`
tag says so. A dot follows a relationship, so `user.name` is the `Name` of the post's `User`. Larakit checks every key
when the panel starts and loads the relationships that the columns name.
<!-- /go -->
<!-- rust -->
The key is a name of your choice, and the function after the label reads the value. It may return anything that
turns into JSON: text, a number, a `bool`, or an `Option`, where `None` is no value. The resource's query loads the
relationships the functions read, as `.with(Post::user)` does above.
<!-- /rust -->

## Kinds of columns

<!-- go -->
| Column | Shows |
| --- | --- |
| `Text(key, label)` | The value as text. The [formats](#formats) turn it into money, numbers or dates. |
| `Badge(key, label)` | The value as a [badge](#badges), with a color for each value. |
| `Bool(key, label)` | A check for true, a cross for false. `1`, `"1"` and `"true"` count as true. |
| `Image(key, label)` | A [picture](#pictures). The value is its address. |
| `Color(key, label)` | A small swatch and the value, a CSS color such as `#bef264`. |
| `Custom(kind, key, label)` | The value with a plugin's component. See [Columns from plugins](#columns-from-plugins). |
<!-- /go -->
<!-- rust -->
| Column | Shows |
| --- | --- |
| `text(key, label, read)` | The value as text. The [formats](#formats) turn it into money, numbers or dates. |
| `badge(key, label, read)` | The value as a [badge](#badges), with a color for each value. |
| `boolean(key, label, read)` | A check for true, a cross for false. `1`, `"1"` and `"true"` count as true. |
| `image(key, label, read)` | A [picture](#pictures). The value is its address. |
| `color(key, label, read)` | A small swatch and the value, a CSS color such as `#bef264`. |
| `custom(kind, key, label, read)` | The value with a plugin's component. See [Columns from plugins](#columns-from-plugins). |
<!-- /rust -->

## Formats

A format shows the value of a text or badge column in the visitor's language. Other kinds of columns have no
format.

<!-- go -->
| Method | Shows |
| --- | --- |
| `Money("EUR")` | An amount in a currency, such as €19.99. The currency is three capital letters. |
| `Money("EUR").Cents()` | The same, for an amount kept in cents: `1999` is €19.99. |
| `Number(2)` | A number with this many decimals, from 0 to 20, such as 1,234.50. |
| `Date()` | The date, such as Mar 4. A date of another year shows the year. |
| `DateTime()` | The date and the time of day. |
| `Time()` | The time of day. |
| `Since()` | How long ago, such as "3 hours ago". |
<!-- /go -->
<!-- rust -->
| Method | Shows |
| --- | --- |
| `money("EUR")` | An amount in a currency, such as €19.99. The currency is three capital letters. |
| `money("EUR").cents()` | The same, for an amount kept in cents: `1999` is €19.99. |
| `number(2)` | A number with this many decimals, from 0 to 20, such as 1,234.50. |
| `date()` | The date, such as Mar 4. A date of another year shows the year. |
| `date_time()` | The date and the time of day. |
| `time()` | The time of day. |
| `since()` | How long ago, such as "3 hours ago". |
<!-- /rust -->

Many apps keep money in cents, as a whole number, so that sums are exact. The shop's orders do:

```go fragment
larakit.Text("total", "Total").Money("EUR").Cents().End()
```

```rust fragment
text("total", "Total", |o: &Order| o.total).money("EUR").cents().end()
```

With cents, the browser divides the value by the currency's smallest unit: by 100 for EUR, by 1 for JPY, by 1000 for
KWD. Without it, the value is shown as it is, so `19.99` is €19.99.

Times are shown in the visitor's time zone. A date without a time, such as `2026-03-04`, is the same day everywhere.

## Text around the value

<!-- go -->
| Method | What it does |
| --- | --- |
| `Prefix(text)` | Text before the value, such as `#`. |
| `Suffix(text)` | Text after the value, such as ` views`. |
| `Description(key)` | Another column of the model, which may be related such as `user.email`, in small text below the value. |
| `Placeholder(text)` | Text shown when there is no value. |
| `Tooltip(text)` | Text shown when the mouse is on the value. |
| `Limit(n)` | Cuts the text after `n` letters. The whole text is in its tooltip. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `prefix(text)` | Text before the value, such as `#`. |
| `suffix(text)` | Text after the value, such as ` views`. |
| `description(read)` | Another value, read by the function, in small text below the value. |
| `placeholder(text)` | Text shown when there is no value. |
| `tooltip(text)` | Text shown when the mouse is on the value. |
| `limit(n)` | Cuts the text after `n` letters. The whole text is in its tooltip. |
<!-- /rust -->

```go fragment
larakit.Text("id", "ID").Prefix("#").Copyable()
larakit.Text("status", "Status").Tooltip("Drafts are only seen in the panel")
```

```rust fragment
text("id", "ID", |p: &Post| p.id).prefix("#").copyable()
text("status", "Status", |p: &Post| p.status.clone()).tooltip("Drafts are only seen in the panel")
```

## Icons and alignment

<!-- go -->
| Method | What it does |
| --- | --- |
| `Icon(name)` | Shows an icon before the value. |
| `IconAfter()` | Puts the icon after the value. |
| `IconColors(map)` | Colors the icon by the cell's value, such as `{"published": "success"}`. |
| `Center()` | Puts the value in the middle of the column. |
| `End()` | Puts the value at the end of the column, which suits numbers. |
| `NoWrap()` | Keeps the value on one line. |
| `Copyable()` | Copies the value when someone clicks it. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `icon(name)` | Shows an icon before the value. |
| `icon_after()` | Puts the icon after the value. |
| `icon_colors([(value, tone)])` | Colors the icon by the cell's value, such as `[("published", "success")]`. |
| `center()` | Puts the value in the middle of the column. |
| `end()` | Puts the value at the end of the column, which suits numbers. |
| `no_wrap()` | Keeps the value on one line. |
| `copyable()` | Copies the value when someone clicks it. |
<!-- /rust -->

A click on a copyable value copies it and doesn't open the record. [Navigation](../panel/navigation.md) lists the
icons, and [Tables](tables.md#columns-people-can-hide) covers the columns people can hide.

## Badges

A badge column's colors give each value a tone: `gray`, `primary`, `info`, `success`, `warning`, `danger`,
`indigo`, `purple`, `rose`, `orange`, `teal` or `cyan`. Its labels set the text it shows for each value. A value
without a color keeps the plain badge look, and a value without a label shows itself.

```go fragment
larakit.Badge("status", "Status").
	Colors(map[string]string{"new": "info", "paid": "success", "cancelled": "danger"}).
	Labels(map[string]string{"new": "New", "paid": "Paid", "cancelled": "Cancelled"})
```

```rust fragment
badge("status", "Status", |o: &Order| o.status.clone())
    .colors([("new", "info"), ("paid", "success"), ("cancelled", "danger")])
    .labels([("new", "New"), ("paid", "Paid"), ("cancelled", "Cancelled")])
```

When the form or a filter has a select with the same key, the badge already shows the labels of its options, so you
often don't need labels. Only badges have colors and labels.

## Pictures

A picture is 40 pixels high. A size sets another height, up to 1000 pixels, and a round picture is a circle, which
suits avatars.

```go fragment
larakit.Image("photo", "Photo").Size(64).Round()
```

```rust fragment
image("photo", "Photo", |p: &Product| p.photo.clone()).size(64).round()
```

The value is the picture's address. For files uploaded with a form, see [File uploads](uploads.md).

## Editing in the table

A column can be edited right in the table, without opening the form: a switch, a select, a text box or a number
box in the cell. The change is saved as soon as it is made. This products screen of a shop lets people rename a
product, change its stock and switch it on or off:

```go
// admin/products.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products are the shop's products. Name, stock and active can be changed in the table.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").
		Icon("tag").
		Columns(
			larakit.Text("name", "Name").Sortable().Searchable().EditableText(),
			larakit.Text("sku", "SKU").Copyable(),
			larakit.Text("price", "Price").Money("EUR").Cents().End(),
			larakit.Text("stock", "Stock").End().EditableNumber(),
			larakit.Bool("active", "Active").EditableToggle(),
		).
		// Only products that are in stock can be switched on.
		AllowEditCell("active", func(_ context.Context, p *models.Product) bool { return p.Stock > 0 })
}
```

```rust
// src/admin/products.rs
use larakit::{Resource, boolean, text};
use laravel::model::update;

use crate::models::Product;

/// The shop's products. Name, stock and active can be changed in the table.
pub fn resource() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("tag")
        .columns([
            text("name", "Name", |p: &Product| p.name.clone())
                .sortable(Product::name)
                .searchable(Product::name)
                .editable_text(|mut product: Product, name: String| async move {
                    update!(product { name: name }).await?;
                    Ok(product)
                }),
            text("sku", "SKU", |p: &Product| p.sku.clone()).copyable(),
            text("price", "Price", |p: &Product| p.price)
                .money("EUR")
                .cents()
                .end(),
            text("stock", "Stock", |p: &Product| p.stock)
                .end()
                .editable_number(|mut product: Product, stock: f64| async move {
                    update!(product { stock: stock as i64 }).await?;
                    Ok(product)
                }),
            boolean("active", "Active", |p: &Product| p.active)
                .editable_toggle(|mut product: Product, active: bool| async move {
                    update!(product { active: active }).await?;
                    Ok(product)
                })
                // Only products that are in stock can be switched on.
                .allow_edit(|_, p: &Product| p.stock > 0),
        ])
}
```

<!-- go -->
Larakit writes the value into the model's field and saves the record, in a transaction that locks the row. The field
must fit: a `bool` for a toggle, a `string` for text, a number for a number box. A related column, such as
`category.name`, or a value that needs work before it is saved, takes a function of your own with `UpdateCell`:

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Columns(larakit.Text("category.name", "Category").EditableText()).
	UpdateCell("category.name", func(ctx context.Context, p *models.Post, value any) error {
		name, _ := value.(string)
		c, err := model.Query[models.Category]().WhereEq("name", name).First(ctx)
		if err != nil {
			return err
		}
		p.CategoryID = &c.ID
		return nil
	})
```

Larakit saves the record after your function.
<!-- /go -->
<!-- rust -->
Each `editable_*` method takes the function that saves the new value and returns the saved record. It runs in a
transaction that locks the row, after Larakit has checked that the value has the right kind: true or false for a
toggle, text for a text box, a number for a number box, one of the choices for a select.
<!-- /rust -->

Editing a cell needs the screen's `update` permission and the rule for changing the record, and the cell's own rule
when it has one. A select offers only its choices, and any other value is refused:

```go fragment
larakit.Badge("status", "Status").EditableSelect(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
)
```

```rust fragment
badge("status", "Status", |p: &Post| p.status.clone()).editable_select(
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
    |mut post: Post, value: serde_json::Value| async move {
        let status = value.as_str().unwrap_or("draft").to_string();
        update!(post { status: status }).await?;
        Ok(post)
    },
)
```

## Totals below a column

A summary shows a sum, an average, the smallest or largest value, or a count in the table's footer. It counts every
record the table finds, with its search, tab and filters, not only the page in sight. A summary has the same formats
as a column.

```go fragment
larakit.Text("total", "Total").Money("EUR").Cents().Summarize(
	larakit.Sum().Label("Revenue").Money("EUR").Cents(),
	larakit.Avg().Label("Average").Money("EUR").Cents(),
)
```

```rust fragment
text("total", "Total", |o: &Order| o.total)
    .money("EUR")
    .cents()
    .summarize([
        Summary::sum().label("Revenue").money("EUR").cents(),
        Summary::avg().label("Average").money("EUR").cents(),
    ])
```

<!-- go -->
| Summary | Shows |
| --- | --- |
| `Sum()` | The sum of the values. |
| `Avg()` | Their average. |
| `Min()`, `Max()` | The smallest and the largest value. |
| `Count()` | How many records have a value. |
| `.Label(text)`, `.HiddenLabel()` | The text before the result, or none. |
| `.Money(currency)`, `.Cents()`, `.Number(decimals)`, `.Prefix(text)`, `.Suffix(text)` | Its format, as on a column. |

A sum or average needs a column that holds numbers.
<!-- /go -->
<!-- rust -->
| Summary | Shows |
| --- | --- |
| `Summary::sum()` | The sum of the values. |
| `Summary::avg()` | Their average. |
| `Summary::min()`, `Summary::max()` | The smallest and the largest value. |
| `Summary::count()` | How many records have a value. |
| `.label(text)`, `.hidden_label()` | The text before the result, or none. |
| `.money(currency)`, `.cents()`, `.number(decimals)`, `.prefix(text)`, `.suffix(text)` | Its format, as on a column. |

The database counts a summary, so the column's key must be the model's column, such as `total`; the panel checks
this when it starts.
<!-- /rust -->

## Cells of your own

A column's cells can be drawn by a React component of your app. Name it on the column, and give it settings, which
it gets as `data`:

```go fragment
larakit.Text("title", "Title").Component("posts/Title").Props(map[string]any{"max": 40})
```

```rust fragment
text("title", "Title", |p: &Post| p.title.clone())
    .component("posts/Title")
    .props(serde_json::json!({ "max": 40 }))
```

The component lives in `resources/js/larakit/components/posts/Title.tsx`. It gets the cell's `value`, its `row` and
the `column`, and Larakit's own drawing as `Default`:

```tsx
import type { ColumnCellProps } from '@larakit/react';

type Props = ColumnCellProps<{ max: number }, string>;

/** A title cut to `max` letters, the whole title on hover. */
export default function Title({ value, data }: Props) {
    const title = value ?? '';
    const short = title.length > data.max ? title.slice(0, data.max) + '…' : title;
    return <span title={title}>{short}</span>;
}
```

To draw every cell of every table your way, replace the `cell` part instead. [Layout parts](../panel/parts.md) shows
both, and the other parts of a table: `table`, `filters`, `pagination`, `tabs`, `empty` and `badge`.
`npx larakit doctor` checks that every component a column names is there.

## Columns from plugins

A plugin can bring a kind of column of its own, such as stars for a rating. Name it as `plugin/name`, and give it
settings besides the value:

```go fragment
larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5})
```

```rust fragment
custom("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(serde_json::json!({ "max": 5 }))
```

The panel refuses to start when no installed plugin has that column. [Plugins](../plugins.md) shows how to make one.

## Checks when the panel starts

The panel checks the columns once, when it starts, and stops with a message if one is wrong:

<!-- go -->
- a key that the model doesn't have,
- an editable column whose field doesn't fit, or a related one without `UpdateCell`,
- a sum or average of a column that doesn't hold numbers,
<!-- /go -->
- a currency that isn't three capital letters, or more than 20 decimals,
- a size over 1000 pixels,
- a format on a column that isn't text or a badge,
- colors or labels on a column that isn't a badge, or a color that doesn't exist,
- a round picture or a size on a column that isn't a picture,
- a select without choices,
- a component name that can't be a file, or a plugin's column that no plugin has.

## Everything on a column

<!-- go -->
| Method | Section |
| --- | --- |
| `Text`, `Badge`, `Bool`, `Image`, `Color`, `Custom` | [Kinds of columns](#kinds-of-columns) |
| `Sortable()`, `Searchable()` | [Tables](tables.md#sorting) |
| `Toggleable()`, `Hidden()` | [Tables](tables.md#columns-people-can-hide) |
| `Money`, `Cents`, `Number`, `Date`, `DateTime`, `Time`, `Since` | [Formats](#formats) |
| `Prefix`, `Suffix`, `Description`, `Placeholder`, `Tooltip`, `Limit` | [Text around the value](#text-around-the-value) |
| `Icon`, `IconAfter`, `IconColors`, `Center`, `End`, `NoWrap`, `Copyable` | [Icons and alignment](#icons-and-alignment) |
| `Colors`, `Labels` | [Badges](#badges) |
| `Size`, `Round` | [Pictures](#pictures) |
| `EditableText`, `EditableNumber`, `EditableToggle`, `EditableSelect` | [Editing in the table](#editing-in-the-table) |
| `TextInputColumn`, `ToggleColumn`, `SelectColumn` | The same, as one call: `Text(...).EditableText()` and so on |
| `UpdateCell`, `AllowEditCell` on the resource | [Editing in the table](#editing-in-the-table) |
| `Summarize` with `Sum`, `Avg`, `Min`, `Max`, `Count` | [Totals below a column](#totals-below-a-column) |
| `Component`, `Props`, `PartKey` | [Cells of your own](#cells-of-your-own) |
<!-- /go -->
<!-- rust -->
| Method | Section |
| --- | --- |
| `text`, `badge`, `boolean`, `image`, `color`, `custom` | [Kinds of columns](#kinds-of-columns) |
| `sortable`, `sortable_by`, `searchable`, `searchable_by` | [Tables](tables.md#sorting) |
| `toggleable`, `hidden` | [Tables](tables.md#columns-people-can-hide) |
| `money`, `cents`, `number`, `date`, `date_time`, `time`, `since` | [Formats](#formats) |
| `prefix`, `suffix`, `description`, `placeholder`, `tooltip`, `limit` | [Text around the value](#text-around-the-value) |
| `icon`, `icon_after`, `icon_colors`, `center`, `end`, `no_wrap`, `copyable` | [Icons and alignment](#icons-and-alignment) |
| `colors`, `labels` | [Badges](#badges) |
| `size`, `round` | [Pictures](#pictures) |
| `editable_text`, `editable_number`, `editable_toggle`, `editable_select`, `allow_edit` | [Editing in the table](#editing-in-the-table) |
| `summarize` with `Summary::sum`, `avg`, `min`, `max`, `count` | [Totals below a column](#totals-below-a-column) |
| `component`, `props`, `part_key` | [Cells of your own](#cells-of-your-own) |
| `can_sort`, `can_search` | [Data screens](data-screens.md) |
<!-- /rust -->
