---
title: Large tables
description: Keep tables, search and dashboards fast when a table has a million records.
---

# Large tables

A table of a million records answers in tens of milliseconds, as long as the database can help. This page is for
when your tables grow: which indexes to add, which options cost the most, and what to leave to your web server.

Larakit does its part by itself. It reads one page of records at a time, loads relationships for the whole page in
one query, so the number of queries doesn't grow with the rows, and orders every page so that one index can serve it.
The rest is indexes, and a little care with search, related columns and dashboards.

## Index what people sort and filter by, with the key

When a table is sorted by a column, records with the same value follow their key, in the same direction. So
`sort=-created_at` orders by `created_at desc, id desc`. An index on the column together with the key serves the
whole order, and the database reads only one page of it.

Give every sortable and filterable column such an index: `(title, id)`, `(status, id)`, `(created_at, id)`. Index
foreign keys such as `user_id` and `category_id` too: filters, related columns and relationships all look records up
by them.

<!-- go -->
Create the migration with `go run . make:migration create_posts_table`, then fill it in:
<!-- /go -->
<!-- rust -->
Create the migration with `cargo run -- make:migration create_posts_table`, then fill it in:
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

The default sort of a screen is the order of every first visit, so its index matters most.

## A screen that stays fast

This screen of posts sorts and filters only by indexed columns, keeps its pages small and leaves out the records a
visitor may not see in the query itself:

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

Open the screen: the first page has 25 posts, and the visitor can choose 50 or 100 below the table. Every page counts
the records that the search and filters find, for the number of pages; with indexes on the filtered columns, that
count stays fast. Keep the largest page size modest: every row is sent to the browser and drawn.

<!-- go -->
Leave records out with `Query`, as above, rather than with `AllowViewRecord`. `AllowViewRecord` runs on the rows of
a page after they are read, so many hidden records make short pages and wrong counts. See
[Permissions](permissions.md#records-a-visitor-may-not-see).
<!-- /go -->
<!-- rust -->
Leave records out with `.query(...)`, as above, rather than with `.allow_view_record(...)`. That one runs on the rows
of a page after they are read, so many hidden records make short pages and wrong counts. See
[Permissions](permissions.md#records-a-visitor-may-not-see).
<!-- /rust -->

## Search

The table's search finds text anywhere in a value, ignoring case: a `like '%text%'`. An ordinary index can't help with
that, so search reads every row. On a few thousand records that is fine. On a million, use PostgreSQL's `pg_trgm`,
with one index for each searchable column:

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

On PostgreSQL the search is an `ilike` on the column itself, which this index serves.

The search also treats Turkish letters as their plain ones: `ı`, `İ`, `I` and `i` are one letter, and so are `ç`
and `c`, `ğ` and `g`, `ö` and `o`, `ş` and `s`, `ü` and `u`. When the search text has one of the letters `i`, `c`,
`g`, `o`, `s` or `u` (in any of their forms), the index finds the rows that match the other letters, and only those
rows are checked for these. So the index helps as long as the text has three letters in a row that aren't among them:
`tanb` in `istanbul`, but nothing in `fiil`. Check your own searches with `explain analyze` on a copy of the real
data.

Only searchable columns are searched, so mark the ones people look for and leave out the rest. The panel's global
search, at the top of every page, runs the search of every globally searchable screen and takes the five newest
records of each, so the same advice holds there. It searches only once two letters are typed.

## Related columns

A column such as `user.name` shows a value of another table. Showing it is cheap: the relationship is loaded once
for the whole page.

Sorting or searching by it is not. The database has to look up the author of every post, which takes up to a few
seconds at a million rows, even with indexes. Make such a column sortable or searchable only when people need it.
That is <!-- go -->`Sortable()` and `Searchable()` on a related key<!-- /go --><!-- rust -->`.sortable_by(...)` and `.searchable_by(...)`<!-- /rust -->;
see [Columns](resources/columns.md).

## Bulk actions

A bulk action takes at most 500 records that the visitor ticked, or, with "Select all", at most 5000 of those that
the search and filters find. For more, run the work in a queued job.

## Dashboards

A widget's function runs every time someone opens the dashboard, and again on every poll. Let the database count and
add up, and only the number comes back:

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

Don't load every order to count them in code. When you need rows, such as for a value per day, select only the
columns you use and only the days the dashboard shows. A list widget loads at most its limit, which is at most 100.
See [Dashboards](dashboards.md#keep-it-fast).

## Polling

A table or a widget can load itself again and again:

<!-- go -->
| | Method | Shortest time |
|---|---|---|
| Table | `Poll(10 * time.Second)` | 1 second |
| Widget | `Poll(30 * time.Second)` | 5 seconds |
<!-- /go -->
<!-- rust -->
| | Method | Shortest time |
|---|---|---|
| Table | `.poll(Duration::from_secs(10))` | 1 second |
| Widget | `.poll(30)`, in seconds | 5 seconds |
<!-- /rust -->

Every time is a new request with all its queries, for every person who has the page open. Ten people on a dashboard
with four widgets that poll every 5 seconds make eight requests a second. Choose the longest time that still feels
fresh, and poll only what changes. A widget polls only while the page is visible.

## Compression

A page of 100 rows is mostly repeated JSON keys, which gzip or brotli make many times smaller. Larakit doesn't
compress its answers: in production, turn compression on where your application meets the internet. That is
usually the reverse proxy in front of it, such as nginx, Caddy or a CDN, and it then covers the panel's pages, its
JSON and the Vite build alike.

<!-- go -->
Without a proxy, wrap the application's handler in a compression middleware of your own choice.
<!-- /go -->
<!-- rust -->
Without a proxy, add a tower layer such as `tower_http::compression::CompressionLayer` as middleware.
<!-- /rust -->

In nginx, for example:

```nginx
gzip on;
gzip_types application/json text/css application/javascript;
```

Vite's build output in `public/build` is static: let the proxy serve it with long cache times.
