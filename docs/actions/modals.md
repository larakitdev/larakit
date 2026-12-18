---
title: Modals and forms
description: How an action asks before it runs, where it opens, and a form of its own, with files.
---

# Modals and forms

## How it looks

<!-- go -->
| Method | What it does |
| --- | --- |
| `Confirm(question)` | Asks a question before the action runs. People can still say no. |
| `Danger()` | Marks an action that destroys something. Its button and its question are in the danger color, red by default. |
| `Icon(name)` | The picture on the button. Without one, the button shows its label only. |
| `Color(color)` | One of 12 colors: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` or `cyan`. |
| `Variant(v)` | The style of the button: `solid`, `soft`, `outline`, `ghost` or `link`. `Solid()`, `Soft()`, `Outline()`, `Ghost()` and `Link()` are short for it. |
| `Size(size)` | The size of the button: `xs`, `sm`, `md` or `lg`. |
| `IconOnly()` | Shows only the icon, with the label as its tooltip. Needs an icon. |
| `InMenu()` | Puts the action of a row in the row's ⋮ menu. Row actions only. |
| `Outside()` | Keeps the action of a row out of the ⋮ menu, as a button of its own. Row actions only. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `confirm(question)` | Asks a question before the action runs. People can still say no. |
| `danger()` | Marks an action that destroys something. Its button and its question are in the danger color, red by default. |
| `icon(name)` | The picture on the button. Without one, the button shows its label only. |
| `color(color)` | One of 12 colors: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` or `cyan`. |
| `variant(v)` | The style of the button: `solid`, `soft`, `outline`, `ghost` or `link`. `solid()`, `soft()`, `outline()`, `ghost()` and `link()` are short for it. |
| `size(size)` | The size of the button: `xs`, `sm`, `md` or `lg`. |
| `icon_only()` | Shows only the icon, with the label as its tooltip. Needs an icon. |
| `in_menu()` | Puts the action of a row in the row's ⋮ menu. Row actions only. |
| `outside()` | Keeps the action of a row out of the ⋮ menu, as a button of its own. Row actions only. |
<!-- /rust -->

