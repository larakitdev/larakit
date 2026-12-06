---
title: Kurulum
description: Bir Laravel projesine tek komutla ya da elle bir Larakit paneli ekleyin ve çalıştırın.
---

# Kurulum

<!-- go -->
Bu sayfa bir Laravel Go uygulamasına `/admin` adresinde bir panel ekler. Hepsini tek bir komut yapar;
[Elle](#elle) bölümü, komutun değiştiremediği projeler için attığı her adımı gösterir.
<!-- /go -->
<!-- rust -->
Bu sayfa bir Laravel Rust uygulamasına `/admin` adresinde bir panel ekler. Hepsini tek bir komut yapar;
[Elle](#elle) bölümü, komutun değiştiremediği projeler için attığı her adımı gösterir.
<!-- /rust -->

`laravel new` ile oluşturulmuş, React frontend'i olan bir uygulamayla başlayın. Gereken sürümler için
[Tanıtım](introduction.md#neye-ihtiya-duyar) sayfasına bakın.

## Komutla

Projenin dizininde şunu çalıştırın:

```bash
npx larakit@latest install
```

`@latest`, `npx`'in sakladığı eski bir kopyayı değil en yeni sürümü çalıştırır; bkz. [Komut satırı](../cli.md).

Yalnızca `larakit` yazmak için, örneğin `larakit install`, komutu bunun yerine bir kez kurun ve her sürümden sonra
yeniden çalıştırın:

```bash
npm install -g larakit
```

Komut üç soru sorar. Varsayılanı almak için Enter'a basın:

1. **Panel path**: panelin adresi, `/admin`.
2. **Enable roles and permissions?**: rollerin veritabanında tutulup tutulmayacağı. Varsayılan No'dur; bkz.
   [Roller](#roller).
3. **First admin**: ilk giriş yapacak kişinin e-postası, adı ve şifresi. E-posta ve ad varsayılan olarak git
   ayarlarınızdakilerdir. Şifreyi boş bırakırsanız rastgele bir şifre üretilir ve sonda bir kez gösterilir.

Ardından her adımı çalışırken gösterir:

<!-- go -->
```text
┌  Larakit 0.5.1 · Laravel Go
│
◆  Larakit added          go.mod · @larakit/core · @larakit/react
◆  Panel created          admin/admin.go
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  8.4s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```
<!-- /go -->
<!-- rust -->
```text
┌  Larakit 0.5.1 · Laravel Rust
│
◆  Larakit added          Cargo.toml · @larakit/core · @larakit/react
◆  Panel created          src/admin.rs
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  28.9s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```
<!-- /rust -->

Adımlar şunlardır:

<!-- go -->
1. **Larakit added**: `go get github.com/larakitdev/larakit-go@v0.5.1`; ayrıca `package.json` içine `@larakit/core`
   ve `@larakit/react`, projenin kullandığı paket yöneticisiyle (lock dosyasından bulunur) kurulur.
2. **Panel created**: panel dosyası `admin/admin.go` ve `bootstrap/app.go` içinde `admin.Panel()`.
3. **Frontend ready**: panelin sayfaları `resources/js/pages/larakit/` içinde; `resources/js/app.tsx` ve
   `resources/css/app.css` içine birkaç satır.
4. **Built**: `go build`, ardından projenin `npm run build` komutu (ya da paket yöneticisindeki aynı script).
5. **Database ready**: `go run . migrate`.
6. **Admin created**: ilk yöneticinin adı, e-postası ve şifresiyle `go run . larakit:user`.
<!-- /go -->
<!-- rust -->
1. **Larakit added**: `cargo add larakit@=0.5.1`; ayrıca `package.json` içine `@larakit/core` ve `@larakit/react`,
   projenin kullandığı paket yöneticisiyle (lock dosyasından bulunur) kurulur.
2. **Panel created**: panel dosyası `src/admin.rs`, `src/lib.rs` içinde `pub mod admin;` ve `src/app.rs` içinde
   `with_providers` altında panel.
3. **Frontend ready**: panelin sayfaları `resources/js/pages/larakit/` içinde; `resources/js/app.tsx` ve
   `resources/css/app.css` içine birkaç satır.
4. **Built**: `cargo build`, ardından projenin `npm run build` komutu (ya da paket yöneticisindeki aynı script).
5. **Database ready**: `cargo run -- migrate`.
6. **Admin created**: ilk yöneticinin adı, e-postası ve şifresiyle `cargo run -- larakit:user`.
<!-- /rust -->

Sormasına gerek olmayanları kendisi bulur: dili, kullanıcı modelini ve açılacak adresi (`.env` içindeki `APP_URL`
değerinden). `.env` dosyası olmayan yeni bir proje, `.env.example` dosyasından yeni bir `APP_KEY` ile bir tane alır.

Migration'lar sormadan çalışır; yalnızca `APP_ENV` değeri `production` olduğunda komut sorar ve varsayılan No'dur.
Uygulamanızın kendi `migrate` komutunu çalıştırır; hiçbir zaman reset ya da seeder çalıştırmaz.

### Bir şey başarısız olursa

**Built** adımına kadar olan bir adım başarısız olursa, komut kırmızı bir `✗` ile nedenini gösterir ve her dosyayı
eski hâline getirir: "All changes were rolled back." Sorunu düzeltip komutu yeniden çalıştırın.

Veritabanına ulaşılamazsa panel kurulu kalır:

```text
▲  Database skipped       Can't connect. Check DB_* in .env, then run npx larakit install again.
```

`npx larakit install` komutunu yeniden çalıştırmak yalnızca eksik olanı yapar (migration'lar ve ilk yönetici gibi),
kalanını "Already there" altında listeler.

### Soru sormadan

Bir script'te ya da CI'da `--yes` bütün varsayılanları alır ve hiçbir şey sormaz. İlk yönetici yalnızca onu
belirttiğinizde oluşturulur:

```bash
npx larakit install --yes --roles --admin-email ada@example.com --admin-name "Ada Lovelace"
```

`--admin-password` verilmezse şifre rastgeledir ve bir kez gösterilir. Şifrenin shell geçmişinize düşmemesi için
flag yerine `LARAKIT_ADMIN_PASSWORD` değişkenini ayarlayın.

Komutun hiçbir şeyi değiştirmeden ne yapacağını görmek için şunu çalıştırın:

```bash
npx larakit install --dry-run
```

Oluşturacağı ya da değiştireceği her dosyayı ve çalıştıracağı her komutu listeler.

| Seçenek | Ne yapar |
|---|---|
| `--path /admin` | Panelin adresi: küçük harfler, rakamlar ve tireler, örneğin `/admin` ya da `/blog/admin` |
| `--roles`, `--no-roles` | Rolleri ve izinleri veritabanında tutar ya da tutmaz |
| `--admin-email`, `--admin-name`, `--admin-password` | İlk yönetici. Ad varsayılan olarak e-postanın ilk kısmıdır |
| `--yes`, `-y` | Varsayılanları alır ve hiçbir şey sormaz |
| `--dry-run` | Dosyaları ve komutları listeler, hiçbir şeyi değiştirmez |
| `--migrate`, `--no-migrate` | Production'da migration'ları sormadan çalıştırır ya da atlar |
| `--scaffold-only` | Dosyaları yazar ve hiçbir şey çalıştırmaz: paket, build, migration ya da yönetici yok |
| `--local path` | Yayınlanmış paketlerin yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |
| `--lang go`, `--lang rust` | Projede ikisi de varsa projenin dili |

Her seçeneğin ayrıntıları [Komut satırı](../cli.md#install) sayfasındadır.

## Ne yazar

### Panel

<!-- go -->
Panel `admin/admin.go` dosyasıdır. Komutun yeni bir uygulama için yazdığı dosya şudur:
<!-- /go -->
<!-- rust -->
Panel `src/admin.rs` dosyasıdır. Komutun yeni bir uygulama için yazdığı dosya şudur:
<!-- /rust -->

```go
// Package admin is the admin panel. Created by larakit install.
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin. Add your screens to Screens.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Dashboard: []*larakit.Widget{
			larakit.Stats("welcome", "Welcome to Larakit", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Version", Value: larakit.Version()}}, nil
			}),
			larakit.Stats("documentation", "Documentation", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Getting started", Value: "Build your first screen", Icon: "book", Note: "Follow the guide to scaffold and register a resource."}}, nil
			}).Link("Read the docs", "https://larakit.com/docs"),
		},
		// Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
		Auth: larakit.Auth[models.User](),
		// larakit:roles
		// larakit:roles end
	}
}
```

```rust
//! The admin panel. Created by larakit install.
use larakit::{Panel, Stat, stats};

use crate::models::User;

/// The admin panel at /admin. Add your screens with `.screen(...)`.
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
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
        // larakit:roles
        // larakit:roles end
}
```

Her parçanın görevi:

<!-- go -->
- `Access` kimin girebileceğine karar verir: burada giriş yapmış herkes. Zorunludur. Bu ayarı olmayan bir panel
  uygulamayı başlangıçta durdurur; böylece bir panel hiçbir zaman yanlışlıkla açık kalmaz.
- `Dashboard` ilk sayfadır: Larakit sürümünü ve bu dokümanlara bir bağlantıyı gösteren iki widget. Bunları kendi
  widget'larınızla değiştirin; bkz. [Panolar](../dashboards.md).
- `Auth` panele `/admin/login` adresinde, şifre sıfırlama ve profil sayfasıyla birlikte kendi giriş sayfasını verir.
  Komut bunu, projede yeni bir uygulamanın ad ve e-posta alanlı `User` modeli varsa yazar. Bkz.
  [Giriş yapmak](../panel/sign-in.md).
- İki `larakit:roles` satırı rollerin nereye gideceğini işaretler. İleride `npx larakit roles install` ve
  `roles remove` komutlarının çalışmasını istiyorsanız bunları silmeyin. Dosyadaki diğer her şeyi
  değiştirebilirsiniz.
<!-- /go -->
<!-- rust -->
- `Panel::new` fonksiyonuna verilen closure kimin girebileceğine karar verir: burada giriş yapmış herkes. Zorunludur;
  böylece bir panel hiçbir zaman yanlışlıkla açık kalmaz.
- `.dashboard(...)` ilk sayfadır: Larakit sürümünü ve bu dokümanlara bir bağlantıyı gösteren iki widget. Bunları
  kendi widget'larınızla değiştirin; bkz. [Panolar](../dashboards.md).
- `.auth(...)` panele `/admin/login` adresinde, şifre sıfırlama ve profil sayfasıyla birlikte kendi giriş sayfasını
  verir. Komut bunu, projede yeni bir uygulamanın ad ve e-posta alanlı `User` modeli varsa yazar. Bkz.
  [Giriş yapmak](../panel/sign-in.md).
- İki `larakit:roles` satırı rollerin nereye gideceğini işaretler. İleride `npx larakit roles install` ve
  `roles remove` komutlarının çalışmasını istiyorsanız bunları silmeyin. Dosyadaki diğer her şeyi
  değiştirebilirsiniz.
<!-- /rust -->

Uygulama başlarken paneli denetler: yolunu, temasını ve layout'unu, her ekranı, sütunu, ikonu ve widget'ı. Denetimden
geçemeyen bir panel, sorunu adıyla söyleyen bir mesajla uygulamayı durdurur.

### Frontend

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

Bu dosyaları, kendi bileşenlerinizi ve server-side rendering'i [Frontend](../panel/frontend.md) sayfası anlatır.

## Uygulamayı çalıştırmak

Geliştirme sırasında uygulamayı şununla başlatın:

```bash
laravel dev
```

Sunucuyu, bir kuyruk worker'ını ve Vite'ı birlikte çalıştırır. `http://localhost:8000/admin` adresini (ya da
projenizin `APP_URL` değerini) açın ve ilk yönetici olarak giriş yapın. Pano iki başlangıç widget'ını gösterir.

Panelin bir dosyasını kaydettiğinizde sunucu yeniden başlar ve tarayıcı yenilenir. `resources/js` içindeki bir
bileşeni değiştirdiğinizde Vite sayfayı anında günceller.

Production için frontend'i ve uygulamayı build edin:

<!-- go -->
```bash
npm run build
go build -o app .
```
<!-- /go -->
<!-- rust -->
```bash
npm run build
cargo build --release
```
<!-- /rust -->

`npm run build` bundle'ı, panelin sayfalarının yüklediği `public/build/` klasörüne yazar. Server-side rendering için
`INERTIA_SSR=true` ayarlayın, bunun yerine `npm run build:ssr` ile build edin ve uygulamanın yanında
`node bootstrap/ssr/app.js` çalıştırın.

## Roller

Yazıldığı hâliyle panel giriş yapmış herkesi içeri alır ve içeride herkes her şeyi yapabilir. Kimin neyi görüp
değiştirebileceğine karar vermek için kodda kurallar yazın ya da rolleri veritabanında tutun. Soruya evet
dediğinizde ya da `--roles` verdiğinizde komut rolleri kurar. Bu durumda oluşturduğu ilk yönetici, her şeyi
yapabilen süper yöneticidir:

```bash
npx larakit install --roles --admin-email ada@example.com
```

Bu, panele `larakit:roles` satırlarının arasına, ilk yöneticinin id'siyle bir ayar ekler:

```go fragment
// Roller kimin neyi yapabileceğini veritabanında tutar. Süper yöneticiler, kullanıcı id'leriyle, her şeyi yapabilir.
Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
```

```rust fragment
// Roller kimin neyi yapabileceğini veritabanında tutar. Süper yöneticiler, kullanıcı id'leriyle, her şeyi yapabilir.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
```

Panel, üç tablosunun migration'ını kendisi getirir. Rolü olmayan biri boş bir panel görür.

Rolleri daha sonra `npx larakit roles install` ile açabilir, `npx larakit roles remove` ile kapatabilirsiniz.
Kaldırmak tabloları ve satırlarını korur. Rolleri, koddaki kuralları ve bir rolün nasıl verileceğini
[İzinler](../permissions.md) sayfası anlatır.

## Elle

Komutun attığı adımlar bunlardır. Komut projenizi değiştiremediğinde, örneğin kendine ait bir bootstrap'i olan bir
projede, bunları izleyin.

**1. Paketi ekleyin.**

<!-- go -->
```bash
go get github.com/larakitdev/larakit-go@v0.5.1
```
<!-- /go -->
<!-- rust -->
```bash
cargo add larakit@=0.5.1
```
<!-- /rust -->

**2. npm paketlerini ekleyin**, aynı sürümde:

```bash
npm install @larakit/core@^0.5.1 @larakit/react@^0.5.1
```

<!-- go -->
**3. Paneli yazın**, `admin/admin.go` içine. En kısa panel budur: bir ad, bir yol ve kimin girebileceği. `Access`
zorunludur.

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
	}
}
```

**4. Kaydedin.** Bir panel bir Laravel paketidir: onu `bootstrap/app.go` içinde `Packages` listesine ekleyin ve
`admin` paketini import edin (modülünüzün adıyla; yeni bir uygulamada bu ad `app`'tir).

```go fragment
// bootstrap/app.go
import (
	// ...
	"app/admin"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{admin.Panel()},
		// ...
	}
}
```
<!-- /go -->
<!-- rust -->
**3. Paneli yazın**, `src/admin.rs` içine. En kısa panel budur: bir ad, bir yol ve kimin girebileceği; üçünü de
`Panel::new` ister.

```rust
// src/admin.rs
use larakit::Panel;

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
}
```

**4. Kaydedin.** Bir panel bir service provider'dır: onu `src/app.rs` içinde `with_providers` altında ekleyin ve
modülü `src/lib.rs` içinde `pub mod admin;` ile tanımlayın.

```rust fragment
// src/app.rs
pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_providers(|providers| {
            providers.add(crate::admin::panel());
        })
        // ...
}
```
<!-- /rust -->

Panelin sayfaları Inertia sayfalarıdır; bu yüzden uygulamanın web middleware'i, yeni bir uygulamada olduğu gibi,
Inertia'nın middleware'ine ihtiyaç duyar.

**5. Sayfaları ekleyin.** `resources/js/pages/larakit/` içinde, her biri tek satırlık sekiz dosya oluşturun:

| Dosya | İçerik |
|---|---|
| `Dashboard.tsx` | `export { Dashboard as default } from '@larakit/react/pages';` |
| `Page.tsx` | `export { Page as default } from '@larakit/react/pages';` |
| `Profile.tsx` | `export { Profile as default } from '@larakit/react/pages';` |
| `Error.tsx` | `export { Error as default } from '@larakit/react/pages';` |
| `Resource/Index.tsx` | `export { ResourceIndex as default } from '@larakit/react/pages';` |
| `Auth/Login.tsx` | `export { Login as default } from '@larakit/react/pages';` |
| `Auth/ForgotPassword.tsx` | `export { ForgotPassword as default } from '@larakit/react/pages';` |
| `Auth/ResetPassword.tsx` | `export { ResetPassword as default } from '@larakit/react/pages';` |

**6. `larakit()` fonksiyonunu çağırın**, `resources/js/app.tsx` içinde `createInertiaApp` öncesinde; ve yukarıdaki
[Frontend](#frontend) bölümünde olduğu gibi **stilleri** `resources/css/app.css` dosyasına **ekleyin**.

**7. Build edin ve migrate edin.** `npm install` ve `npm run build` çalıştırın, ardından uygulamanızın
migration'larını:

<!-- go -->
```bash
go run . migrate
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- migrate
cargo run -- larakit:user
```
<!-- /rust -->

İkinci komut, giriş yapacak birinin adını, e-postasını ve şifresini sorar. Sonra `laravel dev` çalıştırın ve
`/admin` adresini açın.

## Sorun giderme

<!-- go -->
- **"This installer targets Laravel Go 0.2.x".** Larakit go.laravel.com v0.2 ister. Önce uygulamayı
  [Laravel Go yükseltme rehberi](https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md) ile yükseltin.
- **"Do this first, then run npx larakit install again".** Komut paneli nereye kaydedeceğini ya da ihtiyaç duyduğu
  bir frontend dosyasını (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`)
  bulamadı. Hiçbir şeyi değiştirmedi. Listelenen adımları [elle](#elle) yapın ya da `laravel new` ile oluşturulmuş
  bir uygulamayla başlayın.
- **Vendor'lanmış bağımlılıklar.** `vendor/` klasörü olan bir projede, komutu çalıştırmadan önce Larakit'i `go get`
  ile ekleyin ve klasörü `go mod vendor` ile yenileyin.
- **Alternatif bir modül dosyası.** Komut `GOFLAGS` içindeki `-modfile` değerini reddeder. Komutu uygulamanın kendi
  `go.mod` dosyasıyla çalıştırın.
<!-- /go -->
<!-- rust -->
- **"This installer targets Laravel Rust 0.2.x".** Larakit laravel-rust 0.2 ister. Önce uygulamayı
  [Laravel Rust yükseltme rehberi](https://github.com/laravel/rust-framework/blob/0.x/UPGRADE.md) ile yükseltin.
- **"Do this first, then run npx larakit install again".** Komut paneli nereye kaydedeceğini ya da ihtiyaç duyduğu
  bir frontend dosyasını (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`)
  bulamadı. Hiçbir şeyi değiştirmedi. Listelenen adımları [elle](#elle) yapın ya da `laravel new` ile oluşturulmuş
  bir uygulamayla başlayın.
- **"Database skipped: Set default-run in Cargo.toml".** Birden fazla binary'si olan bir paket, komutun hangisinin
  uygulama olduğunu bilmesi için `Cargo.toml` içinde `default-run` ister. Bunu ayarlayıp komutu yeniden çalıştırın.
- **"The existing larakit dependency is optional".** `Cargo.toml` içindeki bağımlılığı normal bir bağımlılık yapın,
  sonra komutu yeniden çalıştırın.
<!-- /rust -->
- **"Database skipped".** Veritabanı cevap vermedi. `.env` içindeki `DB_*` ayarlarını kontrol edin, veritabanını
  başlatın ve `npx larakit install` komutunu yeniden çalıştırın: migration'ları çalıştırır ve ilk yöneticiyi ekler.
- **"Another installation is in progress".** Yarıda kesilen bir çalıştırma geride `.larakit-install.lock` dosyasını
  bırakabilir. Başka bir kurulumun çalışmadığından emin olun, dosyayı silin ve komutu yeniden çalıştırın.
- **Panelin stili yok.** Frontend build edilmemiş ya da `resources/css/app.css` içinde `@larakit/react/theme.css`
  eksik. `laravel dev` ya da `npm run build` çalıştırın. `npx larakit doctor` paketleri, sayfaları ve `larakit()`
  çağrısını kontrol eder.
- **Kimse giriş yapamıyor.** `npx larakit make user` ile birini ekleyin. Bkz. [Giriş yapmak](../panel/sign-in.md).

## Sırada ne var

- [İlk ekranınız](first-screen.md): blog yazıları için adım adım bir ekran kurun. Ya da
  `npx larakit make resource Post` ile bir tane iskeletini oluşturun (bkz. [Komut satırı](../cli.md#make)).
- [0.4'ten yükseltme](upgrading.md): Larakit 0.4 kullanan bir proje için.
- Larakit'in Claude Code, Cursor ya da Codex için AI agent skill'lerini `npx larakit skills install` ile kurun (bkz.
  [Komut satırı](../cli.md#skills)).
