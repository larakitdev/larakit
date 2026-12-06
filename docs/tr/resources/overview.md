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
[Tablolar](tables.md), [Sütunlar](columns.md) ve [Filtreler](filters.md).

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
			larakit.TextInput("title", "Title").Required(),
			larakit.TextInput("slug", "Slug"),
			larakit.Textarea("body", "Body"),
			larakit.Select("status", "Status", "draft", "published").Required(),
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
    Choice, Resource, badge, select, select_filter, select_from, text, text_input, textarea,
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
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                text_input("slug", "Slug", |p: &Post| p.slug.clone()),
                textarea("body", "Body", |p: &Post| p.body.clone()),
                select("status", "Status", &["draft", "published"], |p: &Post| {
                    p.status.clone()
                })
                .required(),
                select_from("user_id", "Author", User::query, User::name, |p: &Post| {
                    p.user_id
                })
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

Bir kaynak, panel ona sahip olana kadar hiçbir şey yapmaz. Onu panelin ekranlarına ekleyin:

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
sütun üzerinde varsayılan sıralama. Panelin geri kalanını [Yapılandırma](../panel/configuration.md) anlatır.

`npx larakit make resource` bir model için ilk dosyayı yazar ve onu panele ekler:

```bash
npx larakit make resource Post
```

