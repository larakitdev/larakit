---
title: Yapılandırma
description: Panelin adı, adresi, erişimi, ayarları, Content Security Policy ve denetimleri.
---

# Yapılandırma

Bir panelin bir adı, bir adresi ve kimin girebileceğine dair bir kuralı vardır. Geri kalan her şey isteğe bağlıdır:
giriş, ekranlar ve pano, bir logo, kullanıcı menüsü, bağlantılar, bildirimler için bir zil ve daha fazlası. Bu sayfa
bütün ayarları listeler ve kendi sayfası olmayanları açıklar.

<!-- go -->
Bir panel bir `*larakit.Panel` struct'ıdır: yalnızca ayarladığınız alanları yazarsınız. `npx larakit install`
`admin/admin.go` içine bir tane yazar.
<!-- /go -->
<!-- rust -->
Bir panel bir builder'dır: `Panel::new` zorunlu üç ayarı alır, diğerlerinin her birini bir metot ekler.
`npx larakit install` `src/admin.rs` içine bir tane yazar.
<!-- /rust -->

## Eksiksiz bir panel

İşte bir blogun paneli. Kendi giriş sayfası, bir logosu, bir kullanıcı menüsü, web sitesine bir bağlantısı ve onay
bekleyen yorumları listeleyen bir zili var:

```go
// admin/admin.go
package admin

import (
	"context"
	"strconv"
	"time"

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
		Auth:   larakit.Auth[models.User](),
		User: func(r *web.Request) *larakit.Visitor {
			user := auth.User[models.User](r)
			if user == nil {
				return nil
			}
			return &larakit.Visitor{Name: user.Name, Detail: user.Email}
		},
		UserMenu: []larakit.Link{
			{Label: "Help", Href: "https://example.com/help", Icon: "help"},
		},
		Links: []larakit.Link{
			{Label: "Website", Href: "/", Icon: "globe", IconOnly: true},
		},
		Notifications: &larakit.Notifications{
			List: waitingComments,
			Read: func(ctx context.Context, ids []string, all bool) error { return nil },
			Poll: time.Minute,
		},
		Logo:     "/img/logo.svg",
		LogoDark: "/img/logo-dark.svg",
		Screens:  []larakit.Screen{Posts(), Comments()},
	}
}

// waitingComments zilin bildirimleridir: onay bekleyen en yeni yorumlar.
func waitingComments(ctx context.Context) ([]larakit.Notification, error) {
	comments, err := model.Query[models.Comment]().
		WhereEq("approved", false).
		Latest("created_at").
		Limit(20).
		Get(ctx)
	if err != nil {
		return nil, err
	}
	list := make([]larakit.Notification, 0, len(comments))
	for _, c := range comments {
		id := strconv.FormatInt(c.ID, 10)
		list = append(list, larakit.Notification{
			ID:    id,
			Title: "New comment",
			Body:  c.Body,
			Icon:  "message",
			Color: "info",
			Href:  "/admin/comments/" + id,
			At:    c.CreatedAt,
		})
	}
	return list, nil
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status"))
}

func Comments() *larakit.Resource[models.Comment] {
	return larakit.For[models.Comment]("comments", "Comments").
		Icon("message").
		Columns(larakit.Text("body", "Comment"))
}
```

