---
title: Üst çubuk ve render hook'lar
description: Üst çubuktaki bağlantılar ve aksiyonlar; panelin 24 render hook'undaki butonlar, badge'ler, banner'lar ve metinler.
---

# Üst çubuk ve render hook'lar

Panelde, hiçbir parçasını değiştirmeden kendi eklemelerinizi yapabileceğiniz yerler vardır: üst çubuktaki bağlantılar
ve aksiyonlar ile menünün, tabloların, formların, sayfanın ve giriş formunun çevresindeki 24 adlandırılmış nokta, yani
render hook'lar.
Bunları sunucu kodundan hazır öğelerle ya da bir plugin'den gelen React bileşenleriyle doldurun.

## Üst çubuk bağlantıları

Bağlantılar üst çubuktaki butonlardır. Her biri bir adres açar ya da sitenizdeki bir yola POST gönderir:

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Links: []larakit.Link{
			{Label: "Docs", Href: "https://larakit.com/docs", Icon: "book", Variant: "outline", Badge: "New", BadgeColor: "success"},
			{Label: "Drafts", Href: "/admin/posts?filter.status=draft", Icon: "file", Variant: "ghost"},
			{Label: "Clear cache", Href: "/cache/clear", Icon: "refresh", Variant: "ghost", IconOnly: true, Post: true},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Link, Panel};

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some()).links([
        Link::new("Docs", "https://larakit.com/docs")
            .icon("book")
            .outline()
            .badge("New")
            .badge_color("success"),
        Link::new("Drafts", "/admin/posts?filter.status=draft")
            .icon("file")
            .ghost(),
        Link::new("Clear cache", "/cache/clear")
            .icon("refresh")
            .ghost()
            .icon_only()
            .post(),
    ])
}
```

Üst çubuk artık yeşil bir "New" badge'iyle "Docs"u, yazılar listesini taslaklara filtrelenmiş açan "Drafts"ı ve
CSRF token'ıyla `/cache/clear` yoluna POST gönderen bir yenileme ikonunu gösterir.

<!-- go -->
| Alan | Ne yapar |
|---|---|
| `Label` | Metin. `IconOnly` ile tooltip |
| `Href` | Bu sitede `/admin/posts` gibi bir yol ya da `https://` ile başlayan bir adres |
| `Icon` | Panelin bir ikonu |
| `Color` | `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` ya da `cyan` |
| `Variant` | `solid`, `soft`, `outline`, `ghost` ya da `link` |
| `Size` | `xs`, `sm`, `md` ya da `lg` |
| `Badge`, `BadgeColor` | Butonun üzerinde küçük bir badge ve rengi |
| `IconOnly` | Yalnızca ikonu gösterir. `Icon` gerektirir |
| `Post` | Adresi açmak yerine CSRF token'ıyla bir `POST` gönderir. `Href` bu sitede bir yol olmalıdır |
| `Allow` | Bağlantıyı kimin göreceğine her istekte karar verir |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `Link::new(label, href)` | Metin ve bu sitede `/admin/posts` gibi bir yol ya da `https://` ile başlayan bir adres |
| `.icon(name)` | Panelin bir ikonu |
| `.color(tone)` | `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` ya da `cyan` |
| `.variant(v)`, `.solid()`, `.soft()`, `.outline()`, `.ghost()`, `.link()` | Butonun stili |
| `.size(size)` | `xs`, `sm`, `md` ya da `lg` |
| `.badge(text)`, `.badge_color(tone)` | Butonun üzerinde küçük bir badge ve rengi |
| `.icon_only()` | Yalnızca ikonu gösterir, etiket tooltip olur. `.icon(...)` gerektirir |
| `.post()` | Adresi açmak yerine CSRF token'ıyla bir `POST` gönderir. Adres bu sitede bir yol olmalıdır |
| `.allow(\|request\| ...)` | Bağlantıyı kimin göreceğine her istekte karar verir |
<!-- /rust -->

