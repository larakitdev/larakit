---
title: Filtreler
description: Kullanıcıların bir tabloyu select'ler, tarihler, evet ya da hayır seçimleri, toggle'lar ve kendi filtrelerinizle daraltmasını sağlayın.
---

# Filtreler

Filtreler bir kaynağın [tablosunu](../overview.md) bazı kayıtlara daraltır; örneğin bir yazarın taslaklarına. Kullanıcılar
kayıtları bir kelimeyle değil de ne olduklarıyla aradığında filtre ekleyin: bir durum, bir yazar, bir tarih aralığı.
Filtreler tablonun üstündeki Filters butonunun arkasında durur. Seçilenler, tıklanınca kaldırılan çipler olarak
görünür. Her biri tablonun adresinin bir parçasıdır, böylece bir bağlantı tabloyu zaten filtrelenmiş olarak açabilir.

## Eksiksiz bir örnek

Bu yazılar ekranında her yaygın türden birer filtre var.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts, blogun yazılar ekranıdır: /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.TextColumn("title").Searchable(),
			larakit.TextColumn("user.name").Label("Author"),
			larakit.TextColumn("status").Badge().Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.TextColumn("views").Number(0).End(),
			larakit.TextColumn("published_at").Label("Published").Date(),
		).
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Multiple(),
			larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name", nil),
			larakit.DateFilter[models.Post]("published_at", "Published"),
			larakit.YesNoFilter[models.Post]("featured", "Featured"),
			larakit.EmptyFilter[models.Post]("category_id", "Category").Labels("With a category", "Without"),
			larakit.ToggleFilter[models.Post]("popular", "Popular",
				func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
					return q.Where("views", ">=", 1000)
				}),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{
    Choice, Resource, TextColumn, date_filter, empty_filter, select_filter, select_filter_from,
    toggle_filter, yes_no_filter,
};

use crate::models::{Post, User};

/// Blogun yazılar ekranı: /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            TextColumn::make(Post::title).searchable(),
            TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author"),
            TextColumn::make(Post::status)
                .badge()
                .colors([("draft", "warning"), ("published", "success")]),
            TextColumn::make(Post::views).number(0).end(),
            TextColumn::make(Post::published_at).label("Published").date(),
        ])
        .filters([
            select_filter(
                "status",
                "Status",
                Post::status,
                [
                    Choice::new("draft", "Draft"),
                    Choice::new("published", "Published"),
                ],
            )
            .multiple(),
            select_filter_from("user_id", "Author", Post::user_id, User::query, User::name),
            date_filter("published_at", "Published", Post::published_at),
            yes_no_filter(
                "featured",
                "Featured",
                || Post::featured.eq(true),
                || Post::featured.eq(false),
            ),
            empty_filter("category_id", "Category", Post::category_id)
                .labels("With a category", "Without"),
            toggle_filter("popular", "Popular", || Post::views.ge(1000)),
        ])
}
```

`/admin/posts` adresinde Filters butonu altı kontrol içeren bir panel açar: birden çok durumun seçilebildiği bir
select, yazdıkça kullanıcılarda arayan bir yazar select'i, iki tarih kutusu, iki evet-hayır select'i ve bir onay
kutusu. Bir yazarın taslaklarını seçmek adresi `/admin/posts?filter.status=draft&filter.user_id=7` yapar ve tablonun
üstündeki iki çip neyin seçildiğini gösterir.

Her filtrenin bir adı ve bir etiketi vardır. Ad, filtrenin adresteki adı olduğu için kaynakta benzersizdir.
Filtreler birlikte çalışır: bir kayıt hepsinden, ayrıca aramadan ve sekmeden geçmelidir.

## Birden çok değer ve varsayılanlar

Bir select filtresi birden çok değer alabilir; bir kaydın o zaman bunlardan birine sahip olması yeterlidir. Ayrıca
bir arama kutusu olabilir, tarayıcının kendi select'ini kullanabilir ve hiçbir şey seçilmemişken bir placeholder
gösterebilir. Varsayılan değer, tablo açıldığında seçilidir: tek bir değer, birden çok değer alan bir filtre için
bunların bir listesi ya da bir toggle için `"on"`. Kullanıcılar varsayılanı yine de temizleyebilir; filtreyi anan bir
adres de varsayılanın yerini alır.

```go fragment
larakit.SelectFilter[models.Post]("status", "Status",
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
).Multiple().Default([]string{"draft"})
```

```rust fragment
select_filter(
    "status",
    "Status",
    Post::status,
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
)
.multiple()
.default_value(["draft"])
```

Birden çok değeri, arama kutusunu, tarayıcının select'ini ya da placeholder'ı yalnızca select filtresi alır;
tarayıcının select'i de arama yapamaz ve birden çok değer alamaz. Bir filtre yapamayacağı bir şey isterse panel
başlamayı reddeder.

<!-- go -->
### Sütun olmayan bir ad

Bir filtrenin adı, karşılaştırdığı sütundur da. `Column` başka bir sütunu adlandırır, böylece adres kısa kalabilir.
Bir sütunu karşılaştıran filtrelerde çalışır: select, başka bir modelin kaydı, tarihler, evet ya da hayır ve değer
var mı.

```go fragment
larakit.SelectFilterFrom[models.Post, models.Category]("category", "Category", "name", nil).Column("category_id")
```
<!-- /go -->

## Filtrelerin nerede göründüğü

Filtreler Filters butonunun altında bir popover içinde açılır. Tablonun üstünde bir çubukta da durabilir ya da bir
dialog içinde açılabilirler. Her değişiklik tabloyu hemen yeniden yükler; ertelenmiş (deferred) filtrelerde ise
kullanıcılar birkaç seçim yapar, sonra Apply'a tıklar.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	FiltersLayout("above").
	DeferFilters()
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .filters_layout("above")
    .defer_filters()
```

