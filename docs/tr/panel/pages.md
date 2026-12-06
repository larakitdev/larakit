---
title: Sayfalar
description: Panelin menüsüne widget'lar, butonlar, bir form ya da kendi React bileşeninizle kendi sayfalarınızı ekleyin, her kayda da kendi sayfalarını verin.
---

# Sayfalar

Sayfa, menüde kayıtlardan oluşan bir ekran olmayan bir öğedir: bir rapor, bir mağazanın ayarları, bir dizi araç.
Göstermek istediğiniz şey bir kayıt listesi değilse bir sayfa kullanın.

- **Panelin bir sayfası** bir başlığa, bir satır metne, butonlara, [widget'lara](../dashboards.md) ve bir forma sahip
  olabilir. Onu bir ekran gibi kodda tanımlarsınız, Larakit çizer.
- **Kendi sayfanız** panelin bir sayfası gibi başlığa ve butonlara sahiptir; geri kalanını, sunucu kodunuzun
  yüklediği verilerle uygulamanızın bir React bileşeni çizer.
- **Bir plugin'in sayfası** bir [plugin](../plugins.md) ile gelir.
- **Bir kaydın sayfası**, örneğin geçmişi, bir ekranın her kaydının altında durur.

## Panelin bir sayfası

İşte blogun sayılarını, hemen bir şey yapan bir butonu ve önce bir e-posta adresi soran bir başka butonu içeren bir
sayfa:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
		Pages:   []*larakit.Page{Reports()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Group("Blog").
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status"))
}

// Report, "Send report" butonunun sorduğudur.
type Report struct {
	Email string `json:"email"`
}

func (r *Report) Rules() validation.Rules {
	return validation.For(r, rule.Field(&r.Email, rule.Required, rule.Email))
}

func Reports() *larakit.Page {
	count := func(ctx context.Context, status string) (int, error) {
		return model.Query[models.Post]().WhereEq("status", status).Count(ctx)
	}
	return larakit.NewPage("reports", "Reports").
		Icon("chart").
		Group("Blog").
		Description("How the blog is doing.").
		Widgets(
			larakit.Stats("totals", "Totals", func(ctx context.Context) ([]larakit.Stat, error) {
				drafts, err := count(ctx, "draft")
				if err != nil {
					return nil, err
				}
				published, err := count(ctx, "published")
				return []larakit.Stat{
					{Label: "Drafts", Value: drafts, Href: "posts?filter.status=draft"},
					{Label: "Published", Value: published},
				}, err
			}).Wide(),
		).
		Actions(
			larakit.HeaderAction("refresh", "Refresh feed", func(ctx context.Context) (string, error) {
				return "The feed is up to date.", nil
			}).Icon("refresh"),
			larakit.HeaderAsk("send", "Send report", func(ctx context.Context, in Report) (string, error) {
				return "Sent to " + in.Email + ".", nil
			}, larakit.TextInput("email", "Email").Email().Required()).Icon("mail"),
		)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, nothing, stats, text, text_input};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .screen(posts())
        .page(reports())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .group("Blog")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
}

/// "Send report" butonunun sorduğu.
#[laravel::input]
#[validate(anyone)]
pub struct Report {
    #[validate(required, email)]
    pub email: String,
}

