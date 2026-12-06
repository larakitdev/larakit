---
title: Plugin'ler
description: Panelinize bir plugin ekleyin, bir manifest, sunucu kodu ve bir ui klasörüyle kendinizinkini yapın, test edin ve yayımlayın.
---

# Plugin'ler

Bir plugin, panele Larakit'te olmayan şeyleri getirir: puanı yıldız olarak gösteren bir sütun, renk seçen bir
alan, bir pano widget'ı, kendine ait bir sayfa, üst çubukta bir buton, bir render hook'ta bir bileşen, bir layout
parçasının kendi çizimi, bir görünüm ya da kendine ait istekler. Bu tür şeyleri uygulamalar arasında paylaşmak için
plugin kullanın. Tek bir uygulama için kendi [bileşenleriniz](panel/parts.md) yeterlidir.

## Bir plugin ekleyin

<!-- go -->
Bir plugin bir Go modülüdür. CLI ile, modül yolu, bir git URL'si ya da bilgisayarınızdaki bir klasörle ekleyin:

```bash
npx larakit plugin add github.com/larakitdev/larakit/plugins/stars
```
<!-- /go -->
<!-- rust -->
Bir plugin bir crate'tir. CLI ile, crates.io'daki adı, bir git URL'si ya da bilgisayarınızdaki bir klasörle ekleyin.
Stars, Larakit deposunun bir klasöründedir; bu yüzden git URL'si deponunki ve ardından klasördür:

```bash
npx larakit plugin add https://github.com/larakitdev/larakit/plugins/stars
```
<!-- /rust -->

Bu komut Larakit'in örnek plugin'i Stars'ı ekler ve:

<!-- go -->
1. onu `go get` ile indirir,
<!-- /go -->
<!-- rust -->
1. onu `cargo add` ile indirir,
<!-- /rust -->
2. `ui` klasörünü, yanında `larakit.json` ile birlikte `resources/js/larakit/plugins/stars` altına kopyalar,
3. onu `resources/js/app.tsx` içinde import eder ve `larakit({ plugins })`'a verir,
4. onu panele <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust --> içinde ekler ya da
   plugin sizden argüman bekliyorsa eklenecek satırı yazdırır,
5. uygulamada bir linter ve formatter varsa `resources/js/larakit/plugins`'i onların dışında tutar,
6. doctor'ı çalıştırır.

Bir adım başarısız olursa bütün değişiklikler geri alınır. `--force`, `resources/js/larakit/plugins/stars`'taki bu
plugin'in kopyası olmayan bir klasörün yerine geçer.

`app.tsx` içinde plugin'in `ui`'ı import edilir ve `larakit()`'e verilir:

```tsx
import stars from './larakit/plugins/stars';

larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });
```

Stars, widget'ının ve sayfasının gösterdiği ortalama puana ihtiyaç duyar; bu yüzden `plugin add` panel için satırı
yazdırır ve onu siz eklersiniz:

<!-- go -->
```go fragment
// admin/admin.go: import'lara "context" ve "github.com/larakitdev/larakit/plugins/stars";
// panelin içine:
Plugins: []*larakit.Plugin{
	stars.Plugin(func(ctx context.Context) (float64, error) { return 4.2, nil }),
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
// src/admin.rs, panelin üzerinde:
.plugin(larakit_stars::plugin(|| async { Ok(4.2) }))
```
<!-- /rust -->

Gerçek bir uygulama ortalamayı orada kendi veritabanından hesaplar.

### Getirdiklerini kullanın

Bazı şeyler panele kendiliğinden katılır: plugin'in widget'ları panoya, sayfaları menüye, üst çubuk butonları üst
çubuğa gider ve çizdiği parçalar Larakit'inkilerin yerine geçer. Sütunları ve alanları ise kendi ekranlarınızda,
plugin'in id'si ve bileşenin adıyla, `stars/stars` olarak kullanırsınız:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts, puanları yıldız olarak gösterilen yazıların listesidir.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{Resource, custom, text};
use serde_json::json;

use crate::models::Post;