```rust
// src/admin.rs
use std::time::Duration;

use larakit::{Link, Notification, Notifications, Panel, Resource, Visitor, text};
use laravel::http::Request;

use crate::models::{Comment, Post, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .user(|request| async move {
            let user: Option<User> = request.user().await?;
            Ok(user.map(|u| Visitor {
                name: u.name,
                detail: u.email,
                ..Default::default()
            }))
        })
        .user_menu([Link::new("Help", "https://example.com/help").icon("help")])
        .links([Link::new("Website", "/").icon("globe").icon_only()])
        .notifications(
            Notifications::new(waiting_comments, |_request, _ids, _all| async { Ok(()) })
                .poll(Duration::from_secs(60)),
        )
        .logo("/img/logo.svg")
        .logo_dark("/img/logo-dark.svg")
        .screen(posts())
        .screen(comments())
}

/// Zilin bildirimleri: onay bekleyen en yeni yorumlar.
async fn waiting_comments(_request: Request) -> laravel::Result<Vec<Notification>> {
    let comments = Comment::query()
        .filter(Comment::approved.eq(false))
        .order_by(Comment::created_at.desc())
        .limit(20)
        .get()
        .await?;
    Ok(comments
        .into_iter()
        .map(|c| Notification {
            id: c.id.to_string(),
            title: "New comment".into(),
            body: c.body,
            icon: "message".into(),
            color: "info".into(),
            href: format!("/admin/comments/{}", c.id),
            at: c.created_at,
            read: false,
        })
        .collect())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
}

pub fn comments() -> Resource<Comment> {
    Resource::new("comments", "Comments", Comment::query)
        .icon("message")
        .columns([text("body", "Comment", |c: &Comment| c.body.clone())])
}
```

`/admin` adresini misafir olarak açarsanız, logosuyla birlikte panelin giriş sayfasına düşersiniz. Giriş yaptıktan
sonra menüde Posts ve Comments vardır; üst çubukta da web sitesini açan bir dünya ikonu, bekleyen yorum sayısını
gösteren bir zil ve adınız bulunur. Adınız kullanıcı menüsünü açar: "Profile", "Help" ve "Log out".

## Bütün ayarlar

