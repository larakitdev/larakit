---
title: Text input
description: A line of text, and the options that make it fit numbers, emails, colors and passwords.
---

# Text input

A text input is a line of text. Its options make it fit other values, with the right keyboard on a phone. There is no
separate number or email field: they are text inputs with an option.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Email()` | An email address. |
| `Tel()` | A phone number. |
| `URL()` | A web address. |
| `Search()` | A search text. |
| `Numeric()` | Sends a number instead of text. |
| `Integer()` | Sends a whole number. It is `Numeric` with a step of 1. |
| `Password()` | Hides what is typed. See [passwords](#passwords). |
| `Revealable()` | Adds a button that shows the password. Needs `Password`. |
| `Color()` | A color, with a swatch that opens the color picker. See [colors](#colors). |
| `Mask(pattern)` | Shapes what is typed: `9` is a digit, `a` is a letter, `*` is either, the rest is text. |
| `Copyable()` | Adds a button that copies the text. |
| `Datalist(texts...)` | Suggests texts as people type. They can still type something else. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `email()` | An email address. |
| `tel()` | A phone number. |
| `url()` | A web address. |
| `search()` | A search text. |
| `numeric()` | Sends a number instead of text. |
| `integer()` | Sends a whole number. It is `numeric` with a step of 1. |
| `password()` | Hides what is typed. See [passwords](#passwords). |
| `revealable()` | Adds a button that shows the password. Needs `password`. |
| `color()` | A color, with a swatch that opens the color picker. See [colors](#colors). |
| `mask(pattern)` | Shapes what is typed: `9` is a digit, `a` is a letter, `*` is either, the rest is text. |
| `copyable()` | Adds a button that copies the text. |
| `datalist(&[texts])` | Suggests texts as people type. They can still type something else. |
<!-- /rust -->

A customer's email address and country, with a few countries suggested:

```go fragment
larakit.TextInput("email").Email().Required(),
larakit.TextInput("country").MaxLength(2).Datalist("DE", "NL", "PT"),
```

```rust fragment
TextInput::make(Customer::email).email().required(),
TextInput::make(Customer::country)
    .max_length(2)
    .datalist(&["DE", "NL", "PT"]),
```

These options only help in the browser. An email keyboard doesn't make an address valid: your rules check it,
with <!-- go -->`rule.Email`<!-- /go --><!-- rust -->`#[validate(email)]`<!-- /rust -->.

## Colors

A color is a text input with the color option. A swatch opens the browser's color picker, and the text next to it
shows the value, such as `#0e7a4d`, which can be typed too. The value is text, so the column is a string. Check it
with your rules if it must be a color. A [color column](../../tables/columns/overview.md) shows it in the table.

```go fragment
larakit.TextInput("color").Color().Default("#0e7a4d"),
```

```rust fragment
TextInput::make(Brand::color)
    .color()
    .default_value("#0e7a4d"),
```

## Passwords

The server never sends the value of a password field to the browser. It is empty in every form, so your code treats
an empty password as "unchanged", and hashes a new one before it stores it.

```go fragment
larakit.TextInput("password").Password().Revealable(),
```

```rust fragment
TextInput::password(User::password).revealable(),
```

A password can't be copyable and can't have a default.
<!-- go -->
Its key doesn't have to be a column of the model, since Larakit never reads it.
<!-- /go -->
<!-- rust -->
`TextInput::password` takes only the key and the label from the column. Larakit never reads its value.
<!-- /rust -->