/// Puanları yıldız olarak gösterilen yazıların listesi.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query).columns([
        text("title", "Title", |p: &Post| p.title.clone()),
        custom("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(json!({ "max": 5 })),
    ])
}
```

Bir alan da bir formda aynı şekilde çalışır:

<!-- go -->
```go fragment
larakit.CustomField("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
```
<!-- /go -->
<!-- rust -->
```rust fragment
custom_field("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(json!({ "max": 5 })),
```
<!-- /rust -->

Verdiğiniz ayarlar plugin'in bileşenine `props` olarak ulaşır: burada kaç yıldız olduğu.

Yeniden başlattıktan sonra, Vite dev server çalışırken, yazı listesi her puanı ★★★★☆ olarak gösterir; panoda bir
"Average rating" widget'ı, menüde `/admin/stars/ratings` adresinde bir "Ratings" sayfası, üst çubukta da onu açan
bir yıldız butonu olur. Satırı olmayan bir tablo ise metninin üstünde bir yıldız gösterir.

Bir plugin'in bileşenleri yalnızca o plugin'e sahip bir panelde çizilir. Sunucuda çalışan ama `larakit({ plugins })`'a
verilmemiş bir plugin, sayfasında bir not gösterir; tarayıcının konsolu da ne yapılacağını söyler.

### Bir plugin'i güncelleyin

```bash
npx larakit plugin update stars
```

Bu komut en yeni sürümü (ya da `--version`'ın belirttiğini) indirir, `ui`'ı değiştiği yerlerde yeniden kopyalar ve
eski ile yeni sürümü yazdırır. Id verilmezse `ui`'ı olan her plugin'i günceller. Elle değiştirdiğiniz bir kopya bir
uyarıyla korunur; `--force` yeni sürümü onun üzerine kopyalar.

`resources/js/larakit/plugins` içindeki kopya uygulamanızın bir parçasıdır: onu commit edin. Bir güncelleme kopyanın
yerine geçeceği için kopyayı değil plugin'in kendisini değiştirin.

### Plugin'leri kontrol edin

```bash
npx larakit doctor
```

`ui`'ı olan her plugin için doctor şunlardan birini söyler:

| Doctor'ın söylediği | Ne yapılmalı |
|---|---|
| The ui of the plugin is copied and imported. | Hiçbir şey |
| The plugin Stars has no copy of its ui at `resources/js/larakit/plugins/stars` | `npx larakit plugin update stars` |
| `…/stars/larakit.json` is not the plugin Stars's | `npx larakit plugin update stars --force` |
| The copy of the plugin Stars's ui at `…` is version 0.0.9, the plugin is 0.1.0 | `npx larakit plugin update stars` |
| No file in resources/js imports `./larakit/plugins/stars` | `app.tsx` içinde import edin ve `larakit({ plugins })`'a verin |

Doctor, kopyalanan `larakit.json`'daki sürümü plugin'inkiyle karşılaştırır. Elle değiştirilmiş bir kopyayı ya da
yeni bir sürüm olmadan değiştirilmiş bir `ui`'ı göremez.

## Plugin nedir

Bir plugin tek bir dizindir; genellikle kendi git deposudur:

<!-- go -->
```text
larakit-stars/
├── larakit.json     the manifest: its id, version and the names of its components
├── go.mod
├── stars.go         the server part: widgets, pages, looks and routes
├── stars_test.go
└── ui/              the browser part, which applications copy
    ├── index.tsx
    └── stars.css
```
<!-- /go -->
<!-- rust -->
```text
larakit-stars/
├── larakit.json     the manifest: its id, version and the names of its components
├── Cargo.toml
├── src/lib.rs       the server part and its test: widgets, pages, looks and routes
└── ui/              the browser part, which applications copy
    ├── index.tsx
    └── stars.css
```
<!-- /rust -->

Bir plugin, sunucu tarafı iki kez yazılarak ve tek bir `ui` klasörüyle, iki sürümü de aynı dizinden sunabilir.
npm'e hiçbir şey gitmez: kopyalanan `ui`'ı uygulamanın Vite'ı, frontend'in geri kalanıyla birlikte, TypeScript, hot
reload ve sunucu tarafında render ile build eder.

Plugin sıradan bir koddur. Sunucuda uygulamanızın yapabildiği her şeyi, tarayıcıda da ziyaretçinin yapabildiği her
şeyi yapabilir. Yalnızca güvendiğiniz plugin'leri ekleyin. Manifest'teki `permissions` insanlara ne yaptığını söyler;
onu sınırlamaz.

## Bir plugin yapın

```bash
npx larakit plugin new acme-rating
```

Bu komut, her türden çalışan bir örnekle `larakit-acme-rating` dizinini oluşturur: bir `acme-rating/color` sütunu
ve alanı, bir widget, bir sayfa ve bir route. Id küçük harflerden, rakamlardan ve tirelerden oluşur ve bir harfle
başlar.

<!-- go -->
| Seçenek | Ne yapar |
|---|---|
| `--module github.com/you/larakit-acme-rating` | Modül yolu. Varsayılan `example.com/larakit-<id>`'dir |
| `--local path` | Yayımlanmış paketler yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |

| Dosya | Ne olduğu |
|---|---|
| `larakit.json` | Manifest |
| `ui/index.tsx`, `ui/acme-rating.css` | Tarayıcı tarafı |
| `package.json`, `tsconfig.json` | TypeScript ve `@larakit/react`; yalnızca `plugin test` `ui`'ın tiplerini kontrol edebilsin diye |
| `go.mod`, `plugin.go`, `plugin_test.go` | Sunucu tarafı. Paket adı `lk` ve tiresiz id'dir: `lkacmerating` |
| `README.md` | Plugin'in bir panele nasıl ekleneceği |

Ardından yeni dizinde:

```bash
go mod tidy
npm install
npx larakit plugin test
```
<!-- /go -->
<!-- rust -->
| Seçenek | Ne yapar |
|---|---|
| `--local path` | Yayımlanmış paketler yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |

| Dosya | Ne olduğu |
|---|---|
| `larakit.json` | Manifest |
| `ui/index.tsx`, `ui/acme-rating.css` | Tarayıcı tarafı |
| `package.json`, `tsconfig.json` | TypeScript ve `@larakit/react`; yalnızca `plugin test` `ui`'ın tiplerini kontrol edebilsin diye |
| `Cargo.toml`, `src/lib.rs` | Sunucu tarafı; testiyle birlikte `larakit_acme_rating` crate'i |
| `README.md` | Plugin'in bir panele nasıl ekleneceği |

Ardından yeni dizinde:

```bash
npm install
npx larakit plugin test
```
<!-- /rust -->

Yazarken bir uygulamada denemek için onu klasöründen ekleyin:

```bash
npx larakit plugin add ../larakit-acme-rating
```

`ui`'da bir değişiklikten sonra yeniden kopyalamak için uygulamada `npx larakit plugin update acme-rating` çalıştırın.

## Manifest

`larakit.json`, [`protocol/plugin.schema.json`](../protocol/plugin.schema.json)'a uyarak plugin'i tanımlar.
Stars'ınki şöyledir:

```json
{
  "id": "stars",
  "name": "Stars",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["go", "rust"],
  "ui": "ui",
  "columns": ["stars"],
  "fields": ["stars"],
  "widgets": ["average"],
  "pages": ["ratings"],
  "bars": ["ratings"],
  "replaces": ["empty"],
  "permissions": ["Reads the ratings of posts"]
}
```

| Anahtar | Ne olduğu |
|---|---|
| `id` | Küçük harfler, rakamlar ve tireler. Plugin'in getirdiklerinin adları onunla başlar: `stars/stars`, `stars/average`, `stars/night` |
| `name`, `version` | Zorunlu metin. Her sürümde `version`'ı artırın: doctor onu uygulamadaki kopyayla karşılaştırır |
| `protocol` | `1` |
| `languages` | `go`, `rust` ya da ikisi. Başka bir dildeki uygulama plugin'i reddeder |
| `ui` | `larakit.json`'ın yanında, tarayıcı tarafını içeren klasör; örneğin `ui`. Plugin'in çizdiği her şey için gerekir |
| `columns`, `fields`, `widgets`, `pages`, `bars` | Bileşenlerinin adları |
| `hooks` | İçine çizdiği [render hook'lar](panel/hooks.md#render-hooklar); örneğin `topbar.after-search` |
| `replaces` | Çizdiği [layout parçaları](panel/parts.md): `brand` ve `error` dışında her parça |
| `permissions` | İnsanlar için, plugin'in ne yaptığını anlatan metin |

Panel her plugin'i uygulama başlarken kontrol eder. Okuyamadığı bir manifest, `larakit.json`'ın altında bir klasör
olmayan bir `ui`, başka bir protokol, `ui`'ı olmayan bileşenler ya da hook'lar, bilinmeyen bir hook ya da parça veya
sunucu tarafında `pages`'in listelemediği bir sayfa, neyin yanlış olduğunu söyleyen bir mesajla uygulamayı durdurur.
Birkaç plugin aynı parçayı değiştirebilir.

## Tarayıcı tarafı

`ui/index.tsx`, `@larakit/react`'ten `definePlugin({...})` döndüren bir fonksiyonu export eder. İçindeki adlar
`larakit.json`'dakilerdir: `stars` sütunu `columns.stars`'tır. Bir sütun, bir alan, bir widget, bir sayfa, bir üst
çubuk butonu ve `empty` parçasını çizen Stars'ınki şöyledir:

```tsx
// The browser part of Larakit's example plugin. The application copies this folder to
// resources/js/larakit/plugins/stars, with the plugin's larakit.json beside it, and passes it to larakit() in
// resources/js/app.tsx:
//
//   import stars from './larakit/plugins/stars';
//   larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });
//
// The names are the ones in larakit.json: a column "stars" is used as stars/stars by the server.
import { useState } from 'react';
import {
  definePlugin, pluginApi, useLarakit,
  type EmptyProps, type PluginBarProps, type PluginColumnProps, type PluginFieldProps, type PluginPageProps,
  type PluginWidgetProps,
} from '@larakit/react';
import './stars.css';

const api = pluginApi('stars');

/** ★★★☆☆ for 3 of 5. */
const shown = (n: number, max: number) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
/** A whole number of stars between 0 and max. */
const count = (value: unknown, max: number) => Math.min(max, Math.max(0, Math.round(Number(value) || 0)));
const most = (props: Record<string, unknown>) => (typeof props.max === 'number' ? props.max : 5);

/** The cell of a stars/stars column: `.props({"max": 5})` on the column sets how many. */
function Column({ value, props }: PluginColumnProps) {
  const max = most(props), n = count(value, max);
  return <span className="stars" role="img" aria-label={`${n} / ${max}`}>{shown(n, max)}</span>;
}

/** The input of a stars/stars field. */
function Field({ id, value, onChange, invalid, describedBy, props }: PluginFieldProps) {
  const max = most(props), n = count(value, max);
  return (
    <div className="stars-field">
      <input id={id} className="stars" type="range" min={0} max={max} step={1} value={n} aria-invalid={invalid}
        aria-describedby={describedBy} aria-valuetext={`${n} / ${max}`} onChange={(e) => onChange(e.target.value)} />
      <output htmlFor={id} aria-hidden><span className="stars">{shown(n, max)}</span> {n} / {max}</output>
    </div>
  );
}

/** The average, as the stars/average widget and the page show it. */
function Average({ data }: PluginWidgetProps) {
  const max = Number(data.max) || 5, average = Number(data.average) || 0;
  return <p className="stars stars-big">{shown(count(average, max), max)} <span>{average.toFixed(1)}</span></p>;
}

/** /{panel}/stars/ratings, and /{panel}/stars/ratings/about below it. */
function Ratings({ data, path, href, reload }: PluginPageProps) {
  const [answer, setAnswer] = useState('');
  if (path === 'about') {
    return (
      <div className="surface stars-page">
        <button type="button" className="btn" onClick={() => api('/about').then((r) => setAnswer(`Plugin: ${(r as { name: string }).name}`), (e: Error) => setAnswer(e.message))}>Who am I?</button>
        <a href={href()}>Back</a>
        <p role="status">{answer}</p>
      </div>
    );
  }
  return (
    <div className="surface stars-page">
      <Average data={data} />
      <button type="button" className="btn" onClick={reload}>Reload</button>
      <button type="button" className="btn" onClick={() => api('/thanks', { method: 'POST', body: { stars: 5 } }).then((r) => setAnswer((r as { message: string }).message), (e: Error) => setAnswer(e.message))}>Say thanks</button>
      <a href={href('about')}>About</a>
      <p role="status">{answer}</p>
    </div>
  );
}

/** A button in the topbar that opens the page. */
function Bar({ place }: PluginBarProps) {
  const { path } = useLarakit();
  return <a className="tool stars-bar" data-place={place} href={`${path}/stars/ratings`} title="Ratings" aria-label="Ratings"><span aria-hidden>★</span></a>;
}

/** A table without rows: Larakit's text, under a star. */
function Empty(props: EmptyProps) {
  return <div className="stars-empty" data-plugin="stars"><span aria-hidden>☆</span><props.Default {...props} /></div>;
}

/** The plugin, for larakit({ plugins: [stars()] }). */
export default function stars() {
  return definePlugin({
    id: 'stars',
    columns: { stars: Column },
    fields: { stars: Field },
    widgets: { average: Average },
    pages: { ratings: Ratings },
    bars: { ratings: Bar },
    parts: { empty: Empty },
  });
}
```

Klasör `react`, `@inertiajs/react`, `@larakit/react`, `@larakit/core` ve kendi dosyalarını import edebilir: bir
uygulamada onun için başka bir şey yoktur. Kendi CSS'ini de import edebilir; onu da uygulamanın Vite'ı build eder.
Kuralları `.larakit` altına alın, böylece uygulamanın diğer sayfaları olduğu gibi kalır:

```css
.larakit .stars { color: var(--lk-primary); letter-spacing: 0.1em; }
```

| `definePlugin` anahtarı | Her bileşenin aldığı | Tip |
|---|---|---|
| `columns` | `value`, `row` ve sütunun verdiği ayarlar olan `props`. Tablolarda ve liste widget'larında | `PluginColumnProps` |
| `fields` | `id`, `value`, `onChange(value)`, `invalid`, `describedBy` ve `props`. Değerler metindir. Etiketi, yardım metnini ve hatayı Larakit çizer | `PluginFieldProps` |
| `widgets` | `data`, widget'ın sunucu tarafının yüklediği | `PluginWidgetProps` |
| `pages` | `data`, `path`, `href(path)` ve `reload()` (bkz. [Sayfalar](#sayfalar)) | `PluginPageProps` |
| `bars` | `place`: `topbar` ya da panelin üst çubuğu yoksa `side`. `tool` sınıfı onu oradaki diğer butonlara benzetir | `PluginBarProps` |
| `hooks` | `hook`, `screen` ve üst çubukta `place` (bkz. [Render hook'lar](panel/hooks.md#bir-pluginden-gelen-bileenler)) | `PluginHookProps` |
| `parts` | Parçanın kendi props'u ve `Default` | parçanın tipi; örneğin `EmptyProps` |

`pluginApi(id)`, plugin'in kendi [route'larından](#routelar) birine CSRF token'ıyla soran bir fonksiyon döndürür;
örneğin `api('/thanks', { method: 'POST', body: { stars: 5 } })`. Yanıtın JSON'unu döndürür, `status`, `message` ve
`errors` ile başarısız olur ve plugin'in route'larının dışına çıkan bir yolu reddeder.

Bir bar, hook ya da parça yalnızca `larakit.json` onu listelediğinde çizilir. Bir plugin'in bileşeni bozulduğunda
çevresindeki sayfa yerinde kalır: bir parça altındaki çizime geri döner.

### Bir parçayı değiştirin

Bir plugin, `larakit.json`'daki `replaces` bir layout parçasını listelediğinde ve `ui`'daki `parts` bir bileşen
verdiğinde o parçayı çizer; Stars'ın `empty` ile yaptığı gibi. Bileşen, uygulamanın o parça için kendi bileşeninin
aldığı props'un aynısını ve değiştirdiği çizim olan `Default`'u alır; böylece onu sarmalayabilir.

Birkaçı aynı parçayı çizdiğinde önce uygulama gelir: bir öğenin kendi bileşeni, sonra panelin parçaları, sonra
`app.tsx` içindeki `larakit({ parts })`, sonra plugin'ler; `larakit({ plugins })` içinde sonra gelen öncekinin
üstündedir. Ayrıntılar [bir parçayı kim çizer](panel/parts.md#bir-paray-kim-izer) bölümünde. `brand` ve `error`
yalnızca uygulamaya aittir.

## Sunucu tarafı

Sunucu tarafı `larakit.json`'ı okur ve widget'ları, sayfaları, görünümleri ve route'ları getirir. Stars'ınki,
görünümü olmadan, şöyledir; dosyanın tamamı <!-- go -->[`plugins/stars/stars.go`](../plugins/stars/stars.go):<!-- /go --><!-- rust -->[`plugins/stars/src/lib.rs`](../plugins/stars/src/lib.rs):<!-- /rust -->

```go fragment
//go:embed larakit.json
var manifest []byte

// Plugin, puanları yıldız olarak gösterir. average, widget'ın ve sayfanın gösterdiği değerdir.
func Plugin(average func(ctx context.Context) (float64, error)) *larakit.Plugin {
	data := func(ctx context.Context) (map[string]any, error) {
		n, err := average(ctx)
		return map[string]any{"average": n, "max": 5}, err
	}
	return &larakit.Plugin{
		Manifest: manifest,
		Dashboard: []*larakit.Widget{
			larakit.CustomWidget("stars/average", "stars-average", "Average rating", data),
		},
		Pages: []*larakit.Page{larakit.NewPage("ratings", "Ratings").Load(data).Icon("star")},
		Routes: func(route *routing.Router, prefix string) {
			route.Get(prefix+"/about", func(*web.Request) *web.Response { return web.JSON(map[string]string{"name": "Stars"}) })
			route.Post(prefix+"/thanks", func(*web.Request) *web.Response { return web.JSON(map[string]string{"message": "Thank you"}) })
		},
	}
}
```

```rust fragment
/// Puanları yıldız olarak gösterir. `average`, widget'ın ve sayfanın gösterdiği değerdir.
pub fn plugin<F>(average: impl Fn() -> F + Send + Sync + 'static) -> Plugin
where
    F: Future<Output = laravel::Result<f64>> + Send + 'static,
{
    let average = Arc::new(average);
    let data = move || {
        let average = average();
        async move { Ok(json!({ "average": average.await?, "max": 5 })) }
    };
    Plugin::new(include_str!("../larakit.json"))
        .widget(custom_widget("stars/average", "stars-average", "Average rating", data.clone()))
        .page(Page::new("ratings", "Ratings").load(data).icon("star"))
        .routes(|route, prefix| {
            route.get(&format!("{prefix}/about"), || async {
                Json(json!({ "name": "Stars" }))
            });
            route.post(&format!("{prefix}/thanks"), || async {
                Json(json!({ "message": "Thank you" }))
            });
        })
}
```

<!-- go -->
`//go:embed`, kodun yanındaki `larakit.json`'ı okur; böylece manifest tek bir yerde durur. `Plugin` bir struct'tır:
ayarladığınız alanları adlarıyla yazın.

| Alan | Ne tutar |
|---|---|
| `Manifest` | `larakit.json`'ın metni |
| `Screens` | Panelinkilerden sonra gelen ekranlar |
| `Dashboard` | Panelinkilerden sonra gelen widget'lar |
| `Pages` | Menüde ekranlardan sonra gelen sayfalar |
| `Presets` | `id/name` olarak seçilen görünümler |
| `Routes` | Plugin'in `prefix` altındaki kendi istekleri |
| `Boot` | Uygulama için başka her şey; örneğin migration'lar ya da job'lar |

`Check()`, panelin kendi kontrollerini plugin üzerinde, her görünümüyle birlikte çalıştırır: onu bir testte çağırın.
<!-- /go -->
<!-- rust -->
`include_str!`, `larakit.json`'ı crate'ten okur; böylece manifest tek bir yerde durur. `Plugin::new` onu alır, gerisi
metotlardır:

| Metot | Ne ekler |
|---|---|
| `.screen(resource)` | Panelinkilerden sonra gelen bir ekran |
| `.widget(widget)` | Panelinkilerden sonra gelen bir widget |
| `.page(page)` | Menüde ekranlardan sonra gelen bir sayfa |
| `.preset(name, preset)` | `id/name` olarak seçilen bir görünüm |
| `.routes(\|route, prefix\| ...)` | Plugin'in `prefix` altındaki kendi istekleri |
| `.boot(\|app\| ...)` | Uygulama için başka her şey; örneğin migration'lar ya da job'lar |

`.check()`, panelin kendi kontrollerini plugin üzerinde, her görünümüyle birlikte çalıştırır: onu bir testte çağırın.
<!-- /rust -->

### Sayfalar

Bir plugin'in sayfasının `larakit.json`'daki `pages`'ten gelen bir adı, bir etiketi ve yanıtını tarayıcı
bileşeninin `data` olarak aldığı bir yükleme fonksiyonu vardır. `{panel}/{plugin}/{page}` adresinde durur, örneğin
`/admin/stars/ratings`; sunucu tarafında render açıksa onu sunucu da çizer.

Sayfanın adresinden sonra gelen kısım bileşenin `path`'idir: `/admin/stars/ratings/about` adresinde, hâlâ encode
edilmiş haliyle, `about`'tur. `href('about')` böyle bir bağlantı oluşturur, `href()` sayfanın kendisine bağlanır,
`reload()` da `data`'yı yeniden yükler.

Sayfa ayrıca menü için bir ikon, bir grup başlığı ve kimin açabileceğinin kontrolünü alır. İzni
`page.{plugin}/{page}`'dir, örneğin `page.stars/ratings`; bkz. [İzinler](permissions.md).

<!-- go -->
```go fragment
larakit.NewPage("ratings", "Ratings").Load(data).
	Icon("star").
	Group("Content").
	Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" })
```
<!-- /go -->
<!-- rust -->
```rust fragment
Page::new("ratings", "Ratings")
    .load(data)
    .icon("star")
    .group("Content")
    .allow(|request| larakit::user_id(request) == Some("1"))
```
<!-- /rust -->

Bir plugin'in sayfasını yalnızca kendi `ui`'ı çizer: panelin kendi sayfalarının widget'ları, formları ve bileşenleri
ona göre değildir. Tek bir uygulamanın sayfası için bkz. [Sayfalar](panel/pages.md).

### Görünümler

Bir görünümün, bir [temada](panel/themes-and-layout.md#tokenlar) olduğu gibi, iki mod için ve yalnızca açık ya da
yalnızca karanlık mod için token'ları vardır. Stars `night`'ı getirir:

<!-- go -->
```go fragment
Presets: map[string]larakit.Preset{
	"night": {
		Tokens: map[string]string{"primary": "#7c3aed", "radius": "1rem"},
		Dark:   map[string]string{"primary": "#a78bfa", "on-primary": "#1e1b4b", "bg": "#0b0a1a", "surface": "#17152b"},
	},
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.preset(
    "night",
    Preset {
        tokens: tokens(&[("primary", "#7c3aed"), ("radius", "1rem")]),
        dark: tokens(&[("primary", "#a78bfa"), ("on-primary", "#1e1b4b"), ("bg", "#0b0a1a")]),
        ..Preset::default()
    },
)
```

Oradaki `tokens`, çiftlerden bir `Tokens` map'i oluşturan, plugin'e ait küçük bir fonksiyondur.
<!-- /rust -->

Bir panel onu plugin'in id'si ve adıyla seçer:

<!-- go -->
```go fragment
Theme: larakit.Theme{Preset: "stars/night"},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.theme(Theme { preset: "stars/night".into(), ..Theme::default() })
```
<!-- /rust -->

### Route'lar

Plugin'in kendi istekleri `{panel}/api/plugins/{id}` olan `prefix`'in altında durur; örneğin
`/admin/api/plugins/stars`. Onlara yalnızca panelin içeri aldığı kişiler ulaşabilir ve bir şeyi değiştiren bir istek,
panelin her isteği gibi CSRF token'ı gerektirir. `pluginApi` onu gönderir.

Biri paneli bir rol olarak önizlerken route'lar yalnızca `GET`'e yanıt verir. Panelin hiçbir izni bir route'u
kapsamaz; bu yüzden izne ihtiyacı olan bir route onu kendisi kontrol eder:

<!-- go -->
```go fragment
Routes: func(route *routing.Router, prefix string) {
	route.Post(prefix+"/thanks", func(r *web.Request) *web.Response {
		if auth.ID(r) != "1" {
			return web.Abort(403)
		}
		return web.JSON(map[string]string{"message": "Thank you"})
	})
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.routes(|route, prefix| {
    route.post(&format!("{prefix}/thanks"), |request: Request| async move {
        if larakit::user_id(&request) != Some("1") {
            return Err(laravel::abort(403));
        }
        Ok(Json(json!({ "message": "Thank you" })))
    });
})
```
<!-- /rust -->

## Bir plugin'i test edin

```bash
npx larakit plugin test
```

Plugin'in dizininde çalışır ya da bir dizin alır: `npx larakit plugin test ../larakit-stars`. Şunları kontrol eder:

- manifest'i,
- `ui`'ın yalnızca bir uygulamada olanları import ettiğini, bir default export'u olduğunu, manifest'in listelediklerini
  çizdiğini, CSS'inde başka bir siteden hiçbir şey yüklemediğini ve tip hatası olmadığını (plugin'de `npm install`'dan
  sonra),
<!-- go -->
- `go vet` ve `go test`'i ve bir testin `Check()`'i çağırdığını.
<!-- /go -->
<!-- rust -->
- `cargo test`'i ve bir testin `check()`'i çağırdığını.
<!-- /rust -->

`--skip go,rust` bir dili dışarıda bırakır. Test plugin'in kodunu çalıştırır, bu yüzden yalnızca güvendiğiniz kodu test edin.

`plugin new`'in yazdığı test:

<!-- go -->
```go fragment
func TestPanelAcceptsPlugin(t *testing.T) {
	if err := Plugin().Check(); err != nil {
		t.Fatal(err)
	}
}
```
<!-- /go -->
<!-- rust -->
```rust fragment
#[cfg(test)]
mod tests {
    #[test]
    fn panel_accepts_plugin() {
        assert_eq!(super::plugin().check(), Ok(()));
    }
}
```
<!-- /rust -->

`ui`'ın çizdiklerini herhangi bir React kodunu test ettiğiniz gibi, örneğin Vitest ile test edin.

## Bir plugin'i yayımlayın

Plugin'in dizinini bir git deposuna push edin. npm'e hiçbir şey gitmez.

<!-- go -->
Her sürümü, `larakit.json`'daki `version` ile aynı olan sürümüyle tag'leyin: `v0.1.0`. Modül daha büyük bir deponun
bir klasöründeyse tag o klasörle başlar: Stars, Larakit deposunun `plugins/stars` klasöründe durur, bu yüzden
tag'leri `plugins/stars/v0.1.0`'dır. Uygulamalar onu ardından modül yoluyla ekler:

```bash
npx larakit plugin add github.com/you/larakit-acme-rating --version v0.1.0
```
<!-- /go -->
<!-- rust -->
Her sürümü, `larakit.json`'daki `version` ile aynı olan sürümüyle tag'leyin. Uygulamalar onu git'ten ekler:

```bash
npx larakit plugin add https://github.com/you/larakit-acme-rating --version v0.1.0
```

Crate'i crates.io'da yayımlamak isteğe bağlıdır. Yayımlarsanız, uygulamalar `ui`'ı crate'ten kopyaladığı için
`ui/**` ve `larakit.json`'ı `Cargo.toml`'un `include`'unda tutun:

```toml
include = ["src/**", "ui/**", "larakit.json", "README.md"]
```
<!-- /rust -->

## Örnek plugin

<!-- go -->
[`plugins/stars`](../plugins/stars) bu sayfanın gösterdiği plugin'dir: bir sütun, bir alan, bir pano widget'ı,
altında bir yolu olan bir sayfa, bir üst çubuk butonu, `empty` parçası, karanlık bir görünüm ve iki route. Modülü
`github.com/larakitdev/larakit/plugins/stars`'tır ve [demo](https://github.com/larakitdev/demo) yorumlarını onunla
puanlar.
<!-- /go -->
<!-- rust -->
[`plugins/stars`](../plugins/stars) bu sayfanın gösterdiği plugin'dir: bir sütun, bir alan, bir pano widget'ı,
altında bir yolu olan bir sayfa, bir üst çubuk butonu, `empty` parçası, karanlık bir görünüm ve iki route. Crate'i
`larakit-stars`'tır.
<!-- /rust -->