<!-- go -->
Bir ID ve bir Name sütunuyla `admin/post.go` dosyasını yazar. Sütunları modelin kendi sütunlarıyla değiştirin.
<!-- /go -->
<!-- rust -->
Bir ID sütunuyla `src/admin/post.rs` dosyasını yazar. Sütunları modelin kendi sütunlarıyla değiştirin.
<!-- /rust -->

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
| `/admin/posts/7` | Kaynağın bir [görüntüleme sayfası](#grntleme-sayfas) varsa 7 numaralı kaydı salt okunur olarak; yoksa `/admin/posts/7/edit` adresine gider |
| `/admin/posts/7/history` | `history` adlı bir [kayıt sayfasını](#bir-kaydn-sayfalar) |

Tablonun adresi aramasını, sıralamasını, sekmesini, sayfasını ve filtrelerini de taşır; örneğin
`/admin/posts?search=release&filter.status=draft`. Bunları [Tablolar](tables.md#adresler) listeler.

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
`image` var. Menüyü, ikonlarını ve kendi ikonlarınızı nasıl ekleyeceğinizi [Navigasyon](../panel/navigation.md)
anlatır.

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
		Columns(larakit.Text("title", "Title").Searchable())
}
```

```rust
// src/admin/my_posts.rs
use larakit::{Resource, text};

use crate::models::Post;

/// Giriş yapan kişinin yazıları.
pub fn resource() -> Resource<Post> {
    Resource::new("my-posts", "My posts", Post::query)
        .query(|request, q| {
            let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
            q.filter(Post::user_id.eq(id.unwrap_or_default()))
        })
        .columns([text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title)])
}
```

<!-- rust -->
Önce `Resource::new`'a verilen fonksiyon çalışır, `.query(...)` de onun döndürdüğünü daraltır.
<!-- /rust -->

## Oluşturma, güncelleme ve silme

Formu olan bir kaynakta kayıt oluşturulabilir ve değiştirilebilir: bir New butonu gelir ve bir satıra tıklamak
kaydın formunu açar. Formu olmayan bir kaynak salt okunurdur. Alanları ve yerleşimi [Formlar](forms.md) anlatır.

Delete butonu isteğe bağlıdır. Açıldığında her satıra bir Delete, tabloya da toplu bir Delete ekler. İkisi de
silmeden önce sorar.

```go fragment
larakit.For[models.Post]("posts", "Posts").Deletable()
```

```rust fragment
Resource::new("posts", "Posts", Post::query).deletable(Post::delete)
```

<!-- go -->
`Deletable`, kaydın [çoka çok alanlarındaki](selects-and-relations.md) bağlantılarını da aynı transaction içinde
siler.
<!-- /go -->
<!-- rust -->
`deletable`, tek bir kaydı silen fonksiyonu alır; örneğin `Post::delete` ya da kaydın
[çoka çok alanlarındaki](selects-and-relations.md) bağlantılarını da silen kendi fonksiyonunuz.
<!-- /rust -->

Delete butonunu kendinizinkiyle değiştirmek için `delete` adlı bir aksiyon ekleyin. Larakit o zaman kendisininkini
eklemez. Bkz. [Aksiyonlar](actions.md).

## Kurallar

Kimin neyi yapabileceğine koddaki kurallar karar verir. Her biri sunucuda çalışır; sayfa da sunucunun zaten
reddedeceği şeyleri gizler. Her birinin varsayılanı "panele girebilen herkes"tir.

<!-- go -->
| Metot | Neye karar verir |
|---|---|
| `AllowView(func(ctx) bool)` | Ekranı kimin görebileceğine. Diğerleri menüde onu görmez, ekranın her adresi onları reddeder. |
| `AllowViewRecord(func(ctx, m) bool)` | Bir kaydı kimin görebileceğine. Diğer kayıtlar tabloda yer almaz, açılmak istendiğinde bulunamaz. |
| `AllowCreate(func(ctx) bool)` | Kimin oluşturabileceğine. Diğerleri New butonunu görmez. |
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
dışında tutmak için bunun yerine [sorguyu](#ekrann-eritii-kaytlar) daraltın.

Her ekranın ayrıca `posts.view`, `posts.update` ve `posts.action.delete` gibi adlandırılmış izinleri vardır. Bunları
tek bir yerde yanıtlayabilir ya da roller olarak veritabanında tutabilirsiniz. [İzinler](../permissions.md) bunları
açıklar.

## Görüntüleme sayfası

Görüntülenebilir (viewable) bir kaynak her satıra bir View butonu verir. Bu buton kaydı salt okunur gösterir: kendi
formunda ya da kaynağın bir [bilgi listesi](infolists.md) varsa onda. Kaydı değiştirebilenler oradan düzenlemeye
geçebilir. Görüntülenebilir bir kaynağın bir formu ya da bilgi listesi olmalıdır.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Form(fill, larakit.TextInput("title", "Title")).
	Viewable()
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .form(fields, create, update)
    .viewable()
```

Kaydın adresi o zaman `/admin/posts/7` olur ve bir satıra tıklamak kaydı orada açar. Kayıt, formların açıldığı yerde
açılır: bir dialog içinde, bir drawer içinde ya da kendi sayfasında. Bunu nasıl seçeceğinizi
[Temalar ve layout](../panel/themes-and-layout.md), bir satıra tıklamanın neyi açtığını da
[Tablolar](tables.md#bir-kayd-amak) gösterir.

## Bir kaydın sayfaları

Bir kaydın kendi sayfaları olabilir; örneğin `/admin/orders/7/history` gibi adreslerde bir siparişin geçmişi. Bu
sayfalar o tek kayıt için bir başlık, butonlar ve widget'lar gösterir; her satırın ⋮ menüsü onlara bağlantı verir.
Nasıl yapılacağını [Sayfalar](../panel/pages.md) gösterir.

## Genel arama

Panelin üstündeki, ⌘K ya da Ctrl+K ile açılan arama kutusu, katılan her ekranın kayıtlarını bulur. Bir kaynak,
genel aramaya açık (globally searchable) olarak işaretlendiğinde katılır. Arama, aranabilir olarak işaretlediğiniz
sütunlara bakar: ilki sonucun başlığıdır, diğerleri altında gösterilir. Her ekrandan en yenisi başta olmak üzere en
fazla beş kayıt gösterir; tıklamak kaydı açar.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	GloballySearchable().
	Columns(
		larakit.Text("title", "Title").Searchable(),
		larakit.Text("body", "Body").Searchable().Hidden(),
	)
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .globally_searchable()
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        text("body", "Body", |p: &Post| p.body.clone())
            .searchable(Post::body)
            .hidden(),
    ])
