---
title: Panolar
description: Panelin ilk sayfasında istatistikler, grafikler, listeler, widget filtreleri ve bir tarih filtresi; kendi bileşenlerinizin çizdiği widget'lar.
---

# Panolar

Pano panelin ilk sayfasıdır, `/admin` adresindedir. Widget'ları barındırır: sayılar, grafikler, kısa listeler ve
kendi React bileşenlerinizin çizdiği widget'lar. Her widget kendi başına yüklenir; bu yüzden yavaş ya da bozuk bir
widget diğerlerini asla bekletmez. Sayılar, çubuklar, dilimler ve satırlar arkalarındaki kayıtlara bağlanabilir;
üstteki bir tarih filtresi de her widget'ı ziyaretçinin seçtiği günlere daraltabilir.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/dashboard-dark.png">
  <img alt="İstatistikler, bir çizgi grafik, çubuklar, sütunlar ve bir halka grafik içeren bir Larakit panosu" src="../images/dashboard.png">
</picture>

Widget'ı olmayan bir panel bunun yerine ilk ekranıyla açılır.

## İlk pano

Bu panel bir blogun panosuyla açılır: kaç yazı olduğu, duruma göre yazılar ve en son beş yazı.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin, which opens on a dashboard of the blog's posts.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
		Dashboard: []*larakit.Widget{
			larakit.Stats("posts", "Posts", func(ctx context.Context) ([]larakit.Stat, error) {
				n, err := model.Query[models.Post]().Count(ctx)
				return []larakit.Stat{{Label: "Posts", Value: n, Icon: "file", Href: "posts"}}, err
			}).Wide(),
			larakit.BarChart("by-status", "Posts by status", func(ctx context.Context) ([]larakit.Point, error) {
				var points []larakit.Point
				for _, status := range []string{"draft", "published"} {
					n, err := model.Query[models.Post]().WhereEq("status", status).Count(ctx)
					if err != nil {
						return nil, err
					}
					points = append(points, larakit.Point{Label: status, Value: float64(n), Href: "posts?filter.status=" + status})
				}
				return points, nil
			}),
			larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
				return q.OrderByDesc("created_at")
			}, larakit.Text("title", "Title"), larakit.Text("user.name", "Author")).Link("View all", "posts"),
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Point, Stat, bar_chart, list, stats, text};

use crate::models::{Post, User};

