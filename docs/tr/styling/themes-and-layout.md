---
title: Temalar ve layout
description: Panelin renkleri, fontları, köşeleri ve karanlık modu, kendi CSS'iniz, menünün nerede durduğu ve formların nerede açıldığı.
---

# Temalar ve layout

Tema, panelin nasıl göründüğüne karar verir: aydınlık ve karanlık moddaki renkleri, köşeleri, fontu ve boşlukları.
Layout ise sayfaların nasıl dizildiğine karar verir: menü yanda mı üstte mi, sayfalar geniş mi dar mı, formlar bir
diyalogda mı, bir çekmecede mi yoksa kendi sayfalarında mı açılıyor. İkisi de isteğe bağlıdır; verilmezlerse panel
`ink` temasını ve yan menüyü kullanır.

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
		Theme: larakit.Theme{
			Preset: "ocean",
			Tokens: map[string]string{"primary": "#7c3aed"},
		},
		Layout: larakit.Layout{Nav: "top", Form: "drawer"},
	}
}
```

```rust
// src/admin.rs
use larakit::{Layout, Panel, Theme, Tokens};

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .theme(Theme {
            preset: "ocean".into(),
            tokens: Tokens::from([("primary".into(), "#7c3aed".into())]),
            ..Default::default()
        })
        .layout(Layout {
            nav: "top".into(),
            form: "drawer".into(),
            ..Default::default()
        })
}
```

Yeniden başlattıktan sonra panel mor butonlarla gök mavisi olur, menü üstte bir satıra dönüşür ve bir kaydın formu
tablonun yanından kayarak açılır.

<!-- rust -->
`Theme` ve `Layout` public alanları ve bir `Default`'u olan struct'lardır; `Tokens` ise bir `BTreeMap<String, String>`'dir.
<!-- /rust -->

## Tema

<!-- go -->
| Alan | Ne yapar |
|---|---|
| `Preset` | Başlangıç görünümü. Varsayılanı `ink` |
| `Mode` | `system` (varsayılan), `light` ya da `dark` |
| `Tokens` | Preset'i iki modda da geçersiz kılar |
| `Light` | Aydınlık modda preset'i ve `Tokens`'ı geçersiz kılar |
| `Dark` | Karanlık modda preset'i ve `Tokens`'ı geçersiz kılar |
<!-- /go -->
<!-- rust -->
| Alan | Ne yapar |
|---|---|
| `preset` | Başlangıç görünümü. Varsayılanı `ink` |
| `mode` | `system` (varsayılan), `light` ya da `dark` |
| `tokens` | Preset'i iki modda da geçersiz kılar |
| `light` | Aydınlık modda preset'i ve `tokens`'ı geçersiz kılar |
| `dark` | Karanlık modda preset'i ve `tokens`'ı geçersiz kılar |
<!-- /rust -->

Bilinmeyen bir preset, mod ya da token adı uygulamayı başlarken durdurur; böylece bir yazım hatası hemen ortaya çıkar.

### Preset'ler

Sekiz preset vardır. Her birinin aydınlık ve karanlık bir sürümü bulunur.

| Preset | Görünüm |
|---|---|
| `ink` | Varsayılan. Açık gri üzerinde siyaha yakın butonlar; karanlık modda yeşil butonlar |
| `petrol` | Camgöbeği |
| `cobalt` | Mavi |
| `savanna` | Sıcak griler üzerinde yanık turuncu |
| `ocean` | Gök mavisi; karanlık modda arduvaz üzerinde |
| `forest` | Daha yuvarlak köşelerle yeşil |
| `mono` | Kare köşelerle siyah beyaz |
| `contrast` | Yüksek kontrast: beyaz üzerinde siyah ve mavi butonlar; karanlık modda siyah üzerinde beyaz ve sarı butonlar |

`npx larakit theme list` bunları bütün token'larıyla listeler. [Canlı demoda](https://demo.larakit.com) deneyin.

Bir [plugin](../plugins/using.md) kendi preset'lerini getirebilir. Birini plugin'in id'si ve preset'in adıyla seçin,
örneğin <!-- go -->`Preset: "stars/night"`<!-- /go --><!-- rust -->`preset: "stars/night".into()`<!-- /rust -->.

### Karanlık mod

`system` modunda panel ziyaretçinin bilgisayarını izler; ziyaretçi de kullanıcı menüsünden (panelde kullanıcı menüsü
yoksa üst çubuktaki bir butonla) aydınlık, karanlık ya da sistem seçebilir. Sunucu bu seçimi bir yıl boyunca
`larakit_mode` çerezinde tutar. Aydınlık ya da karanlık bir panelin değil ziyaretçinin tercihi olduğundan, bütün
uygulama için tek bir çerezdir. Böylece sunucuda çizilen bir sayfa (bkz.
[Sunucu tarafında render](../deployment/overview.md#sunucu-tarafnda-render)) en baştan ziyaretçinin modundadır,
giriş sayfası da öyle.

`light` ya da `dark` modu herkes için sabitler ve seçenek menüden kalkar.

### Token'lar

Token'lar, bütün panelin çizildiği adlandırılmış değerlerdir. Sıra şöyledir: preset, sonra iki modun token'ları,
sonra tek bir modun token'ları. Sonuncusu kazanır.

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
		Theme: larakit.Theme{
			Preset: "ocean",
			Tokens: map[string]string{"primary": "#7c3aed", "radius": "0.25rem"},
			Dark:   map[string]string{"primary": "#a78bfa"},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Theme, Tokens};

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some()).theme(Theme {
        preset: "ocean".into(),
        tokens: Tokens::from([
            ("primary".into(), "#7c3aed".into()),
            ("radius".into(), "0.25rem".into()),
        ]),
        dark: Tokens::from([("primary".into(), "#a78bfa".into())]),
        ..Default::default()
    })
}
```