pub fn reports() -> Page {
    Page::new("reports", "Reports")
        .icon("chart")
        .group("Blog")
        .description("How the blog is doing.")
        .widgets([stats("totals", "Totals", || async {
            let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
            let published = Post::query()
                .filter(Post::status.eq("published"))
                .count()
                .await?;
            Ok(vec![
                Stat::new("Drafts", drafts).href("posts?filter.status=draft"),
                Stat::new("Published", published),
            ])
        })
        .wide()])
        .actions([
            Action::new("refresh", "Refresh feed", |_: ()| async move {
                Ok("The feed is up to date.".to_string())
            })
            .icon("refresh"),
            Action::ask(
                "send",
                "Send report",
                [text_input("email", "Email", nothing).email().required()],
                |_: (), input: Report| async move { Ok(format!("Sent to {}.", input.email)) },
            )
            .icon("mail"),
        ])
}
```

`/admin/reports` adresini ya da menüde "Blog" altındaki "Reports"u açın. Sayfada "Reports" başlığı, "How the blog is
doing." satırı, iki sayı ve başlığın yanında "Refresh feed" ile "Send report" butonları bulunur. "Drafts"a tıklamak
yazıları taslaklara filtrelenmiş olarak açar. "Send report" e-posta adresini soran bir diyalog açar.

Sayfa panelin yolu ve kendi adıyla oluşan adreste, burada `/admin/reports`'ta durur. Adı ekranlarla aynı listeyi
paylaşır; bu yüzden bir ekran ve bir sayfa aynı adı taşıyamaz, ayrıca `panel`, `dashboard`, `plugins`,
`notifications`, `page` ve `widget` adları alınmıştır.

<!-- go -->
| Metot | Ne yapar |
|---|---|
| `NewPage(name, label)` | Sayfa; etiketi menüde ve başlık olarak görünür |
| `.Description(text)` | Başlığın altında bir satır metin |
| `.Widgets(...)` | [Panodaki](../dashboards.md) gibi widget'lar. Her ad sayfada bir kez kullanılır |
| `.Actions(...)` | Başlığın yanındaki butonlar. [Butonlar](#butonlar) bölümüne bakın |
| `.Form(...)` | Ayarlar gibi, Save butonu olan bir form. [Bir form](#bir-form) bölümüne bakın |
| `.Component(name)` | Sayfayı bileşeniniz çizer. [Kendi sayfanız](#kendi-sayfanz) bölümüne bakın |
| `.Load(f)` | Bileşeninizin aldığı veriler |
| `.Calls(...)` | Bileşeninizin butonlar dışında sunucuda çalıştırdıkları |
| `.Icon(name)` | Menüdeki ikonu. [Navigasyon](navigation.md#konlar) sayfasına bakın |
| `.Group(heading)` | Onu menüde bir başlığın altına koyar |
| `.Allow(check)` | Kimin açabileceği. Varsayılan olarak paneldeki herkes |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `Page::new(name, label)` | Sayfa; etiketi menüde ve başlık olarak görünür |
| `.description(text)` | Başlığın altında bir satır metin |
| `.widgets([...])` | [Panodaki](../dashboards.md) gibi widget'lar. Her ad sayfada bir kez kullanılır |
| `.actions([...])` | Başlığın yanındaki butonlar. [Butonlar](#butonlar) bölümüne bakın |
| `.form([...], load, save)` | Ayarlar gibi, Save butonu olan bir form. [Bir form](#bir-form) bölümüne bakın |
| `.component(name)` | Sayfayı bileşeniniz çizer. [Kendi sayfanız](#kendi-sayfanz) bölümüne bakın |
| `.load(f)` | Bileşeninizin aldığı veriler |
| `.calls([...])` | Bileşeninizin butonlar dışında sunucuda çalıştırdıkları |
| `.icon(name)` | Menüdeki ikonu. [Navigasyon](navigation.md#konlar) sayfasına bakın |
| `.group(heading)` | Onu menüde bir başlığın altına koyar |
| `.allow(check)` | Kimin açabileceği. Varsayılan olarak paneldeki herkes |
<!-- /rust -->

### Widget'lar

Bir sayfa panonun aldığı her widget'ı alır: istatistikler, grafikler, listeler ve kendi widget'larınız; genişlik,
bağlantı, polling ve kimin gördüğüne dair ayarlarıyla birlikte. Her widget kendi başına yüklenir. Panonun tarih
filtresi sayfada yoktur; bu yüzden oradaki bir widget'ın okuduğu tarih aralığı son 7 gündür.

### Butonlar

<!-- go -->
Butonlar [bir tablonun üstündekilerle](../resources/actions.md#aksiyon-trleri) aynıdır: `HeaderAction` hemen çalışır,
`HeaderAsk` ise önce formunu bir diyalogda açar. `Confirm`, `Danger`, `Color`, `IconOnly` ve `Authorize` orada
çalıştıkları gibi çalışır.
<!-- /go -->
<!-- rust -->
Butonlar [bir tablonun üstündekilerle](../resources/actions.md#aksiyon-trleri) aynıdır: `()` üzerindeki `Action::new`
hemen çalışır, `Action::ask` ise önce formunu bir diyalogda açar. `confirm`, `danger`, `color`, `icon_only` ve
`authorize` orada çalıştıkları gibi çalışır.
<!-- /rust -->
Fonksiyonun döndürdüğü mesaj ziyaretçiye gösterilir ve buton gösterdiklerini değiştirmiş olabileceği için sayfanın
widget'ları yeniden yüklenir.

### Bir form

Bir sayfa, bir mağazanın ayarları gibi, Save butonu olan bir form barındırabilir. Bir fonksiyon formun başlangıç
değerlerini alanların adlarıyla verir. Bir diğeri, formlu bir aksiyonda olduğu gibi input'un kurallarıyla denetlenmiş
olarak yazılanı alır ve kaydettikten sonra gösterilecek mesajı döndürür.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Shop",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Pages:  []*larakit.Page{Settings()},
	}
}

// ShopSettings, ayarlar formunun gönderdiğidir.
type ShopSettings struct {
	Name string `json:"name"`
	Open bool   `json:"open"`
}

func (s *ShopSettings) Rules() validation.Rules {
	return validation.For(s, rule.Field(&s.Name, rule.Required, rule.Max(50)))
}

func Settings() *larakit.Page {
	return larakit.NewPage("settings", "Settings").
		Icon("gear").
		Form(larakit.NewPageForm(loadSettings, saveSettings,
			larakit.TextInput("name", "Shop name").Required(),
			larakit.Toggle("open", "Open for orders"),
		))
}

func loadSettings(ctx context.Context) (ShopSettings, error) {
	// Onları sakladığınız yerden okuyun, örneğin bir tablodan.
	return ShopSettings{Name: "Bean There", Open: true}, nil
}

func saveSettings(ctx context.Context, in ShopSettings) (string, error) {
	// in.Name ve in.Open'ı sakladığınız yerde tutun.
	return "Settings saved.", nil
}
```

