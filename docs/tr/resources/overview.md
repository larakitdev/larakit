---
title: Kaynaklar
description: Kaynak, tek bir model için tek bir ekrandır; bir tablo, bir form ve kimin neyi yapabileceğini belirleyen kurallardan oluşur.
---

# Kaynaklar

Kaynak (resource), panelde tek bir modele ait ekrandır; örneğin bir blogun yazıları. Panelde yönetilen her kayıt
türü için bir kaynak gerekir. Bir kaynak size şunları verir:

- panelin menüsünde bir giriş,
- kayıtların arama, sıralama, filtre ve sayfalarıyla birlikte bir tablosu,
- bir form verirseniz kayıt oluşturmak ve değiştirmek için bir form,
- isterseniz bir Delete butonu, bir görüntüleme sayfası ve aksiyonlar,
- kimin görebileceğini, oluşturabileceğini, değiştirebileceğini ve silebileceğini belirleyen, her istekte sunucuda
  denetlenen kurallar.

Bu sayfa kaynağın kendisini anlatır. Tablonun, sütunların ve filtrelerin her birinin kendi sayfası var:
[Tablolar](../tables/overview.md), [Sütunlar](../tables/columns/overview.md) ve [Filtreler](../tables/filters/overview.md).

## Eksiksiz bir kaynak

Bu dosya bir blogun yazılar ekranıdır. Yazıları listeler; aramayı, sıralamayı ve filtrelemeyi sağlar; bir yazıyı
yazmak ve değiştirmek için bir formu vardır.

<!-- go -->
```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts, blogun yazılar ekranıdır: /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Group("Blog").
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author").Sortable(),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("published_at", "Published").Date().Sortable(),
		).
		DefaultSort("-published_at").
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			),
		).
		Form(func(in models.PostInput, p *models.Post) {
			p.Title, p.Slug, p.Body = in.Title, in.Slug, in.Body
			p.Status, p.UserID = in.Status, in.UserID
		},
			larakit.TextInput("title").Required(),
			larakit.TextInput("slug"),
			larakit.Textarea("body"),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
		).
		Deletable()
}
```

Bir sütunun anahtarı, modelin snake case yazılmış sütunudur; `user.name` ise yazının `User` ilişkisini izler.
Larakit uygulama başlarken her anahtarı modele karşı denetler ve sütunların andığı ilişkileri yükler. `Form`, formun
gönderdiğini `models.PostInput` kurallarıyla doğrular ve verilen fonksiyon bunu yazıya kopyalar.
<!-- /go -->

<!-- rust -->
```rust
// src/admin/posts.rs
use larakit::{
    Choice, Resource, Select, SelectFrom, TextInput, Textarea, badge, select_filter, text,
};
use laravel::model::{create, update};

use crate::models::{Post, PostInput, User};

/// Blogun yazılar ekranı: /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .group("Blog")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("published_at", "Published", |p: &Post| {
                p.published_at.map(|t| t.to_string())
            })
            .date()
            .sortable(Post::published_at),
        ])
        .default_sort("-published_at")
        .filters([select_filter(
            "status",
            "Status",
            Post::status,
            [
                Choice::new("draft", "Draft"),
                Choice::new("published", "Published"),
            ],
        )])
        .form(
            [
                TextInput::make(Post::title).required(),
                TextInput::make(Post::slug),
                Textarea::make(Post::body),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
                    .required(),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
            ],
            |input: PostInput| async move {
                let post = create!(Post {
                    user_id: input.user_id,
                    title: input.title,
                    slug: input.slug,
                    body: input.body,
                    status: input.status,
                    featured: false,
                    views: 0,
                    rating: 0,
                    cover: String::new(),
                })
                .await?;
                Ok(post)
            },
            |mut post: Post, input: PostInput| async move {
                update!(post {
                    user_id: input.user_id,
                    title: input.title,
                    slug: input.slug,
                    body: input.body,
                    status: input.status
                })
                .await?;
                Ok(post)
            },
        )
        .deletable(Post::delete)
}
```

