---
title: Filtreler
description: Kullanıcıların bir tabloyu select'ler, tarihler, evet ya da hayır seçimleri, toggle'lar ve kendi filtrelerinizle daraltmasını sağlayın.
---

# Filtreler

Filtreler bir kaynağın [tablosunu](tables.md) bazı kayıtlara daraltır; örneğin bir yazarın taslaklarına. Kullanıcılar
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
			larakit.Text("title", "Title").Searchable(),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("views", "Views").Number(0).End(),
			larakit.Text("published_at", "Published").Date(),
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
    Choice, Resource, badge, date_filter, empty_filter, select_filter, select_filter_from, text,
    toggle_filter, yes_no_filter,
};

use crate::models::{Post, User};

/// Blogun yazılar ekranı: /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("views", "Views", |p: &Post| p.views).number(0).end(),
            text("published_at", "Published", |p: &Post| {
                p.published_at.map(|t| t.to_string())
            })
            .date(),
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

## Filtre türleri

<!-- go -->
| Filtre | Tuttuğu kayıtlar |
| --- | --- |
| `SelectFilter[T](name, label, choices...)` | Sütunu seçilen bir değere sahip olanlar. |
| `SelectFilterFrom[T, R](name, label, column, query)` | Başka bir modelin seçilen kaydına (örneğin bir yazara) ait olanlar. |
| `DateFilter[T](name, label)` | Sütunu iki gün arasında olanlar. |
| `YesNoFilter[T](name, label)` | Doğru-yanlış sütunu doğru ya da yanlış olanlar. |
| `EmptyFilter[T](name, label)` | Sütununda bir değer olanlar ya da olmayanlar. |
| `ToggleFilter[T](name, label, query)` | Onay kutusu açıkken sorgunuzun seçtikleri. |
| `SelectFilter(...).Query(query)` | Seçilen değerler için sorgunuzun seçtikleri. |
<!-- /go -->
<!-- rust -->
| Filtre | Tuttuğu kayıtlar |
| --- | --- |
| `select_filter(name, label, column, choices)` | Sütunu seçilen bir değere sahip olanlar. |
| `select_filter_from(name, label, column, query, shown)` | Başka bir modelin seçilen kaydına (örneğin bir yazara) ait olanlar. |
| `date_filter(name, label, column)` | Sütunu iki gün arasında olanlar. |
| `yes_no_filter(name, label, yes, no)` | "Evet" koşulunu ya da "hayır" koşulunu sağlayanlar. |
| `empty_filter(name, label, column)` | Sütununda bir değer olanlar ya da olmayanlar. |
| `toggle_filter(name, label, condition)` | Onay kutusu açıkken koşulunuzun seçtikleri. |
| `custom_filter(name, label, choices, condition)` | Seçilen değerler için koşulunuzun seçtikleri. |
<!-- /rust -->

### Select

Bir select filtresi, sütunu seçilen değerlerden birine sahip kayıtları tutar. Seçeneklerden biri olmayan bir değer
reddedilir.

<!-- go -->
Filtrenin adı sütundur; bu sütun metin ya da tam sayı tutmalıdır.
<!-- /go -->
<!-- rust -->
Sütun etiketten sonra gelir, bu yüzden ad serbesttir.
<!-- /rust -->

