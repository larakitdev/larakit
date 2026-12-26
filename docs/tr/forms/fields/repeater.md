---
title: Repeater
description: Her birinin kendi alanları olan bir öğe listesi, örneğin bir siparişin satırları.
---

# Repeater

Repeater, her birinin kendi alanları olan öğelerden oluşan bir listeyi düzenler; örneğin bir siparişin satırları.
Öğeler alt alta kartlar ya da küçük bir tablonun satırları olarak görünür.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Table()` | Öğeleri kart yerine bir tablonun satırları olarak gösterir. |
| `ItemLabel(key)` | Bir alanın değerini her kartın başlığı olarak kullanır. |
| `Collapsible()`, `Collapsed()` | Kartların kapatılabilmesini sağlar ya da onları başta kapalı tutar. |
| `Cloneable()` | Bir öğenin kopyalanabilmesini sağlar. |
| `Reorderable()` | Öğelerin sürüklenerek yeniden sıralanmasını sağlar. |
| `AddLabel(s)` | Öğe ekleyen butonun etiketi. |
| `MinItems(n)`, `MaxItems(n)` | En az ve en çok öğe sayısı. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `table()` | Öğeleri kart yerine bir tablonun satırları olarak gösterir. |
| `item_label(key)` | Bir alanın değerini her kartın başlığı olarak kullanır. |
| `collapsible()`, `collapsed()` | Kartların kapatılabilmesini sağlar ya da onları başta kapalı tutar. |
| `cloneable()` | Bir öğenin kopyalanabilmesini sağlar. |
| `reorderable()` | Öğelerin sürüklenerek yeniden sıralanmasını sağlar. |
| `add_label(s)` | Öğe ekleyen butonun etiketi. |
| `min_items(n)`, `max_items(n)` | En az ve en çok öğe sayısı. |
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

Değer, her öğe için bir tane olmak üzere nesnelerden oluşan bir listedir; bu yüzden sütun bir JSON sütunudur ve
input bir liste tutar. Kurallarınız bir öğenin bir alanını reddettiğinde hata o öğenin o alanının altında görünür.
Bkz. [doğrulama hataları](../validation.md).

Bir repeater başka bir repeater ya da dosya alanı içeremez.

Framework, siz `SERVER_MAX_INPUT_VARS` değerini yükseltmedikçe bir istekte en fazla 1000 değer kabul eder ve her öğenin
her değeri sayılır. Bunu aşan kaydı "The POST data is too large." diyerek reddeder; bu yüzden büyüyebilecek bir
repeater'a <!-- go -->`MaxItems`<!-- /go --><!-- rust -->`max_items`<!-- /rust --> verin ya da uzun listeleri
[ilişkili kayıtlar](../../resources/relation-managers.md) olarak tutun.

## Satırları kim görür ve değiştirir

Satırlar bütün olarak okunur ve kaydedilir. Onları kimin görebileceği ya da değiştirebileceği kuralını repeater'a
verin:

```go fragment
larakit.Repeater("items", "", larakit.TextInput("sku"), larakit.TextInput("cost")).AllowSee(isBuyer),
```

```rust fragment
Repeater::make(Invoice::items, [TextInput::keyed("sku"), TextInput::keyed("cost")]).allow_see(is_buyer),
```

Bir satırın içindeki alanın kendi kuralı olamaz; çünkü taşınan, eklenen ya da çıkarılan bir öğenin, değerini geri
alacağı eski bir öğesi yoktur. Satırın bir
alanında <!-- go -->`AllowSee`, `AllowChange`, `Hidden`, `HiddenOn`, `VisibleOn`, `Disabled` ya da `DisabledOn`<!-- /go --><!-- rust -->`allow_see`, `allow_change`, `hidden`, `hidden_on`, `visible_on`, `disabled` ya da `disabled_on`<!-- /rust --> varsa
ya da alan bir ekranın veya sayfanın formunda bir şifreyse panel başlamayı reddeder.

Repeater'ı gören kişi, öğelerin tuttuğu her şeyi alır; satırın hiçbir alanının göstermediği bir anahtar da buna
dahildir. Repeater'ı değiştirebilen kişi, input'unuzdaki öğe tipinin sahip olduğu her anahtarı gönderebilir.
Görmemesi ya da değiştirmemesi gerekeni ayrı bir sütunda tutun ya da kayıt kaydedilirken sunucuda hesaplayın; örneğin
fiyatı üründen alın.

## Bir satırdaki select'ler

Sunucuya soran bir select, bir repeater'ın satırlarında, örneğin bir siparişin her satırındaki ürün olarak
bulunabilir. Bir ekranın ve bir [ilişki yöneticisinin](../../resources/relation-managers.md) formunda çalışır.
Seçenekleri `/admin/api/orders/options/items/product_id` adresinden gelir ve kimin sorabileceğini repeater belirler:
formu doldurabilenler. Bir satırın select'i <!-- go -->`Creating`<!-- /go --><!-- rust -->`creating`<!-- /rust -->
ile seçenek de ekleyebilir; bkz. [select'ler ve ilişkiler](../selects/relations.md#yeni-bir-seenek-oluturma).
Bir siparişe yalnızca bakan biri, her satırda ürünün etiketini görür.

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
Bir satırda select her yerdeki gibi `SelectFrom` ile yapılır. `SelectMany` orada kullanılamaz.
<!-- /go -->
<!-- rust -->
Bir satırda select `keyed` ile yapılır: `SelectFrom::keyed(key, query, name)` ya da
`SelectSearch::keyed(key, search, find)`. `SelectMany` orada kullanılamaz.
<!-- /rust -->

[Aksiyonların](../../actions/modals.md#aksiyon-iinde-bir-form) ve [sayfaların](../../configuration/page-forms.md)
formları sunucuya sormaz; bu yüzden bir repeater'ın satırında sunucuya soran bir select'i, seçenek ekleyen bir
select'i ve gizli bir alanı panel başlarken reddeder. Her form, bir satırda ilişkiden seçen bir select'i
(`SelectMany`) reddeder.
