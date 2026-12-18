---
title: Bir pano
description: Panelin ilk sayfasına yazı sayılarını, günlük yazı grafiğini ve son yazıları koyun.
---

# Bir pano

Pano, panelin `/admin` adresindeki ilk sayfasıdır. Widget'lar gösterir: sayılar, grafikler ve kısa listeler olan
kartlar. Bu rehberde kurucunun oraya koyduğu iki kartı, blogun yazılarıyla ilgili üç widget'la değiştirirsiniz:

- **Posts**: kaç yazı, taslak ve yayımlanmış yazı olduğu. Her sayı yazıları açar.
- **Posts per day**: son 7 günün her birinde yazılan yazıların sütun grafiği.
- **Latest posts**: her biri bir bağlantı olan en yeni beş yazı.

Rehber [İlk kaynağınız](first-resource.md) sayfasının bittiği yerden başlar: `posts` tablosu, `Post` modeli ve Posts
ekranı. `laravel dev` çalışmaya devam etsin.

## 1. Bir stats widget'ı oluşturun

Şunu çalıştırın:

```bash
npx larakit make widget PostStats --stats
```

<!-- go -->
**Görmeniz gereken:**

```text
┌   LARAKIT   Make  widget PostStats
│
✓  Created admin/widgets/post_stats.go (go widget "post-stats").
✓  Next ─────────────────────────────────────────────────────╮
│  Listed it in admin/discovered.go.                         │
╰────────────────────────────────────────────────────────────╯
```

Komut `admin/widgets/post_stats.go` dosyasını yazdı ve `widgets.PostStats()`'ı `admin/discovered.go` içinde listeledi.
Panel `admin/widgets` içindeki widget'ları panoya kurucunun iki kartından sonra koyar (bkz.
[larakit discover](../cli/discover.md)).
<!-- /go -->
<!-- rust -->
**Görmeniz gereken:**

```text
┌   LARAKIT   Make  widget PostStats
│
✓  Created src/admin/widgets/post_stats.rs (rust widget "post-stats").
✓  Next ─────────────────────────────────────────────────────╮
│  Listed it in src/admin/discovered.rs.                     │
╰────────────────────────────────────────────────────────────╯
```

Komut `src/admin/widgets/post_stats.rs` dosyasını yazdı ve `.widget(widgets::post_stats::widget())` satırını
`src/admin/discovered.rs` içinde listeledi. Panel `src/admin/widgets` içindeki widget'ları panoya kurucunun iki
kartından sonra koyar (bkz. [larakit discover](../cli/discover.md)).
<!-- /rust -->

`/admin` adresini açın. **Görmeniz gereken:** 0 sayısını ve altında "Updated just now" yazısını gösteren üçüncü bir
kart, "Post Stats".

