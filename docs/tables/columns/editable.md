---
title: Editable columns
description: Switches, selects and text boxes that save a value right in the table.
---

# Editable columns

A column can be edited right in the table, without opening the form: a switch, a select, a text box or a number
box in the cell. The change is saved as soon as it is made. This products screen of a shop lets people rename a
product, change its stock and switch it on or off:

```go
// admin/products.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products are the shop's products. Name, stock and active can be changed in the table.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").
		Icon("tag").
		Columns(
			larakit.TextColumn("name").Sortable().Searchable().EditableText(),
			larakit.TextColumn("sku").Label("SKU").Copyable(),
			larakit.TextColumn("price").Money("EUR").Cents().End(),
			larakit.TextColumn("stock").End().EditableNumber(),
			larakit.IconColumn("active").EditableToggle(),
		).
		// Only products that are in stock can be switched on.
		AllowEditCell("active", func(_ context.Context, p *models.Product) bool { return p.Stock > 0 })
}
```

```rust
// src/admin/products.rs
use larakit::{IconColumn, Resource, TextColumn};
use laravel::model::update;

use crate::models::Product;

/// The shop's products. Name, stock and active can be changed in the table.
pub fn resource() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("tag")
        .columns([
            TextColumn::make(Product::name)
                .sortable()
                .searchable()
                .editable_text(|mut product: Product, name: String| async move {
                    update!(product { name: name }).await?;
                    Ok(product)
                }),
            TextColumn::make(Product::sku).label("SKU").copyable(),
            TextColumn::make(Product::price).money("EUR").cents().end(),
            TextColumn::make(Product::stock)
                .end()
                .editable_number(|mut product: Product, stock: f64| async move {
                    update!(product { stock: stock as i64 }).await?;
                    Ok(product)
                }),
            IconColumn::make(Product::active)
                .editable_toggle(|mut product: Product, active: bool| async move {
                    update!(product { active: active }).await?;
                    Ok(product)
                })
                // Only products that are in stock can be switched on.
                .allow_edit(|_, p: &Product| p.stock > 0),
        ])
}
```

<!-- go -->
Larakit writes the value into the model's field and saves the record, in a transaction that locks the row. The field
must fit: a `bool` for a toggle, a `string` for text, a number for a number box. A related column, such as
`category.name`, or a value that needs work before it is saved, takes a function of your own with `UpdateCell`:

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Columns(larakit.TextColumn("category.name").Label("Category").EditableText()).
	UpdateCell("category.name", func(ctx context.Context, p *models.Post, value any) error {
		name, _ := value.(string)
		c, err := model.Query[models.Category]().WhereEq("name", name).First(ctx)
		if err != nil {
			return err
		}
		p.CategoryID = &c.ID
		return nil
	})
```

Larakit saves the record after your function.
<!-- /go -->
<!-- rust -->
Each `editable_*` method takes the function that saves the new value and returns the saved record. It runs in a
transaction that locks the row, after Larakit has checked that the value has the right kind: true or false for a
toggle, text for a text box, a number for a number box, one of the choices for a select.
<!-- /rust -->

Editing a cell needs the screen's `update` permission and the rule for changing the record, and the cell's own rule
when it has one. A select offers only its choices, and any other value is refused:

```go fragment
larakit.TextColumn("status").Badge().EditableSelect(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
)
```

```rust fragment
TextColumn::make(Post::status).badge().editable_select(
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
    |mut post: Post, value: serde_json::Value| async move {
        let status = value.as_str().unwrap_or("draft").to_string();
        update!(post { status: status }).await?;
        Ok(post)
    },
)
```