<!-- go -->
| Alan | Ne yapar |
|---|---|
| `Name` | Tarayıcı sekmesindeki ad; logo yoksa menünün en üstündeki ad da budur. Zorunlu |
| `Path` | Panelin bulunduğu yer, örneğin `/admin`. Zorunlu. [Ad ve yol](#ad-ve-yol) bölümüne bakın |
| `Access` | Kimin girebileceği. Zorunlu. [Erişim](#eriim) bölümüne bakın |
| `Auth` | Kullanıcıların girişini kimin yaptığı. [Giriş yapmak](#giri-yapmak) bölümüne bakın |
| `User` | Paneli kimin kullandığı. Kullanıcı menüsünü açar. [Kullanıcı menüsü](user-menu.md#kullanc-mens) bölümüne bakın |
| `UserMenu` | Kullanıcı menüsü için ek satırlar |
| `Links` | Üst çubuktaki butonlar. [Bağlantılar](user-menu.md#balantlar) bölümüne bakın |
| `TopbarActions` | Üst çubukta sunucuda kod çalıştıran butonlar. [Üst çubuk ve render hook'lar](../styling/render-hooks.md#st-ubuk-aksiyonlar) sayfasına bakın |
| `Hooks` | Layout'un adlandırılmış yerlerindeki kendi öğeleriniz. [Üst çubuk ve render hook'lar](../styling/render-hooks.md#render-hooklar) sayfasına bakın |
| `Notifications` | Üst çubukta bir zil. [Bildirimler](user-menu.md#bildirimler) bölümüne bakın |
| `Logo`, `LogoDark` | Adın yerinde bir resim ve karanlık mod için olanı. [Logo](user-menu.md#logo) bölümüne bakın |
| `Icons` | Kendi ikonlarınız. [Navigasyon](navigation.md#kendi-ikonlarnz) sayfasına bakın |
| `Screens` | Menü sırasıyla [kaynaklar](../resources/overview.md) |
| `Dashboard` | İlk sayfanın widget'ları. [Panolar](../widgets/overview.md) sayfasına bakın |
| `Dates` | Panoda, bu kadar son günü kapsayan bir tarih filtresi. [Panolar](../widgets/filters.md#tarih-filtresi) sayfasına bakın |
| `Pages` | Menüde kendi sayfaları. [Sayfalar](pages.md) sayfasına bakın |
| `MenuGroups` | Menüdeki grup başlıklarının sırası. [Navigasyon](navigation.md#gruplarn-sras) sayfasına bakın |
| `Theme` | Renkler, fontlar ve karanlık mod. [Temalar ve layout](../styling/themes-and-layout.md) sayfasına bakın |
| `Layout` | Menünün nerede durduğu, formların nerede açıldığı ve daha fazlası. [Temalar ve layout](../styling/themes-and-layout.md#layout) sayfasına bakın |
| `Parts` | Kendi bileşenlerinizin çizdiği layout parçaları. [Layout parçaları](../styling/layout-parts.md) sayfasına bakın |
| `Locale`, `LocaleOf` | Panelin dili ya da her ziyaretçi için bir dil. [Yerelleştirme](localization.md) sayfasına bakın |
| `LangDir`, `LangFS`, `Translations`, `TranslationsOf` | Kendi metinleriniz ve kendi dilleriniz. [Yerelleştirme](localization.md#metinleri-deitirmek) sayfasına bakın |
| `CSP` | Panelin cevapları için bir Content Security Policy; siz ayarlamadıkça yoktur. [Content Security Policy](#content-security-policy) bölümüne bakın |
| `Can` | Ada göre izinler. [İzinler](../users/permissions.md#ada-gre-izinler) sayfasına bakın |
| `Roles` | `Can` yerine veritabanında tutulan roller. [İzinler](../users/roles.md) sayfasına bakın |
| `Plugins` | Plugin'ler. [Plugin'ler](../plugins/using.md) sayfasına bakın |

Birkaç ayar metottur; bunları paneli döndürmeden önce onun üzerinde çağırırsınız:

| Metot | Ne yapar |
|---|---|
| `RolesScreen(...)` | Rolleri yönetmek için bir ekran. [Roller ekranı](../users/roles.md#roller-ekran) bölümüne bakın |
| `Tenancy(...)` | Seçicisiyle birlikte takımlar ya da çalışma alanları. [Multi-tenancy](tenancy.md) sayfasına bakın |
| `TopbarAction(...)`, `RenderHook(...)` | `TopbarActions` ve `Hooks`'a ekler. [Üst çubuk ve render hook'lar](../styling/render-hooks.md) sayfasına bakın |
| `Check()` | Paneli denetler. [Bir paneli denetlemek](#bir-paneli-denetlemek) bölümüne bakın |
| `Permissions()` | Panelin bütün izinlerini listeler. [İzinler](../users/permissions.md#ada-gre-izinler) sayfasına bakın |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `Panel::new(name, path, access)` | Tarayıcı sekmesindeki ve menünün en üstündeki ad, panelin bulunduğu yer ve kimin girebileceği. [Ad ve yol](#ad-ve-yol) ile [Erişim](#eriim) bölümlerine bakın |
| `.auth(...)` | Kullanıcıların girişini kimin yaptığı. [Giriş yapmak](#giri-yapmak) bölümüne bakın |
| `.user(...)` | Paneli kimin kullandığı. Kullanıcı menüsünü açar. [Kullanıcı menüsü](user-menu.md#kullanc-mens) bölümüne bakın |
| `.user_menu([...])` | Kullanıcı menüsü için ek satırlar |
| `.links([...])` | Üst çubuktaki butonlar. [Bağlantılar](user-menu.md#balantlar) bölümüne bakın |
| `.topbar_action(...)`, `.topbar_actions([...])` | Üst çubukta sunucuda kod çalıştıran butonlar. [Üst çubuk ve render hook'lar](../styling/render-hooks.md#st-ubuk-aksiyonlar) sayfasına bakın |
| `.render_hook(name, item)` | Layout'un adlandırılmış yerlerindeki kendi öğeleriniz. [Üst çubuk ve render hook'lar](../styling/render-hooks.md#render-hooklar) sayfasına bakın |
| `.notifications(...)` | Üst çubukta bir zil. [Bildirimler](user-menu.md#bildirimler) bölümüne bakın |
| `.logo(path)`, `.logo_dark(path)` | Adın yerinde bir resim ve karanlık mod için olanı. [Logo](user-menu.md#logo) bölümüne bakın |
| `.icon(name, path)` | Kendi ikonlarınız. [Navigasyon](navigation.md#kendi-ikonlarnz) sayfasına bakın |
| `.screen(screen)` | Menü sırasıyla [kaynaklar](../resources/overview.md) |
| `.dashboard([...])` | İlk sayfanın widget'ları. [Panolar](../widgets/overview.md) sayfasına bakın |
| `.dates(days)` | Panoda, bu kadar son günü kapsayan bir tarih filtresi. [Panolar](../widgets/filters.md#tarih-filtresi) sayfasına bakın |
| `.page(page)` | Menüde kendi sayfaları. [Sayfalar](pages.md) sayfasına bakın |
| `.menu_groups([...])` | Menüdeki grup başlıklarının sırası. [Navigasyon](navigation.md#gruplarn-sras) sayfasına bakın |
| `.theme(...)` | Renkler, fontlar ve karanlık mod. [Temalar ve layout](../styling/themes-and-layout.md) sayfasına bakın |
| `.layout(...)` | Menünün nerede durduğu, formların nerede açıldığı ve daha fazlası. [Temalar ve layout](../styling/themes-and-layout.md#layout) sayfasına bakın |
| `.part(name, component)` | Kendi bileşeninizin çizdiği bir layout parçası. [Layout parçaları](../styling/layout-parts.md) sayfasına bakın |
| `.locale(code)`, `.locale_by(...)` | Panelin dili ya da her ziyaretçi için bir dil. [Yerelleştirme](localization.md) sayfasına bakın |
| `.lang_dir(dir)`, `.no_lang_dir()`, `.lang_fs(...)`, `.translations(...)`, `.translations_by(...)` | Kendi metinleriniz ve kendi dilleriniz. [Yerelleştirme](localization.md#metinleri-deitirmek) sayfasına bakın |
| `.csp(policy)` | Panelin cevapları için bir Content Security Policy; siz ayarlamadıkça yoktur. [Content Security Policy](#content-security-policy) bölümüne bakın |
| `.can(...)` | Ada göre izinler. [İzinler](../users/permissions.md#ada-gre-izinler) sayfasına bakın |
| `.roles(...)` | `.can(...)` yerine veritabanında tutulan roller. [İzinler](../users/roles.md) sayfasına bakın |
| `.roles_screen()`, `.roles_screen_with(...)` | Rolleri yönetmek için bir ekran. [Roller ekranı](../users/roles.md#roller-ekran) bölümüne bakın |
| `.tenancy(...)` | Seçicisiyle birlikte takımlar ya da çalışma alanları. [Multi-tenancy](tenancy.md) sayfasına bakın |
| `.plugin(plugin)` | Plugin'ler. [Plugin'ler](../plugins/using.md) sayfasına bakın |
| `.check()` | Paneli denetler. [Bir paneli denetlemek](#bir-paneli-denetlemek) bölümüne bakın |
| `.permissions()` | Panelin bütün izinlerini listeler. [İzinler](../users/permissions.md#ada-gre-izinler) sayfasına bakın |

`.screen(...)`, `.page(...)` ve `.plugin(...)` metotlarını her ekran, sayfa ya da plugin için bir kez çağırın.
`.user_menu(...)`, `.links(...)` ve `.dashboard(...)` ise listenin tamamını tek seferde alır.
<!-- /rust -->

## Ad ve yol

Yol küçük harflerden, rakamlardan ve tirelerden oluşur; her biri `/` ile başlayan bir ya da daha fazla parçadan
meydana gelir: `/admin`, `/backoffice`, `/blog/admin`. Başka bir yol uygulamayı durdurur.

Panelin her adresi kendi yolunun altındadır: pano `/admin`'de, bir ekran `/admin/posts`'ta, bir kayıt
`/admin/posts/7`'de, formu `/admin/posts/7/edit`'te. JSON istekleri `/admin/api/...` adresine gider.

## Erişim

Erişim kuralı panele gelen her istekte çalışır. Kimin içeri girebileceğine karar verir; içeride ne yapabileceklerine
ise [izinler](../users/permissions.md) karar verir.

<!-- go -->
`Access` olmayan bir panel başlamayı reddeder: kaydı `larakit: Panel.Access is required` hatasıyla başarısız olur.
Böylece bir panel asla yanlışlıkla açık kalmaz. `auth.Check(r)` giriş yapmış herkesi içeri alır. Bir kural daha
fazlasını sorabilir, örneğin kullanıcının id'si 1 olan takıma ait olup olmadığını:

```go fragment
Access: func(r *web.Request) bool {
	user := auth.User[models.User](r)
	return user != nil && user.TeamID != nil && *user.TeamID == 1
},
```
<!-- /go -->
<!-- rust -->
`Panel::new` bunu üçüncü argümanı olarak alır; böylece bir panel asla yanlışlıkla açık kalmaz.
`larakit::user_id(request)` istekte giriş yapmış kullanıcının id'sini, misafir içinse `None` verir. Bir kural daha
fazlasını sorabilir, örneğin id'nin bir listede olup olmadığını:

```rust fragment
const ADMINS: &[&str] = &["1", "2"];

Panel::new("Blog", "/admin", |request| {
    larakit::user_id(request).is_some_and(|id| ADMINS.contains(&id))
})
```

Kural async değildir, bu yüzden kullanıcıyı veritabanından yükleyemez. Daha ince kuralları
[izinlere](../users/permissions.md) bırakın.
<!-- /rust -->

Kuralın reddettiği bir ziyaretçi 403 alır; panelin bir giriş sayfası varsa misafir giriş sayfasına yönlendirilir.

## Giriş yapmak

Kullanıcıların girişini kimin yaptığını tek bir ayar söyler: ya `npx larakit install`'ın kurduğu, "Forgot your
password?" bağlantısı ve profil sayfası olan panelin kendi giriş sayfası ya da uygulamanızın kendi giriş sayfası. Bu
ayar olmadan, erişim kuralının reddettiği her ziyaretçi bir 403 sayfası alır. [Giriş yapmak](sign-in.md) ikisini de
ve bütün seçenekleri anlatır.

## Content Security Policy

Larakit kendi başına bir Content Security Policy göndermez. Panelin sayfalarını root view'unuz ve Vite bundle'ınız
çizer; bu yüzden ne yüklediklerini yalnızca uygulamanız bilir. Panele bir politika verin, panelin her cevabı onu
taşısın:

```go fragment
CSP: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
```

```rust fragment
.csp("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
```

Bu politika build edilmiş bir uygulamaya uyar; Vite'ın dev sunucusunu engeller. Kendi middleware'inizin ayarladığı
bir politika bunun önüne geçer. Geliştirmede ve production'da hangi politikanın uyduğunu ve panelin başka neler
gönderdiğini [Güvenlik](../advanced/security.md#content-security-policy) sayfası anlatır.

## Bir paneli denetlemek

Uygulama başlarken paneli denetler: yolu, erişim kuralını, girişi, temayı ve layout'u, her ekranı, sayfayı, widget'ı,
bağlantıyı, ikonu ve plugin'i. Denetimden geçemeyen bir panel, sorunu adıyla belirten bir mesajla uygulamayı durdurur.
Aynı denetimi bir testte çağırın ki bir hata deploy'dan önce ortaya çıksın:

```go fragment
// admin/admin_test.go
package admin

import "testing"

func TestPanel(t *testing.T) {
	if err := Panel().Check(); err != nil {
		t.Fatal(err)
	}
}
```

```rust fragment
// src/admin.rs dosyasının sonunda
#[cfg(test)]
mod tests {
    #[test]
    fn panel_is_valid() {
        super::panel().check().unwrap();
    }
}
```

<!-- go -->
`larakit.Version()` uygulamanın çalıştırdığı Larakit sürümünü verir; örneğin footer'daki bir satır için.
<!-- /go -->
<!-- rust -->
`larakit::version()` uygulamanın çalıştırdığı Larakit sürümünü verir; örneğin footer'daki bir satır için.
<!-- /rust -->