```rust
// src/admin.rs
use larakit::{Page, Panel, nothing, text_input, toggle};
use serde_json::{Value, json};

pub fn panel() -> Panel {
    Panel::new("Shop", "/admin", |request| larakit::user_id(request).is_some()).page(settings())
}

/// Ayarlar formunun gönderdiği.
#[laravel::input]
#[validate(anyone)]
pub struct ShopSettings {
    #[validate(required, max_length(50))]
    pub name: String,
    #[serde(default)]
    pub open: bool,
}

pub fn settings() -> Page {
    Page::new("settings", "Settings").icon("gear").form(
        [
            text_input("name", "Shop name", nothing).required(),
            toggle("open", "Open for orders", |_: &()| false),
        ],
        load_settings,
        save_settings,
    )
}

async fn load_settings() -> laravel::Result<Value> {
    // Onları sakladığınız yerden okuyun, örneğin bir tablodan.
    Ok(json!({ "name": "Bean There", "open": true }))
}

async fn save_settings(input: ShopSettings) -> laravel::Result<String> {
    // input.name ve input.open'ı sakladığınız yerde tutun.
    let _ = (input.name, input.open);
    Ok("Settings saved.".to_string())
}
```

`/admin/settings` adresini açın; form "Bean There" değerini ve açık durumdaki "Open for orders" anahtarını gösterir.
Adı boşaltıp kaydederseniz form alanın zorunlu olduğunu söyler. Bir ad kaydedin, "Settings saved." mesajı görünür.

<!-- rust -->
`load`, JSON nesnesine dönüşen herhangi bir şey döndürür; örneğin `json!` ya da `Serialize` derive eden bir struct.
`.form_with_request(...)` aynısıdır, yalnızca request iki fonksiyona da geçirilir; örneğin aktif tenant'ı okumak için.
<!-- /rust -->

Bir sayfanın formundaki alan dosya yükleyemez, gizlenemez ve seçeneklerini sunucudan yükleyemez. Parola alanı boş
başlar. Bir alanı kimin göreceğine ve değiştireceğine dair kurallar bir ekranın formundaki gibi çalışır: birinin
göremeyeceği bir alan ona gönderilmez, değiştiremeyeceği bir alan ise load fonksiyonunun verdiği değeri korur. Bir
sayfada form, widget'lar ve butonlar bir arada olabilir; form önce gelir.

