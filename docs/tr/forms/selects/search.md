---
title: Kendi aramanız
description: Bir select'in seçeneklerini kendi arama kodunuzla yükleyin.
---

# Kendi aramanız

<!-- go -->
`SelectSearch`, kullanıcı yazarken seçenekleri kodunuza sorar. `search` metni alır (başta boştur) ve gösterilecek
seçenekleri verir. `find` değerleri alır ve onların seçeneklerini verir; böylece bir form, kaydın zaten sahip olduğu
değerlerin etiketlerini gösterebilir. `SelectFrom`, Larakit'in sizin için yazdığı bir `SelectSearch`'tür.
<!-- /go -->
<!-- rust -->
`SelectSearch`, kullanıcı yazarken seçenekleri kodunuza sorar. `search` metni alır (başta boştur) ve gösterilecek
seçenekleri verir. `find` değerleri alır ve onların seçeneklerini verir; böylece bir form, kaydın zaten sahip olduğu
değerlerin etiketlerini gösterebilir. `SelectFrom`, Larakit'in sizin için yazdığı bir `SelectSearch`'tür.
<!-- /rust -->

Seçenekler her yerden gelebilir: kodunuzdaki bir liste, başka bir tablo ya da bir servis. Bu müşteriler ekranı bir
ülke listesinde arama yapar:

```go
// admin/customers.go
package admin

import (
	"context"
	"slices"
	"strings"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// countries, ülke select'inin seçenekleridir. Bir tablodan ya da bir servisten de gelebilirlerdi.
var countries = []larakit.Choice{
	{Value: "DE", Label: "Germany"},
	{Value: "FR", Label: "France"},
	{Value: "NL", Label: "Netherlands"},
	{Value: "TR", Label: "Türkiye"},
}

// Customers, mağazanın müşterilerinin ekranıdır.
func Customers() *larakit.Resource[models.Customer] {
	return larakit.For[models.Customer]("customers", "Customers").Icon("users").
		Columns(
			larakit.TextColumn("name"),
			larakit.TextColumn("country"),
		).
		Form(fillCustomer,
			larakit.TextInput("name").Required(),
			larakit.TextInput("email").Email().Required(),
			larakit.SelectSearch("country", "", searchCountries, findCountries).Clearable(),
		)
}

// searchCountries, adında metin geçen ülkeleri, metin yoksa hepsini verir.
func searchCountries(_ context.Context, text string) ([]larakit.Choice, error) {
	return slices.DeleteFunc(slices.Clone(countries), func(c larakit.Choice) bool {
		return !strings.Contains(strings.ToLower(c.Label), strings.ToLower(text))
	}), nil
}

// findCountries, bu kodlara sahip ülkeleri verir.
func findCountries(_ context.Context, codes []string) ([]larakit.Choice, error) {
	return slices.DeleteFunc(slices.Clone(countries), func(c larakit.Choice) bool {
		return !slices.Contains(codes, c.Value.(string))
	}), nil
}

// fillCustomer, doğrulanmış girdiyi müşteriye kopyalar.
func fillCustomer(in models.CustomerInput, c *models.Customer) {
	c.Name, c.Email, c.Country = in.Name, in.Email, in.Country
}
```

```rust
// src/admin/customers.rs
use larakit::{Choice, Resource, SelectSearch, TextColumn, TextInput};
use laravel::model::{create, update};

use crate::models::{Customer, CustomerInput};

/// Ülke select'inin seçenekleri. Bir tablodan ya da bir servisten de gelebilirlerdi.
const COUNTRIES: [(&str, &str); 4] = [
    ("DE", "Germany"),
    ("FR", "France"),
    ("NL", "Netherlands"),
    ("TR", "Türkiye"),
];

/// Mağazanın müşterilerinin ekranı.
pub fn customers() -> Resource<Customer> {
    Resource::new("customers", "Customers", Customer::query)
        .icon("users")
        .columns([
            TextColumn::make(Customer::name),
            TextColumn::make(Customer::country),
        ])
        .form(
            [
                TextInput::make(Customer::name).required(),
                TextInput::make(Customer::email)
                    .email()
                    .required(),
                SelectSearch::make(Customer::country, search_countries, find_countries)
                    .clearable(),
            ],
            create_customer,
            update_customer,
        )
}

/// Adında metin geçen ülkeleri, metin yoksa hepsini verir.
async fn search_countries(text: String) -> laravel::Result<Vec<Choice>> {
    let text = text.to_lowercase();
    Ok(COUNTRIES
        .iter()
        .filter(|(_, name)| name.to_lowercase().contains(&text))
        .map(|(code, name)| Choice::new(*code, *name))
        .collect())
}

/// Bu kodlara sahip ülkeleri verir.
async fn find_countries(codes: Vec<String>) -> laravel::Result<Vec<Choice>> {
    Ok(COUNTRIES
        .iter()
        .filter(|(code, _)| codes.iter().any(|c| c == code))
        .map(|(code, name)| Choice::new(*code, *name))
        .collect())
}

/// Doğrulanmış girdiden yeni bir müşteri oluşturur.
async fn create_customer(input: CustomerInput) -> laravel::Result<Customer> {
    create!(Customer {
        name: input.name,
        email: input.email,
        country: input.country,
    })
    .await
}

/// Düzenlenen müşteriyi değiştirir.
async fn update_customer(mut customer: Customer, input: CustomerInput) -> laravel::Result<Customer> {
    update!(customer {
        name: input.name,
        email: input.email,
        country: input.country,
    })
    .await?;
    Ok(customer)
}
```

Larakit, `search`'ün verdiği ilk 50 seçeneği gösterir ve metin değiştikçe yeniden sorar. Bu ziyaretçinin neyi
görebileceğine iki fonksiyon karar verir: her istekte sunucuda çalışırlar. Neyin kaydedileceğine de `find` karar verir:
geri vermediği bir değer, kayıtta zaten yoksa reddedilir. Bir alanın bütün değerleri için bir kez sorulur.
