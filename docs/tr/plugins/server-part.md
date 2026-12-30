---
title: Sunucu tarafı
description: Bir plugin'in sunucu kodunun widget'larını, sayfalarını, görünümlerini ve route'larını nasıl getirdiği.
---

# Sunucu tarafı

Sunucu tarafı `larakit.json`'ı okur ve widget'ları, sayfaları, görünümleri ve route'ları getirir. Stars'ınki,
görünümü olmadan, şöyledir; dosyanın tamamı <!-- go -->[`plugins/stars/stars.go`](../../plugins/stars/stars.go):<!-- /go --><!-- rust -->[`plugins/stars/src/lib.rs`](../../plugins/stars/src/lib.rs):<!-- /rust -->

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
| `Hooks` | [Render hook'larda](#render-hooklardaki-eler) panelinkilerden sonra gelen öğeler |
| `NoPassword` | Panelde [şifreleri kapatır](#ifreleri-kapatmak) |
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
| `.render_hook(hook, item)` | Bir [render hook'ta](#render-hooklardaki-eler) panelinkilerden sonra gelen bir öğe |
| `.no_password()` | Panelde [şifreleri kapatır](#ifreleri-kapatmak) |
| `.preset(name, preset)` | `id/name` olarak seçilen bir görünüm |
| `.routes(\|route, prefix\| ...)` | Plugin'in `prefix` altındaki kendi istekleri |
| `.boot(\|app\| ...)` | Uygulama için başka her şey; örneğin migration'lar ya da job'lar |

`.check()`, panelin kendi kontrollerini plugin üzerinde, her görünümüyle birlikte çalıştırır: onu bir testte çağırın.
<!-- /rust -->

## Sayfalar

Bir plugin'in sayfasının `larakit.json`'daki `pages`'ten gelen bir adı, bir etiketi ve yanıtını tarayıcı
bileşeninin `data` olarak aldığı bir yükleme fonksiyonu vardır. `{panel}/{plugin}/{page}` adresinde durur, örneğin
`/admin/stars/ratings`; sunucu tarafında render açıksa onu sunucu da çizer.

Sayfanın adresinden sonra gelen kısım bileşenin `path`'idir: `/admin/stars/ratings/about` adresinde, hâlâ encode
edilmiş haliyle, `about`'tur. `href('about')` böyle bir bağlantı oluşturur, `href()` sayfanın kendisine bağlanır,
`reload()` da `data`'yı yeniden yükler.

Sayfa ayrıca menü için bir ikon, bir grup başlığı ve kimin açabileceğinin kontrolünü alır. İzni
`page.{plugin}/{page}`'dir, örneğin `page.stars/ratings`; bkz. [İzinler](../users/permissions.md).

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
ona göre değildir. Tek bir uygulamanın sayfası için bkz. [Sayfalar](../configuration/pages.md).

## Render hook'lardaki öğeler

Bir plugin, panelin kullandığı hazır öğelerle her [render hook'a](../styling/render-hooks.md#render-hooklar) buton,
aksiyon, badge, banner ve metin koyabilir. Onları Larakit çizer; bu yüzden böyle bir plugin'in `ui` klasörüne ihtiyacı
yoktur. Bu plugin panelin giriş sayfasına bir buton ekler:

```go
// googlesignin.go
package googlesignin

import larakit "github.com/larakitdev/larakit-go"

const manifest = `{
	"id": "google-sign-in",
	"name": "Google sign-in",
	"version": "0.1.0",
	"protocol": 1,
	"languages": ["go", "rust"]
}`

// Options, panelin seçtikleridir.
type Options struct {
	// Icon, panelin ikonlarından birinin adıdır. Boşsa buton ikonsuz çizilir.
	Icon string
}

// Plugin, giriş formunun altına "Sign in with Google" butonunu ekler.
func Plugin(options Options) *larakit.Plugin {
	return &larakit.Plugin{
		Manifest: []byte(manifest),
		Hooks: []larakit.RenderHook{
			{Name: "auth.login.after", Items: []larakit.HookItem{
				larakit.HookText("or"),
				larakit.HookButton("Sign in with Google", "/auth/google/redirect").Icon(options.Icon).Outline(),
			}},
		},
	}
}
```

```rust
// src/lib.rs
use larakit::{HookItem, Plugin};

const MANIFEST: &str = r#"{
    "id": "google-sign-in",
    "name": "Google sign-in",
    "version": "0.1.0",
    "protocol": 1,
    "languages": ["go", "rust"]
}"#;

/// Panelin seçtikleri.
#[derive(Default)]
pub struct Options {
    /// Panelin ikonlarından birinin adı. Boşsa buton ikonsuz çizilir.
    pub icon: &'static str,
}

/// Giriş formunun altına "Sign in with Google" butonunu ekler.
pub fn plugin(options: Options) -> Plugin {
    Plugin::new(MANIFEST)
        .render_hook("auth.login.after", HookItem::text("or"))
        .render_hook(
            "auth.login.after",
            HookItem::button("Sign in with Google", "/auth/google/redirect")
                .icon(options.icon)
                .outline(),
        )
}
```

Örnek tek bir dosyada kalsın diye manifest burada kodun içinde durur. Kendi plugin'inizde, Stars'ın yaptığı gibi
`larakit.json`'ı okuyun.

Panelde olmayan bir ikon uygulamayı başlarken durdurur. Bu yüzden ikonun adını, yukarıdaki gibi, varsayılan olarak boş
bir seçenek olarak alın; panel de [kendi ikonunu](../configuration/navigation.md#kendi-ikonlarnz) ekleyip adını versin:

<!-- go -->
```go fragment
Icons:   map[string]string{"google": "M21 12h-9 M21 12a9 9 0 1 1-2.6-6.4"},
Plugins: []*larakit.Plugin{googlesignin.Plugin(googlesignin.Options{Icon: "google"})},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.icon("google", "M21 12h-9 M21 12a9 9 0 1 1-2.6-6.4")
.plugin(google_sign_in::plugin(google_sign_in::Options { icon: "google" }))
```
<!-- /rust -->

- Her hook'ta önce panelin kendi öğeleri, sonra panelin plugin'lerinin sırasıyla plugin'lerin öğeleri, sonra da
  plugin'lerin React ile çizdiği bileşenler gelir.
- Panel bu öğeleri kendi öğeleri gibi kontrol eder. Bir aksiyonun izni `hook.action.{name}`'dir ve adı, panelin ve
  plugin'lerinin hook'larındaki diğer bütün aksiyonlardan farklı olmalıdır.
- Öğelerin `larakit.json`'da yazılması gerekmez. Oradaki `hooks` yalnızca plugin'in [React'inin](browser-part.md)
  çizdiği hook'ları listeler.
- Giriş sayfasının iki hook'u aksiyon dışında her öğeyi alır.
  [Giriş sayfası](../styling/render-hooks.md#giri-sayfas) bölümüne bakın.
- Bir misafir plugin'in kendi [route'larına](#routelar) ulaşamaz. Giriş sayfasındaki bir butonun adresi, uygulamanın
  bir route'u ya da plugin'in <!-- go -->`Boot`<!-- /go --><!-- rust -->`.boot(...)`<!-- /rust --> ile eklediği bir route'tur.

## Şifreleri kapatmak

Giriş için bir yol ekleyen bir plugin, onu tek yol da yapabilir. <!-- go -->`NoPassword: true`<!-- /go --><!-- rust -->`.no_password()`<!-- /rust --> ile
panelin giriş sayfasında form olmaz ve panel kimseye şifreyle giriş yaptırmaz. Panelin her parçasının o zaman ne yaptığını
[Şifresiz giriş](../configuration/sign-in.md#ifresiz-giri) bölümü anlatır.

Bunu yalnızca uygulama, plugin'inizin bir seçeneğiyle istediğinde yapın; böylece kimse bir buton kurdu diye şifre
formunu kaybetmez. Bu, yukarıdaki plugin'in böyle bir seçeneği olan halidir:

```go
// googlesignin.go
package googlesignin

import larakit "github.com/larakitdev/larakit-go"

const manifest = `{
	"id": "google-sign-in",
	"name": "Google sign-in",
	"version": "0.2.0",
	"protocol": 1,
	"languages": ["go", "rust"]
}`

// Options, panelin seçtikleridir.
type Options struct {
	// Icon, panelin ikonlarından birinin adıdır. Boşsa buton ikonsuz çizilir.
	Icon string
	// NoPassword, panelde şifreleri kapatır; böylece tek giriş yolu Google olur.
	NoPassword bool
}

// Plugin, giriş sayfasına "Sign in with Google" butonunu ekler.
func Plugin(options Options) *larakit.Plugin {
	button := larakit.HookButton("Sign in with Google", "/auth/google/redirect").Icon(options.Icon).Outline()
	items := []larakit.HookItem{larakit.HookText("or"), button}
	if options.NoPassword {
		// Form olmayınca buton tek başına durur.
		items = []larakit.HookItem{button}
	}
	return &larakit.Plugin{
		Manifest:   []byte(manifest),
		Hooks:      []larakit.RenderHook{{Name: "auth.login.after", Items: items}},
		NoPassword: options.NoPassword,
	}
}
```

```rust
// src/lib.rs
use larakit::{HookItem, Plugin};

const MANIFEST: &str = r#"{
    "id": "google-sign-in",
    "name": "Google sign-in",
    "version": "0.2.0",
    "protocol": 1,
    "languages": ["go", "rust"]
}"#;

/// Panelin seçtikleri.
#[derive(Default)]
pub struct Options {
    /// Panelin ikonlarından birinin adı. Boşsa buton ikonsuz çizilir.
    pub icon: &'static str,
    /// Panelde şifreleri kapatır; böylece tek giriş yolu Google olur.
    pub no_password: bool,
}

/// Giriş sayfasına "Sign in with Google" butonunu ekler.
pub fn plugin(options: Options) -> Plugin {
    let plugin = Plugin::new(MANIFEST);
    let plugin = if options.no_password {
        // Form olmayınca buton tek başına durur.
        plugin.no_password()
    } else {
        plugin.render_hook("auth.login.after", HookItem::text("or"))
    };
    plugin.render_hook(
        "auth.login.after",
        HookItem::button("Sign in with Google", "/auth/google/redirect")
            .icon(options.icon)
            .outline(),
    )
}
```

Panel de bunu ister:

<!-- go -->
```go fragment
Plugins: []*larakit.Plugin{googlesignin.Plugin(googlesignin.Options{NoPassword: true})},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.plugin(google_sign_in::plugin(google_sign_in::Options {
    no_password: true,
    ..Default::default()
}))
```
<!-- /rust -->

Şifreler kapalıyken uygulama iki durumda başlamayı reddeder:

- **Plugin bir giriş yolu getirmiyor.** `auth.login.before` ya da `auth.login.after`'a kendisi bir buton koymalı ya da
  `ui`'ının bir bileşeni için ikisinden birini `larakit.json`'ının `hooks`'unda listelemelidir. Bir badge, bir banner ya
  da metin sayılmaz. Panelin ya da başka bir plugin'in butonu da sayılmaz.
- **Kapatılacak bir şey yok.** Panelin kendi giriş sayfaları olmalıdır
  (<!-- go -->`larakit.Auth`<!-- /go --><!-- rust -->`larakit::auth`<!-- /rust -->). Uygulamanızın girişiyle
  (<!-- go -->`larakit.AppAuth`<!-- /go --><!-- rust -->`larakit::app_auth`<!-- /rust -->) ya da giriş ayarı olmadan panel zaten kendisi şifre almaz.

Plugin'in testindeki <!-- go -->`Check()`<!-- /go --><!-- rust -->`.check()`<!-- /rust --> ilk kontrolü yapar. İkincisini atlar, çünkü plugin'i giriş ayarı olmayan bir panelde dener.

<!-- go -->
`NoPassword` bir kez, panel kontrol edilirken okunur. Bir `Boot` onu değiştirirse uygulama yine başlamayı reddeder; bu
yüzden onu plugin'i oluştururken ayarlayın.
<!-- /go -->

Bu kontroller birinin gerçekten giriş yapıp yapamadığını görmez. Üç şey onlardan geçer:

- <!-- go -->`Allow`'un<!-- /go --><!-- rust -->`.allow(...)`'un<!-- /rust --> bir istekte gizlediği bir buton.
- Plugin'in kendi [route'larından](#routelar) birine, yani `{panel}/api/plugins/{id}/` altına giden bir buton. Giriş
  yapmamış biri onlara ulaşamaz; bu yüzden buton 401 cevabını verir. Giriş, uygulamanın bir route'unda başlamalıdır;
  bunu plugin <!-- go -->`Boot` ile<!-- /go --><!-- rust -->`.boot(...)` ile<!-- /rust --> de ekleyebilir.
- Uygulamanın `app.tsx`'te kaydetmediği bir bileşen.

Bunların her biri giriş yolu olmayan bir giriş kartı bırakabilir.

## Görünümler

Bir görünümün, bir [temada](../styling/themes-and-layout.md#tokenlar) olduğu gibi, iki mod için ve yalnızca açık ya da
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

## Route'lar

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
