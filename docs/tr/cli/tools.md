---
title: Proje araçları
description: doctor ve dilleri, temaları, layout parçalarını, render hook'ları ve agent skill'lerini listeleyen ya da kopyalayan komutlar.
---

# Proje araçları

## doctor

```bash
npx larakit doctor [--lang go|rust]
```

Panelin çalışmasını engelleyen ya da onu istediğinizden daha açık bırakan şeyleri arar. Önce yalnızca komut
satırının görebildikleri:

- `@larakit/core` ya da `@larakit/react` eksik ya da <!-- go -->`larakit-go`<!-- /go --><!-- rust -->`larakit` crate'inin<!-- /rust --> sürümünde değil. Aynı olmaları gerekir: mesaj ikisini birlikte taşıyan `npx larakit@latest upgrade` ile biter.
- Panelin bir sayfası `resources/js/pages/larakit/` içinde eksik ya da `resources/js/app.tsx` `larakit(...)` çağırmıyor.
- Panelin klasörlerinin listesi onlarla uyuşmuyor, panel listeyi kullanmıyor ya da listenin içerdiği bir şeyi elle de
  kaydediyor. Bunlar uyarıdır; çoğunu `npx larakit discover` düzeltir. Bkz. [larakit discover](discover.md#denetimler).

Ardından panelin kendi kontrolleri:

- Bir ekranın ya da sayfanın adıyla verdiği bir bileşen `resources/js/larakit/components/` içinde yok.
- Bir plugin'in `ui` klasörünün kopyası eksik ya da plugin'den eski. Mesaj, onu yeniden kopyalayan
  `npx larakit plugin update <id>` ile biter.
- `APP_KEY` boş ya da production'da `APP_DEBUG` açık.
- Veritabanına ulaşılamıyor ya da bir tablo eksik: kullanıcıların, rollerin ya da veritabanı kuyruğunda şifre sıfırlama
  e-postalarının beklediği `jobs` tablosu. Rollerin tablolarını `migrate` oluşturur; diğerleri uygulamanızın kendi
  migration'larından gelir. `jobs` tablosunun migration'ı <!-- go -->`queue.CreateTables`<!-- /go --><!-- rust -->`queue::tables!`<!-- /rust --> çalıştırır.
- Henüz kimse giriş yapamıyor. `larakit make user` birini ekler.
- Kullanıcı tablosundaki bir şifre hash'lenmemiş, yani o kişi giriş yapamıyor. Bu bir uyarıdır;
  [`larakit user reset`](#user-reset) ona yeni bir şifre verir.
- Production'da oturum cookie'si HTTPS olmadan gidebiliyor, `APP_URL` `http://` ile başlıyor ya da `MAIL_MAILER`
  `log`, yani sıfırlama e-postaları kimseye ulaşmıyor.
- [Şifreler kapalıyken](../configuration/sign-in.md#ifresiz-giri) komut ne sıfırlama e-postalarının ihtiyaçlarını
  ne de şifrelerin hash'lenmiş olup olmadığını kontrol eder. Plugin'in kimlere giriş yaptırdığını bilemez; bu yüzden
  yalnızca kullanıcı tablosunda kaç kişi olduğunu söyler, tablo boş olsa bile.
- Panelde <!-- go -->`Can` ya da `Roles`<!-- /go --><!-- rust -->`.can(...)` ya da `.roles(...)`<!-- /rust --> yok; yani
  girebilen herkes her şeyi yapabilir.
- Production'da panelin kendi Content-Security-Policy'si yok. Komut, middleware'inizin ya da bir proxy'nin eklediği
  bir politikayı göremez; orada bir tane gönderiyorsanız bu uyarıyı yok sayabilirsiniz. Bkz.
  [Güvenlik](../advanced/security.md#content-security-policy).
<!-- go -->
- Bir formun `fill`'i input'un bir alanını modeldeki aynı adlı alana hiç kopyalamıyor. Alan bilerek dışarıda
  bırakılmış olabileceği için bu bir uyarıdır. Bkz. [Formlar](../forms/overview.md).
<!-- /go -->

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

## user reset

```bash
npx larakit user reset [--email ada@example.com] [--password ...] [--super-admin] [--lang go|rust]
```

Kendi [giriş sayfası](../configuration/sign-in.md) olan bir panele giriş yapan birine yeni bir şifre verir; örneğin ilk
yönetici şifresini unuttuğunda. Siz vermediğiniz sürece e-postayı ve yeni şifreyi (gizli olarak) sorar; bir kez
gösterilen rastgele bir şifre için Enter'a basın. Şifre en az 8 karakter olmalıdır ve uygulamanızın şifreleri
hash'lediği şekilde hash'lenir. Kişinin eski şifreyle açtığı oturumlar kapanır.
[Şifreleri kapalı](../configuration/sign-in.md#ifresiz-giri) bir panel yeni şifreyi kabul etmez.

`--super-admin` kişiyi panel dosyasındaki süper yöneticilere de ekler; [roller](../users/roles.md) açıkken böylece her
şeyi yapabilir. Ardından uygulamayı yeniden başlatın.

`--password` shell geçmişinizde kalır: şifreyi sorulduğunda yazın ya da `LARAKIT_USER_PASSWORD` ayarlayın. Terminal
olmadan, CI'da, bir boruda ya da bir ajanda hem e-postayı hem şifreyi verin.

Uygulamanızda panelin kendi komutunu çalıştırır; bunu kendiniz de, örneğin bir sunucuda, çalıştırabilirsiniz:

<!-- go -->
```bash
go run . larakit:user --reset --email ada@example.com
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user --reset --email ada@example.com
```
<!-- /rust -->

Kullanıcı tablosuna elle yazılan bir şifre çalışmaz, çünkü tablo şifrenin kendisini değil hash'ini tutar.
`larakit doctor` böyle şifreleri bulur.

## lang

```bash
npx larakit lang list
npx larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]
```

`lang list` 64 yerleşik dili yazdırır; `*` sağdan sola yazılanları işaretler. `lang publish tr de` bu dillerin
metinlerini `tr.json` ve `de.json` olarak `lang/vendor/larakit/` içine kopyalar; istediğiniz metinleri orada
değiştirirsiniz. Panel onları oradan okur. `--all` her dili, `--dir` başka bir klasöre kopyalar. Var olan bir dosya,
`--force` vermediğiniz sürece korunur. Bkz. [Yerelleştirme](../configuration/localization.md).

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
bir dosya, `--force` vermediğiniz sürece korunur. Bkz. [Temalar ve layout](../styling/themes-and-layout.md).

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
Bkz. [Layout parçaları](../styling/layout-parts.md).

## hooks

```bash
npx larakit hooks list
```

24 render hook'u, yani panelin fazladan buton, badge ve metin aldığı yerleri yazdırır: `topbar.*`, `sidebar.*`,
`content.*`, `page.header.*`, `table.*`, `form.*`, `infolist.*`, `body.*` ve `auth.login.*`. Sunucu onları <!-- go -->`RenderHook`<!-- /go --><!-- rust -->`.render_hook(...)`<!-- /rust -->
ile, bir plugin'in `ui` klasörü de `hooks` ile doldurur.
Bkz. [Render hook'lar](../styling/render-hooks.md).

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
