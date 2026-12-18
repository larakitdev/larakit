---
title: Text columns
description: Formats for money, numbers and dates, text around the value, icons and alignment.
---

# Text columns

A text column shows the value as text. These methods format it and put text or an icon around it.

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
larakit.TextColumn("total").Money("EUR").Cents().End()
```

```rust fragment
TextColumn::make(Order::total).money("EUR").cents().end()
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
larakit.TextColumn("id").Label("ID").Prefix("#").Copyable()
larakit.TextColumn("status").Tooltip("Drafts are only seen in the panel")
```

```rust fragment
TextColumn::make(Post::id).label("ID").prefix("#").copyable()
TextColumn::make(Post::status).tooltip("Drafts are only seen in the panel")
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

A click on a copyable value copies it and doesn't open the record. [Navigation](../../configuration/navigation.md) lists the
icons, and [Tables](../overview.md#columns-people-can-hide) covers the columns people can hide.
