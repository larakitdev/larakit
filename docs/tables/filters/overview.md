---
title: Filters
description: Let people narrow a table down with selects, dates, yes or no, toggles and filters of your own.
---

# Filters

Filters narrow a resource's [table](../overview.md) down to some records, such as the drafts of one author. Add them when
people look for records by what they are rather than by a word: a status, an author, a date range. They sit behind
the Filters button above the table, the chosen ones show as chips that remove them with a click, and each one is part
of the table's address, so a link can open the table already filtered.

## A complete example

This posts screen has a filter of each common kind.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts is the screen of the blog's posts, at /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.TextColumn("title").Searchable(),
			larakit.TextColumn("user.name").Label("Author"),
			larakit.TextColumn("status").Badge().Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.TextColumn("views").Number(0).End(),
			larakit.TextColumn("published_at").Label("Published").Date(),
		).
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Multiple(),
			larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name", nil),
			larakit.DateFilter[models.Post]("published_at", "Published"),
			larakit.YesNoFilter[models.Post]("featured", "Featured"),
			larakit.EmptyFilter[models.Post]("category_id", "Category").Labels("With a category", "Without"),
			larakit.ToggleFilter[models.Post]("popular", "Popular",
				func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
					return q.Where("views", ">=", 1000)
				}),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{
    Choice, Resource, TextColumn, date_filter, empty_filter, select_filter, select_filter_from,
    toggle_filter, yes_no_filter,
};

use crate::models::{Post, User};

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            TextColumn::make(Post::title).searchable(),
            TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author"),
            TextColumn::make(Post::status)
                .badge()
                .colors([("draft", "warning"), ("published", "success")]),
            TextColumn::make(Post::views).number(0).end(),
            TextColumn::make(Post::published_at).label("Published").date(),
        ])
        .filters([
            select_filter(
                "status",
                "Status",
                Post::status,
                [
                    Choice::new("draft", "Draft"),
                    Choice::new("published", "Published"),
                ],
            )
            .multiple(),
            select_filter_from("user_id", "Author", Post::user_id, User::query, User::name),
            date_filter("published_at", "Published", Post::published_at),
            yes_no_filter(
                "featured",
                "Featured",
                || Post::featured.eq(true),
                || Post::featured.eq(false),
            ),
            empty_filter("category_id", "Category", Post::category_id)
                .labels("With a category", "Without"),
            toggle_filter("popular", "Popular", || Post::views.ge(1000)),
        ])
}
```

At `/admin/posts` the Filters button opens a panel with six controls: a select of statuses where several can be
chosen, an author select that searches the users as you type, two date boxes, two yes-or-no selects and a
checkbox. Choosing drafts by one author changes the address to
`/admin/posts?filter.status=draft&filter.user_id=7`, and two chips above the table show what is chosen.

Each filter has a name and a label. The name is unique in the resource, since it is the filter's name in the
address. Filters work together: a record must pass all of them, and the search and the tab as well.

## Several values and defaults

A select filter can take several values; a record then needs one of them. It can also have a search box, use the
browser's own select, and show a placeholder while nothing is chosen. A default is chosen when the table opens:
one value, a list of them for a filter that takes several, or `"on"` for a toggle. People can still clear a default,
and an address that names the filter takes its place.

```go fragment
larakit.SelectFilter[models.Post]("status", "Status",
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
).Multiple().Default([]string{"draft"})
```

```rust fragment
select_filter(
    "status",
    "Status",
    Post::status,
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
)
.multiple()
.default_value(["draft"])
```

Only a select filter takes several values, a search box, the browser's select or a placeholder, and the browser's
select can't search or take several values. The panel refuses to start when a filter asks for what it can't do.

<!-- go -->
### A name that isn't the column

A filter's name is also the column it compares. `Column` names another column, so the address can stay short. It
works for the filters that compare a column: select, a record of another model, dates, yes or no, and has a value.

```go fragment
larakit.SelectFilterFrom[models.Post, models.Category]("category", "Category", "name", nil).Column("category_id")
```
<!-- /go -->

## Where the filters show

The filters open in a popover under the Filters button. They can also sit in a bar above the table, or open in a
dialog. Each change reloads the table at once; with deferred filters people choose several, then click Apply.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	FiltersLayout("above").
	DeferFilters()
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .filters_layout("above")
    .defer_filters()
```

| Layout | Where the filters are |
| --- | --- |
| `popover` | In a popover under the Filters button. The default. |
| `above` | In a bar above the table, which the Filters button shows and hides. |
| `modal` | In a dialog. |

To draw the filters with a component of your app, replace the `filters` part. It gets the filters, the chosen values,
a function that sets one, and Larakit's own control for each filter. [Layout parts](../../styling/layout-parts.md) shows how.

## Addresses

A filter is written in the table's address as `filter.` and its name. A dashboard or a link of your own can open a
table already filtered this way:

| Filter | In the address |
|---|---|
| A select | `/admin/posts?filter.status=draft` |
| Several values | `/admin/posts?filter.status=draft&filter.status=published` |
| A record of another model | `/admin/posts?filter.user_id=7` |
| Dates | `/admin/posts?filter.published_at=2026-01-01&filter.published_at=2026-01-31` |
| From a day on | `/admin/posts?filter.published_at=2026-01-01&filter.published_at=` |
| Yes or no | `/admin/posts?filter.featured=yes` |
| A toggle | `/admin/posts?filter.popular=on` |

A date filter always takes two values, the first and the last day, and either may be empty. A link on a
[dashboard](../../widgets/overview.md) gives the address after the panel's path, as in `posts?filter.status=draft`.
[Tables](../sorting-and-searching.md#addresses) shows the rest of the address.

The server checks every filter it is given: a name that isn't a filter, a value that isn't one of the choices, too
many values or a day that isn't one are refused.

## Everything on a filter

<!-- go -->
| Method | What it does |
| --- | --- |
| `Multiple()` | Lets people choose several values. A record needs one of them. |
| `Searchable()` | Puts a search box in the select. |
| `Native()` | Uses the browser's own select. |
| `Placeholder(text)` | Text shown while nothing is chosen. |
| `Labels(yes, no)` | Renames the two options of a yes-or-no or has-a-value filter. |
| `Default(value)` | Chosen when the table opens. |
| `Column(column)` | The column to compare, when it isn't the filter's name. |
| `Query(query)` | Your own query for the chosen values. |
| `Filters(filters...)` on the resource | The resource's filters. |
| `FiltersLayout(layout)`, `DeferFilters()` on the resource | [Where the filters show](#where-the-filters-show). |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `multiple()` | Lets people choose several values. A record needs one of them. |
| `searchable()` | Puts a search box in the select. |
| `native()` | Uses the browser's own select. |
| `placeholder(text)` | Text shown while nothing is chosen. |
| `labels(yes, no)` | Renames the two options of a yes-or-no or has-a-value filter. |
| `default_value(value)` | Chosen when the table opens. |
| `filters(filters)` on the resource | The resource's filters. |
| `filters_layout(layout)`, `defer_filters()` on the resource | [Where the filters show](#where-the-filters-show). |
<!-- /rust -->