```

Genel aramaya açık bir kaynağın en az bir aranabilir sütunu olmalıdır. Arama ekranın sorgusuna ve kurallarına
uyar, böylece kullanıcılar yalnızca görebildiklerini bulur.

## Kendi bileşenlerinizle çizmek

Larakit ekranı kendi React bileşenleriyle çizer. Herhangi bir parçayı uygulamanızın bir bileşeniyle
değiştirebilirsiniz: bir sütunun hücreleri, tüm hücreler, tablo, filtreler, sayfalama, sekmeler ya da boş durum.
Nasıl yapılacağını [Layout parçaları](../panel/parts.md), bir sütunun hücrelerini de
[Sütunlar](columns.md#kendi-hcreleriniz) anlatır. Bir siparişin düzenleme sayfası gibi kaynağın bütün bir sayfasını
çizmek için [Bir kaynağın sayfalarını kendiniz çizmek](#bir-kaynan-sayfalarn-kendiniz-izmek) bölümüne bakın.

## Bir kaynağın sayfalarını kendiniz çizmek

Bir kaynağın kendine ait dört sayfası vardır: liste, kayıt oluşturan form, bir kaydı düzenleyen form ve görüntüleme
sayfası. Bunlardan herhangi birini uygulamanızın bir React bileşeni çizebilir. Bileşen Larakit'in sayfasını sarar ve
çevresine ihtiyacınız olanı ekler; örneğin bir siparişin formunun üstüne bir özet ya da onu gönderen bir buton.

Bileşeni komut satırı yazar ve kaynağa adını verir:

```bash
npx larakit make page Edit --resource orders --type edit
```

<!-- go -->
Komut `resources/js/larakit/components/orders/Edit.tsx` dosyasını yazar ve `admin/orders.go` içindeki kaynağa,
`larakit.For[...](...)` çağrısının hemen ardına `PageComponent("edit", "orders/Edit")` ekler:

```go fragment
larakit.For[models.Order]("orders", "Orders").
	PageComponent("edit", "orders/Edit").
	Form(fill, larakit.TextInput("number", "Number"), larakit.TextInput("status", "Status"))
```

Sayfalar `list`, `create`, `edit` ve `view`'dur; `larakit.ResourcePages` bunları listeler.
<!-- /go -->
<!-- rust -->
Komut `resources/js/larakit/components/orders/Edit.tsx` dosyasını yazar ve `src/admin/orders.rs` içindeki kaynağa,
`Resource::new(...)` çağrısının hemen ardına `.page_component("edit", "orders/Edit")` ekler:

```rust fragment
Resource::new("orders", "Orders", Order::query)
    .page_component("edit", "orders/Edit")
    .form(fields, create, update)
```

Sayfalar `list`, `create`, `edit` ve `view`'dur; `larakit::RESOURCE_PAGES` bunları listeler.
<!-- /rust -->

Bileşen Larakit'in kendi sayfasını `Default` olarak alır ve istediği yere çizer:

```tsx
// resources/js/larakit/components/orders/Edit.tsx
import type { ResourcePageProps } from '@larakit/react';

