---
title: Infolists
description: A read-only page for a record, laid out with formatted entries, sections and lists.
---

# Infolists

An infolist shows one record read only, laid out for reading rather than for editing: the post's title as a heading,
its status as a badge, its body as formatted text, its comments as a list. Without one, a
[viewable](overview.md#the-view-page) resource shows its form with every field locked. Add an infolist when the
record reads better than its form, or when the resource has no form at all.

## A complete example

This posts screen has no form. A click on a post opens it read only, in two columns: the post on the left, its
details on the right and its comments below.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts lists the blog's posts. A click on a post shows it read only.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.With("comments")
		}).
		Columns(
			larakit.Text("title", "Title").Searchable(),
			larakit.Badge("status", "Status"),
		).
		Infolist(
			larakit.Section("Post",
				larakit.TextEntry("title", "Title"),
				larakit.ImageEntry("cover", "Cover").Size(160),
				larakit.MarkdownEntry("body", "Body").SpanFull(),
			).Span(2),
			larakit.Section("Details",
				larakit.BadgeEntry("status", "Status").
					Colors(map[string]string{"draft": "warning", "published": "success"}),
				larakit.TextEntry("user.name", "Author").Icon("user"),
				larakit.TextEntry("category.name", "Category").Placeholder("None"),
				larakit.TextEntry("published_at", "Published").DateTime().Placeholder("Not yet"),
				larakit.TextEntry("views", "Views").Number(0),
				larakit.BoolEntry("featured", "Featured"),
			).Aside(),
			larakit.Section("Comments",
				larakit.RepeatableEntry("comments", "Comments",
					larakit.TextEntry("body", "Comment"),
					larakit.BoolEntry("approved", "Approved"),
				).Columns(2).SpanFull(),
			).SpanFull().Collapsible(),
		).
		InfolistColumns(3)
}
```

```rust
// src/admin/posts.rs
use larakit::{
    Resource, badge, badge_entry, bool_entry, image_entry, markdown_entry, nothing,
    repeatable_entry, section, text, text_entry,
};

use crate::models::Post;