Aynı bağlantılar kullanıcı menüsünde de çalışır: [Yapılandırma](../configuration/user-menu.md#kullanc-mens) sayfasına bakın.

## Üst çubuk aksiyonları

Üst çubuk aksiyonu, bir satır aksiyonu gibi sunucu kodunuzu çalıştıran bir butondur: önce sorabilir, bir diyalogda ya
da çekmecede form gösterebilir ve bir mesajla cevap verebilir.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

// Announcement, duyuru formunun gönderdiğidir.
type Announcement struct {
	Text string `json:"text"`
}

func (a *Announcement) Rules() validation.Rules {
	return validation.For(a, rule.Field(&a.Text, rule.Required, rule.Max(500)))
}

func Panel() *larakit.Panel {
	panel := &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
	}
	return panel.TopbarAction(
		larakit.HeaderAction("sync", "Sync", func(ctx context.Context) (string, error) {
			return "Synced.", nil
		}).Icon("refresh").Soft().Confirm("Sync the shop now?"),
		larakit.HeaderAsk("announce", "Announce", func(ctx context.Context, in Announcement) (string, error) {
			return "Sent: " + in.Text, nil
		}, larakit.Textarea("text").Label("Message").Required()).Icon("message").SlideOver(),
	)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Panel, Textarea};

/// Duyuru formunun gönderdiği.
#[laravel::input]
#[validate(anyone)]
pub struct Announcement {
    #[validate(required, max_length(500))]
    pub text: String,
}

pub fn panel() -> Panel {
    let sync = Action::new("sync", "Sync", |_: ()| async { Ok("Synced.".to_owned()) })
        .icon("refresh")
        .soft()
        .confirm("Sync the shop now?");
    let announce = Action::ask(
        "announce",
        "Announce",
        [Textarea::keyed("text").label("Message").required()],
        |_: (), input: Announcement| async move { Ok(format!("Sent: {}", input.text)) },
    )
    .icon("message")
    .slide_over();
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .topbar_actions([sync, announce])
}
```

"Sync" çalışmadan önce sorar; "Announce" bir çekmecede form açar. Cevap bir mesaj olarak görünür.

Her aksiyonun, panelin izin listesinde `topbar.action.sync` gibi `topbar.action.{name}` biçiminde bir izni vardır. Bu
izni olmayan ya da aksiyonun kendi yetkilendirmesinin reddettiği kişi butonu görmez ve sunucu isteği 403 ile reddeder.
[İzinler](../users/permissions.md) sayfasına bakın.

## Render hook'lar

Render hook, paneldeki adlandırılmış bir noktadır. Bilinmeyen adlar uygulamayı başlarken durdurur.
`npx larakit hooks list` bunları listeler.

| Bölge | Hook | Nerede |
|---|---|---|
| Üst çubuk | `topbar.start` | Üst çubuğun başında; menü butonu, marka ve tenant seçicinin ardından |
| | `topbar.before-search` | Aramadan hemen önce |
| | `topbar.after-search` | Aramadan hemen sonra |
| | `topbar.end` | Üst çubuğun sonunda (üst çubuk kapalıyken yan menünün altında) |
| Yan menü | `sidebar.header` | Yan menünün en üstünde |
| | `sidebar.nav.start` | Menüde, ilk öğeden önce |
| | `sidebar.nav.end` | Menüde, son öğeden sonra |
| | `sidebar.footer` | Yan menünün en altında |
| İçerik | `content.start` | Ekranın, panonun ya da sayfanın üstünde |
| | `content.end` | Ekranın, panonun ya da sayfanın altında |
| Sayfa başlığı | `page.header.actions.before` | Bir ekranın ya da sayfanın başlığındaki butonlardan önce |
| | `page.header.actions.after` | Bu butonlardan sonra |
| Tablo | `table.toolbar.start` | Tablonun araç çubuğunun başında, arama ve filtrelerden önce |
| | `table.toolbar.end` | Tablonun araç çubuğunun sonunda |
| | `table.before` | Tablonun üstünde, sekmelerinin altında |
| | `table.after` | Tablonun altında, sayfalardan sonra |
| Form | `form.before` | Bir formun alanlarının üstünde |
| | `form.after` | Bir formun alanlarının altında |
| Kayıt | `infolist.before` | Bir kaydın görünümündeki girdilerin üstünde |
| | `infolist.after` | Onların altında |
| Gövde | `body.start` | Panelin en üstünde, üst çubuğun ve menünün de üstünde |
| | `body.end` | Panelin en altında |
| Giriş sayfası | `auth.login.before` | Giriş kartının içinde, formun üstünde |
| | `auth.login.after` | Giriş kartının içinde, formun altında |

Yan menünün hook'ları yalnızca menü yandayken vardır. Giriş sayfasının hook'larının
[kendi kuralları](#giri-sayfas) vardır.

### Sunucudan gelen öğeler

Bir hook'u beş tür öğe doldurur; Larakit bunları panelin stilinde çizer:

<!-- go -->
| Öğe | Nasıl yapılır | Seçenekler |
|---|---|---|
| Buton | `larakit.HookButton(label, href)` | `Icon`, `Color`, `Variant`, `Solid`, `Soft`, `Outline`, `Ghost`, `Link`, `Size`, `Badge`, `BadgeColor`, `IconOnly`, `Post` |
| Aksiyon | `larakit.HookAction(action)` | Aksiyonun üzerinde ayarlanır. İzni `hook.action.{name}` |
| Badge | `larakit.HookBadge(label)` | `Icon`, `Color`, `Href` |
| Banner | `larakit.HookBanner(title)` | `Description`, `Icon`, `Color` |
| Metin | `larakit.HookText(text)` | `Icon`, `Color` |
<!-- /go -->
<!-- rust -->
| Öğe | Nasıl yapılır | Seçenekler |
|---|---|---|
| Buton | `HookItem::button(label, href)` | `.icon`, `.color`, `.variant`, `.solid`, `.soft`, `.outline`, `.ghost`, `.link`, `.size`, `.badge`, `.badge_color`, `.icon_only`, `.post` |
| Aksiyon | `HookItem::action(action)` | Aksiyonun üzerinde ayarlanır. İzni `hook.action.{name}` |
| Badge | `HookItem::badge(label)` | `.icon`, `.color`, `.href` |
| Banner | `HookItem::banner(title)` | `.description`, `.icon`, `.color` |
| Metin | `HookItem::text(text)` | `.icon`, `.color` |
<!-- /rust -->

Her öğe ayrıca <!-- go -->`Allow`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust --> alır; bu, öğeyi kimin
göreceğine her istekte karar verir.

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
	deploy := larakit.HeaderAction("deploy", "Deploy", func(ctx context.Context) (string, error) {
		return "Deploy started.", nil
	}).Icon("send").Color("success").Confirm("Deploy the current build?")

	panel := &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
	}
	return panel.
		RenderHook("topbar.start", larakit.HookBadge("Staging").Icon("flag").Color("warning")).
		RenderHook("page.header.actions.after", larakit.HookAction(deploy)).
		RenderHook("form.before",
			larakit.HookBanner("Maintenance tonight").
				Description("Saving pauses for a few minutes at 02:00 UTC.").
				Icon("warning").Color("warning"),
		).
		RenderHook("sidebar.footer", larakit.HookButton("Help", "/help").Icon("book").Ghost()).
		RenderHook("body.end",
			larakit.HookText("Build 42").Icon("code").Color("gray").
				Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" }),
		)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{HookItem, Panel};

pub fn panel() -> Panel {
    let deploy = Action::new("deploy", "Deploy", |_: ()| async {
        Ok("Deploy started.".to_owned())
    })
    .icon("send")
    .color("success")
    .confirm("Deploy the current build?");

    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .render_hook(
            "topbar.start",
            HookItem::badge("Staging").icon("flag").color("warning"),
        )
        .render_hook("page.header.actions.after", HookItem::action(deploy))
        .render_hook(
            "form.before",
            HookItem::banner("Maintenance tonight")
                .description("Saving pauses for a few minutes at 02:00 UTC.")
                .icon("warning")
                .color("warning"),
        )
        .render_hook(
            "sidebar.footer",
            HookItem::button("Help", "/help").icon("book").ghost(),
        )
        .render_hook(
            "body.end",
            HookItem::text("Build 42")
                .icon("code")
                .color("gray")
                .allow(|request| larakit::user_id(request) == Some("1")),
        )
}
```