| Token | Neyi renklendirir ya da ayarlar |
|---|---|
| `bg` | Sayfanın arka planı |
| `surface`, `surface-2` | Kartlar, tablolar ve diyaloglar (`surface`) ile içe gömük alanlar (`surface-2`) |
| `text`, `muted` | Metin ve ipuçları gibi ikincil metin |
| `border`, `ring`, `shadow` | İnce kenarlıklar, odak halkası ve kartların altındaki gölge |
| `primary`, `on-primary` | Ana butonlar, aktif kontroller ve zildeki sayı ile bunların üzerindeki metin |
| `accent`, `on-accent` | Yumuşak vurgular: menüdeki geçerli öğe, badge'ler, seçili satırlar ve bunların üzerindeki metin |
| `info`, `success`, `warning`, `danger` | Badge'ler, mesajlar ve butonlar için durum renkleri |
| `sidebar-bg`, `sidebar-text`, `sidebar-border` | Yan menü |
| `topbar-bg`, `topbar-border` | Üst çubuk |
| `chart`, `chart-2`, `chart-3`, `chart-4` | Pano grafiklerinin dört serisi |
| `radius`, `btn-radius`, `input-radius`, `card-radius`, `badge-radius` | Köşeler: önce hepsi, sonra türe göre |
| `font`, `font-mono` | Panelin fontu ve kod için kullanılan font |
| `space` | Boşluklar için bir çarpan. `1` varsayılandır; `0.9` biraz daha sıkıdır |

Renkler herhangi bir CSS rengi alır, örneğin `#7c3aed` ya da `oklch(55% 0.2 290)`. `on-primary` olmadan `primary`
verirseniz panel, üzerinde daha iyi okunan siyah ya da beyaz metni kendisi seçer. `chart` olmadan `primary` verirseniz
grafikler de `primary`'yi izler. Dolu (`solid`) bir `info` ya da `success` butonunun metni de aynı şekilde siyah ya da
beyaz olur.

