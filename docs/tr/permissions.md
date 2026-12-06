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

Kuralın nasıl yazılacağını [Yapılandırma](panel/configuration.md#eriim), misafirlerin nasıl giriş yapacağını ise
[Giriş yapmak](panel/sign-in.md) gösterir.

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
			larakit.TextInput("title", "Title").Required(),
			larakit.Select("status", "Status", "draft", "published").Default("draft").Required().
				AllowChange(isOwner),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Toggle("featured", "Featured").AllowSee(isOwner),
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
use larakit::{Panel, Resource, items, select, select_from, text, text_input, toggle};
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
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                select("status", "Status", &["draft", "published"], |p: &Post| {
                    p.status.clone()
                })
                .default_value("draft")
                .required()
                .allow_change(is_owner),
                select_from("user_id", "Author", User::query, User::name, |p: &Post| {
                    p.user_id
                })
                .required(),
                toggle("featured", "Featured", |p: &Post| p.featured).allow_see(is_owner),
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
| Bir [sayfada](panel/pages.md) `Allow(func(ctx) bool)` | Sayfayı kimin açabileceğine | Sayfa menüde olmaz ve adresleri 403 ile cevap verir |

Fonksiyonlar isteğin `context.Context`'ini alır; bu yüzden içlerinde `auth.ID(ctx)` ve `auth.User[models.User](ctx)`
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
| Bir [sayfada](panel/pages.md) `.allow(\|request\| ...)` | Sayfayı kimin açabileceğine | Sayfa menüde olmaz ve adresleri 403 ile cevap verir |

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
| `{screen}.create`, `{screen}.update` | Formu ve bir select'e seçenek eklemeyi. Yalnızca formu olan ekranlarda bulunur |
| `{screen}.action.{name}` | Tek bir aksiyonu ve aynı adlı toplu aksiyonu. Kayıtları silinebilen bir ekranda `{screen}.action.delete` bulunur |
| `{screen}.bulk.{name}` | Aynı adlı bir aksiyonu olmayan toplu aksiyonu |
| `widget.{name}` | Bir pano widget'ını |
| `page.{page}` | Panelin bir sayfasını, onun widget'larını ve butonlarını, örneğin `page.reports` |
| `page.{page}.action.{name}` | Panelin bir sayfasındaki tek bir butonu |
| `page.{page}.save` | Panelin bir sayfasındaki formu kaydetmeyi |
| `{screen}.page.{page}` | Her kaydın bir sayfasını, örneğin `posts.page.history`; butonları için `.action.{name}` ile |
| `page.{plugin}/{page}` | Bir plugin'in sayfasını, örneğin `page.reports/posts` |
| `notifications` | Üst çubuktaki zili |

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

## Veritabanındaki roller

Panel, bir fonksiyon yerine rolleri veritabanında tutabilir. Bir rol bir ad, bir etiket ve izin adlarından oluşan bir
listedir. Bir ziyaretçi rollerinden birinin verdiği şeyi yapabilir; koddaki kurallar yine geçerlidir. Rolü olmayan bir
ziyaretçi boş bir panel görür.

`npx larakit install --roles` yeni bir panelde rolleri açar ve oluşturduğu ilk yöneticiyi süper yönetici yapar.
`npx larakit install`'ın roller olmadan kurduğu bir panelde onları şöyle açın:

```bash
npx larakit roles install --super 1
```

`--super`, her şeyi yapabilen süper yöneticilerin id'lerini virgülle ayırarak listeler.
Komut <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust --> dosyasına tek bir ayar ekler
ve rolleri menüden yöneten [Roller ekranını](#roller-ekran) açar:

```go fragment
p := &larakit.Panel{
	// ...
	// Roller kimin neyi yapabileceğini veritabanında tutar. Süper yöneticiler, kullanıcı id'lerine göre, her şeyi yapabilir.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
}
// Roller ekranı rolleri ve her birinin neler yapabileceğini menüden yönetir.
return p.RolesScreen()
```

```rust fragment
// Roller kimin neyi yapabileceğini veritabanında tutar. Süper yöneticiler, kullanıcı id'lerine göre, her şeyi yapabilir.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// Roller ekranı rolleri ve her birinin neler yapabileceğini menüden yönetir.
.roles_screen()
```

Sonra migration'ları çalıştırın:

<!-- go -->
```bash
go run . migrate
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- migrate
```
<!-- /rust -->

Migration'ı panelin kendisi getirir, yalnızca roller açıkken. Üç tablo oluşturur: `larakit_roles`,
`larakit_role_permissions` ve `larakit_role_users`. `npx larakit roles remove` rolleri yeniden kapatır, tabloları ve
satırlarını korur. [Komut satırı](cli.md) sayfasına bakın.

Kendi yazdığınız bir panelde rolleri kod yazmadan yönetmek için [Roller ekranını](#roller-ekran) ekleyin.

<!-- go -->
Bir panel `Roles` ya da `Can` alır, ikisini birden almaz; `Roles` da `User` gerektirir.

| `Roles` alanı | Ne yapar |
|---|---|
| `User` | Ziyaretçinin rolleriyle birlikte tutulan id'sini verir. `""` hiç kimsedir ve hiçbir şey almaz. `auth.ID` giriş yapmış kullanıcının id'sini kullanır |
| `SuperAdmins` | Her şeyi yapabilen kullanıcılar, id'ye göre |
| `Super` | Her şeyi kimin yapabileceğine kodda karar verir |
<!-- /go -->
<!-- rust -->
Bir panel `.roles(...)` ya da `.can(...)` alır, ikisini birden almaz.

| Metot | Ne yapar |
|---|---|
| `Roles::logged_in()` | Giriş yapmış kullanıcının id'sini kullanır |
| `Roles::new(\|request\| async { ... })` | Ziyaretçinin rolleriyle birlikte tutulan id'sini verir. `None` hiç kimsedir ve hiçbir şey almaz |
| `.super_admins(["1"])` | Her şeyi yapabilen kullanıcılar, id'ye göre |
| `.super_admin(\|request\| async { ... })` | Her şeyi kimin yapabileceğine kodda karar verir |
<!-- /rust -->

### Süper yöneticiler

Süper yöneticiler asla veritabanından değil, koddan gelir; böylece kimse Roller ekranında kendini süper yönetici
yapamaz. Her [tenant'ta](panel/tenancy.md) bütün izinlere sahiptirler ve koddaki kurallar onlara da uygulanır. Süper
yönetici yoksa biri kodda bir rol verene kadar kimse hiçbir şey yapamaz.

### Roller ekranı

Roller ekranı menüye "Roles" ekler. Rolleri, her birinin kaç izni ve kaç kişisi olduğuyla listeler ve bir rol
oluşturmak ya da değiştirmek için bir form açar: anahtarı, adı ve ekrana, sayfaya ya da widget'a göre gruplanmış,
bütün bir grubu işaretleyen kutularla birlikte izinleri. Roller orada tek tek ya da birkaçı birden silinebilir.

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	p := &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Auth:    larakit.Auth[models.User](),
		Roles:   &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
		Screens: []larakit.Screen{Posts()},
	}
	return p.RolesScreen(larakit.RolesScreenGroup("Team"))
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title"))
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, Roles, RolesScreen, text};

use crate::models::{Post, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .roles(Roles::logged_in().super_admins(["1"]))
        .screen(posts())
        .roles_screen_with(RolesScreen::new().group("Team"))
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
}
```

1 numaralı kullanıcı olarak giriş yapın: "Roles" menüde "Team" altında, `/admin/roles` adresindedir. Yazılar ekranının
izinleriyle bir "Editor" rolü oluşturun. Değiştirilmiş bir rolü kaydetmek önce neyin değiştiğini gösterir: rolün
kazandığı ve kaybettiği izinleri ve rolün kaç kişide olduğunu.

<!-- go -->
Seçeneksiz `RolesScreen()` ekranı varsayılanlarıyla ekler: `/admin/roles` adresi, "Roles" etiketi ve `shield` ikonu.

| Seçenek | Ne yapar |
|---|---|
| `RolesScreenSlug(slug)` | Adres; varsayılanı `roles` |
| `RolesScreenLabel(label)` | Menüdeki ad |
| `RolesScreenIcon(icon)` | Menüdeki ikon |
| `RolesScreenGroup(group)` | Menüdeki grup |
| `RolesScreenAllow(fn)` | İzinlerine ek olarak, onu kimin kullanabileceği |
<!-- /go -->
<!-- rust -->
`.roles_screen()` ekranı varsayılanlarıyla ekler: `/admin/roles` adresi, "Roles" etiketi ve `shield` ikonu.

| `RolesScreen` metodu | Ne yapar |
|---|---|
| `.slug(slug)` | Adres; varsayılanı `roles` |
| `.label(label)` | Menüdeki ad |
| `.icon(icon)` | Menüdeki ikon |
| `.group(group)` | Menüdeki grup |
| `.allow(fn)` | İzinlerine ek olarak, onu kimin kullanabileceği |
<!-- /rust -->

Ekranın, diğerleriyle birlikte listede yer alan dört izni vardır: `roles.view`, `roles.create`, `roles.update` ve
`roles.action.delete`. Süper yönetici bunlara her zaman sahiptir. [Multi-tenancy](panel/tenancy.md#tenant-bana-roller)
ile her tenant'ın kendi rolleri olur.

Ekran kendi kurallarını sunucuda korur; böylece kimse sahip olduğundan fazlasını alamaz:

- Ziyaretçinin sahip olmadığı bir izin, bir rolü kaydettiğinde dışarıda bırakılır. Bilinmeyen izinler reddedilir.
- Ziyaretçinin yapamadığı bir şeyi yapabilen bir rol yalnızca gösterilir. Ziyaretçi onu değiştiremez ya da silemez,
  toplu silme de ona dokunmaz.
- Bir rolü kaydetmek formun açıldığı sürümü gerektirir; böylece iki kişi asla birbirinin üzerine yazmaz.

### Paneli bir rol olarak görmek

Bir rolün satırındaki ⋮ menüsünde bulunan "See the panel as this role", paneli yalnızca o role sahip birinin göreceği
gibi gösterir: menüyü, ekranları, butonları ve widget'ları. Üstteki bir çubuk bunu "End preview" ile birlikte belirtir.

- **Hiçbir şey kaydedilmez.** Bir şeyi değiştirecek her istek "This is a preview; nothing is saved." mesajıyla
  reddedilir: bir formu kaydetmek, bir aksiyon, bir silme, bir yükleme, bildirimleri okundu işaretlemek. Arama ve
  dışa aktarma gibi yalnızca okuyan işlemler çalışır.
- **Asla sahip olduğunuzdan fazlası değil.** Önizleme yalnızca Roller ekranını gören birine ve yalnızca bütün
  izinlerine sahip olduğu bir rol için sunulur. Koddaki kurallar ziyaretçinin gerçekte kim olduğunu görmeye devam eder.
- **Session'da tutulur.** Önizleme sona erene kadar yenileme, yeni sekme ve bağlantılar paneli o rolün gözünden
  gösterir. Başkaları bundan hiçbir şey görmez.
- **Kendiliğinden sona erer:** rol silindiğinde, rolün sahip olduğu bir izni kaybettiğinizde ya da başka bir
  [tenant](panel/tenancy.md) seçtiğinizde. Önizleme sırasında çıkış yapmak çalışır.

Buton önizlemeyi CSRF token'ıyla birlikte `{"role": "editor"}` gövdesini `{path}/preview` adresine, örneğin
`/admin/preview`'a, POST ederek başlatır; "End preview" de aynı adrese bir DELETE gönderir. Önizleme yalnızca paneli
kapsar: uygulamanızın panel dışındaki kendi route'ları etkilenmez.

### Bir kişinin formundaki roller

Bir kullanıcılar ekranı tek bir alanla rol de verebilir. Bunu formun alanlarına ekleyin:

```go fragment
larakit.RolesField("Roles"),
```

```rust fragment
larakit::roles_field("Roles"),
```

Alan rolleri checkbox olarak listeler ve onları kaydın id'si için tutar; bu id, roller ayarının verdiği id olmalıdır.
Formun input'unun bunun için bir alana ihtiyacı yoktur: panel rolleri kayıtla aynı transaction içinde kaydeder.

Alan Roller ekranını gerektirir ve onun kurallarını korur: alanı yalnızca rolleri güncelleyebilen biri görür,
ziyaretçinin yapamadığı bir şeyi yapabilen bir rol gösterilir ama işaretlenemez ya da işareti kaldırılamaz ve kimse
kendi rollerini değiştiremez. Alanı göndermeyen bir form rolleri olduğu gibi bırakır.

Rollerin altında, "What they can do" işaretli rollerin verdiği bütün izinleri, Roller ekranındaki gibi gruplanmış ve
her birini veren rollerle birlikte listeler. Liste, hiçbir şey kaydedilmeden önce, kutular işaretlendikçe güncellenir.
id'siyle süper yönetici olan biri, her şeyi yapabilen biri olarak gösterilir. Koddaki bir denetim başka biri hakkında
sorulamaz; bu yüzden onlar için liste rollerinin verdiği şeyi gösterir.

### Kodda rol vermek

Roller kodda da oluşturulup verilebilir; örneğin bir seeder'da:

```go
// database/seeders/roles.go
package seeders

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
)

// Editors, editor rolünü oluşturur ve 7 numaralı kullanıcıya verir.
func Editors(ctx context.Context) error {
	err := larakit.SaveRole(ctx, larakit.Role{
		Name:        "editor",
		Label:       "Editor",
		Permissions: []string{"posts.view", "posts.update", "posts.action.publish"},
	})
	if err != nil {
		return err
	}
	return larakit.GiveRole(ctx, "7", "editor")
}
```

```rust
// src/seeders.rs
use larakit::Role;

/// Editor rolünü oluşturur ve 7 numaralı kullanıcıya verir.
pub async fn editors() -> laravel::Result<()> {
    larakit::save_role(&Role {
        name: "editor".into(),
        label: "Editor".into(),
        permissions: vec![
            "posts.view".into(),
            "posts.update".into(),
            "posts.action.publish".into(),
        ],
    })
    .await?;
    larakit::give_role("7", "editor").await
}
```

<!-- go -->
| Fonksiyon | Ne yapar |
|---|---|
| `SaveRole(ctx, role)` | Bir rol oluşturur ya da etiketini ve izinlerini değiştirir |
| `DeleteRole(ctx, name)` | Bir rolü siler. Ona sahip olanlar rolün verdiklerini kaybeder |
| `GiveRole(ctx, user, role)` | Bir kullanıcıya rol verir |
| `TakeRole(ctx, user, role)` | Bir kullanıcıdan rol alır |
| `RolesOf(ctx, user)` | Bir kullanıcının rollerinin adları, ada göre sıralı |
| `ListRoles(ctx)` | İzinleriyle birlikte bütün roller |
| `GetRole(ctx, name)` | İzinleriyle birlikte tek bir rol, ya da nil |

[Multi-tenancy](panel/tenancy.md#tenant-bana-roller) ile bunlar context'in tenant'ında çalışır. Panelin dışında önce
`WithTenant` ile context'e bir tenant verin.
<!-- /go -->
<!-- rust -->
| Fonksiyon | Ne yapar |
|---|---|
| `save_role(&role)` | Bir rol oluşturur ya da etiketini ve izinlerini değiştirir |
| `delete_role(name)` | Bir rolü siler. Ona sahip olanlar rolün verdiklerini kaybeder |
| `give_role(user, role)` | Bir kullanıcıya rol verir |
| `take_role(user, role)` | Bir kullanıcıdan rol alır |
| `roles_of(user)` | Bir kullanıcının rollerinin adları, ada göre sıralı |
| `list_roles()` | İzinleriyle birlikte bütün roller |
| `get_role(name)` | İzinleriyle birlikte tek bir rol, ya da `None` |

[Multi-tenancy](panel/tenancy.md#tenant-bana-roller) ile bunlar içinde çalıştıkları isteğin aktif tenant'ında çalışır.
Panelin dışında tenant'ı `give_role_for_tenant` gibi `_for_tenant` fonksiyonlarıyla belirtin.
<!-- /rust -->

Kullanıcı, roller ayarının verdiği metnin aynısıdır, örneğin `"7"`. Bir ziyaretçinin izinleri her istekte bir kez,
tek bir sorguyla okunur; bu yüzden verilen ya da alınan bir rol bir sonraki istekten itibaren geçerli olur. İzinler
okunamazsa hiçbir şey verilmez.

## Her denetim sunucuda çalışır

Panelin her adresi kendi denetimini yapar: tablo, bir kayıt, form, her aksiyon, bir select'in seçenekleri,
yüklemeler, dosyalar, widget'lar ve sayfalar. Panelin asla göndermeyeceği bir istek, örneğin devre dışı bir alanı
kaydetmek ya da butonu gizli bir aksiyonu çalıştırmak, panelin vereceği cevabın aynısını alır: 403, 404 ya da korunan
eski değer. Yeni bir adres iznini sormadan cevap verirse Larakit'in testleri başarısız olur.

Bir plugin'in kendi route'ları istisnadır: kendi denetimlerini kendileri yapar. [Plugin'ler](plugins.md#routelar)
sayfasına bakın. Panelin güvende kalmak için başka neler yaptığını [Güvenlik](security.md) sayfası listeler.