Üst çubuk artık sarı bir "Staging" badge'iyle başlar, her ekranın başlığında önce soran bir "Deploy" butonu vardır, her
formun alanlarının üstünde bir uyarı banner'ı durur ve id'si 1 olan kullanıcı en altta "Build 42" yazısını görür.

<!-- go -->
Bunu struct içinde ayarlamayı tercih ederseniz, paneldeki `Hooks` aynı şeyi `larakit.RenderHook{Name, Items}`
listesi olarak tutar.
<!-- /go -->

Bir hook'taki aksiyon, üst çubuk aksiyonu gibi çalışır, `hook.action.{name}` iznini gerektirir ve adı hook'lardaki
diğer bütün aksiyonlardan, panelin plugin'lerininkilerden de, farklı olmalıdır.

Bir plugin de, hiç React olmadan, her hook'a öğe getirebilir:
[Render hook'lardaki öğeler](../plugins/server-part.md#render-hooklardaki-eler) bölümüne bakın.

### Giriş sayfası

`auth.login.before` ve `auth.login.after`, panelin kendi [giriş sayfasındaki](../configuration/sign-in.md) kartın
içinde, formun üstünde ve altındadır. Burada sayfanın kimin için olduğunu söyler ve ikinci bir giriş yolu eklerler:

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
	panel := &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
	}
	return panel.
		RenderHook("auth.login.before", larakit.HookText("For the people of the shop.")).
		RenderHook("auth.login.after",
			larakit.HookText("or"),
			larakit.HookButton("Sign in with Google", "/auth/google/redirect").Outline(),
		)
}
```

```rust
// src/admin.rs
use larakit::{HookItem, Panel};

