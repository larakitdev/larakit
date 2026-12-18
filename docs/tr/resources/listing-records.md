---
title: Kayıtları listeleme
description: Bir kaynağın ekranının hangi kayıtlara eriştiği ve bir satıra tıklamanın neyi açtığı.
---

# Kayıtları listeleme

## Ekranın eriştiği kayıtlar

Ekranın her sorgusu tek bir yerden başlar: tablo, form, aksiyonlar, toplu aksiyonlar, dışa aktarma, genel arama ve
görüntüleme sayfası. Sorguyu orada daraltırsanız ekran diğer kayıtlara hiçbir şekilde, adresle bile erişemez.
Sorgu isteği alır, bu yüzden kimin giriş yaptığına göre değişebilir. Bu ekran herkese kendi yazılarını gösterir:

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

// MyPosts, giriş yapan kişinin yazılarını listeler.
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

/// Giriş yapan kişinin yazıları.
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
Önce `Resource::new`'a verilen fonksiyon çalışır, `.query(...)` de onun döndürdüğünü daraltır.
<!-- /rust -->

## Bir kaydı açmak

Bir satıra tıklamak kaydı açar: kaynak görüntülenebilirse [görüntüleme sayfasını](viewing-records.md),
değilse kişi kaydı değiştirebiliyorsa formunu. Bir butona, bir bağlantıya ya da kopyalanabilir bir değere tıklamak
bunun yerine kendi işini yapar; metin seçmek de öyle.

Kayıt kendi adresinde açılır, örneğin `/admin/posts/7/edit`. Nerede açılacağı (bir dialog içinde, bir drawer içinde
ya da kendi sayfasında) panelin bir ayarıdır. Bkz. [Temalar ve layout](../styling/themes-and-layout.md).
