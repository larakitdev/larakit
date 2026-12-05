---
title: Resources
description: A resource is one screen for one model, with a table, a form and the rules for who may do what.
---

# Resources

A resource is a screen for one model, such as your blog posts. It gives you:

- an entry in the panel's menu,
- a table of the records, with search, sorting, filters and pages,
- a form to create and change records, if you give it one,
- a view page, a Delete button and actions, if you ask for them,
- rules that decide who may see, create, change and delete, checked on the server for every address.

This page covers the resource itself. The table, its columns and its filters each have a page of their own:
[Tables](tables.md), [Columns](columns.md) and [Filters](filters.md).

## The smallest resource

A resource needs a name, a label and its columns. The name is the screen's address, so `posts` is at
`/admin#/posts`. It may hold lowercase letters, digits and dashes, and must be unique in the panel.

```go
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status"),
		)
}
```

```rust
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone()),
        ])
}
```

<!-- go -->
A column's key is the model's column, and `user.name` follows the `User` relationship. Larakit checks every key
against the model when the panel starts and loads the relationships the columns name.
<!-- /go -->
<!-- rust -->
Each column reads its value with a function, and the query you give `Resource::new` loads the relationships, here
with `.with(Post::user)`.
<!-- /rust -->

Without a form, a resource is read-only. [Forms](forms.md) shows how to add one.

## Add it to the panel

A resource does nothing until the panel has it.

```go
// admin/admin.go
return &larakit.Panel{
	Name:    "Admin",
	Path:    "/admin",
	Access:  func(r *web.Request) bool { return auth.Check(r) },
	Screens: []larakit.Screen{Posts(), Users(), Topics()},
}
```

```rust
// src/admin.rs
Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .screen(posts())
    .screen(users())
    .screen(topics())
```

