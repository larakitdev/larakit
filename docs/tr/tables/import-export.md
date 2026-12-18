---
title: İçe ve dışa aktarma
description: Bir tabloyu bir CSV dosyasına aktarın ve bir dosyadan kayıtları içe aktarın.
---

# İçe ve dışa aktarma

Dışa aktarılabilir (exportable) bir tablonun bir **Export CSV** butonu vardır. Bu buton tablonun sekmesi, araması,
filtreleri ve sıralamasıyla bulduğu her kaydı, her kayıt için bir satır ve her tablo sütunu için bir sütun olarak
indirir. Satırlar işaretliyken toplu aksiyon çubuğunda da yalnızca onlar için bir Export CSV bulunur. Dosya bir
byte-order mark ile başlar, böylece hesap tablosu programları aksanlı harfleri doğru okur. `=`, `+`, `-` ya da `@` ile
başlayan bir değerin önüne `'` eklenir, böylece hesap tablosu onu formül olarak çalıştırmaz.

İçe aktarılabilir (importable) bir tablonun bir **Import CSV** butonu vardır. Kullanıcılar en fazla 10 MB ve 5.000
satırlık bir dosya seçer. Dosyanın ilk satırı sütunları anahtarlarıyla ya da etiketleriyle adlandırır. Fonksiyonunuz
her satırı anahtardan metne bir map olarak alır ve kaydeder; döndürdüğü bir hata satırın numarasının yanında
gösterilir, diğer satırlar yine de içe aktarılır.

```go
// admin/categories.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Categories, CSV dosyası olarak indirilip yüklenebilir.
func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Columns(
			larakit.Text("name", "Name").Sortable().Searchable(),
			larakit.Text("slug", "Slug"),
		).
		Exportable().
		Importable([]larakit.ImportColumn{
			{Key: "name", Label: "Name", Required: true},
			{Key: "slug", Label: "Slug", Required: true},
		}, func(ctx context.Context, row map[string]string) error {
			return model.Create(ctx, &models.Category{Name: row["name"], Slug: row["slug"]})
		})
}
```

```rust
// src/admin/categories.rs
use larakit::{ImportColumn, Resource, text};
use laravel::model::create;

use crate::models::Category;

/// Kategoriler CSV dosyası olarak indirilip yüklenebilir.
pub fn resource() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .columns([
            text("name", "Name", |c: &Category| c.name.clone())
                .sortable(Category::name)
                .searchable(Category::name),
            text("slug", "Slug", |c: &Category| c.slug.clone()),
        ])
        .exportable()
        .importable(
            [
                ImportColumn::new("name", "Name").required(),
                ImportColumn::new("slug", "Slug").required(),
            ],
            |row| async move {
                create!(Category {
                    name: row.get("name").cloned().unwrap_or_default(),
                    slug: row.get("slug").cloned().unwrap_or_default(),
                    sort: 0,
                })
                .await?;
                Ok(())
            },
        )
}
```

Zorunlu bir sütunu olmayan bir dosya, hiçbir satırı okunmadan reddedilir. Dışa aktarma, ekranın `view` iznini
gerektirir ve ekranın [sorgusuna](../resources/listing-records.md#ekrann-eritii-kaytlar) uyar. İçe aktarma `create` iznini ve oluşturma
kuralını gerektirir; bu yüzden [oluşturulamayan](../resources/creating-records.md#yalnzca-dzenleme) bir kaynak içe aktaramaz.
