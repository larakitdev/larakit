---
title: Navigasyon
description: Menünün nasıl kurulduğu; öğelerinin nasıl gruplanıp sıralandığı, onlara nasıl ikon ve badge verildiği ve üst çubuktaki bağlantılar.
---

# Navigasyon

Menü panoyu ve ziyaretçinin açabileceği her ekranı ve her sayfayı listeler. Sırasına, gruplarına, ikonlarına ve
öğelerinin yanındaki sayılara kodda siz karar verirsiniz. Ziyaretçinin göremeyeceği bir ekran menüde gösterilmez ve
adresleri hiçbir şey bulmaz.

İşte bir blogun paneli. Yazılar, kategoriler ve yorumlar bir "Blog" başlığının, kullanıcılar ise "Team" başlığının
altında durur; onay bekleyen yorumlar "Comments"in yanında bir sayı olarak görünür:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{
			Posts(),
			Categories(),
			Comments(),
			Users(),
		},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Group("Blog").
		Columns(larakit.Text("title", "Title"))
}

func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Icon("folder").
		Group("Blog").
		Columns(larakit.Text("name", "Name"))
}

func Comments() *larakit.Resource[models.Comment] {
	return larakit.For[models.Comment]("comments", "Comments").
		Icon("message").
		Group("Blog").
		NavigationBadge(func(ctx context.Context) (int, error) {
			return model.Query[models.Comment]().WhereEq("approved", false).Count(ctx)
		}).
		Columns(larakit.Text("body", "Comment"))
}

func Users() *larakit.Resource[models.User] {
	return larakit.For[models.User]("users", "Users").
		Icon("users").
		Group("Team").
		Columns(larakit.Text("name", "Name"), larakit.Text("email", "Email"))
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, text};

use crate::models::{Category, Comment, Post, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .screen(posts())
        .screen(categories())
        .screen(comments())
        .screen(users())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .group("Blog")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
}

pub fn categories() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .icon("folder")
        .group("Blog")
        .columns([text("name", "Name", |c: &Category| c.name.clone())])
}

pub fn comments() -> Resource<Comment> {
    Resource::new("comments", "Comments", Comment::query)
        .icon("message")
        .group("Blog")
        .navigation_badge(|| async {
            Comment::query()
                .filter(Comment::approved.eq(false))
                .count()
                .await
        })
        .columns([text("body", "Comment", |c: &Comment| c.body.clone())])
}

