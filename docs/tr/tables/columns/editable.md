---
title: Düzenlenebilir sütunlar
description: Bir değeri doğrudan tabloda kaydeden switch'ler, select'ler ve metin kutuları.
---

# Düzenlenebilir sütunlar

Bir sütun, form açılmadan doğrudan tabloda düzenlenebilir: hücrede bir switch, bir select, bir metin kutusu ya da
bir sayı kutusu. Değişiklik yapılır yapılmaz kaydedilir. Bir mağazanın bu ürünler ekranı, bir ürünün adını
değiştirmeyi, stokunu güncellemeyi ve ürünü açıp kapatmayı sağlar:

```go
// admin/products.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products, mağazanın ürünleridir. Ad, stok ve aktiflik tabloda değiştirilebilir.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").
		Icon("tag").
		Columns(
			larakit.TextColumn("name").Sortable().Searchable().EditableText(),
			larakit.TextColumn("sku").Label("SKU").Copyable(),
			larakit.TextColumn("price").Money("EUR").Cents().End(),
			larakit.TextColumn("stock").End().EditableNumber(),
			larakit.IconColumn("active").EditableToggle(),
		).
		// Yalnızca stokta olan ürünler açılabilir.
		AllowEditCell("active", func(_ context.Context, p *models.Product) bool { return p.Stock > 0 })
}
```

```rust
// src/admin/products.rs
use larakit::{IconColumn, Resource, TextColumn};
use laravel::model::update;

use crate::models::Product;

/// Mağazanın ürünleri. Ad, stok ve aktiflik tabloda değiştirilebilir.
pub fn resource() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("tag")
        .columns([
            TextColumn::make(Product::name)
                .sortable()
                .searchable()
                .editable_text(|mut product: Product, name: String| async move {
                    update!(product { name: name }).await?;
                    Ok(product)
                }),
            TextColumn::make(Product::sku).label("SKU").copyable(),
            TextColumn::make(Product::price).money("EUR").cents().end(),
            TextColumn::make(Product::stock)
                .end()
                .editable_number(|mut product: Product, stock: f64| async move {
                    update!(product { stock: stock as i64 }).await?;
                    Ok(product)
                }),
            IconColumn::make(Product::active)
                .editable_toggle(|mut product: Product, active: bool| async move {
                    update!(product { active: active }).await?;
                    Ok(product)
                })
                // Yalnızca stokta olan ürünler açılabilir.
                .allow_edit(|_, p: &Product| p.stock > 0),
        ])
}
```

<!-- go -->
Larakit değeri modelin alanına yazar ve kaydı, satırı kilitleyen bir transaction içinde kaydeder. Alanın türü uymalı:
toggle için bir `bool`, metin için bir `string`, sayı kutusu için bir sayı. `category.name` gibi ilişkili bir sütun ya
da kaydedilmeden önce işlenmesi gereken bir değer, `UpdateCell` ile kendi fonksiyonunuzu alır:

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Columns(larakit.TextColumn("category.name").Label("Category").EditableText()).
	UpdateCell("category.name", func(ctx context.Context, p *models.Post, value any) error {
		name, _ := value.(string)
		c, err := model.Query[models.Category]().WhereEq("name", name).First(ctx)
		if err != nil {
			return err
		}
		p.CategoryID = &c.ID
		return nil
	})
```

Larakit kaydı fonksiyonunuzdan sonra kaydeder.
<!-- /go -->
<!-- rust -->
Her `editable_*` metodu yeni değeri kaydeden ve kaydedilen kaydı döndüren fonksiyonu alır. Bu fonksiyon satırı
kilitleyen bir transaction içinde, Larakit değerin doğru türde olduğunu denetledikten sonra çalışır: toggle için
doğru ya da yanlış, metin kutusu için metin, sayı kutusu için bir sayı, select için seçeneklerden biri.
<!-- /rust -->

Bir hücreyi düzenlemek ekranın `update` iznini, kaydı değiştirme kuralını ve varsa hücrenin kendi kuralını
gerektirir. Bir select yalnızca kendi seçeneklerini sunar; başka her değer reddedilir:

```go fragment
larakit.TextColumn("status").Badge().EditableSelect(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
)
```

```rust fragment
TextColumn::make(Post::status).badge().editable_select(
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
    |mut post: Post, value: serde_json::Value| async move {
        let status = value.as_str().unwrap_or("draft").to_string();
        update!(post { status: status }).await?;
        Ok(post)
    },
)
```
