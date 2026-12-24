---
title: larakit upgrade
description: Bir projeyi yeni bir Larakit sürümüne taşıyın; komutun her seçeneği.
---

# larakit upgrade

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

`--dry-run`, bir çalıştırmanın ne yapacağını gösterir. 0.5.4'ten 0.5.5'e:

<!-- go -->
```text
┌   LARAKIT   Larakit 0.5.4 → 0.5.5 · Laravel Go · dry run
│
✓  These files would change
│  change  package.json  (package.json)
│
✓  These commands would run
│  go get github.com/larakitdev/larakit-go@v0.5.5
│  npm install
│  go build .
│  npm run build
│  larakit:doctor
│
│
└  Dry run: nothing changed.
```
<!-- /go -->
<!-- rust -->
```text
┌   LARAKIT   Larakit 0.5.4 → 0.5.5 · Laravel Rust · dry run
│
✓  These files would change
│  change  package.json  (package.json)
│
✓  These commands would run
│  cargo add larakit@=0.5.5
│  npm install
│  cargo build
│  npm run build
│  larakit:doctor
│
│
└  Dry run: nothing changed.
```
<!-- /rust -->

Çalıştırmanın kendisini ve neyin ne zaman çalıştırılacağını [Yükseltme rehberi](../introduction/upgrading.md) gösterir.

Projenin panel klasörlerinde kaynakları, sayfaları ya da widget'ları varsa yükseltme, [larakit discover](discover.md)
gibi, onların listesini de yeniden yazar ve `larakit install`'un oluşturduğu bir paneli onu kullanmaya geçirir.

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
| Gömülü arayüz | [install](install.md) komutunun frontend'i: Inertia, React, ince sayfalar ve `app.tsx` içinde `larakit({ ... })` |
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
| Gömülü arayüz | [install](install.md) komutunun frontend'i: Inertia, React, ince sayfalar ve `app.tsx` içinde `larakit({ ... })` |
| `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, `.part(...)` ile parçalarına verilen bileşenler. Klasör yalnızca içinde hiçbir şey düzenlenmemişse kaldırılır |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
<!-- /rust -->

0.5'ten 0.6'ya şunları değiştirir:

<!-- go -->
| 0.5 | 0.6 |
|---|---|
| `Repeater`, `RepeatableEntry`, `SelectFrom`, `SelectMany` ve `SelectSearch` için etiket olarak `""` | Etiketsiz bırakan `.Label("")` ile aynı çağrı |
| Bir `larakit.Column{...}`, `larakit.Field{...}` ya da `larakit.Entry{...}` içinde `Label:` | `Text:` |
| 0.6'dan önce yayımlanmış bir temanın koyu renkleri | Aynı renkler, panelin script'i çalışmadan önce de (Inertia SSR) |

Bir slice'tan açılan seçenekleri (artık derlenmeyen `larakit.Select("tags", "Tags", tags...)`), her zaman `false`
döndüren bir `AllowCreate`'i ve sütun, alan ya da girdi kullanan bir dosyadaki `.Label` atamalarını listeler.
<!-- /go -->
<!-- rust -->
| 0.5 | 0.6 |
|---|---|
| 0.6'dan önce yayımlanmış bir temanın koyu renkleri | Aynı renkler, panelin script'i çalışmadan önce de (Inertia SSR) |

Her zaman `false` döndüren bir `.allow_create(...)`'i listeler.
<!-- /rust -->
Bkz. [Yükseltme rehberi](../introduction/upgrading.md#05ten-06ya).

İnce sayfaları ve plugin'lerin `ui` klasörlerini de yeniden kopyalar. Değiştirmediğiniz bir kopyanın yerine yenisi
konur. Değiştirdiğiniz bir kopya korunur, yeni dosya yanına `<name>.new` olarak konur ve özet kaç satırın farklı
olduğunu söyler.

Sonda projeyi build eder ve [doctor](tools.md#doctor) komutunu çalıştırır. Bir adım ya da build başarısız olursa her dosyayı
geri getirir: "All changes were rolled back." Yükseltilmiş bir projede yeniden çalıştırmak hiçbir şeyi değiştirmez.

Proje yalnızca çalışan komutun sürümüne taşınır. Proje sunucu tarafında ya da `@larakit/react`'te zaten daha yeni
bir Larakit'teyse eski olan komuttur: komut durur ve çalıştığı yola göre yenisini nasıl alacağınızı söyler. bun ile
kurulmuş bir `larakit` "Update it with `bun add -g larakit@latest`, then run larakit upgrade again." der (npm ve pnpm
kendi komutlarıyla aynısını), `bunx` ile çalıştırılmış biri "Run `bunx larakit@latest upgrade`." der, başka bir yolla
çalıştırılmış biri de "Run `npx larakit@latest upgrade`, or update the larakit you installed." der.

Larakit, Laravel'in minor sürümüyle birlikte ilerler: Larakit 0.6.4, Laravel 0.5 ister. Uygulama daha eski bir Laravel
sürümündeyse komut hiçbir şeyi değiştirmeden durur ve önce Laravel'i yükseltmenizi söyler: agent'ınızdan Laravel'in
upgrade skill'ini kullanmasını isteyin, sonra `npx larakit@latest upgrade`'i yeniden çalıştırın. Daha yeni bir
sürümdeyse eski olan büyük olasılıkla komuttur: daha yeni bir `larakit`'in onu destekleyebileceğini, onu alacak aynı
komutla söyler.

`npx` ya da `bunx` ile çalıştırılan bir yükseltmeden sonra `PATH` üzerinde global kurulmuş bir `larakit` varsa ve
projenin taşındığı sürümden eskiyse, özet "The larakit you installed is 0.5.2. Update it with `bun add -g
larakit@latest`." gibi bir satırla biter. Komut onu kendisi hiçbir zaman güncellemez.

| Seçenek | Ne yapar |
|---|---|
| `--dry-run` | Kod değişikliklerini, dosyaları, komutları ve "Do this yourself" listesini gösterir, hiçbir şeyi değiştirmez |
| `--yes`, `-y` | Hiçbir şey sormaz |
| `--local path` | [install](install.md) gibi, bu bilgisayardaki bir Larakit checkout'unu kullanır |
| `--from 0.4.5` | Okunamadığında projenin bulunduğu sürüm |
| `--no-build` | Build'i ve doctor'ı atlar; örneğin CI'da ya da projenin build edilemediği yerde |
| `--lang go`, `--lang rust` | Projenin dili. Yalnızca bir dizinde ikisi de varsa gerekir |
