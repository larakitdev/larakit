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
  <source media="(prefers-color-scheme: dark)" srcset="../../images/dashboard-dark.png">
  <img alt="İstatistikler, bir çizgi grafik, çubuklar, sütunlar ve bir halka grafik içeren bir Larakit panosu" src="../../images/dashboard.png">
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
			}, larakit.TextColumn("title"), larakit.TextColumn("user.name").Label("Author")).Link("View all", "posts"),
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Point, Stat, TextColumn, bar_chart, list, stats};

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
                    TextColumn::make(Post::title),
                    TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author"),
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

## Her widget'ın seçenekleri

<!-- go -->
| Metot | Ne yapar |
|---|---|
| `Wide()` | Widget'ı sayfa genişliğinde yapar |
| `Link(label, href)` | Widget'ın üst köşesine "View all" gibi bir bağlantı ekler. Daha fazlası için yeniden çağırın. Başka bir siteye giden bağlantı (`https://...`) yeni sekmede açılır |
| `Screen(name)` | Bir listenin satırlarının kayıtlarını o ekranda açmasını sağlar. Yalnızca listeler |
| `Poll(30 * time.Second)` | Sayfa görünür olduğu sürece widget'ı tekrar tekrar yükler. En kısa süre 5 saniyedir |
| `Empty(text)` | Widget'ın verisi olmadığında "No data" yerine söylediği |
| `Filters(...)` | Widget'ın kendi filtre kontrolleri; bkz. [Widget filtreleri](filters.md#widget-filtreleri) |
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
| `.filters([...])` | Widget'ın kendi filtre kontrolleri; bkz. [Widget filtreleri](filters.md#widget-filtreleri) |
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
`widget.{name}` izni de sorulur; bkz. [İzinler](../users/permissions.md).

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
Bkz. [Filtreler](../tables/filters/overview.md).

## Hızlı tutun

Bir widget'ın fonksiyonu biri panoyu her açtığında, her yoklamada ve tarihlerin ya da filtrelerin her değişiminde
yeniden çalışır. Saymayı veritabanına bırakın:

- Bütün kayıtları yükleyip kodda toplamak yerine veritabanında <!-- go -->`Count` ve `Sum` ile<!-- /go --><!-- rust -->`count()` ve `sum(...)` ile<!-- /rust -->
  sayın ve toplayın.
- Satırlara gerçekten ihtiyacınız olduğunda yalnızca kullandığınız sütunları ve yalnızca seçilen tarihleri seçin.
- `status` ve `created_at` gibi filtrelediğiniz sütunlara bir index verin.
- Yalnızca değişeni yoklayın ve hâlâ güncel hissettiren en uzun süreyi seçin.

Daha fazlası [Büyük tablolar](../advanced/large-tables.md) sayfasında.
