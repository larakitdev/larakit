---
title: İzinler
description: Panele kimin girebileceğine, içeride kimin neyi görüp değiştirebileceğine kodda ya da veritabanındaki rollerle karar verin.
---

# İzinler

İzinler panele kimin girebileceğine ve içeride her kişinin neyi görüp değiştirebileceğine karar verir. Larakit üç tür
soru sorar ve hepsi sunucuda cevaplanır:

1. **Kim girebilir**: bu ziyaretçi paneli açabilir mi?
2. **Koddaki kurallar**: bu ekranı, bu kaydı, bu alanı, bu widget'ı görebilir ya da bu aksiyonu çalıştırabilir mi?
3. **Ada göre izinler**: `posts.update` onun izinlerinden biri mi? Bunu tek bir fonksiyonla cevaplarsınız ya da rolleri
   veritabanında tutup bir Roller ekranında yönetirsiniz.

Panelin içinde koddaki kuralların ve ada göre izinlerin ikisinin de onay vermesi gerekir. Panel, sunucunun
reddedeceği butonları ve menü öğelerini gizler; ama gizlemek asla denetimin kendisi değildir: panelin her adresi
yeniden sorar.

## Kim girebilir

Her panelin, panele gelen her istekte çalışan bir erişim kuralı vardır. Kural zorunludur; böylece bir panel asla
yanlışlıkla açık kalmaz. `npx larakit install` giriş yapmış herkesi içeri alan bir kural yazar. Kuralın reddettiği
ziyaretçi 403 alır. Giriş özelliği varsa misafir bunun yerine giriş sayfasına gider; giriş yapmış ama kuralın
reddettiği biri ise yine 403 alır.

