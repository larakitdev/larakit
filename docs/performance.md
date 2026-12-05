---
title: Large tables
description: Keep tables, search and dashboards fast when a table has a million records.
---

# Large tables

A table of a million records answers in tens of milliseconds, as long as the database can help. Larakit does its
part: it reads one page at a time, loads relationships up front so the number of queries doesn't grow with the rows,
and orders every page in a way that one index can serve. The rest is indexes, and a little care in dashboards.

## Index what people sort and filter by, with the key

When a table is sorted by a column, records with the same value follow their key, in the same direction. So
`sort=-created_at` orders by `created_at desc, id desc`. An index on the column together with the key serves the
whole order, and the database can read only one page of it.

Give every sortable and filterable column such an index: `(title, id)`, `(status, id)`, `(created_at, id)`. Also index
foreign keys such as `user_id` and `topic_id`: filters, related columns and relationships all look records up by them.

```go
func createPosts(ctx context.Context) error {
	return schema.Create(ctx, "posts", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("user_id").Index()
		t.ForeignID("topic_id").Index()
		t.String("title")
		t.String("status")
		t.Timestamps()
		t.Index("title", "id")
		t.Index("status", "id")
		t.Index("created_at", "id")
	})
}
```

```rust
pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("posts", |table| {
            table.id();
            table.foreign_id("user_id").index();
            table.foreign_id("topic_id").index();
            table.string("title");
            table.string("status");
            table.timestamps();
            table.index(["title", "id"]);
            table.index(["status", "id"]);
            table.index(["created_at", "id"]);
        })
        .await
}
```

The <!-- go -->`DefaultSort`<!-- /go --><!-- rust -->`default_sort`<!-- /rust --> of a screen is the order of every first visit, so its index matters most.

## Search

The table's search finds text anywhere in a value, ignoring case: a `like '%text%'`. An ordinary index can't help with
that, so search reads every row. On a few thousand records that is fine. On a million, use PostgreSQL's `pg_trgm`:

```go
func searchIndex(ctx context.Context) error {
	if _, err := db.Exec(ctx, "create extension if not exists pg_trgm"); err != nil {
		return err
	}
	_, err := db.Exec(ctx, "create index posts_title_trgm on posts using gin (title gin_trgm_ops)")
	return err
}
```

```rust
pub async fn search_index(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.query("create extension if not exists pg_trgm").statement().await?;
    tx.query("create index posts_title_trgm on posts using gin (title gin_trgm_ops)")
        .statement()
        .await?;
    Ok(())
}
```

Make one index for each searched column, on the column itself, as above. The search uses `ilike` on the column, so
this index serves it.

Search also treats `I`, `ı`, `İ` and `i` as one letter, and ignores the case of `Ç Ğ Ö Ş Ü`. When the search text has
one of these letters, the index finds the rows that match the other letters, and only those rows are checked for the
Turkish ones. The index helps as long as the text has three letters in a row that aren't among them: `stanbul` in
`istanbul`, but nothing in `fiil`. Check your own searches with `explain analyze` on a copy of the real data.

Only columns marked <!-- go -->`Searchable`<!-- /go --><!-- rust -->`searchable`<!-- /rust --> are searched, so mark the ones people look for and leave out
the rest. The panel's global search runs the search of every globally searchable screen, so the same advice holds
there. It searches only once at least two letters are typed.

## Related columns

A column such as `user.name` shows a value of another table. Showing it is cheap: the relationship is loaded once for
the whole page.

Sorting or searching by it is not. The database has to look up the author of every post, which takes up to a few
seconds at a million rows, even with indexes. Make such a column sortable or searchable only when people need it.
That is <!-- go -->`Sortable()` and `Searchable()` on a related key<!-- /go --><!-- rust -->`sortable_by` and `searchable_by`<!-- /rust -->.
See [Columns](resources/columns.md).

## Pages

<!-- go -->
A table never loads more than one page. `PerPage(25, 50, 100)` sets the sizes a visitor may choose, and
`DefaultPerPage` the first one. Keep the largest size modest: every row is sent and drawn. See
[Tables](resources/tables.md).
<!-- /go -->
<!-- rust -->
A table never loads more than one page. `per_page([25, 50, 100])` sets the sizes a visitor may choose, and
`default_per_page` the first one. Keep the largest size modest: every row is sent and drawn. See
[Tables](resources/tables.md).
<!-- /rust -->

Each page also counts the records that the search and filters find, for the number of pages. With indexes on the
filtered columns, that count stays fast.

<!-- go -->
`AllowViewRecord` runs on the rows of a page after they are read. To leave out many records, narrow the query
instead, so the database does it. `Query` can do that for each visitor; see
[Permissions](permissions.md#records-a-visitor-may-not-see).
<!-- /go -->
<!-- rust -->
`allow_view_record` runs on the rows of a page after they are read. To leave out many records, narrow the query
instead, so the database does it. `.query(...)` can do that for each visitor; see
[Permissions](permissions.md#records-a-visitor-may-not-see).
<!-- /rust -->

A bulk action takes at most 500 chosen records, or, with "all", at most 5000 of those the search and filters find.

## Dashboards

A widget's function runs every time someone opens the dashboard. Let the database count:

```go
// The database counts. Only the number comes back.
drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
```

```rust
// The database counts. Only the number comes back.
let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
```

Don't load every post to count them in code. The same goes for sums and averages, such as <!-- go -->`Sum`<!-- /go --><!-- rust -->`sum`<!-- /rust -->:
let the database add up. When you need rows, such as for a value per day, select only the columns you use and only
the dates the dashboard shows. A <!-- go -->`List`<!-- /go --><!-- rust -->`list`<!-- /rust --> widget loads at most its limit, which is at most 100.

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
