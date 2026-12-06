---
title: Komut satırı
description: Her npx larakit komutu ve seçeneği.
---

# Komut satırı

`larakit` komutu bir projeye panel ekler, onu yeni bir Larakit sürümüne yükseltir, ekranların iskeletini oluşturur ve
plugin ekler, başlatır ve test eder. Onu projenin dizininde çalıştırırsınız. Node.js 20.11 ya da üstünü ister; proje
Vite build'i için buna zaten ihtiyaç duyar.

```bash
npx larakit install
```

larakit.com'da her komut npm, pnpm ya da bun için gösterilebilir.

`npx` ve `bunx` indirdikleri paketi saklar ve yeni bir sürüm çıktıktan sonra da o kopyayı yeniden çalıştırabilir. En
yenisini çalıştırmak için sonuna `@latest` ekleyin, örneğin `npx larakit@latest upgrade`. Yalnızca `larakit` yazmak
için komutu bir kez kurun ve her sürümden sonra aynı komutu yeniden çalıştırın:

```bash
npm install -g larakit
```

Hangi sürümün çalıştığını `larakit --version` gösterir.

```bash
npx larakit@latest --version
```

| Komut | Ne yapar |
|---|---|
| [`larakit install`](#install) | Bu dizindeki projeye bir panel ekler |
| [`larakit upgrade`](#upgrade) | Projeyi bu Larakit sürümüne taşır ve değişmesi gereken kodu değiştirir |
| [`larakit roles install`](#roles-install) | Rolleri ve izinleri veritabanında tutar |
| [`larakit roles remove`](#roles-remove) | Koddaki izinlere geri döner |
| [`larakit make resource`, `page`, `widget`](#make) | Başlangıç için bir kaynak, sayfa ya da pano widget'ı yazar |
| [`larakit make user`](#make-user) | Panele giriş yapacak birini ekler |
| [`larakit doctor`](#doctor) | Panelin çalışmasını engelleyen şeyleri arar |
| [`larakit lang list`, `lang publish`](#lang) | 64 yerleşik dili listeler ya da değiştirmek için metinlerini projeye kopyalar |
| [`larakit theme list`, `theme publish`](#theme) | Tema preset'lerini ve CSS token'larını listeler ya da değiştirmek için token'lardan oluşan bir stylesheet yazar |
| [`larakit ui list`, `ui publish`](#ui) | Layout'un 24 parçasını listeler ya da değiştirmek için bir parçaya bileşen yazar |
| [`larakit hooks list`](#hooks) | 22 render hook'u listeler |
| [`larakit skills list`, `skills install`](#skills) | Paketle gelen 10 agent skill'ini listeler ya da bir AI kodlama agent'ı için kopyalar |
| [`larakit plugin add`](#plugin-add) | Projeye bir plugin ekler |
| [`larakit plugin update`](#plugin-update) | Plugin'leri ve kopyalarını günceller |
| [`larakit plugin new`](#plugin-new) | Bir plugin başlatır |
| [`larakit plugin test`](#plugin-test) | Bir plugin'i kontrol eder |
| [`larakit help`, `larakit version`](#help-ve-version) | Komutları, bir komutun seçeneklerini ya da sürümü yazdırır |

Dosya değiştiren komutlar neyi değiştirdiklerini gösterir. `install` ve `upgrade` sorularını sorar, sonra her adımı
çalışırken gösterir; bir adım başarısız olursa her dosyayı geri getirir. Cevap verilecek bir terminal yoksa, örneğin
bir script'te ya da CI'da, `--yes` verin. Değişiklikler git'te görünür; onları orada inceleyip geri alabilirsiniz.

Bilinmeyen bir komut ya da seçenek yardımı yazdırır ve 2 koduyla çıkar.

## install

```bash
npx larakit install [--path /admin] [--roles | --no-roles] [--admin-email ada@example.com] [--admin-name Ada] [--admin-password ...] [--yes] [--dry-run] [--migrate | --no-migrate] [--local path] [--lang go|rust] [--scaffold-only]
```

Geçerli dizindeki projeye bir yönetim paneli ekler. Panelin sayfalarını projenin kendi Inertia ve React frontend'i
çizer. Komut, her birinin bir varsayılanı olan üç soru sorar:

1. Panelin yolu: `/admin`.
2. Rollerin ve izinlerin veritabanında tutulup tutulmayacağı: No.
3. İlk yönetici: bir e-posta, bir ad ve gizli yazılan bir şifre. Şifreyi boş bırakırsanız rastgele bir şifre üretilir
   ve sonda bir kez gösterilir. Roller açıksa ilk yönetici, her şeyi yapabilen bir süper yöneticidir. E-postanın zaten
   bir hesabı varsa süper yönetici o hesap olur ve şifresi değişmez.

Ardından her adımı, çalışırken bir spinner ile gösterir:

<!-- go -->
```text
┌  Larakit 0.5.1 · Laravel Go
│
◆  Larakit added          go.mod · @larakit/core · @larakit/react
◆  Panel created          admin/admin.go
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  8.4s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com · super admin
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
◆  Built                  41.2s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com · super admin
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```
<!-- /rust -->

Adresi açın ve ilk yönetici olarak giriş yapın: yeni panelin panosunu, Larakit sürümü ve bu dokümanlara bir
bağlantıyla görürsünüz.

Komutun yaptıkları:

<!-- go -->
- `github.com/larakitdev/larakit-go` Go modülünü `go.mod` dosyasına ekler.
- Paneli `admin/admin.go` dosyasına yazar ve `admin.Panel()` çağrısını `bootstrap/app.go` içinde uygulamanın
  paketlerine ekler.
<!-- /go -->
<!-- rust -->
- `larakit` crate'ini `Cargo.toml` dosyasına ekler.
- Paneli `src/admin.rs` dosyasına yazar ve `src/app.rs` içinde kaydeder.
<!-- /rust -->
- `package.json` dosyasına `@larakit/core` ve `@larakit/react` ekler; eksikse Inertia ve React'i de.
- Panelin gösterdiği ince sayfaları `resources/js/pages/larakit/` içine yazar.
- `resources/js/app.tsx` içinde `larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') })` çağırır.
- Panelin stillerini `resources/css/app.css` içinde import eder.
- Projeyi build eder, migration'ları çalıştırır ve ilk yöneticiyi oluşturur.

Geri kalanını sormadan bulur: paket yöneticisini (lock dosyasından), kullanıcı modelini, `.env` ve `APP_KEY`
değerini ve panelin adresini (`APP_URL` değerinden). Vite'ı `laravel dev` başlatır; komut bunun için bir şey eklemez.

Migration'lar sormadan çalışır; yalnızca `APP_ENV` değeri `production` olduğunda sorar ve varsayılan No'dur.

Bir adım başarısız olursa kırmızı bir `✗` ile nedenini gösterir ve her dosyayı geri getirir: "All changes were
rolled back." Veritabanına ulaşılamazsa panel kurulu kalır:

<!-- go -->
```text
▲  Database skipped       Run go run . migrate, then npx larakit install again for the first admin.
```
<!-- /go -->
<!-- rust -->
```text
▲  Database skipped       Run cargo run -- migrate, then npx larakit install again for the first admin.
```
<!-- /rust -->

Komutu yeniden çalıştırmak yalnızca eksik olanı yapar, örneğin veritabanını ve ilk yöneticiyi.

| Seçenek | Ne yapar |
|---|---|
| `--path /admin` | Panelin adresi. Küçük harfler, rakamlar ve tireler, örneğin `/admin` ya da `/blog/admin` |
| `--roles`, `--no-roles` | Rolleri ve izinleri veritabanında tutar ya da tutmaz |
| `--admin-email`, `--admin-name`, `--admin-password` | İlk yönetici. Ad varsayılan olarak e-postanın ilk kısmıdır; şifre verilmezse rastgele bir şifre bir kez gösterilir. `--admin-password` yerine `LARAKIT_ADMIN_PASSWORD` kullanılabilir; bu, şifreyi shell geçmişinin dışında tutar |
| `--yes`, `-y` | Varsayılanları alır ve hiçbir şey sormaz. İlk yönetici yalnızca `--admin-email` ile oluşturulur |
| `--dry-run` | Değiştireceği dosyaları ve çalıştıracağı komutları listeler, hiçbir şeyi değiştirmez |
| `--migrate`, `--no-migrate` | Production'da migration'ları sormadan çalıştırır ya da atlar |
| `--local path` | <!-- go -->Go modülü (`go.mod` içinde bir `require` ve bir `replace`)<!-- /go --><!-- rust -->`larakit` crate'i (bir `path` bağımlılığı)<!-- /rust --> ve `@larakit/*` için bu bilgisayardaki bir Larakit checkout'unu kullanır |
| `--lang go`, `--lang rust` | Projenin dili. Yalnızca bir dizinde ikisi de varsa gerekir |
| `--scaffold-only` | Dosyaları yazar ve hiçbir şey çalıştırmaz: paket, build, migration ya da yönetici yok. Kalanı için `install` komutunu daha sonra yeniden çalıştırın |

Yeni panel giriş yapmış kişileri içeri alır. Projede adı ve e-postası olan bir `User` modeli varsa panele ayrıca
`{path}/login` adresinde kendi giriş sayfası, şifre sıfırlama ve "Profile" ile "Log out" içeren bir kullanıcı menüsü
gelir. Bkz. [Giriş yapmak](panel/sign-in.md).

## upgrade

```bash
npx larakit upgrade [--dry-run] [--yes] [--local path] [--from 0.4.5] [--no-build] [--lang go|rust]
```

Projeyi bu komutun Larakit sürümüne (`npx larakit --version`) taşır; bu yüzden `npx larakit@latest upgrade` olarak
çalıştırın: `npx`'in sakladığı eski bir kopya projeyi ancak kendi sürümüne kadar taşır. <!-- go -->Go modülü<!-- /go --><!-- rust -->`larakit` crate'i<!-- /rust -->,
`@larakit/core` ve `@larakit/react` birlikte, her seferinde bir sürüm ilerler ve her sürümün kendi kod değişiklikleri listesi vardır. Projenin bulunduğu sürüm <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust -->
dosyasından gelir; okunamazsa `--from` belirler.

Kodu yalnızca değişiklikten emin olduğu yerde değiştirir. Diğer her şey dosyası ve satırıyla bir "Do this yourself"
listesine gider. Yazmadan önce her değişikliği dosya:satır biçiminde eski ve yeni metinle gösterir ve "Continue?"
diye sorar. Git'te commit'lenmemiş değişiklikler varsa, yükseltmenin kendi değişiklikleri kolay görünsün diye önce
uyarır.

<!-- go -->
```text
┌  Larakit 0.4.5 → 0.5.1 · Laravel Go
│
◇  These code changes will be made:
│  admin/admin.go:16    Login: "/login" / Logout  →  Auth: larakit.AppAuth("/login")
│  admin/admin.go:17    Logout: "/logout" removed
│  admin/admin.go:19    CSP: larakit.DefaultCSP removed (no default policy in 0.5: the app sets its own)
│
◆  Packages updated       go.mod · @larakit/core · @larakit/react
◆  Code updated           1 file
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Copies refreshed       2 pages
◆  Built                  9.1s
│
▲  Do this yourself:
│  admin/admin.go:17    Logout: "/logout" was removed. Add a POST route that signs out, then write
│                       Auth: larakit.AppAuth("/login").Logout("/logout").
│
└  Upgraded to 0.5.1: finish the list above.
```
<!-- /go -->
<!-- rust -->
```text
┌  Larakit 0.4.5 → 0.5.1 · Laravel Rust
│
◇  These code changes will be made:
│  src/admin.rs:14      .login("/login") / .logout()  →  .auth(larakit::app_auth("/login"))
│  src/admin.rs:15      .logout::<User>() removed
│  src/admin.rs:18      .csp(larakit::CSP) removed (no default policy in 0.5: the app sets its own)
│
◆  Packages updated       Cargo.toml · @larakit/core · @larakit/react
◆  Code updated           1 file
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Copies refreshed       2 pages
◆  Built                  38.5s
│
▲  Do this yourself:
│  src/admin.rs:15      .logout::<User>() was removed. Add a POST route that signs out, then write
│                       .auth(larakit::app_auth("/login").logout("/logout")).
│
└  Upgraded to 0.5.1: finish the list above.
```
<!-- /rust -->

0.4'ten 0.5'e şunları değiştirir:

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")`. Bir `Logout` ayarı listeye gider |
| `CSP: larakit.DefaultCSP` | Kaldırılır, kullanılmaz hâle gelen import'la birlikte: uygulamanın kendi başlıkları geçerli olur |
| `Favicon` | Uygulamanın root view'ında bir `<link rel="icon">` |
| `Theme.Stylesheets` | `resources/css/app.css` içinde bir `@import`; `public/` altındaki bir dosya `resources/css/` içine kopyalanır |
| `Plugin.Files` ve onun `//go:embed` satırı | Kaldırılır: plugin'in `ui` klasörünü Vite build eder |
| Bir plugin'in `larakit.json` dosyasındaki `script` ve `style` | Projeye kopyalanan, başlangıç için bir `ui/index.tsx` ile `"ui": "ui"`; eski script'i taşımak listeye gider |
| Gömülü arayüz | [install](#install) komutunun frontend'i: Inertia, React, ince sayfalar ve `app.tsx` içinde `larakit({ ... })` |
| `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, `Parts` ile parçalarına verilen bileşenler. Klasör yalnızca içinde hiçbir şey düzenlenmemişse kaldırılır |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))`. Bir `.logout(...)` listeye gider |
| `larakit::CSP` | Kaldırılır, `use` satırıyla birlikte: uygulamanın kendi başlıkları geçerli olur |
| `.favicon(...)` | Uygulamanın root view'ında bir `<link rel="icon">` |
| `Theme { stylesheets: ... }` | `resources/css/app.css` içinde bir `@import`; `public/` altındaki bir dosya `resources/css/` içine kopyalanır |
| `Plugin::files(...)` | Kaldırılır, `laravel::embed` use'uyla birlikte: plugin'in `ui` klasörünü Vite build eder |
| Bir plugin'in `larakit.json` dosyasındaki `script` ve `style` | Projeye kopyalanan, başlangıç için bir `ui/index.tsx` ile `"ui": "ui"`; eski script'i taşımak listeye gider |
| Gömülü arayüz | [install](#install) komutunun frontend'i: Inertia, React, ince sayfalar ve `app.tsx` içinde `larakit({ ... })` |
| `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, `.part(...)` ile parçalarına verilen bileşenler. Klasör yalnızca içinde hiçbir şey düzenlenmemişse kaldırılır |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
<!-- /rust -->

İnce sayfaları ve plugin'lerin `ui` klasörlerini de yeniden kopyalar. Değiştirmediğiniz bir kopyanın yerine yenisi
konur. Değiştirdiğiniz bir kopya korunur, yeni dosya yanına `<name>.new` olarak konur ve özet kaç satırın farklı
olduğunu söyler.

Sonda projeyi build eder ve [doctor](#doctor) komutunu çalıştırır. Bir adım ya da build başarısız olursa her dosyayı
geri getirir: "All changes were rolled back." Yükseltilmiş bir projede yeniden çalıştırmak hiçbir şeyi değiştirmez.

Proje yalnızca çalışan komutun sürümüne taşınır. Proje sunucu tarafında ya da `@larakit/react`'te zaten daha yeni
bir Larakit'teyse komut durur ve `npx larakit@latest upgrade` çalıştırmanızı söyler.

| Seçenek | Ne yapar |
|---|---|
| `--dry-run` | Kod değişikliklerini, dosyaları, komutları ve "Do this yourself" listesini gösterir, hiçbir şeyi değiştirmez |
| `--yes`, `-y` | Hiçbir şey sormaz |
| `--local path` | [install](#install) gibi, bu bilgisayardaki bir Larakit checkout'unu kullanır |
| `--from 0.4.5` | Okunamadığında projenin bulunduğu sürüm |
| `--no-build` | Build'i ve doctor'ı atlar; örneğin CI'da ya da projenin build edilemediği yerde |
| `--lang go`, `--lang rust` | Projenin dili. Yalnızca bir dizinde ikisi de varsa gerekir |

## roles install

```bash
npx larakit roles install [--super id,id] [--lang go|rust] [--yes]
```

`larakit install` ile oluşturulmuş bir panelde rolleri, onları yöneten [Roller ekranı](permissions.md#roller-ekran)
ile birlikte açar. Rol ayarını panel dosyasının `// larakit:roles` ve `// larakit:roles end` satırları arasına yazar
ve ekranı açar:

<!-- go -->
```go fragment
p := &larakit.Panel{
	// ...
	// larakit:roles
	// Roles keep who may do what in the database. Super admins may do everything, by their user id.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
	// larakit:roles end
}
// The Roles screen manages the roles and what each may do, from the menu.
return p.RolesScreen()
```

Ekran panelin üzerine eklenebilsin diye panel `p` içinde tutulur: `return &larakit.Panel{...}`, `p := &larakit.Panel{...}` olur.
<!-- /go -->
<!-- rust -->
```rust fragment
// larakit:roles
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// The Roles screen manages the roles and what each may do, from the menu.
.roles_screen()
// larakit:roles end
```
<!-- /rust -->

| Seçenek | Ne yapar |
|---|---|
| `--super id,id` | Süper yöneticilerin kullanıcı id'leri. Verilmezse komut sorar |
| `--lang go`, `--lang rust` | Bir dizinde ikisi de varsa projenin dili |
| `--yes`, `-y` | Dosyayı sormadan değiştirir |

Bir kullanıcı id'si harflerden, rakamlardan ve `@ . _ + -` karakterlerinden oluşur. Süper yönetici yoksa komut
uyarır: henüz kimsenin rolü yoktur, dolayısıyla panel herkes için boştur. Panel dosyasında `larakit:roles` satırları
yoksa komut ayarı yazdırır, siz kendiniz eklersiniz. Roller ve ekran zaten açıksa hiçbir şey değişmez; roller,
eski bir `larakit` sürümünün bıraktığı gibi ekransız açıksa yalnızca ekranı açar. Ardından "Roles" menüde,
`/admin/roles` adresindedir.

Ardından migration'larınızı çalıştırın: rollerin tablolarını panel getirir. Rolleri [İzinler](permissions.md)
sayfası anlatır.

## roles remove

```bash
npx larakit roles remove [--lang go|rust] [--yes]
```

`// larakit:roles` ve `// larakit:roles end` arasındaki satırları boşaltarak rolleri yeniden kapatır ve
`roles install` komutunun açtığı Roller ekranını da onlarla birlikte kaldırır.
`larakit_roles`, `larakit_role_permissions` ve `larakit_role_users` tabloları satırlarıyla birlikte yerinde kalır;
gitmelerini istiyorsanız kendiniz silin.

Süper yöneticileri değiştirmek için `roles remove`, ardından `roles install --super ...` çalıştırın ya da dosyadaki
ayarı düzenleyin.

## make

```bash
npx larakit make resource <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> --resource <resource> --type list|create|edit|view [--lang go|rust] [--force] [--dry-run]
npx larakit make widget <Name> [--lang go|rust] [--force] [--dry-run] [--stats]
```

Başlangıç dosyalarını yazar. Ad `Post`, `BlogPost`, `blog-post` ya da `blog post` olabilir; adres ve başlık bundan
türetilir (`blog-post`, "Blog Post").

Bir sayfayı ve bir widget'ı kendi React bileşeniniz çizer; bu yüzden komut iki dosya yazar: sunucunun ve
bileşenin.

<!-- go -->
Sunucu dosyası `admin` paketinde `admin/<snake>.go` dosyasıdır, örneğin `admin/blog_post.go`:

| Tür | Sunucu dosyasında ne var | Bileşen |
|---|---|---|
| `resource` | `func BlogPost() *larakit.Resource[models.BlogPost]`: `id` ve `name` sütunları olan, `-id` ile sıralanmış bir tablo. Model, uygulamanızın `models.BlogPost` modelidir | Yok |
| `page` | `func BlogPost() *larakit.Page`: `/admin/blog-post` adresinde, `Component("pages/BlogPost")` ile, bir mesaj gönderen bir `Load` fonksiyonu ve bir "Say hello" çağrısı olan bir sayfa | `resources/js/larakit/components/pages/BlogPost.tsx` mesajı ve çağrıyı çalıştıran bir butonu gösterir |
| `widget` | `func BlogPost() *larakit.Widget`: `{"value": 0}` gönderen bir `ComponentWidget` | `resources/js/larakit/components/widgets/BlogPost.tsx` değeri gösterir |
| `widget --stats` | `func BlogPost() *larakit.Widget`: Larakit'in çizdiği, değiştirilecek tek sayılı bir istatistik widget'ı | Yok |

`larakit install` ile oluşturulmuş `admin/admin.go` dosyasında komut bir kaynağı `Screens`, bir sayfayı `Pages`, bir
widget'ı da `Dashboard` listesine ekler. `install` ile oluşturulmamış bir panel dosyası için eklenecek satırı
yazdırır.
<!-- /go -->
<!-- rust -->
Sunucu dosyası `src/admin/<snake>.rs` dosyasıdır, örneğin `src/admin/blog_post.rs`:

| Tür | Sunucu dosyasında ne var | Bileşen |
|---|---|---|
| `resource` | `pub fn resource() -> Resource<BlogPost>`: `.sortable(BlogPost::id)` ile sıralanabilen bir `id` sütunu olan bir tablo. Model, uygulamanızın `id` alanı olan `crate::models::BlogPost` modelidir | Yok |
| `page` | `pub fn page() -> Page`: `/admin/blog-post` adresinde, `.component("pages/BlogPost")` ile, bir mesaj gönderen bir `.load(...)` ve bir "Say hello" çağrısı olan bir sayfa | `resources/js/larakit/components/pages/BlogPost.tsx` mesajı ve çağrıyı çalıştıran bir butonu gösterir |
| `widget` | `pub fn widget() -> Widget`: `{"value": 0}` gönderen bir `component_widget` | `resources/js/larakit/components/widgets/BlogPost.tsx` değeri gösterir |
| `widget --stats` | `pub fn widget() -> Widget`: Larakit'in çizdiği, değiştirilecek tek sayılı bir istatistik widget'ı | Yok |

`larakit install` ile oluşturulmuş `src/admin.rs` dosyasında komut `mod blog_post;` satırını ekler; bir sayfayı
`.page(blog_post::page())` ile, bir widget'ı da `.dashboard([...])` içinde kaydeder. Bir kaynak için eklenecek `mod`
satırını ve `.screen(...)` çağrısını yazdırır.
<!-- /rust -->

Sayfanın bileşeni her [kendi sayfanızın](panel/pages.md) prop'larını alır: sunucunun load fonksiyonunun gönderdiği
`data` ve sayfanın çağrılarından birini çalıştıran `run`. Widget'ın bileşeni `data` ve `reload` alır; bkz.
[Panolar](dashboards.md#kendi-bileeninizin-izdii-bir-widget). `laravel dev` çalışırken Vite ikisini de algılar;
sunucu yeniden başladıktan sonra sayfa menüde, widget da panoda görünür.

`--dry-run` hangi dosyaları yazacağını ve onları nereye kaydedeceğini söyler, hiçbir şey yazmaz. Var olan bir dosya
korunur: `--force` ile yeniden yazdırmadığınız sürece komut durur. Var olan ama henüz kaydedilmemiş bir sunucu dosyası
için komutu yeniden çalıştırmak onu kaydeder ve dosyayı korur.

### Bir kaynağın kendi sayfası

```bash
npx larakit make page Edit --resource orders --type edit
```

`--resource` ve `--type` ile `make page`, bir kaynağın kendi sayfalarından birini (`list`, `create`, `edit` ya da
`view`) kendi bileşeninizle çizer. Yalnızca Larakit'in sayfasını saran
`resources/js/larakit/components/orders/Edit.tsx` dosyasını yazar ve onu kaynağın sunucu dosyasında adıyla verir:
<!-- go -->
`admin/orders.go` içinde `larakit.For[...](...)` çağrısının hemen ardından `PageComponent("edit", "orders/Edit")`.
<!-- /go -->
<!-- rust -->
`src/admin/orders.rs` içinde `Resource::new(...)` çağrısının hemen ardından `.page_component("edit", "orders/Edit")`.
<!-- /rust -->
Bileşenin neler aldığını [Kaynaklar](resources/overview.md#bir-kaynan-sayfalarn-kendiniz-izmek) gösterir.

Önce `make resource` çalıştırın: kaynağın sunucu dosyası olmadan komut durur. Kaynağı dosyada bulamazsa eklenecek
satırı yazdırır. Yeniden çalıştırmak sayfanın zaten adlandırıldığını söyler; sayfaya başka bir bileşen vermek için
adı değiştiren `--force` seçeneğini verin. Var olan bir `.tsx` dosyası, `--force` vermediğiniz sürece korunur.
`--dry-run` hiçbir şey yazmaz.

## make user

```bash
npx larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--lang go|rust]
```

Kendi [giriş sayfası](panel/sign-in.md) olan bir panele giriş yapacak birini ekler. Siz vermediğiniz sürece adı,
e-postayı ve şifreyi (şifre gizli olarak) sorar. E-posta kullanılmıyor olmalı, şifre de en az 8 karakter olmalıdır.
Şifre, uygulamanızın şifreleri hash'lediği şekilde hash'lenir.

`--password` shell geçmişinizde kalır; bu yüzden onu vermeyin ve sorulduğunda şifreyi yazın ya da
`LARAKIT_USER_PASSWORD` ayarlayın. Komut şifreyi uygulamaya hiçbir zaman argüman olarak değil, bu değişkenle verir.

Uygulamanızda panelin kendi komutunu çalıştırır; bunu kendiniz de çalıştırabilirsiniz:

<!-- go -->
```bash
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user
```
<!-- /rust -->

Yeni kullanıcının id'sini yazdırır. Roller açıksa her şeyi yapabilmesi için bu id'yi süper yöneticilere ekleyin.
E-postayı başka bir hesap kullanıyorsa durur ve o hesabın id'sini yazdırır.

## doctor

```bash
npx larakit doctor [--lang go|rust]
```

Panelin çalışmasını engelleyen ya da onu istediğinizden daha açık bırakan şeyleri arar. Önce yalnızca komut
satırının görebildikleri:

- `@larakit/core` ya da `@larakit/react` eksik ya da <!-- go -->`larakit-go`<!-- /go --><!-- rust -->`larakit` crate'inin<!-- /rust --> sürümünde değil. Aynı olmaları gerekir: mesaj ikisini birlikte taşıyan `npx larakit@latest upgrade` ile biter.
- Panelin bir sayfası `resources/js/pages/larakit/` içinde eksik ya da `resources/js/app.tsx` `larakit(...)` çağırmıyor.

Ardından panelin kendi kontrolleri:

- Bir ekranın ya da sayfanın adıyla verdiği bir bileşen `resources/js/larakit/components/` içinde yok.
- Bir plugin'in `ui` klasörünün kopyası eksik ya da plugin'den eski. Mesaj, onu yeniden kopyalayan
  `npx larakit plugin update <id>` ile biter.
- `APP_KEY` boş ya da production'da `APP_DEBUG` açık.
- Veritabanına ulaşılamıyor ya da bir tablo eksik: kullanıcıların, rollerin ya da veritabanı kuyruğunda şifre sıfırlama
  e-postalarının beklediği `jobs` tablosu. Rollerin tablolarını `migrate` oluşturur; diğerleri uygulamanızın kendi
  migration'larından gelir. `jobs` tablosunun migration'ı <!-- go -->`queue.CreateTables`<!-- /go --><!-- rust -->`queue::tables!`<!-- /rust --> çalıştırır.
- Henüz kimse giriş yapamıyor. `larakit make user` birini ekler.
- Production'da oturum cookie'si HTTPS olmadan gidebiliyor, `APP_URL` `http://` ile başlıyor ya da `MAIL_MAILER`
  `log`, yani sıfırlama e-postaları kimseye ulaşmıyor.
- Panelde <!-- go -->`Can` ya da `Roles`<!-- /go --><!-- rust -->`.can(...)` ya da `.roles(...)`<!-- /rust --> yok; yani
  girebilen herkes her şeyi yapabilir.
- Production'da panelin kendi Content-Security-Policy'si yok. Komut, middleware'inizin ya da bir proxy'nin eklediği
  bir politikayı göremez; orada bir tane gönderiyorsanız bu uyarıyı yok sayabilirsiniz. Bkz.
  [Güvenlik](security.md#content-security-policy).

Her kontrol bir satır yazdırır. Bir sorun komutun 1 koduyla çıkmasına neden olur, böylece bir deploy'u durdurabilir;
bir uyarı ise durdurmaz. Panelin kontrolleri kendi komutudur; bunu kendiniz de çalıştırabilirsiniz:

<!-- go -->
```bash
go run . larakit:doctor
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:doctor
```
<!-- /rust -->

## lang

```bash
npx larakit lang list
npx larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]
```

`lang list` 64 yerleşik dili yazdırır; `*` sağdan sola yazılanları işaretler. `lang publish tr de` bu dillerin
metinlerini `tr.json` ve `de.json` olarak `lang/vendor/larakit/` içine kopyalar; istediğiniz metinleri orada
değiştirirsiniz. Panel onları oradan okur. `--all` her dili, `--dir` başka bir klasöre kopyalar. Var olan bir dosya,
`--force` vermediğiniz sürece korunur. Bkz. [Yerelleştirme](panel/localization.md).

## theme

```bash
npx larakit theme list
npx larakit theme publish [preset] [--out resources/css/larakit-theme.css] [--force]
```

`theme list` preset'leri (`ink`, `petrol`, `cobalt`, `savanna`, `ocean`, `forest`, `mono`, `contrast`) ve panelin
`--lk-<token>` olarak kullandığı CSS token'larını yazdırır. `theme publish`, bir preset'ten başlayarak (bir ad
vermezseniz `ink`) açık ve koyu mod için her token'ı içeren bir stylesheet'i `resources/css/larakit-theme.css`
dosyasına yazar ve onu `resources/css/app.css` içinde Larakit'in kendi temasından sonra import eder. Değerleri orada
değiştirin: Vite dosyayı stillerin geri kalanıyla birlikte build eder. `--out` onu başka bir yere yazar; var olan
bir dosya, `--force` vermediğiniz sürece korunur. Bkz. [Temalar ve layout](panel/themes-and-layout.md).

## ui

```bash
npx larakit ui list
npx larakit ui publish [part...] [--all] [--dir resources/js/larakit/components/parts] [--lang go|rust] [--force]
```

`ui list` layout'un 24 parçasını yazdırır: `brand`, `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`,
`table`, `cell`, `badge`, `empty`, `pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`,
`dashboard`, `widget`, `stat`, `toast`, `loading` ve `error`.

`ui publish nav` adını verdiğiniz her parça için `resources/js/larakit/components/parts/` içine bir bileşen yazar.
Siz değiştirene kadar Larakit'in kendi parçasını, `props.Default`, çizer:

```tsx
import type { NavProps } from '@larakit/react';

/** Sidebar / topbar navigation menu, drawn by the app. props.Default is Larakit's own drawing, with the same props. */
export default function Nav(props: NavProps) {
    return <props.Default {...props} />;
}
```

Ayrıca parçayı panel dosyasında bileşene verir, <!-- go -->`Parts: map[string]string{"nav": "parts/Nav"}`<!-- /go --><!-- rust -->`.part("nav", "parts/Nav")`<!-- /rust -->;
nereye yazacağını bilemezse satırı yazdırır. `--all` 24'ünü de yazar. `--dir`, Vite'ın bileşenleri bulduğu
`resources/js/larakit/components/` içinde olmalıdır. Var olan bir dosya, `--force` vermediğiniz sürece komutu durdurur.
Bkz. [Layout parçaları](panel/parts.md).

## hooks

```bash
npx larakit hooks list
```

22 render hook'u, yani panelin fazladan buton, badge ve metin aldığı yerleri yazdırır: `topbar.*`, `sidebar.*`,
`content.*`, `page.header.*`, `table.*`, `form.*`, `infolist.*` ve `body.*`. Sunucu onları <!-- go -->`RenderHook`<!-- /go --><!-- rust -->`.render_hook(...)`<!-- /rust -->
ile, bir plugin'in `ui` klasörü de `hooks` ile doldurur.
Bkz. [Render hook'lar](panel/hooks.md).

## skills

```bash
npx larakit skills list
npx larakit skills install [--dir <path>] [--target agents|claude|cursor|all] [--force]
```

`skills list` Larakit ile gelen 10 agent skill'ini yazdırır: bir AI kodlama agent'ına Larakit ile nasıl
geliştireceğini öğreten talimatlar. `skills install` onları projeye kopyalar:

| `--target` | Klasör |
|---|---|
| `agents` (varsayılan) | `.agents/skills`, Codex ve Antigravity için |
| `claude` | `.claude/skills`, Claude Code için |
| `cursor` | `.cursor/skills`, Cursor için |
| `all` | Üçü de |

`--dir` onları bunun yerine başka bir klasöre kopyalar; `--target` ile birlikte kullanılamaz. Zaten var olan bir
skill, `--force` vermediğiniz sürece korunur.

## plugin add

<!-- go -->
```bash
npx larakit plugin add <module | git URL | folder> [--version v1.2.3] [--force] [--lang go|rust]
```
<!-- /go -->
<!-- rust -->
```bash
npx larakit plugin add <crate | git URL | folder> [--version v1.2.3] [--force] [--lang go|rust]
```
<!-- /rust -->

Bir deponun klasöründeki bir plugin, deponun git URL'si ve ardından klasörle adlandırılır, örneğin
`https://github.com/larakitdev/larakit/plugins/stars`.
<!-- rust -->
`cargo add` depoyu ve o klasördeki crate'i getirir. Birkaç crate barındıran bir depoda yalnızca depoyu verirseniz
pluginin crate'i, `Cargo.toml` dosyasının yanında `larakit.json` olandır; birden fazlasında varsa komut, birini
seçmeniz için klasörlerini listeler.
<!-- /rust -->

Projeye bir plugin ekler:

1. Onu <!-- go -->`go get`<!-- /go --><!-- rust -->`cargo add`<!-- /rust --> ile getirir.
2. `ui` klasörünü, `larakit.json` dosyası yanında olacak şekilde `resources/js/larakit/plugins/<id>/` içine kopyalar.
3. Onu `resources/js/app.tsx` içinde import eder ve `larakit({ plugins: [...] })` çağrısına verir.
4. Panele ekler, <!-- go -->`Plugins: []*larakit.Plugin{stars.Plugin()}`<!-- /go --><!-- rust -->`.plugin(larakit_stars::plugin())`<!-- /rust -->.
   Plugin'in fonksiyonu argüman alıyorsa bunun yerine eklenecek satırı "Do this yourself" altında yazdırır ve 1
   koduyla çıkar.
5. Doctor'ı çalıştırır.

npm adımı yoktur: plugin'in `ui` klasörünü projenizin Vite'ı geri kalanla birlikte build eder. Kopyalar sizin
kodunuz değildir; bu yüzden komut, projenin linter'ından ve formatter'ından `resources/js/larakit/plugins/` klasörüne
dokunmamalarını ister. Bir adım başarısız olursa her dosyayı geri getirir.

| Seçenek | Ne yapar |
|---|---|
| `--version v1.2.3` | Getirilecek sürüm; git URL'si için bir etiket. Varsayılan en sonuncusudur |
| `--force` | `ui` klasörünü başka bir şey içeren bir klasörün üzerine kopyalar |
| `--lang go`, `--lang rust` | Bir dizinde ikisi de varsa projenin dili |

`ui` klasörü olmayan bir plugin reddedilir. Bkz. [Plugin'ler](plugins.md).

## plugin update

```bash
npx larakit plugin update [id...] [--version v1.2.3] [--force] [--lang go|rust]
```

Adını verdiğiniz plugin'leri ya da hepsini günceller ve değiştiyse `ui` klasörlerini yeniden kopyalar. Her
plugin'in eski ve yeni sürümünü yazdırır. Elle değiştirilmiş bir kopya, `--force` vermediğiniz sürece, değişen
dosyaların adları verilerek korunur.

## plugin new

```bash
npx larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
```

Yeni bir dizinde, `larakit-<id>`, bir plugin oluşturur. İçinde bir `larakit.json`, örnek olarak bir sütun, bir alan,
bir widget, bir sayfa ve bir route içeren sunucu kodu ve `ui/` içinde tarayıcı kısmı vardır: `ui/index.tsx`,
`@larakit/react` paketinden `definePlugin({ ... })` export eder. Plugin'in kendi `package.json` dosyası yalnızca
tiplerinin ihtiyaç duyduklarını içerir; uygulamalar klasörü `larakit plugin add` ile kopyalar. Id küçük harflerden,
rakamlardan ve tekli tirelerden oluşur ve bir harfle başlar.

<!-- go -->
| Seçenek | Ne yapar |
|---|---|
| `--lang go,rust` | Plugin'in dilleri: `go`, `rust` ya da `go,rust`. Varsayılan ikisi de |
| `--module path` | Go modül yolu. Varsayılan `example.com/larakit-<id>` |
| `--local path` | Yayınlanmış paketlerin yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |

Sırada ne çalıştırılacağını yazdırır:

```bash
cd larakit-<id>
go mod tidy
npm install
npx larakit plugin test
```
<!-- /go -->
<!-- rust -->
| Seçenek | Ne yapar |
|---|---|
| `--lang go,rust` | Plugin'in dilleri: `go`, `rust` ya da `go,rust`. Varsayılan ikisi de |
| `--local path` | Yayınlanmış paketlerin yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |

Sırada ne çalıştırılacağını yazdırır:

```bash
cd larakit-<id>
npm install
npx larakit plugin test
```
<!-- /rust -->

`npm install` yalnızca `ui/` tiplerini kontrol etmek için oradadır. Her parçayı [Plugin'ler](plugins.md), sayfayı
da [Sayfalar](panel/pages.md) anlatır.

## plugin test

```bash
npx larakit plugin test [directory] [--skip go,rust]
```

Bir dizindeki, varsayılan olarak geçerli dizindeki plugin'i test eder. Her adım için `ok`, `FAIL`, `warn` ya da
`skip` yazdırır ve bir adım başarısız olduysa 1 koduyla çıkar.

1. `larakit.json` dosyasını okur ve kontrol eder: adlar, protokol, diller ve adını verdiği `ui` klasörü.
2. `ui` klasörünü kontrol eder. Bir uygulama yalnızca klasörü kopyaladığından, klasör yalnızca `react`,
   `@inertiajs/react`, `@larakit/react`, `@larakit/core` ve kendi dosyalarını import edebilir. `index.tsx` bir
   default export içerir. `larakit.json` dosyasının listelediği adları çizer. CSS'i başka bir siteden hiçbir şey
   yüklemez.
3. `ui/` tiplerini `tsc --noEmit` ile kontrol eder. Önce plugin'de `npm install` çalıştırın; orada TypeScript yoksa
   adım atlanır.
<!-- go -->
4. `go vet ./...` ve `go test ./...` çalıştırır. Hiçbir test plugin'in `Check()` fonksiyonunu çağırmıyorsa uyarır.
   Uygulamanızın içindeki bir plugin'in kendi `go.mod` dosyası yoktur: bu durumda komut uygulamanınkini üstteki bir
   klasörde bulur ve `go vet` ile `go test` komutlarını plugin'in klasörü üzerinde çalıştırır.
<!-- /go -->
<!-- rust -->
4. `cargo test` çalıştırır. Hiçbir test plugin'in `check()` fonksiyonunu çağırmıyorsa uyarır. Uygulamanızın içindeki
   bir plugin'in kendi `Cargo.toml` dosyası yoktur: bu durumda komut uygulamanınkini üstteki bir klasörde bulur ve
   `cargo test` komutunu bütün uygulama üzerinde çalıştırır.
<!-- /rust -->

| Seçenek | Ne yapar |
|---|---|
| `--skip go,rust` | Bu dillerin adımlarını atlar |

Bu, plugin'in kodunu çalıştırır; bu yüzden yalnızca güvendiğiniz kodu test edin.

## help ve version

```bash
npx larakit help
npx larakit help install
npx larakit --version
```

`help`, `--help`, `-h` ya da hiç komut vermemek komutları her biri bir satırda listeler. `help <komut>` ya da bir
komuttan sonra `--help` o komutun seçeneklerini gösterir. Bilmediği bir komuta tek satırla, en yakın komutu söyleyerek
cevap verir; örneğin `doct` için `doctor`. `version`, `--version` ya da `-v`
bu komutun kurduğu ve yükselttiği Larakit sürümünü, örneğin `0.5.1`, yazdırır.
