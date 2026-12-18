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
[Tables](../tables/overview.md), [Columns](../tables/columns/overview.md) and [Filters](../tables/filters/overview.md).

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
			larakit.TextInput("title").Required(),
			larakit.TextInput("slug"),
			larakit.Textarea("body"),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Required(),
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
    Choice, Resource, Select, SelectFrom, TextInput, Textarea, badge, select_filter, text,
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
                TextInput::make(Post::title).required(),
                TextInput::make(Post::slug),
                Textarea::make(Post::body),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
                    .required(),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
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

A resource does nothing until the panel has it. A resource in the panel's resources folder is in it by itself:
<!-- go -->
`admin/resources/<name>/`, whose `resource.go` has `func Resource()`.
<!-- /go -->
<!-- rust -->
`src/admin/resources/`, a module with `pub fn resource()`.
<!-- /rust -->
`npx larakit make resource` writes it there, and `npx larakit discover` lists it after you add one by hand (see
below). A resource elsewhere, such as the one above, goes on the panel's screens by hand:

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
[Configuration](../configuration/panel.md) covers the rest of the panel.

`npx larakit make resource` writes a first resource for a model, in the resources folder, where the panel finds it:

```bash
npx larakit make resource Post
```

<!-- go -->
It writes the resource in a folder of its own, the package `post`: `admin/resources/post/resource.go` has
`func Resource()`, `admin/resources/post/table.go` a column for each field of `models.Post`, and `form.go` a field
for each one people fill in. `admin/discovered.go` lists it as `post.Resource()`, and the panel has the list in
`Screens`. A resource in one file, as above, works the same, registered by hand.
<!-- /go -->
<!-- rust -->
It writes the resource in a folder of its own, the module `resources::post`: `src/admin/resources/post/mod.rs` has
`pub fn resource()`, `src/admin/resources/post/table.rs` a column for each field of `Post`, and `form.rs` a field for
each one people fill in. `src/admin/discovered.rs` adds it with `.screen(resources::post::resource())`, and the panel
calls it with `.discovered()`. A resource in one file, as above, works the same, registered by hand.
<!-- /rust -->
[larakit make](../cli/make.md#make) shows the files, and [larakit discover](../cli/discover.md) the list.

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
| `/admin/posts/7` | Record 7, read only, when the resource has a [view page](viewing-records.md); otherwise it goes to `/admin/posts/7/edit` |
| `/admin/posts/7/history` | A [page of the record](viewing-records.md#pages-of-a-record) named `history` |

The table's address also holds its search, sort, tab, page and filters, such as
`/admin/posts?search=release&filter.status=draft`. [Tables](../tables/sorting-and-searching.md#addresses) lists them.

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
`calendar` and `image`. [Navigation](../configuration/navigation.md) covers the menu, its icons and how to add icons of
your own.

## Rules

Rules in code decide who may do what. Each one runs on the server, and the page hides what the server would refuse
anyway. The default of each is "everyone who may enter the panel".

<!-- go -->
| Method | Decides |
|---|---|
| `AllowView(func(ctx) bool)` | Who may see the screen at all. Others get no menu entry, and every address of the screen refuses them. |
| `AllowViewRecord(func(ctx, m) bool)` | Who may see a record. Other records are left out of the table and are not found when opened. |
| `AllowCreate(func(ctx) bool)` | Who may create. Others see no New button. |
| `Creatable(false)` | That nobody creates: the form only edits. See [edit only](creating-records.md#edit-only). |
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
| `creatable(false)` | That nobody creates: the form only edits. See [edit only](creating-records.md#edit-only). |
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
[query](listing-records.md#which-records-the-screen-reaches) instead.

Each screen also has named permissions, such as `posts.view`, `posts.update` and `posts.action.delete`, which you can
answer in one place or keep in the database as roles. [Permissions](../users/permissions.md) explains them.

## Drawing it your own way

Larakit draws the screen with its own React components. You can replace any part with a component of your app: one
column's cells, every cell, the table, the filters, the pagination, the tabs or the empty state.
[Layout parts](../styling/layout-parts.md) shows how, and [Columns](../tables/columns/custom.md#cells-of-your-own) covers one column's cells.
To draw a whole page of the resource, such as an order's edit page, see
[Drawing a resource's pages yourself](pages.md#drawing-a-resources-pages-yourself).

## Everything on a resource

<!-- go -->
| Method | Page |
|---|---|
| `For[T](name, label)` | this page |
| `Query` | [Listing records](listing-records.md) |
| `Icon`, `Group` | this page |
| `GloballySearchable` | [Global search](global-search.md) |
| `Viewable` | [Viewing records](viewing-records.md) |
| `Deletable`, `AllowDelete` | [Creating records](creating-records.md) |
| `AllowView`, `AllowViewRecord`, `AllowCreate`, `AllowUpdate` | this page |
| `Creatable` | [Creating records](creating-records.md#edit-only) |
| `Columns` | [Columns](../tables/columns/overview.md) |
| `UpdateCell`, `AllowEditCell` | [Columns](../tables/columns/editable.md) |
| `DefaultSort` | [Tables](../tables/sorting-and-searching.md) |
| `PerPage`, `DefaultPerPage`, `Striped`, `Poll`, `Empty` | [Tables](../tables/overview.md) |
| `Tabs` | [Tables](../tables/overview.md) |
| `Groups`, `DefaultGroup`, `Reorderable` | [Tables](../tables/grouping.md) |
| `Exportable`, `Importable` | [Tables](../tables/import-export.md) |
| `ViewButton`, `EditButton`, `IconActions`, `TextButtons` | [Tables](../tables/overview.md) |
| `Filters`, `FiltersLayout`, `DeferFilters` | [Filters](../tables/filters/overview.md) |
| `Form`, `FormColumns`, `FormWidth` | [Forms](../forms/overview.md) |
| `Infolist`, `WithInfolist`, `InfolistColumns` | [Infolists](../infolists/overview.md) |
| `Relations` | [Relation managers](relation-managers.md) |
| `RecordPages` | [A resource's own pages](pages.md#pages-of-a-record) |
| `Pages` | [A resource's own pages](pages.md#drawing-a-resources-pages-yourself) |
| `PageComponent` (deprecated: use `Pages`) | [A resource's own pages](pages.md#before-060) |
| `NavigationBadge` | [Navigation](../configuration/navigation.md) |
| `Actions`, `BulkActions`, `HeaderActions` | [Actions](../actions/overview.md) |
<!-- /go -->
<!-- rust -->
| Method | Page |
|---|---|
| `Resource::new(name, label, query)` | this page |
| `query` | [Listing records](listing-records.md) |
| `icon`, `group` | this page |
| `globally_searchable` | [Global search](global-search.md) |
| `viewable` | [Viewing records](viewing-records.md) |
| `deletable`, `allow_delete` | [Creating records](creating-records.md) |
| `allow_view`, `allow_view_record`, `allow_create`, `allow_update` | this page |
| `creatable` | [Creating records](creating-records.md#edit-only) |
| `columns` | [Columns](../tables/columns/overview.md) |
| `editable_*`, `allow_edit` (on a column) | [Columns](../tables/columns/editable.md) |
| `default_sort` | [Tables](../tables/sorting-and-searching.md) |
| `per_page`, `default_per_page`, `striped`, `poll`, `empty` | [Tables](../tables/overview.md) |
| `tabs` | [Tables](../tables/overview.md) |
| `groups`, `default_group`, `reorderable`, `reorderable_with` | [Tables](../tables/grouping.md) |
| `exportable`, `importable` | [Tables](../tables/import-export.md) |
| `view_button`, `edit_button`, `icon_actions`, `text_buttons` | [Tables](../tables/overview.md) |
| `filters`, `filters_layout`, `defer_filters` | [Filters](../tables/filters/overview.md) |
| `form`, `form_with_request`, `form_columns`, `form_width` | [Forms](../forms/overview.md) |
| `infolist`, `infolist_columns` | [Infolists](../infolists/overview.md) |
| `relations` | [Relation managers](relation-managers.md) |
| `record_pages` | [A resource's own pages](pages.md#pages-of-a-record) |
| `pages` | [A resource's own pages](pages.md#drawing-a-resources-pages-yourself) |
| `page_component` (deprecated: use `pages`) | [A resource's own pages](pages.md#before-060) |
| `navigation_badge`, `navigation_badge_with_request` | [Navigation](../configuration/navigation.md) |
| `actions`, `bulk_actions`, `header_actions` | [Actions](../actions/overview.md) |
<!-- /rust -->

For a table of rows that don't come from a database model, such as the answer of another service, see
[Data screens](../advanced/data-screens.md).