Sunucuda çizilen bir sayfa (bkz. [Sunucu tarafında render](../deployment/overview.md#sunucu-tarafnda-render)) en
baştan preset'in ve bu token'ların renklerindedir. Ziyaretçi sistemi izlerken sunucu modu bilemez; bu yüzden aydınlık ve
karanlıkta farklı olan bir renk ikisi için de yazılır ve tarayıcı sistemin moduna göre birini seçer. Birkaç şey,
sayfa göründükten bir an sonra, panelin script'ini bekler: ziyaretçi sistemi izlerken renk olmayıp iki modda farklı
olan bir token (örneğin karanlık modda farklı bir `radius`) ve yalnız bir modun verdiği bir token; bir de hex renk
olmayan bir `primary` üzerindeki siyah ya da beyaz metin.

Bir değer `;`, `{`, `}`, `<`, `>` ya da `url(` içeremez: böyle bir değer uygulamayı durdurur, böylece bir token tek
bir değerden fazla CSS taşıyamaz.

Token listesi protokolün bir parçasıdır: <!-- go -->`larakit.TokenNames`<!-- /go --><!-- rust -->`larakit::TOKENS`<!-- /rust --> ve
[`protocol/theme.json`](../../protocol/theme.json).

### Fontlar

`font` token'ı bütün panelin fontunu belirler. Çoğu bilgisayarda kurulu olan bir font, örneğin `Georgia, serif`,
başka bir şey gerektirmez. Bir web fontu için `@font-face` tanımını (ya da fontun kendi CSS'ini)
[stil dosyanıza](#kendi-cssiniz) ekleyin ki Vite onu panelle birlikte build etsin, sonra `font` içinde adını verin.
Panele bir Content Security Policy verirseniz başka bir siteden gelen fonta orada yer açmanız gerekir:
[Content Security Policy](../configuration/panel.md#content-security-policy) bölümüne bakın.

## Token'lardan oluşan bir stil dosyası

Temayı sunucu kodunda değil de CSS'te tutmak için bir preset'ten tohumlanmış bir stil dosyası yayımlayın:

```bash
npx larakit theme publish ocean
```

Bu komut `resources/css/larakit-theme.css` dosyasını yazar ve onu `resources/css/app.css` içinde, Larakit'in kendi
temasından sonra import eder:

```css
@import 'tailwindcss';
@import '@larakit/react/theme.css';
@import './larakit-theme.css';

@source '../js';
@source '../../node_modules/@larakit/react/src';
```

Dosya her token'ı `--lk-` ve token'ın adından oluşan bir CSS değişkeni olarak; aydınlık mod için `:root` içinde,
karanlık mod için `:root[data-lk-mode="dark"]` içinde tanımlar. Karanlık token'lar iki kez daha yer alır: panelin kök
öğesinin adlandırdığı mod (`data-lk-theme`) için ve karanlık moddaki bir sistem için. Bunlar yalnızca panelin script'i
`data-lk-mode`'u ayarlayana kadar geçerlidir; böylece sunucunun çizdiği bir sayfa bir anlığına aydınlık görünmez. Üçünü
birlikte değiştirin:

```css
:root {
  --lk-primary: #0369a1;
  --lk-radius: 0.5rem;
}

:root[data-lk-mode="dark"], :root:not([data-lk-mode]):has(.larakit[data-lk-theme="dark"]) {
  --lk-primary: #38bdf8;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-lk-mode]):has(.larakit:not([data-lk-theme="light"])) {
    --lk-primary: #38bdf8;
  }
}
```

Değerleri değiştirin; dev sunucusu çalışırken Vite onları hemen gösterir. Preset adı verilmezse `ink`'ten başlar;
`--out` başka bir dosyaya yazar, `--force` da var olan dosyanın üzerine yazar.

## Kendi CSS'iniz

Token'ların ulaşamadığı her şey için `resources/css/app.css` içinde, Larakit'inkinden sonra kendi CSS dosyanızı import
edin:

```css
@import './panel.css';
```

Uygulamanızın Vite'ı onu geri kalanla birlikte build eder; sunucuda çizilen sayfalarda da bulunur. Larakit'in kendi
kuralları `@layer base` ve `@layer components` içindedir; bu yüzden sizin kurallarınız `!important` olmadan kazanır.

Panelin parçalarının sabit bir `data-lk` attribute'u vardır, bazılarında `nav-item`, `main`, `cell`, `field` ve
`widget` gibi bir `data-name` de bulunur. İkisi de public'tir; Larakit'in içi değişse de CSS'iniz çalışmaya devam eder:

```css
/* Başlık sütunu, biraz daha geniş ve kalın. */
[data-lk="cell"][data-name="title"] { min-width: 16rem; font-weight: 600; }

/* Menüdeki yazılar ekranı, ana renkte. */
[data-lk="nav-item"][data-name="posts"] { color: var(--lk-primary); }
```

Diğer parçalar arasında `nav`, `topbar`, `brand`, `table`, `row`, `form`, `section`, `tabs`, `dashboard`, `stat` ve
`empty` vardır. Geri kalanını tarayıcının inspector'ı gösterir.

Bir parçanın yalnızca görünüşünü değil, ne çizdiğini değiştirmek için ona kendi bileşeninizi verin:
[Layout parçaları](layout-parts.md) sayfasına bakın.

## Layout

<!-- go -->
| Alan | Değerler | Ne yapar |
|---|---|---|
| `Nav` | `side` (varsayılan), `top` | Menü yanda ya da üstte bir satır olarak |
| `Topbar` | `on` (varsayılan), `off` | Üst çubuk olmadan kullanıcı menüsü, zil ve diğer butonlar yan menünün altında durur |
| `Width` | `full` (varsayılan), `narrow` | Sayfalar pencere kadar geniş ya da daha dar ve ortalanmış |
| `Form` | `dialog` (varsayılan), `drawer`, `page` | [Formlar nerede açılır](#formlar-nerede-alr) |
| `Groups` | `fixed` (varsayılan), `collapsible` | Menü gruplarının katlanıp katlanmadığı. [Navigasyon](../configuration/navigation.md#katlanabilen-gruplar) sayfasına bakın |
| `LoadingDelay` | Milisaniye, varsayılan `150` | Yükleme yer tutucusu görünmeden önce ne kadar bekleneceği. Daha hızlı gelen bir cevap hiçbir şey göstermez. Negatif değer `0` sayılır |
<!-- /go -->
<!-- rust -->
| Alan | Değerler | Ne yapar |
|---|---|---|
| `nav` | `side` (varsayılan), `top` | Menü yanda ya da üstte bir satır olarak |
| `topbar` | `on` (varsayılan), `off` | Üst çubuk olmadan kullanıcı menüsü, zil ve diğer butonlar yan menünün altında durur |
| `width` | `full` (varsayılan), `narrow` | Sayfalar pencere kadar geniş ya da daha dar ve ortalanmış |
| `form` | `dialog` (varsayılan), `drawer`, `page` | [Formlar nerede açılır](#formlar-nerede-alr) |
| `groups` | `fixed` (varsayılan), `collapsible` | Menü gruplarının katlanıp katlanmadığı. [Navigasyon](../configuration/navigation.md#katlanabilen-gruplar) sayfasına bakın |
| `loading_delay` | Milisaniye, varsayılan `150` | Yükleme yer tutucusu görünmeden önce ne kadar bekleneceği. Daha hızlı gelen bir cevap hiçbir şey göstermez |
<!-- /rust -->

Bilinmeyen bir değer uygulamayı durdurur.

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
		Layout: larakit.Layout{
			Nav:    "side",
			Topbar: "off",
			Width:  "narrow",
			Form:   "page",
			Groups: "collapsible",
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Layout, Panel};

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some()).layout(Layout {
        nav: "side".into(),
        topbar: "off".into(),
        width: "narrow".into(),
        form: "page".into(),
        groups: "collapsible".into(),
        ..Default::default()
    })
}
```

### Formlar nerede açılır

- `dialog` formu sayfanın ortasında, tablonun üzerinde açar.
- `drawer` formu sayfanın yanında açar; tablo görünür kalır.
- `page` her kayda paylaşılabilir adresleri olan kendi sayfalarını verir: oluşturmak için `/admin/posts/create`,
  görüntülemek için `/admin/posts/7`, düzenlemek için `/admin/posts/7/edit`. Yeni bir kayıt, kaydedildikten sonra
  düzenleme için açılır.

Her durumda, birinin değiştirdiği bir form kapanmadan önce sorar ve aynı kaydı düzenleyen iki kişi asla birbirinin
üzerine yazmaz. Geri kalanı [Formlar](../forms/overview.md) sayfasında.