pub fn users() -> Resource<User> {
    Resource::new("users", "Users", User::query)
        .icon("users")
        .group("Team")
        .columns([
            text("name", "Name", |u: &User| u.name.clone()),
            text("email", "Email", |u: &User| u.email.clone()),
        ])
}
```

`/admin` adresini açın: menüde, her biri kendi ikonuyla Posts, Categories ve Comments'i içeren bir "Blog" başlığı ve
Users'ı içeren bir "Team" başlığı görünür. Üç yorum beklerken "Comments"in yanında 3 yazar.

## Sıra

Menü şu sırayı izler:

1. Panelde [widget'lar](../widgets/overview.md) varsa `home` ikonuyla "Dashboard". Widget yoksa pano da yoktur ve panel ilk
   ekranla açılır.
2. Ekranlar, <!-- go -->`Screens`<!-- /go --><!-- rust -->`.screen(...)` çağrılarının<!-- /rust --> sırasıyla.
3. [Plugin'lerin](../plugins/using.md) ekranları, plugin'lerin sırasıyla.
4. Panelde [varsa](../users/roles.md#roller-ekran) Roller ekranı.
5. Panelin sayfaları, <!-- go -->`Pages`<!-- /go --><!-- rust -->`.page(...)` çağrılarının<!-- /rust --> sırasıyla. [Sayfalar](pages.md) bölümüne bakın.
6. Plugin'lerin sayfaları.

Sırayı değiştirmek için kodda ekranların ve sayfaların sırasını değiştirin. Bunun için ayrı bir numara yoktur.
Grupları başka bir sıraya koymak için, örneğin sayfaları ekranların üstüne almak için, onları listeleyin:
[Grupların sırası](#gruplarn-sras) bölümüne bakın.

## Gruplar

Bir ekranın grubu onu menüde bir başlığın altına koyar. Aynı başlığa sahip öğeler, kodda aralarına başka öğeler girse
bile birlikte gösterilir.

Grubu olmayan öğeler panoyla birlikte önce gelir. Sonra gruplar, ilk öğelerinin göründüğü sırayla gelir. Bir
[sayfa](pages.md) ve Roller ekranı da grubu aynı şekilde alır; böylece ekranlarınızla aynı başlığın altında
durabilirler.

### Grupların sırası

Grupları başka bir sıraya koymak için başlıklarını panelde listeleyin. Böylece bir sayfa grubu bir ekran grubundan
önce gelebilir:

```go fragment
MenuGroups: []string{"Dashboards", "User management"},
```

```rust fragment
.menu_groups(["Dashboards", "User management"])
```

Listelenen gruplar, grubu olmayan öğelerden sonra bu sırayla gelir. Listenin dışında kalan gruplar onlardan sonra,
ilk öğelerinin göründüğü sırayla gelir. Bir grubun içinde öğeler koddaki sıralarını korur. Liste bir başlığı iki kez
ya da hiçbir ekranın veya sayfanın grubu olmayan bir başlığı adlandırırsa panel başlamaz; böylece bir yazım hatası
fark edilmeden geçmez.

### Katlanabilen gruplar

`collapsible` layout'uyla bir grubun başlığına tıklamak grubu katlar. Tarayıcı bunu bir sonraki ziyaret için hatırlar.
Panele şunu ekleyin:

```go fragment
Layout: larakit.Layout{Groups: "collapsible"},
```

```rust fragment
.layout(Layout {
    groups: "collapsible".into(),
    ..Default::default()
})
```

Varsayılan `fixed`'dir: her grup açık kalır. Dar menü ve üstteki menü her zaman bütün grupları gösterir.

## İkonlar

Bir ekranın ikonu, menüdeki resmidir. İkonları [aksiyonlar](../actions/overview.md), [bağlantılar](#balantlar),
bildirimler, pano istatistikleri ve sayfalar da kullanır. Ne yerleşik olan ne de sizin eklediğiniz bir ikon adı
uygulamayı başlarken durdurur; böylece bir yazım hatası asla tarayıcıya ulaşmaz.

### Yerleşik ikonlar

| | | | | |
|---|---|---|---|---|
| `archive` | `arrow-left` | `arrow-right` | `bell` | `book` |
| `briefcase` | `calendar` | `cart` | `chart` | `check` |
| `clock` | `code` | `copy` | `credit-card` | `database` |
| `download` | `edit` | `eye` | `file` | `filter` |
| `flag` | `folder` | `gear` | `globe` | `heart` |
| `help` | `home` | `image` | `inbox` | `key` |
| `link` | `list` | `lock` | `logout` | `mail` |
| `map-pin` | `message` | `moon` | `package` | `phone` |
| `plus` | `refresh` | `search` | `send` | `shield` |
| `star` | `sun` | `tag` | `trash` | `truck` |
| `upload` | `user` | `users` | `warning` | `x` |

Liste protokolün bir parçasıdır: <!-- go -->`larakit.Icons`<!-- /go --><!-- rust -->`larakit::ICONS`<!-- /rust -->.

### Kendi ikonlarınız

Bir ikonu, bir ad ve 24'e 24'lük bir SVG çizgi çiziminin yoluyla, yani bir `<path>`'in `d` değeriyle ekleyin. Larakit
onu kendi ikonlarıyla aynı çizgi kalınlığıyla çizer. Burada yazılara bir kalem veriliyor:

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
	return &larakit.Panel{
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Icons: map[string]string{
			"pen": "M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
		},
		Screens: []larakit.Screen{
			larakit.For[models.Post]("posts", "Posts").
				Icon("pen").
				Columns(larakit.Text("title", "Title")),
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .icon("pen", "M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z")
        .screen(
            Resource::new("posts", "Posts", Post::query)
                .icon("pen")
                .columns([text("title", "Title", |p: &Post| p.title.clone())]),
        )
}
```

Ad küçük harflerden, rakamlardan ve tirelerden oluşur. Yol yalnızca harf, rakam, boşluk, virgül, nokta ve tire
içerebilir; böylece bir çizimden başka bir şey taşıyamaz. Yeni adı, ikon kullanılan her yerde kullanın.

## Badge'ler

Bir ekran menüde adının yanında bir sayı gösterebilir; ilk örnekteki onay bekleyen yorumlar gibi. Fonksiyon sayar ve
sayıyı verir.