Bir seçeneğin bir grup başlığı ve bir açıklaması da olabilir, seçenek devre dışı da bırakılabilir. Seçenekleri
[Select'ler ve ilişkiler](selects-and-relations.md) anlatır.

### Başka bir modelin kaydı

Başka bir modelin kayıtlarından oluşan bir select, seçilen kayda ait kayıtları tutar; örneğin bir yazarın yazıları.
Seçenekleri sunucudan gelir ve sunucu kullanıcılar yazdıkça onlarda arar; bu yüzden uzun listelere uyar.

<!-- go -->
Filtrenin adı, diğer kaydın anahtarını tutan sütundur (burada `user_id`); `"name"` ise kullanıcının, insanların
gördüğü sütunudur. Son argüman seçilebilecek kayıtları daraltır; `nil` hepsini sunar:

```go fragment
larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name",
	func(_ context.Context, q *model.Builder[models.User]) *model.Builder[models.User] {
		return q.WhereNotNull("team_id")
	})
```
<!-- /go -->
<!-- rust -->
`Post::user_id` diğer kaydın anahtarını tutan sütun, `User::name` ise kullanıcının, insanların gördüğü sütunudur.
Hangi kayıtların seçilebileceğine sorgu karar verir. Yalnızca bazılarını sunmak için onu daraltın:

```rust fragment
select_filter_from(
    "user_id",
    "Author",
    Post::user_id,
    || User::query().filter(User::team_id.expr().is_not_null()),
    User::name,
)
```
<!-- /rust -->

### Tarihler

Bir tarih filtresi, sütunu iki gün arasında olan kayıtları, iki gün de dahil olmak üzere tutar. Bir günden
itibaren ya da bir güne kadar her şeyi tutmak için günlerden biri boş bırakılabilir. Günler UTC gece yarısında
başlar. Sütun zamanda bir anı tutar ve boş olabilir.

### Evet ya da hayır

Evet-hayır filtresi, "Yes" ve "No" seçenekli bir select'tir. Etiketleri bu seçeneklerin adını değiştirir.

<!-- go -->
`YesNoFilter`, `true` ya da `false` tutan bir sütunu okur. `EmptyFilter` bir sütunda değer olup olmadığını sorar:
"Yes" sütunun null olmadığı kayıtları, "No" null olduklarını tutar.
<!-- /go -->
<!-- rust -->
`yes_no_filter` "evet" için bir koşul, "hayır" için bir koşul alır; böylece her şeyi sorabilir. `empty_filter` bir
sütunda değer olup olmadığını sorar: "Yes" sütunun null olmadığı kayıtları, "No" null olduklarını tutar.
<!-- /rust -->

### Toggle

Toggle bir onay kutusudur. Açıkken sorgunuzun seçtiği kayıtları tutar.

<!-- go -->
Sorgu isteğin context'ini alır, bu yüzden kimin giriş yaptığına göre değişebilir. Bu filtre, tabloya bakan kişinin
yazılarını tutar:

```go fragment
larakit.ToggleFilter[models.Post]("mine", "Only mine",
	func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		var id int64
		if u := auth.User[models.User](ctx); u != nil {
			id = u.ID
		}
		return q.WhereEq("user_id", id)
	})
```
<!-- /go -->
<!-- rust -->
Koşul isteği almaz, bu yüzden herkes için aynıdır. Kimin giriş yaptığına bağlı kayıtlar için kaynağın
[sorgusunu](overview.md#ekrann-eritii-kaytlar) daraltın ya da bir [sekme](tables.md#sekmeler) kullanın.
<!-- /rust -->

### Kendi filtreleriniz

<!-- go -->
Seçilen değerlerin hangi kayıtları tutacağına kendiniz karar vermek için bir select filtresine bir `Query` verin.
Filtrenin adı o zaman serbesttir: bir sütun olması gerekmez.

```go fragment
larakit.SelectFilter[models.Post]("reach", "Reach",
	larakit.Choice{Value: "small", Label: "Under 100 views"},
	larakit.Choice{Value: "large", Label: "100 views or more"},
).Query(func(_ context.Context, q *model.Builder[models.Post], values []string) *model.Builder[models.Post] {
	if values[0] == "small" {
		return q.Where("views", "<", 100)
	}
	return q.Where("views", ">=", 100)
})
```
<!-- /go -->
<!-- rust -->
Seçilen değerlerin hangi kayıtları tutacağına kendiniz karar vermek için `custom_filter` kullanın. Seçenekleri ve
seçilen değerleri bir koşula çeviren bir fonksiyonu alır.

```rust fragment
custom_filter(
    "reach",
    "Reach",
    [
        Choice::new("small", "Under 100 views"),
        Choice::new("large", "100 views or more"),
    ],
    |values| {
        if values[0] == "small" {
            Post::views.lt(100)
        } else {
            Post::views.ge(100)
        }
    },
)
```
<!-- /rust -->

`values` seçilen değerleri tutar: bir tane ya da filtre birden çok değer alıyorsa birkaç tane. Hiçbir zaman boş
değildir ve Larakit her değerin seçeneklerden biri olduğunu zaten denetlemiştir.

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
[Layout parçaları](../panel/parts.md) gösterir.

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

Bir tarih filtresi her zaman iki değer alır, ilk ve son gün; ikisi de boş olabilir. Bir [pano](../dashboards.md)
üzerindeki bağlantı, adresi panelin yolundan sonrası olarak verir; örneğin `posts?filter.status=draft`. Adresin geri
kalanını [Tablolar](tables.md#adresler) gösterir.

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
