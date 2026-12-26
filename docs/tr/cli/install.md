---
title: larakit install
description: Bir projeye panel ekleyin; komutun her seçeneği.
---

# larakit install

```bash
npx larakit install [--path /admin] [--roles | --no-roles] [--admin-email ada@example.com] [--admin-name Ada] [--admin-password ...] [--yes] [--dry-run] [--migrate | --no-migrate] [--local path] [--lang go|rust] [--scaffold-only]
```

Geçerli dizindeki projeye bir yönetim paneli ekler. Panelin sayfalarını projenin kendi Inertia ve React frontend'i
çizer. Komut, her birinin bir varsayılanı olan üç soru sorar:

1. Panelin yolu: `/admin`.
2. Rollerin ve izinlerin veritabanında tutulup tutulmayacağı: No.
3. İlk yönetici: bir e-posta, bir ad ve gizli yazılan bir şifre. Şifreyi boş bırakırsanız rastgele bir şifre üretilir
   ve sonda bir kez gösterilir. Roller açıksa ilk yönetici, her şeyi yapabilen bir süper yöneticidir. E-postanın zaten
   bir hesabı varsa süper yönetici o hesap olur ve şifresi değişmez
   ([larakit user reset](tools.md#user-reset) yeni bir şifre verir).

Ardından her adımı, çalışırken bir spinner ile gösterir:

<!-- go -->
```text
┌   LARAKIT   Larakit 0.6.5 · Laravel Go
│
✓  Enable roles and permissions?
│  Yes
│
✓  First admin
│  ada@example.com · Ada
│
✓  Larakit added            go.mod · @larakit/core · @larakit/react
✓  Panel created            admin/admin.go
✓  Frontend ready           Inertia · React · resources/js/pages/larakit
✓  Built                    6.65s
✓  Database ready           5 migrations ran
✓  Admin created            ada@example.com · super admin
│
✓  Panel ready ────────────────────────────────────────────────────────────╮
│  Start local development using:                                          │
│                                                                          │
│    1. laravel dev                                                        │
│    2. Open http://localhost:8000/admin                                   │
│    3. npx larakit make resource Post  # Scaffold your first CRUD screen  │
╰──────────────────────────────────────────────────────────────────────────╯
```
<!-- /go -->
<!-- rust -->
```text
┌   LARAKIT   Larakit 0.6.5 · Laravel Rust
│
✓  Enable roles and permissions?
│  Yes
│
✓  First admin
│  ada@example.com · Ada
│
✓  Larakit added            Cargo.toml · @larakit/core · @larakit/react
✓  Panel created            src/admin.rs
✓  Frontend ready           Inertia · React · resources/js/pages/larakit
✓  Built                    56.38s
✓  Database ready           4 migrations ran
✓  Admin created            ada@example.com · super admin
│
✓  Panel ready ────────────────────────────────────────────────────────────╮
│  Start local development using:                                          │
│                                                                          │
│    1. laravel dev                                                        │
│    2. Open http://localhost:8000/admin                                   │
│    3. npx larakit make resource Post  # Scaffold your first CRUD screen  │
╰──────────────────────────────────────────────────────────────────────────╯
```
<!-- /rust -->

Adresi açın ve ilk yönetici olarak giriş yapın: yeni panelin panosunu, Larakit sürümü ve bu dokümanlara bir
bağlantıyla görürsünüz.

Komutun yaptıkları:

<!-- go -->
- `github.com/larakitdev/larakit-go` Go modülünü `go.mod` dosyasına ekler.
- Paneli `admin/admin.go` dosyasına yazar ve `admin.Panel()` çağrısını `bootstrap/app.go` içinde uygulamanın
  paketlerine ekler.
- Panelin adlandırdığı listeyi, `admin/resources`, `admin/pages` ve `admin/widgets` içindeki kaynakların, sayfaların
  ve widget'ların listesini `admin/discovered.go` dosyasına yazar. Bkz. [larakit discover](discover.md).
<!-- /go -->
<!-- rust -->
- `larakit` crate'ini `Cargo.toml` dosyasına ekler.
- Paneli `src/admin.rs` dosyasına yazar ve `src/app.rs` içinde kaydeder.
- `src/admin/discovered.rs` dosyasını ve `src/admin/resources`, `src/admin/pages` ile `src/admin/widgets`
  klasörlerinin `mod.rs` dosyalarını yazar: içlerinde olanların, panelin adlandırdığı listesi. Bkz.
  [larakit discover](discover.md).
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
rolled back." Migration'lar çalışmazsa, production'da No dediğiniz ya da `--no-migrate` verdiğiniz için, panel
kurulu kalır:

<!-- go -->
```text
▲  Database skipped         Run go run . migrate, then npx larakit install again for the first admin.
```
<!-- /go -->
<!-- rust -->
```text
▲  Database skipped         Run cargo run -- migrate, then npx larakit install again for the first admin.
```
<!-- /rust -->

Komutu yeniden çalıştırmak yalnızca eksik olanı yapar, örneğin veritabanını ve ilk yöneticiyi.

Proje komuttan daha yeni bir Larakit'teyse eski olan komuttur: hiçbir şeyi değiştirmeden durur ve yenisini nasıl
alacağınızı söyler, örneğin bun ile kurulmuş bir `larakit` için "Update it with `bun add -g larakit@latest`, then run
larakit install again.", `bunx` ile çalıştırılmış biri için "Run `bunx larakit@latest install`." Kendi Laravel'inden
daha yeni bir Laravel'de de aynı şekilde daha yeni bir `larakit`'in onu destekleyebileceğini söyler.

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
gelir. Bkz. [Giriş yapmak](../configuration/sign-in.md).