`--stats`, Larakit'in çizdiği bir widget yapar: siz yalnızca sayıları verirsiniz. `--stats` olmadan
`npx larakit make widget` kartın içini çizen bir React bileşeni de yazar; bkz. [Kendi widget'ınız](../widgets/custom.md).

## 2. Yazıları sayın

Widget'ın dosyasını bununla değiştirin. Veritabanındaki taslakları ve yayımlanmış yazıları sayar:

<!-- go -->
```go
// admin/widgets/post_stats.go
package widgets

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// PostStats counts the posts, the drafts and the published posts.
func PostStats() *larakit.Widget {
	return larakit.Stats("post-stats", "Posts", func(ctx context.Context) ([]larakit.Stat, error) {
		count := func(status string) (int, error) {
			return model.Query[models.Post]().WhereEq("status", status).Count(ctx)
		}
		drafts, err := count("draft")
		if err != nil {
			return nil, err
		}
		published, err := count("published")
		if err != nil {
			return nil, err
		}
		return []larakit.Stat{
			{Label: "All posts", Value: drafts + published, Icon: "file", Screen: "posts"},
			{Label: "Drafts", Value: drafts, Icon: "edit", Href: "posts?filter.status=draft"},
			{Label: "Published", Value: published, Icon: "check", Href: "posts?filter.status=published", Color: "success"},
		}, nil
	}).Wide()
}
```

`Stats` widget'ın adını, başlığını ve her sayı için bir `Stat` döndüren bir fonksiyonu alır. `Screen` sayıyı bir
ekrana, `Href` ise paneldeki herhangi bir adrese bağlar; burada filtresi ayarlanmış Posts ekranına. `Wide()` kartın
bütün genişliği kaplamasını sağlar.
<!-- /go -->
<!-- rust -->
```rust
// src/admin/widgets/post_stats.rs
use larakit::{Stat, Widget, stats};

use crate::models::Post;

/// Counts the posts, the drafts and the published posts.
pub fn widget() -> Widget {
    stats("post-stats", "Posts", || async {
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        let published = Post::query().filter(Post::status.eq("published")).count().await?;
        Ok(vec![
            Stat::new("All posts", drafts + published).icon("file").screen("posts"),
            Stat::new("Drafts", drafts).icon("edit").href("posts?filter.status=draft"),
            Stat::new("Published", published)
                .icon("check")
                .href("posts?filter.status=published")
                .color("success"),
        ])
    })
    .wide()
}
```

`stats` widget'ın adını, başlığını ve her sayı için bir `Stat` döndüren bir closure'ı alır. `.screen(...)` sayıyı
bir ekrana, `.href(...)` ise paneldeki herhangi bir adrese bağlar; burada filtresi ayarlanmış Posts ekranına.
`.wide()` kartın bütün genişliği kaplamasını sağlar.
<!-- /rust -->

**Görmeniz gereken:** adı "Posts" olan, bütün genişliği kaplayan ve üç sayı gösteren kart: All posts, Drafts ve
Published. "Drafts" üzerine tıklamak Posts ekranını yalnızca taslaklarla açar. Sayma veritabanında yapılır; böylece
kart, kaç yazı olursa olsun hızlı kalır.

## 3. Bir grafik

Larakit bar, çizgi, sütun, alan, pasta ve halka grafikler çizer. Bir grafik, her biri bir etiket ve bir değer olan
noktaların listesini alır. Bu dosyayı stats widget'ının yanında elle oluşturun; grafikler için bir komut yoktur:

<!-- go -->
```go
// admin/widgets/posts_per_day.go
package widgets

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// PostsPerDay shows how many posts were written on each of the last 7 days.
func PostsPerDay() *larakit.Widget {
	return larakit.ColumnChart("posts-per-day", "Posts per day", func(ctx context.Context) ([]larakit.Point, error) {
		today := time.Now().UTC().Truncate(24 * time.Hour)
		points := make([]larakit.Point, 0, 7)
		for i := 6; i >= 0; i-- {
			day := today.AddDate(0, 0, -i)
			n, err := model.Query[models.Post]().
				Where("created_at", ">=", day).
				Where("created_at", "<", day.AddDate(0, 0, 1)).
				Count(ctx)
			if err != nil {
				return nil, err
			}
			points = append(points, larakit.Point{Label: day.Format("Jan 2"), Value: float64(n)})
		}
		return points, nil
	})
}
```
<!-- /go -->
<!-- rust -->
```rust
// src/admin/widgets/posts_per_day.rs
use larakit::{Point, Widget, column_chart};
use laravel::time::civil::Date;
use laravel::time::tz::TimeZone;
use laravel::time::{Timestamp, ToSpan};

use crate::models::Post;

/// Shows how many posts were written on each of the last 7 days.
pub fn widget() -> Widget {
    column_chart("posts-per-day", "Posts per day", || async {
        let today = laravel::time::today();
        let mut points = Vec::new();
        for days_ago in (0..7).rev() {
            let day = today - days_ago.days();
            let n = Post::query()
                .filter(Post::created_at.ge(midnight(day)))
                .filter(Post::created_at.lt(midnight(day + 1.day())))
                .count()
                .await?;
            points.push(Point::new(day.strftime("%b %-d").to_string(), n));
        }
        Ok(points)
    })
}

/// The start of a day, in UTC.
fn midnight(day: Date) -> Timestamp {
    day.to_zoned_datetime(TimeZone::UTC)
        .expect("UTC has every midnight")
        .timestamp()
}
```
<!-- /rust -->

Altı gün öncesinden bugüne her günün yazılarını UTC olarak sayar. Elle yazılmış bir dosya, şunu çalıştırdığınızda
listeye girer:

```bash
npx larakit discover
```

**Görmeniz gereken:** panoda bir grafik kartı, "Posts per day".

## 4. Son yazılar

Bir liste widget'ı, bir modelin birkaç kaydını bir tablo gibi sütunlarla gösterir:

<!-- go -->
```go
// admin/widgets/latest_posts.go
package widgets

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// LatestPosts lists the five newest posts.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	}, larakit.Text("title", "Title"), larakit.Badge("status", "Status")).
		Screen("posts").Link("View all", "posts")
}
```

`Screen("posts")` her satırın yazısını Posts ekranında açmasını sağlar; `Link` kartın köşesine "View all" ekler.
<!-- /go -->
<!-- rust -->
```rust
// src/admin/widgets/latest_posts.rs
use larakit::{Widget, badge, list, text};

use crate::models::Post;

/// Lists the five newest posts.
pub fn widget() -> Widget {
    let newest = || Post::query().order_by(Post::created_at.desc());
    let columns = [
        text("title", "Title", |p: &Post| p.title.clone()),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ];
    list("latest", "Latest posts", 5, newest, columns)
        .screen("posts")
        .link("View all", "posts")
}
```

`.screen("posts")` her satırın yazısını Posts ekranında açmasını sağlar; `.link(...)` kartın köşesine "View all"
ekler.
<!-- /rust -->

## 5. Onları panoya koyun

Yeni kart henüz panoda değil: grafikten sonraki gibi `npx larakit discover`'ı bir kez daha çalıştırın. Panel
klasörün widget'larını adlarının sırasıyla, kurucunun iki kartından sonra gösterir. Son olarak üç widget'ı kendi
sıranızla, kurucunun iki kartının yerine panoya koyun.

<!-- go -->
`admin/admin.go` içinde `Dashboard` satırını kendi listenizle değiştirin. İçinde `discoveredWidgets()` olmadığında
listenin widget'ları ikinci kez gelmez. Kurucunun kartları dosyada `context` kullanan tek şeydi; bu yüzden onun
import'u `widgets` paketine yer açar, yoksa uygulama build olmaz ("context" imported and not used). Dosyanın şimdiki
hâlinin tamamı şudur:

```go fragment
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/admin/widgets"
	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access:    func(r *web.Request) bool { return auth.Check(r) },
		Screens:   append([]larakit.Screen{Posts()}, discoveredScreens()...),
		Pages:     discoveredPages(),
		Dashboard: []*larakit.Widget{widgets.PostStats(), widgets.PostsPerDay(), widgets.LatestPosts()},
		// Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
		Auth: larakit.Auth[models.User](),
		// larakit:roles
		// larakit:roles end
	}
}
```

`admin/widgets` içine sonradan eklediğiniz bir widget da bu listeye girer.
<!-- /go -->
<!-- rust -->
`src/admin.rs` içinde kurucunun kartlarını çıkarın ve panoyu `.discovered()`'dan sonra belirleyin: bir
`.dashboard(...)` bütün panoyu belirler, böylece onun widget'ları ikinci kez gelmez. Kurucunun kartları dosyada `Stat`
ve `stats` kullanan tek şeydi; bu yüzden `use` satırında yalnızca `Panel` kalır. Dosyanın şimdiki hâlinin tamamı
şudur:

```rust fragment
// src/admin.rs
mod discovered;
mod pages;
mod posts;
mod resources;
mod widgets;

use larakit::Panel;

use crate::models::User;
use discovered::Discovered;

pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .discovered()
        .dashboard([
            widgets::post_stats::widget(),
            widgets::posts_per_day::widget(),
            widgets::latest_posts::widget(),
        ])
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
        .screen(posts::resource())
        // larakit:roles
        // larakit:roles end
}
```

`src/admin/widgets` içine sonradan eklediğiniz bir widget da bu listeye girer.
<!-- /rust -->

Listedeki sıra, sayfadaki sıradır. **Görmeniz gereken:** `/admin` adresinde en üstte Posts kartı. Altında yan yana,
sonuncusu bugün olan yedi sütunlu "Posts per day" ve en yeni yazılarınızı durumlarıyla gösteren "Latest posts".
Grafiğin altındaki "Show as table" her günü ve sayısını listeler. Bir yazı yazın ve sayfayı yenileyin: sayı,
bugünün sütunu ve liste değişir.

## Sırada ne var

- [Roller](roles.md): kimin hangi widget'ı göreceğine karar verin.
- [Widget'lar](../widgets/overview.md) her widget türünü ve seçeneklerini anlatır: sayının altında küçük bir grafikle
  [Stats](../widgets/stats.md), her etiket için birkaç değerle [Grafikler](../widgets/charts.md),
  [Listeler](../widgets/lists.md) ve her widget'ı birlikte değiştiren [tarih filtresi](../widgets/filters.md).
