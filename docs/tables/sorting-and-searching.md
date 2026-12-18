---
title: Sorting and searching
description: Sort and search a table, and open it narrowed down from an address.
---

# Sorting and searching

People sort and search a table, and its address keeps what they chose, so a link can open it the same way.

## Sorting

A sortable column has a button in its heading. A click sorts by it, a second click turns the order around.

<!-- go -->
`Sortable` sorts by the column's key. A key such as `user.name` sorts by the related value, as long as each step
is a `belongs_to` relationship.

```go fragment
larakit.TextColumn("title").Sortable()
larakit.TextColumn("user.name").Label("Author").Sortable()
```
<!-- /go -->
<!-- rust -->
`sortable` takes the model's column, so the compiler checks that it exists. For a related value, `sortable_by`
takes a query that selects that one value for the current row.

```rust fragment
TextColumn::make(Post::title).sortable()
TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author").sortable_by(|| {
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
larakit.TextColumn("title").Searchable()
larakit.TextColumn("user.name").Label("Author").Searchable()
```
<!-- /go -->
<!-- rust -->
`searchable` takes a text column of the model. `searchable_by` takes a condition of your own, such as one on a
related row. `larakit::contains` is the condition that a text column contains the text, ignoring case.

```rust fragment
TextColumn::make(Post::title).searchable()
TextColumn::computed("user.name", |p: &Post| p.user.name.clone())
    .label("Author")
    .searchable_by(|text| Post::user.exists_where(contains(User::name, text)))
```

`exists_where` comes from the `laravel::model::Relation` trait, and `db::table` from `laravel::db`.
<!-- /rust -->

Search reads every row. [Large tables](../advanced/large-tables.md) explains how to keep it fast with many records. To search
the records of every screen at once, see [global search](../resources/global-search.md).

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
| `filter.<name>` | A filter's value. [Filters](filters/overview.md#addresses) shows how each kind is written. |

A link on a [dashboard](../widgets/overview.md) gives the address after the panel's path, as in
`posts?filter.status=draft`. An unknown tab, filter or value is refused, and a sort by a column that can't be sorted
is left out.
