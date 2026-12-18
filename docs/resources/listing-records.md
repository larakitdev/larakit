---
title: Listing records
description: Which records a resource's screen reaches, and what a click on a row opens.
---

# Listing records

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
		Columns(larakit.TextColumn("title").Searchable())
}
```

```rust
// src/admin/my_posts.rs
use larakit::{Resource, TextColumn};

use crate::models::Post;

/// The posts of whoever is signed in.
pub fn resource() -> Resource<Post> {
    Resource::new("my-posts", "My posts", Post::query)
        .query(|request, q| {
            let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
            q.filter(Post::user_id.eq(id.unwrap_or_default()))
        })
        .columns([TextColumn::make(Post::title).searchable()])
}
```

<!-- rust -->
The function given to `Resource::new` runs first, and `.query(...)` narrows what it returns.
<!-- /rust -->

## Opening a record

A click on a row opens the record: its [view page](viewing-records.md) if the resource is viewable, otherwise
its form if the person may change it. A click on a button, a link or a copyable value does its own thing instead,
and so does selecting text.

The record opens at its own address, such as `/admin/posts/7/edit`. Where it opens, in a dialog, a drawer or on a
page of its own, is a setting of the panel. See [Themes and layout](../styling/themes-and-layout.md).
