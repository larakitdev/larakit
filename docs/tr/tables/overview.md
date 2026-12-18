---
title: Tablolar
description: Bir kaynağın tablosu: sayfalar, sekmeler, gizlenebilen sütunlar, satır butonları, görünüm ve her ayar.
---

# Tablolar

Her kaynak kayıtlarını bir tabloda gösterir. Hiçbir ayar yapmasanız da tabloda 25 kayıtlık sayfalar, tıklanınca
kaydı açan satırlar, [toplu aksiyonlar](../actions/overview.md) için onay kutuları bulunur; telefonda da her kayıt bir karta
dönüşür. Bu sayfa sayfaları, sekmeleri, satır butonlarını ve tablonun görünümünü anlatır.
[Sıralama ve arama](sorting-and-searching.md), [gruplama ve yeniden sıralama](grouping.md) ve [CSV dosyaları](import-export.md)
kendi sayfalarında; [sütunların](columns/overview.md) ve [filtrelerin](filters/overview.md) de kendi sayfaları var.

<img alt="Demo mağazanın siparişler tablosu" src="../../images/table.png">

## Eksiksiz bir tablo

Bu yazılar tablosu sıralanır ve aranır, en yeni yazılarla başlar, yayımlanmış yazılar ve taslaklar için sekmeleri
vardır, satırlarını duruma göre gruplayabilir ve bir CSV dosyası olarak indirilebilir.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts, blogun yazılarının tablosudur.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.TextColumn("title").Sortable().Searchable(),
			larakit.TextColumn("user.name").Label("Author").Sortable().Searchable(),
			larakit.TextColumn("status").Badge().Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.TextColumn("views").Number(0).End().Sortable(),
			larakit.TextColumn("published_at").Label("Published").Date().Sortable(),
			larakit.TextColumn("created_at").Label("Created").DateTime().Hidden(),
		).
		DefaultSort("-published_at").
		PerPage(25, 50, 100).
		Tabs(
			larakit.NewTab[models.Post]("all", "All").Default(),
			larakit.NewTab[models.Post]("published", "Published").Icon("check").Color("success").
				Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
					return q.WhereEq("status", "published")
				}),
			larakit.NewTab[models.Post]("drafts", "Drafts").Color("warning").
				Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
					return q.WhereEq("status", "draft")
				}),
		).
		Groups(larakit.GroupBy{Key: "status", Label: "Status", Collapsible: true}).
		Exportable().
		Striped().
		Empty("No posts yet", "Write the first one with New.")
}
```

```rust
// src/admin/posts.rs
use larakit::{GroupBy, Resource, Tab, TextColumn, contains};
use laravel::db;
use laravel::model::Relation;

use crate::models::{Post, User};

/// Blogun yazılarının tablosu.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            TextColumn::make(Post::title).sortable().searchable(),
            TextColumn::computed("user.name", |p: &Post| p.user.name.clone())
                .label("Author")
                .sortable_by(|| {
                    db::table("users")
                        .select([User::name])
                        .filter(User::id.eq(Post::user_id))
                })
                .searchable_by(|text| Post::user.exists_where(contains(User::name, text))),
            TextColumn::make(Post::status)
                .badge()
                .colors([("draft", "warning"), ("published", "success")]),
            TextColumn::make(Post::views).number(0).end().sortable(),
            TextColumn::make(Post::published_at).label("Published").date().sortable(),
            TextColumn::make(Post::created_at).label("Created").date_time().hidden(),
        ])
        .default_sort("-published_at")
        .per_page([25, 50, 100])
        .tabs([
            Tab::new("all", "All").default(),
            Tab::new("published", "Published")
                .icon("check")
                .color("success")
                .query(|q| q.filter(Post::status.eq("published"))),
            Tab::new("drafts", "Drafts")
                .color("warning")
                .query(|q| q.filter(Post::status.eq("draft"))),
        ])
        .groups([GroupBy::new("status", "Status").collapsible(true)])
        .exportable()
        .striped()
        .empty("No posts yet", "Write the first one with New.")
}
```

`/admin/posts` adresinde tablo en yeni yazıları başta, sayfa başına 25 yazı olarak gösterir. Üstünde her biri kendi
sayısıyla All, Published ve Drafts sekmeleri, bir arama kutusu ve gruplama, gizli Created sütunu ve Export CSV için
butonlar vardır. Title, Author, Views ve Published başlıkları tabloyu sıralar. Her seçim adrese yazılır, örneğin
`/admin/posts?tab=drafts&sort=title`; böylece tarayıcının geri butonu da paylaşılan bir bağlantı da aynı görünümü
açar.

## Sayfalar

Aksini söylemezseniz bir sayfada 25 kayıt bulunur. Bir boyut listesi kullanıcıların seçmesini sağlar; tablo
listedeki ilk boyutla başlar. Varsayılan bir boyut, listeden başka bir boyutla başlatır. Listesiz, tek başına
varsayılan boyut ise seçenek sunmadan boyutu belirler. Bir sayfada 1 ile 500 arası kayıt olur.

```go fragment
PerPage(10, 25, 50).DefaultPerPage(25)
```

```rust fragment
.per_page([10, 25, 50]).default_per_page(25)
```

Alt kısım sayfayı, kayıt sayısını ve seçilecek boyutu gösterir. Adresi `?page=2&perPage=50` biçimindedir.

## Sekmeler

Sekmeler tablonun üstünde durur. Her biri tabloyu kendi sorgusuyla daraltır ve seçili arama ve filtrelerle sayılmış
kayıt sayısını gösterir. Önce varsayılan sekme açılır; yoksa ilk sekme. Bir sekmenin rengi bir tondur: `gray`,
`primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` ya da `cyan`.

```go fragment
larakit.NewTab[models.Post]("drafts", "Drafts").
	Icon("edit").
	Color("warning").
	Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.WhereEq("status", "draft")
	})
