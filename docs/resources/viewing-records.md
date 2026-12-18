---
title: Viewing records
description: A read-only page for each record, in its form or an infolist.
---

# Viewing records

A viewable resource gives every row a View button. It shows the record read only: in its form, or in an
[infolist](../infolists/overview.md) when the resource has one. People who may change the record can go on to edit it from
there. A viewable resource needs a form or an infolist.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Form(fill, larakit.TextInput("title")).
	Viewable()
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .form(fields, create, update)
    .viewable()
```

The record then has the address `/admin/posts/7`, and a click on a row opens it there. It opens where forms open:
in a dialog, in a drawer, or on a page of its own. [Themes and layout](../styling/themes-and-layout.md) shows how to
choose, and [Listing records](listing-records.md#opening-a-record) what a click on a row opens.

## Pages of a record

A record can have pages of its own, such as the history of an order, at addresses such as `/admin/orders/7/history`.
They show a heading, buttons and widgets for that one record, and each row's ⋮ menu links to them.
[A resource's own pages](pages.md#pages-of-a-record) shows how to make one.