/// The blog's posts. A click on a post shows it read only.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || {
        Post::query()
            .with(Post::user)
            .with(Post::category)
            .with(Post::comments)
    })
    .icon("file")
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ])
    .infolist([
        section(
            "Post",
            [
                text_entry("title", "Title", |p: &Post| p.title.clone()),
                image_entry("cover", "Cover", |p: &Post| p.cover.clone()).size(160),
                markdown_entry("body", "Body", |p: &Post| p.body.clone()).span_full(),
            ],
        )
        .span(2),
        section(
            "Details",
            [
                badge_entry("status", "Status", |p: &Post| p.status.clone())
                    .colors([("draft", "warning"), ("published", "success")]),
                text_entry("user.name", "Author", |p: &Post| p.user.name.clone()).icon("user"),
                text_entry("category.name", "Category", |p: &Post| {
                    p.category.as_ref().map(|c| c.name.clone())
                })
                .placeholder("None"),
                text_entry("published_at", "Published", |p: &Post| {
                    p.published_at.map(|t| t.to_string())
                })
                .date_time()
                .placeholder("Not yet"),
                text_entry("views", "Views", |p: &Post| p.views).number(0),
                bool_entry("featured", "Featured", |p: &Post| p.featured),
            ],
        )
        .aside(),
        section(
            "Comments",
            [repeatable_entry(
                "comments",
                "Comments",
                [
                    text_entry("body", "Comment", nothing),
                    bool_entry("approved", "Approved", nothing),
                ],
                |p: &Post| serde_json::to_value(&*p.comments).unwrap_or_default(),
            )
            .columns(2)
            .span_full()],
        )
        .span_full()
        .collapsible(),
    ])
    .infolist_columns(3)
}
```

An infolist makes the resource viewable by itself, so every row gets a View button and a click on a row opens
`/admin/posts/7`. It opens where forms open: in a dialog, in a drawer, or on a page of its own (see
[Themes and layout](../panel/themes-and-layout.md#where-forms-open)). There the post's title, cover and body fill two
thirds of the width, and a narrower card beside them lists its status, author, category, date, views and whether it
is featured. Below, a card that can be folded lists each comment with a check or a cross. When the resource has a
form too, people who may change the post see an Edit button.

## Keys and values

Each entry has a key and a label. The label is shown above the value.

<!-- go -->
The key is a column of the model, as for [columns](columns.md#keys-and-values): `published_at` is the field
`PublishedAt`, and `user.name` follows the post's `User` relationship, which Larakit loads by itself. A relationship
that a key doesn't name with a dot, such as the list of comments, is loaded by the resource's
[query](overview.md#which-records-the-screen-reaches) with `With`.
<!-- /go -->
<!-- rust -->
The key is a name of your choice, unique in the infolist, and the function after the label reads the value. The
resource's query loads the relationships the functions read, as `.with(Post::comments)` does above.
<!-- /rust -->

## Kinds of entries

<!-- go -->
| Entry | Shows |
| --- | --- |
| `TextEntry(key, label)` | The value as text, in a [format](#formats-and-looks) if it has one. |
| `BadgeEntry(key, label)` | The value as a badge, with a color and a label for each value. |
| `BoolEntry(key, label)` | A check for true, a cross for false. |
| `IconEntry(key, label)` | The icon that the value names, such as `truck`. |
| `ImageEntry(key, label)` | A picture. The value is its address. |
| `ColorEntry(key, label)` | A small swatch and the value, a CSS color. |
| `KeyValueEntry(key, label)` | A table of the keys and values of a map. |
| `MarkdownEntry(key, label)` | Markdown, drawn as formatted text. |
| `RichEntry(key, label)` | HTML from a [rich editor](fields.md), cleaned of anything unsafe. |
| `CodeEntry(key, label)` | Code in a monospace block. |
| `RepeatableEntry(key, label, entries...)` | A list, such as a post's comments, with the entries for each item. |
<!-- /go -->
<!-- rust -->
| Entry | Shows |
| --- | --- |
| `text_entry(key, label, read)` | The value as text, in a [format](#formats-and-looks) if it has one. |
| `badge_entry(key, label, read)` | The value as a badge, with a color and a label for each value. |
| `bool_entry(key, label, read)` | A check for true, a cross for false. |
| `icon_entry(key, label, read)` | The icon that the value names, such as `truck`. |
| `image_entry(key, label, read)` | A picture. The value is its address. |
| `color_entry(key, label, read)` | A small swatch and the value, a CSS color. |
| `key_value_entry(key, label, read)` | A table of the keys and values of a JSON object. |
| `markdown_entry(key, label, read)` | Markdown, drawn as formatted text. |
| `rich_entry(key, label, read)` | HTML from a [rich editor](fields.md), cleaned of anything unsafe. |
| `code_entry(key, label, read)` | Code in a monospace block. |
| `repeatable_entry(key, label, entries, read)` | A list, such as a post's comments, with the entries for each item. |
<!-- /rust -->

## Lists inside a record

A repeatable entry shows a list, one card per item, with its own entries for each item's values. The entries' keys
are the keys of an item.

<!-- go -->
The list is a slice of the model, such as a has-many relationship, or a JSON column that holds a list. Its items are
structs, whose keys are their columns, or maps.
<!-- /go -->
<!-- rust -->
The function reads the list as a JSON array of objects, here with `serde_json::to_value`. The entries inside it read
nothing themselves, so they take `nothing` for their function: the item's value under their key is shown.
<!-- /rust -->

## Formats and looks

An entry has the formats and looks of a [column](columns.md), and a few of its own.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Date()`, `DateTime()`, `Time()`, `Since()` | A date, a date and time, a time of day, or "3 hours ago", in the visitor's language and time zone. |
| `Number(decimals)`, `Money(currency)`, `Cents()` | A number or an amount, as on a [column](columns.md#formats). |
| `Prefix(text)`, `Suffix(text)` | Text before or after the value. |
| `Limit(n)` | Cuts the text after `n` letters. The whole text is in its tooltip. |
| `Placeholder(text)` | Text shown when there is no value. |
| `Tooltip(text)` | Text shown when the mouse is on the value. |
| `Copyable()` | Copies the value when someone clicks it. |
| `Bulleted()` | Shows a list of values of a text or a badge as bullet points. |
| `Colors(map)`, `Labels(map)` | A color and a text for each value of a badge, an icon or a true-or-false entry. |
| `Icon(name)`, `IconColor(tone)` | An icon before the value, and its color. |
| `Tone(tone)` | The color of a badge or an icon entry. |
| `TrueIcon(name)`, `FalseIcon(name)` | Other icons for true and false, on a true-or-false or icon entry. |
| `Size(pixels)`, `Round()` | The height of a picture, and a round picture. |
| `Columns(n)` | How many of a list item's entries sit next to each other. |
| `Span(n)`, `SpanFull()` | How many of the infolist's columns the entry takes, or all of them. |
| `VisibleWhen(key, values...)`, `HiddenWhen(key, values...)` | Shows or hides the entry by another entry's value. |
| `AllowSee(func(ctx) bool)` | Who may see the entry. For others it is left out, and its value isn't sent. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `date()`, `date_time()`, `time()`, `since()` | A date, a date and time, a time of day, or "3 hours ago", in the visitor's language and time zone. |
| `number(decimals)`, `money(currency)`, `cents()` | A number or an amount, as on a [column](columns.md#formats). |
| `prefix(text)`, `suffix(text)` | Text before or after the value. |
| `limit(n)` | Cuts the text after `n` letters. The whole text is in its tooltip. |
| `placeholder(text)` | Text shown when there is no value. |
| `tooltip(text)` | Text shown when the mouse is on the value. |
| `copyable()` | Copies the value when someone clicks it. |
| `bulleted()` | Shows a list of values of a text or a badge as bullet points. |
| `colors([(value, tone)])`, `labels([(value, text)])` | A color and a text for each value of a badge, an icon or a true-or-false entry. |
| `icon(name)`, `icon_color(tone)` | An icon before the value, and its color. |
| `tone(tone)` | The color of a badge or an icon entry. |
| `true_icon(name)`, `false_icon(name)` | Other icons for true and false, on a true-or-false or icon entry. |
| `size(pixels)`, `round()` | The height of a picture, and a round picture. |
| `columns(n)` | How many of a list item's entries sit next to each other. |
| `span(n)`, `span_full()` | How many of the infolist's columns the entry takes, or all of them. |
| `visible_when(key, values)`, `hidden_when(key, values)` | Shows or hides the entry by another entry's value. |
| `allow_see(\|request\| bool)` | Who may see the entry. For others it is left out, and its value isn't sent. |
<!-- /rust -->

A tone is one of `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`,
`teal` or `cyan`. An entry can be kept from some people. This one is shown only to user 1, the site's owner:

```go fragment
larakit.TextEntry("user.email", "Author's email").Copyable().
	AllowSee(func(ctx context.Context) bool {
		u := auth.User[models.User](ctx)
		return u != nil && u.ID == 1
	})
```

```rust fragment
text_entry("user.email", "Author's email", |p: &Post| p.user.email.clone())
    .copyable()
    .allow_see(|request| larakit::user_id(request) == Some("1"))
```

## Layout

The infolist is a grid. Its number of columns is set on the resource, from 1 to 12, and each entry or group takes
one of them unless its span says otherwise. Entries are grouped the way a form's fields are: in sections, fieldsets,
grids, tabs and callouts, with the same options. [Forms](forms.md) describes each group.

<!-- go -->
| Group | What it draws |
| --- | --- |
| `Section(heading, items...)` | A card with a heading. |
| `Fieldset(label, items...)` | A border with a label. |
| `Grid(columns, items...)` | Items next to each other, without a frame. |
| `Tabs(Tab(label, items...), ...)` | Tabs, of which one is shown at a time. |
| `Callout(heading)` | A notice, with a description, an icon and a color. |

A group takes `Columns(n)`, `Span(n)`, `SpanFull()`, `Description(text)`, `Icon(name)`, `Color(tone)`,
`Badge(text)`, `BadgeColor(tone)`, `Collapsible()`, `Collapsed()`, `Aside()`, `Compact()`, `VisibleWhen` and
`HiddenWhen`. `Aside()` makes a section a narrower card beside the others.
<!-- /go -->
<!-- rust -->
| Group | What it draws |
| --- | --- |
| `section(heading, items)` | A card with a heading. |
| `fieldset(label, items)` | A border with a label. |
| `grid(columns, items)` | Items next to each other, without a frame. |
| `tabs([tab(label, items), ...])` | Tabs, of which one is shown at a time. |
| `callout(heading)` | A notice, with a description, an icon and a color. |

A group takes `columns(n)`, `span(n)`, `span_full()`, `description(text)`, `icon(name)`, `color(tone)`,
`badge(text)`, `badge_color(tone)`, `collapsible()`, `collapsed()`, `aside()`, `compact()`, `visible_when` and
`hidden_when`. `aside()` makes a section a narrower card beside the others.

When a group mixes entries with other groups, put the items in `infolist_items![...]`, which turns each of them
into an item of the infolist:

```rust fragment
use larakit::{callout, infolist_items, section, text_entry};

section(
    "Post",
    infolist_items![
        callout("Drafts are only seen in the panel")
            .icon("help")
            .color("warning")
            .visible_when("status", "draft"),
        text_entry("title", "Title", |p: &Post| p.title.clone()),
    ],
)
```
<!-- /rust -->

A section can also be drawn by a component of your app: give it a component and props, as for a
[column](columns.md#cells-of-your-own). [Layout parts](../panel/parts.md) shows how, and the `section`, `tabs` and
`badge` parts that draw every section, tab row and badge.

<!-- go -->
## An infolist for several resources

`NewInfolist` builds an infolist that you can give to more than one resource with `WithInfolist`:

```go fragment
var postDetails = larakit.NewInfolist(
	larakit.TextEntry("title", "Title"),
	larakit.TextEntry("user.name", "Author"),
).Columns(2)

larakit.For[models.Post]("posts", "Posts").WithInfolist(postDetails)
```
<!-- /go -->

## Checks when the panel starts

The panel checks the infolist once, when it starts, and stops with a message if something is wrong: two entries
with the same key, a format on an entry that isn't text or a badge, a size, colors, labels, a tone, bullets or
true and false icons on an entry that has none, a color that doesn't exist, more than 12 columns, a list without
entries or inside a list, or a condition that names no entry (in a list, no entry of the list).
<!-- go -->
A key that the model doesn't have is refused too.
<!-- /go -->

## Everything on an infolist

<!-- go -->
| Method on the resource | What it does |
| --- | --- |
| `Infolist(items...)` | Sets the infolist and makes the resource viewable. |
| `InfolistColumns(n)` | How many columns the infolist has, from 1 to 12. |
| `WithInfolist(spec)` | Sets an infolist made with `NewInfolist`. |
<!-- /go -->
<!-- rust -->
| Method on the resource | What it does |
| --- | --- |
| `infolist(items)` | Sets the infolist and makes the resource viewable. |
| `infolist_columns(n)` | How many columns the infolist has, from 1 to 12. |
<!-- /rust -->