#### Formu düzenleyin

Bir sayfanın formu, bir ekranın formuyla aynı grupları alır: [Formlar](../resources/forms.md#dzen) sayfasında
anlatılan bölümler, fieldset'ler, sekmeler ve grid'ler. Formun sütun sayısı, formun en üstünde o kadar alanı ya da
grubu yan yana koyar; varsayılan 1'dir. Yukarıdaki örnekte iki alanı bir bölüme, ikinci bir bölümün yanına koyun:

```go fragment
Form(larakit.NewPageForm(loadSettings, saveSettings,
	larakit.Section("Shop",
		larakit.TextInput("name", "Shop name").Required(),
		larakit.Toggle("open", "Open for orders"),
	),
	larakit.Section("Look",
		larakit.TextInput("color", "Brand color").Color(),
	),
).Columns(2))
```

```rust fragment
Page::new("settings", "Settings")
    .icon("gear")
    .form(
        items![
            section(
                "Shop",
                items![
                    text_input("name", "Shop name", nothing).required(),
                    toggle("open", "Open for orders", |_: &()| false),
                ],
            ),
            section("Look", [text_input("color", "Brand color", nothing).color()]),
        ],
        load_settings,
        save_settings,
    )
    .form_columns(2)
```

<!-- rust -->
`form_columns`'u `form`'dan sonra çağırın.
<!-- /rust -->

Yeni bir alanın input'ta ve load fonksiyonunun verdiği değerlerde bir yere ihtiyacı vardır; burada bir `color`.

### Kim açabilir

Ziyaretçinin açamayacağı bir sayfa menüde gösterilmez; adresi, widget'ları ve butonları 403 ile cevap verir. Buna iki
şey karar verir ve ikisinin de onay vermesi gerekir:

- Sayfanın kendi kuralı, <!-- go -->`.Allow(...)`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust -->.
- Panel ada göre izinler ya da roller kullanıyorsa `page.{name}` izni, burada `page.reports`. Her butonun da bir izni
  vardır: `page.reports.action.send`. Bir formun kaydedebilmesi için `page.{name}.save` gerekir; bu izin yoksa form
  salt okunur gösterilir. [İzinler](../permissions.md#ada-gre-izinler) sayfasına bakın.

## Kendi sayfanız

Sayfanın ihtiyacı widget'lar, butonlar ve bir form değilse, sayfanın gövdesini uygulamanızın bir React bileşeni
çizer. Sunucu kodunuz bileşenin adını verir, gösterdiği verileri yükler ve çalıştırabileceği çağrıları listeler.
Çevresindeki her şeyi yine Larakit çizer.

İki dosyayı da komut satırı yazar:

```bash
npx larakit make page Packing
```

<!-- go -->
Komut `admin/packing.go` ve `resources/js/larakit/components/pages/Packing.tsx` dosyalarını yazar ve `Packing()`'i
`admin/admin.go` içindeki `Pages` listesine ekler. Sonra onları doldurun. İşte gönderilmeyi bekleyen ödenmiş
siparişleri, her birinde bir Ship butonuyla listeleyen bir sayfa; paneliyle birlikte tek dosyada:
<!-- /go -->
<!-- rust -->
Komut `src/admin/packing.rs` ve `resources/js/larakit/components/pages/Packing.tsx` dosyalarını yazar, `src/admin.rs`
dosyasına da `mod packing;` ve `.page(packing::page())` satırlarını ekler. Sonra onları doldurun. İşte gönderilmeyi
bekleyen ödenmiş siparişleri, her birinde bir Ship butonuyla listeleyen bir sayfa; paneliyle birlikte tek dosyada:
<!-- /rust -->

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Shop",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Pages:  []*larakit.Page{Packing()},
	}
}

// Ship is what the component sends with run("ship", { number }).
type Ship struct {
	Number string `json:"number"`
}

func (s *Ship) Rules() validation.Rules {
	return validation.For(s, rule.Field(&s.Number, rule.Required))
}