/** An order's edit page: a line above Larakit's form, and a Ship button below it. */
export default function Edit({ id, Default, run }: ResourcePageProps) {
    return (
        <div className="space-y-4">
            <p className="muted text-sm">Order {id}</p>
            <Default />
            <button type="button" className="btn" onClick={() => run('ship', id)}>
                Ship
            </button>
        </div>
    );
}
```

Bir siparişin düzenleme sayfasını, `/admin/orders/7/edit` adresini açın. Önce "Order 7", sonra başlığı ve Save
butonuyla Larakit'in formu, en altta da kaynağın `ship` aksiyonunu 7 numaralı siparişte çalıştıran Ship butonu
görünür. Form her zamanki gibi kaydeder, hatalarını gösterir ve kaynağın kurallarına uyar: adresler Larakit'indir,
yalnızca çizim sizindir. Düzenleme ya da görüntüleme sayfasındaki `Default`, kaydın
[ilişki yöneticilerini](relation-managers.md) de içerir.

Bileşeninizin çizdiği bir oluşturma, düzenleme ya da görüntüleme sayfası, panelin formları bir dialog ya da drawer
içinde açılsa bile her zaman kendi başına bir sayfadır. Listenin butonları yine kaydın adresine, örneğin
`/admin/orders/7/edit`'e gider ve o adres bileşeninizi bir sayfa olarak çizer. Sizin çizmediğiniz sayfalar dialog ya
da drawer olarak açılmaya devam eder.

### Bileşenin prop'ları

Bileşenin aldıklarının tipini `@larakit/react`'teki `ResourcePageProps` verir:

| Prop | Ne olduğu |
|---|---|
| `Default` | Larakit'in kendi sayfası: tablosu, araması ve filtreleriyle liste, ya da başlığıyla kaydın formu veya görüntüsü |
| `page` | Bunun hangi sayfa olduğu: `list`, `create`, `edit` ya da `view` |
| `id` | Düzenleme ve görüntüleme sayfalarında kaydın id'si, diğerlerinde `null` |
| `record` | Düzenleme ve görüntüleme sayfalarında kayıt; değerleri ve ziyaretçinin onunla neler yapabileceğiyle |
| `screen` | Kaynağın tanımı: sütunları, alanları, aksiyonları ve geri kalanı |
| `table`, `query` | Listenin satırları ve toplamları; araması, sıralaması, filtreleri ve sayfası |
| `errors` | Başarısız bir kaydetmeden sonraki alan hataları |
| `run(action, id?)` | Kaynağın aksiyonlarından birini çalıştırır: `id` verilirse bir kaydın aksiyonunu, verilmezse bir başlık aksiyonunu. Aksiyonda varsa onay sorar ve formunu gösterir, mesajı gösterir ve sayfayı yeniden yükler |
| `reload()` | Sayfanın prop'larını yeniden yükler |
| `href(to?)` | Kaynağın bir adresi: `href()` liste, `href('/7/edit')` bir kaydın formu |
| `path` | Panelin bulunduğu yer, örneğin `/admin` |

### Larakit'in yapı taşları

Sayfayı `Default`'u sarmak yerine kendi düzeninizle kurmak için `@larakit/react`, Larakit'in onu çizdiği parçaları
dışa aktarır: `ResourceTable` liste, `RecordForm` bir kaydın formu ya da görüntüsü, `InfolistView` de bir
[bilgi listesidir](infolists.md). `PageHeader`, `Breadcrumb`, `Table`, `Filters`, `Form`, `Section` ve `ActionButton`
de oradadır. Böyle bir sayfada ilişkili kayıtların tablosu `ResourceTable` ile çizilebilir.

```tsx
// resources/js/larakit/components/orders/View.tsx
import { InfolistView, PageHeader, RecordForm, type ResourcePageProps } from '@larakit/react';

