---
title: Entries
description: Every kind of entry, lists inside a record, and how values are formatted.
---

# Entries

## Kinds of entries

<!-- go -->
| Entry | Shows |
| --- | --- |
| `TextEntry(key)` | The value as text, in a [format](#formats-and-looks) if it has one. |
| `BadgeEntry(key)` | The value as a badge, with a color and a label for each value. |
| `BoolEntry(key)` | A check for true, a cross for false. |
| `IconEntry(key)` | The icon that the value names, such as `truck`. |
| `ImageEntry(key)` | A picture. The value is its address. |
| `ColorEntry(key)` | A small swatch and the value, a CSS color. |
| `KeyValueEntry(key)` | A table of the keys and values of a map. |
| `MarkdownEntry(key)` | Markdown, drawn as formatted text. |
| `RichEntry(key)` | HTML from a [rich editor](../forms/fields/overview.md), cleaned of anything unsafe. |
| `CodeEntry(key)` | Code in a monospace block. |
| `RepeatableEntry(key, label, entries...)` | A list, such as a post's comments, with the entries for each item. |

The label of an entry is made from its key, so `user.name` is "User name", and `.Label(...)` replaces it. A label made from
the key is shown in the visitor's language when your application gives it one: see [Labels made from
keys](../configuration/localization.md#labels-made-from-keys). `RepeatableEntry` takes a label before its entries. With
`""` it is made from the key.
<!-- /go -->
<!-- rust -->
| Entry | Shows |
| --- | --- |
| `TextEntry` | The value as text, in a [format](#formats-and-looks) if it has one. |
| `BadgeEntry` | The value as a badge, with a color and a label for each value. |
| `BoolEntry` | A check for true, a cross for false. |
| `IconEntry` | The icon that the value names, such as `truck`. |
| `ImageEntry` | A picture. The value is its address. |
| `ColorEntry` | A small swatch and the value, a CSS color. |
| `KeyValueEntry` | A table of the keys and values of a JSON object. |
| `MarkdownEntry` | Markdown, drawn as formatted text. |
| `RichEntry` | HTML from a [rich editor](../forms/fields/overview.md), cleaned of anything unsafe. |
| `CodeEntry` | Code in a monospace block. |
| `RepeatableEntry` | A list, such as a post's comments, with the entries for each item. |

An entry is made as a [form field](../forms/fields/overview.md) is: `TextEntry::make(Post::title)` shows a column of the
model, `TextEntry::computed("user.name", read)` a value that no single column holds, and `TextEntry::keyed("body")` is
for the entries inside a `RepeatableEntry`. `BoolEntry::make` takes a column of `bool` or `Option<bool>`.

The label of an entry is made from its key, so `user.name` is "User name", and `.label(...)` replaces it. A label made from
the key is shown in the visitor's language when your application gives it one: see [Labels made from
keys](../configuration/localization.md#labels-made-from-keys).
<!-- /rust -->

## Lists inside a record

A repeatable entry shows a list, one card per item, with its own entries for each item's values. The entries' keys
are the keys of an item.

<!-- go -->
The list is a slice of the model, such as a has-many relationship, or a JSON column that holds a list. Its items are
structs, whose keys are their columns, or maps.
<!-- /go -->
<!-- rust -->
The list is a JSON array of objects. `RepeatableEntry::make` takes a column that holds one, and
`RepeatableEntry::computed` a function that makes one, such as from a relationship with `serde_json::to_value`. The
entries inside it are made with `keyed`: the item's value under their key is shown.
<!-- /rust -->

## Formats and looks

An entry has the formats and looks of a [column](../tables/columns/overview.md), and a few of its own.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Date()`, `DateTime()`, `Time()`, `Since()` | A date, a date and time, a time of day, or "3 hours ago", in the visitor's language and time zone. |
| `Number(decimals)`, `Money(currency)`, `Cents()` | A number or an amount, as on a [column](../tables/columns/text.md#formats). |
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
| `number(decimals)`, `money(currency)`, `cents()` | A number or an amount, as on a [column](../tables/columns/text.md#formats). |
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
larakit.TextEntry("user.email").Label("Author's email").Copyable().
	AllowSee(func(ctx context.Context) bool {
		u := auth.User[models.User](ctx)
		return u != nil && u.ID == 1
	})
```

```rust fragment
TextEntry::computed("user.email", |p: &Post| p.user.email.clone())
    .label("Author's email")
    .copyable()
    .allow_see(|request| larakit::user_id(request) == Some("1"))
```
