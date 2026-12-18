---
title: Relation managers
description: Show and manage a record's related records, such as a customer's orders, on the record's own page.
---

# Relation managers

A relation manager shows the records that belong to one record, such as the orders of a customer, as a table on that
customer's page. People search, sort and filter them, create new ones and change or delete them there, without
leaving the customer. Use one when the related records are mostly managed from their parent.

A relation manager is a resource of its own, the child, given to the parent resource. Everything the child's table
and form can do works inside the parent's page, kept to the records of that one parent.

## A complete example

This customers screen of a shop has a form, and each customer's page lists the customer's orders.

```go
// admin/customers.go
package admin

import (
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"

	"app/models"
)

// Customers are the shop's customers. Each customer's page lists their orders.
func Customers() *larakit.Resource[models.Customer] {
	return larakit.For[models.Customer]("customers", "Customers").
		Icon("users").
		Columns(
			larakit.Text("name", "Name").Sortable().Searchable(),
			larakit.Text("email", "Email").Searchable().Copyable(),
			larakit.Text("country", "Country"),
		).
		Form(func(in models.CustomerInput, c *models.Customer) {
			c.Name, c.Email, c.Country = in.Name, in.Email, in.Country
		},
			larakit.TextInput("name").Required(),
			larakit.TextInput("email").Email().Required(),
			larakit.TextInput("country"),
		).
		Relations(
			larakit.HasMany[models.Customer, models.Order]("orders", "Orders", "customer_id", customerOrders()).
				Icon("cart"),
		)
}

// CustomerOrderInput is what the order form sends on a customer's page. The customer is the page's.
type CustomerOrderInput struct {
	Number string `json:"number"`
	Status string `json:"status"`
	Total  int64  `json:"total"`
}

func (f *CustomerOrderInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Number, rule.Required, rule.Max(20)),
		rule.Field(&f.Status, rule.Required, rule.In("new", "paid", "shipped", "cancelled")),
		rule.Field(&f.Total, rule.Min(0)),
	)
}

// customerOrders is the table and form of one customer's orders.
func customerOrders() *larakit.Resource[models.Order] {
	return larakit.For[models.Order]("orders", "Orders").
		Columns(
			larakit.Text("number", "Number").Searchable(),
			larakit.Badge("status", "Status").
				Colors(map[string]string{"new": "info", "paid": "success", "cancelled": "danger"}),
			larakit.Text("total", "Total").Money("EUR").Cents().End(),
			larakit.Text("placed_at", "Placed").DateTime().Sortable(),
		).
		DefaultSort("-placed_at").
		Form(func(in CustomerOrderInput, o *models.Order) {
			o.Number, o.Status, o.Total = in.Number, in.Status, in.Total
			if o.PlacedAt.IsZero() {
				o.PlacedAt = time.Now()
			}
		},
			larakit.TextInput("number").Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "new", Label: "New"},
				larakit.Choice{Value: "paid", Label: "Paid"},
				larakit.Choice{Value: "shipped", Label: "Shipped"},
				larakit.Choice{Value: "cancelled", Label: "Cancelled"},
			).Required(),
			larakit.TextInput("total").Label("Total in cents").Integer(),
		).
		Deletable()
}
```

