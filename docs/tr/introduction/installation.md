---
title: Kurulum
description: Yeni bir Laravel uygulaması oluşturun, tek komutla bir Larakit paneli ekleyin, çalıştırın ve giriş yapın.
---

# Kurulum

<!-- go -->
Bu sayfa sizi sıfırdan, yeni bir Laravel Go uygulamasında `/admin` adresinde çalışan bir yönetim paneline götürür.
Adımları sırayla izleyin. Her adımdan sonra "Görmeniz gereken", adımın geride ne bıraktığını söyler; böylece adımın
işe yaradığını bilirsiniz.
<!-- /go -->
<!-- rust -->
Bu sayfa sizi sıfırdan, yeni bir Laravel Rust uygulamasında `/admin` adresinde çalışan bir yönetim paneline götürür.
Adımları sırayla izleyin. Her adımdan sonra "Görmeniz gereken", adımın geride ne bıraktığını söyler; böylece adımın
işe yaradığını bilirsiniz.
<!-- /rust -->

[Neye ihtiyaç duyar](overview.md#neye-ihtiya-duyar) bölümündeki araçlara ve Laravel kurucusunun `laravel` komutuna
ihtiyacınız var. Zaten bir uygulamanız varsa [3. adımdan](#3-larakiti-ekleyin) başlayın. Paneli, komutun
değiştiremediği bir projeye eklemek için [Elle kurulum](manual-installation.md) sayfasına bakın.

## 1. Uygulamayı oluşturun

Yeni bir uygulama oluşturun ve dizinine geçin. Bu rehber ona `blog` der:

<!-- go -->
```bash
laravel new blog --go
cd blog
```
<!-- /go -->
<!-- rust -->
```bash
laravel new blog --rust
cd blog
```
<!-- /rust -->

**Görmeniz gereken:** Larakit'in kullandığı React frontend'i olan bir `blog` dizini: `package.json`,
`resources/js/app.tsx` ve `resources/css/app.css`.

## 2. Veritabanını seçin

<!-- go -->
Yeni bir uygulama PostgreSQL kullanır. `.env` dosyasında `DATABASE_URL=postgres://postgres@127.0.0.1/laravel`
vardır: bu bilgisayarda, `laravel` adında bir veritabanı olan bir PostgreSQL sunucusu.

- **PostgreSQL kullanmak için** sunucuyu başlatın, kullanıcınız, şifreniz ya da portunuz farklıysa `DATABASE_URL`
  değerini değiştirin ve bir kez `laravel migrate` çalıştırın. Veritabanı henüz yoksa `migrate` onu oluşturmayı
  önerir.
- **Larakit'i bir veritabanı sunucusu olmadan denemek için** veritabanını tek bir dosyada tutan SQLite'ı kullanın.
  `bootstrap/app.go` içinde `go.laravel.com/db/postgres` yerine `go.laravel.com/db/sqlite` paketini import edin ve
  onun sürücüsünü kullanın:

  ```go fragment
  // bootstrap/app.go
  Drivers: []db.Driver{sqlite.Driver},
  ```

  Ardından sürücünün paketlerini `go.mod` dosyasına ekleyin ve `.env` dosyasını bu dosyaya yönlendirin:

  ```bash
  go mod tidy
  ```

  ```text
  DATABASE_URL=sqlite:storage/database.sqlite
  ```

  Dosya, uygulama onu ilk kullandığında oluşturulur.
<!-- /go -->
<!-- rust -->
Yeni bir uygulama PostgreSQL kullanır. `.env` dosyasında `DB_CONNECTION=postgres` ve
`DATABASE_URL=postgres://postgres@127.0.0.1/laravel` vardır: bu bilgisayarda, `laravel` adında bir veritabanı olan
bir PostgreSQL sunucusu.

- **PostgreSQL kullanmak için** sunucuyu başlatın, kullanıcınız, şifreniz ya da portunuz farklıysa `DATABASE_URL`
  değerini değiştirin ve bir kez `laravel migrate` çalıştırın. Veritabanı henüz yoksa `migrate` onu oluşturmayı
  önerir.
- **Larakit'i bir veritabanı sunucusu olmadan denemek için** veritabanını tek bir dosyada tutan SQLite'ı kullanın.
  `Cargo.toml` içinde `laravel-rust` paketinin `database-postgres` özelliğini `database-sqlite` yapın:

  ```toml
  laravel-rust = { version = "0.4", features = ["database-sqlite", "redis", "sqs"] }
  ```

  Ardından `.env` dosyasını bu dosyaya yönlendirin:

  ```text
  DB_CONNECTION=sqlite
  DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc
  ```

  `?mode=rwc`, uygulama ilk bağlandığında dosyayı oluşturur.
<!-- /rust -->

MySQL de çalışır; Laravel belgelerinin veritabanı sayfasına bakın.

**Görmeniz gereken:** henüz bir şey yok. Bir sonraki adım migration'ları çalıştırır ve veritabanına ulaşamazsa
bunu söyler.

## 3. Larakit'i ekleyin

Uygulamanın dizininde şunu çalıştırın:

```bash
npx larakit@latest install
```

`@latest`, `npx`'in sakladığı eski bir kopyayı değil en yeni sürümü çalıştırır; bkz. [Komut satırı](../cli/overview.md).
Yalnızca `larakit` yazmak için komutu bir kez kurun ve her sürümden sonra güncelleyin: bkz.
[larakit komutu](#larakit-komutu).

Komut üç soru sorar. Gösterdiği cevabı almak için Enter'a basın:

1. **Panel path**: panelin adresi, `/admin`.
2. **Enable roles and permissions?**: rollerin veritabanında tutulup tutulmayacağı. Varsayılan No'dur. Rolleri
   sonra açabilirsiniz; [Roller](../guides/roles.md) rehberi bunu yapar.
3. **First admin**: giriş yapacak ilk kişinin e-postası, adı ve şifresi. E-posta ve ad varsayılan olarak git
   ayarlarınızdakilerdir. Şifrede Enter'a basarsanız rastgele bir şifre üretilir ve sonunda bir kez gösterilir.
   **E-postayı ve şifreyi not edin:** 5. adımda bunlarla giriş yaparsınız.

Ardından her adımı çalışırken gösterir:

<!-- go -->
```text
┌   LARAKIT   Larakit 0.6.3 · Laravel Go
│
✓  First admin
│  ada@example.com · Ada
│
✓  Larakit added            go.mod · @larakit/core · @larakit/react
✓  Panel created            admin/admin.go
✓  Frontend ready           Inertia · React · resources/js/pages/larakit
✓  Built                    6.94s
✓  Database ready           3 migrations ran
✓  Admin created            ada@example.com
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
┌   LARAKIT   Larakit 0.6.3 · Laravel Rust
│
✓  First admin
│  ada@example.com · Ada
│
✓  Larakit added            Cargo.toml · @larakit/core · @larakit/react
✓  Panel created            src/admin.rs
✓  Frontend ready           Inertia · React · resources/js/pages/larakit
✓  Built                    50.66s
✓  Database ready           3 migrations ran
✓  Admin created            ada@example.com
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

Adımlar şunlardır:

<!-- go -->
1. **Larakit added**: `go get github.com/larakitdev/larakit-go@v0.6.3`, ve `package.json` içinde `@larakit/core`
   ile `@larakit/react`; projenin kullandığı paket yöneticisiyle (lock dosyasından bulunur) kurulur.
2. **Panel created**: panel dosyası `admin/admin.go`, klasörlerinde olanların listesi `admin/discovered.go`, ve
   `bootstrap/app.go` içinde `Packages` listesinde `admin.Panel()`.
3. **Frontend ready**: panelin sayfaları `resources/js/pages/larakit/` içinde, ve `resources/js/app.tsx` ile
   `resources/css/app.css` içinde birkaç satır.
4. **Built**: `go build`, ardından projenin `npm run build` komutu (ya da paket yöneticisinin aynı script'i).
5. **Database ready**: `go run . migrate`. Yeni bir uygulamanın 3 migration'ı vardır: users, cache ve jobs
   tabloları.
6. **Admin created**: ilk yöneticinin adı, e-postası ve şifresiyle `go run . larakit:user`.
<!-- /go -->
<!-- rust -->
1. **Larakit added**: `cargo add larakit@=0.6.3`, ve `package.json` içinde `@larakit/core` ile `@larakit/react`;
   projenin kullandığı paket yöneticisiyle (lock dosyasından bulunur) kurulur.
2. **Panel created**: panel dosyası `src/admin.rs`, klasörlerinde olanların listesi `src/admin/discovered.rs` ve
   klasörlerin `mod.rs` dosyaları, `src/lib.rs` içinde `pub mod admin;`, ve `src/app.rs` içinde `with_providers`
   içindeki panel.
3. **Frontend ready**: panelin sayfaları `resources/js/pages/larakit/` içinde, ve `resources/js/app.tsx` ile
   `resources/css/app.css` içinde birkaç satır.
4. **Built**: `cargo build`, ardından projenin `npm run build` komutu (ya da paket yöneticisinin aynı script'i).
5. **Database ready**: `cargo run -- migrate`. Yeni bir uygulamanın 3 migration'ı vardır: users, cache ve jobs
   tabloları.
6. **Admin created**: ilk yöneticinin adı, e-postası ve şifresiyle `cargo run -- larakit:user`.
<!-- /rust -->

[Install'un yazdıkları](what-install-writes.md), eklediği ya da değiştirdiği her dosyayı gösterir. Komut sorması
gerekmeyenleri kendisi bulur: dili, kullanıcı modelini ve açılacak adresi (`.env` içindeki `APP_URL` değerinden).
`.env` dosyası olmayan bir proje, `.env.example` dosyasından yeni bir `APP_KEY` ile bir tane alır.

**Görmeniz gereken:** sondaki kutuda "Panel ready". Bir satır "Database ready" yerine "Database skipped" diyorsa veritabanı
cevap vermemiştir: 2. adımdaki veritabanı ayarlarını düzeltin ve `npx larakit install` komutunu yeniden çalıştırın.
Yalnızca eksik olanı yapar: migration'ları ve ilk yöneticiyi.

## 4. Uygulamayı çalıştırın

Uygulamayı şununla başlatın:

```bash
laravel dev
```

Sunucuyu, bir kuyruk işçisini ve Vite'ı birlikte çalıştırır ve siz Ctrl+C'ye basana kadar çalışmaya devam eder.
Çalışırken açık bırakın: bir sunucu dosyasını kaydettiğinizde uygulama yeniden build edilir ve yeniden başlar,
tarayıcı da yenilenir. `resources/js` içindeki bir bileşeni değiştirdiğinizde Vite sayfayı anında günceller.

**Görmeniz gereken:** "Server running at `http://127.0.0.1:8000`" satırı.

Sunucu 8000 portunu dinler. O portu zaten başka bir program kullanıyorsa sunucuyu başka bir portta başlatın ve yeni
adresi frontend'e de söyleyin:

```bash
SERVER_PORT=8001 APP_URL=http://127.0.0.1:8001 laravel dev
```

## 5. Giriş yapın

Tarayıcınızda `http://127.0.0.1:8000/admin` adresini (ya da seçtiğiniz portu) açın.

**Görmeniz gereken:** e-posta ve şifre alanları olan "Sign in to Admin" sayfası. Panel, giriş yapmamış herkesi
oraya, `/admin/login` adresine gönderir.

3. adımdaki e-posta ve şifreyle giriş yapın.

**Görmeniz gereken:** pano: solda "Dashboard" bulunan bir menü ve iki kart; sürümü gösteren "Welcome to Larakit" ve
bu belgelere bağlantı veren "Documentation". Sağ üstteki yuvarlak butonda adınızın baş harfi vardır; "Profile" ve
"Log out" olan kullanıcı menüsünü açar.

Bir başkasını içeri almak için onu şununla ekleyin:

```bash
npx larakit make user
```

Adını, e-postasını ve şifresini sorar ve kullanıcı id'sini yazdırır. Şifre sıfırlama ve profil sayfası için
[Giriş yapma](../configuration/sign-in.md) sayfasına bakın.

## Sırada ne var

- [İlk kaynağınız](../guides/first-resource.md): formu, filtresi ve bir butonu olan bir blog yazıları tablosu. Bu
  sayfanın bittiği yerden başlar.
- [Yükseltme rehberi](upgrading.md), Larakit'i zaten olan bir proje için.
- Larakit'in Claude Code, Cursor ya da Codex için yapay zekâ ajan becerilerini `npx larakit skills install` ile
  kurun (bkz. [Komut satırı](../cli/tools.md#skills)).

## Soru sormadan

Bir script'te ya da CI'da `--yes` her varsayılanı alır ve hiçbir şey sormaz. İlk yönetici yalnızca onu
belirttiğinizde oluşturulur:

```bash
npx larakit install --yes --roles --admin-email ada@example.com --admin-name "Ada Lovelace"
```

`--admin-password` olmadan şifre rastgeledir ve bir kez gösterilir. Şifreyi kabuğunuzun geçmişinin dışında tutmak
için bayrağı vermek yerine `LARAKIT_ADMIN_PASSWORD` değişkenini ayarlayın.

Komutun hiçbir şeyi değiştirmeden ne yapacağını görmek için şunu çalıştırın:

```bash
npx larakit install --dry-run
```

Oluşturacağı ya da değiştireceği her dosyayı ve çalıştıracağı her komutu listeler.

| Seçenek | Ne yapar |
|---|---|
| `--path /admin` | Panelin adresi: `/admin` ya da `/blog/admin` gibi küçük harfler, rakamlar ve tireler |
| `--roles`, `--no-roles` | Rolleri ve izinleri veritabanında tutar ya da tutmaz |
| `--admin-email`, `--admin-name`, `--admin-password` | İlk yönetici. Ad varsayılan olarak e-postanın ilk kısmıdır |
| `--yes`, `-y` | Varsayılanları alır ve hiçbir şey sormaz |
| `--dry-run` | Dosyaları ve komutları listeler, hiçbir şeyi değiştirmez |
| `--migrate`, `--no-migrate` | Production'da migration'ları sormadan çalıştırır ya da atlar |
| `--scaffold-only` | Dosyaları yazar ve hiçbir şey çalıştırmaz: paket, build, migration ya da yönetici yok |
| `--local path` | Yayınlanmış paketler yerine bu bilgisayardaki bir Larakit kopyasını kullanır |
| `--lang go`, `--lang rust` | Projede ikisi de varsa projenin dili |

[Komut satırı](../cli/install.md) her seçeneğin ayrıntılarını verir.

Migration'lar sormadan çalışır; yalnızca `APP_ENV` değeri `production` olduğunda komut sorar ve varsayılan No'dur.
Uygulamanızın kendi `migrate` komutunu çalıştırır; asla bir sıfırlama ya da seeder çalıştırmaz.

## larakit komutu

Yalnızca `larakit` yazmak için, örneğin `larakit install` ya da `larakit upgrade`, komutu bir kez kurun:

```bash
npm install -g larakit
```

Kendini güncellemez; `npx larakit@latest` de onu güncellemez. Her Larakit sürümünden sonra aynı komutu yeniden
çalıştırın, yoksa projeleriniz ilerlerken o kurduğunuz sürümde kalır. Hangi sürüm olduğunu `larakit --version`
gösterir. Projeden eski bir `larakit` bunu söyler ve onu güncelleyen komutu verir.

## Bir şey başarısız olduğunda

**Built** adımına kadar bir adım başarısız olursa komut nedeniyle birlikte kırmızı bir `✗` gösterir ve her dosyayı
eski hâline getirir: "All changes were rolled back." Sorunu düzeltin ve yeniden çalıştırın.

Veritabanına ulaşılamadığında panel kurulu kalır:

```text
▲  Database skipped         Can't connect. Check DB_* in .env, then run npx larakit install again.
```

`npx larakit install` komutunu yeniden çalıştırmak yalnızca eksik olanı (örneğin migration'ları ve ilk yöneticiyi)
yapar ve gerisini "Already there" altında listeler.

## Production için

Frontend'i ve uygulamayı build edin:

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

`npm run build` paketi, panelin sayfalarının yüklediği `public/build/` dizinine yazar. Server-side rendering için
`INERTIA_SSR=true` ayarlayın, bunun yerine `npm run build:ssr` ile build edin ve uygulamanın yanında
`node bootstrap/ssr/app.js` çalıştırın. Bkz. [Yayına alma](../deployment/overview.md).

## Sorun giderme

<!-- go -->
- **"Larakit needs Laravel Go 0.4.x".** Larakit go.laravel.com v0.4 ister. Önce uygulamayı yükseltin: agent'ınızdan
  Laravel'in upgrade skill'ini kullanmasını isteyin ya da
  [Laravel Go yükseltme rehberini](https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md) izleyin. Sonra
  komutu yeniden çalıştırın.
- **"Do this first, then run npx larakit install again".** Komut paneli nereye kaydedeceğini ya da ihtiyaç duyduğu
  bir frontend dosyasını (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`)
  bulamadı. Hiçbir şeyi değiştirmedi. Listelenen adımları [elle](manual-installation.md) yapın ya da `laravel new`
  ile oluşturulmuş bir uygulamayla başlayın.
- **Vendor'a alınmış bağımlılıklar.** `vendor/` klasörü olan bir projede komutu çalıştırmadan önce Larakit'i
  `go get` ile ekleyin ve klasörü `go mod vendor` ile yenileyin.
- **Alternatif bir modül dosyası.** Komut `GOFLAGS` içindeki `-modfile` değerini reddeder. Komutu uygulamanın kendi
  `go.mod` dosyasıyla çalıştırın.
<!-- /go -->
<!-- rust -->
- **"Larakit needs Laravel Rust 0.4.x".** Larakit laravel-rust 0.4 ister. Önce uygulamayı yükseltin: agent'ınızdan
  Laravel'in upgrade skill'ini kullanmasını isteyin ya da
  [Laravel Rust yükseltme rehberini](https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md) izleyin.
  Sonra komutu yeniden çalıştırın.
- **"Do this first, then run npx larakit install again".** Komut paneli nereye kaydedeceğini ya da ihtiyaç duyduğu
  bir frontend dosyasını (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`)
  bulamadı. Hiçbir şeyi değiştirmedi. Listelenen adımları [elle](manual-installation.md) yapın ya da `laravel new`
  ile oluşturulmuş bir uygulamayla başlayın.
- **"Database skipped: Set default-run in Cargo.toml".** Birden fazla binary'si olan bir paket, komutun hangisinin
  uygulama olduğunu bilmesi için `Cargo.toml` içinde `default-run` ister. Ayarlayın ve komutu yeniden çalıştırın.
- **"The existing larakit dependency is optional".** `Cargo.toml` içindeki bağımlılığı normal bir bağımlılık yapın,
  sonra komutu yeniden çalıştırın.
<!-- /rust -->
- **"Database skipped".** Veritabanı cevap vermedi. `.env` içindeki veritabanı ayarlarını (2. adım) kontrol edin,
  veritabanını başlatın ve `npx larakit install` komutunu yeniden çalıştırın: migrate eder ve ilk yöneticiyi ekler.
- **"The database already has a table that this app's migrations didn't make".** Aynı veritabanını başka bir uygulama
  kullanıyor olabilir; örneğin `.env` içindeki varsayılan veritabanını. Migration'lar durur ve ilk yönetici
  oluşturulmaz. `.env` içinde bu uygulamaya kendi veritabanını verin. Veritabanındaki hiçbir şey gerekli değilse
  `migrate:fresh` bütün tablolarını siler ve migrate eder. Ardından `npx larakit install` komutunu yeniden çalıştırın:
  ilk yöneticiyi ekler.
- **`migrate:fresh` çalıştırdınız ve yönetici gitti.** `npx larakit install` komutunu yeniden çalıştırın. Kimse giriş
  yapamıyorsa ilk yöneticiyi sorar.
- **"Another installation is in progress".** Durdurulan bir çalıştırma geride `.larakit-install.lock` bırakabilir.
  Başka bir kurulumun çalışmadığından emin olun, dosyayı silin ve komutu yeniden çalıştırın.
- **Sunucu başlarken "address already in use".** 8000 portunu başka bir program kullanıyor. Uygulamayı
  [4. adımdaki](#4-uygulamay-altrn) gibi başka bir portta başlatın.
- **Panelin stilleri yok.** Frontend build edilmemiş ya da `resources/css/app.css` içinde `@larakit/react/theme.css`
  eksik. `laravel dev` ya da `npm run build` çalıştırın. `npx larakit doctor` paketleri, sayfaları ve `larakit()`
  çağrısını kontrol eder.
- **Kimse giriş yapamıyor.** Birini `npx larakit make user` ile ekleyin ya da birine `npx larakit user reset` ile yeni
  bir şifre verin. Bkz. [Giriş yapma](../configuration/sign-in.md).
