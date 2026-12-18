---
title: İlişki yöneticileri
description: Bir kaydın ilişkili kayıtlarını, örneğin bir müşterinin siparişlerini, kaydın kendi sayfasında gösterin ve yönetin.
---

# İlişki yöneticileri

İlişki yöneticisi (relation manager), tek bir kayda ait kayıtları, örneğin bir müşterinin siparişlerini, o müşterinin
sayfasında bir tablo olarak gösterir. Kullanıcılar bu kayıtlarda arar, onları sıralar ve filtreler, yenilerini
oluşturur, değiştirir ya da siler; hepsini müşteriden ayrılmadan yapar. İlişkili kayıtlar çoğunlukla üst kayıtlarından
yönetiliyorsa bir ilişki yöneticisi kullanın.

İlişki yöneticisi, üst kaynağa verilen ayrı bir kaynaktır: alt kaynak. Alt kaynağın tablosunun ve formunun
yapabildiği her şey, üst kaydın sayfasında, yalnızca o tek üst kaydın kayıtlarıyla sınırlı olarak çalışır.

## Eksiksiz bir örnek

Bir mağazanın bu müşteriler ekranının bir formu var ve her müşterinin sayfası müşterinin siparişlerini listeler.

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

// Customers, mağazanın müşterileridir. Her müşterinin sayfası siparişlerini listeler.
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

// CustomerOrderInput, bir müşterinin sayfasındaki sipariş formunun gönderdiğidir. Müşteri, sayfanın müşterisidir.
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

// customerOrders, tek bir müşterinin siparişlerinin tablosu ve formudur.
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

/// Mağazanın müşterileri. Her müşterinin sayfası siparişlerini listeler.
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
            // Yeni bir sipariş, sayfasında oluşturulduğu müşteriye aittir.
            |request, customer| {
                let id = customer.id;
                request.transform_input(move |input| {
                    input.insert("customer_id".into(), json!(id));
                });
            },
        )
        .icon("cart")])
}

/// Tek bir müşterinin siparişlerinin tablosu ve formu.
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

Bir ilişki yöneticisi üst kaydın kendi sayfasında çizilir; bu yüzden panel formları kendi sayfalarında açar:

```go fragment
// admin/admin.go, Panel() içinde
Layout: larakit.Layout{Form: "page"},
Screens: []larakit.Screen{Customers()},
```

```rust fragment
// src/admin.rs, panel() içinde
    .layout(Layout {
        form: "page".into(),
        ..Default::default()
    })
    .screen(customers::resource())
```