```rust
// src/admin/customers.rs
use larakit::{Choice, Resource, Select, TextInput, badge, has_many, text};
use laravel::model::{create, update};
use laravel::time::Timestamp;
use serde_json::json;

use crate::models::{Customer, CustomerInput, Order, OrderInput};

/// The shop's customers. Each customer's page lists their orders.
pub fn resource() -> Resource<Customer> {
    Resource::new("customers", "Customers", Customer::query)
        .icon("users")
        .columns([
            text("name", "Name", |c: &Customer| c.name.clone())
                .sortable(Customer::name)
                .searchable(Customer::name),
            text("email", "Email", |c: &Customer| c.email.clone())
                .searchable(Customer::email)
                .copyable(),
            text("country", "Country", |c: &Customer| c.country.clone()),
        ])
        .form(
            [
                TextInput::make(Customer::name).required(),
                TextInput::make(Customer::email).email().required(),
                TextInput::make(Customer::country),
            ],
            |input: CustomerInput| async move {
                let customer = create!(Customer {
                    name: input.name,
                    email: input.email,
                    country: input.country,
                })
                .await?;
                Ok(customer)
            },
            |mut customer: Customer, input: CustomerInput| async move {
                update!(customer {
                    name: input.name,
                    email: input.email,
                    country: input.country
                })
                .await?;
                Ok(customer)
            },
        )
        .relations([has_many::<Customer, Order, _>(
            "orders",
            "Orders",
            "customer_id",
            orders(),
            // A new order belongs to the customer whose page it is created on.
            |request, customer| {
                let id = customer.id;
                request.transform_input(move |input| {
                    input.insert("customer_id".into(), json!(id));
                });
            },
        )
        .icon("cart")])
}

/// The table and form of one customer's orders.
fn orders() -> Resource<Order> {
    Resource::new("orders", "Orders", Order::query)
        .columns([
            text("number", "Number", |o: &Order| o.number.clone()).searchable(Order::number),
            badge("status", "Status", |o: &Order| o.status.clone()).colors([
                ("new", "info"),
                ("paid", "success"),
                ("cancelled", "danger"),
            ]),
            text("total", "Total", |o: &Order| o.total)
                .money("EUR")
                .cents()
                .end(),
            text("placed_at", "Placed", |o: &Order| o.placed_at.to_string())
                .date_time()
                .sortable(Order::placed_at),
        ])
        .default_sort("-placed_at")
        .form(
            [
                TextInput::make(Order::number).required(),
                Select::make(Order::status)
                    .choices([
                        Choice::new("new", "New"),
                        Choice::new("paid", "Paid"),
                        Choice::new("shipped", "Shipped"),
                        Choice::new("cancelled", "Cancelled"),
                    ])
                    .required(),
                TextInput::make(Order::total)
                    .label("Total in cents")
                    .integer(),
            ],
            |input: OrderInput| async move {
                let order = create!(Order {
                    customer_id: input.customer_id,
                    number: input.number,
                    status: input.status,
                    total: input.total,
                    placed_at: Timestamp::now(),
                })
                .await?;
                Ok(order)
            },
            |mut order: Order, input: OrderInput| async move {
                update!(order {
                    number: input.number,
                    status: input.status,
                    total: input.total
                })
                .await?;
                Ok(order)
            },
        )
        .deletable(Order::delete)
}
```

A relation manager is drawn on the parent record's own page, so the panel opens forms on pages of their own:

```go fragment
// admin/admin.go, in Panel()
Layout: larakit.Layout{Form: "page"},
Screens: []larakit.Screen{Customers()},
```

```rust fragment
// src/admin.rs, in panel()
    .layout(Layout {
        form: "page".into(),
        ..Default::default()
    })
    .screen(customers::resource())
```

