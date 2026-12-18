---
title: Gruplama ve yeniden sıralama
description: Bir tablonun satırlarını gruplayın ve insanların onları sürükleyerek yeniden sıralamasına izin verin.
---

# Gruplama ve yeniden sıralama

Satırlar başlıkların altında gruplanabilir; yeniden sıralanabilen bir tablo da insanların onları kendi sıralarına koymasına izin verir.

## Satırları gruplama

Gruplar, satırların bir sütuna göre, her değer için bir başlıkla gruplanmasını sağlar. Daraltılabilir (collapsible)
bir grup katlanabilir. Varsayılan bir grup, tabloyu `"asc"` ya da `"desc"` yönünde, zaten gruplanmış olarak açar.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Groups(
		larakit.GroupBy{Key: "status", Label: "Status", Collapsible: true},
		larakit.GroupBy{Key: "user.name", Label: "Author"},
	).
	DefaultGroup("status", "asc")
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .groups([
        GroupBy::new("status", "Status").collapsible(true),
        GroupBy::new("user.name", "Author"),
    ])
    .default_group("status", "asc")
```

Satırlar önce gruba göre sıralanır, böylece bir grubun satırları bir arada kalır. Adres
`?group=status&groupDir=desc` biçimindedir.

## Satırları yeniden sıralama

Yeniden sıralanabilir (reorderable) bir tablonun bir Reorder butonu vardır. Bu açıkken kullanıcılar satırları
sürükleyerek yeni bir sıraya koyar; Larakit de modelin bir tamsayı sütununa tek bir transaction içinde 1, 2, 3 diye
yazar. Tablonun sırayı göstermesi için onu bu sütuna göre sıralayın.

<!-- go -->
```go
// admin/categories.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Categories, blogun kategorileridir; kullanıcıların sürükleyerek verdiği sırayla.
func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Icon("folder").
		Columns(
			larakit.TextColumn("name").Searchable(),
			larakit.TextColumn("slug"),
			larakit.TextColumn("sort").Label("Order").Sortable(),
		).
		DefaultSort("sort").
		PerPage(500).
		Reorderable("sort")
}
```
<!-- /go -->
<!-- rust -->
```rust
// src/admin/categories.rs
use larakit::{Resource, TextColumn};

use crate::models::Category;

/// Blogun kategorileri; kullanıcıların sürükleyerek verdiği sırayla.
pub fn resource() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .icon("folder")
        .columns([
            TextColumn::make(Category::name).searchable(),
            TextColumn::make(Category::slug),
            TextColumn::make(Category::sort).label("Order").sortable(),
        ])
        .default_sort("sort")
        .per_page([500])
        .reorderable(Category::sort)
}
```

Sırayı kendiniz yazmak için `reorderable_with`, sütunu ve kayıtların anahtarlarını yeni sıralarıyla alan async bir
fonksiyonu alır.
<!-- /rust -->

Yeniden sıralama, gösterdiği sayfanın satırlarını 1'den başlayarak numaralar; bu yüzden örnekteki 500 kayıtlık
sayfa gibi, tüm kayıtları tek sayfada tutun. Ekranın `update` iznini ve yeri değişen her kayıt için değiştirme
kuralını gerektirir.