<!-- rust -->
Sayı giriş yapmış kişiye ya da aktif [tenant'a](tenancy.md) bağlıysa, request'i alan
`.navigation_badge_with_request(...)`'i kullanın:

```rust
use larakit::Resource;

use crate::models::Order;

pub fn orders() -> Resource<Order> {
    Resource::new("orders", "Orders", Order::query)
        .icon("cart")
        .navigation_badge_with_request(|request| {
            let team = larakit::tenant_id(request)
                .and_then(|id| id.parse::<i64>().ok())
                .unwrap_or_default();
            async move {
                Order::query()
                    .filter(Order::team_id.eq(team))
                    .filter(Order::status.eq("paid"))
                    .count()
                    .await
            }
        })
}
```
<!-- /rust -->
<!-- go -->
Fonksiyon isteğin context'ini alır; böylece giriş yapmış ziyaretçi ya da aktif [tenant](tenancy.md) için sayabilir.
<!-- /go -->

Menü sayıları panel açıldığında, her yeni sayfada ve panelde yapılan her değişiklikten sonra okur. 0 hiçbir şey
göstermez; ekranı göremeyen bir ziyaretçi de sayı almaz. Fonksiyon her seferinde badge'i olan her ekran için çalışır;
bu yüzden onu veritabanının bir index'ten cevaplayabileceği tek bir sayımla sınırlı tutun.
[Büyük tablolar](../advanced/large-tables.md) sayfasına bakın.

Bir [badge sütunu](../tables/columns/overview.md) başka bir şeydir: tabloda bir değeri renkli bir etiket olarak gösterir.

## Yanda ya da üstte

Menü varsayılan olarak yandadır. `top` layout'uyla sayfanın üstünde, grup başlıkları olmayan bir satır olur:

```go fragment
Layout: larakit.Layout{Nav: "top"},
```

```rust fragment
.layout(Layout {
    nav: "top".into(),
    ..Default::default()
})
```

Yan menüde onu ikonlarına daraltan bir buton vardır; tarayıcı bu seçimi hatırlar. İkonu olmayan bir öğe orada ilk
harfini gösterir; bu yüzden insanlar dar menüyü kullanıyorsa her ekrana bir ikon verin. Küçük bir ekranda menü bir
butonun arkasındadır ve sayfanın üzerinde açılır.

Üst çubuğu kapatmak gibi diğer layout ayarları [Temalar ve layout](../styling/themes-and-layout.md#layout) sayfasında.

## Bağlantılar

Bağlantılar üst çubukta, aramanın ve zilin yanındaki butonlardır. İkonu olan bir bağlantı yalnızca ikonu gösterir,
etiketi tooltip olur. Kullanıcı menüsü de "Log out"un üstünde bağlantılar alır.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Links: []larakit.Link{
			{Label: "Website", Href: "/", Icon: "globe"},
			{Label: "Drafts", Href: "/admin/posts?filter.status=draft", Icon: "edit"},
			{Label: "Help", Href: "https://example.com/help", Icon: "help",
				Allow: func(ctx context.Context) bool { return auth.ID(ctx) == "1" }},
		},
		UserMenu: []larakit.Link{
			{Label: "Write a post", Href: "/admin/posts/create", Icon: "plus"},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Link, Panel};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .links([
            Link::new("Website", "/").icon("globe"),
            Link::new("Drafts", "/admin/posts?filter.status=draft").icon("edit"),
            Link::new("Help", "https://example.com/help")
                .icon("help")
                .allow(|request| larakit::user_id(request) == Some("1")),
        ])
        .user_menu([Link::new("Write a post", "/admin/posts/create").icon("plus")])
}
```

<!-- go -->
| Alan | Ne yapar |
|---|---|
| `Label` | Metin. Zorunlu |
| `Href` | Bu sitede `/` ya da `/admin/posts` gibi bir yol veya `https://` ile başlayan bir adres |
| `Icon` | Bir [yerleşik ikon](#yerleik-ikonlar) ya da kendi ikonlarınızdan biri |
| `IconOnly` | Yalnızca ikonu gösterir, etiket tooltip olur |
| `Color`, `Variant`, `Size` | Bağlantıyı o görünüşte bir buton olarak çizer. [Üst çubuk ve render hook'lar](../styling/render-hooks.md) sayfasına bakın |
| `Badge`, `BadgeColor` | Butonun üzerinde `New` gibi küçük bir etiket |
| `Post` | Adresi açmak yerine CSRF token'ıyla bir POST gönderir. Bu durumda `Href` bu sitede bir yol olmalıdır |
| `Allow` | Bağlantıyı kimin gördüğü. Varsayılan olarak paneldeki herkes |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `Link::new(label, href)` | Metin ve bu sitede `/` ya da `/admin/posts` gibi bir yol veya `https://` ile başlayan bir adres |
| `.icon(name)` | Bir [yerleşik ikon](#yerleik-ikonlar) ya da kendi ikonlarınızdan biri |
| `.icon_only()` | Yalnızca ikonu gösterir, etiket tooltip olur |
| `.color(tone)`, `.variant(style)`, `.size(size)` | Bağlantıyı o görünüşte bir buton olarak çizer. [Üst çubuk ve render hook'lar](../styling/render-hooks.md) sayfasına bakın |
| `.badge(text)`, `.badge_color(tone)` | Butonun üzerinde `New` gibi küçük bir etiket |
| `.post()` | Adresi açmak yerine CSRF token'ıyla bir POST gönderir. Bu durumda adres bu sitede bir yol olmalıdır |
| `.allow(check)` | Bağlantıyı kimin gördüğü. Varsayılan olarak paneldeki herkes |
<!-- /rust -->

Etiketi olmayan, başka türde bir adresi olan ya da bilinmeyen bir ikon kullanan bağlantı uygulamayı başlarken
durdurur.

Denetim bağlantıyı yalnızca gizler. Bağlantının gösterdiği sayfa kendi denetimini kendisi yapmalıdır.

Sunucuda bir aksiyon çalıştıran butonlar ile menüde ve üst çubukta `sidebar.nav.start` ve `sidebar.nav.end` gibi kendi
öğelerinizi koyabileceğiniz yerler [Üst çubuk ve render hook'lar](../styling/render-hooks.md) sayfasında. Menünün tamamını kendi
bileşeninizle değiştirmek için [Layout parçaları](../styling/layout-parts.md) sayfasındaki `nav` parçasına bakın.
