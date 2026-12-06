---
title: 0.4'ten yükseltme
description: Bir projeyi npx larakit@latest upgrade ile Larakit 0.4'ten 0.5'e taşıyın; API'de nelerin değiştiğini görün.
---

# 0.4'ten yükseltme

Larakit 0.5 paneli, paketin içinde gelen bir arayüz yerine uygulamanızın kendi Inertia ve React frontend'iyle çizer.
Bu sayfa Larakit 0.4 kullanan bir projeyi 0.5'e taşır. İşin çoğunu tek bir komut yapar; sondaki tablolar, komutun
size bıraktıkları için her değişikliği listeler.

## Başlamadan önce

- Çalışmanızı commit'leyin. Böylece yükseltmenin değişikliklerini git'te görmek ve geri almak kolay olur.
- Uygulamanın `laravel new` komutunun oluşturduğu React frontend'e ihtiyacı vardır: bir `package.json`, Vite, Inertia
  ve React. Bkz. [Tanıtım](introduction.md#neye-ihtiya-duyar).
- Hiçbir şeyi değiştirmeden önce neyin değişeceğini görmek için şunu çalıştırın:

```bash
npx larakit@latest upgrade --dry-run
```

Kod değişikliklerini, dosyaları, çalıştıracağı komutları ve "Do this yourself" listesini gösterir.

## Yükseltmeyi çalıştırın

Projenin dizininde şunu çalıştırın:

```bash
npx larakit@latest upgrade
```

`@latest`, `npx`'in ya da `bunx`'in sakladığı eski bir kopyayı değil, npm'deki en yeni Larakit'i çalıştırır: yükseltme
projeyi, çalışan komutun sürümüne taşır.

Projenin hangi sürümde olduğunu <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust --> dosyasından okur ve commit'lenmemiş
değişiklikler varsa uyarır. Sonra yapacağı her kod değişikliğini dosya:satır biçiminde, eski ve yeni metinle
gösterir ve "Continue?" diye sorar. Ardından şu adımları çalıştırır:

1. **Packages updated**: <!-- go -->Go modülü<!-- /go --><!-- rust -->crate<!-- /rust -->, `@larakit/core` ve `@larakit/react` birlikte komutun sürümüne geçer.
2. **Code updated**: gördüğünüz kod değişiklikleri.
3. **Frontend ready**: [install](installation.md#frontend) komutunun frontend'e eklediği her şey:
   `resources/js/pages/larakit/` içindeki sayfalar, `resources/js/app.tsx` içinde `larakit()` ve
   `resources/css/app.css` içindeki stiller.
4. **Copies refreshed**: kopyalanmış sayfalar ve plugin'lerin `ui` klasörlerinin kopyaları yeniden yazılır.
   Değiştirdiğiniz bir kopya korunur; yenisi yanına `<name>.new` olarak konur.
5. **Built**: uygulama ve frontend build edilir ve `npx larakit doctor` çalışır.

Sonda "Do this yourself" listesini, her maddeyi dosyası ve satırıyla yazdırır. Bir adım ya da build başarısız olursa
her dosyayı geri getirir: "All changes were rolled back." Yükseltilmiş bir projede yeniden çalıştırmak hiçbir şeyi
değiştirmez.

| Seçenek | Ne yapar |
|---|---|
| `--dry-run` | Yapacağı her şeyi gösterir, hiçbir şeyi değiştirmez |
| `--yes`, `-y` | Hiçbir şey sormaz |
| `--from 0.4.5` | Okunamadığında projenin bulunduğu sürüm |
| `--no-build` | Build'i ve doctor'ı atlar, örneğin CI'da |
| `--local path` | Yayınlanmış paketlerin yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |
| `--lang go`, `--lang rust` | Projede ikisi de varsa projenin dili |

Örnek bir çalıştırmayı [Komut satırı](../cli.md#upgrade) sayfası gösterir.

### Sizin yerinize değiştirdikleri

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")` |
| `CSP: larakit.DefaultCSP` | Kaldırılır; artık gerekmeyen import'larla birlikte |
| `Favicon: "/favicon.svg"` | Uygulamanın root view'ında bir `<link rel="icon">` |
| `Theme{Stylesheets: ...}` | `resources/css/app.css` içinde bir `@import`. `public/` altındaki bir dosya `resources/css/` içine kopyalanır |
| `Plugin{Files: ...}` ve onun `//go:embed` satırı | Kaldırılır: plugin'in `ui` klasörünü Vite build eder |
| Bir plugin'in `larakit.json` dosyasındaki `script` ve `style` | `"ui": "ui"`, başlangıç için bir `ui/index.tsx` ile |
| `ui publish` ile yazılan `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, panele `Parts` ile verilen `.tsx` parçalar |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
| Gömülü arayüz | Yukarıdaki frontend adımı |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))` |
| `larakit::CSP` | Kaldırılır; artık gerekmeyen `use` satırlarıyla birlikte |
| `.favicon("/favicon.svg")` | Uygulamanın root view'ında bir `<link rel="icon">` |
| `.stylesheet(...)`, `Theme { stylesheets, .. }` | `resources/css/app.css` içinde bir `@import`. `public/` altındaki bir dosya `resources/css/` içine kopyalanır |
| `.files(...)` ve onun `include_dir!` çağrısı | Kaldırılır: plugin'in `ui` klasörünü Vite build eder |
| Bir plugin'in `larakit.json` dosyasındaki `script` ve `style` | `"ui": "ui"`, başlangıç için bir `ui/index.tsx` ile |
| `ui publish` ile yazılan `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, panele `.part(...)` ile verilen `.tsx` parçalar |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
| Gömülü arayüz | Yukarıdaki frontend adımı |
<!-- /rust -->

### Bunları kendiniz yapın

Komut kodu yalnızca emin olduğu yerde değiştirir. Şunlar size kalır ve dosyası ve satırıyla listelenir:

<!-- go -->
- **Uygulamanızın giriş sistemiyle çıkış.** `Logout` kaldırıldı. "Log out" artık uygulamanızın kendi route'una POST
  eder: çıkış yaptırıp yönlendiren bir POST route'u ekleyin, sonra
  `Auth: larakit.AppAuth("/login").Logout("/logout")` yazın. Bkz. [Giriş yapmak](../panel/sign-in.md#uygulamanzn-kendi-giri-sistemi).
- **Hem `Login` hem `Auth` olan bir panel.** Birini bırakın.
<!-- /go -->
<!-- rust -->
- **Uygulamanızın giriş sistemiyle çıkış.** `.logout::<User>()` kaldırıldı. "Log out" artık uygulamanızın kendi
  route'una POST eder: çıkış yaptırıp yönlendiren bir POST route'u ekleyin, sonra
  `.auth(larakit::app_auth("/login").logout("/logout"))` yazın. Bkz. [Giriş yapmak](../panel/sign-in.md#uygulamanzn-kendi-giri-sistemi).
- **Hem `.login(...)` hem `.auth(...)` olan bir panel.** Birini bırakın.
<!-- /rust -->
- **Bir plugin'in eski script'i.** Başlangıçtaki `ui/index.tsx` Larakit'in kendi parçalarını çizer. Eski
  `plugin.js` dosyasının yaptığını buraya taşıyın; bkz. [Plugin'ler](../plugins.md).
- **Değiştirilmiş bir `panel-ui/` klasörü.** Parçaları taşındı, ama içinde bir şeyi düzenlediğiniz için klasör
  yerinde duruyor. Yeni parçaları kontrol edin, sonra klasörü silin.
- **Projenin bir dosyası olmayan bir stylesheet**, örneğin başka bir sitedeki: onu `resources/css/app.css` içinde
  kendiniz `@import` edin.
- **Favicon için root view'ı olmayan bir uygulama:** `<link rel="icon">` etiketini uygulamanızın sunduğu HTML
  sayfasına ekleyin.
- **Komutun kodunuzda bulduğu artıklar:** `X-Larakit-As` ve `X-Larakit-Tenant` başlıkları, `/api/auth`, plugin
  sayfaları API'si, `/vendor/larakit` adresleri, `public/vendor/larakit*` dosyaları, `hooks publish` ve plugin
  tarayıcı testleri. Her birinin yerine neyin geldiğini aşağıdaki tablolar söyler.

Ardından `laravel dev` çalıştırın, paneli açın ve `npx larakit doctor` komutunu bir kez daha çalıştırın.

## Neler değişti

0.4'ten 0.5'e her değişiklik; komutun değiştiremediği kod için, örneğin panel dosyasının dışındaki kod.

### Panel

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")` |
| `Logout: auth.Logout` | Larakit'in giriş sistemiyle (`Auth: larakit.Auth[models.User]()`): hiçbir şey, "Log out" yerleşiktir. Uygulamanızınkiyle: `AppAuth("/login").Logout("/logout")` ve uygulamada bir POST `/logout` route'u |
| `CSP: larakit.DefaultCSP` | Kaldırıldı. Panel kendi CSP'sini göndermez; `CSP` ayarına kendi politikanızı verin ya da uygulamanızdan bir tane gönderin |
| `Favicon` | Kaldırıldı: root view'a `<link rel="icon" href="...">` ekleyin |
| `Theme.Stylesheets` | Kaldırıldı: dosyayı `resources/css/app.css` içinde `@import` edin |
| `Plugin.Files` | Kaldırıldı: bir plugin bir `ui` klasörüyle çizer |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))` |
| `.logout::<User>()` | Larakit'in giriş sistemiyle (`.auth(larakit::auth::<User>())`): hiçbir şey, "Log out" yerleşiktir. Uygulamanızınkiyle: `.auth(larakit::app_auth("/login").logout("/logout"))` ve uygulamada bir POST `/logout` route'u |
| `larakit::CSP` | Kaldırıldı. Panel kendi CSP'sini göndermez; `.csp(...)` metoduna kendi politikanızı verin ya da uygulamanızdan bir tane gönderin |
| `.favicon(...)` | Kaldırıldı: root view'a `<link rel="icon" href="...">` ekleyin |
| `Theme { stylesheets, .. }` | Kaldırıldı: dosyayı `resources/css/app.css` içinde `@import` edin |
| `Plugin::files(...)` | Kaldırıldı: bir plugin bir `ui` klasörüyle çizer |
<!-- /rust -->

### Frontend

| 0.4 | 0.5 |
|---|---|
| Paketin içindeki, `{panel}/embedded` adresinde sunulan arayüz | Uygulamanın Vite'ının build ettiği `@larakit/core` ve `@larakit/react` npm paketleri. Bkz. [Frontend](../panel/frontend.md) |
| `/admin#/posts/7` gibi hash adresleri | `/admin/posts/7` gibi gerçek adresler. Eski bağlantılar hâlâ kastettikleri sayfaya çıkar |
| `public/vendor/larakit*` ve `/vendor/larakit-{id}/...` | Kaldırıldı: dosyaları silin |
| Tema ayarından gelen özel bir stylesheet | `resources/css/app.css` içinde bir `@import` |
| `panel-ui/` plugin'i yazan `ui publish` | `ui publish`, `.tsx` parçaları `resources/js/larakit/components/parts/` içine yazar. Bkz. [Layout parçaları](../panel/parts.md) |
| `hooks publish` | Kaldırıldı: bir hook'u sunucudan ya da bir plugin'in `ui` klasöründen doldurun. Bkz. [Üst çubuk ve render hook'lar](../panel/hooks.md) |
| `public/css/panel.css` yazan `theme publish` | `theme publish`, `app.css` içinden import edilen `resources/css/larakit-theme.css` dosyasını yazar |

### Plugin'ler

| 0.4 | 0.5 |
|---|---|
| `larakit.json` içinde `script` ve `style`, `assets/plugin.js` ile | `"ui": "ui"` ve `definePlugin` ile yazılmış bir `ui/index.tsx` |
| Bir plugin script'inde `api.hook(...)` | Plugin'in `ui` klasöründe `hooks` |
| Uygulama plugin'i paketten yükler | `npx larakit plugin add`, `ui` klasörünü `resources/js/larakit/plugins/<id>/` içine kopyalar ve `app.tsx` içinde `larakit({ plugins })` çağrısına verir |
| `npx larakit plugin test --skip ...,browser`, `larakit.test.json`, `larakit.browser.mjs` | `npx larakit plugin test --skip go,rust`, tarayıcı adımı olmadan |
| Bir plugin sayfasının `GET {panel}/api/plugins/{id}/pages/{page}` adresinden gelen verisi | `GET {panel}/{id}/{page}` Inertia sayfasının `props.data` değeri |

Plugin formatının tamamı [Plugin'ler](../plugins.md) sayfasındadır.

### İstekler ve başlıklar

| 0.4 | 0.5 |
|---|---|
| Paneli bir rol olarak görmek için `X-Larakit-As: role` | `{role}` ile `POST {panel}/preview`, bitirmek için `DELETE {panel}/preview`. Seçim oturumda tutulur |
| `X-Larakit-Tenant: id` ya da `?tenant=id` | `{tenant}` ile `POST {panel}/tenant`, oturumda tutulur |
| `GET {panel}/api/auth` | Giriş sayfalarının `auth` prop'u |

### Komut satırı

| 0.4 | 0.5 |
|---|---|
| `npx larakit install --super id` | Roller açıkken install'un oluşturduğu ilk yönetici süper yöneticidir. `npx larakit roles install --super id` hâlâ id alır |
| Install migration'dan önce soruyordu | Migration'lar, `APP_ENV=production` dışında, sormadan çalışır |
| — | `npx larakit upgrade`, `npx larakit plugin add` ve `npx larakit plugin update` yeni |

Her sürümün bütün değişikliklerini [değişiklik günlüğü](../../CHANGELOG.md) listeler.
