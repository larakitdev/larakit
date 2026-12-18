---
title: Repeater
description: A list of items, each with fields of its own, such as the lines of an order.
---

# Repeater

A repeater edits a list of items, each with fields of its own, such as the lines of an order. The items are cards
below each other, or the rows of a small table.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Table()` | Shows the items as the rows of a table instead of cards. |
| `ItemLabel(key)` | Uses the value of a field as the heading of each card. |
| `Collapsible()`, `Collapsed()` | Lets people close the cards, or closes them at first. |
| `Cloneable()` | Lets people copy an item. |
| `Reorderable()` | Lets people drag the items into another order. |
| `AddLabel(s)` | The label of the button that adds an item. |
| `MinItems(n)`, `MaxItems(n)` | The fewest and most items. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `table()` | Shows the items as the rows of a table instead of cards. |
| `item_label(key)` | Uses the value of a field as the heading of each card. |
| `collapsible()`, `collapsed()` | Lets people close the cards, or closes them at first. |
| `cloneable()` | Lets people copy an item. |
| `reorderable()` | Lets people drag the items into another order. |
| `add_label(s)` | The label of the button that adds an item. |
| `min_items(n)`, `max_items(n)` | The fewest and most items. |
<!-- /rust -->

```go fragment
larakit.Repeater("items", "",
	larakit.TextInput("sku").Label("SKU").Required(),
	larakit.TextInput("quantity").Integer().Min(1).Required(),
).Table().Reorderable().AddLabel("Add item").MinItems(1).MaxItems(50),
```

```rust fragment
Repeater::make(Invoice::items, [
    TextInput::keyed("sku").label("SKU").required(),
    TextInput::keyed("quantity").integer().min(1).required(),
])
.table()
.reorderable()
.add_label("Add item")
.min_items(1)
.max_items(50),
```

The value is a list of objects, one for each item, so the column is a JSON column and the input holds a list. When
your rules refuse a field of an item, the error shows under that field of that item. See [validation
errors](../validation.md).

A repeater can't hold another repeater or a file field.
