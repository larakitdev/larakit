---
title: Install'un yazdıkları
description: npx larakit install'un bir projeye eklediği panel ve frontend dosyaları.
---

# Install'un yazdıkları

`npx larakit install` yeni bir uygulamaya şu dosyaları ekler ve şunları değiştirir. Hepsi `git status` içinde
görünür; her değişikliği `git diff` ile görebilir ve orada geri alabilirsiniz.

<!-- go -->
| Dosya | Ne değişir |
|---|---|
| `admin/admin.go` | Yeni: panel. Bkz. [Panel](#panel) |
| `admin/discovered.go` | Yeni: panelin klasörlerindeki kaynakların, sayfaların ve widget'ların listesi, şimdilik boş. Bkz. [larakit discover](../cli/discover.md) |
| `bootstrap/app.go` | `Packages` içinde `admin.Panel()` ve `app/admin` import'u |
| `go.mod`, `go.sum` | `github.com/larakitdev/larakit-go` modülü |
| `package.json`, lock dosyası | `@larakit/core` ve `@larakit/react` |
| `resources/js/pages/larakit/` | Yeni: tek satırlık sekiz sayfa dosyası. Bkz. [Frontend](#frontend) |
| `resources/js/app.tsx` | `larakit()` çağrısı |
| `resources/css/app.css` | Panelin stilleri |
| `.env` | Yalnızca hiç yoksa: `.env.example` dosyasının yeni bir `APP_KEY` ile kopyası |
<!-- /go -->
<!-- rust -->
| Dosya | Ne değişir |
|---|---|
| `src/admin.rs` | Yeni: panel. Bkz. [Panel](#panel) |
| `src/admin/discovered.rs` | Yeni: panelin klasörlerindeki kaynakların, sayfaların ve widget'ların listesi, şimdilik boş. Bkz. [larakit discover](../cli/discover.md) |
| `src/admin/resources/mod.rs`, `src/admin/pages/mod.rs`, `src/admin/widgets/mod.rs` | Yeni: panelin klasörlerinin modülleri, henüz hiçbiri yok |
| `src/lib.rs` | `pub mod admin;` |
| `src/app.rs` | `with_providers` içinde `providers.add(crate::admin::panel())` |
| `Cargo.toml`, `Cargo.lock` | `larakit` crate'i |
| `package.json`, lock dosyası | `@larakit/core` ve `@larakit/react` |
| `resources/js/pages/larakit/` | Yeni: tek satırlık sekiz sayfa dosyası. Bkz. [Frontend](#frontend) |
| `resources/js/app.tsx` | `larakit()` çağrısı |
| `resources/css/app.css` | Panelin stilleri |
| `.env` | Yalnızca hiç yoksa: `.env.example` dosyasının yeni bir `APP_KEY` ile kopyası |
<!-- /rust -->

Veritabanı, uygulamanın kendi migration'larından kendi tablolarını ve ilk yönetici için `users` tablosunda bir satır
alır.

## Panel

<!-- go -->
Panel `admin/admin.go` dosyasıdır. Komutun yeni bir uygulama için yazdığı dosya şudur:
<!-- /go -->
<!-- rust -->
Panel `src/admin.rs` dosyasıdır. Komutun yeni bir uygulama için yazdığı dosya şudur:
<!-- /rust -->

<!-- go -->
Paket satırı ve import'larla başlar:

```go fragment
// Package admin is the admin panel. Created by larakit install.
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)
```

Ardından panel:

```go fragment
// Panel is the admin panel at /admin. The resources, pages and widgets in admin/resources, admin/pages and
// admin/widgets are in it by themselves: admin/discovered.go lists them, and larakit make writes it again.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: discoveredScreens(),
		Pages:   discoveredPages(),
		// The widgets of admin/widgets come after these.
		Dashboard: append([]*larakit.Widget{
			larakit.Stats("welcome", "Welcome to Larakit", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Version", Value: larakit.Version()}}, nil
			}),
			larakit.Stats("documentation", "Documentation", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Getting started", Value: "Build your first screen", Icon: "book", Note: "Follow the guide to scaffold and register a resource."}}, nil
			}).Link("Read the docs", "https://larakit.com/docs"),
		}, discoveredWidgets()...),
		// Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
		Auth: larakit.Auth[models.User](),
		// larakit:roles
		// larakit:roles end
	}
}
```
<!-- /go -->
<!-- rust -->
Panelin klasörlerinin modülleri ve `use` satırlarıyla başlar:

```rust fragment
//! The admin panel. Created by larakit install.
mod discovered;
mod pages;
mod resources;
mod widgets;

use larakit::{Panel, Stat, stats};

use crate::models::User;
use discovered::Discovered;
```

Ardından panel:

```rust fragment
/// The admin panel at /admin. The resources, pages and widgets in src/admin/resources, src/admin/pages and
/// src/admin/widgets are in it by themselves: src/admin/discovered.rs lists them, and larakit make writes it again.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .dashboard([
            stats("welcome", "Welcome to Larakit", || async {
                Ok(vec![Stat::new("Version", larakit::version())])
            }),
            stats("documentation", "Documentation", || async {
                Ok(vec![Stat::new("Getting started", "Build your first screen")
                    .icon("book")
                    .note("Follow the guide to scaffold and register a resource.")])
            })
            .link("Read the docs", "https://larakit.com/docs"),
        ])
        // What is in src/admin/resources, pages and widgets, after the widgets above.
        .discovered()
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
        // larakit:roles
        // larakit:roles end
}
```
<!-- /rust -->

Her parçanın görevi:

<!-- go -->
- `Access` kimin girebileceğine karar verir: burada giriş yapmış herkes. Zorunludur. Bu ayarı olmayan bir panel
  uygulamayı başlangıçta durdurur; böylece bir panel hiçbir zaman yanlışlıkla açık kalmaz.
- `Screens` ve `Pages`, `admin/discovered.go`'nun listeledikleridir: `admin/resources` içindeki kaynaklar ve
  `admin/pages` içindeki sayfalar. `npx larakit make` bu klasörlere yazar ve listeyi yeniden yazar; böylece yeni bir
  kaynak ya da sayfa burada bir satır gerektirmez. Bkz. [larakit discover](../cli/discover.md).
- `Dashboard` ilk sayfadır: Larakit sürümünü ve bu dokümanlara bir bağlantıyı gösteren iki widget, ardından
  `admin/widgets` içindeki widget'lar. İkisini kendi widget'larınızla değiştirin; bkz. [Panolar](../widgets/overview.md).
- `Auth` panele `/admin/login` adresinde, şifre sıfırlama ve profil sayfasıyla birlikte kendi giriş sayfasını verir.
  Komut bunu, projede yeni bir uygulamanın ad ve e-posta alanlı `User` modeli varsa yazar. Bkz.
  [Giriş yapmak](../configuration/sign-in.md).
- İki `larakit:roles` satırı rollerin nereye gideceğini işaretler. İleride `npx larakit roles install` ve
  `roles remove` komutlarının çalışmasını istiyorsanız bunları silmeyin. Dosyadaki diğer her şeyi
  değiştirebilirsiniz.
<!-- /go -->
<!-- rust -->
- `Panel::new` fonksiyonuna verilen closure kimin girebileceğine karar verir: burada giriş yapmış herkes. Zorunludur;
  böylece bir panel hiçbir zaman yanlışlıkla açık kalmaz.
- `.dashboard(...)` ilk sayfadır: Larakit sürümünü ve bu dokümanlara bir bağlantıyı gösteren iki widget. Bunları
  kendi widget'larınızla değiştirin; bkz. [Panolar](../widgets/overview.md).
- `.discovered()`, `src/admin/discovered.rs`'nin listelediklerini ekler: `src/admin/resources` içindeki kaynaklar,
  `src/admin/pages` içindeki sayfalar ve iki widget'tan sonra `src/admin/widgets` içindeki widget'lar.
  `npx larakit make` bu klasörlere yazar ve listeyi yeniden yazar; böylece yeni bir kaynak, sayfa ya da widget burada
  bir satır gerektirmez. Bkz. [larakit discover](../cli/discover.md).
- `.auth(...)` panele `/admin/login` adresinde, şifre sıfırlama ve profil sayfasıyla birlikte kendi giriş sayfasını
  verir. Komut bunu, projede yeni bir uygulamanın ad ve e-posta alanlı `User` modeli varsa yazar. Bkz.
  [Giriş yapmak](../configuration/sign-in.md).
- İki `larakit:roles` satırı rollerin nereye gideceğini işaretler. İleride `npx larakit roles install` ve
  `roles remove` komutlarının çalışmasını istiyorsanız bunları silmeyin. Dosyadaki diğer her şeyi
  değiştirebilirsiniz.
<!-- /rust -->

Uygulama başlarken paneli denetler: yolunu, temasını ve layout'unu, her ekranı, sütunu, ikonu ve widget'ı. Denetimden
geçemeyen bir panel, sorunu adıyla söyleyen bir mesajla uygulamayı durdurur.

## Frontend

Panelin sayfalarını uygulamanızın frontend'i çizer; bu yüzden komut ona şunları ekler:

- `package.json` dosyasının `dependencies` kısmına, panelle aynı sürümde `@larakit/core` ve `@larakit/react`. Projede
  yoksa Inertia, React ve Tailwind de eklenir.
- `resources/js/pages/larakit/` içine, sunucunun adını verdiği her sayfa bileşeni için bir tane olmak üzere sekiz
  küçük dosya. Her biri sayfayı yalnızca `@larakit/react` paketine iletir; örneğin
  `resources/js/pages/larakit/Dashboard.tsx`:

  ```tsx
  export { Dashboard as default } from '@larakit/react/pages';
  ```

  Diğerleri `Page`, `Profile`, `Error`, `Resource/Index`, `Auth/Login`, `Auth/ForgotPassword` ve
  `Auth/ResetPassword`.
- `resources/js/app.tsx` içinde, `createInertiaApp` öncesinde bir `larakit()` çağrısı. Panele, kendiniz çizdiğiniz
  ekranlar ve layout parçaları için kendi bileşenlerinizin nerede olduğunu söyler:

  ```tsx
  import '../css/app.css';
  import { createInertiaApp } from '@inertiajs/react';
  import { larakit } from '@larakit/react';

  // Panelin kendi bileşenleri: Vite onları buradan bulur.
  larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

  void createInertiaApp({
      serverHead: true,
      progress: {
          color: '#F53003',
      },
  });
  ```

- `resources/css/app.css` içinde, Tailwind'den sonra panelin stilleri. `@source` satırı, Tailwind'in
  `node_modules` içinde atlayacağı `@larakit/react` sınıflarını bulmasını sağlar:

  ```css
  @import 'tailwindcss';
  @import '@larakit/react/theme.css';

  @source '../js';
  @source '../../node_modules/@larakit/react/src';
  ```

Bu dosyaları, kendi bileşenlerinizi ve server-side rendering'i [Frontend](../styling/frontend.md) sayfası anlatır.
