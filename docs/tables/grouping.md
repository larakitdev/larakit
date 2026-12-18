---
title: Grouping and reordering
description: Group a table's rows, and let people drag them into a new order.
---

# Grouping and reordering

Rows can be grouped below headings, and a reorderable table lets people put them in an order of their own.

## Grouping rows

Groups let people group the rows by a column, with a heading for each value. A collapsible group can be folded. A
default group opens the table already grouped, in the direction `"asc"` or `"desc"`.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Groups(
		larakit.GroupBy{Key: "status", Label: "Status", Collapsible: true},
		larakit.GroupBy{Key: "user.name", Label: "Author"},
	).
	DefaultGroup("status", "asc")
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .groups([
        GroupBy::new("status", "Status").collapsible(true),
        GroupBy::new("user.name", "Author"),
    ])
    .default_group("status", "asc")
```

The rows are sorted by the group first, so the rows of a group stay together. The address is
`?group=status&groupDir=desc`.

## Reordering rows

A reorderable table has a Reorder button. While it is on, people drag the rows into a new order, and Larakit writes
1, 2, 3 and so on into an integer column of the model, in one transaction. Sort the table by that column so it shows
the order.

<!-- go -->
```go
// admin/categories.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Categories are the blog's categories, in the order people drag them into.
func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Icon("folder").
		Columns(
			larakit.TextColumn("name").Searchable(),
			larakit.TextColumn("slug"),
			larakit.TextColumn("sort").Label("Order").Sortable(),
		).
		DefaultSort("sort").
		PerPage(500).
		Reorderable("sort")
}
```
<!-- /go -->
<!-- rust -->
```rust
// src/admin/categories.rs
use larakit::{Resource, TextColumn};

use crate::models::Category;

/// The blog's categories, in the order people drag them into.
pub fn resource() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .icon("folder")
        .columns([
            TextColumn::make(Category::name).searchable(),
            TextColumn::make(Category::slug),
            TextColumn::make(Category::sort).label("Order").sortable(),
        ])
        .default_sort("sort")
        .per_page([500])
        .reorderable(Category::sort)
}
```

To write the order yourself, `reorderable_with` takes the column and an async function that gets the records' keys
in their new order.
<!-- /rust -->

Reordering numbers the rows of the page it shows, starting at 1, so keep every record on one page, as the example
does with a page of 500. It needs the screen's `update` permission and the rule for changing each record that moves.
