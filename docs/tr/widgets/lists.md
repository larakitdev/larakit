---
title: Listeler
description: Bir modelin en fazla 100 kaydı, sütunlarda.
---

# Listeler

Bir liste, bir modelin 1 ile 100 arasındaki bir sayıya kadar kaydını sütunlarda gösterir. Sorgusu kayıtları seçer ve
sıralar; sütunları bir tablonunkilerle aynıdır (bkz. [Sütunlar](../tables/columns/overview.md)).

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
`user.name` gibi sütun anahtarlarındaki ilişkiler bütün liste için tek seferde yüklenir. `Screen("posts")` her
satırın kaydını o ekranda açmasını sağlar. Yazılar ekranını göremeyen bir ziyaretçi listeyi de görmez.
<!-- /go -->
<!-- rust -->
Sütunların okuduğu ilişkileri, buradaki `.with(Post::user)` gibi, sorguda yükleyin. `.screen("posts")` her satırın
kaydını o ekranda açmasını sağlar. Yazılar ekranını göremeyen bir ziyaretçi listeyi de görmez.
<!-- /rust -->
Kayıtları bu şekilde yalnızca bir liste açabilir.