use crate::models::User;

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .render_hook(
            "auth.login.before",
            HookItem::text("For the people of the shop."),
        )
        .render_hook("auth.login.after", HookItem::text("or"))
        .render_hook(
            "auth.login.after",
            HookItem::button("Sign in with Google", "/auth/google/redirect").outline(),
        )
}
```

O butonun arkasındaki kod [Başka bir giriş yolu](../configuration/sign-in.md#baka-bir-giri-yolu) bölümündedir.

- Butonlar ve banner'lar kart kadar geniştir. Metinler ve badge'ler ortalanır.
- Aksiyon dışında her öğeyi alırlar. O sayfada kimse giriş yapmamış olduğu için oradaki bir aksiyon uygulamayı
  başlarken durdurur.
- Adresi `https://` ile başlayan bir buton onu aynı sekmede açar. Panelin başka her yerinde yeni bir sekme açar.
- Bu öğeleri misafirler görür. Bir öğeyi kimin göreceğine her istekte yine <!-- go -->`Allow`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust -->
  karar verir, ama o istekte bir kullanıcı yoktur.
- Yalnızca panelin kendi giriş sayfasında çizilirler. Uygulamanızın giriş sistemini kullanan ya da hiç giriş sistemi
  olmayan bir panel onları hiç çizmez. Onları orada doldurmak bir hata değildir.

### Bir plugin'den gelen bileşenler

Canlı bir sayaç ya da küçük bir form gibi kendi React'ine ihtiyaç duyan bir hook'u bir [plugin](../plugins/using.md) çizer.
Plugin, hook'u `larakit.json` dosyasının `hooks` alanında listeler:

```json
{
  "id": "status",
  "name": "Status",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["go", "rust"],
  "ui": "ui",
  "hooks": ["topbar.after-search", "table.toolbar.end"]
}
```

ve `ui/index.tsx` içinde her biri için bir bileşen verir:

```tsx
import { definePlugin, type PluginHookProps } from '@larakit/react';

function Online({ place }: PluginHookProps) {
    return <span className="muted text-xs">Online{place === 'side' ? ' (menu)' : ''}</span>;
}

function TableNote({ screen }: PluginHookProps) {
    return <span className="muted text-xs">Screen: {screen}</span>;
}

export default () =>
    definePlugin({
        id: 'status',
        hooks: {
            'topbar.after-search': Online,
            'table.toolbar.end': TableNote,
        },
    });
```

Her bileşen hook'un adı olan `hook`'u, bulunduğu ekran olan `screen`'i (başka yerlerde boş) ve üst çubuğun
hook'larında `topbar` ya da `side` değerini alan `place`'i alır. Tipi `PluginHookProps`'tur. Giriş sayfasında bir bileşen
daha azını alır ve kendi kendine yetmelidir: [Giriş sayfasında](../plugins/browser-part.md#giri-sayfasnda) bölümüne bakın.

- Sunucu öğeleri ve birden fazla plugin aynı hook'u doldurabilir. Önce panelin kendi öğeleri, sonra plugin'lerin sunucu
  taraflarının öğeleri, sonra da plugin'lerin bileşenleri gelir.
- Hata veren bir bileşen dışarıda bırakılır; panelin geri kalanı çalışmaya devam eder.
- Plugin'in `larakit.json` dosyasında listelenmeyen bir hook çizilmez ve tarayıcının konsolu plugin'in adını verir.

## Hangisini kullanmalı

1. Üst çubukta bir buton için bir bağlantı ya da üst çubuk aksiyonu.
2. Başka herhangi bir yerde buton, aksiyon, badge, banner ya da metin için sunucudan gelen bir öğe.
3. Kendi React'ine ihtiyaç duyan bir hook için bir plugin'in bileşeni.
4. Panelin bir parçasının kendisinin nasıl çizildiğini değiştirmek için bir [layout parçası](layout-parts.md).
