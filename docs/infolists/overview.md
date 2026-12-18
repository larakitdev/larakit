---
title: Infolists
description: A read-only page for a record, laid out with formatted entries, sections and lists.
---

# Infolists

An infolist shows one record read only, laid out for reading rather than for editing: the post's title as a heading,
its status as a badge, its body as formatted text, its comments as a list. Without one, a
[viewable](../resources/viewing-records.md) resource shows its form with every field locked. Add an infolist when the
record reads better than its form, or when the resource has no form at all.

## A complete example

This posts screen has no form. A click on a post opens it read only, in two columns: the post on the left, its
details on the right and its comments below.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts lists the blog's posts. A click on a post shows it read only.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.With("comments")
		}).
		Columns(
			larakit.Text("title", "Title").Searchable(),
			larakit.Badge("status", "Status"),
		).
		Infolist(
			larakit.Section("Post",
				larakit.TextEntry("title"),
				larakit.ImageEntry("cover").Size(160),
				larakit.MarkdownEntry("body").SpanFull(),
			).Span(2),
			larakit.Section("Details",
				larakit.BadgeEntry("status").
					Colors(map[string]string{"draft": "warning", "published": "success"}),
				larakit.TextEntry("user.name").Label("Author").Icon("user"),
				larakit.TextEntry("category.name").Label("Category").Placeholder("None"),
				larakit.TextEntry("published_at").Label("Published").DateTime().Placeholder("Not yet"),
				larakit.TextEntry("views").Number(0),
				larakit.BoolEntry("featured"),
			).Aside(),
			larakit.Section("Comments",
				larakit.RepeatableEntry("comments", "",
					larakit.TextEntry("body").Label("Comment"),
					larakit.BoolEntry("approved"),
				).Columns(2).SpanFull(),
			).SpanFull().Collapsible(),
		).
		InfolistColumns(3)
}
```

```rust
// src/admin/posts.rs
use larakit::{
    BadgeEntry, BoolEntry, ImageEntry, MarkdownEntry, RepeatableEntry, Resource, TextEntry, badge,
    section, text,
};

use crate::models::Post;

/// The blog's posts. A click on a post shows it read only.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || {
        Post::query()
            .with(Post::user)
            .with(Post::category)
            .with(Post::comments)
    })
    .icon("file")
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ])
    .infolist([
        section(
            "Post",
            [
                TextEntry::make(Post::title),
                ImageEntry::make(Post::cover).size(160),
                MarkdownEntry::make(Post::body).span_full(),
            ],
        )
        .span(2),
        section(
            "Details",
            [
                BadgeEntry::make(Post::status)
                    .colors([("draft", "warning"), ("published", "success")]),
                TextEntry::computed("user.name", |p: &Post| p.user.name.clone())
                    .label("Author")
                    .icon("user"),
                TextEntry::computed("category.name", |p: &Post| {
                    p.category.as_ref().map(|c| c.name.clone())
                })
                .label("Category")
                .placeholder("None"),
                TextEntry::make(Post::published_at)
                    .label("Published")
                    .date_time()
                    .placeholder("Not yet"),
                TextEntry::make(Post::views).number(0),
                BoolEntry::make(Post::featured),
            ],
        )
        .aside(),
        section(
            "Comments",
            [RepeatableEntry::computed(
                "comments",
                [
                    TextEntry::keyed("body").label("Comment"),
                    BoolEntry::keyed("approved"),
                ],
                |p: &Post| serde_json::to_value(&*p.comments).unwrap_or_default(),
            )
            .columns(2)
            .span_full()],
        )
        .span_full()
        .collapsible(),
    ])
    .infolist_columns(3)
}
```

An infolist makes the resource viewable by itself, so every row gets a View button and a click on a row opens
`/admin/posts/7`. It opens where forms open: in a dialog, in a drawer, or on a page of its own (see
[Themes and layout](../styling/themes-and-layout.md#where-forms-open)). There the post's title, cover and body fill two
thirds of the width, and a narrower card beside them lists its status, author, category, date, views and whether it
is featured. Below, a card that can be folded lists each comment with a check or a cross. When the resource has a
form too, people who may change the post see an Edit button.

## Keys and values

Each entry has a key and a label. The label is shown above the value.

<!-- go -->
The key is a column of the model, as for [columns](../tables/columns/overview.md#keys-and-values): `published_at` is the field
`PublishedAt`, and `user.name` follows the post's `User` relationship, which Larakit loads by itself. A relationship
that a key doesn't name with a dot, such as the list of comments, is loaded by the resource's
[query](../resources/listing-records.md#which-records-the-screen-reaches) with `With`.
<!-- /go -->
<!-- rust -->
The key is a name of your choice, unique in the infolist, and the function after the label reads the value. The
resource's query loads the relationships the functions read, as `.with(Post::comments)` does above.
<!-- /rust -->

<!-- go -->
## An infolist for several resources

`NewInfolist` builds an infolist that you can give to more than one resource with `WithInfolist`:

```go fragment
var postDetails = larakit.NewInfolist(
	larakit.TextEntry("title"),
	larakit.TextEntry("user.name").Label("Author"),
).Columns(2)

larakit.For[models.Post]("posts", "Posts").WithInfolist(postDetails)
```
<!-- /go -->

## Checks when the panel starts

The panel checks the infolist once, when it starts, and stops with a message if something is wrong: two entries
with the same key, a format on an entry that isn't text or a badge, a size, colors, labels, a tone, bullets or
true and false icons on an entry that has none, a color that doesn't exist, more than 12 columns, a list without
entries or inside a list, or a condition that names no entry (in a list, no entry of the list).
<!-- go -->
A key that the model doesn't have is refused too.
<!-- /go -->

## Everything on an infolist

<!-- go -->
| Method on the resource | What it does |
| --- | --- |
| `Infolist(items...)` | Sets the infolist and makes the resource viewable. |
| `InfolistColumns(n)` | How many columns the infolist has, from 1 to 12. |
| `WithInfolist(spec)` | Sets an infolist made with `NewInfolist`. |
<!-- /go -->
<!-- rust -->
| Method on the resource | What it does |
| --- | --- |
| `infolist(items)` | Sets the infolist and makes the resource viewable. |
| `infolist_columns(n)` | How many columns the infolist has, from 1 to 12. |
<!-- /rust -->
