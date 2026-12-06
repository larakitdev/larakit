---
title: Fields
description: Every kind of form field, and the options that change how it looks and what it accepts.
---

# Fields

A field edits one value of a record in a [form](forms.md). This page lists every kind of field and its options. How
fields are arranged in sections and tabs, and how a form is saved, is on the [forms](forms.md) page.

## A form of fields

The products of a shop have a name, an SKU, a price in cents, a stock count, a switch that puts them on sale, and a
photo. Each one gets the field that fits it:

```go
// admin/products.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products is the screen of the shop's products.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").Icon("package").
		Columns(
			larakit.Text("name", "Name"),
			larakit.Text("sku", "SKU"),
		).
		Form(fillProduct,
			larakit.TextInput("name", "Name").Required().MaxLength(100).Autofocus(),
			larakit.TextInput("sku", "SKU").Required().Mask("aaa-9999").Placeholder("ABC-1234").Copyable(),
			larakit.TextInput("price", "Price").Integer().Min(0).Suffix("cents").Helper("1999 is 19.99."),
			larakit.TextInput("stock", "Stock").Integer().Min(0),
			larakit.Toggle("active", "For sale").OnColor("success").Default(true),
			larakit.FileUpload("photo", "Photo").Image().SpanFull(),
		).
		FormColumns(2)
}

// fillProduct copies the validated input to the product.
func fillProduct(in models.ProductInput, p *models.Product) {
	p.Name, p.Sku, p.Price, p.Stock = in.Name, in.Sku, in.Price, in.Stock
	p.Active, p.Photo = in.Active, in.Photo
}
```

```rust
// src/admin/products.rs
use larakit::{Resource, file_upload, text, text_input, toggle};
use laravel::model::{create, update};

use crate::models::{Product, ProductInput};

/// The screen of the shop's products.
pub fn products() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("package")
        .columns([
            text("name", "Name", |p: &Product| p.name.clone()),
            text("sku", "SKU", |p: &Product| p.sku.clone()),
        ])
        .form(
            [
                text_input("name", "Name", |p: &Product| p.name.clone())
                    .required()
                    .max_length(100)
                    .autofocus(),
                text_input("sku", "SKU", |p: &Product| p.sku.clone())
                    .required()
                    .mask("aaa-9999")
                    .placeholder("ABC-1234")
                    .copyable(),
                text_input("price", "Price", |p: &Product| p.price)
                    .integer()
                    .min(0)
                    .suffix("cents")
                    .helper("1999 is 19.99."),
                text_input("stock", "Stock", |p: &Product| p.stock)
                    .integer()
                    .min(0),
                toggle("active", "For sale", |p: &Product| p.active)
                    .on_color("success")
                    .default_value(true),
                file_upload("photo", "Photo", |p: &Product| p.photo.clone())
                    .image()
                    .span_full(),
            ],
            create_product,
            update_product,
        )
        .form_columns(2)
}

/// Makes a new product from the validated input.
async fn create_product(input: ProductInput) -> laravel::Result<Product> {
    create!(Product {
        name: input.name,
        sku: input.sku,
        price: input.price,
        stock: input.stock,
        active: input.active,
        photo: input.photo,
    })
    .await
}

/// Changes the product being edited.
async fn update_product(mut product: Product, input: ProductInput) -> laravel::Result<Product> {
    update!(product {
        name: input.name,
        sku: input.sku,
        price: input.price,
        stock: input.stock,
        active: input.active,
        photo: input.photo,
    })
    .await?;
    Ok(product)
}
```

The form has two columns, with the photo across both. The cursor starts in the name. The SKU takes three letters, a
dash and four digits, and has a button that copies it. Price and stock take whole numbers, with the number keyboard
on a phone. A new product starts out for sale.

<!-- go -->
A field is made by a function of the `larakit` package, with its key and its label, and changed by chained methods.
<!-- /go -->
<!-- rust -->
A field is made by a function of `larakit`, with its key, its label and a closure that reads the value from the
model, and changed by chained methods.
<!-- /rust -->

## Kinds of fields