/** Bir siparişin görüntüleme sayfası: solda bilgi listesi, sağda salt okunur formu. */
export default function View({ id, screen, record, href }: ResourcePageProps) {
    if (id === null) return null;
    return (
        <div className="space-y-4">
            <PageHeader title={`Order ${id}`} />
            <div className="grid gap-4 lg:grid-cols-2">
                {screen.infolist && <InfolistView resource={screen} infolist={screen.infolist} data={record?.values ?? {}} />}
                <RecordForm resource={screen} layout="page" id={id} view close={() => { location.href = href(); }} />
            </div>
        </div>
    );
}
```

Sayfanın kendi `screen`'ini alırlar. `ResourceTable`, `resource={screen}` ile birlikte `form` olarak bir kaydın
nasıl açılacağını alır: `dialog` (varsayılan), `drawer` ya da `page`.

### Uygulama başlarken denetlenenler

Panel adları uygulama başlarken denetler ve bir şey yanlışsa bir mesajla durur:

- Sayfa `list`, `create`, `edit` ve `view`'dan biridir.
- Bileşenin bir adı vardır ve bu ad `resources/js/larakit/components` içinde bir yoldur, örneğin `orders/Edit`.
<!-- go -->
- `view` sayfası için bir bileşen, görüntülenebilir bir kaynak ister: onu `Viewable` ile işaretleyin.
<!-- /go -->
<!-- rust -->
- `view` sayfası için bir bileşen, görüntülenebilir bir kaynak ister: onu `viewable` ile işaretleyin.
<!-- /rust -->

Bileşenin dosyası yoksa sayfa onu adıyla anan kırmızı bir kutu gösterir, `npx larakit doctor` da hangi kaynağın hangi
sayfasını çizdiğini söyler.

## Bir kaynaktaki her şey

<!-- go -->
| Metot | Sayfa |
|---|---|
| `For[T](name, label)` | bu sayfa |
| `Query` | bu sayfa |
| `Icon`, `Group` | bu sayfa |
| `GloballySearchable` | bu sayfa |
| `Viewable` | bu sayfa |
| `Deletable`, `AllowDelete` | bu sayfa |
| `AllowView`, `AllowViewRecord`, `AllowCreate`, `AllowUpdate` | bu sayfa |
| `Columns` | [Sütunlar](columns.md) |
| `UpdateCell`, `AllowEditCell` | [Sütunlar](columns.md#tabloda-dzenleme) |
| `DefaultSort`, `PerPage`, `DefaultPerPage`, `Striped`, `Poll`, `Empty` | [Tablolar](tables.md) |
| `Tabs`, `Groups`, `DefaultGroup`, `Reorderable` | [Tablolar](tables.md) |
| `Exportable`, `Importable` | [Tablolar](tables.md#csv-da-aktarma-ve-ie-aktarma) |
| `ViewButton`, `EditButton`, `IconActions`, `TextButtons` | [Tablolar](tables.md) |
| `Filters`, `FiltersLayout`, `DeferFilters` | [Filtreler](filters.md) |
| `Form`, `FormColumns`, `FormWidth` | [Formlar](forms.md) |
| `Infolist`, `WithInfolist`, `InfolistColumns` | [Bilgi listeleri](infolists.md) |
| `Relations` | [İlişki yöneticileri](relation-managers.md) |
| `RecordPages` | [Sayfalar](../panel/pages.md) |
| `PageComponent` | bu sayfa |
| `NavigationBadge` | [Navigasyon](../panel/navigation.md) |
| `Actions`, `BulkActions`, `HeaderActions` | [Aksiyonlar](actions.md) |
<!-- /go -->
<!-- rust -->
| Metot | Sayfa |
|---|---|
| `Resource::new(name, label, query)` | bu sayfa |
| `query` | bu sayfa |
| `icon`, `group` | bu sayfa |
| `globally_searchable` | bu sayfa |
| `viewable` | bu sayfa |
| `deletable`, `allow_delete` | bu sayfa |
| `allow_view`, `allow_view_record`, `allow_create`, `allow_update` | bu sayfa |
| `columns` | [Sütunlar](columns.md) |
| `editable_*`, `allow_edit` (bir sütunda) | [Sütunlar](columns.md#tabloda-dzenleme) |
| `default_sort`, `per_page`, `default_per_page`, `striped`, `poll`, `empty` | [Tablolar](tables.md) |
| `tabs`, `groups`, `default_group`, `reorderable`, `reorderable_with` | [Tablolar](tables.md) |
| `exportable`, `importable` | [Tablolar](tables.md#csv-da-aktarma-ve-ie-aktarma) |
| `view_button`, `edit_button`, `icon_actions`, `text_buttons` | [Tablolar](tables.md) |
| `filters`, `filters_layout`, `defer_filters` | [Filtreler](filters.md) |
| `form`, `form_with_request`, `form_columns`, `form_width` | [Formlar](forms.md) |
| `infolist`, `infolist_columns` | [Bilgi listeleri](infolists.md) |
| `relations` | [İlişki yöneticileri](relation-managers.md) |
| `record_pages` | [Sayfalar](../panel/pages.md) |
| `page_component` | bu sayfa |
| `navigation_badge`, `navigation_badge_with_request` | [Navigasyon](../panel/navigation.md) |
| `actions`, `bulk_actions`, `header_actions` | [Aksiyonlar](actions.md) |
<!-- /rust -->

Bir veritabanı modelinden gelmeyen satırların tablosu için, örneğin başka bir servisin yanıtı, bkz.
[Veri ekranları](data-screens.md).
