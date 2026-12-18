---
title: Columns
description: Every kind of column in a resource's table, and every way to format its value.
---

# Columns

A column shows one value of each record in a resource's [table](../overview.md): text, a badge, a check or a cross, a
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
			larakit.ImageColumn("cover").Size(48),
			larakit.TextColumn("title").Sortable().Searchable().Limit(40).Description("slug"),
			larakit.TextColumn("user.name").Label("Author").Sortable().Icon("user"),
			larakit.TextColumn("category.name").Label("Category").Placeholder("None"),
			larakit.TextColumn("status").Badge().
				Colors(map[string]string{"draft": "warning", "published": "success"}).
				Labels(map[string]string{"draft": "Draft", "published": "Published"}),
			larakit.IconColumn("featured").Center(),
			larakit.TextColumn("views").Number(0).End().Sortable().Summarize(larakit.Sum().Label("Total")),
			larakit.TextColumn("published_at").Label("Published").Date().Sortable(),
			larakit.TextColumn("updated_at").Label("Updated").Since().Hidden(),
		).
		DefaultSort("-published_at")
}
```

```rust
// src/admin/posts.rs
use larakit::{IconColumn, ImageColumn, Resource, Summary, TextColumn};

use crate::models::Post;

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || {
        Post::query().with(Post::user).with(Post::category)
    })
    .icon("file")
    .columns([
        ImageColumn::make(Post::cover).size(48),
        TextColumn::make(Post::title)
            .sortable()
            .searchable()
            .limit(40)
            .description(|p: &Post| p.slug.clone()),
        TextColumn::computed("user.name", |p: &Post| p.user.name.clone())
            .label("Author")
            .icon("user"),
        TextColumn::computed("category.name", |p: &Post| {
            p.category.as_ref().map(|c| c.name.clone())
        })
        .label("Category")
        .placeholder("None"),
        TextColumn::make(Post::status)
            .badge()
            .colors([("draft", "warning"), ("published", "success")])
            .labels([("draft", "Draft"), ("published", "Published")]),
        IconColumn::make(Post::featured).center(),
        TextColumn::make(Post::views)
            .number(0)
            .end()
            .sortable()
            .summarize([Summary::sum().label("Total")]),
        TextColumn::make(Post::published_at).label("Published").date().sortable(),
        TextColumn::make(Post::updated_at).label("Updated").since().hidden(),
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
[address](../sorting-and-searching.md#addresses), such as `sort=-published_at`, and in the CSV export.

<!-- go -->
The key is a column of the model, in snake case: `published_at` is the field `PublishedAt`, or the field whose `db`
tag says so. A dot follows a relationship, so `user.name` is the `Name` of the post's `User`. Larakit checks every key
when the panel starts and loads the relationships that the columns name.
<!-- /go -->
<!-- rust -->
`TextColumn::make` takes a column of the model, and the value is read from the record. A value that no single column
holds, such as the author's name, is `TextColumn::computed(key, read)`: the key is a name of your choice, and the
closure may return anything that turns into JSON: text, a number, a `bool`, or an `Option`, where `None` is no value.
The resource's query loads the relationships the closures read, as `.with(Post::user)` does above.
<!-- /rust -->

## Columns made from the model

<!-- go -->
`TextColumn`, `IconColumn`, `ImageColumn` and `ColorColumn` take only the key, so each column is named once. The label
is made from the key: `published_at` is shown as "Published at", and `user.name` as "User name".
<!-- /go -->
<!-- rust -->
`TextColumn::make`, `IconColumn::make`, `ImageColumn::make` and `ColorColumn::make` make a column from a column of the
model, so each column is named once. The key is the column's name, the label is made from it (`published_at` is
shown as "Published at") and the value is read from the record. `sortable()` and `searchable()` take no argument, as
the column already knows what to sort and search by.
<!-- /rust -->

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
		Columns(
			larakit.ImageColumn("cover").Size(48),
			larakit.TextColumn("title").Sortable().Searchable(),
			larakit.TextColumn("status").Badge().
				Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.IconColumn("featured").Center(),
			larakit.TextColumn("published_at").Label("Published").Since().Sortable(),
			larakit.TextColumn("user.name").Label("Author"),
			larakit.TextColumn("views").Number(0),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{IconColumn, ImageColumn, Resource, TextColumn};

use crate::models::Post;

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user)).columns([
        ImageColumn::make(Post::cover).size(48),
        TextColumn::make(Post::title).sortable().searchable(),
        TextColumn::make(Post::status)
            .badge()
            .colors([("draft", "warning"), ("published", "success")]),
        IconColumn::make(Post::featured).center(),
        TextColumn::make(Post::published_at).label("Published").since().sortable(),
        TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author"),
    ])
}
```

<!-- go -->
`.Label()` replaces the label made from the key, and `.Badge()` shows a text column as a [badge](badge.md). A label
made from the key is shown in the visitor's language when your application gives it one, such as
`labels.published_at`: see [Labels made from keys](../../configuration/localization.md#labels-made-from-keys). Every
format and method on this page works on these columns. They are the same type as the columns made with
`Text(key, label)` and the others ([Kinds of columns](#kinds-of-columns)), so one list holds both. The panel check
refuses an `IconColumn` on a field that isn't a `bool` or `*bool`.

The label is in the column's `Text` field. Before 0.6.0 that field was called `Label`.
<!-- /go -->

<!-- rust -->
`.label()` replaces the label made from the name, and `.badge()` shows a text column as a [badge](badge.md). A label
made from the name is shown in the visitor's language when your application gives it one, such as
`labels.published_at`: see [Labels made from keys](../../configuration/localization.md#labels-made-from-keys). Every
format and method on this page works on these columns. The compiler checks that each column belongs to the
resource's model, and that an `IconColumn` shows a `bool` or an `Option<bool>`.

A value that no single column holds, such as the author's name, is a `TextColumn::computed` column: it takes a key and
a closure, and sorts and searches only with `sortable_by` and `searchable_by`. Only a column of `String` or
`Option<String>` can be searched.

A `columns([...])` list holds one kind of column. To use these columns next to the columns made with
`text(key, label, read)` and the others ([Kinds of columns](#kinds-of-columns)), for example while moving a resource
over one column at a time, end each of them with `.into()`:
<!-- /rust -->

```rust fragment
.columns([
    TextColumn::make(Post::title).sortable().searchable().into(),
    TextColumn::make(Post::status).badge(),
])
```

## Kinds of columns

<!-- go -->
| Column | Shows |
| --- | --- |
| `TextColumn(key)` | The value as text. The [formats](text.md#formats) turn it into money, numbers or dates. |
| `TextColumn(key).Badge()` | The value as a [badge](badge.md), with a color for each value. |
| `IconColumn(key)` | A check for true, a cross for false, from a `bool` or `*bool` field. |
| `ImageColumn(key)` | A [picture](image.md). The value is its address. |
| `ColorColumn(key)` | A small swatch and the value, a CSS color such as `#bef264`. |
| `Custom(kind, key, label)` | The value with a plugin's component. See [Columns from plugins](custom.md#columns-from-plugins). |