/// The admin panel at /admin, which opens on a dashboard of the blog's posts.
pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .dashboard([
            stats("posts", "Posts", || async {
                let n = Post::query().count().await?;
                Ok(vec![Stat::new("Posts", n).icon("file").href("posts")])
            })
            .wide(),
            bar_chart("by-status", "Posts by status", || async {
                let mut points = Vec::new();
                for status in ["draft", "published"] {
                    let n = Post::query().filter(Post::status.eq(status)).count().await?;
                    points.push(Point::new(status, n).href(format!("posts?filter.status={status}")));
                }
                Ok(points)
            }),
            list(
                "latest",
                "Latest posts",
                5,
                || Post::query().with(Post::user).order_by(Post::created_at.desc()),
                [
                    text("title", "Title", |p: &Post| p.title.clone()),
                    text("user.name", "Author", |p: &Post| p.user.name.clone()),
                ],
            )
            .link("View all", "posts"),
        ])
}
```

`/admin` adresini açın: yazı sayısı en üstte boydan boya uzanır, çubuk grafik ve liste onun altında yan yana durur.
Sayıya ya da "View all" bağlantısına tıklamak yazılar ekranını, bir çubuğa tıklamak da o durumdaki yazıları açar.

<!-- go -->
Widget'lar `Dashboard` içine konur. Sıra sayfadaki sıradır; geniş bir widget kendi satırını alır, diğerleri bir
satırda ikişer durur.
<!-- /go -->
<!-- rust -->
Widget'ları `.dashboard([...])` alır. Sıra sayfadaki sıradır; geniş bir widget kendi satırını alır, diğerleri bir
satırda ikişer durur.
<!-- /rust -->

Her widget'ın bir adı ve bir etiketi vardır. Ad, widget'ın adresinin ve izninin (`widget.{name}`) parçasıdır; bu
yüzden benzersiz olmalı ve küçük harfler, rakamlar ve tirelerden oluşmalıdır. Etiket widget'ın başlığıdır.

Bir widget'a verdiğiniz fonksiyon, widget her gösterildiğinde, isteyen ziyaretçi için sunucuda çalışır. Bir hata
döndürürse yalnızca o widget, yeniden deneme butonuyla birlikte bir mesaj gösterir.

Bir pano büyür; bu yüzden her widget'a, `npx larakit make widget` komutunun yaptığı gibi, kendi dosyasını verin. Bu
sayfanın geri kalanı böyle yapar:
<!-- go -->
bir widget, `admin/<name>.go` içinde `func Overview() *larakit.Widget` gibi bir fonksiyondur ve panel onu
`Dashboard: []*larakit.Widget{Overview()}` içinde listeler.
<!-- /go -->
<!-- rust -->
bir widget, `src/admin/<name>.rs` içinde `pub fn widget() -> Widget` fonksiyonudur ve panel onu `src/admin.rs`
dosyasının en üstünde `mod overview;` ve `.dashboard([overview::widget()])` ile listeler.
<!-- /rust -->

## Widget türleri

<!-- go -->
| Fonksiyon | Gösterdiği |
|---|---|
| `Stats` | Her biri bir ikon, bir not ve küçük bir trend çizgisiyle bir ya da daha fazla sayı |
| `LineChart` | Bir değerin nasıl değiştiği, en eski nokta önce |
| `AreaChart` | Aynısı, çizginin altındaki alan dolu |
| `BarChart` | Yatay çubuklar olarak yan yana değerler |
| `ColumnChart` | Dikey çubuklarda değerler, çoğu zaman her gün ya da ay için bir tane |
| `DoughnutChart`, `PieChart` | Bir bütünün nasıl bölündüğü |
| `LineSeries`, `AreaSeries`, `BarSeries`, `ColumnSeries` | Her etiket için en fazla 4 değer, örneğin günlük taslak ve yayınlanmış yazılar |
| `List` | Bir modelin en fazla 100 kaydı, sütunlarda |
| `ComponentWidget` | Uygulamanızın bir bileşeninin çizdiği kendi veriniz |
| `CustomWidget` | Bir plugin'in bileşeninin çizdiği kendi veriniz |
<!-- /go -->
<!-- rust -->
| Fonksiyon | Gösterdiği |
|---|---|
| `stats` | Her biri bir ikon, bir not ve küçük bir trend çizgisiyle bir ya da daha fazla sayı |
| `line_chart` | Bir değerin nasıl değiştiği, en eski nokta önce |
| `area_chart` | Aynısı, çizginin altındaki alan dolu |
| `bar_chart` | Yatay çubuklar olarak yan yana değerler |
| `column_chart` | Dikey çubuklarda değerler, çoğu zaman her gün ya da ay için bir tane |
| `doughnut_chart`, `pie_chart` | Bir bütünün nasıl bölündüğü |
| `line_series`, `area_series`, `bar_series`, `column_series` | Her etiket için en fazla 4 değer, örneğin günlük taslak ve yayınlanmış yazılar |
| `list` | Bir modelin en fazla 100 kaydı, sütunlarda |
| `component_widget` | Uygulamanızın bir bileşeninin çizdiği kendi veriniz |
| `custom_widget` | Bir plugin'in bileşeninin çizdiği kendi veriniz |

Her birinin, `stats_with_request` gibi, fonksiyonu `&Request` alan bir `_with_request` ikizi vardır: widget'ın
filtrelerini, giriş yapmış kullanıcıyı ya da tenant'ı okumak için.
<!-- /rust -->

## İstatistikler

Bir istatistik widget'ı bir sıra sayı gösterir. Bu widget yazıları ve taslakları sayar ve çalışan Larakit sürümünü
gösterir:

```go
// admin/overview.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Overview counts the posts and the drafts, and shows the running Larakit.
func Overview() *larakit.Widget {
	return larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		posts, err := model.Query[models.Post]().Count(ctx)
		if err != nil {
			return nil, err
		}
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		return []larakit.Stat{
			{Label: "Posts", Value: posts, Icon: "file", Href: "posts"},
			{Label: "Drafts", Value: drafts, Icon: "edit", Href: "posts?filter.status=draft", Color: "warning", Note: "waiting to be published"},
			{Label: "Larakit", Value: larakit.Version(), Icon: "package"},
		}, nil
	}).Wide()
}
```

```rust
// src/admin/overview.rs
use larakit::{Stat, Widget, stats};

use crate::models::Post;