Kuralın nasıl yazılacağını [Yapılandırma](../configuration/panel.md#eriim), misafirlerin nasıl giriş yapacağını ise
[Giriş yapmak](../configuration/sign-in.md) gösterir.

## Koddaki kurallar

Her kural ekranın, bir alanın, bir aksiyonun, bir widget'ın ya da bir sayfanın bir fonksiyonudur. Kural yoksa paneldeki
herkese izin verilir. Burada bir yazıyı yalnızca yazarı değiştirebilir, bir okuyucu taslakları yalnızca kendisi
yazdıysa görür, bir yazıyı öne çıkarabilen ya da durumunu değiştirebilen tek kişi id'si 1 olan kullanıcıdır ve
yalnızca taslaklar yayımlanabilir ya da silinebilir:

```go
// admin/admin.go
package admin

import (
	"context"
	"strconv"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

// isOwner, blogu yöneten kişidir.
func isOwner(ctx context.Context) bool { return auth.ID(ctx) == "1" }

// wrote, yazıyı ziyaretçinin yazıp yazmadığını söyler.
func wrote(ctx context.Context, p *models.Post) bool {
	return strconv.FormatInt(p.UserID, 10) == auth.ID(ctx)
}

func isDraft(_ context.Context, p *models.Post) bool { return p.Status == "draft" }

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status")).
		Form(fillPost,
			larakit.TextInput("title").Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Default("draft").Required().
				AllowChange(isOwner),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Toggle("featured").AllowSee(isOwner),
		).
		AllowViewRecord(func(ctx context.Context, p *models.Post) bool {
			return p.Status == "published" || wrote(ctx, p)
		}).
		AllowUpdate(wrote).
		Deletable().
		AllowDelete(isDraft).
		Actions(
			action.New("publish", "Publish", publish).Authorize(isDraft),
		)
}

func fillPost(in models.PostInput, p *models.Post) {
	p.Title, p.Status, p.UserID, p.Featured = in.Title, in.Status, in.UserID, in.Featured
}

func publish(ctx context.Context, p *models.Post) (string, error) {
	p.Status = "published"
	return "Published.", model.Save(ctx, p)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Choice, Panel, Resource, Select, SelectFrom, TextInput, Toggle, items, text};
use laravel::http::Request;
use laravel::model::{create, update};

use crate::models::{Post, PostInput, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

/// Blogu yöneten kişi.
fn is_owner(request: &Request) -> bool {
    larakit::user_id(request) == Some("1")
}

/// Yazıyı ziyaretçinin yazıp yazmadığı.
fn wrote(request: &Request, post: &Post) -> bool {
    larakit::user_id(request) == Some(post.user_id.to_string().as_str())
}

fn is_draft(_: &Request, post: &Post) -> bool {
    post.status == "draft"
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
        .form(
            items![
                TextInput::make(Post::title).required(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
                    .default_value("draft")
                    .required()
                    .allow_change(is_owner),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
                Toggle::make(Post::featured).allow_see(is_owner),
            ],
            create_post,
            update_post,
        )
        .allow_view_record(|request, post: &Post| post.status == "published" || wrote(request, post))
        .allow_update(wrote)
        .deletable(Post::delete)
        .allow_delete(is_draft)
        .actions([Action::new("publish", "Publish", publish).authorize(is_draft)])
}

async fn create_post(input: PostInput) -> laravel::Result<Post> {
    create!(Post {
        title: input.title,
        status: input.status,
        user_id: input.user_id,
        featured: input.featured,
    })
    .await
}

async fn update_post(mut post: Post, input: PostInput) -> laravel::Result<Post> {
    update!(post {
        title: input.title,
        status: input.status,
        user_id: input.user_id,
        featured: input.featured,
    })
    .await?;
    Ok(post)
}

async fn publish(mut post: Post) -> laravel::Result<String> {
    update!(post {
        status: "published".to_string(),
    })
    .await?;
    Ok("Published.".to_string())
}
```

1 numaralı kullanıcıdan başka biri olarak giriş yapın. Tablo yayımlanmış yazıları ve sizin taslaklarınızı gösterir.
Edit butonu yalnızca sizin yazılarınızda vardır. Formda durum gösterilir ama değiştirilemez ve "Featured" anahtarı
yoktur. Publish ve Delete yalnızca taslaklarda bulunur.

<!-- go -->
| Kural | Neye karar verir | Hayır dediğinde |
|---|---|---|
| `AllowView(func(ctx) bool)` | Ekranı kimin görebileceğine | Menüde öğesi olmaz ve ekranın her adresi 403 ile cevap verir |
| `AllowViewRecord(func(ctx, m) bool)` | Bir kaydı kimin görebileceğine | Kayıt tabloda gösterilmez, açılmak istenince 404 ile cevap verir |
| `AllowCreate(func(ctx) bool)` | Kimin oluşturabileceğine | "New" butonu olmaz ve oluşturma 403 ile cevap verir |
| `AllowUpdate(func(ctx, m) bool)` | Bir kaydı kimin değiştirebileceğine | O kayıt için Edit butonu olmaz ve kaydetme 403 ile cevap verir |
| `AllowDelete(func(ctx, m) bool)` | `Deletable` ile hangi kayıtların silinebileceğine | Kaydın Delete butonu olmaz ve toplu Delete onu atlar |
| Bir aksiyonda `Authorize(func(ctx, m) bool)` | Bir aksiyonun bir kayıt üzerinde çalışıp çalışamayacağına | Buton o kayıt için gizlenir. Toplu aksiyon onu atlar ve sayar |
| Bir alanda `AllowSee(func(ctx) bool)` | Bir alanı kimin gördüğüne | Alan dışarıda bırakılır: değeri ne gönderilir ne yazılır |
| Bir alanda `AllowChange(func(ctx) bool)` | Bir alanı kimin değiştirebileceğine | Alan devre dışı kalır ve ne gönderilirse gönderilsin sunucu değerini korur |
| Bir widget'ta `Allow(func(ctx) bool)` | Bir widget'ı kimin gördüğüne | Widget dışarıda bırakılır ve adresi 403 ile cevap verir |
| Bir [sayfada](../configuration/pages.md) `Allow(func(ctx) bool)` | Sayfayı kimin açabileceğine | Sayfa menüde olmaz ve adresleri 403 ile cevap verir |

Fonksiyonlar isteğin `context.Context`'ini alır; bu yüzden içlerinde `auth.ID(ctx)` ve `auth.User[models.User](../ctx)`
çalışır.
<!-- /go -->
<!-- rust -->
| Kural | Neye karar verir | Hayır dediğinde |
|---|---|---|
| `.allow_view(\|request\| ...)` | Ekranı kimin görebileceğine | Menüde öğesi olmaz ve ekranın her adresi 403 ile cevap verir |
| `.allow_view_record(\|request, m\| ...)` | Bir kaydı kimin görebileceğine | Kayıt tabloda gösterilmez, açılmak istenince 404 ile cevap verir |
| `.allow_create(\|request\| ...)` | Kimin oluşturabileceğine | "New" butonu olmaz ve oluşturma 403 ile cevap verir |
| `.allow_update(\|request, m\| ...)` | Bir kaydı kimin değiştirebileceğine | O kayıt için Edit butonu olmaz ve kaydetme 403 ile cevap verir |
| `.allow_delete(\|request, m\| ...)` | `.deletable(...)` ile hangi kayıtların silinebileceğine | Kaydın Delete butonu olmaz ve toplu Delete onu atlar |
| Bir aksiyonda `.authorize(\|request, m\| ...)` | Bir aksiyonun bir kayıt üzerinde çalışıp çalışamayacağına | Buton o kayıt için gizlenir. Toplu aksiyon onu atlar ve sayar |
| Bir alanda `.allow_see(\|request\| ...)` | Bir alanı kimin gördüğüne | Alan dışarıda bırakılır: değeri ne gönderilir ne yazılır |
| Bir alanda `.allow_change(\|request\| ...)` | Bir alanı kimin değiştirebileceğine | Alan devre dışı kalır ve ne gönderilirse gönderilsin sunucu değerini korur |
| Bir widget'ta `.allow(\|request\| ...)` | Bir widget'ı kimin gördüğüne | Widget dışarıda bırakılır ve adresi 403 ile cevap verir |
| Bir [sayfada](../configuration/pages.md) `.allow(\|request\| ...)` | Sayfayı kimin açabileceğine | Sayfa menüde olmaz ve adresleri 403 ile cevap verir |

Fonksiyonlar `&Request` alır; `larakit::user_id(request)` giriş yapmış kullanıcının id'sini verir. Async değildirler;
bu yüzden veritabanından yükleme yapamazlar: id'leri karşılaştırın ya da daha ince kuralları ada göre izinlere bırakın.
<!-- /rust -->

### Ziyaretçinin göremeyeceği kayıtlar

Kayıt kuralı tablonun her sayfasında, sayfa yüklendikten sonra çalışır. Gizlediği kayıtlar toplamda ve sayfa
sayısında yine sayılır. Kayıtları tamamen dışarıda tutmak için bunun yerine ekranın sorgusunu daraltın. Sorgu
request'i alır; böylece ziyaretçiye göre daraltabilir. Yukarıdaki ekranda, 1 numaralı kullanıcı olmayan bir okuyucu
bu durumda yalnızca kendi yazılarını görür:

```go fragment
Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
	if auth.ID(ctx) == "1" {
		return q
	}
	return q.WhereEq("user_id", auth.ID(ctx))
}).
```

```rust fragment
.query(|request, q| {
    if larakit::user_id(request) == Some("1") {
        return q;
    }
    let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
    q.filter(Post::user_id.eq(id.unwrap_or_default()))
})
```

Sorgu ekranın erişebileceği her şeyi sınırlar: tabloyu, formları, aksiyonları ve genel aramayı. Sorgunun dışındaki bir
kayıt, biri adresini elle yazsa bile 404 ile cevap verir.

## Ada göre izinler

Her ekranın, aksiyonun, widget'ın ve sayfanın adı olan bir izni de vardır. Tek bir fonksiyon hepsini tek bir yerde
cevaplar. Bu fonksiyon koddaki kurallardan önce sorulur ve ikisinin de onay vermesi gerekir. Fonksiyon yoksa her izin
verilmiş sayılır.

| Ad | Açtığı |
|---|---|
| `{screen}.view` | Menüdeki ekranı ve ekranın her adresini |
| `{screen}.create`, `{screen}.update` | Formu ve bir select'e seçenek eklemeyi. Yalnızca formu olan ekranlarda bulunur; oluşturulamayan bir ekranda `{screen}.create` olmaz |
| `{screen}.action.{name}` | Tek bir aksiyonu ve aynı adlı toplu aksiyonu. Kayıtları silinebilen bir ekranda `{screen}.action.delete` bulunur |
| `{screen}.bulk.{name}` | Aynı adlı bir aksiyonu olmayan toplu aksiyonu |
| `widget.{name}` | Bir pano widget'ını |
| `page.{page}` | Panelin bir sayfasını, onun widget'larını ve butonlarını, örneğin `page.reports` |
| `page.{page}.action.{name}` | Panelin bir sayfasındaki tek bir butonu |
| `page.{page}.save` | Panelin bir sayfasındaki formu kaydetmeyi |
| `{screen}.page.{page}` | Her kaydın bir sayfasını, örneğin `posts.page.history`; butonları için `.action.{name}` ile |
| `page.{plugin}/{page}` | Bir plugin'in sayfasını, örneğin `page.reports/posts` |
| `notifications` | Üst çubuktaki zili |

Liste, bir ekranın kodundaki kurallardan değil, ekranda ne olduğundan çıkar. Formu olan bir ekranda kural
(<!-- go -->`AllowCreate`<!-- /go --><!-- rust -->`allow_create`<!-- /rust -->) herkese hayır dese de `{screen}.create`
bulunur: kural her istekte çalıştığı için Larakit bunu önceden bilemez. Böyle bir izni vermek hiçbir şey açmaz, çünkü
koddaki kuralın da onaylaması gerekir. [Roller ekranında](roles.md) yine de görünür. Hiç oluşturmayan bir ekran bunu <!-- go -->`Creatable(false)`<!-- /go --><!-- rust -->`.creatable(false)`<!-- /rust --> ile söyler: `{screen}.create` izni
olmaz ve oluşturma adresleri 404 ile cevap verir (bkz. [yalnızca düzenleme](../resources/creating-records.md#yalnzca-dzenleme)).

Fonksiyonu panele verin. Burada 1 numaralı kullanıcı her şeyi yapabilir, diğer herkes her şeye bakabilir ve yazıları
değiştirebilir:

```go fragment
Can: func(ctx context.Context, permission string) bool {
	if auth.ID(ctx) == "1" {
		return true // sahibi her şeyi yapabilir
	}
	return strings.HasSuffix(permission, ".view") || permission == "posts.update"
},
```

```rust fragment
.can(|request, permission| {
    if larakit::user_id(request) == Some("1") {
        return true; // sahibi her şeyi yapabilir
    }
    permission.ends_with(".view") || permission == "posts.update"
})
```

<!-- go -->
Paneldeki `Permissions()` bütün izinleri menü sırasıyla listeler; her birinin bir `Name`'i, bir `Label`'ı ve ekranın
etiketi gibi bir `Group`'u vardır. Liste koddan gelir, bu yüzden her zaman kodla uyuşur. Panel denetlendikten sonra
hazırdır. İzin dağıtan bir ekran ya da seeder kurmak için kullanın.
<!-- /go -->
<!-- rust -->
Paneldeki `.permissions()` bütün izinleri menü sırasıyla listeler; her birinin bir adı, bir etiketi ve ekranın etiketi
gibi bir grubu vardır. Liste koddan gelir, bu yüzden her zaman kodla uyuşur. İzin dağıtan bir ekran ya da seeder
kurmak için kullanın.
<!-- /rust -->

## Her denetim sunucuda çalışır

Panelin her adresi kendi denetimini yapar: tablo, bir kayıt, form, her aksiyon, bir select'in seçenekleri,
yüklemeler, dosyalar, widget'lar ve sayfalar. Panelin asla göndermeyeceği bir istek, örneğin devre dışı bir alanı
kaydetmek ya da butonu gizli bir aksiyonu çalıştırmak, panelin vereceği cevabın aynısını alır: 403, 404 ya da korunan
eski değer. Yeni bir adres iznini sormadan cevap verirse Larakit'in testleri başarısız olur.

Bir plugin'in kendi route'ları istisnadır: kendi denetimlerini kendileri yapar. [Plugin'ler](../plugins/server-part.md#routelar)
sayfasına bakın. Panelin güvende kalmak için başka neler yaptığını [Güvenlik](../advanced/security.md) sayfası listeler.
