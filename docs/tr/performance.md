---
title: Büyük tablolar
description: Bir tabloda bir milyon kayıt olduğunda tabloları, aramayı ve panoları hızlı tutun.
---

# Büyük tablolar

Bir milyon kayıtlık bir tablo, veritabanı yardım edebildiği sürece onlarca milisaniyede cevap verir. Bu sayfa
tablolarınız büyüdüğünde işinize yarar: hangi index'leri eklemeli, hangi seçenekler en pahalı ve neyi web sunucunuza
bırakmalı.

Larakit kendi payına düşeni kendisi yapar. Kayıtları her seferinde bir sayfa okur, ilişkileri bütün sayfa için tek
sorguda yükler (böylece sorgu sayısı satırlarla birlikte artmaz) ve her sayfayı tek bir index'in karşılayabileceği
şekilde sıralar. Geri kalanı index'ler ve arama, ilişkili sütunlar ve panolar konusunda biraz dikkattir.

## İnsanların sıraladığı ve filtrelediği alanları anahtarla birlikte index'leyin

Bir tablo bir sütuna göre sıralandığında, aynı değere sahip kayıtlar aynı yönde anahtarlarına göre sıralanır. Yani
`sort=-created_at`, `created_at desc, id desc` olarak sıralar. Sütun ile anahtarı birlikte içeren bir index bütün
sıralamayı karşılar ve veritabanı yalnızca onun bir sayfasını okur.

Sıralanabilir ve filtrelenebilir her sütuna böyle bir index verin: `(title, id)`, `(status, id)`, `(created_at, id)`.
`user_id` ve `category_id` gibi foreign key'leri de index'leyin: filtreler, ilişkili sütunlar ve ilişkiler kayıtları
hep bunlarla arar.

<!-- go -->
Migration'ı `go run . make:migration create_posts_table` ile oluşturun, sonra doldurun:
<!-- /go -->
<!-- rust -->
Migration'ı `cargo run -- make:migration create_posts_table` ile oluşturun, sonra doldurun:
<!-- /rust -->

```go
// database/migrations/2026_01_01_000000_create_posts_table.go
package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPostsTable(ctx context.Context) error {
	return schema.Create(ctx, "posts", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Index()
		table.ForeignID("category_id").Nullable().Index()
		table.String("title")
		table.String("status")
		table.Timestamps()
		// One index for each order and filter of the table, ending with the key.
		table.Index("title", "id")
		table.Index("status", "id")
		table.Index("created_at", "id")
	})
}
```

```rust
// database/migrations/2026_01_01_000000_create_posts_table.rs
use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("posts", |table| {
            table.id();
            table.foreign_id("user_id").index();
            table.foreign_id("category_id").nullable().index();
            table.string("title");
            table.string("status");
            table.timestamps();
            // One index for each order and filter of the table, ending with the key.
            table.index(["title", "id"]);
            table.index(["status", "id"]);
            table.index(["created_at", "id"]);
        })
        .await
}
```

Bir ekranın varsayılan sıralaması her ilk ziyaretin sıralamasıdır; bu yüzden en çok onun index'i önemlidir.

## Hızlı kalan bir ekran

Bu yazılar ekranı yalnızca index'li sütunlara göre sıralar ve filtreler, sayfalarını küçük tutar ve bir ziyaretçinin
göremeyeceği kayıtları doğrudan sorguda dışarıda bırakır:

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"

	"app/models"
)

// Posts shows each author their own posts, newest first.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Badge("status", "Status"),
			// Shown, but not sortable or searchable: see Related columns.
			larakit.Text("user.name", "Author"),
			larakit.Text("created_at", "Created").DateTime().Sortable(),
		).
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"}, larakit.Choice{Value: "published", Label: "Published"}),
		).
		DefaultSort("-created_at").
		PerPage(25, 50, 100).
		DefaultPerPage(25).
		// The database leaves out other authors' posts, so pages and counts stay right.
		Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.WhereEq("user_id", auth.ID(ctx))
		})
}
```

```rust
// src/admin/posts.rs
use larakit::{Choice, Resource, badge, select_filter, text};

use crate::models::Post;

