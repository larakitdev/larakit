---
title: Resources
description: A resource is one screen for one model, with a table, a form and the rules for who may do what.
---

# Resources

A resource is a screen of the panel for one model, such as the posts of a blog. You need one for every kind of
record that people manage in the panel. A resource gives you:

- an entry in the panel's menu,
- a table of the records, with search, sorting, filters and pages,
- a form to create and change records, if you give it one,
- a Delete button, a view page and actions, if you ask for them,
- rules that decide who may see, create, change and delete, checked on the server for every request.

This page covers the resource itself. The table, its columns and its filters each have a page of their own:
[Tables](tables.md), [Columns](columns.md) and [Filters](filters.md).

## A complete resource

This file is the posts screen of a blog. It lists the posts, lets people search, sort and filter them, and has a
form to write and change a post.

<!-- go -->
```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts is the screen of the blog's posts, at /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Group("Blog").
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author").Sortable(),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("published_at", "Published").Date().Sortable(),
		).
		DefaultSort("-published_at").
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			),
		).
		Form(func(in models.PostInput, p *models.Post) {
			p.Title, p.Slug, p.Body = in.Title, in.Slug, in.Body
			p.Status, p.UserID = in.Status, in.UserID
		},
			larakit.TextInput("title", "Title").Required(),
			larakit.TextInput("slug", "Slug"),
			larakit.Textarea("body", "Body"),
			larakit.Select("status", "Status", "draft", "published").Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
		).
		Deletable()
}
```

A column's key is the model's column in snake case, and `user.name` follows the post's `User` relationship. Larakit
checks every key against the model when the application starts, and loads the relationships the columns name.
`Form` validates what the form sends with the rules of `models.PostInput`, and the function copies it to the post.
<!-- /go -->

<!-- rust -->
```rust
// src/admin/posts.rs
use larakit::{
    Choice, Resource, badge, select, select_filter, select_from, text, text_input, textarea,
};
use laravel::model::{create, update};

use crate::models::{Post, PostInput, User};

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .group("Blog")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("published_at", "Published", |p: &Post| {
                p.published_at.map(|t| t.to_string())
            })
            .date()
            .sortable(Post::published_at),
        ])
        .default_sort("-published_at")
        .filters([select_filter(
            "status",
            "Status",
            Post::status,
            [
                Choice::new("draft", "Draft"),
                Choice::new("published", "Published"),
            ],
        )])
        .form(
            [
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                text_input("slug", "Slug", |p: &Post| p.slug.clone()),
                textarea("body", "Body", |p: &Post| p.body.clone()),
                select("status", "Status", &["draft", "published"], |p: &Post| {
                    p.status.clone()
                })
                .required(),
                select_from("user_id", "Author", User::query, User::name, |p: &Post| {
                    p.user_id
                })
                .required(),
            ],
            |input: PostInput| async move {
                let post = create!(Post {
                    user_id: input.user_id,
                    title: input.title,
                    slug: input.slug,
                    body: input.body,
                    status: input.status,
                    featured: false,
                    views: 0,
                    rating: 0,
                    cover: String::new(),
                })
                .await?;
                Ok(post)
            },
            |mut post: Post, input: PostInput| async move {
                update!(post {
                    user_id: input.user_id,
                    title: input.title,
                    slug: input.slug,
                    body: input.body,
                    status: input.status
                })
                .await?;
                Ok(post)
            },
        )
        .deletable(Post::delete)
}
```

Each column reads its value with a function. The query given to `Resource::new` starts every read of the screen and
loads the relationships the columns show, here with `.with(Post::user)`. `.form(...)` validates what the form sends
as a `PostInput`, then runs the first function to create a post or the second to change one.
<!-- /rust -->

Once the screen is in the panel (next section), this is what people see:

- **Posts** in the menu, under the heading **Blog**. It opens `/admin/posts`.
- A table with the newest posts first. A search box finds posts by title, the Title, Author and Published headings
  sort the table, and the Filters button chooses drafts or published posts.
- A **New** button. It opens the form at `/admin/posts/create`, in a dialog over the table.
- A click on a row opens the post's form at `/admin/posts/7/edit`. **Delete** in the row's menu, and in the bar that
  shows once rows are checked, deletes after asking.

## Add it to the panel

A resource does nothing until the panel has it. Add it to the panel's screens:

```go fragment
// admin/admin.go, in Panel()
Screens: []larakit.Screen{Posts()},
```

```rust fragment
// src/admin.rs
mod posts;

// In panel(), after Panel::new(...):
    .screen(posts::resource())
```

