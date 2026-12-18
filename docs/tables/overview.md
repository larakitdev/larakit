---
title: Tables
description: A resource's table: pages, tabs, columns people can hide, the row buttons, looks and every setting.
---

# Tables

Every resource shows its records in a table. Without any settings it has pages of 25 records, a click on a row that
opens the record, checkboxes for [bulk actions](../actions/overview.md), and on a phone each record becomes a card. This page
covers pages, tabs, the row buttons and how the table looks. [Sorting and searching](sorting-and-searching.md),
[grouping and reordering](grouping.md) and [CSV files](import-export.md) have pages of their own, and so do the
[columns](columns/overview.md) and the [filters](filters/overview.md).

<img alt="The orders table of the demo shop" src="../images/table.png">

## A complete table

This posts table sorts and searches, starts with the newest posts, has tabs for published posts and drafts, can
group its rows by status and downloads as a CSV file.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts is the table of the blog's posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.TextColumn("title").Sortable().Searchable(),
			larakit.TextColumn("user.name").Label("Author").Sortable().Searchable(),
			larakit.TextColumn("status").Badge().Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.TextColumn("views").Number(0).End().Sortable(),
			larakit.TextColumn("published_at").Label("Published").Date().Sortable(),
			larakit.TextColumn("created_at").Label("Created").DateTime().Hidden(),
		).
		DefaultSort("-published_at").
		PerPage(25, 50, 100).
		Tabs(
			larakit.NewTab[models.Post]("all", "All").Default(),
			larakit.NewTab[models.Post]("published", "Published").Icon("check").Color("success").
				Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
					return q.WhereEq("status", "published")
				}),
			larakit.NewTab[models.Post]("drafts", "Drafts").Color("warning").
				Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
					return q.WhereEq("status", "draft")
				}),
		).
		Groups(larakit.GroupBy{Key: "status", Label: "Status", Collapsible: true}).
		Exportable().
		Striped().
		Empty("No posts yet", "Write the first one with New.")
}
```

```rust
// src/admin/posts.rs
use larakit::{GroupBy, Resource, Tab, TextColumn, contains};
use laravel::db;
use laravel::model::Relation;

use crate::models::{Post, User};

/// The table of the blog's posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            TextColumn::make(Post::title).sortable().searchable(),
            TextColumn::computed("user.name", |p: &Post| p.user.name.clone())
                .label("Author")
                .sortable_by(|| {
                    db::table("users")
                        .select([User::name])
                        .filter(User::id.eq(Post::user_id))
                })
                .searchable_by(|text| Post::user.exists_where(contains(User::name, text))),
            TextColumn::make(Post::status)
                .badge()
                .colors([("draft", "warning"), ("published", "success")]),
            TextColumn::make(Post::views).number(0).end().sortable(),
            TextColumn::make(Post::published_at).label("Published").date().sortable(),
            TextColumn::make(Post::created_at).label("Created").date_time().hidden(),
        ])
        .default_sort("-published_at")
        .per_page([25, 50, 100])
        .tabs([
            Tab::new("all", "All").default(),
            Tab::new("published", "Published")
                .icon("check")
                .color("success")
                .query(|q| q.filter(Post::status.eq("published"))),
            Tab::new("drafts", "Drafts")
                .color("warning")
                .query(|q| q.filter(Post::status.eq("draft"))),
        ])
        .groups([GroupBy::new("status", "Status").collapsible(true)])
        .exportable()
        .striped()
        .empty("No posts yet", "Write the first one with New.")
}
```

At `/admin/posts` the table shows the newest posts first, 25 to a page. Above it are the tabs All, Published and
Drafts, each with its count, a search box, and buttons for grouping, the hidden Created column and Export CSV. The
Title, Author, Views and Published headings sort the table. Every choice goes into the address, such as
`/admin/posts?tab=drafts&sort=title`, so the browser's back button and a shared link open the same view.

## Pages

A page has 25 records unless you say otherwise. A list of sizes lets people choose, and the table starts with the
first one. A default size starts with another size from the list. A default size alone, without a list, sets the
size without a choice. A page has from 1 to 500 records.

```go fragment
PerPage(10, 25, 50).DefaultPerPage(25)
```

```rust fragment
.per_page([10, 25, 50]).default_per_page(25)
```

The footer shows the page, the number of records and the size to choose. Its address is `?page=2&perPage=50`.

## Tabs

Tabs sit above the table. Each one narrows the table with a query of its own and shows how many records it holds,
counted with the search and filters that are chosen. The default tab opens first; without one, the first tab does.
A tab's color is a tone: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`,
`orange`, `teal` or `cyan`.

```go fragment
larakit.NewTab[models.Post]("drafts", "Drafts").
	Icon("edit").
	Color("warning").
	Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.WhereEq("status", "draft")
	})
```

```rust fragment
Tab::new("drafts", "Drafts")
    .icon("edit")
    .color("warning")
    .query(|q| q.filter(Post::status.eq("draft")))
```

The address of a tab is `?tab=drafts`. The default tab leaves it out.

## Columns people can hide

A toggleable column can be hidden by each person, with the Columns button above the table. A hidden column does the
same, and starts hidden. The browser remembers each person's choice.

```go fragment
larakit.TextColumn("category.name").Label("Category").Toggleable()
larakit.TextColumn("created_at").Label("Created").DateTime().Hidden()
```

```rust fragment
TextColumn::make(Post::views).toggleable()
TextColumn::make(Post::created_at).label("Created").date_time().hidden()
```

The Columns button only appears when the table has such a column.

## The View and Edit buttons