Her sütun değerini bir fonksiyonla okur. `Resource::new`'a verilen sorgu, ekranın her okumasının başlangıcıdır ve
sütunların gösterdiği ilişkileri yükler; burada `.with(Post::user)` ile. `.form(...)` formun gönderdiğini bir
`PostInput` olarak doğrular, ardından yazı oluşturmak için ilk fonksiyonu, değiştirmek için ikincisini çalıştırır.
<!-- /rust -->

Ekran panele eklendiğinde (sonraki bölüm) kullanıcılar şunu görür:

- Menüde **Blog** başlığının altında **Posts**. `/admin/posts` adresini açar.
- En yeni yazıların başta olduğu bir tablo. Arama kutusu yazıları başlığa göre bulur; Title, Author ve Published
  başlıkları tabloyu sıralar; Filters butonu taslakları ya da yayımlanmış yazıları seçer.
- Bir **New** butonu. Formu `/admin/posts/create` adresinde, tablonun üzerinde bir dialog içinde açar.
- Bir satıra tıklamak yazının formunu `/admin/posts/7/edit` adresinde açar. Satırın menüsündeki ve satırlar
  işaretlenince beliren çubuktaki **Delete**, sorduktan sonra siler.

## Panele ekleme

Bir kaynak, panel ona sahip olana kadar hiçbir şey yapmaz. Panelin kaynaklar klasöründeki bir kaynak panelde
kendiliğinden bulunur:
<!-- go -->
`resource.go` dosyasında `func Resource()` olan `admin/resources/<name>/`.
<!-- /go -->
<!-- rust -->
`src/admin/resources/` içinde `pub fn resource()` içeren bir modül.
<!-- /rust -->
`npx larakit make resource` onu oraya yazar; elle eklediğiniz birini de `npx larakit discover` listeler (aşağıya
bakın). Başka bir yerdeki bir kaynak, örneğin yukarıdaki, panelin ekranlarına elle eklenir:

```go fragment
// admin/admin.go, Panel() içinde
Screens: []larakit.Screen{Posts()},
```

```rust fragment
// src/admin.rs
mod posts;

// panel() içinde, Panel::new(...) sonrasında:
    .screen(posts::resource())
```

