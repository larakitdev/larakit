---
title: Tables
description: Sorting, search, pages, tabs, grouping, reordering, CSV export and import, and the other settings of a resource's table.
---

# Tables

Every resource shows its records in a table. Without any settings it has pages of 25 records, a click on a row that
opens the record, checkboxes for [bulk actions](actions.md), and on a phone each record becomes a card. This page
covers what you can change: sorting, search, pages, tabs, grouping, reordering, CSV files and how the table looks.
The [columns](columns.md) and the [filters](filters.md) have pages of their own.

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
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author").Sortable().Searchable(),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("views", "Views").Number(0).End().Sortable(),
			larakit.Text("published_at", "Published").Date().Sortable(),
			larakit.Text("created_at", "Created").DateTime().Hidden(),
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
use larakit::{GroupBy, Resource, Tab, badge, contains, text};
use laravel::db;
use laravel::model::Relation;

use crate::models::{Post, User};

/// The table of the blog's posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone())
                .sortable_by(|| {
                    db::table("users")
                        .select([User::name])
                        .filter(User::id.eq(Post::user_id))
                })
                .searchable_by(|text| Post::user.exists_where(contains(User::name, text))),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("views", "Views", |p: &Post| p.views)
                .number(0)
                .end()
                .sortable(Post::views),
            text("published_at", "Published", |p: &Post| {
                p.published_at.map(|t| t.to_string())
            })
            .date()
            .sortable(Post::published_at),
            text("created_at", "Created", |p: &Post| p.created_at.to_string())
                .date_time()
                .hidden(),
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

## Sorting

A sortable column has a button in its heading. A click sorts by it, a second click turns the order around.

<!-- go -->
`Sortable` sorts by the column's key. A key such as `user.name` sorts by the related value, as long as each step
is a `belongs_to` relationship.

```go fragment
larakit.Text("title", "Title").Sortable()
larakit.Text("user.name", "Author").Sortable()
```
<!-- /go -->
<!-- rust -->
`sortable` takes the model's column, so the compiler checks that it exists. For a related value, `sortable_by`
takes a query that selects that one value for the current row.

```rust fragment
text("title", "Title", |p: &Post| p.title.clone()).sortable(Post::title)
text("user.name", "Author", |p: &Post| p.user.name.clone()).sortable_by(|| {
    db::table("users")
        .select([User::name])
        .filter(User::id.eq(Post::user_id))
})
```
<!-- /rust -->

The table opens in the default sort: the key of a sortable column, with `-` in front for descending. Without one,
the records come in the order of their key.

```go fragment
DefaultSort("-published_at")
```

```rust fragment
.default_sort("-published_at")
```

Records with the same value keep a stable order, so no record shows up on two pages.

## Searching

A search box appears above the table as soon as one column is searchable. It finds the records in which any
searchable column contains what was typed, ignoring case.

<!-- go -->
`Searchable` searches the column's key, which must hold text. Related values such as `user.name` work through
`belongs_to` relationships.

```go fragment
larakit.Text("title", "Title").Searchable()
larakit.Text("user.name", "Author").Searchable()
```
<!-- /go -->
<!-- rust -->
`searchable` takes a text column of the model. `searchable_by` takes a condition of your own, such as one on a
related row. `larakit::contains` is the condition that a text column contains the text, ignoring case.

```rust fragment
text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title)
text("user.name", "Author", |p: &Post| p.user.name.clone())
    .searchable_by(|text| Post::user.exists_where(contains(User::name, text)))
```

`exists_where` comes from the `laravel::model::Relation` trait, and `db::table` from `laravel::db`.
<!-- /rust -->