`/admin/customers` adresinde bir müşteriye tıklamak `/admin/customers/7/edit` adresini açar: müşterinin formu ve
altında, müşterinin siparişlerini en yenisi başta olacak şekilde gösteren **Orders** başlıklı bir kart. Kartın kendi
arama kutusu, kendi **New** butonu ve her satırın menüsünde bir Delete'i vardır. Yeni bir sipariş, müşterinin
sayfasının üzerinde bir dialog içinde açılır ve o müşteri için kaydedilir. Birden fazla ilişki yöneticisi varsa
kartlar sekmelere dönüşür. Panelin formları bir dialog ya da çekmecede açıldığında kartlar orada, formun altındadır. Müşterinin sayfasını kendi bileşeniniz çizdiğinde kartlar sayfanın Larakit'e ait kısmında
kalır; bkz. [Bir kaynağın sayfalarını kendiniz çizmek](pages.md#bir-kaynan-sayfalarn-kendiniz-izmek).

Alt kaynak panelin bir ekranı değildir: menüde girişi ve kendi adresi yoktur. Her satır zaten üst kaydın olduğu için
üst kayıt için bir sütuna da ihtiyaç duymaz.

## Üst kayda bağlı kalma

Alt kaynağın her okuması ve yazması üst kaydın kayıtlarıyla sınırlıdır: tablosu, araması, filtreleri, dışa aktarımı,
bir kaydın formu, aksiyonları, toplu aksiyonları ve yeniden sıralaması. Başka bir müşterinin siparişini anan bir
adres bulunamaz.

<!-- go -->
`HasMany`, `customer_id` değeri müşterinin anahtarı olan siparişleri tutar. Formun gönderdiği, okunmadan önce
ziyaretçi ne gönderirse göndersin müşterinin anahtarını `customer_id` olarak alır; yeni ya da değişen bir sipariş de
formun fonksiyonu çalıştıktan sonra bu sütunda onu alır. Bu yüzden form alanı göstermez ve input tipinin onun için
bir alana ihtiyacı yoktur: alanı olan bir input tipi, örneğin `customer_id` alanı zorunlu olan siparişin kendi tipi,
onu sayfadan alır. `Relation` da başka bir adla aynısını yapar.
<!-- /go -->
<!-- rust -->
`has_many`, `customer_id` değeri müşterinin anahtarı olan siparişleri tutar. Son argüman, alt kaynağın her isteği
okunmadan önce çalışır: burada müşterinin anahtarını formun gönderdiğinin içine koyar; böylece yeni bir siparişin
`OrderInput` değeri `customer_id` alanını ziyaretçiden değil sayfadan alır. Form bu alanı göstermez.
<!-- /rust -->

### Daha fazla daraltma

<!-- go -->
`Scope`, üst kayıt elinizin altındayken alt kaynağın kayıtlarını daha da daraltır. `PrepareSetParent`, üst kaydı yeni
bir kayda kendi yönteminizle ayarlar; örneğin tam sayı ya da metin olmayan bir anahtar için:

```go fragment
larakit.HasMany[models.Customer, models.Order]("open-orders", "Open orders", "customer_id", customerOrders()).
	Scope(func(_ context.Context, q *model.Builder[models.Order], c *models.Customer) *model.Builder[models.Order] {
		return q.WhereIn("status", []string{"new", "paid"})
	}).
	PrepareSetParent(func(customerID string, o *models.Order) {
		o.CustomerID, _ = strconv.ParseInt(customerID, 10, 64)
	})
```

Alt kaynağın bir isteği içinde, örneğin formunun seçeneklerinde, kurallarında ya da aksiyonlarında,
`larakit.ParentRecord[models.Customer](ctx)` üst kaydı ve true döndürür.
<!-- /go -->
<!-- rust -->
`relation_manager`, bir sütun yerine alt kaynağın sorgusunu bir üst kayıt için daraltan bir fonksiyon alır. Bu
fonksiyon üst kaydın anahtarını metin olarak, üst kaydı ve sorguyu alır:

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

Alt kaynağın bir isteği içinde `larakit::parent_record::<Customer>()` üst kaydı döndürür.
<!-- /rust -->

## İzinler

Bir ilişki yöneticisi hem üst kaydı hem alt kaynağı denetler. Kullanıcıların üst kaydı görebilmesi gerekir; gerisine
alt kaynağın izinleri karar verir: kartı görmek için `orders.view`, New butonu için `orders.create`, bir siparişi
değiştirmek için `orders.update`, Delete ve diğer aksiyonlar için de `orders.action.delete` ve
`orders.action.<name>`. Alt kaynağın kayıtlara dair kuralları da geçerlidir. Alt kaynağı göremeyen kullanıcılar kartı
hiç görmez. Adları [İzinler](../users/permissions.md) açıklar.

## Bir ilişki yöneticisindeki her şey

<!-- go -->
| Fonksiyon ya da metot | Ne yapar |
| --- | --- |
| `HasMany[Parent, Child](name, label, foreignKey, child)` | `foreignKey` sütunu üst kaydın anahtarını tutan alt kayıtların ilişki yöneticisi. |
| `Relation[Parent, Child](name, label, foreignKey, child)` | Aynısı. |
| `Icon(name)` | Kartının ya da sekmesinin ikonu. |
| `Scope(func(ctx, q, parent) q)` | Alt kaynağın kayıtlarını daha da daraltır. |
| `PrepareSetParent(func(parentID, child))` | Yeni ya da değişen bir alt kayda üst kaydı kendi yönteminizle ayarlar. |
| `ParentRecord[Parent](ctx)` | Alt kaynağın bir isteği içinde üst kayıt. |
| Üst kaynakta `Relations(managers...)` | Üst kaynağın ilişki yöneticileri, sekmelerinin sırasıyla. |
<!-- /go -->
<!-- rust -->
| Fonksiyon ya da metot | Ne yapar |
| --- | --- |
| `has_many::<Parent, Child, _>(name, label, foreign_key, child, attach)` | `foreign_key` sütunu üst kaydın anahtarını tutan alt kayıtların ilişki yöneticisi. `attach`, alt kaynağın her isteğini ve üst kaydı alır. |
| `relation_manager::<Parent, Child, _, _>(name, label, child, scope, attach)` | Aynısı; alt kaynağın sorgusunu daraltan kendi fonksiyonunuzla. |
| `.icon(name)` | Kartının ya da sekmesinin ikonu. |
| `parent_record::<Parent>()` | Alt kaynağın bir isteği içinde üst kayıt. |
| Üst kaynakta `.relations(managers)` | Üst kaynağın ilişki yöneticileri, sekmelerinin sırasıyla. |
<!-- /rust -->

Bir ilişki yöneticisinin adı üst kaynağın ilişki yöneticileri arasında benzersizdir ve küçük harf, rakam ve tire
içerir. Adresleri üst kaynağın adreslerinin altında durur; örneğin `/admin/api/customers/7/relations/orders`.
