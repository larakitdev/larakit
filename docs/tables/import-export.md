---
title: Import and export
description: Export a table to a CSV file, and import records from one.
---

# Import and export

An exportable table has an **Export CSV** button. It downloads every record the table finds, with its tab, search,
filters and sort, one line per record and one column per table column. When rows are checked, the bulk bar has
Export CSV too, for just those. The file starts with a byte-order mark so spreadsheet programs read accents
correctly, and a value that starts with `=`, `+`, `-` or `@` gets a `'` in front, so a spreadsheet doesn't run it as
a formula.

An importable table has an **Import CSV** button. People choose a file of up to 10 MB and 5,000 rows. Its first line
names the columns, by key or by label. Your function gets each row as a map from key to text and saves it; an error
it returns is shown next to the row's number, and the other rows are still imported.

```go
// admin/categories.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Categories can be downloaded and uploaded as CSV files.
func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Columns(
			larakit.Text("name", "Name").Sortable().Searchable(),
			larakit.Text("slug", "Slug"),
		).
		Exportable().
		Importable([]larakit.ImportColumn{
			{Key: "name", Label: "Name", Required: true},
			{Key: "slug", Label: "Slug", Required: true},
		}, func(ctx context.Context, row map[string]string) error {
			return model.Create(ctx, &models.Category{Name: row["name"], Slug: row["slug"]})
		})
}
```

```rust
// src/admin/categories.rs
use larakit::{ImportColumn, Resource, text};
use laravel::model::create;

use crate::models::Category;

/// Categories can be downloaded and uploaded as CSV files.
pub fn resource() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .columns([
            text("name", "Name", |c: &Category| c.name.clone())
                .sortable(Category::name)
                .searchable(Category::name),
            text("slug", "Slug", |c: &Category| c.slug.clone()),
        ])
        .exportable()
        .importable(
            [
                ImportColumn::new("name", "Name").required(),
                ImportColumn::new("slug", "Slug").required(),
            ],
            |row| async move {
                create!(Category {
                    name: row.get("name").cloned().unwrap_or_default(),
                    slug: row.get("slug").cloned().unwrap_or_default(),
                    sort: 0,
                })
                .await?;
                Ok(())
            },
        )
}
```

A file without a required column is refused before any row is read. Export needs the screen's `view` permission and
keeps to its [query](../resources/listing-records.md#which-records-the-screen-reaches). Import needs the `create` permission and the
rule for creating, so a resource that [isn't creatable](../resources/creating-records.md#edit-only) can't import.