Menü ekranları bu sırayla listeler; [grubu](#kon-ve-grup) olmayan ekranlar önce gelir. Uygulama başlarken panel her
kaynağı denetler ve bir şey yanlışsa bir mesajla durur; örneğin modelde olmayan bir sütun ya da sıralanamayan bir
sütun üzerinde varsayılan sıralama. Panelin geri kalanını [Yapılandırma](../configuration/panel.md) anlatır.

`npx larakit make resource` bir model için ilk kaynağı, panelin onu bulduğu kaynaklar klasörüne yazar:

```bash
npx larakit make resource Post
```

<!-- go -->
Kaynağı kendine ait bir klasöre, `post` paketine yazar: `admin/resources/post/resource.go` dosyasında
`func Resource()`, `admin/resources/post/table.go` dosyasında `models.Post`'un her alanı için bir sütun, `form.go`
dosyasında da insanların doldurduğu her alan için bir alan vardır. `admin/discovered.go` onu `post.Resource()` olarak
listeler; panel de listeyi `Screens` alanında tutar. Yukarıdaki gibi tek dosyadaki, elle kaydedilmiş bir kaynak da
aynı şekilde çalışır.
<!-- /go -->
<!-- rust -->
Kaynağı kendine ait bir klasöre, `resources::post` modülüne yazar: `src/admin/resources/post/mod.rs` dosyasında
`pub fn resource()`, `src/admin/resources/post/table.rs` dosyasında `Post`'un her alanı için bir sütun, `form.rs`
dosyasında da insanların doldurduğu her alan için bir alan vardır. `src/admin/discovered.rs` onu
`.screen(resources::post::resource())` ile ekler; panel de onu `.discovered()` ile çağırır. Yukarıdaki gibi tek
dosyadaki, elle kaydedilmiş bir kaynak da aynı şekilde çalışır.
<!-- /rust -->
Dosyaları [larakit make](../cli/make.md#make), listeyi de [larakit discover](../cli/discover.md) gösterir.

## Adlar ve adresler

İlk argüman kaynağın adıdır. Bu ad ekranın adresidir; `posts` ekranı `/admin/posts` adresindedir. Bir ad küçük
harf, rakam ve tire içerir; bir paneldeki iki ekran ya da sayfa aynı adı taşıyamaz. İkinci argüman etikettir; menü
ve sayfa başlığı onu gösterir.

Her ekranın şu adresleri vardır (panel `/admin` adresindeyken):

| Adres | Ne gösterir |
|---|---|
| `/admin/posts` | Tabloyu |
| `/admin/posts/create` | Üzerinde yeni kayıt formu olan tabloyu |
| `/admin/posts/7/edit` | Üzerinde 7 numaralı kaydın formu olan tabloyu |
| `/admin/posts/7` | Kaynağın bir [görüntüleme sayfası](viewing-records.md) varsa 7 numaralı kaydı salt okunur olarak; yoksa `/admin/posts/7/edit` adresine gider |
| `/admin/posts/7/history` | `history` adlı bir [kayıt sayfasını](viewing-records.md#bir-kaydn-sayfalar) |

Tablonun adresi aramasını, sıralamasını, sekmesini, sayfasını ve filtrelerini de taşır; örneğin
`/admin/posts?search=release&filter.status=draft`. Bunları [Tablolar](../tables/sorting-and-searching.md#adresler) listeler.

## İkon ve grup

İkon, ekranın menüdeki resmidir; grup ise ekranı bir başlığın altına koyar. Aynı gruptaki ekranlar, panelin
ekranlarının sırasıyla o başlığın altında birlikte listelenir.

```go fragment
larakit.For[models.Post]("posts", "Posts").Icon("file").Group("Blog")
```

```rust fragment
Resource::new("posts", "Posts", Post::query).icon("file").group("Blog")
```

Larakit ile gelen ikonlar arasında `file`, `users`, `user`, `tag`, `folder`, `book`, `star`, `mail`, `calendar` ve
`image` var. Menüyü, ikonlarını ve kendi ikonlarınızı nasıl ekleyeceğinizi [Navigasyon](../configuration/navigation.md)
anlatır.

## Kurallar

Kimin neyi yapabileceğine koddaki kurallar karar verir. Her biri sunucuda çalışır; sayfa da sunucunun zaten
reddedeceği şeyleri gizler. Her birinin varsayılanı "panele girebilen herkes"tir.

<!-- go -->
| Metot | Neye karar verir |
|---|---|
| `AllowView(func(ctx) bool)` | Ekranı kimin görebileceğine. Diğerleri menüde onu görmez, ekranın her adresi onları reddeder. |
| `AllowViewRecord(func(ctx, m) bool)` | Bir kaydı kimin görebileceğine. Diğer kayıtlar tabloda yer almaz, açılmak istendiğinde bulunamaz. |
| `AllowCreate(func(ctx) bool)` | Kimin oluşturabileceğine. Diğerleri New butonunu görmez. |
| `Creatable(false)` | Kimsenin oluşturmayacağına: form yalnızca düzenler. Bkz. [yalnızca düzenleme](creating-records.md#yalnzca-dzenleme). |
| `AllowUpdate(func(ctx, m) bool)` | Bir kaydı kimin değiştirebileceğine. Diğerleri formunu açamaz. |
| `AllowDelete(func(ctx, m) bool)` | `Deletable` ile hangi kayıtların silinebileceğine. |

Burada bir yazıyı yalnızca yazarı değiştirip silebilir ve `hidden` işaretli yazıları kimse görmez:

```go fragment
larakit.For[models.Post]("posts", "Posts").
	AllowViewRecord(func(ctx context.Context, p *models.Post) bool { return p.Status != "hidden" }).
	AllowUpdate(func(ctx context.Context, p *models.Post) bool {
		u := auth.User[models.User](ctx)
		return u != nil && u.ID == p.UserID
	}).
	Deletable().
	AllowDelete(func(ctx context.Context, p *models.Post) bool {
		u := auth.User[models.User](ctx)
		return u != nil && u.ID == p.UserID
	})
```
<!-- /go -->
<!-- rust -->
| Metot | Neye karar verir |
|---|---|
| `allow_view(\|request\| bool)` | Ekranı kimin görebileceğine. Diğerleri menüde onu görmez, ekranın her adresi onları reddeder. |
| `allow_view_record(\|request, m\| bool)` | Bir kaydı kimin görebileceğine. Diğer kayıtlar tabloda yer almaz, açılmak istendiğinde bulunamaz. |
| `allow_create(\|request\| bool)` | Kimin oluşturabileceğine. Diğerleri New butonunu görmez. |
| `creatable(false)` | Kimsenin oluşturmayacağına: form yalnızca düzenler. Bkz. [yalnızca düzenleme](creating-records.md#yalnzca-dzenleme). |
| `allow_update(\|request, m\| bool)` | Bir kaydı kimin değiştirebileceğine. Diğerleri formunu açamaz. |
| `allow_delete(\|request, m\| bool)` | `deletable` ile hangi kayıtların silinebileceğine. |

Burada bir yazıyı yalnızca yazarı değiştirip silebilir ve `hidden` işaretli yazıları kimse görmez:

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .allow_view_record(|_, post: &Post| post.status != "hidden")
    .allow_update(|request, post: &Post| {
        larakit::user_id(request) == Some(post.user_id.to_string())
    })
    .deletable(Post::delete)
    .allow_delete(|request, post: &Post| {
        larakit::user_id(request) == Some(post.user_id.to_string())
    })
```
<!-- /rust -->

Bir kaydın görünürlüğüne dair kural, kayıtlar okunduktan sonra sayfa sayfa çalışır. Bu durumda bir sayfa olması
gerekenden az satır gösterebilir ve toplam sayı gizli kayıtları da sayar. Kayıtları sayımların ve sayfaların da
dışında tutmak için bunun yerine [sorguyu](listing-records.md#ekrann-eritii-kaytlar) daraltın.

Her ekranın ayrıca `posts.view`, `posts.update` ve `posts.action.delete` gibi adlandırılmış izinleri vardır. Bunları
tek bir yerde yanıtlayabilir ya da roller olarak veritabanında tutabilirsiniz. [İzinler](../users/permissions.md) bunları
açıklar.

## Kendi bileşenlerinizle çizmek

Larakit ekranı kendi React bileşenleriyle çizer. Herhangi bir parçayı uygulamanızın bir bileşeniyle
değiştirebilirsiniz: bir sütunun hücreleri, tüm hücreler, tablo, filtreler, sayfalama, sekmeler ya da boş durum.
Nasıl yapılacağını [Layout parçaları](../styling/layout-parts.md), bir sütunun hücrelerini de
[Sütunlar](../tables/columns/custom.md#kendi-hcreleriniz) anlatır. Bir siparişin düzenleme sayfası gibi kaynağın bütün bir sayfasını
çizmek için [Bir kaynağın sayfalarını kendiniz çizmek](pages.md#bir-kaynan-sayfalarn-kendiniz-izmek) bölümüne bakın.

## Bir kaynaktaki her şey

<!-- go -->
| Metot | Sayfa |
|---|---|
| `For[T](name, label)` | bu sayfa |
| `Query` | [Kayıtları listeleme](listing-records.md) |
| `Icon`, `Group` | bu sayfa |
| `GloballySearchable` | [Genel arama](global-search.md) |
| `Viewable` | [Kayıtları görüntüleme](viewing-records.md) |
| `Deletable`, `AllowDelete` | [Kayıt oluşturma](creating-records.md) |
| `AllowView`, `AllowViewRecord`, `AllowCreate`, `AllowUpdate` | bu sayfa |
| `Creatable` | [Kayıt oluşturma](creating-records.md#yalnzca-dzenleme) |
| `Columns` | [Sütunlar](../tables/columns/overview.md) |
| `UpdateCell`, `AllowEditCell` | [Sütunlar](../tables/columns/editable.md) |
| `DefaultSort` | [Tablolar](../tables/sorting-and-searching.md) |
| `PerPage`, `DefaultPerPage`, `Striped`, `Poll`, `Empty` | [Tablolar](../tables/overview.md) |
| `Tabs` | [Tablolar](../tables/overview.md) |
| `Groups`, `DefaultGroup`, `Reorderable` | [Tablolar](../tables/grouping.md) |
| `Exportable`, `Importable` | [Tablolar](../tables/import-export.md) |
| `ViewButton`, `EditButton`, `IconActions`, `TextButtons` | [Tablolar](../tables/overview.md) |
| `Filters`, `FiltersLayout`, `DeferFilters` | [Filtreler](../tables/filters/overview.md) |
| `Form`, `FormColumns`, `FormWidth` | [Formlar](../forms/overview.md) |
| `Infolist`, `WithInfolist`, `InfolistColumns` | [Bilgi listeleri](../infolists/overview.md) |
| `Relations` | [İlişki yöneticileri](relation-managers.md) |
| `RecordPages` | [Bir kaynağın kendi sayfaları](pages.md#bir-kaydn-sayfalar) |
| `Pages` | [Bir kaynağın kendi sayfaları](pages.md#bir-kaynan-sayfalarn-kendiniz-izmek) |
| `PageComponent` (kullanımdan kaldırıldı: `Pages` kullanın) | [Bir kaynağın kendi sayfaları](pages.md#060dan-nce) |
| `NavigationBadge` | [Navigasyon](../configuration/navigation.md) |
| `Actions`, `BulkActions`, `HeaderActions` | [Aksiyonlar](../actions/overview.md) |
<!-- /go -->
<!-- rust -->
| Metot | Sayfa |
|---|---|
| `Resource::new(name, label, query)` | bu sayfa |
| `query` | [Kayıtları listeleme](listing-records.md) |
| `icon`, `group` | bu sayfa |
| `globally_searchable` | [Genel arama](global-search.md) |
| `viewable` | [Kayıtları görüntüleme](viewing-records.md) |
| `deletable`, `allow_delete` | [Kayıt oluşturma](creating-records.md) |
| `allow_view`, `allow_view_record`, `allow_create`, `allow_update` | bu sayfa |
| `creatable` | [Kayıt oluşturma](creating-records.md#yalnzca-dzenleme) |
| `columns` | [Sütunlar](../tables/columns/overview.md) |
| `editable_*`, `allow_edit` (bir sütunda) | [Sütunlar](../tables/columns/editable.md) |
| `default_sort` | [Tablolar](../tables/sorting-and-searching.md) |
| `per_page`, `default_per_page`, `striped`, `poll`, `empty` | [Tablolar](../tables/overview.md) |
| `tabs` | [Tablolar](../tables/overview.md) |
| `groups`, `default_group`, `reorderable`, `reorderable_with` | [Tablolar](../tables/grouping.md) |
| `exportable`, `importable` | [Tablolar](../tables/import-export.md) |
| `view_button`, `edit_button`, `icon_actions`, `text_buttons` | [Tablolar](../tables/overview.md) |
| `filters`, `filters_layout`, `defer_filters` | [Filtreler](../tables/filters/overview.md) |
| `form`, `form_with_request`, `form_columns`, `form_width` | [Formlar](../forms/overview.md) |
| `infolist`, `infolist_columns` | [Bilgi listeleri](../infolists/overview.md) |
| `relations` | [İlişki yöneticileri](relation-managers.md) |
| `record_pages` | [Bir kaynağın kendi sayfaları](pages.md#bir-kaydn-sayfalar) |
| `pages` | [Bir kaynağın kendi sayfaları](pages.md#bir-kaynan-sayfalarn-kendiniz-izmek) |
| `page_component` (kullanımdan kaldırıldı: `pages` kullanın) | [Bir kaynağın kendi sayfaları](pages.md#060dan-nce) |
| `navigation_badge`, `navigation_badge_with_request` | [Navigasyon](../configuration/navigation.md) |
| `actions`, `bulk_actions`, `header_actions` | [Aksiyonlar](../actions/overview.md) |
<!-- /rust -->

Bir veritabanı modelinden gelmeyen satırların tablosu için, örneğin başka bir servisin yanıtı, bkz.
[Veri ekranları](../advanced/data-screens.md).