/// Shows each author their own posts, newest first.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            badge("status", "Status", |p: &Post| p.status.clone()),
            // Shown, but not sortable or searchable: see Related columns.
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            text("created_at", "Created", |p: &Post| p.created_at.to_string())
                .date_time()
                .sortable(Post::created_at),
        ])
        .filters([select_filter(
            "status",
            "Status",
            Post::status,
            [
                Choice::new("draft", "Draft"),
                Choice::new("published", "Published"),
            ],
        )])
        .default_sort("-created_at")
        .per_page([25, 50, 100])
        .default_per_page(25)
        // The database leaves out other authors' posts, so pages and counts stay right.
        .query(|request, q| {
            let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
            q.filter(Post::user_id.eq(id.unwrap_or_default()))
        })
}
```

Ekranı açın: ilk sayfada 25 yazı var ve ziyaretçi tablonun altından 50 ya da 100 seçebilir. Her sayfa, sayfa sayısı
için arama ve filtrelerin bulduğu kayıtları sayar; filtrelenen sütunlarda index'ler varsa bu sayım hızlı kalır. En
büyük sayfa boyutunu makul tutun: her satır tarayıcıya gönderilir ve çizilir.

<!-- go -->
Kayıtları `AllowViewRecord` ile değil, yukarıdaki gibi `Query` ile dışarıda bırakın. `AllowViewRecord` bir sayfanın
satırları okunduktan sonra onlar üzerinde çalışır; bu yüzden çok sayıda gizli kayıt kısa sayfalara ve yanlış
sayımlara yol açar. Bkz. [İzinler](permissions.md#ziyaretinin-gremeyecei-kaytlar).
<!-- /go -->
<!-- rust -->
Kayıtları `.allow_view_record(...)` ile değil, yukarıdaki gibi `.query(...)` ile dışarıda bırakın. O metot bir
sayfanın satırları okunduktan sonra onlar üzerinde çalışır; bu yüzden çok sayıda gizli kayıt kısa sayfalara ve yanlış
sayımlara yol açar. Bkz. [İzinler](permissions.md#ziyaretinin-gremeyecei-kaytlar).
<!-- /rust -->

## Arama

Tablonun araması metni bir değerin herhangi bir yerinde, büyük/küçük harfe bakmadan bulur: bir `like '%text%'`.
Sıradan bir index buna yardım edemez; bu yüzden arama her satırı okur. Birkaç bin kayıtta bu sorun değildir. Bir
milyonda PostgreSQL'in `pg_trgm` eklentisini, aranabilir her sütun için bir index ile kullanın:

```go
// database/migrations/2026_01_02_000000_add_search_to_posts_table.go
package migrations

import (
	"context"

	"go.laravel.com/db"
)

func addSearchToPostsTable(ctx context.Context) error {
	if _, err := db.Exec(ctx, "create extension if not exists pg_trgm"); err != nil {
		return err
	}
	_, err := db.Exec(ctx, "create index posts_title_trgm on posts using gin (title gin_trgm_ops)")
	return err
}
```

```rust
// database/migrations/2026_01_02_000000_add_search_to_posts_table.rs
use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.query("create extension if not exists pg_trgm")
        .statement()
        .await?;
    tx.query("create index posts_title_trgm on posts using gin (title gin_trgm_ops)")
        .statement()
        .await?;
    Ok(())
}
```

PostgreSQL'de arama, sütunun kendisi üzerinde bir `ilike`'tır ve bu index onu karşılar.

Arama Türkçe harfleri sade karşılıkları gibi de görür: `ı`, `İ`, `I` ve `i` tek bir harftir; `ç` ve `c`, `ğ` ve `g`,
`ö` ve `o`, `ş` ve `s`, `ü` ve `u` da öyle. Arama metninde `i`, `c`, `g`, `o`, `s` ya da `u` harflerinden biri (hangi
biçimde olursa olsun) varsa index diğer harflerle eşleşen satırları bulur ve yalnızca bu satırlar bu harfler için
kontrol edilir. Yani metinde bunlardan olmayan art arda üç harf olduğu sürece index yardım eder: `istanbul` içinde
`tanb`, ama `fiil` içinde hiçbir şey. Kendi aramalarınızı gerçek verinin bir kopyası üzerinde `explain analyze` ile
kontrol edin.

Yalnızca aranabilir sütunlarda arama yapılır; bu yüzden insanların aradıklarını işaretleyin, kalanını dışarıda
bırakın. Her sayfanın üstündeki global arama, global olarak aranabilir her ekranın aramasını çalıştırır ve her
birinin en yeni beş kaydını alır; aynı tavsiye orada da geçerlidir. Arama ancak iki harf yazıldıktan sonra yapılır.

## İlişkili sütunlar

`user.name` gibi bir sütun başka bir tablonun değerini gösterir. Onu göstermek ucuzdur: ilişki bütün sayfa için bir
kez yüklenir.

Ona göre sıralamak ya da aramak ise ucuz değildir. Veritabanı her yazının yazarını aramak zorundadır; bu da bir
milyon satırda, index'lerle bile, birkaç saniyeye kadar sürer. Böyle bir sütunu yalnızca insanlar ihtiyaç
duyduğunda sıralanabilir ya da aranabilir yapın. Bunun için <!-- go -->ilişkili bir anahtar üzerinde `Sortable()` ve `Searchable()`<!-- /go --><!-- rust -->`.sortable_by(...)` ve `.searchable_by(...)`<!-- /rust -->
kullanılır; bkz. [Sütunlar](resources/columns.md).

## Toplu aksiyonlar

Bir toplu aksiyon, ziyaretçinin işaretlediği en fazla 500 kaydı ya da "Select all" ile arama ve filtrelerin
bulduklarından en fazla 5000 tanesini alır. Daha fazlası için işi kuyruktaki bir job'da çalıştırın.

## Panolar

Bir widget'ın fonksiyonu, biri panoyu her açtığında ve her yoklamada yeniden çalışır. Saymayı ve toplamayı
veritabanına bırakın, geriye yalnızca sayı dönsün:

```go
// admin/widgets.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Sales counts the paid orders and adds up their totals in the database.
func Sales() *larakit.Widget {
	return larakit.Stats("sales", "Sales", func(ctx context.Context) ([]larakit.Stat, error) {
		paid := model.Query[models.Order]().WhereEq("status", "paid")
		orders, err := paid.Count(ctx)
		if err != nil {
			return nil, err
		}
		cents, err := paid.Sum[int64](ctx, "total")
		return []larakit.Stat{
			{Label: "Paid orders", Value: orders, Icon: "check"},
			{Label: "Revenue", Value: float64(cents) / 100},
		}, err
	})
}
```

```rust
// src/admin/widgets.rs
use larakit::{Stat, Widget, stats};