Search reads every row. [Large tables](../performance.md) explains how to keep it fast with many records. To search
the records of every screen at once, see [global search](overview.md#global-search).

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
larakit.Text("category.name", "Category").Toggleable()
larakit.Text("created_at", "Created").DateTime().Hidden()
```

```rust fragment
text("views", "Views", |p: &Post| p.views).toggleable()
text("created_at", "Created", |p: &Post| p.created_at.to_string())
    .date_time()
    .hidden()
```

The Columns button only appears when the table has such a column.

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
			larakit.Text("name", "Name").Searchable(),
			larakit.Text("slug", "Slug"),
			larakit.Text("sort", "Order").Sortable(),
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
use larakit::{Resource, text};

use crate::models::Category;

/// The blog's categories, in the order people drag them into.
pub fn resource() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .icon("folder")
        .columns([
            text("name", "Name", |c: &Category| c.name.clone()).searchable(Category::name),
            text("slug", "Slug", |c: &Category| c.slug.clone()),
            text("sort", "Order", |c: &Category| c.sort).sortable(Category::sort),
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

## CSV export and import

An exportable table has an **Export CSV** button. It downloads every record the table finds, with its tab, search,
filters and sort, one line per record and one column per table column. When rows are checked, the bulk bar has
Export CSV too, for just those. The file starts with a byte-order mark so spreadsheet programs read accents
correctly, and a value that starts with `=`, `+`, `-` or `@` gets a `'` in front, so a spreadsheet doesn't run it as
a formula.

An importable table has an **Import CSV** button. People choose a file of up to 10 MB and 5,000 rows. Its first line
names the columns, by key or by label. Your function gets each row as a map from key to text and saves it; an error
it returns is shown next to the row's number, and the other rows are still imported.

```go
// admin/categories.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Categories can be downloaded and uploaded as CSV files.
func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Columns(
			larakit.Text("name", "Name").Sortable().Searchable(),
			larakit.Text("slug", "Slug"),
		).
		Exportable().
		Importable([]larakit.ImportColumn{
			{Key: "name", Label: "Name", Required: true},
			{Key: "slug", Label: "Slug", Required: true},
		}, func(ctx context.Context, row map[string]string) error {
			return model.Create(ctx, &models.Category{Name: row["name"], Slug: row["slug"]})
		})
}
```

```rust
// src/admin/categories.rs
use larakit::{ImportColumn, Resource, text};
use laravel::model::create;

use crate::models::Category;

/// Categories can be downloaded and uploaded as CSV files.
pub fn resource() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .columns([
            text("name", "Name", |c: &Category| c.name.clone())
                .sortable(Category::name)
                .searchable(Category::name),
            text("slug", "Slug", |c: &Category| c.slug.clone()),
        ])
        .exportable()
        .importable(
            [
                ImportColumn::new("name", "Name").required(),
                ImportColumn::new("slug", "Slug").required(),
            ],
            |row| async move {
                create!(Category {
                    name: row.get("name").cloned().unwrap_or_default(),
                    slug: row.get("slug").cloned().unwrap_or_default(),
                    sort: 0,
                })
                .await?;
                Ok(())
            },
        )
}
```

A file without a required column is refused before any row is read. Export needs the screen's `view` permission and
keeps to its [query](overview.md#which-records-the-screen-reaches). Import needs the `create` permission and the
rule for creating.

## Opening a record

A click on a row opens the record: its [view page](overview.md#the-view-page) if the resource is viewable, otherwise
its form if the person may change it. A click on a button, a link or a copyable value does its own thing instead,
and so does selecting text.

The record opens at its own address, such as `/admin/posts/7/edit`. Where it opens, in a dialog, a drawer or on a
page of its own, is a setting of the panel. See [Themes and layout](../panel/themes-and-layout.md).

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

Your own buttons for a record are [actions](actions.md), which can be placed and colored the same way.

## Bulk actions

Each row has a checkbox. Once some are checked, a bar shows the bulk actions. When a whole page is checked, a link
chooses every record that the search and filters find, on every page. A deletable resource has a bulk Delete.
[Actions](actions.md) shows how to add your own.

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
have a component of their own too. [Layout parts](../panel/parts.md) shows how, and
[Columns](columns.md#cells-of-your-own) covers a column's own component.

## Addresses

The table's state is in its address, so a link can open it already narrowed down:

```text
/admin/posts?tab=published&search=release&sort=-published_at&filter.status=draft&page=2&perPage=50&group=status&groupDir=desc
```

| Parameter | What it chooses |
|---|---|
| `search` | The text in the search box. |
| `sort` | A sortable column's key, with `-` in front for descending. |
| `tab` | A tab's name. |
| `page`, `perPage` | The page, and its size from the sizes the table offers. |
| `group`, `groupDir` | A group's key, and `asc` or `desc`. |
| `filter.<name>` | A filter's value. [Filters](filters.md#addresses) shows how each kind is written. |

A link on a [dashboard](../dashboards.md) gives the address after the panel's path, as in
`posts?filter.status=draft`. An unknown tab, filter or value is refused, and a sort by a column that can't be sorted
is left out.

## Everything on a table

<!-- go -->
| Method on the resource | Section |
|---|---|
| `DefaultSort(key)` | [Sorting](#sorting) |
| `PerPage(sizes...)`, `DefaultPerPage(n)` | [Pages](#pages) |
| `Tabs(tabs...)` with `NewTab[T](name, label)` and its `Icon`, `Color`, `Default`, `Query` | [Tabs](#tabs) |
| `Groups(groups...)`, `DefaultGroup(key, dir)` | [Grouping rows](#grouping-rows) |
| `Reorderable(column)` | [Reordering rows](#reordering-rows) |
| `Exportable()`, `Importable(columns, fn)` | [CSV export and import](#csv-export-and-import) |
| `ViewButton(b)`, `EditButton(b)` | [The View and Edit buttons](#the-view-and-edit-buttons) |
| `Striped()`, `Poll(d)`, `Empty(heading, text)`, `TextButtons()`, `IconActions()` | [Looks](#looks) |
| `Sortable()`, `Searchable()`, `Toggleable()`, `Hidden()` on a column | [Columns](columns.md) |
<!-- /go -->
<!-- rust -->
| Method on the resource | Section |
|---|---|
| `default_sort(key)` | [Sorting](#sorting) |
| `per_page(sizes)`, `default_per_page(n)` | [Pages](#pages) |
| `tabs(tabs)` with `Tab::new(name, label)` and its `icon`, `color`, `default`, `query` | [Tabs](#tabs) |
| `groups(groups)`, `default_group(key, dir)` | [Grouping rows](#grouping-rows) |
| `reorderable(column)`, `reorderable_with(column, save)` | [Reordering rows](#reordering-rows) |
| `exportable()`, `importable(columns, save)` | [CSV export and import](#csv-export-and-import) |
| `view_button(b)`, `edit_button(b)` | [The View and Edit buttons](#the-view-and-edit-buttons) |
| `striped()`, `poll(d)`, `empty(heading, text)`, `text_buttons()`, `icon_actions()` | [Looks](#looks) |
| `sortable`, `sortable_by`, `searchable`, `searchable_by`, `toggleable`, `hidden` on a column | [Columns](columns.md) |
<!-- /rust -->