/// Counts the posts and the drafts, and shows the running Larakit.
pub fn widget() -> Widget {
    stats("overview", "Overview", || async {
        let posts = Post::query().count().await?;
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        Ok(vec![
            Stat::new("Posts", posts).icon("file").href("posts"),
            Stat::new("Drafts", drafts)
                .icon("edit")
                .href("posts?filter.status=draft")
                .color("warning")
                .note("waiting to be published"),
            Stat::new("Larakit", larakit::version()).icon("package"),
        ])
    })
    .wide()
}
```

Taslakların notu sarı görünür; sayılarına tıklamak yazılar ekranını taslak filtresi açık olarak açar. Bir sayı
ziyaretçinin dilinde biçimlendirilir ve büyükse kısaltılır (12.3K); tam sayı fareyle üzerine gelince görünür.

<!-- go -->
| `Stat` alanı | Ne yapar |
|---|---|
| `Label` | Sayının üstündeki metin |
| `Value` | Bir sayı ya da `larakit.Version()` gibi bir metin |
| `Icon` | Etiketin yanında bir ikon, örneğin `file` ya da `users` |
| `Note` | Değerin altında küçük bir metin |
| `Color` | Notu ve trend çizgisini renklendirir: `gray`, `primary`, `info`, `success`, `warning` ya da `danger` |
| `Chart` | Sayının altında küçük bir trend çizgisi, en eski değer önce |
| `Screen` | Sayının bağlandığı ekran, adıyla |
| `Href` | Sayının bunun yerine bağlandığı yer, örneğin `posts?filter.status=draft`; bkz. [Bağlantılar](#tablolara-balantlar) |
<!-- /go -->
<!-- rust -->
| `Stat` metodu | Ne yapar |
|---|---|
| `Stat::new(label, value)` | Sayının üstündeki metin ve sayı ya da `larakit::version()` gibi bir metin |
| `.icon(name)` | Etiketin yanında bir ikon, örneğin `file` ya da `users` |
| `.note(text)` | Değerin altında küçük bir metin |
| `.color(tone)` | Notu ve trend çizgisini renklendirir: `gray`, `primary`, `info`, `success`, `warning` ya da `danger` |
| `.chart(values)` | Sayının altında küçük bir trend çizgisi, en eski değer önce |
| `.screen(name)` | Sayının bağlandığı ekran, adıyla |
| `.href(address)` | Sayının bunun yerine bağlandığı yer, örneğin `posts?filter.status=draft`; bkz. [Bağlantılar](#tablolara-balantlar) |
<!-- /rust -->

Başka bir renk ya da sonlu bir sayı olmayan bir trend değeri, istatistiği adıyla söyleyen bir mesajla widget'ı
başarısız kılar. Önceki döneme göre değişim için bir alan yoktur: onu [tarih filtresiyle](#tarih-filtresi) hesaplayıp
nota yazın, oradaki örneğin yaptığı gibi.

## Grafikler

Bir grafik bir nokta listesi alır. Bir nokta bir çubuk, bir çizginin bir noktası ya da bir dilimdir; bir etiketi,
bir değeri ve isterseniz tıklanınca açılan bir adresi vardır. Bu halka grafik bir mağazanın siparişlerini duruma göre
gösterir:

```go
// admin/orders_by_status.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// OrdersByStatus splits the orders by their status. A click on a slice opens those orders.
func OrdersByStatus() *larakit.Widget {
	return larakit.DoughnutChart("orders-by-status", "Orders by status", func(ctx context.Context) ([]larakit.Point, error) {
		var points []larakit.Point
		for _, status := range []string{"pending", "paid", "shipped", "cancelled"} {
			n, err := model.Query[models.Order]().WhereEq("status", status).Count(ctx)
			if err != nil {
				return nil, err
			}
			points = append(points, larakit.Point{Label: status, Value: float64(n), Href: "orders?filter.status=" + status})
		}
		return points, nil
	})
}
```

```rust
// src/admin/orders_by_status.rs
use larakit::{Point, Widget, doughnut_chart};

use crate::models::Order;

/// Splits the orders by their status. A click on a slice opens those orders.
pub fn widget() -> Widget {
    doughnut_chart("orders-by-status", "Orders by status", || async {
        let mut points = Vec::new();
        for status in ["pending", "paid", "shipped", "cancelled"] {
            let n = Order::query().filter(Order::status.eq(status)).count().await?;
            points.push(Point::new(status, n).href(format!("orders?filter.status={status}")));
        }
        Ok(points)
    })
}
```

Halka grafik ortasında toplamı ve bir açıklama (legend) gösterir. Çubuk grafik dışındaki her grafiğin altında, ekran
okuyucular ve kesin sayılar için her etiketi ve değeri listeleyen bir tablo vardır. Bir halka ya da pasta grafikte
sıfırın altında değer olamaz. 4 dilimden sonra en küçükler birlikte "Other" olarak gösterilir; tablo yine her birini
listeler. Sonlu bir sayı olmayan bir değer (NaN ya da sonsuz) widget'ı başarısız kılar. Noktası olmayan bir grafik ya
da değerlerinin toplamı 0 olan bir halka grafik, kendi yerinde "No data" gösterir.

### Her etiket için birden fazla değer

Bir seri grafiği her etiket için, her biri kendi renginde ve bir açıklamayla, en fazla 4 değer gösterir: her gün
taslak ve yayınlanmış yazılar ya da bu yılın satışları geçen yılınkilerin yanında. Fonksiyon etiketleri ve serileri
döndürür; her serinin her etiket için, aynı sırada, bir değeri vardır.

Bu sütun grafiği [tarih filtresinin](#tarih-filtresi) her gününde yazılan taslak ve yayınlanmış yazıları gösterir:

```go
// admin/posts_per_day.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// PostsPerDay shows the drafts and the published posts written on each day the dashboard shows.
func PostsPerDay() *larakit.Widget {
	return larakit.ColumnSeries("posts-per-day", "Posts per day", func(ctx context.Context) ([]string, []larakit.Series, error) {
		days := larakit.Dates(ctx).Days()
		labels := make([]string, len(days))
		drafts := larakit.Series{Label: "Drafts", Values: make([]float64, len(days))}
		published := larakit.Series{Label: "Published", Values: make([]float64, len(days))}
		for i, day := range days {
			labels[i] = day.Format("Jan 2")
			next := day.AddDate(0, 0, 1)
			onDay := func(status string) (float64, error) {
				n, err := model.Query[models.Post]().WhereEq("status", status).
					Where("created_at", ">=", day).Where("created_at", "<", next).Count(ctx)
				return float64(n), err
			}
			var err error
			if drafts.Values[i], err = onDay("draft"); err != nil {
				return nil, nil, err
			}
			if published.Values[i], err = onDay("published"); err != nil {
				return nil, nil, err
			}
		}
		return labels, []larakit.Series{drafts, published}, nil
	}).Wide()
}
```

```rust
// src/admin/posts_per_day.rs
use larakit::{Series, Widget, column_series, dates};
use laravel::time::civil::Date;
use laravel::time::tz::TimeZone;
use laravel::time::{Timestamp, ToSpan};