Without either of the last two, the table decides: a row with more than one action puts them in its ⋮ menu. How the
View and Edit buttons of a row look, and whether all row buttons are icons, is on the
[tables](../tables/overview.md#the-view-and-edit-buttons) page.

The icon names are those of the panel's icon set, such as `send`, `check`, `archive`, `trash`, `mail` or `download`.
The whole list is <!-- go -->`larakit.Icons`<!-- /go --><!-- rust -->`larakit::ICONS`<!-- /rust -->, and the panel can
add icons of its own. Larakit refuses an icon it doesn't know when the panel starts.

### The question and the form

A question or a form opens in a dialog in the middle of the screen, over the table. These options change it:

<!-- go -->
| Method | What it does |
| --- | --- |
| `SlideOver()` | Opens the dialog as a drawer at the side of the screen. |
| `ModalEyebrow(text)` | Small text above the dialog's heading. |
| `ModalDescription(text)` | Text below the dialog's heading. |
| `ModalWidth(width)` | The width of the dialog: `sm`, `md`, `lg`, `xl`, `2xl` or `full`. |
| `ModalSubmitLabel(text)` | The label of the button that runs the action. |
| `ModalCancelLabel(text)` | The label of the button that closes the dialog. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `slide_over()` | Opens the dialog as a drawer at the side of the screen. |
| `modal_eyebrow(text)` | Small text above the dialog's heading. |
| `modal_description(text)` | Text below the dialog's heading. |
| `modal_width(width)` | The width of the dialog: `sm`, `md`, `lg`, `xl`, `2xl` or `full`. |
| `modal_submit_label(text)` | The label of the button that runs the action. |
| `modal_cancel_label(text)` | The label of the button that closes the dialog. |
<!-- /rust -->

The Send back action of the posts screen, in a drawer with its own words. These calls go after `.Icon("x")`:

```go fragment
	SlideOver().
	ModalEyebrow("Moderation").
	ModalDescription("Tell the author what needs to change.").
	ModalSubmitLabel("Send back").
	ModalCancelLabel("Keep it published")
```

```rust fragment
    .slide_over()
    .modal_eyebrow("Moderation")
    .modal_description("Tell the author what needs to change.")
    .modal_submit_label("Send back")
    .modal_cancel_label("Keep it published")
```

### Your own components

An action's button can be drawn by a React component of your application, with <!-- go -->`Component(name)`, `Props(data)` and `PartKey(key)`<!-- /go --><!-- rust -->`component(name)`, `props(data)` and `part_key(key)`<!-- /rust -->.
To change every button or every dialog of the panel, replace the layout parts `button` or `modal`. Both are on the
[layout parts](../styling/layout-parts.md) page.

## A form in an action

An action can ask for a few values first, such as the reason to send a post back. The fields are the same as in a
[form](../forms/fields/overview.md), and their input is validated by its own rules. Errors show under the fields, as in a screen's form,
and nothing runs until the input is valid.

<!-- go -->
`larakit.Ask` makes the action: the name, the label, the function and then the fields. The function gets the record
and the validated input, here a `Reason`. Its rules are those of any input of
[Laravel Go](https://laravel.com/go): a `Rules()` method.
<!-- /go -->
<!-- rust -->
`Action::ask` makes the action: the name, the label, the fields and then the function. The fields are
made with `keyed`, because the form has no model and starts empty. The function gets the record and the validated
input, here a `Reason`, a `#[laravel::input]` struct with its `#[validate]` rules.
<!-- /rust -->

An action with a form is an action like any other, so who may run it, its icon, its question and its looks work the
same. Above the table, <!-- go -->`HeaderAsk`<!-- /go --><!-- rust -->`Action::ask` on `()`<!-- /rust --> makes one
with a form that is about no record.

The fields of an action's form are for everyone who may run it. So they can't be hidden, can't be limited to some
people or to one form, and can't be a select that asks the server or adds options. A select with a list of its own
works.

### Files in an action's form

A [file field](../forms/file-uploads.md) works in an action's form as in a screen's form. This products screen has a row action
that replaces a product's photo:

```go
// admin/products.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"

	"app/models"
)

// NewPhoto is what the New photo action asks for: the path of the uploaded file.
type NewPhoto struct {
	File string `json:"file"`
}

func (in *NewPhoto) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.File, rule.Required, rule.Max(255)))
}

// Products is the screen of the shop's products, with a button to give one a new photo.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").Icon("package").
		Columns(
			larakit.Text("name", "Name"),
			larakit.Text("sku", "SKU"),
		).
		Actions(
			larakit.Ask("photo", "New photo", newPhoto,
				larakit.FileUpload("file").Label("Photo").Image().MaxSize(2048).Directory("products/photos"),
			).Icon("image"),
		)
}

// newPhoto keeps the uploaded file as the product's photo.
func newPhoto(ctx context.Context, p *models.Product, in NewPhoto) (string, error) {
	p.Photo = in.File
	return "The photo is changed.", model.Save(ctx, p)
}
```

```rust
// src/admin/products.rs
use larakit::action::Action;
use larakit::{FileUpload, Resource, text};
use laravel::model::update;

use crate::models::Product;

/// What the New photo action asks for: the path of the uploaded file.
#[laravel::input]
#[validate(anyone)]
pub struct NewPhoto {
    #[validate(required, max_length(255))]
    pub file: String,
}

/// The screen of the shop's products, with a button to give one a new photo.
pub fn products() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("package")
        .columns([
            text("name", "Name", |p: &Product| p.name.clone()),
            text("sku", "SKU", |p: &Product| p.sku.clone()),
        ])
        .actions([Action::ask(
            "photo",
            "New photo",
            [FileUpload::keyed("file")
                .label("Photo")
                .image()
                .max_size(2048)
                .directory("products/photos")],
            new_photo,
        )
        .icon("image")])
}

/// Keeps the uploaded file as the product's photo.
async fn new_photo(mut product: Product, input: NewPhoto) -> laravel::Result<String> {
    update!(product { photo: input.file }).await?;
    Ok("The photo is changed.".to_string())
}
```

Press New photo on a product and drop a picture on the form. The file is uploaded at once, to the action's own
address with `/uploads/{field}` added, such as `/admin/api/products/7/actions/photo/uploads/file`, and shows as a
preview. When the form is sent, the action gets the stored path as the field's value, or a list of paths with <!-- go -->`Multiple()`<!-- /go --><!-- rust -->`multiple()`<!-- /rust -->. Without a directory of the field's own, the
files go to `actions/{name}`, such as `actions/photo`.

Uploading asks the same as running the action: a visitor who may not run it on that record can't upload for it
either, and someone who previews a role uploads nothing. The action only takes files this visitor uploaded for that
field of that action, on that record. Any other path, such as one typed by hand or one of an older session, is an
error under the field: "Upload the file again." The size, the kind and the [other checks](../forms/file-uploads.md#size-and-kind)
are those of every file field.

The action decides what happens to the file. A file it doesn't keep stays on the disk, and so does the old photo
here, so move or delete files in the action if that matters. A file field can't be inside a repeater, as in a
screen's form.

### What can't take files

A [bulk action](bulk-actions.md) has no form, so it can't take files. The form of a [custom
page](../configuration/page-forms.md) can't have a file field either: put the file in an action on the page instead.