```

```rust fragment
Tab::new("drafts", "Drafts")
    .icon("edit")
    .color("warning")
    .query(|q| q.filter(Post::status.eq("draft")))
```

Bir sekmenin adresi `?tab=drafts` biçimindedir. Varsayılan sekme adrese yazılmaz.

## Gizlenebilen sütunlar

Açılıp kapatılabilir (toggleable) bir sütunu, tablonun üstündeki Columns butonuyla herkes kendisi için gizleyebilir.
Gizli (hidden) bir sütun da aynısını yapar, ama gizli başlar. Tarayıcı her kişinin seçimini hatırlar.

```go fragment
larakit.TextColumn("category.name").Label("Category").Toggleable()
larakit.TextColumn("created_at").Label("Created").DateTime().Hidden()
```

```rust fragment
TextColumn::make(Post::views).toggleable()
TextColumn::make(Post::created_at).label("Created").date_time().hidden()
```

Columns butonu yalnızca tabloda böyle bir sütun varsa görünür.

## View ve Edit butonları

Kişi kaydı değiştirebiliyorsa her satırda bir Edit butonu, kaynak görüntülenebilirse bir View butonu bulunur.
Görünümlerini değiştirebilirsiniz. Boş bıraktığınız alanlar butonun mevcut değerini korur.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	ViewButton(larakit.Button{InMenu: true}).
	EditButton(larakit.Button{Label: "Change", Icon: "edit", Color: "primary"})
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .view_button(Button {
        in_menu: true,
        ..Button::default()
    })
    .edit_button(Button {
        label: "Change",
        icon: "edit",
        color: "primary",
        ..Button::default()
    })
```

<!-- go -->
| Alan | Ne yapar |
|---|---|
| `Label` | Metin. |
| `Icon` | İkon, örneğin `eye` ya da `edit`. |
| `Color` | İkonun ve metnin rengi; yukarıdaki tonlardan biri. |
| `Variant` | Stil: `solid`, `soft`, `outline`, `ghost` ya da `link`. |
| `Size` | `xs`, `sm`, `md` ya da `lg`. |
| `IconOnly` | Yalnızca ikonu gösterir; etiket tooltip olur. |
| `NoIcon` | Yalnızca etiketi gösterir. |
| `InMenu` | Butonu satırın ⋮ menüsüne koyar. |

Bir buton hem `IconOnly` hem `NoIcon` olamaz.
<!-- /go -->
<!-- rust -->
| Alan | Ne yapar |
|---|---|
| `label` | Metin. |
| `icon` | İkon, örneğin `eye` ya da `edit`. |
| `color` | İkonun ve metnin rengi; yukarıdaki tonlardan biri. |
| `variant` | Stil: `solid`, `soft`, `outline`, `ghost` ya da `link`. |
| `size` | `xs`, `sm`, `md` ya da `lg`. |
| `icon_only` | Yalnızca ikonu gösterir; etiket tooltip olur. |
| `no_icon` | Yalnızca etiketi gösterir. |
| `in_menu` | Butonu satırın ⋮ menüsüne koyar. |

Bir buton hem `icon_only` hem `no_icon` olamaz.
<!-- /rust -->

Bir kayıt için kendi butonlarınız [aksiyonlardır](../actions/overview.md); onlar da aynı şekilde yerleştirilip renklendirilebilir.

## Toplu aksiyonlar

Her satırın bir onay kutusu vardır. Bazıları işaretlenince bir çubuk toplu aksiyonları gösterir. Bütün bir sayfa
işaretlendiğinde bir bağlantı, arama ve filtrelerin bulduğu her kaydı, her sayfada seçer. Silinebilir bir kaynağın
toplu bir Delete aksiyonu vardır. Kendinizinkini nasıl ekleyeceğinizi [Aksiyonlar](../actions/overview.md) gösterir.