use crate::models::Post;

/// Shows the drafts and the published posts written on each day the dashboard shows.
pub fn widget() -> Widget {
    column_series("posts-per-day", "Posts per day", || async {
        let (mut labels, mut drafts, mut published) = (Vec::new(), Vec::new(), Vec::new());
        for day in dates().days() {
            let (from, until) = (midnight(day), midnight(day + 1.day()));
            let on = |status: &'static str| {
                Post::query()
                    .filter(Post::status.eq(status))
                    .filter(Post::created_at.ge(from))
                    .filter(Post::created_at.lt(until))
            };
            labels.push(day.strftime("%b %-d").to_string());
            drafts.push(on("draft").count().await?);
            published.push(on("published").count().await?);
        }
        Ok((
            labels,
            vec![Series::new("Drafts", drafts), Series::new("Published", published)],
        ))
    })
    .wide()
}

/// The start of a day, in UTC as the dashboard's days are.
fn midnight(day: Date) -> Timestamp {
    day.to_zoned_datetime(TimeZone::UTC)
        .expect("UTC has every midnight")
        .timestamp()
}
```

<!-- go -->
Bir `Series` kendi `Color` değerini (bir ton) de seçebilir; çizgiler ve alanlar için de `Fill` ile altındaki alanı
doldurabilir, `Smooth` ile eğrisini yumuşatabilir. Aynı `Stack` adına sahip seriler üst üste çizilir.
<!-- /go -->
<!-- rust -->
Widget üzerinde `.stacked(true)` serileri üst üste çizer.
<!-- /rust -->
4'ten fazla seri ya da etiket sayısından farklı sayıda değeri olan bir seri widget'ı başarısız kılar.

## Listeler

Bir liste, bir modelin 1 ile 100 arasındaki bir sayıya kadar kaydını sütunlarda gösterir. Sorgusu kayıtları seçer ve
sıralar; sütunları bir tablonunkilerle aynıdır (bkz. [Sütunlar](resources/columns.md)).

```go
// admin/latest_posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// LatestPosts lists the five newest posts. A click on one opens it on the posts screen.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest-posts", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	},
		larakit.Text("title", "Title"),
		larakit.Text("user.name", "Author"),
		larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
		larakit.Text("created_at", "Written").Since(),
	).Screen("posts").Link("View all", "posts")
}
```

```rust
// src/admin/latest_posts.rs
use larakit::{Widget, badge, list, text};

use crate::models::Post;

/// Lists the five newest posts. A click on one opens it on the posts screen.
pub fn widget() -> Widget {
    list(
        "latest-posts",
        "Latest posts",
        5,
        || Post::query().with(Post::user).order_by(Post::created_at.desc()),
        [
            text("title", "Title", |p: &Post| p.title.clone()),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("created_at", "Written", |p: &Post| p.created_at.to_string()).since(),
        ],
    )
    .screen("posts")
    .link("View all", "posts")
}
```

<!-- go -->
`user.name` gibi sütun anahtarlarındaki ilişkiler bütün liste için tek seferde yüklenir. `Screen("posts")` her
satırın kaydını o ekranda açmasını sağlar. Yazılar ekranını göremeyen bir ziyaretçi listeyi de görmez.
<!-- /go -->
<!-- rust -->
Sütunların okuduğu ilişkileri, buradaki `.with(Post::user)` gibi, sorguda yükleyin. `.screen("posts")` her satırın
kaydını o ekranda açmasını sağlar. Yazılar ekranını göremeyen bir ziyaretçi listeyi de görmez.
<!-- /rust -->
Kayıtları bu şekilde yalnızca bir liste açabilir.

## Kendi bileşeninizin çizdiği bir widget

Türlerden hiçbiri uymadığında istediğiniz veriyi gönderin ve onu uygulamanızın bir React bileşeniyle çizin. İki
dosyayı da komut satırı sizin için yazar:

```bash
npx larakit make widget Revenue
```

<!-- go -->
`admin/revenue.go` ve `resources/js/larakit/components/widgets/Revenue.tsx` dosyalarını yazar ve `Revenue()`
çağrısını `admin/admin.go` içindeki `Dashboard` listesine ekler. Sonra bunları doldurun. Burada sunucu ödenmiş
siparişleri toplar:
<!-- /go -->
<!-- rust -->
`src/admin/revenue.rs` ve `resources/js/larakit/components/widgets/Revenue.tsx` dosyalarını yazar ve
`src/admin.rs` içine `mod revenue;` ile `.dashboard([...])` içine `revenue::widget()` ekler. Sonra bunları doldurun.
Burada sunucu ödenmiş siparişleri toplar:
<!-- /rust -->

```go
// admin/revenue.go
package admin

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Revenue is drawn by resources/js/larakit/components/widgets/Revenue.tsx, with what its function answers as data.
func Revenue() *larakit.Widget {
	return larakit.ComponentWidget("revenue", "Revenue", "widgets/Revenue", func(ctx context.Context) (map[string]any, error) {
		orders, err := model.Query[models.Order]().WhereEq("status", "paid").Count(ctx)
		if err != nil {
			return nil, err
		}
		cents, err := model.Query[models.Order]().WhereEq("status", "paid").Sum[int64](ctx, "total")
		return map[string]any{"cents": cents, "orders": orders}, err
	}).Poll(time.Minute)
}
```

```rust
// src/admin/revenue.rs
use larakit::{Widget, component_widget};
use serde_json::json;