| Yerleşim | Filtrelerin yeri |
| --- | --- |
| `popover` | Filters butonunun altında bir popover içinde. Varsayılan budur. |
| `above` | Tablonun üstünde, Filters butonunun gösterip gizlediği bir çubukta. |
| `modal` | Bir dialog içinde. |

Filtreleri uygulamanızın bir bileşeniyle çizmek için `filters` parçasını değiştirin. Bileşen filtreleri, seçilen
değerleri, birini ayarlayan bir fonksiyonu ve her filtre için Larakit'in kendi kontrolünü alır. Nasıl yapılacağını
[Layout parçaları](../../styling/layout-parts.md) gösterir.

## Adresler

Bir filtre tablonun adresinde `filter.` ve adıyla yazılır. Bir pano ya da kendi bağlantınız bir tabloyu bu yolla
zaten filtrelenmiş olarak açabilir:

| Filtre | Adreste |
|---|---|
| Bir select | `/admin/posts?filter.status=draft` |
| Birden çok değer | `/admin/posts?filter.status=draft&filter.status=published` |
| Başka bir modelin kaydı | `/admin/posts?filter.user_id=7` |
| Tarihler | `/admin/posts?filter.published_at=2026-01-01&filter.published_at=2026-01-31` |
| Bir günden itibaren | `/admin/posts?filter.published_at=2026-01-01&filter.published_at=` |
| Evet ya da hayır | `/admin/posts?filter.featured=yes` |
| Bir toggle | `/admin/posts?filter.popular=on` |

Bir tarih filtresi her zaman iki değer alır, ilk ve son gün; ikisi de boş olabilir. Bir [pano](../../widgets/overview.md)
üzerindeki bağlantı, adresi panelin yolundan sonrası olarak verir; örneğin `posts?filter.status=draft`. Adresin geri
kalanını [Tablolar](../sorting-and-searching.md#adresler) gösterir.

Sunucu kendisine verilen her filtreyi denetler: filtre olmayan bir ad, seçeneklerden biri olmayan bir değer, fazla
sayıda değer ya da gün olmayan bir gün reddedilir.

## Bir filtredeki her şey

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Multiple()` | Birden çok değer seçilmesini sağlar. Bir kaydın bunlardan birine sahip olması yeterlidir. |
| `Searchable()` | Select'e bir arama kutusu koyar. |
| `Native()` | Tarayıcının kendi select'ini kullanır. |
| `Placeholder(text)` | Hiçbir şey seçilmemişken gösterilen metin. |
| `Labels(yes, no)` | Bir evet-hayır ya da değer-var-mı filtresinin iki seçeneğinin adını değiştirir. |
| `Default(value)` | Tablo açıldığında seçili olan değer. |
| `Column(column)` | Filtrenin adı değilse karşılaştırılacak sütun. |
| `Query(query)` | Seçilen değerler için kendi sorgunuz. |
| Kaynakta `Filters(filters...)` | Kaynağın filtreleri. |
| Kaynakta `FiltersLayout(layout)`, `DeferFilters()` | [Filtrelerin nerede göründüğü](#filtrelerin-nerede-grnd). |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `multiple()` | Birden çok değer seçilmesini sağlar. Bir kaydın bunlardan birine sahip olması yeterlidir. |
| `searchable()` | Select'e bir arama kutusu koyar. |
| `native()` | Tarayıcının kendi select'ini kullanır. |
| `placeholder(text)` | Hiçbir şey seçilmemişken gösterilen metin. |
| `labels(yes, no)` | Bir evet-hayır ya da değer-var-mı filtresinin iki seçeneğinin adını değiştirir. |
| `default_value(value)` | Tablo açıldığında seçili olan değer. |
| Kaynakta `filters(filters)` | Kaynağın filtreleri. |
| Kaynakta `filters_layout(layout)`, `defer_filters()` | [Filtrelerin nerede göründüğü](#filtrelerin-nerede-grnd). |
<!-- /rust -->