`Text(key, label)`, `Badge`, `Bool`, `Image` and `Color` make the same columns with the label written out. They keep
working. `Bool` takes any value: `1`, `"1"` and `"true"` count as true.
<!-- /go -->
<!-- rust -->
| Column | Shows |
| --- | --- |
| `TextColumn::make(column)` | The value as text. The [formats](text.md#formats) turn it into money, numbers or dates. |
| `TextColumn::computed(key, read)` | A value that no single column holds, as text. |
| `TextColumn::make(column).badge()` | The value as a [badge](badge.md), with a color for each value. |
| `IconColumn::make(column)` | A check for true, a cross for false, from a `bool` or an `Option<bool>`. |
| `ImageColumn::make(column)` | A [picture](image.md). The value is its address. |
| `ColorColumn::make(column)` | A small swatch and the value, a CSS color such as `#bef264`. |
| `custom(kind, key, label, read)` | The value with a plugin's component. See [Columns from plugins](custom.md#columns-from-plugins). |

`text(key, label, read)`, `badge`, `boolean`, `image` and `color` make a column from a key, a label and a closure.
They keep working, a [data screen](../../advanced/data-screens.md), whose rows aren't a model, uses them, and they are
the columns that `.into()` above is for.
<!-- /rust -->

## Checks when the panel starts

The panel checks the columns once, when it starts, and stops with a message if one is wrong:

<!-- go -->
- a key that the model doesn't have,
- an editable column whose field doesn't fit, or a related one without `UpdateCell`,
- a sum or average of a column that doesn't hold numbers,
- an `IconColumn` on a field that isn't a `bool`, or `.Badge()` on a column that isn't text,
<!-- /go -->
- a currency that isn't three capital letters, or more than 20 decimals,
- a size over 1000 pixels,
- a format on a column that isn't text or a badge,
- colors or labels on a column that isn't a badge, or a color that doesn't exist,
- a round picture or a size on a column that isn't a picture,
- a select without choices,
<!-- rust -->
- a column made from the model that searches a column that doesn't hold text, a computed column with `sortable()`
  or `searchable()`, or a badge on a column that isn't text,
<!-- /rust -->
- a component name that can't be a file, or a plugin's column that no plugin has.

## Everything on a column

<!-- go -->
| Method | Section |
| --- | --- |
| `TextColumn`, `IconColumn`, `ImageColumn`, `ColorColumn`, `Label`, `Badge` | [Columns made from the model](#columns-made-from-the-model) |
| `Custom`, and `Text`, `Badge`, `Bool`, `Image`, `Color` with the label written out | [Kinds of columns](#kinds-of-columns) |
| `Sortable()`, `Searchable()` | [Tables](../sorting-and-searching.md#sorting) |
| `Toggleable()`, `Hidden()` | [Tables](../overview.md#columns-people-can-hide) |
| `Money`, `Cents`, `Number`, `Date`, `DateTime`, `Time`, `Since` | [Formats](text.md#formats) |
| `Prefix`, `Suffix`, `Description`, `Placeholder`, `Tooltip`, `Limit` | [Text around the value](text.md#text-around-the-value) |
| `Icon`, `IconAfter`, `IconColors`, `Center`, `End`, `NoWrap`, `Copyable` | [Icons and alignment](text.md#icons-and-alignment) |
| `Colors`, `Labels` | [Badges](badge.md) |
| `Size`, `Round` | [Pictures](image.md) |
| `EditableText`, `EditableNumber`, `EditableToggle`, `EditableSelect` | [Editing in the table](editable.md) |
| `TextInputColumn`, `ToggleColumn`, `SelectColumn` | The same, as one call: `TextColumn(...).EditableText()` and so on |
| `UpdateCell`, `AllowEditCell` on the resource | [Editing in the table](editable.md) |
| `Summarize` with `Sum`, `Avg`, `Min`, `Max`, `Count` | [Totals below a column](../summaries.md) |
| `Component`, `Props`, `PartKey` | [Cells of your own](custom.md#cells-of-your-own) |
<!-- /go -->
<!-- rust -->
| Method | Section |
| --- | --- |
| `TextColumn::make`, `IconColumn::make`, `ImageColumn::make`, `ColorColumn::make`, `TextColumn::computed`, `label`, `badge` | [Columns made from the model](#columns-made-from-the-model) |
| `custom`, and `text`, `badge`, `boolean`, `image`, `color` with a closure | [Kinds of columns](#kinds-of-columns) |
| `sortable`, `sortable_by`, `searchable`, `searchable_by` | [Tables](../sorting-and-searching.md#sorting) |
| `toggleable`, `hidden` | [Tables](../overview.md#columns-people-can-hide) |
| `money`, `cents`, `number`, `date`, `date_time`, `time`, `since` | [Formats](text.md#formats) |
| `prefix`, `suffix`, `description`, `placeholder`, `tooltip`, `limit` | [Text around the value](text.md#text-around-the-value) |
| `icon`, `icon_after`, `icon_colors`, `center`, `end`, `no_wrap`, `copyable` | [Icons and alignment](text.md#icons-and-alignment) |
| `colors`, `labels` | [Badges](badge.md) |
| `size`, `round` | [Pictures](image.md) |
| `editable_text`, `editable_number`, `editable_toggle`, `editable_select`, `allow_edit` | [Editing in the table](editable.md) |
| `summarize` with `Summary::sum`, `avg`, `min`, `max`, `count` | [Totals below a column](../summaries.md) |
| `component`, `props`, `part_key` | [Cells of your own](custom.md#cells-of-your-own) |
| `can_sort`, `can_search` | [Data screens](../../advanced/data-screens.md) |
<!-- /rust -->