use crate::models::Order;

/// Drawn by resources/js/larakit/components/widgets/Revenue.tsx, with what its function answers as data.
pub fn widget() -> Widget {
    component_widget("revenue", "Revenue", "widgets/Revenue", || async {
        let paid = || Order::query().filter(Order::status.eq("paid"));
        let orders = paid().count().await?;
        let cents: i64 = paid().sum(Order::total).await?.unwrap_or(0);
        Ok(json!({ "cents": cents, "orders": orders }))
    })
    .poll(60)
}
```

bileşen de bu cevabı `data` olarak alır:

```tsx
// resources/js/larakit/components/widgets/Revenue.tsx
import type { ComponentWidgetProps } from '@larakit/react';

/** What the server's function answers. */
type Data = { cents: number; orders: number };

/** The revenue of the paid orders. Larakit draws the card and its title, this draws what is in it. */
export default function Revenue({ data }: ComponentWidgetProps<Data>) {
    const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR' });
    return (
        <div>
            <p className="text-3xl font-semibold tabular-nums">{money.format(data.cents / 100)}</p>
            <p className="muted mt-1 text-sm">from {data.orders} paid orders</p>
        </div>
    );
}
```

Widget diğerleri gibi, "Revenue" başlıklı, içinde tutarın olduğu bir karttır. Kartı, başlığı, bileşeninizin
etrafındaki bağlantıları ve filtreleri, yüklenirken gösterilen yer tutucuyu ve başarısız olduğunda çıkan mesajı
Larakit çizer; poll ayarının söylediği gibi her dakika yeniden sorar. Widget, genişliği, bağlantıları, filtreleri ve
kimin gördüğü gibi [bir widget'ın her seçeneğini](#her-widgetn-seenekleri) alır ve panoda olduğu gibi bir
[sayfada](panel/pages.md#widgetlar) da çalışır.

`@larakit/react` paketindeki `ComponentWidgetProps<T>`, `T` verinin şekli olmak üzere bileşenin aldıklarının
tiplerini verir: `data`, fonksiyonun seçilen tarihler ve filtreler için verdiği cevap; `reload()` ise sunucuya
yeniden sorar. Bir widget'ın `run` fonksiyonu yoktur: veri gösterir; bir şeyi değiştiren butonların yeri bir
sayfadır. Bütün bir sayfayı bileşeninizle çizmek için bkz. [Kendi sayfanız](panel/pages.md#kendi-sayfanz).

Ad, yani `widgets/Revenue`, dosyanın `resources/js/larakit/components` içindeki `.tsx` uzantısız yoludur; dosya
eksikse bunu `npx larakit doctor` söyler. `laravel dev` çalışırken siz bileşeni değiştirdikçe Vite kartı günceller.

<!-- go -->
Böyle bir widget yapmanın tek yolu `ComponentWidget` fonksiyonudur: `CustomWidget("component", ...)` uygulama
başlarken reddedilir, çünkü `CustomWidget` plugin'lerin widget'ları içindir.
<!-- /go -->
<!-- rust -->
Böyle bir widget yapmanın tek yolu `component_widget` fonksiyonudur: `custom_widget("component", ...)` uygulama
başlarken reddedilir, çünkü `custom_widget` plugin'lerin widget'ları içindir.
<!-- /rust -->

### Plugin'lerden gelen widget'lar

Bir plugin kendine ait bir widget türü getirebilir, örneğin Stars plugin'inin ortalama puanı. Widget plugin'in
bileşenini, `stars/average`, adıyla verir ve ona veri gönderir:

```go fragment
larakit.CustomWidget("stars/average", "rating", "Average rating", func(ctx context.Context) (map[string]any, error) {
	return map[string]any{"average": 4.2, "max": 5}, nil
}),
```

```rust fragment
custom_widget("stars/average", "rating", "Average rating", || async {
    Ok(json!({ "average": 4.2, "max": 5 }))
}),
```

Bkz. [Plugin'ler](plugins.md).

## Her widget'ın seçenekleri

<!-- go -->
| Metot | Ne yapar |
|---|---|
| `Wide()` | Widget'ı sayfa genişliğinde yapar |
| `Link(label, href)` | Widget'ın üst köşesine "View all" gibi bir bağlantı ekler. Daha fazlası için yeniden çağırın. Başka bir siteye giden bağlantı (`https://...`) yeni sekmede açılır |
| `Screen(name)` | Bir listenin satırlarının kayıtlarını o ekranda açmasını sağlar. Yalnızca listeler |
| `Poll(30 * time.Second)` | Sayfa görünür olduğu sürece widget'ı tekrar tekrar yükler. En kısa süre 5 saniyedir |
| `Empty(text)` | Widget'ın verisi olmadığında "No data" yerine söylediği |
| `Filters(...)` | Widget'ın kendi filtre kontrolleri; bkz. [Widget filtreleri](#widget-filtreleri) |
| `DeferFilters()` | Widget'ı yeni filtrelerle yüklemeden önce Apply'a tıklanmasını bekler |
| `Assistive(text)` | Ekran okuyucular için widget'ın bir açıklaması |
| `Allow(func(ctx) bool)` | Widget'ı kimin görebileceğine karar verir. Varsayılan, paneldeki herkes |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `.wide()` | Widget'ı sayfa genişliğinde yapar |
| `.link(label, href)` | Widget'ın üst köşesine "View all" gibi bir bağlantı ekler. Daha fazlası için yeniden çağırın. Başka bir siteye giden bağlantı (`https://...`) yeni sekmede açılır |
| `.screen(name)` | Bir listenin satırlarının kayıtlarını o ekranda açmasını sağlar. Yalnızca listeler |
| `.poll(30)` | Sayfa görünür olduğu sürece widget'ı belirtilen saniyede bir tekrar tekrar yükler. En kısa süre 5 saniyedir |
| `.empty(text)` | Widget'ın verisi olmadığında "No data" yerine söylediği |
| `.filters([...])` | Widget'ın kendi filtre kontrolleri; bkz. [Widget filtreleri](#widget-filtreleri) |
| `.defer_filters(true)` | Widget'ı yeni filtrelerle yüklemeden önce Apply'a tıklanmasını bekler |
| `.assistive(text)` | Ekran okuyucular için widget'ın bir açıklaması |
| `.stacked(true)` | Bir seri grafiğinin serilerini üst üste çizer |
| `.allow(\|request\| bool)` | Widget'ı kimin görebileceğine karar verir. Varsayılan, paneldeki herkes |
<!-- /rust -->