## Görünüm

<!-- go -->
| Metot | Ne yapar |
|---|---|
| `Striped()` | Her ikinci satıra bir arka plan verir. |
| `Poll(30 * time.Second)` | Tarayıcı sekmesi görünürken tabloyu belirli aralıklarla yeniden yükler. En kısa aralık bir saniyedir. |
| `Empty(heading, description)` | Boş bir tablonun ne diyeceği. Varsayılanı "Nothing found." |
| `TextButtons()` | Tablonun üstündeki, aksi halde ikon olan Filters ve Columns gibi butonları yazıyla gösterir. |
| `IconActions()` | Bir satırın butonlarını yalnızca ikon olarak gösterir. İkonu olmayan bir buton metnini korur. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `striped()` | Her ikinci satıra bir arka plan verir. |
| `poll(Duration::from_secs(30))` | Tarayıcı sekmesi görünürken tabloyu belirli aralıklarla yeniden yükler. En kısa aralık bir saniyedir. |
| `empty(heading, description)` | Boş bir tablonun ne diyeceği. Varsayılanı "Nothing found." |
| `text_buttons()` | Tablonun üstündeki, aksi halde ikon olan Filters ve Columns gibi butonları yazıyla gösterir. |
| `icon_actions()` | Bir satırın butonlarını yalnızca ikon olarak gösterir. İkonu olmayan bir buton metnini korur. |
<!-- /rust -->

## Telefonlar

Dar bir ekranda her kayıt, her satırında bir etiket ve bir değer olan bir karta dönüşür. Bunun için hiçbir şey
ayarlamanız gerekmez.

## Tabloyu kendiniz çizmek

Larakit tabloyu kendi React bileşenleriyle çizer; bir uygulama bunları kendi bileşenleriyle değiştirebilir: tüm
`table`, her `cell`, `filters`, `pagination`, `tabs`, `empty` durumu ve her `badge`. Bir sütunun hücrelerinin de
kendi bileşeni olabilir. Nasıl yapılacağını [Layout parçaları](../styling/layout-parts.md), bir sütunun kendi bileşenini de
[Sütunlar](columns/custom.md#kendi-hcreleriniz) anlatır.

## Bir tablodaki her şey

<!-- go -->
| Kaynaktaki metot | Bölüm |
|---|---|
| `DefaultSort(key)` | [Sıralama](sorting-and-searching.md#sralama) |
| `PerPage(sizes...)`, `DefaultPerPage(n)` | [Sayfalar](#sayfalar) |
| `NewTab[T](name, label)` ve onun `Icon`, `Color`, `Default`, `Query` metotlarıyla `Tabs(tabs...)` | [Sekmeler](#sekmeler) |
| `Groups(groups...)`, `DefaultGroup(key, dir)` | [Satırları gruplama](grouping.md#satrlar-gruplama) |
| `Reorderable(column)` | [Satırları yeniden sıralama](grouping.md#satrlar-yeniden-sralama) |
| `Exportable()`, `Importable(columns, fn)` | [CSV dışa aktarma ve içe aktarma](import-export.md) |
| `ViewButton(b)`, `EditButton(b)` | [View ve Edit butonları](#view-ve-edit-butonlar) |
| `Striped()`, `Poll(d)`, `Empty(heading, text)`, `TextButtons()`, `IconActions()` | [Görünüm](#grnm) |
| Bir sütunda `Sortable()`, `Searchable()`, `Toggleable()`, `Hidden()` | [Sütunlar](columns/overview.md) |
<!-- /go -->
<!-- rust -->
| Kaynaktaki metot | Bölüm |
|---|---|
| `default_sort(key)` | [Sıralama](sorting-and-searching.md#sralama) |
| `per_page(sizes)`, `default_per_page(n)` | [Sayfalar](#sayfalar) |
| `Tab::new(name, label)` ve onun `icon`, `color`, `default`, `query` metotlarıyla `tabs(tabs)` | [Sekmeler](#sekmeler) |
| `groups(groups)`, `default_group(key, dir)` | [Satırları gruplama](grouping.md#satrlar-gruplama) |
| `reorderable(column)`, `reorderable_with(column, save)` | [Satırları yeniden sıralama](grouping.md#satrlar-yeniden-sralama) |
| `exportable()`, `importable(columns, save)` | [CSV dışa aktarma ve içe aktarma](import-export.md) |
| `view_button(b)`, `edit_button(b)` | [View ve Edit butonları](#view-ve-edit-butonlar) |
| `striped()`, `poll(d)`, `empty(heading, text)`, `text_buttons()`, `icon_actions()` | [Görünüm](#grnm) |
| Bir sütunda `sortable`, `sortable_by`, `searchable`, `searchable_by`, `toggleable`, `hidden` | [Sütunlar](columns/overview.md) |
<!-- /rust -->
