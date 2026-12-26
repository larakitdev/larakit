---
title: Repeater
description: A list of items, each with fields of its own, such as the lines of an order.
---

# Repeater

A repeater edits a list of items, each with fields of its own, such as the lines of an order. The items are cards
below each other, or the rows of a small table.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Table()` | Shows the items as the rows of a table instead of cards. |
| `ItemLabel(key)` | Uses the value of a field as the heading of each card. |
| `Collapsible()`, `Collapsed()` | Lets people close the cards, or closes them at first. |
| `Cloneable()` | Lets people copy an item. |
| `Reorderable()` | Lets people drag the items into another order. |
| `AddLabel(s)` | The label of the button that adds an item. |
| `MinItems(n)`, `MaxItems(n)` | The fewest and most items. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `table()` | Shows the items as the rows of a table instead of cards. |
| `item_label(key)` | Uses the value of a field as the heading of each card. |
| `collapsible()`, `collapsed()` | Lets people close the cards, or closes them at first. |
| `cloneable()` | Lets people copy an item. |
| `reorderable()` | Lets people drag the items into another order. |
| `add_label(s)` | The label of the button that adds an item. |
| `min_items(n)`, `max_items(n)` | The fewest and most items. |
<!-- /rust -->

```go fragment
larakit.Repeater("items", "",
	larakit.TextInput("sku").Label("SKU").Required(),
	larakit.TextInput("quantity").Integer().Min(1).Required(),
).Table().Reorderable().AddLabel("Add item").MinItems(1).MaxItems(50),
```

```rust fragment
Repeater::make(Invoice::items, [
    TextInput::keyed("sku").label("SKU").required(),
    TextInput::keyed("quantity").integer().min(1).required(),
])
.table()
.reorderable()
.add_label("Add item")
.min_items(1)
.max_items(50),
```

The value is a list of objects, one for each item, so the column is a JSON column and the input holds a list. When
your rules refuse a field of an item, the error shows under that field of that item. See [validation
errors](../validation.md).

A repeater can't hold another repeater or a file field.

The framework takes at most 1000 values in one request unless you raise `SERVER_MAX_INPUT_VARS`, and every value of
every item counts. Beyond that it refuses the save with "The POST data is too large.", so set
a limit with <!-- go -->`MaxItems`<!-- /go --><!-- rust -->`max_items`<!-- /rust --> on a repeater that can grow, or
keep long lists as [related records](../../resources/relation-managers.md).

## Who sees and changes the rows

The rows are read and saved whole. Give a rule about who may see or change them to the repeater:

```go fragment
larakit.Repeater("items", "", larakit.TextInput("sku"), larakit.TextInput("cost")).AllowSee(isBuyer),
```

```rust fragment
Repeater::make(Invoice::items, [TextInput::keyed("sku"), TextInput::keyed("cost")]).allow_see(is_buyer),
```

A field inside a row can't have a rule of its own, because an item that is moved, added or taken out has no old item to
take a value back from. The panel refuses to start when a field of a row
has <!-- go -->`AllowSee`, `AllowChange`, `Hidden`, `HiddenOn`, `VisibleOn`, `Disabled` or `DisabledOn`<!-- /go --><!-- rust -->`allow_see`, `allow_change`, `hidden`, `hidden_on`, `visible_on`, `disabled` or `disabled_on`<!-- /rust -->, or when
it is a password in the form of a screen or a page.

Whoever sees the repeater gets everything its items hold, also a key that no field of the row shows, and whoever may
change it may send any key that the item's type in your input has. Keep what they may not see or change in a column of
its own, or work it out on the server when the record is saved, such as a price from the product.

## Selects in a row

A select that asks the server can sit in the rows of a repeater, such as the product of each line of an order. It works
in the form of a screen and of a [relation manager](../../resources/relation-managers.md). Its options come from
`/admin/api/orders/options/items/product_id`, and who may ask follows the repeater: those who may fill in the form.
A select of a row can also add an option with <!-- go -->`Creating`<!-- /go --><!-- rust -->`creating`<!-- /rust -->, as
described in [selects and relations](../selects/relations.md#create-a-new-option). Someone who only looks at an order
sees the product's label in each row.

```go
// admin/orders.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/db"

	"github.com/larakitdev/larakit-go/internal/doccheck/app/models"
)

