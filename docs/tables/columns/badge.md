---
title: Badge columns
description: A badge for each value, with a color and a label.
---

# Badge columns

A badge column's colors give each value a tone: `gray`, `primary`, `info`, `success`, `warning`, `danger`,
`indigo`, `purple`, `rose`, `orange`, `teal` or `cyan`. Its labels set the text it shows for each value. A value
without a color keeps the plain badge look, and a value without a label shows itself.

```go fragment
larakit.TextColumn("status").Badge().
	Colors(map[string]string{"new": "info", "paid": "success", "cancelled": "danger"}).
	Labels(map[string]string{"new": "New", "paid": "Paid", "cancelled": "Cancelled"})
```

```rust fragment
TextColumn::make(Order::status)
    .badge()
    .colors([("new", "info"), ("paid", "success"), ("cancelled", "danger")])
    .labels([("new", "New"), ("paid", "Paid"), ("cancelled", "Cancelled")])
```

When the form or a filter has a select with the same key, the badge already shows the labels of its options, so you
often don't need labels. Only badges have colors and labels.