Bu widget taslakları her 30 saniyede bir sayar, yalnızca id'si 1 olan kullanıcı için:

```go
// admin/draft_queue.go
package admin

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"

	"app/models"
)

// DraftQueue counts the drafts every 30 seconds, for the editor in chief.
func DraftQueue() *larakit.Widget {
	return larakit.Stats("draft-queue", "Drafts", func(ctx context.Context) ([]larakit.Stat, error) {
		n, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		return []larakit.Stat{{Label: "Waiting", Value: n, Icon: "clock"}}, err
	}).
		Poll(30 * time.Second).
		Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" })
}
```

```rust
// src/admin/draft_queue.rs
use larakit::{Stat, Widget, stats};

use crate::models::Post;

/// Counts the drafts every 30 seconds, for the editor in chief.
pub fn widget() -> Widget {
    stats("draft-queue", "Drafts", || async {
        let n = Post::query().filter(Post::status.eq("draft")).count().await?;
        Ok(vec![Stat::new("Waiting", n).icon("clock")])
    })
    .poll(30)
    .allow(|request| larakit::user_id(request) == Some("1"))
}
```

Bir ziyaretçinin göremeyeceği bir widget onun panosundan çıkarılır ve adresi 403 döner. Bu kuralın yanında
`widget.{name}` izni de sorulur; bkz. [İzinler](permissions.md).

## Widget filtreleri

Bir widget'ın kendine ait filtreleri olabilir: üst köşesinde yalnızca o widget'ı değiştiren select'ler. Fonksiyon
seçilen değeri okur; hiçbir şey seçilmemişse filtrenin varsayılanını alır.

```go
// admin/order_count.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// OrderCount counts the orders of the status that its filter chooses.
func OrderCount() *larakit.Widget {
	return larakit.Stats("order-count", "Orders", func(ctx context.Context) ([]larakit.Stat, error) {
		q := model.Query[models.Order]()
		if status := larakit.WidgetFilter(ctx, "status"); status != "" {
			q = q.WhereEq("status", status)
		}
		n, err := q.Count(ctx)
		return []larakit.Stat{{Label: "Orders", Value: n, Icon: "cart"}}, err
	}).
		Filters(larakit.FilterSpec{
			Name: "status", Label: "Status", Default: "paid",
			Options: []larakit.Choice{
				{Value: "pending", Label: "Pending"},
				{Value: "paid", Label: "Paid"},
				{Value: "shipped", Label: "Shipped"},
			},
		}).
		Empty("No orders of this status").
		Assistive("The number of orders of the chosen status")
}
```