A click on a customer at `/admin/customers` opens `/admin/customers/7/edit`: the customer's form, and below it a
card titled **Orders** with the customer's orders, newest first. The card has its own search box, its own **New**
button and a Delete in each row's menu. A new order opens in a dialog over the customer's page and is saved for that
customer. With more than one relation manager, the cards become tabs. When the panel's forms open in a dialog or a
drawer, the cards are below the form there. When your own component draws the customer's
page, the cards stay in Larakit's part of it; see [Drawing a resource's pages yourself](pages.md#drawing-a-resources-pages-yourself).

The child resource is not a screen of the panel: it has no menu entry and no address of its own. It needs no
column for the parent, since every row is the parent's.

## Kept to the parent

Every read and write of the child is kept to the parent's records: its table, search, filters, export, a record's
form, actions, bulk actions and reordering. An address that names an order of another customer is not found.

<!-- go -->
`HasMany` keeps the orders whose `customer_id` is the customer's key. What the form sends gets the customer's key as
`customer_id` before it is read, whatever the visitor sent, and a new or changed order gets it in that column after
the form's function has run. So the form doesn't show the field, and the input type needs no field for it: an input
type that has one, such as the order's own with a required `customer_id`, gets it from the page. `Relation` does the
same, under another name.
<!-- /go -->
<!-- rust -->
`has_many` keeps the orders whose `customer_id` is the customer's key. The last argument runs before every request
of the child is read: here it puts the customer's key into what the form sends, so a new order's `OrderInput` gets
its `customer_id` from the page and not from the visitor. The form doesn't show the field.
<!-- /rust -->

### Narrowing further

<!-- go -->
`Scope` narrows the child's records further, with the parent at hand. `PrepareSetParent` sets the parent on a new
record your own way, such as a key that isn't a whole number or text:

```go fragment
larakit.HasMany[models.Customer, models.Order]("open-orders", "Open orders", "customer_id", customerOrders()).
	Scope(func(_ context.Context, q *model.Builder[models.Order], c *models.Customer) *model.Builder[models.Order] {
		return q.WhereIn("status", []string{"new", "paid"})
	}).
	PrepareSetParent(func(customerID string, o *models.Order) {
		o.CustomerID, _ = strconv.ParseInt(customerID, 10, 64)
	})
```

Inside a request of the child, such as its form's options, rules or actions, `larakit.ParentRecord[models.Customer](ctx)`
returns the parent record and true.
<!-- /go -->
<!-- rust -->
`relation_manager` takes a function that narrows the child's query for a parent, instead of a column. It gets the
parent's key as text, the parent and the query:

```rust fragment
relation_manager::<Customer, Order, _, _>(
    "open-orders",
    "Open orders",
    orders(),
    |_, customer, q| {
        q.filter(Order::customer_id.eq(customer.id))
            .filter(Order::status.is_in(["new", "paid"]))
    },
    |_, _| {},
)
```

Inside a request of the child, `larakit::parent_record::<Customer>()` returns the parent record.
<!-- /rust -->

## Permissions

A relation manager checks the parent and the child. People need to see the parent record, and the child's
permissions decide the rest: `orders.view` to see the card, `orders.create` for its New button, `orders.update` to
change an order, and `orders.action.delete` and `orders.action.<name>` for Delete and its other actions. The child's rules for records apply too.
People who may not see the child don't get the card at all. [Permissions](../users/permissions.md) explains the names.

## Everything on a relation manager

<!-- go -->
| Function or method | What it does |
| --- | --- |
| `HasMany[Parent, Child](name, label, foreignKey, child)` | A relation manager of the child records whose `foreignKey` column holds the parent's key. |
| `Relation[Parent, Child](name, label, foreignKey, child)` | The same. |
| `Icon(name)` | The icon of its card or tab. |
| `Scope(func(ctx, q, parent) q)` | Narrows the child's records further. |
| `PrepareSetParent(func(parentID, child))` | Sets the parent on a new or changed child your own way. |
| `ParentRecord[Parent](ctx)` | The parent record, inside a request of the child. |
| `Relations(managers...)` on the parent resource | The parent's relation managers, in the order of their tabs. |
<!-- /go -->
<!-- rust -->
| Function or method | What it does |
| --- | --- |
| `has_many::<Parent, Child, _>(name, label, foreign_key, child, attach)` | A relation manager of the child records whose `foreign_key` column holds the parent's key. `attach` gets each request of the child and the parent. |
| `relation_manager::<Parent, Child, _, _>(name, label, child, scope, attach)` | The same, with your own function that narrows the child's query. |
| `.icon(name)` | The icon of its card or tab. |
| `parent_record::<Parent>()` | The parent record, inside a request of the child. |
| `.relations(managers)` on the parent resource | The parent's relation managers, in the order of their tabs. |
<!-- /rust -->

A relation manager's name is unique among the parent's, and holds lowercase letters, digits and dashes. Its
addresses live under the parent's, such as `/admin/api/customers/7/relations/orders`.