<!-- go -->
| Function | What it edits |
| --- | --- |
| `TextInput(key, label)` | A line of text, a number, an email address, a password, a color and more. See [text input](#text-input). |
| `Textarea(key, label)` | Several lines of text. |
| `RichEditor(key, label)` | Formatted text, saved as HTML. See [rich editor](#rich-editor). |
| `MarkdownEditor(key, label)` | Markdown text. |
| `CodeEditor(key, label)` | Source code, with its syntax colored. |
| `Checkbox(key, label)` | True or false, with a checkbox. |
| `Toggle(key, label)` | True or false, with a switch. |
| `Select(key, label, options...)` | One or several of a list. See [selects and relations](selects-and-relations.md). |
| `Radio(key, label, options...)` | One of a few options that are all in sight. |
| `ToggleButtons(key, label, options...)` | One of a few options that look like buttons. |
| `CheckboxList(key, label, options...)` | Several of a few options. The value is a list. |
| `TagsInput(key, label)` | A list of short texts. |
| `KeyValue(key, label)` | Pairs of a key and a value, both text. |
| `Repeater(key, label, fields...)` | A list of items, each with fields of its own. |
| `Slider(key, label)` | A number, or a range of two numbers, on a track. |
| `OneTimeCode(key, label)` | A code, one character per box. |
| `DatePicker(key, label)` | A day, with a calendar. |
| `DateTimePicker(key, label)` | A day and a time. |
| `TimePicker(key, label)` | A time of day. |
| `FileUpload(key, label)` | A file or a picture. See [file uploads](uploads.md). |
| `HiddenField(key)` | A value that nobody sees. |
| `RolesField(label)` | A person's roles, with roles in the database. See [permissions](../permissions.md#roles-in-a-persons-form). |
| `CustomField(kind, key, label)` | A value, with a component of a plugin. |

The selects that get their options from the database, `SelectFrom`, `SelectMany` and `SelectSearch`, are on the
[selects and relations](selects-and-relations.md) page.
<!-- /go -->
<!-- rust -->
| Function | What it edits |
| --- | --- |
| `text_input(key, label, read)` | A line of text, a number, an email address, a password, a color and more. See [text input](#text-input). |
| `textarea(key, label, read)` | Several lines of text. |
| `rich_editor(key, label, read)` | Formatted text, saved as HTML. See [rich editor](#rich-editor). |
| `markdown_editor(key, label, read)` | Markdown text. |
| `code_editor(key, label, read)` | Source code, with its syntax colored. |
| `checkbox(key, label, read)` | True or false, with a checkbox. |
| `toggle(key, label, read)` | True or false, with a switch. |
| `select(key, label, options, read)` | One or several of a list. See [selects and relations](selects-and-relations.md). |
| `radio(key, label, options, read)` | One of a few options that are all in sight. |
| `toggle_buttons(key, label, options, read)` | One of a few options that look like buttons. |
| `checkbox_list(key, label, options, read)` | Several of a few options. The value is a list. |
| `tags_input(key, label, read)` | A list of short texts. |
| `key_value(key, label, read)` | Pairs of a key and a value, both text. |
| `repeater(key, label, fields, read)` | A list of items, each with fields of its own. |
| `slider(key, label, read)` | A number, or a range of two numbers, on a track. |
| `one_time_code(key, label, read)` | A code, one character per box. |
| `date_picker(key, label, read)` | A day, with a calendar. |
| `date_time_picker(key, label, read)` | A day and a time. |
| `time_picker(key, label, read)` | A time of day. |
| `file_upload(key, label, read)` | A file or a picture. See [file uploads](uploads.md). |
| `hidden_field(key, read)` | A value that nobody sees. |
| `roles_field(label)` | A person's roles, with roles in the database. See [permissions](../permissions.md#roles-in-a-persons-form). |
| `custom_field(kind, key, label, read)` | A value, with a component of a plugin. |

The selects that get their options from the database, `select_from`, `select_many` and `select_search`, are on the
[selects and relations](selects-and-relations.md) page.
<!-- /rust -->

## Text input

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
larakit.TextInput("email", "Email").Email().Required(),
larakit.TextInput("country", "Country").MaxLength(2).Datalist("DE", "NL", "PT"),
```

```rust fragment
text_input("email", "Email", |c: &Customer| c.email.clone()).email().required(),
text_input("country", "Country", |c: &Customer| c.country.clone())
    .max_length(2)
    .datalist(&["DE", "NL", "PT"]),
```

These options only help in the browser. An email keyboard doesn't make an address valid: your rules check it,
with <!-- go -->`rule.Email`<!-- /go --><!-- rust -->`#[validate(email)]`<!-- /rust -->.

### Colors

A color is a text input with the color option. A swatch opens the browser's color picker, and the text next to it
shows the value, such as `#0e7a4d`, which can be typed too. The value is text, so the column is a string. Check it
with your rules if it must be a color. A [color column](columns.md) shows it in the table.

```go fragment
larakit.TextInput("color", "Color").Color().Default("#0e7a4d"),
```

```rust fragment
text_input("color", "Color", |b: &Brand| b.color.clone())
    .color()
    .default_value("#0e7a4d"),
```

### Passwords

The server never sends the value of a password field to the browser. It is empty in every form, so your code treats
an empty password as "unchanged", and hashes a new one before it stores it.

```go fragment
larakit.TextInput("password", "Password").Password().Revealable(),
```

```rust fragment
text_input("password", "Password", |_: &User| "").password().revealable(),
```

A password can't be copyable and can't have a default.
<!-- go -->
Its key doesn't have to be a column of the model, since Larakit never reads it.
<!-- /go -->

## Textarea

A textarea is text with several lines.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Rows(n)` | How tall the textarea is, in lines. |
| `Autosize()` | Lets the textarea grow with its text. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `rows(n)` | How tall the textarea is, in lines. |
| `autosize()` | Lets the textarea grow with its text. |
<!-- /rust -->

```go fragment
larakit.Textarea("body", "Body").Rows(10).Autosize(),
```

```rust fragment
textarea("body", "Body", |p: &Post| p.body.clone()).rows(10).autosize(),
```

## Rich editor

A rich editor writes formatted text: bold, italic, headings, lists, quotes, code and links. Its value is HTML.

```go fragment
larakit.RichEditor("body", "Body").Toolbar("bold", "italic", "h2", "bulletList", "link").MinHeight(200),
```

```rust fragment
rich_editor("body", "Body", |p: &Post| p.body.clone())
    .toolbar(["bold", "italic", "h2", "bulletList", "link"])
    .min_height(200),
```

The server cleans the HTML before your rules see it, so what you save is safe to show, even when it didn't come from
the panel. It keeps paragraphs, line breaks, bold, italic, underline, strikethrough, headings (`h2` to `h4`), lists,
quotes, code, rules and links to `http`, `https`, `mailto`, a path or an anchor. Everything else is removed: scripts,
styles, frames, pictures, `on...` attributes and every other attribute.

## Markdown and code editors

A Markdown editor edits Markdown text, with buttons for formatting. A code editor edits source code and colors its
syntax. Both send text.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Toolbar(buttons...)` | Which buttons a rich editor has, such as `"bold"`, `"h2"` or `"link"`. |
| `MinHeight(px)`, `MaxHeight(px)` | The smallest and largest height of a rich or Markdown editor, in pixels. |
| `Language(lang)` | The language of a code editor, such as `"json"`. |
| `Wrap()` | Wraps long lines in a code editor. |
| `Rows(n)` | How tall a code editor is, in lines. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `toolbar(buttons)` | Which buttons a rich editor has, such as `"bold"`, `"h2"` or `"link"`. |
| `min_height(px)`, `max_height(px)` | The smallest and largest height of a rich or Markdown editor, in pixels. |
| `language(lang)` | The language of a code editor, such as `"json"`. |
| `wrap()` | Wraps long lines in a code editor. |
| `rows(n)` | How tall a code editor is, in lines. |
<!-- /rust -->

```go fragment
larakit.MarkdownEditor("body", "Body").MinHeight(180).MaxHeight(600),
larakit.CodeEditor("settings", "Settings").Language("json").Wrap().Rows(12),
```

```rust fragment
markdown_editor("body", "Body", |p: &Post| p.body.clone())
    .min_height(180)
    .max_height(600),
code_editor("settings", "Settings", |s: &Site| s.settings.clone())
    .language("json")
    .wrap()
    .rows(12),
```

## Checkbox and toggle

Both edit a true or false value. A toggle is a switch.

<!-- go -->
| Method | What it does |
| --- | --- |
| `LabelAbove()` | Puts the label above the checkbox or toggle instead of next to it. |
| `OnColor(tone)` | The color of a toggle that is on. |
| `OffColor(tone)` | The color of a toggle that is off. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `label_above()` | Puts the label above the checkbox or toggle instead of next to it. |
| `on_color(tone)` | The color of a toggle that is on. |
| `off_color(tone)` | The color of a toggle that is off. |
<!-- /rust -->

The colors are the 12 tones: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`,
`orange`, `teal` and `cyan`.

```go fragment
larakit.Toggle("featured", "Featured").OnColor("success").Helper("Shown first on the home page."),
```

```rust fragment
toggle("featured", "Featured", |p: &Post| p.featured)
    .on_color("success")
    .helper("Shown first on the home page."),
```

## Radio, toggle buttons and checkbox list

These show all their options at once, so they suit a short list. They take their options the way a select does: as
texts, or as choices with labels and descriptions. See [selects and relations](selects-and-relations.md#choices).

A radio and toggle buttons have one value. A checkbox list has several, as a list.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Inline()` | Puts the options of a radio next to each other. |
| `Boolean(yes, no)` | Offers true and false, with these labels, on a radio or toggle buttons. |
| `Grouped()` | Joins toggle buttons into one bar. |
| `FullWidth()` | Stretches toggle buttons across the field. |
| `Colors(map)` | The color of each chosen toggle button, one of the 12 tones. |
| `Variant(v)`, `Solid()`, `Soft()`, `Outline()` | How a chosen toggle button looks. `soft` is the default. |
| `Size(size)` | The size of toggle buttons: `xs`, `sm`, `md` or `lg`. |
| `Columns(n)` | Spreads the options over columns. |
| `SelectAll()` | Adds buttons to a checkbox list that choose all or none. |
| `ConfirmChanges()` | Asks before an edit form saves a changed checkbox list, and lists what was added and taken away. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `inline()` | Puts the options of a radio next to each other. |
| `yes_no(yes, no)` | Offers true and false, with these labels, on a radio or toggle buttons. |
| `grouped()` | Joins toggle buttons into one bar. |
| `full_width()` | Stretches toggle buttons across the field. |
| `colors([(value, tone)])` | The color of each chosen toggle button, one of the 12 tones. |
| `variant(v)`, `solid()`, `soft()`, `outline()` | How a chosen toggle button looks. `soft` is the default. |
| `size(size)` | The size of toggle buttons: `xs`, `sm`, `md` or `lg`. |
| `columns(n)` | Spreads the options over columns. |
| `select_all()` | Adds buttons to a checkbox list that choose all or none. |
| `confirm_changes()` | Asks before an edit form saves a changed checkbox list, and lists what was added and taken away. |
<!-- /rust -->

When the choices of a checkbox list have groups, the list shows each group in a box of its own, with a box that ticks
the whole group and how many of it are ticked. Columns then spread the groups.

```go fragment
larakit.ToggleButtons("status", "Status", "draft", "published").
	Grouped().Colors(map[string]string{"draft": "warning", "published": "success"}),
larakit.Radio("approved", "Approved").Boolean("Yes", "No").Inline(),
larakit.CheckboxList("days", "Days", "mon", "tue", "wed", "thu", "fri").Columns(3).SelectAll(),
```

```rust fragment
toggle_buttons("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
    .grouped()
    .colors([("draft", "warning"), ("published", "success")]),
radio("approved", "Approved", &[], |c: &Comment| c.approved)
    .yes_no("Yes", "No")
    .inline(),
checkbox_list("days", "Days", &["mon", "tue", "wed", "thu", "fri"], |s: &Shift| s.days.clone())
    .columns(3)
    .select_all(),
```

To show the records of a many-to-many relationship as checkboxes, see [many to
many](selects-and-relations.md#many-to-many).

## Tags input

A tags input edits a list of short texts. People type a text and press Enter, or the separator, to add it.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Separator(s)` | A character that also adds the text as a tag, such as `","`. |
| `Suggestions(tags...)` | Tags to suggest as people type. |
| `MinItems(n)`, `MaxItems(n)` | The fewest and most tags. |
| `Tone(tone)` | The color of the tags, one of the 12 tones. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `separator(s)` | A character that also adds the text as a tag, such as `","`. |
| `suggestions(tags)` | Tags to suggest as people type. |
| `min_items(n)`, `max_items(n)` | The fewest and most tags. |
| `tone(tone)` | The color of the tags, one of the 12 tones. |
<!-- /rust -->

```go fragment
larakit.TagsInput("keywords", "Keywords").Separator(",").Suggestions("news", "guide").MaxItems(8),
```

```rust fragment
tags_input("keywords", "Keywords", |a: &Article| a.keywords.clone())
    .separator(",")
    .suggestions(["news", "guide"])
    .max_items(8),
```

The value is a list of texts, so the column holds a list, such as a JSON column.

## Key-value pairs

A key-value field edits pairs of a key and a value, both text, such as the options of a post. Its value is an object,
so the column is a JSON column.

<!-- go -->
| Method | What it does |
| --- | --- |
| `KeyLabel(s)`, `ValueLabel(s)` | The headings of the key and value columns. |
| `KeyPlaceholder(s)`, `ValuePlaceholder(s)` | The text in an empty key or value. |
| `AddLabel(s)` | The label of the button that adds a pair. |
| `DisableEditingKeys()`, `DisableEditingValues()` | Stops people from changing the keys or the values. |
| `Reorderable()` | Lets people drag the pairs into another order. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `key_label(s)`, `value_label(s)` | The headings of the key and value columns. |
| `key_placeholder(s)`, `value_placeholder(s)` | The text in an empty key or value. |
| `add_label(s)` | The label of the button that adds a pair. |
| `disable_editing_keys()`, `disable_editing_values()` | Stops people from changing the keys or the values. |
| `reorderable()` | Lets people drag the pairs into another order. |
<!-- /rust -->

```go fragment
larakit.KeyValue("options", "Options").KeyLabel("Option").ValueLabel("Value").AddLabel("Add option"),
```

```rust fragment
key_value("options", "Options", |p: &Post| serde_json::to_value(&p.options).unwrap_or_default())
    .key_label("Option")
    .value_label("Value")
    .add_label("Add option"),
```

## Repeater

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
larakit.Repeater("items", "Items",
	larakit.TextInput("sku", "SKU").Required(),
	larakit.TextInput("quantity", "Quantity").Integer().Min(1).Required(),
).Table().Reorderable().AddLabel("Add item").MinItems(1).MaxItems(50),
```

```rust fragment
repeater(
    "items",
    "Items",
    [
        text_input("sku", "SKU", nothing).required(),
        text_input("quantity", "Quantity", nothing).integer().min(1).required(),
    ],
    |o: &Invoice| serde_json::to_value(&o.items).unwrap_or_default(),
)
.table()
.reorderable()
.add_label("Add item")
.min_items(1)
.max_items(50),
```

The value is a list of objects, one for each item, so the column is a JSON column and the input holds a list. When
your rules refuse a field of an item, the error shows under that field of that item. See [validation
errors](forms.md#validation-errors).

A repeater can't hold another repeater or a file field.

## Slider and one-time code

A slider picks a number on a track, or two numbers, a range, with the range option. A one-time code is a code such as
`482913`, in one box per character.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Range()` | Picks two numbers, as a list `[low, high]`. |
| `Min(v)`, `Max(v)`, `Step(v)` | The ends of the track, and the step between numbers. |
| `Marks()` | Shows marks along the track. |
| `Tone(tone)` | The color of the track, one of the 12 tones. |
| `Length(n)` | How many boxes a one-time code has, from 2 to 12. |
| `Numeric()` | Takes only digits in a one-time code. |
| `SubmitOnCompletion()` | Sends the form as soon as every box of a one-time code is filled. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `range()` | Picks two numbers, as a list `[low, high]`. |
| `min(v)`, `max(v)`, `step(v)` | The ends of the track, and the step between numbers. |
| `marks()` | Shows marks along the track. |
| `tone(tone)` | The color of the track, one of the 12 tones. |
| `length(n)` | How many boxes a one-time code has, from 2 to 12. |
| `numeric()` | Takes only digits in a one-time code. |
| `submit_on_completion()` | Sends the form as soon as every box of a one-time code is filled. |
<!-- /rust -->

```go fragment
larakit.Slider("rating", "Rating").Min(0).Max(5).Step(1).Marks().Tone("warning"),
larakit.OneTimeCode("code", "Code").Length(6).Numeric().SubmitOnCompletion(),
```

```rust fragment
slider("rating", "Rating", |p: &Post| p.rating)
    .min(0)
    .max(5)
    .step(1)
    .marks()
    .tone("warning"),
one_time_code("code", "Code", nothing)
    .length(6)
    .numeric()
    .submit_on_completion(),
```

## Dates and times

The pickers show a calendar or a clock and send text in a fixed form, so your input can read it.

<!-- go -->
| Function | Sends | Notes |
| --- | --- | --- |
| `DatePicker` | `2026-01-31` | The column is a `time.Time`, a `date.Date` or text. |
| `DateTimePicker` | `2026-01-31T12:00:00Z` | Shown in the visitor's time zone, sent in UTC. |
| `TimePicker` | `12:00`, or `12:00:30` with seconds | |

`Seconds()` lets people choose the seconds of a time. `Min` and `Max` limit the days or times people can choose, in
the same form as the value. Larakit writes a `time.Time` in the right form by itself.
<!-- /go -->
<!-- rust -->
| Function | Sends | Notes |
| --- | --- | --- |
| `date_picker` | `2026-01-31` | |
| `date_time_picker` | `2026-01-31T12:00:00Z` | Shown in the visitor's time zone, sent in UTC. |
| `time_picker` | `12:00`, or `12:00:30` with seconds | |

`seconds()` lets people choose the seconds of a time. `min` and `max` limit the days or times people can choose, in
the same form as the value. The read closure gives the value as text in the same form, as `to_string()` does for a
`Timestamp`.
<!-- /rust -->

```go fragment
larakit.DateTimePicker("published_at", "Published at").Hint("Your time"),
larakit.DatePicker("starts_on", "Starts on").Min("2026-01-01"),
```

```rust fragment
date_time_picker("published_at", "Published at", |p: &Post| {
    p.published_at.as_ref().map(|t| t.to_string())
})
.hint("Your time"),
date_picker("starts_on", "Starts on", |e: &Event| e.starts_on.to_string()).min("2026-01-01"),
```

## Hidden field

A hidden field sends a value that nobody sees, such as where a record came from. A visitor can still change it with
the browser's tools, so your rules must check it like any other value. To keep a value that nobody may change, hide
or disable the field for the form instead (see [fields for one form only](forms.md#fields-for-one-form-only)): then
the server keeps the value.

```go fragment
larakit.HiddenField("source").Default("admin"),
```

```rust fragment
hidden_field("source", |l: &Lead| l.source.clone()).default_value("admin"),
```

## Custom field

A custom field edits a value with a component that a plugin brings, such as a row of stars. `kind` is the plugin's
name and the component's name, as `plugin/name`. Settings for the component go in its props.

```go fragment
larakit.CustomField("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
```

```rust fragment
custom_field("stars/stars", "rating", "Rating", |p: &Post| p.rating)
    .props(serde_json::json!({ "max": 5 })),
```

The panel refuses to start when no installed plugin has that field. See [plugins](../plugins.md).

To draw a field of any kind with a React component of your application instead, give it a component of its own. See
[layout parts](../panel/parts.md).

## Options of every field

These options work on every kind of field, unless the table says otherwise.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Required()` | Marks the field as required. Your rules must still check it. |
| `Default(v)` | What a new record starts with: a list for a field with several values, true or false for a checkbox. |
| `Placeholder(text)` | Text shown while the field is empty. For a select, it is the text when nothing is chosen. |
| `Helper(text)` | Small text below the field. |
| `Hint(text)` | Small text at the end of the label's line. |
| `Prefix(text)` | Text in front of what people type, such as `https://`. It is not part of the value. |
| `Suffix(text)` | Text behind what people type, such as `EUR`. It is not part of the value. |
| `Min(v)`, `Max(v)` | Limit a number, date or time in the browser. |
| `Step(v)` | The step of a number, such as `0.01`. |
| `MinLength(n)`, `MaxLength(n)` | Limit the length of a text in the browser. |
| `ReadOnly()` | Shows the text without letting people type. It is not a permission. |
| `Disabled()` | Shows the field, but nobody can change it. The server keeps its value. |
| `Autofocus()` | Puts the cursor in this field when the form opens. |
| `Autocomplete(kind)` | The browser's autocomplete, such as `email`, `name` or `off`. |
| `Autocapitalize(kind)` | The capitals of a phone's keyboard, such as `words`. |
| `InputMode(mode)` | The keyboard of a phone, such as `decimal` or `numeric`. |
| `HiddenLabel()` | Hides the label, but not from screen readers. |
| `InlineLabel()` | Puts the label in front of the field instead of above it. |
| `Span(n)` | How many columns of the form the field takes. |
| `SpanFull()` | Makes the field as wide as the form. |
| `AllowSee(f)` | Decides for each request who sees the field. Others can't read or change its value. |
| `AllowChange(f)` | Decides for each request who may change the field. For others it is disabled. |
| `Component(name)` | Draws the field with a React component of your application. See [layout parts](../panel/parts.md). |
| `Props(map)` | Data for the field's component, or settings for a custom field. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `required()` | Marks the field as required. Your rules must still check it. |
| `default_value(v)` | What a new record starts with: a list for a field with several values, true or false for a checkbox. |
| `placeholder(text)` | Text shown while the field is empty. For a select, it is the text when nothing is chosen. |
| `helper(text)` | Small text below the field. |
| `hint(text)` | Small text at the end of the label's line. |
| `prefix(text)` | Text in front of what people type, such as `https://`. It is not part of the value. |
| `suffix(text)` | Text behind what people type, such as `EUR`. It is not part of the value. |
| `min(v)`, `max(v)` | Limit a number, date or time in the browser. |
| `step(v)` | The step of a number, such as `0.01`. |
| `min_length(n)`, `max_length(n)` | Limit the length of a text in the browser. |
| `read_only()` | Shows the text without letting people type. It is not a permission. |
| `disabled()` | Shows the field, but nobody can change it. The server keeps its value. |
| `autofocus()` | Puts the cursor in this field when the form opens. |
| `autocomplete(kind)` | The browser's autocomplete, such as `email`, `name` or `off`. |
| `autocapitalize(kind)` | The capitals of a phone's keyboard, such as `words`. |
| `input_mode(mode)` | The keyboard of a phone, such as `decimal` or `numeric`. |
| `hidden_label()` | Hides the label, but not from screen readers. |
| `inline_label()` | Puts the label in front of the field instead of above it. |
| `span(n)` | How many columns of the form the field takes. |
| `span_full()` | Makes the field as wide as the form. |
| `allow_see(f)` | Decides for each request who sees the field. Others can't read or change its value. |
| `allow_change(f)` | Decides for each request who may change the field. For others it is disabled. |
| `component(name)` | Draws the field with a React component of your application. See [layout parts](../panel/parts.md). |
| `props(json)` | Data for the field's component, or settings for a custom field. |
<!-- /rust -->

The options that show, hide, require or disable a field depending on another field or on the form are on the
[forms](forms.md#conditional-fields) page.

The options of the browser, such as a required mark, a maximum length or a minimum, help people fill in the form.
Anyone can send a request without them, so put every check that matters in your rules too.

## Which option fits which field

Larakit checks the fields when the panel starts, and refuses an option that a field can't use, with a message that
names the field. These are the rules:

<!-- go -->
- Only a text input can have a type (`Email`, `Numeric`, `Password`, `Color` and the others), a mask or a copy button.
- `Revealable` needs `Password`. A password can't be copyable or have a default.
- Only `Textarea` has `Autosize`. Only `Textarea` and `CodeEditor` have `Rows`.
<!-- /go -->
<!-- rust -->
- Only a text input can have a type (`email`, `numeric`, `password`, `color` and the others), a mask or a copy button.
- `revealable` needs `password`. A password can't be copyable or have a default.
- Only `textarea` has `autosize`. Only `textarea` and `code_editor` have `rows`.
<!-- /rust -->
- Spans and columns are from 1 to 12.
- A color is one of the 12 tones.
- Two fields of one form can't have the same key.

The rules for selects and their options are on the [selects and relations](selects-and-relations.md) page.