The menu lists the screens in this order, the screens without a [group](#icon-and-group) first. When the
application starts, the panel checks every resource and stops with a message if something is wrong, such as a
column the model doesn't have or a default sort on a column that can't be sorted.
[Configuration](../panel/configuration.md) covers the rest of the panel.

`npx larakit make resource` writes a first file for a model and adds it to the panel:

```bash
npx larakit make resource Post
```

<!-- go -->
It writes `admin/post.go` with an ID and a Name column. Change the columns to the model's own.
<!-- /go -->
<!-- rust -->
It writes `src/admin/post.rs` with an ID column. Change the columns to the model's own.
<!-- /rust -->

## Names and addresses

The first argument is the resource's name. It is the screen's address, so `posts` lives at `/admin/posts`. A name
holds lowercase letters, digits and dashes, and no two screens or pages of a panel share one. The second argument
is the label, which the menu and the page heading show.

Every screen has these addresses, here with the panel at `/admin`:

| Address | What it shows |
|---|---|
| `/admin/posts` | The table |
| `/admin/posts/create` | The table with the form for a new record over it |
| `/admin/posts/7/edit` | The table with the form of record 7 over it |
| `/admin/posts/7` | Record 7, read only, when the resource has a [view page](#the-view-page); otherwise it goes to `/admin/posts/7/edit` |
| `/admin/posts/7/history` | A [page of the record](#pages-of-a-record) named `history` |

The table's address also holds its search, sort, tab, page and filters, such as
`/admin/posts?search=release&filter.status=draft`. [Tables](tables.md#addresses) lists them.

## Icon and group

The icon is the screen's picture in the menu, and the group puts the screen below a heading. Screens with the same
group are listed together under it, in the order of the panel's screens.

```go fragment
larakit.For[models.Post]("posts", "Posts").Icon("file").Group("Blog")
```

```rust fragment
Resource::new("posts", "Posts", Post::query).icon("file").group("Blog")
```

The icons that come with Larakit include `file`, `users`, `user`, `tag`, `folder`, `book`, `star`, `mail`,
`calendar` and `image`. [Navigation](../panel/navigation.md) covers the menu, its icons and how to add icons of
your own.

## Which records the screen reaches

Every query of the screen starts in one place: the table, the form, actions, bulk actions, export, global search and
the view page. Narrow it there, and the screen can't reach the other records at all, not even by address. The query
gets the request, so it can depend on who is signed in. This screen shows each person their own posts:

```go
// admin/my_posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"

	"app/models"
)

// MyPosts lists the posts of whoever is signed in.
func MyPosts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("my-posts", "My posts").
		Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
			var id int64
			if u := auth.User[models.User](ctx); u != nil {
				id = u.ID
			}
			return q.WhereEq("user_id", id)
		}).
		Columns(larakit.Text("title", "Title").Searchable())
}
```

```rust
// src/admin/my_posts.rs
use larakit::{Resource, text};

use crate::models::Post;

/// The posts of whoever is signed in.
pub fn resource() -> Resource<Post> {
    Resource::new("my-posts", "My posts", Post::query)
        .query(|request, q| {
            let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
            q.filter(Post::user_id.eq(id.unwrap_or_default()))
        })
        .columns([text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title)])
}
```

<!-- rust -->
The function given to `Resource::new` runs first, and `.query(...)` narrows what it returns.
<!-- /rust -->

## Create, update and delete

A resource with a form lets people create and change records: it gets a New button, and a click on a row opens the
record's form. Without a form, a resource is read only. [Forms](forms.md) covers the fields and the layout.

The Delete button is opt-in. It adds Delete to every row and a bulk Delete to the table. Both ask before they
delete.

```go fragment
larakit.For[models.Post]("posts", "Posts").Deletable()
```

```rust fragment
Resource::new("posts", "Posts", Post::query).deletable(Post::delete)
```

<!-- go -->
`Deletable` also removes the record's links of [many-to-many fields](selects-and-relations.md) in the same
transaction.
<!-- /go -->
<!-- rust -->
`deletable` takes the function that deletes one record, such as `Post::delete`, or a function of your own that also
removes its links of [many-to-many fields](selects-and-relations.md).
<!-- /rust -->

To replace the Delete button with your own, add an action named `delete`. Larakit then adds none. See
[Actions](actions.md).

## Rules

Rules in code decide who may do what. Each one runs on the server, and the page hides what the server would refuse
anyway. The default of each is "everyone who may enter the panel".

<!-- go -->
| Method | Decides |
|---|---|
| `AllowView(func(ctx) bool)` | Who may see the screen at all. Others get no menu entry, and every address of the screen refuses them. |
| `AllowViewRecord(func(ctx, m) bool)` | Who may see a record. Other records are left out of the table and are not found when opened. |
| `AllowCreate(func(ctx) bool)` | Who may create. Others see no New button. |
| `AllowUpdate(func(ctx, m) bool)` | Who may change a record. Others can't open its form. |
| `AllowDelete(func(ctx, m) bool)` | Which records may be deleted, with `Deletable`. |

Here only the author of a post may change or delete it, and nobody sees the posts marked `hidden`:

```go fragment
larakit.For[models.Post]("posts", "Posts").
	AllowViewRecord(func(ctx context.Context, p *models.Post) bool { return p.Status != "hidden" }).
	AllowUpdate(func(ctx context.Context, p *models.Post) bool {
		u := auth.User[models.User](ctx)
		return u != nil && u.ID == p.UserID
	}).
	Deletable().
	AllowDelete(func(ctx context.Context, p *models.Post) bool {
		u := auth.User[models.User](ctx)
		return u != nil && u.ID == p.UserID
	})
```
<!-- /go -->
<!-- rust -->
| Method | Decides |
|---|---|
| `allow_view(\|request\| bool)` | Who may see the screen at all. Others get no menu entry, and every address of the screen refuses them. |
| `allow_view_record(\|request, m\| bool)` | Who may see a record. Other records are left out of the table and are not found when opened. |
| `allow_create(\|request\| bool)` | Who may create. Others see no New button. |
| `allow_update(\|request, m\| bool)` | Who may change a record. Others can't open its form. |
| `allow_delete(\|request, m\| bool)` | Which records may be deleted, with `deletable`. |

Here only the author of a post may change or delete it, and nobody sees the posts marked `hidden`:

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .allow_view_record(|_, post: &Post| post.status != "hidden")
    .allow_update(|request, post: &Post| {
        larakit::user_id(request) == Some(post.user_id.to_string())
    })
    .deletable(Post::delete)
    .allow_delete(|request, post: &Post| {
        larakit::user_id(request) == Some(post.user_id.to_string())
    })
```
<!-- /rust -->

The rule for a record's visibility runs page by page, after the records are read. A page can then show fewer rows than
it should, and the total still counts the hidden ones. To keep records out of counts and pages too, narrow the
[query](#which-records-the-screen-reaches) instead.

Each screen also has named permissions, such as `posts.view`, `posts.update` and `posts.action.delete`, which you can
answer in one place or keep in the database as roles. [Permissions](../permissions.md) explains them.

## The view page

A viewable resource gives every row a View button. It shows the record read only: in its form, or in an
[infolist](infolists.md) when the resource has one. People who may change the record can go on to edit it from
there. A viewable resource needs a form or an infolist.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Form(fill, larakit.TextInput("title", "Title")).
	Viewable()
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .form(fields, create, update)
    .viewable()
```

The record then has the address `/admin/posts/7`, and a click on a row opens it there. It opens where forms open:
in a dialog, in a drawer, or on a page of its own. [Themes and layout](../panel/themes-and-layout.md) shows how to
choose, and [Tables](tables.md#opening-a-record) what a click on a row opens.

## Pages of a record

A record can have pages of its own, such as the history of an order, at addresses such as `/admin/orders/7/history`.
They show a heading, buttons and widgets for that one record, and each row's ⋮ menu links to them.
[Pages](../panel/pages.md) shows how to make one.

## Global search

The search box at the top of the panel, opened with ⌘K or Ctrl+K, finds records of every screen that takes part. A
resource takes part once it is marked globally searchable. The search looks in the columns you marked as
searchable: the first of them is the result's title, and the others are shown below it. It shows up to five records
of each screen, the newest first, and a click opens the record.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	GloballySearchable().
	Columns(
		larakit.Text("title", "Title").Searchable(),
		larakit.Text("body", "Body").Searchable().Hidden(),
	)
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .globally_searchable()
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        text("body", "Body", |p: &Post| p.body.clone())
            .searchable(Post::body)
            .hidden(),
    ])
```

A globally searchable resource needs at least one searchable column. The search keeps to the screen's query and to
its rules, so people only find what they may see.

## Drawing it your own way

Larakit draws the screen with its own React components. You can replace any part with a component of your app: one
column's cells, every cell, the table, the filters, the pagination, the tabs or the empty state.
[Layout parts](../panel/parts.md) shows how, and [Columns](columns.md#cells-of-your-own) covers one column's cells.
To draw a whole page of the resource, such as an order's edit page, see
[Drawing a resource's pages yourself](#drawing-a-resources-pages-yourself).

## Drawing a resource's pages yourself

A resource has four pages of its own: the list, the form that creates a record, the form that edits one, and the
view page. Any of them can be drawn by a React component of your application, which wraps Larakit's page and adds
what you need around it, such as a summary above an order's form or a button that ships it.

The command line writes the component and names it in the resource:

```bash
npx larakit make page Edit --resource orders --type edit
```

<!-- go -->
It writes `resources/js/larakit/components/orders/Edit.tsx` and adds `PageComponent("edit", "orders/Edit")` to the
resource in `admin/orders.go`, right after `larakit.For[...](...)`:

```go fragment
larakit.For[models.Order]("orders", "Orders").
	PageComponent("edit", "orders/Edit").
	Form(fill, larakit.TextInput("number", "Number"), larakit.TextInput("status", "Status"))
```

The pages are `list`, `create`, `edit` and `view`; `larakit.ResourcePages` lists them.
<!-- /go -->
<!-- rust -->
It writes `resources/js/larakit/components/orders/Edit.tsx` and adds `.page_component("edit", "orders/Edit")` to the
resource in `src/admin/orders.rs`, right after `Resource::new(...)`:

```rust fragment
Resource::new("orders", "Orders", Order::query)
    .page_component("edit", "orders/Edit")
    .form(fields, create, update)
```

The pages are `list`, `create`, `edit` and `view`; `larakit::RESOURCE_PAGES` lists them.
<!-- /rust -->

The component gets Larakit's own page as `Default` and draws it where it likes:

```tsx
// resources/js/larakit/components/orders/Edit.tsx
import type { ResourcePageProps } from '@larakit/react';

/** An order's edit page: a line above Larakit's form, and a Ship button below it. */
export default function Edit({ id, Default, run }: ResourcePageProps) {
    return (
        <div className="space-y-4">
            <p className="muted text-sm">Order {id}</p>
            <Default />
            <button type="button" className="btn" onClick={() => run('ship', id)}>
                Ship
            </button>
        </div>
    );
}
```

Open an order's edit page, `/admin/orders/7/edit`. It shows "Order 7", then Larakit's form with its heading and Save
button, then the Ship button, which runs the resource's `ship` action on order 7. The form saves, shows its errors and
keeps to the resource's rules as always: the addresses are Larakit's, and only the drawing is yours. `Default` on an
edit or view page includes the record's [relation managers](relation-managers.md).

A create, edit or view page drawn by your component is always a page of its own, also when the panel's forms open in
a dialog or a drawer. The list's buttons still go to the record's address, such as `/admin/orders/7/edit`, and that
address draws your component as a page. The pages you don't draw keep opening as dialogs or drawers.

### The component's props

`ResourcePageProps` from `@larakit/react` types what the component gets:

| Prop | What it is |
|---|---|
| `Default` | Larakit's own page: the list with its table, search and filters, or the record's form or view with its heading |
| `page` | Which page this is: `list`, `create`, `edit` or `view` |
| `id` | The record's id on the edit and view pages, `null` on the others |
| `record` | The record on the edit and view pages, with its values and what the visitor may do with it |
| `screen` | The resource's definition: its columns, fields, actions and the rest |
| `table`, `query` | The list's rows and totals, and its search, sort, filters and page |
| `errors` | The field errors after a save that failed |
| `run(action, id?)` | Runs one of the resource's actions: a record's action when `id` is given, a header action otherwise. It asks to confirm and shows the action's form when the action has them, shows the message and loads the page again |
| `reload()` | Loads the page's props again |
| `href(to?)` | An address of the resource: `href()` is the list, `href('/7/edit')` a record's form |
| `path` | Where the panel lives, such as `/admin` |

### Larakit's building blocks

To lay the page out your own way instead of wrapping `Default`, `@larakit/react` exports the parts Larakit draws it
with: `ResourceTable` is the list, `RecordForm` the form or view of a record, and `InfolistView` an
[infolist](infolists.md). `PageHeader`, `Breadcrumb`, `Table`, `Filters`, `Form`, `Section` and `ActionButton` are
there too. A table of related records on such a page can be drawn with `ResourceTable`.

```tsx
// resources/js/larakit/components/orders/View.tsx
import { InfolistView, PageHeader, RecordForm, type ResourcePageProps } from '@larakit/react';

/** An order's view page: its infolist on the left, its form, read-only, on the right. */
export default function View({ id, screen, record, href }: ResourcePageProps) {
    if (id === null) return null;
    return (
        <div className="space-y-4">
            <PageHeader title={`Order ${id}`} />
            <div className="grid gap-4 lg:grid-cols-2">
                {screen.infolist && <InfolistView resource={screen} infolist={screen.infolist} data={record?.values ?? {}} />}
                <RecordForm resource={screen} layout="page" id={id} view close={() => { location.href = href(); }} />
            </div>
        </div>
    );
}
```

They take the page's own `screen`. `ResourceTable` takes `resource={screen}` and, as `form`, how a record opens:
`dialog` (the default), `drawer` or `page`.

### Checked when the app starts

The panel checks the names when the app starts and stops with a message when something is wrong:

- The page is one of `list`, `create`, `edit` and `view`.
- The component has a name, and the name is a path in `resources/js/larakit/components`, such as `orders/Edit`.
<!-- go -->
- A component for the `view` page needs a viewable resource: mark it with `Viewable`.
<!-- /go -->
<!-- rust -->
- A component for the `view` page needs a viewable resource: mark it with `viewable`.
<!-- /rust -->

When the component's file is missing, the page shows a red box that names it, and `npx larakit doctor` says which
page of which resource it draws.

## Everything on a resource

<!-- go -->
| Method | Page |
|---|---|
| `For[T](name, label)` | this page |
| `Query` | this page |
| `Icon`, `Group` | this page |
| `GloballySearchable` | this page |
| `Viewable` | this page |
| `Deletable`, `AllowDelete` | this page |
| `AllowView`, `AllowViewRecord`, `AllowCreate`, `AllowUpdate` | this page |
| `Columns` | [Columns](columns.md) |
| `UpdateCell`, `AllowEditCell` | [Columns](columns.md#editing-in-the-table) |
| `DefaultSort`, `PerPage`, `DefaultPerPage`, `Striped`, `Poll`, `Empty` | [Tables](tables.md) |
| `Tabs`, `Groups`, `DefaultGroup`, `Reorderable` | [Tables](tables.md) |
| `Exportable`, `Importable` | [Tables](tables.md#csv-export-and-import) |
| `ViewButton`, `EditButton`, `IconActions`, `TextButtons` | [Tables](tables.md) |
| `Filters`, `FiltersLayout`, `DeferFilters` | [Filters](filters.md) |
| `Form`, `FormColumns`, `FormWidth` | [Forms](forms.md) |
| `Infolist`, `WithInfolist`, `InfolistColumns` | [Infolists](infolists.md) |
| `Relations` | [Relation managers](relation-managers.md) |
| `RecordPages` | [Pages](../panel/pages.md) |
| `PageComponent` | this page |
| `NavigationBadge` | [Navigation](../panel/navigation.md) |
| `Actions`, `BulkActions`, `HeaderActions` | [Actions](actions.md) |
<!-- /go -->
<!-- rust -->
| Method | Page |
|---|---|
| `Resource::new(name, label, query)` | this page |
| `query` | this page |
| `icon`, `group` | this page |
| `globally_searchable` | this page |
| `viewable` | this page |
| `deletable`, `allow_delete` | this page |
| `allow_view`, `allow_view_record`, `allow_create`, `allow_update` | this page |
| `columns` | [Columns](columns.md) |
| `editable_*`, `allow_edit` (on a column) | [Columns](columns.md#editing-in-the-table) |
| `default_sort`, `per_page`, `default_per_page`, `striped`, `poll`, `empty` | [Tables](tables.md) |
| `tabs`, `groups`, `default_group`, `reorderable`, `reorderable_with` | [Tables](tables.md) |
| `exportable`, `importable` | [Tables](tables.md#csv-export-and-import) |
| `view_button`, `edit_button`, `icon_actions`, `text_buttons` | [Tables](tables.md) |
| `filters`, `filters_layout`, `defer_filters` | [Filters](filters.md) |
| `form`, `form_with_request`, `form_columns`, `form_width` | [Forms](forms.md) |
| `infolist`, `infolist_columns` | [Infolists](infolists.md) |
| `relations` | [Relation managers](relation-managers.md) |
| `record_pages` | [Pages](../panel/pages.md) |
| `page_component` | this page |
| `navigation_badge`, `navigation_badge_with_request` | [Navigation](../panel/navigation.md) |
| `actions`, `bulk_actions`, `header_actions` | [Actions](actions.md) |
<!-- /rust -->

For a table of rows that don't come from a database model, such as the answer of another service, see
[Data screens](data-screens.md).