```rust
// src/admin/order_count.rs
use larakit::{Choice, Stat, Widget, select_filter, stats_with_request};

use crate::models::Order;

/// Counts the orders of the status that its filter chooses.
pub fn widget() -> Widget {
    stats_with_request("order-count", "Orders", |request| {
        let status = larakit::widget_filter(request, "status");
        async move {
            let mut q = Order::query();
            if let Some(status) = status {
                q = q.filter(Order::status.eq(status));
            }
            let n = q.count().await?;
            Ok(vec![Stat::new("Orders", n).icon("cart")])
        }
    })
    .filters([select_filter(
        "status",
        "Status",
        Order::status,
        [
            Choice::new("pending", "Pending"),
            Choice::new("paid", "Paid"),
            Choice::new("shipped", "Shipped"),
        ],
    )])
    .empty("No orders of this status")
    .assistive("The number of orders of the chosen status")
}
```

Widget'ın köşesine bir Status select'i gelir. "Shipped" seçmek widget'ı gönderilmiş siparişlerle yeniden yükler;
diğer widget'lar olduğu gibi kalır. <!-- go -->`DeferFilters()`<!-- /go --><!-- rust -->`.defer_filters(true)`<!-- /rust --> ile
widget, ziyaretçi Apply'a tıklayana kadar bekler.

<!-- go -->
`WidgetFilter` tarayıcının gönderdiği değeri ya da filtrenin `Default` değerini okur. Bir karşılaştırmadan fazlası için
kullanmadan önce onu her girdi gibi kontrol edin.
<!-- /go -->
<!-- rust -->
`larakit::widget_filter` tarayıcının gönderdiği değeri ya da `None` okur. Bir karşılaştırmadan fazlası için
kullanmadan önce onu her girdi gibi kontrol edin.
<!-- /rust -->

## Tablolara bağlantılar

Bir istatistiğin ya da bir noktanın adresi ve bir widget'ın bağlantıları, panelde `posts` ya da `posts/12` gibi bir
adres ya da `http:`, `https:`, `mailto:` veya `/` ile başlayan bir adres alır. Bir ekranın adresi, tablosunun neyle
başlayacağını seçebilir:

```text
posts?search=release&sort=-created_at&filter.status=draft
```

`filter.{key}` ekranın bir filtresidir; birden fazla değer için tekrarlanır, örneğin
`posts?filter.status=draft&filter.status=published`. Bir tarih filtresi iki gün alır:
`posts?filter.created_at=2026-01-01&filter.created_at=2026-01-31`. Bilinmeyen filtreler ve sıralamalar yok sayılır.
Bkz. [Filtreler](resources/filters.md).

## Tarih filtresi

Panonun üstündeki bir tarih filtresi, ziyaretçinin her widget'ın göstereceği günleri seçmesini sağlar. Panel onu
açar ve son kaç günle başlayacağını söyler:

```go
// admin/admin.go
package admin

import (
	"context"
	"fmt"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin. Its dashboard starts with the last 30 days.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:      "Admin",
		Path:      "/admin",
		Access:    func(r *web.Request) bool { return auth.Check(r) },
		Auth:      larakit.Auth[models.User](),
		Dates:     30,
		Dashboard: []*larakit.Widget{NewPosts()},
	}
}

// NewPosts counts the posts of the chosen days, and compares them with as many days before.
func NewPosts() *larakit.Widget {
	return larakit.Stats("new-posts", "New posts", func(ctx context.Context) ([]larakit.Stat, error) {
		d := larakit.Dates(ctx)
		now, err := postsIn(d).Count(ctx)
		if err != nil {
			return nil, err
		}
		before, err := postsIn(d.Previous()).Count(ctx)
		if err != nil {
			return nil, err
		}
		color := "success"
		if now < before {
			color = "danger"
		}
		note := fmt.Sprintf("%+d on the %d days before", now-before, len(d.Days()))
		return []larakit.Stat{{Label: "New posts", Value: now, Icon: "file", Note: note, Color: color}}, nil
	})
}

// postsIn finds the posts created in a range of days.
func postsIn(d larakit.DateRange) *model.Builder[models.Post] {
	return model.Query[models.Post]().Where("created_at", ">=", d.From).Where("created_at", "<", d.Until)
}
```

```rust
// src/admin.rs
use larakit::{DateRange, Panel, Stat, Widget, dates, stats};
use laravel::db::Builder;

use crate::models::{Post, User};

/// The admin panel at /admin. Its dashboard starts with the last 30 days.
pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .dates(30)
        .dashboard([new_posts()])
}

/// Counts the posts of the chosen days, and compares them with as many days before.
fn new_posts() -> Widget {
    stats("new-posts", "New posts", || async {
        let d = dates();
        let now = posts_in(d).count().await?;
        let before = posts_in(d.previous()).count().await?;
        let change = now as i64 - before as i64;
        Ok(vec![
            Stat::new("New posts", now)
                .icon("file")
                .note(format!("{change:+} on the {} days before", d.days().len()))
                .color(if now < before { "danger" } else { "success" }),
        ])
    })
}

/// The posts created in a range of days.
fn posts_in(d: DateRange) -> Builder<Post> {
    Post::query()
        .filter(Post::created_at.ge(d.from()))
        .filter(Post::created_at.lt(d.until()))
}
```

