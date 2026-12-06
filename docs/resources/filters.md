---
title: Filters
description: Let people narrow a table down with selects, dates, yes or no, toggles and filters of your own.
---

# Filters

Filters narrow a resource's [table](tables.md) down to some records, such as the drafts of one author. Add them when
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
			larakit.Text("title", "Title").Searchable(),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("views", "Views").Number(0).End(),
			larakit.Text("published_at", "Published").Date(),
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
    Choice, Resource, badge, date_filter, empty_filter, select_filter, select_filter_from, text,
    toggle_filter, yes_no_filter,
};

use crate::models::{Post, User};

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("views", "Views", |p: &Post| p.views).number(0).end(),
            text("published_at", "Published", |p: &Post| {
                p.published_at.map(|t| t.to_string())
            })
            .date(),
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

## Kinds of filters

<!-- go -->
| Filter | Keeps the records |
| --- | --- |
| `SelectFilter[T](name, label, choices...)` | whose column has a chosen value. |
| `SelectFilterFrom[T, R](name, label, column, query)` | that belong to a chosen record of another model, such as an author. |
| `DateFilter[T](name, label)` | whose column is between two days. |
| `YesNoFilter[T](name, label)` | whose true-or-false column is true, or false. |
| `EmptyFilter[T](name, label)` | whose column has a value, or the ones without. |
| `ToggleFilter[T](name, label, query)` | that your query chooses, while the checkbox is on. |
| `SelectFilter(...).Query(query)` | that your query chooses for the chosen values. |
<!-- /go -->
<!-- rust -->
| Filter | Keeps the records |
| --- | --- |
| `select_filter(name, label, column, choices)` | whose column has a chosen value. |
| `select_filter_from(name, label, column, query, shown)` | that belong to a chosen record of another model, such as an author. |
| `date_filter(name, label, column)` | whose column is between two days. |
| `yes_no_filter(name, label, yes, no)` | for which the "yes" condition holds, or the "no" one. |
| `empty_filter(name, label, column)` | whose column has a value, or the ones without. |
| `toggle_filter(name, label, condition)` | that your condition chooses, while the checkbox is on. |
| `custom_filter(name, label, choices, condition)` | that your condition chooses for the chosen values. |
<!-- /rust -->

### Select

A select filter keeps the records whose column has one of the chosen values. A value that isn't one of the choices
is refused.

<!-- go -->
The filter's name is the column, which must hold text or a whole number.
<!-- /go -->
<!-- rust -->
The column comes after the label, so the name is free.
<!-- /rust -->

A choice can also have a group heading and a description, and it can be disabled. [Selects and
relations](selects-and-relations.md) covers choices.

### A record of another model

A select of another model's records keeps the records that belong to the chosen one, such as the posts of one
author. Its choices come from the server, which searches them as people type, so it suits long lists.

<!-- go -->
The filter's name is the column that holds the other record's key, here `user_id`, and `"name"` is the column of the
user that people see. The last argument narrows the records people can choose from; `nil` offers all of them:

```go fragment
larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name",
	func(_ context.Context, q *model.Builder[models.User]) *model.Builder[models.User] {
		return q.WhereNotNull("team_id")
	})
```
<!-- /go -->
<!-- rust -->
`Post::user_id` is the column that holds the other record's key, and `User::name` is the column of the user that
people see. The query decides which records people can choose from. To offer only some, narrow it:

```rust fragment
select_filter_from(
    "user_id",
    "Author",
    Post::user_id,
    || User::query().filter(User::team_id.expr().is_not_null()),
    User::name,
)
```
<!-- /rust -->

### Dates

A date filter keeps the records whose column is between two days, both included. Either day may be left out, to
keep everything from a day on or up to a day. Days start at midnight UTC. The column holds a moment in time, and
it may be empty.

### Yes or no

A yes-or-no filter is a select with the options "Yes" and "No". Its labels rename them.

<!-- go -->
`YesNoFilter` reads a column that holds `true` or `false`. `EmptyFilter` asks whether a column has a value: "Yes"
keeps the records where it isn't null, "No" the ones where it is.
<!-- /go -->
<!-- rust -->
`yes_no_filter` takes a condition for "yes" and one for "no", so it can ask anything. `empty_filter` asks whether a
column has a value: "Yes" keeps the records where it isn't null, "No" the ones where it is.
<!-- /rust -->

### Toggle

A toggle is a checkbox. While it is on, it keeps the records that your query chooses.

<!-- go -->
The query gets the request's context, so it can depend on who is signed in. This one keeps the posts of whoever looks
at the table:

```go fragment
larakit.ToggleFilter[models.Post]("mine", "Only mine",
	func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		var id int64
		if u := auth.User[models.User](ctx); u != nil {
			id = u.ID
		}
		return q.WhereEq("user_id", id)
	})
```
<!-- /go -->
<!-- rust -->
The condition gets no request, so it is the same for everyone. For records that depend on who is signed in, narrow
the resource's [query](overview.md#which-records-the-screen-reaches) or use a [tab](tables.md#tabs).
<!-- /rust -->

### Filters of your own

<!-- go -->
To decide yourself which records the chosen values keep, give a select filter a `Query`. Its name is then free: it
doesn't need to be a column.

```go fragment
larakit.SelectFilter[models.Post]("reach", "Reach",
	larakit.Choice{Value: "small", Label: "Under 100 views"},
	larakit.Choice{Value: "large", Label: "100 views or more"},
).Query(func(_ context.Context, q *model.Builder[models.Post], values []string) *model.Builder[models.Post] {
	if values[0] == "small" {
		return q.Where("views", "<", 100)
	}
	return q.Where("views", ">=", 100)
})
```
<!-- /go -->
<!-- rust -->
To decide yourself which records the chosen values keep, use `custom_filter`. It takes the choices and a function
that turns the chosen values into a condition.

```rust fragment
custom_filter(
    "reach",
    "Reach",
    [
        Choice::new("small", "Under 100 views"),
        Choice::new("large", "100 views or more"),
    ],
    |values| {
        if values[0] == "small" {
            Post::views.lt(100)
        } else {
            Post::views.ge(100)
        }
    },
)
```
<!-- /rust -->

`values` holds the chosen values: one, or several when the filter takes several. It is never empty, and Larakit has
already checked that each value is one of the choices.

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
a function that sets one, and Larakit's own control for each filter. [Layout parts](../panel/parts.md) shows how.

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
[dashboard](../dashboards.md) gives the address after the panel's path, as in `posts?filter.status=draft`.
[Tables](tables.md#addresses) shows the rest of the address.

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
