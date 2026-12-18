---
title: Lists
description: Up to 100 records of one model, in columns.
---

# Lists

A list shows up to a number of records of one model, from 1 to 100, in columns. Its query chooses and orders them,
and its columns are the same as a table's (see [Columns](../tables/columns/overview.md)).

```go
// admin/latest_posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// LatestPosts lists the five newest posts. A click on one opens it on the posts screen.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest-posts", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	},
		larakit.TextColumn("title"),
		larakit.TextColumn("user.name").Label("Author"),
		larakit.TextColumn("status").Badge().Colors(map[string]string{"draft": "warning", "published": "success"}),
		larakit.TextColumn("created_at").Label("Written").Since(),
	).Screen("posts").Link("View all", "posts")
}
```

```rust
// src/admin/latest_posts.rs
use larakit::{TextColumn, Widget, list};

use crate::models::Post;

/// Lists the five newest posts. A click on one opens it on the posts screen.
pub fn widget() -> Widget {
    list(
        "latest-posts",
        "Latest posts",
        5,
        || Post::query().with(Post::user).order_by(Post::created_at.desc()),
        [
            TextColumn::make(Post::title),
            TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author"),
            TextColumn::make(Post::status)
                .badge()
                .colors([("draft", "warning"), ("published", "success")]),
            TextColumn::make(Post::created_at).label("Written").since(),
        ],
    )
    .screen("posts")
    .link("View all", "posts")
}
```

<!-- go -->
Relationships in column keys, such as `user.name`, are loaded for the whole list at once. `Screen("posts")` makes
each row open its record on that screen. A visitor who may not see the posts screen doesn't see the list either.
<!-- /go -->
<!-- rust -->
Load the relationships the columns read in the query, as `.with(Post::user)` does here. `.screen("posts")` makes
each row open its record on that screen. A visitor who may not see the posts screen doesn't see the list either.
<!-- /rust -->
Only a list can open records this way.