Panonun başlığına "Last 30 days" olarak ayarlı bir tarih filtresi gelir. Daha kısa aralıklar, bu ay, bu yıl ve iki
tarih seçilen "Custom" seçeneğini de sunar. Widget o günlerin yeni yazılarını, sayının altında yeşil renkte "+4 on
the 30 days before" ile gösterir. Ziyaretçi başka günler seçtiğinde her widget onlar için yeniden yüklenir. Seçim
tarayıcı sekmesi için tutulur; ziyaretçi panoya döndüğünde hâlâ oradadır.

Gün sayısı 1 ile 366 arasındadır; varsayılan olan 0, tarih filtresi yok demektir. Tarihleri kullanıp kullanmayacağına
her widget kendisi karar verir.
<!-- go -->
Onları `larakit.Dates(ctx)` ile okur; bu, tarih filtresi olmayan bir panoda son 7 günü verir.

| `DateRange` alanı ya da metodu | Ne olduğu |
|---|---|
| `From` | İlk günün başlangıcı |
| `Until` | Son günden sonraki günün başlangıcı; bu yüzden `<` ile karşılaştırın |
| `Days()` | Her gün, en eski önce, gece yarısında |
| `Previous()` | Karşılaştırmak için bundan hemen önceki aynı uzunluktaki aralık |
<!-- /go -->
<!-- rust -->
Onları `larakit::dates()` ile okur; bu, tarih filtresi olmayan bir panoda son 7 günü verir.

| `DateRange` metodu | Ne olduğu |
|---|---|
| `.from()` | İlk günün başlangıcı |
| `.until()` | Son günden sonraki günün başlangıcı; bu yüzden `lt` ile karşılaştırın |
| `.days()` | Her gün, en eski önce, bir `Vec<Date>` olarak |
| `.previous()` | Karşılaştırmak için bundan hemen önceki aynı uzunluktaki aralık |

`dates()` widget'ın kendi task'ında çalışır. Widget'ın spawn ettiği bir task son 7 günü alır; bu yüzden önce
aralığı okuyun ve onu aktarın.
<!-- /rust -->

Günler UTC gece yarısında başlar; ilk ve son gün ikisi de sayılır. Tarayıcı her widget'a
`?from=2026-01-01&to=2026-01-31` ile sorar. Yanlış bir tarih, sondan sonra gelen bir ilk gün ya da 10 yıldan uzun
bir aralık, fonksiyonunuz çalışmadan önce 422 döner.

## Panoyu kendiniz çizin

Panoyu üç [layout parçası](panel/parts.md) çizer ve kendi bileşenleriniz bunlardan herhangi birini devralabilir:

| Parça | Ne çizer | Props tipi | Ne alır |
|---|---|---|---|
| `dashboard` | Widget'ların grid'i | `DashboardProps` | `widgets`, `Widget` |
| `widget` | Gösterdiğinin etrafında tek bir widget | `WidgetProps` | `widget`, `children` |
| `stat` | Bir istatistik widget'ının tek bir sayısı | `StatProps` | `stat`, `href?` |

Her biri ayrıca Larakit'in kendi çizimi olan `Default` değerini alır. Bu `stat` bileşeni rengi `danger` olan her
sayının etrafına kırmızı bir çerçeve koyar, diğerlerini olduğu gibi bırakır:

```tsx
// resources/js/larakit/components/parts/Stat.tsx
import type { StatProps } from '@larakit/react';

/** A number of a stats widget: a red frame when it is bad news. */
export default function Stat(props: StatProps) {
    if (props.stat.color !== 'danger') return <props.Default {...props} />;
    return (
        <div className="rounded-(--lk-radius) p-2 ring-2 ring-red-500">
            <props.Default {...props} />
        </div>
    );
}
```

`npx larakit ui publish stat` dosyayı yazar ve parçayı paneldeki bu dosyaya verir:

```go fragment
Parts: map[string]string{"stat": "parts/Stat"},
```

```rust fragment
.part("stat", "parts/Stat")
```

Parçaları kim çizerse çizsin, tarih filtresi ve panonun başlığı Larakit'in kalır.

## Hızlı tutun

Bir widget'ın fonksiyonu biri panoyu her açtığında, her yoklamada ve tarihlerin ya da filtrelerin her değişiminde
yeniden çalışır. Saymayı veritabanına bırakın:

- Bütün kayıtları yükleyip kodda toplamak yerine veritabanında <!-- go -->`Count` ve `Sum` ile<!-- /go --><!-- rust -->`count()` ve `sum(...)` ile<!-- /rust -->
  sayın ve toplayın.
- Satırlara gerçekten ihtiyacınız olduğunda yalnızca kullandığınız sütunları ve yalnızca seçilen tarihleri seçin.
- `status` ve `created_at` gibi filtrelediğiniz sütunlara bir index verin.
- Yalnızca değişeni yoklayın ve hâlâ güncel hissettiren en uzun süreyi seçin.

Daha fazlası [Büyük tablolar](performance.md) sayfasında.