The menu lists the screens in this order, with the screens that have no [group](#icon-and-group) first. When the panel starts, it checks every resource and stops with a message
if something is wrong, such as a column that the model doesn't have or a default sort on a column that can't be
sorted. [Configuration](../panel/configuration.md) covers the rest of the panel.

## Icon and group

The screen's picture in the menu is <!-- go -->`Icon`<!-- /go --><!-- rust -->`icon`<!-- /rust -->, and <!-- go -->`Group`<!-- /go --><!-- rust -->`group`<!-- /rust --> puts it below a heading. Screens with the same group are listed
together under it, in the order of the panel's screens.

```go
larakit.For[models.Post]("posts", "Posts").Icon("file").Group("Blog")
```

```rust
Resource::new("posts", "Posts", Post::query).icon("file").group("Blog")
```

The icons that come with Larakit include `file`, `users`, `user`, `tag`, `folder`, `book`, `star`, `mail`,
`calendar` and `image`. [Navigation](../panel/navigation.md) covers the menu, its icons and how to add icons of
your own.

## Which records the screen reaches

Every query of the screen starts from one place: the list, the form, actions, bulk actions, global search and the
view page. Narrow it there, and the screen can't reach the other records at all, not even by address.

The query changes with <!-- go -->`Query`<!-- /go --><!-- rust -->`.query(...)`<!-- /rust -->. It gets the request, so it can depend on who is signed in.

```go
larakit.For[models.Post]("my-posts", "My posts").
	Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.WhereEq("user_id", currentUserID(ctx))
	})
```

```rust
Resource::new("my-posts", "My posts", Post::query).query(|request, q| {
    let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
    q.filter(Post::user_id.eq(id.unwrap_or_default()))
})
```

`currentUserID` stands for your own code, such as reading the signed-in user from the context.
<!-- rust -->
The function you give `Resource::new` runs first, and `.query(...)` narrows what it returns.
<!-- /rust -->

## Create, update and delete

A resource with a form lets people create and change records. <!-- go -->`Deletable`<!-- /go --><!-- rust -->`deletable`<!-- /rust --> adds a Delete button to every row and a
bulk Delete to the table. Both ask before they delete.

```go
larakit.For[models.Post]("posts", "Posts").
	Form(fill, larakit.TextInput("title", "Title").Required()).
	Deletable()
```

```rust
Resource::new("posts", "Posts", Post::query)
    .form(items![/* ... */], create, update)
    .deletable(Post::delete)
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

Rules in code decide who may do what. Each one runs on the server, and the UI hides what the server would refuse
anyway. The default for each is "everyone who may enter the panel".

<!-- go -->
| Method | Decides |
|---|---|
| `AllowView(func(ctx) bool)` | Who may see the screen at all. Others get no menu entry, and every address of the screen refuses them. |
| `AllowViewRecord(func(ctx, m) bool)` | Who may see a record. Other records are left out of the table and are not found when opened. |
| `AllowCreate(func(ctx) bool)` | Who may create. Others see no New button. |
| `AllowUpdate(func(ctx, m) bool)` | Who may change a record. Others see no Edit button on its row. |
| `AllowDelete(func(ctx, m) bool)` | Whether a record may be deleted, with `Deletable`. |
<!-- /go -->
<!-- rust -->
| Method | Decides |
|---|---|
| `allow_view(\|request\| bool)` | Who may see the screen at all. Others get no menu entry, and every address of the screen refuses them. |
| `allow_view_record(\|request, m\| bool)` | Who may see a record. Other records are left out of the table and are not found when opened. |
| `allow_create(\|request\| bool)` | Who may create. Others see no New button. |
| `allow_update(\|request, m\| bool)` | Who may change a record. Others see no Edit button on its row. |
| `allow_delete(\|request, m\| bool)` | Whether a record may be deleted, with `deletable`. |
<!-- /rust -->

```go
larakit.For[models.Post]("posts", "Posts").
	AllowView(func(ctx context.Context) bool { return isEditor(ctx) }).
	AllowCreate(func(ctx context.Context) bool { return isEditor(ctx) }).
	AllowUpdate(func(ctx context.Context, p *models.Post) bool { return p.Status == "draft" }).
	AllowViewRecord(func(ctx context.Context, p *models.Post) bool { return p.Status != "hidden" }).
	Deletable().
	AllowDelete(func(ctx context.Context, p *models.Post) bool { return p.Status == "draft" })
```

```rust
Resource::new("posts", "Posts", Post::query)
    .allow_view(|request| is_editor(request))
    .allow_create(|request| is_editor(request))
    .allow_update(|_, post: &Post| post.status == "draft")
    .allow_view_record(|_, post: &Post| post.status != "hidden")
    .deletable(Post::delete)
    .allow_delete(|_, post: &Post| post.status == "draft")
```

The rule <!-- go -->`AllowViewRecord`<!-- /go --><!-- rust -->`allow_view_record`<!-- /rust --> runs page by page, after the records are read. A page can then show fewer rows than it should,
and the total still counts the hidden ones. To keep records out of counts and pages too, narrow the
[query](#which-records-the-screen-reaches) instead.

Each screen also has named permissions, such as `posts.view`, `posts.update` and `posts.action.delete`, which you can
answer in one place or keep in the database. [Permissions](../permissions.md) explains them.

## The view page

With <!-- go -->`Viewable`<!-- /go --><!-- rust -->`viewable`<!-- /rust -->, every row gets a View button that shows the record in its form, read only (or in a dedicated [infolist](infolists.md) when configured). People who may change the
record can go on to edit it from there. A viewable resource needs a form or an infolist.

```go
larakit.For[models.Post]("posts", "Posts").
	Form(fill, larakit.TextInput("title", "Title")).
	Viewable()
```

```rust
Resource::new("posts", "Posts", Post::query)
    .form(items![/* ... */], create, update)
    .viewable()
```

The view opens where forms open: in a dialog, in a drawer, or on a page of its own with an address such as
`#/posts/7`. [Themes and layout](../panel/themes-and-layout.md) shows how to choose. [Tables](tables.md#opening-a-record)
explains what a click on a row opens.

## Global search

With <!-- go -->`GloballySearchable`<!-- /go --><!-- rust -->`globally_searchable`<!-- /rust -->, the search box at the top of the panel, with ⌘K or Ctrl+K, finds the
screen's records.
It searches the columns you marked as searchable. The first of them is the result's title, the others are shown
below it. It shows up to five records of each screen, the newest first.

```go
larakit.For[models.Post]("posts", "Posts").
	GloballySearchable().
	Columns(
		larakit.Text("title", "Title").Searchable(),
		larakit.Text("body", "Body").Searchable().Hidden(),
	)
```

```rust
Resource::new("posts", "Posts", Post::query)
    .globally_searchable()
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        text("body", "Body", |p: &Post| p.body.clone())
            .searchable(Post::body)
            .hidden(),
    ])
```

A globally searchable resource needs at least one searchable column. The search keeps to the screen's query and
to <!-- go -->`AllowView`<!-- /go --><!-- rust -->`allow_view`<!-- /rust --> and <!-- go -->`AllowViewRecord`<!-- /go --><!-- rust -->`allow_view_record`<!-- /rust -->, so people only find what they may see.

## Columns of your own

A plugin can bring its own kind of column, such as stars for a rating. <!-- go -->`Custom`<!-- /go --><!-- rust -->`custom`<!-- /rust --> uses it, and <!-- go -->`Props`<!-- /go --><!-- rust -->`props`<!-- /rust --> passes it
settings besides the value.

```go
larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5})
```

```rust
custom("stars/stars", "rating", "Rating", |p: &Post| p.rating.clone())
    .props(serde_json::json!({ "max": 5 }))
```

The first argument is `plugin/name`. The panel refuses to start if no installed plugin has that column.
[Plugins](../plugins.md) shows how to write one.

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
| `DefaultSort`, `PerPage`, `DefaultPerPage`, `Striped`, `Poll`, `Empty` | [Tables](tables.md) |
| `Tabs`, `Groups`, `DefaultGroup`, `Reorderable` | [Tables](tables.md) |
| `Exportable`, `Importable` | [Tables](tables.md) |
| `UpdateCell`, `AllowEditCell` | [Columns](columns.md) |
| `ViewButton`, `EditButton`, `IconActions`, `TextButtons` | [Tables](tables.md) |
| `Filters`, `FiltersLayout`, `DeferFilters` | [Filters](filters.md) |
| `Form`, `FormColumns`, `FormWidth` | [Forms](forms.md) |
| `Infolist`, `WithInfolist`, `InfolistColumns` | [Infolists](infolists.md) |
| `Relations` | [Relation managers](relation-managers.md) |
| `NavigationBadge` | [Navigation](../panel/navigation.md) |
| `Actions`, `BulkActions`, `HeaderActions` | [Actions](actions.md) |
<!-- /go -->
<!-- rust -->
| Method | Page |
|---|---|
| `Resource::new(name, label, query)` | this page |
| the `query` of `Resource::new` | this page |
| `icon`, `group` | this page |
| `globally_searchable` | this page |
| `viewable` | this page |
| `deletable`, `allow_delete` | this page |
| `allow_view`, `allow_view_record`, `allow_create`, `allow_update` | this page |
| `columns` | [Columns](columns.md) |
| `default_sort`, `per_page`, `default_per_page`, `striped`, `poll`, `empty` | [Tables](tables.md) |
| `tabs`, `groups`, `default_group`, `reorderable` | [Tables](tables.md) |
| `exportable`, `importable` | [Tables](tables.md) |
| `editable_*`, `allow_edit` (on `Column`) | [Columns](columns.md) |
| `view_button`, `edit_button`, `icon_actions`, `text_buttons` | [Tables](tables.md) |
| `filters`, `filters_layout`, `defer_filters` | [Filters](filters.md) |
| `form`, `form_with_request`, `form_columns`, `form_width` | [Forms](forms.md) |
| `infolist`, `infolist_columns` | [Infolists](infolists.md) |
| `relations` | [Relation managers](relation-managers.md) |
| `navigation_badge`, `navigation_badge_with_request` | [Navigation](../panel/navigation.md) |
| `actions`, `bulk_actions`, `header_actions` | [Actions](actions.md) |
<!-- /rust -->

For tables backed by <!-- go -->a Go slice<!-- /go --><!-- rust -->a list of Rust structs<!-- /rust --> rather than a database model, see [Data screens](data-screens.md).
