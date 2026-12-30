---
title: Your own search
description: Load a select's options with search code of your own.
---

# Your own search

<!-- go -->
`SelectSearch` asks your code for the options while people type. `search` gets the text, which is empty at first, and
gives the options to show. `find` gets values and gives their options, so that a form can show the labels of the
values a record already has. `SelectFrom` is a `SelectSearch` that Larakit writes for you.
<!-- /go -->
<!-- rust -->
`SelectSearch` asks your code for the options while people type. `search` gets the text, which is empty at first,
and gives the options to show. `find` gets values and gives their options, so that a form can show the labels of the
values a record already has. `SelectFrom` is a `SelectSearch` that Larakit writes for you.
<!-- /rust -->

The options can come from anywhere: a list in your code, another table, or a service. This customers screen searches
a list of countries:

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

// countries are the options of the country select. They could come from a table or a service too.
var countries = []larakit.Choice{
	{Value: "DE", Label: "Germany"},
	{Value: "FR", Label: "France"},
	{Value: "NL", Label: "Netherlands"},
	{Value: "TR", Label: "Türkiye"},
}

// Customers is the screen of the shop's customers.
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

// searchCountries gives the countries whose name holds the text, or all of them for no text.
func searchCountries(_ context.Context, text string) ([]larakit.Choice, error) {
	return slices.DeleteFunc(slices.Clone(countries), func(c larakit.Choice) bool {
		return !strings.Contains(strings.ToLower(c.Label), strings.ToLower(text))
	}), nil
}

// findCountries gives the countries with these codes.
func findCountries(_ context.Context, codes []string) ([]larakit.Choice, error) {
	return slices.DeleteFunc(slices.Clone(countries), func(c larakit.Choice) bool {
		return !slices.Contains(codes, c.Value.(string))
	}), nil
}

// fillCustomer copies the validated input to the customer.
func fillCustomer(in models.CustomerInput, c *models.Customer) {
	c.Name, c.Email, c.Country = in.Name, in.Email, in.Country
}
```

```rust
// src/admin/customers.rs
use larakit::{Choice, Resource, SelectSearch, TextColumn, TextInput};
use laravel::model::{create, update};

use crate::models::{Customer, CustomerInput};

/// The options of the country select. They could come from a table or a service too.
const COUNTRIES: [(&str, &str); 4] = [
    ("DE", "Germany"),
    ("FR", "France"),
    ("NL", "Netherlands"),
    ("TR", "Türkiye"),
];

/// The screen of the shop's customers.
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

/// Gives the countries whose name holds the text, or all of them for no text.
async fn search_countries(text: String) -> laravel::Result<Vec<Choice>> {
    let text = text.to_lowercase();
    Ok(COUNTRIES
        .iter()
        .filter(|(_, name)| name.to_lowercase().contains(&text))
        .map(|(code, name)| Choice::new(*code, *name))
        .collect())
}

/// Gives the countries with these codes.
async fn find_countries(codes: Vec<String>) -> laravel::Result<Vec<Choice>> {
    Ok(COUNTRIES
        .iter()
        .filter(|(code, _)| codes.iter().any(|c| c == code))
        .map(|(code, name)| Choice::new(*code, *name))
        .collect())
}

/// Makes a new customer from the validated input.
async fn create_customer(input: CustomerInput) -> laravel::Result<Customer> {
    create!(Customer {
        name: input.name,
        email: input.email,
        country: input.country,
    })
    .await
}

/// Changes the customer being edited.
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

Larakit shows the first 50 options that `search` gives, and asks again as the text changes. Both functions decide
what this visitor may see: they run on the server, for each request. `find` also decides what is saved: a value that it
doesn't give back is refused, unless the record has it already. It is asked once for all the values of a field.