Each row has an Edit button when the person may change the record, and a View button when the resource is viewable.
You can change how they look. Fields you leave empty keep what the button has.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	ViewButton(larakit.Button{InMenu: true}).
	EditButton(larakit.Button{Label: "Change", Icon: "edit", Color: "primary"})
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .view_button(Button {
        in_menu: true,
        ..Button::default()
    })
    .edit_button(Button {
        label: "Change",
        icon: "edit",
        color: "primary",
        ..Button::default()
    })
```

<!-- go -->
| Field | What it does |
|---|---|
| `Label` | The text. |
| `Icon` | The icon, such as `eye` or `edit`. |
| `Color` | The color of the icon and text, one of the tones above. |
| `Variant` | The style: `solid`, `soft`, `outline`, `ghost` or `link`. |
| `Size` | `xs`, `sm`, `md` or `lg`. |
| `IconOnly` | Shows only the icon, with the label as its tooltip. |
| `NoIcon` | Shows only the label. |
| `InMenu` | Puts the button in the row's ⋮ menu. |

A button can't be both `IconOnly` and `NoIcon`.
<!-- /go -->
<!-- rust -->
| Field | What it does |
|---|---|
| `label` | The text. |
| `icon` | The icon, such as `eye` or `edit`. |
| `color` | The color of the icon and text, one of the tones above. |
| `variant` | The style: `solid`, `soft`, `outline`, `ghost` or `link`. |
| `size` | `xs`, `sm`, `md` or `lg`. |
| `icon_only` | Shows only the icon, with the label as its tooltip. |
| `no_icon` | Shows only the label. |
| `in_menu` | Puts the button in the row's ⋮ menu. |

A button can't be both `icon_only` and `no_icon`.
<!-- /rust -->

Your own buttons for a record are [actions](../actions/overview.md), which can be placed and colored the same way.

## Bulk actions

Each row has a checkbox. Once some are checked, a bar shows the bulk actions. When a whole page is checked, a link
chooses every record that the search and filters find, on every page. A deletable resource has a bulk Delete.
[Actions](../actions/overview.md) shows how to add your own.

## Looks

<!-- go -->
| Method | What it does |
|---|---|
| `Striped()` | Gives every second row a background. |
| `Poll(30 * time.Second)` | Loads the table again every so often, while the browser tab is shown. The smallest interval is one second. |
| `Empty(heading, description)` | What an empty table says. The default is "Nothing found." |
| `TextButtons()` | Writes out the buttons above the table, such as Filters and Columns, which are icons otherwise. |
| `IconActions()` | Shows the buttons of a row as icons only. A button without an icon keeps its text. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `striped()` | Gives every second row a background. |
| `poll(Duration::from_secs(30))` | Loads the table again every so often, while the browser tab is shown. The smallest interval is one second. |
| `empty(heading, description)` | What an empty table says. The default is "Nothing found." |
| `text_buttons()` | Writes out the buttons above the table, such as Filters and Columns, which are icons otherwise. |
| `icon_actions()` | Shows the buttons of a row as icons only. A button without an icon keeps its text. |
<!-- /rust -->

## Phones

On a narrow screen each record becomes a card, with a label and a value on each line. You don't need to set
anything for it.

## Drawing the table yourself

Larakit draws the table with its own React components, and an app can replace them with its own: the whole `table`,
each `cell`, the `filters`, the `pagination`, the `tabs`, the `empty` state and every `badge`. One column's cells can
have a component of their own too. [Layout parts](../styling/layout-parts.md) shows how, and
[Columns](columns/custom.md#cells-of-your-own) covers a column's own component.

## Everything on a table

<!-- go -->
| Method on the resource | Section |
|---|---|
| `DefaultSort(key)` | [Sorting](sorting-and-searching.md#sorting) |
| `PerPage(sizes...)`, `DefaultPerPage(n)` | [Pages](#pages) |
| `Tabs(tabs...)` with `NewTab[T](name, label)` and its `Icon`, `Color`, `Default`, `Query` | [Tabs](#tabs) |
| `Groups(groups...)`, `DefaultGroup(key, dir)` | [Grouping rows](grouping.md#grouping-rows) |
| `Reorderable(column)` | [Reordering rows](grouping.md#reordering-rows) |
| `Exportable()`, `Importable(columns, fn)` | [CSV export and import](import-export.md) |
| `ViewButton(b)`, `EditButton(b)` | [The View and Edit buttons](#the-view-and-edit-buttons) |
| `Striped()`, `Poll(d)`, `Empty(heading, text)`, `TextButtons()`, `IconActions()` | [Looks](#looks) |
| `Sortable()`, `Searchable()`, `Toggleable()`, `Hidden()` on a column | [Columns](columns/overview.md) |
<!-- /go -->
<!-- rust -->
| Method on the resource | Section |
|---|---|
| `default_sort(key)` | [Sorting](sorting-and-searching.md#sorting) |
| `per_page(sizes)`, `default_per_page(n)` | [Pages](#pages) |
| `tabs(tabs)` with `Tab::new(name, label)` and its `icon`, `color`, `default`, `query` | [Tabs](#tabs) |
| `groups(groups)`, `default_group(key, dir)` | [Grouping rows](grouping.md#grouping-rows) |
| `reorderable(column)`, `reorderable_with(column, save)` | [Reordering rows](grouping.md#reordering-rows) |
| `exportable()`, `importable(columns, save)` | [CSV export and import](import-export.md) |
| `view_button(b)`, `edit_button(b)` | [The View and Edit buttons](#the-view-and-edit-buttons) |
| `striped()`, `poll(d)`, `empty(heading, text)`, `text_buttons()`, `icon_actions()` | [Looks](#looks) |
| `sortable`, `sortable_by`, `searchable`, `searchable_by`, `toggleable`, `hidden` on a column | [Columns](columns/overview.md) |
<!-- /rust -->