// Orders is the screen of orders. Each line of an order chooses a product.
func Orders() *larakit.Resource[models.Order] {
	return larakit.For[models.Order]("orders", "Orders").Icon("cart").
		Columns(larakit.TextColumn("number")).
		Form(fillOrder,
			larakit.TextInput("number").Required(),
			larakit.SelectFrom[models.Customer]("customer_id", "Customer", "name", nil).Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "new", Label: "New"},
				larakit.Choice{Value: "paid", Label: "Paid"},
			).Default("new").Required(),
			larakit.TextInput("total").Integer().Min(0),
			larakit.Repeater("items", "",
				larakit.SelectFrom[models.Product]("product_id", "", "name", nil).Required(),
				larakit.TextInput("quantity").Integer().Min(1).Required(),
			).Table().MinItems(1),
		)
}

// fillOrder copies the validated input to the order, rows included.
func fillOrder(in models.OrderInput, o *models.Order) {
	o.Number, o.Status, o.Total, o.CustomerID = in.Number, in.Status, in.Total, in.CustomerID
	items := db.NewJSON(append([]models.OrderLine{}, in.Items...))
	o.Items = &items
}
```

```rust
// src/admin/orders.rs
use larakit::{Choice, Repeater, Resource, Select, SelectFrom, TextColumn, TextInput};
use laravel::db::Json;
use laravel::model::{create, update};
use laravel::time::Timestamp;

use crate::models::{Customer, Order, OrderInput, Product};

/// The screen of orders. Each line of an order chooses a product.
pub fn orders() -> Resource<Order> {
    Resource::new("orders", "Orders", Order::query)
        .icon("cart")
        .columns([TextColumn::make(Order::number)])
        .form(
            [
                TextInput::make(Order::number).required(),
                SelectFrom::make(Order::customer_id, Customer::query, Customer::name)
                    .label("Customer")
                    .required(),
                Select::make(Order::status)
                    .choices([Choice::new("new", "New"), Choice::new("paid", "Paid")])
                    .default_value("new")
                    .required(),
                TextInput::make(Order::total).integer().min(0),
                Repeater::make(
                    Order::items,
                    [
                        SelectFrom::keyed("product_id", Product::query, Product::name).required(),
                        TextInput::keyed("quantity").integer().min(1).required(),
                    ],
                )
                .table()
                .min_items(1),
            ],
            create_order,
            update_order,
        )
}

/// Makes a new order from the validated input, rows included.
async fn create_order(input: OrderInput) -> laravel::Result<Order> {
    create!(Order {
        number: input.number,
        customer_id: input.customer_id,
        status: input.status,
        total: input.total,
        placed_at: Timestamp::now(),
        items: Some(Json(input.items.unwrap_or_default())),
    })
    .await
}

/// Changes the order being edited, rows included.
async fn update_order(mut order: Order, input: OrderInput) -> laravel::Result<Order> {
    update!(order {
        number: input.number,
        customer_id: input.customer_id,
        status: input.status,
        total: input.total,
        items: Some(Json(input.items.unwrap_or_default())),
    })
    .await?;
    Ok(order)
}
```

<!-- go -->
In a row the select is made as everywhere, with `SelectFrom`. `SelectMany` is not allowed there.
<!-- /go -->
<!-- rust -->
In a row the select is made with `keyed`: `SelectFrom::keyed(key, query, name)` or
`SelectSearch::keyed(key, search, find)`. `SelectMany` is not allowed there.
<!-- /rust -->

The forms of [actions](../../actions/modals.md#a-form-in-an-action) and [pages](../../configuration/page-forms.md)
don't ask the server, so they refuse a select that does, a select that adds options and a hidden field in a repeater's
row when the panel starts. Every form refuses a select that chooses from a relationship (`SelectMany`) in a row.