// Packing is drawn by resources/js/larakit/components/pages/Packing.tsx.
func Packing() *larakit.Page {
	return larakit.NewPage("packing", "Packing").
		Icon("package").
		Description("Paid orders that wait to be shipped.").
		Component("pages/Packing").
		Load(func(ctx context.Context) (map[string]any, error) {
			orders, err := model.Query[models.Order]().
				WhereEq("status", "paid").
				Oldest("placed_at").
				Limit(20).
				Get(ctx)
			if err != nil {
				return nil, err
			}
			list := make([]map[string]any, 0, len(orders))
			for _, o := range orders {
				list = append(list, map[string]any{"number": o.Number, "total": o.Total})
			}
			return map[string]any{"orders": list}, nil
		}).
		Calls(larakit.Call("ship", "Ship", func(ctx context.Context, in Ship) (string, error) {
			// Mark the order as shipped where you keep your orders.
			return "Order " + in.Number + " is shipped.", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel};
use serde_json::json;

use crate::models::Order;

pub fn panel() -> Panel {
    Panel::new("Shop", "/admin", |request| larakit::user_id(request).is_some()).page(packing())
}

/// What the component sends with run("ship", { number }).
#[laravel::input]
#[validate(anyone)]
pub struct Ship {
    #[validate(required)]
    pub number: String,
}

/// Drawn by resources/js/larakit/components/pages/Packing.tsx.
pub fn packing() -> Page {
    Page::new("packing", "Packing")
        .icon("package")
        .description("Paid orders that wait to be shipped.")
        .component("pages/Packing")
        .load(|| async {
            let orders = Order::query()
                .filter(Order::status.eq("paid"))
                .order_by(Order::placed_at.asc())
                .limit(20)
                .get()
                .await?;
            let list: Vec<_> = orders
                .into_iter()
                .map(|o| json!({ "number": o.number, "total": o.total }))
                .collect();
            Ok(json!({ "orders": list }))
        })
        .calls([Action::call("ship", "Ship", |input: Ship| async move {
            // Mark the order as shipped where you keep your orders.
            Ok(format!("Order {} is shipped.", input.number))
        })])
}
```

Bileşen, yükleme fonksiyonunun cevabını `data` olarak, sunucuda bir çağrıyı çalıştıran `run`'ı da birlikte alır:

```tsx
// resources/js/larakit/components/pages/Packing.tsx
import { useState } from 'react';
import type { PageProps } from '@larakit/react';

/** What the server's load function answers. */
type Data = { orders: { number: string; total: number }[] };

/** The packing list. Larakit draws the menu and the heading, this draws the rest. */
export default function Packing({ data, run }: PageProps<Data>) {
    const [busy, setBusy] = useState<string | null>(null);
    const ship = async (number: string) => {
        setBusy(number);
        await run('ship', { number });
        setBusy(null);
    };
    if (data.orders.length === 0) {
        return <p className="muted">Nothing to ship.</p>;
    }
    return (
        <ul className="surface divide-y rounded-(--lk-radius) border">
            {data.orders.map((order) => (
                <li key={order.number} className="flex items-center justify-between p-4">
                    <span>
                        {order.number} <span className="muted">{(order.total / 100).toFixed(2)}</span>
                    </span>
                    <button type="button" className="btn" disabled={busy === order.number} onClick={() => ship(order.number)}>
                        Ship
                    </button>
                </li>
            ))}
        </ul>
    );
}
```

`/admin/packing` adresini ya da menüdeki "Packing" öğesini açın. Sayfada "Packing" başlığı, "Paid orders that wait to
be shipped." satırı ve altında sizin listeniz vardır. Ship'e tıklamak siparişin numarasını sunucuya gönderir; "Order
… is shipped." mesajı görünür ve liste yeniden yüklenir.

Ad, yani `pages/Packing`, dosyanın `resources/js/larakit/components` içindeki `.tsx`'siz yoludur. Dosya yoksa sayfa
onu adıyla anan kırmızı bir kutu gösterir, `npx larakit doctor` da bunu söyler. `laravel dev` çalışırken bileşeni
değiştirdikçe Vite sayfayı günceller.

### Larakit'in çizdikleri

Menüyü, breadcrumb'ı, başlığı, metin satırını ve başlığın yanındaki butonları
(<!-- go -->`.Actions(...)`<!-- /go --><!-- rust -->`.actions([...])`<!-- /rust -->), her sayfada olduğu gibi
Larakit çizer. Sayfayı kimin açabileceğini denetler, sayfa yüklenirken bir yer tutucu, hata olursa bir mesaj
gösterir. Veriler sayfayla birlikte gelir; böylece panel sunucuda render edildiğinde bileşeniniz de sunucuda çizilir.
Başlığın altındaki her şeyi bileşeniniz çizer. Bileşeni olan bir sayfanın widget'ları ya da formu olmaz: onları
bileşenin içinde çizin.

### Veriler ve çağrılar

<!-- go -->
`Load` sayfa her açıldığında çalışır ve bir map döndürür; bileşen bunu `data` olarak alır. `Calls`, bileşenin
çalıştırabileceği ama başlığın yanında buton olmayan şeyleri listeler. `larakit.Call(name, label, run)` bir çağrı
yapar: `run`, bileşenin gönderdiğini input'un tipine çözülmüş ve input'un kurallarıyla denetlenmiş olarak alır ve
ziyaretçiye gösterilecek mesajla cevap verir. Bileşenden bir şey beklemeyen bir çağrı herhangi bir `HeaderAction`
olabilir.
<!-- /go -->
<!-- rust -->
`.load(...)` sayfa her açıldığında çalışır ve bir JSON nesnesi döndürür; bileşen bunu `data` olarak alır.
`.load_with_request(...)` aynısıdır, isteği de alır; örneğin etkin tenant'ı okumak için. `.calls([...])`, bileşenin
çalıştırabileceği ama başlığın yanında buton olmayan şeyleri listeler. `Action::call(name, label, run)` bir çağrı
yapar: `run`, bileşenin gönderdiğini input'a çözülmüş ve kurallarıyla denetlenmiş olarak alır ve ziyaretçiye
gösterilecek mesajla cevap verir. `Action::call_with_request` isteği de alır. Bileşenden bir şey beklemeyen bir çağrı
herhangi bir `Action::new(name, label, |_: ()| async { ... })` olabilir.
<!-- /rust -->

Bileşen sayfanın butonlarını da aynı şekilde çalıştırabilir: butonlar ve çağrılar tek bir ad listesini paylaşır, bu
yüzden bir buton ile bir çağrı aynı adı taşıyamaz. Her çağrının, bir buton gibi `page.{page}.action.{name}` izni
vardır, burada `page.packing.action.ship`; sayfanın kendi kuralı da ona uygulanır. Biri bir rolü önizlerken çağrı
çalışmaz.

### Bileşenin prop'ları

Bileşenin aldıklarının tipini `@larakit/react`'teki `PageProps<T>` verir; `T` verinin biçimidir:

| Prop | Ne olduğu |
|---|---|
| `data` | Yükleme fonksiyonunun cevabı |
| `run(name, payload?)` | Sayfanın bir çağrısını ya da butonunu, aldığı şey olarak `payload` ile çalıştırır. Mesajı ya da kırmızı hatayı gösterir, ardından `data`'yı yeniden yükler |
| `reload()` | `data`'yı yeniden yükler |
| `href(path?)` | Sayfanın adresi |
| `path` | Panelin bir sayfasında boştur |

`run` asla hata fırlatmaz. Çağrı çalıştığında `{ ok: true, message }`, çalışmadığında
`{ ok: false, status, message, errors }` döndürür: ziyaretçi çalıştıramıyorsa `status` 403'tür, payload input'un
kurallarına uymuyorsa 422'dir ve alanlara göre mesajlar `errors` içindedir. `run` önce bir şey sormaz; bir çağrı onay
gerektiriyorsa bileşeninizde sorun.

### Uygulama başlarken denetlenenler

Panel sayfayı uygulama başlarken denetler ve bir şey yanlışsa bir mesajla durur:

- Bileşenin adı `resources/js/larakit/components` içinde bir yoldur, örneğin `pages/Packing`. `../Packing` gibi
  klasörden çıkan bir ad reddedilir.
- Bileşeni olan bir sayfanın widget'ları ya da formu olamaz.
- Bileşeni olmayan bir sayfa veri yükleyemez ve çağrılara sahip olamaz.
- Bir buton ile bir çağrı aynı adı paylaşamaz.
- Bir [kaydın sayfasının](#bir-kaydn-sayfalar) bileşeni olamaz.

## Bir plugin'in sayfası

Bir [plugin](../plugins.md), plugin'in bileşenlerinin çizdiği kendi sayfalarını getirebilir. Bunlar menüde panelin
sayfalarından sonra gelir; panelin yolu, plugin'in id'si ve sayfanın adından oluşan adreste durur, örneğin
`/admin/reports/posts`, ve `page.reports/posts` gibi `page.{plugin}/{page}` iznine sahiptir. Plugin'in bileşeni
[kendi sayfanızın](#bileenin-proplar) aldığı prop'ların aynısını alır. Bir plugin'in nasıl sayfa eklediğini [Plugin'ler](../plugins.md#sayfalar) sayfası anlatır.

## Bir kaydın sayfaları

Bir ekran her kayda, panelin bir sayfasıyla aynı şekilde kurulan kendi sayfalarını verebilir: bir başlık, bir satır
metin, butonlar ve widget'lar. Burada her yazının bir "History" sayfası var:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title")).
		RecordPages(History())
}

// History, her yazının bir sayfasıdır.
func History() *larakit.Page {
	return larakit.NewPage("history", "History").
		Icon("clock").
		Widgets(larakit.Stats("about", "About", func(ctx context.Context) ([]larakit.Stat, error) {
			p := larakit.Record[models.Post](ctx)
			return []larakit.Stat{
				{Label: "Status", Value: p.Status},
				{Label: "Created", Value: p.CreatedAt.Format("2 Jan 2006")},
			}, nil
		})).
		Actions(larakit.HeaderAction("remind", "Remind the author", func(ctx context.Context) (string, error) {
			p := larakit.Record[models.Post](ctx)
			return "Reminded the author of " + p.Title + ".", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, stats, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
        .record_pages([history()])
}

/// Her yazının bir sayfası.
pub fn history() -> Page {
    Page::new("history", "History")
        .icon("clock")
        .widgets([stats("about", "About", || async {
            let post = larakit::record::<Post>()?;
            Ok(vec![
                Stat::new("Status", post.status),
                Stat::new("Created", post.created_at.strftime("%-d %b %Y").to_string()),
            ])
        })])
        .actions([Action::new("remind", "Remind the author", |_: ()| async {
            let post = larakit::record::<Post>()?;
            Ok(format!("Reminded the author of {}.", post.title))
        })])
}
```

Yazılar tablosunun her satırının ⋮ menüsünde "History" bulunur. 7 numaralı yazı için `/admin/posts/7/history`
adresini açar; yazının durumunu, tarihini ve bir "Remind the author" butonunu gösterir.

Widget'lar ve butonlar kaydı <!-- go -->`larakit.Record`<!-- /go --><!-- rust -->`larakit::record`<!-- /rust --> ile
okur. Kayıt, adresin işaret ettiği kayıttır ve ekranın okuduğu gibi okunur; bu yüzden kaydı göremeyen bir ziyaretçi
404 alır.
<!-- go -->
Bir kaydın sayfası dışında `Record` nil'dir. Bu, bir butondaki `Authorize` denetimini de kapsar; panel butonları
listelerken bu denetim kayıt olmadan çalışır.
<!-- /go -->
<!-- rust -->
Bir kaydın sayfası dışında `record` bir 404'tür. Bu, bir butondaki `authorize` denetimini de kapsar; panel butonları
listelerken bu denetim kayıt olmadan çalışır.
<!-- /rust -->

Bir kaydın sayfasının formu olmaz ve adı `edit` ya da `new` olamaz. Ziyaretçinin ekranı görebilmesi ve
`{screen}.page.{name}` iznine, burada `posts.page.history`'ye, sahip olması gerekir. Her butonun da bir izni vardır:
`posts.page.history.action.remind`.