use crate::models::Order;

/// Counts the paid orders and adds up their totals in the database.
pub fn sales() -> Widget {
    stats("sales", "Sales", || async {
        let paid = || Order::query().filter(Order::status.eq("paid"));
        let orders = paid().count().await?;
        let cents: i64 = paid().sum(Order::total).await?.unwrap_or(0);
        Ok(vec![
            Stat::new("Paid orders", orders).icon("check"),
            Stat::new("Revenue", cents as f64 / 100.0),
        ])
    })
}
```

Siparişleri kodda saymak için hepsini yüklemeyin. Satırlara ihtiyacınız olduğunda, örneğin günlük bir değer için,
yalnızca kullandığınız sütunları ve yalnızca panonun gösterdiği günleri seçin. Bir liste widget'ı en fazla kendi
limiti kadar, yani en fazla 100 kayıt yükler. Bkz. [Panolar](dashboards.md#hzl-tutun).

## Yoklama

Bir tablo ya da bir widget kendini tekrar tekrar yükleyebilir:

<!-- go -->
| | Metot | En kısa süre |
|---|---|---|
| Tablo | `Poll(10 * time.Second)` | 1 saniye |
| Widget | `Poll(30 * time.Second)` | 5 saniye |
<!-- /go -->
<!-- rust -->
| | Metot | En kısa süre |
|---|---|---|
| Tablo | `.poll(Duration::from_secs(10))` | 1 saniye |
| Widget | `.poll(30)`, saniye cinsinden | 5 saniye |
<!-- /rust -->

Her seferi, sayfayı açık tutan her kişi için bütün sorgularıyla yeni bir istektir. Her 5 saniyede yoklayan dört
widget'lı bir panoda on kişi saniyede sekiz istek yapar. Hâlâ güncel hissettiren en uzun süreyi seçin ve yalnızca
değişeni yoklayın. Bir widget yalnızca sayfa görünürken yoklar.

## Sıkıştırma

100 satırlık bir sayfa çoğunlukla tekrarlanan JSON anahtarlarıdır; gzip ya da brotli bunu kat kat küçültür. Larakit
cevaplarını sıkıştırmaz: production'da sıkıştırmayı uygulamanızın internetle buluştuğu yerde açın. Bu genellikle
önündeki reverse proxy'dir (nginx, Caddy ya da bir CDN gibi) ve böylece panelin sayfalarını, JSON'unu ve Vite build'ini
aynı şekilde kapsar.

<!-- go -->
Proxy yoksa uygulamanın handler'ını seçtiğiniz bir sıkıştırma middleware'iyle sarın.
<!-- /go -->
<!-- rust -->
Proxy yoksa middleware olarak `tower_http::compression::CompressionLayer` gibi bir tower layer'ı ekleyin.
<!-- /rust -->

Örneğin nginx'te:

```nginx
gzip on;
gzip_types application/json text/css application/javascript;
```

`public/build` içindeki Vite build çıktısı statiktir: proxy'nin onu uzun cache süreleriyle sunmasını sağlayın.
