---
title: Yerelleştirme
description: Paneli 64 dilden birinde, dil gerektiriyorsa sağdan sola gösterin ve metinlerinden istediğinizi değiştirin.
---

# Yerelleştirme

Panel 64 dil konuşur. Larakit'in kendi yazdığı her şey seçilen dili izler: menü, butonlar, tablolar, filtreler,
formlar, tarihler, sayılar ve sunucunun kendi mesajları. Bütün panel için bir dil ya da her ziyaretçi için ayrı bir dil
seçin, beğenmediğiniz her metni değiştirin.

Burada panel Türkçe:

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
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Locale: "tr",
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).locale("tr")
}
```

Paneli açın: menüde pano için "Panel", bir tablonun butonunda "Yeni" yazar; tarihler ve sayılar Türkçe usulüyle
yazılır. Tarayıcıya yalnızca seçilen dilin metinleri gönderilir.

Ekranlarınızın, sütunlarınızın ve aksiyonlarınızın etiketleri gibi kendi yazdıklarınız, yazdığınız gibi gösterilir.
Larakit'in bir anahtardan yaptığı bir etiket, örneğin `published_at` sütunu için "Published at", uygulamanız ona bir
metin verdiğinde ziyaretçinin dilinde gösterilir: bkz. [Anahtardan yapılan etiketler](#anahtardan-yaplan-etiketler).

## Sağdan sola

Arapça (`ar`), Orta Kürtçe (`ckb`), Farsça (`fa`), İbranice (`he`) ve Urduca (`ur`) sağdan sola yazılır. Bunlardan
biriyle bütün panel aynalanır: menü sağdadır; metinler, tablolar ve formlar sağdan sola akar. Açmanız gereken bir şey
yoktur.

## Her ziyaretçi için bir dil

Dili her istekte seçmek için, örneğin ziyaretçinin tarayıcısından ya da hesabındaki bir ayardan, panele bir dil kodu
döndüren bir fonksiyon verin. Burada tarayıcının ilk dili kullanılıyor:

```go
// admin/admin.go
package admin

import (
	"strings"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Locale: "en",
		LocaleOf: func(r *web.Request) string {
			first, _, _ := strings.Cut(r.Header.Get("Accept-Language"), ",")
			return first
		},
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .locale("en")
        .locale_by(|request| {
            let header = request.header("accept-language").unwrap_or_default();
            header.split(',').next().unwrap_or_default().to_owned()
        })
}
```

`tr-TR,tr;q=0.9,en;q=0.8` isteyen bir tarayıcı Türkçe, `de-DE` isteyen ise Almanca alır.

- Kodlar esnek okunur: `pt-br`, `pt_BR` ve `PT-BR` hepsi Brezilya Portekizcesidir; Larakit'te olmayan bir bölge,
  örneğin `tr-TR` ya da `en-US`, dilin kendisine, yani `tr` ya da `en`'e düşer.
- Boş bir cevap panelin kendi dilini kullanır.
- Larakit'in bilmediği bir dil İngilizce gösterilir.
- Panelin kendi dili Larakit'in bildiği ya da sizin [eklediğiniz](#kendi-diliniz) bir dil olmalıdır: bilinmeyen bir dil
  uygulamayı başlarken durdurur.

## Metinleri değiştirmek

Her metnin bir anahtarı vardır; örneğin "Dashboard" için `nav.dashboard`, "New" için `table.new`. Bazılarını
değiştirmek için dili uygulamanıza yayımlayın:

```bash
npx larakit lang publish en
```

Bu komut Larakit'in İngilizce metinlerini `lang/vendor/larakit/en.json` dosyasına kopyalar. İstediğinizi değiştirin,
gerisini silin: dosyada olmayanı Larakit kendi metinlerinden alır. Yalnızca değiştirdiğiniz metinleri içeren bir dosya
yeterlidir:

```json
{
  "nav.dashboard": "Overview",
  "table.new": "Add"
}
```

Panel, klasör varsa `lang/vendor/larakit` klasörünü kendiliğinden okur. Değişen bir dosya bir sonraki istekte yeniden
okunur; değişikliği uygulamayı yeniden başlatmadan, sayfayı yenileyerek görürsünüz.

Komutun diğer kullanımları:

```bash
# Bütün diller; sağdan sola yazılanlar * ile işaretli
npx larakit lang list

# Birden fazla dil bir arada
npx larakit lang publish tr ar

# 64 dilin tamamı, başka bir klasöre
npx larakit lang publish --all --dir resources/lang/larakit
```

<!-- go -->
`lang/vendor/larakit` dışındaki bir klasörün adı `LangDir` ile verilmelidir. `LangDir: "-"` klasörü kapatır.
<!-- /go -->
<!-- rust -->
`lang/vendor/larakit` dışındaki bir klasörün adı `.lang_dir(dir)` ile verilmelidir. `.no_lang_dir()` klasörü kapatır.
<!-- /rust -->

`server.` ve `roles.` ile başlayan anahtarlar, "This is not a date." ya da "Someone else changed this record." gibi
sunucunun kendi mesajları ve Roller ekranının metinleridir. Bunlar da aynı şekilde değişir.

### Koddaki metinler

Birkaç metin, tek bir dil için dosya olmadan kodda da değiştirilebilir:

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
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Translations: map[string]map[string]string{
			"en": {"nav.dashboard": "Overview", "table.new": "Add"},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .translations("en", [("nav.dashboard", "Overview"), ("table.new", "Add")])
}
```

### Anahtardan yapılan etiketler

Kendi etiketi olmayan, [anahtardan yapılan bir sütunun](../tables/columns/overview.md#modelden-yaplan-stunlar)
etiketi İngilizce yapılır: `published_at` "Published at", `user.name` ise "User name" olur. Panel her ziyaretçi için
`labels.` ile başlayıp anahtarın yazıldığı gibi devam eden metni arar, örneğin `labels.published_at` ya da
`labels.user.name`, ve varsa onu gösterir; yoksa İngilizce etiket gösterilir. Etiket tabloda, CSV dışa aktarımının
başlık satırında ve bir pano listesinin başlıklarında kullanılır.
Anahtarından yapılan bir [form alanının](../forms/fields/overview.md) ya da [bilgi listesi girdisinin](../infolists/entries.md)
etiketi de aynı şekilde çalışır; bir repeater'ın içinde, bir eylemin formunda ve bir repeater'ın satırlarının doğrulama
hatalarında da.

Larakit'in kendi dosyalarında `labels.` metinleri yoktur: bunlar uygulamanızındır; ya
`lang/vendor/larakit/tr.json` gibi kendi dosyanızda

```json
{
  "labels.published_at": "Yayın tarihi",
  "labels.user.name": "Yazar"
}
```

ya da kodda:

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
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Translations: map[string]map[string]string{
			"tr": {"labels.published_at": "Yayın tarihi", "labels.user.name": "Yazar"},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).translations(
        "tr",
        [
            ("labels.published_at", "Yayın tarihi"),
            ("labels.user.name", "Yazar"),
        ],
    )
}
```

Kendi yazdığınız bir etiket, örneğin <!-- go -->`.Label("Published")`<!-- /go --><!-- rust -->`.label("Published")`<!-- /rust -->, her dilde yazdığınız gibi gösterilir ve `labels.` metni kullanılmaz.

## Kendi diliniz

Larakit'te olmayan bir dil, aynı klasördeki kendi dosyanızdır; örneğin Esperanto için `lang/vendor/larakit/eo.json`.
Dosyada olmayan anahtarlar İngilizce gösterilir. `"_dir"` dilin hangi yönde yazıldığını söyler: `"ltr"` (varsayılan)
ya da `"rtl"`:

```json
{
  "_dir": "ltr",
  "nav.dashboard": "Panelo",
  "form.save": "Konservi"
}
```

Sonra panel onu kullanabilir: <!-- go -->`Locale: "eo"`<!-- /go --><!-- rust -->`.locale("eo")`<!-- /rust --> ya da
her ziyaretçi için çalışan fonksiyondan dönen `eo`.

## Metinler nereden gelir

Aynı anahtar birden fazla yerde varsa sonuncusu kazanır:

<!-- go -->
1. Larakit'in İngilizcesi.
2. Larakit'in seçilen dildeki metinleri.
3. `LangFS`: uygulamaya gömülü dosyalar; `<locale>.json` ya da `vendor/larakit/<locale>.json` içeren bir `fs.FS`.
4. `LangDir`: diskteki klasör; başka bir ad vermedikçe `lang/vendor/larakit`.
5. `Translations`: dile göre koddaki metinler.
6. `TranslationsOf`: her istek için metin veren bir fonksiyon; örneğin veritabanınızdan.
<!-- /go -->
<!-- rust -->
1. Larakit'in İngilizcesi.
2. Larakit'in seçilen dildeki metinleri.
3. `.lang_fs(...)`: uygulamaya gömülü, `<locale>.json` ya da `vendor/larakit/<locale>.json` içeren dosyalar.
4. `.lang_dir(dir)`: diskteki klasör; başka bir ad vermedikçe `lang/vendor/larakit`.
5. `.translations(locale, entries)`: dile göre koddaki metinler.
6. `.translations_by(...)`: her istek için metin veren bir fonksiyon; örneğin veritabanınızdan.
<!-- /rust -->

## 64 dil

| Kod | Kod | Kod | Kod |
|---|---|---|---|
| `am` | `ar` (sağdan sola) | `az` | `bg` |
| `bn` | `bs` | `ca` | `ckb` (sağdan sola) |
| `cs` | `da` | `de` | `el` |
| `en` | `es` | `et` | `eu` |
| `fa` (sağdan sola) | `fi` | `fil` | `fr` |
| `he` (sağdan sola) | `hi` | `hr` | `hu` |
| `hy` | `id` | `it` | `ja` |
| `ka` | `km` | `ko` | `ku` |
| `lt` | `lus` | `lv` | `mk` |
| `mn` | `ms` | `my` | `nb` |
| `ne` | `nl` | `pl` | `pt` |
| `pt_BR` | `ro` | `ru` | `sk` |
| `sl` | `sq` | `sr_Cyrl` | `sr_Latn` |
| `sv` | `sw` | `tg` | `th` |
| `tr` | `uk` | `ur` (sağdan sola) | `uz` |
| `vi` | `zh_CN` | `zh_HK` | `zh_TW` |

Liste <!-- go -->`larakit.Locales`<!-- /go --><!-- rust -->`larakit::LOCALES`<!-- /rust --> içindedir.
