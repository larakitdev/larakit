---
title: File uploads
description: Upload files and pictures in a form, decide how big they may be and where they are kept, and show them in the table.
---

# File uploads

A file field gives a form a drop zone. People drop a file on it or choose one, and the file is stored at once, before
the form is saved. The record keeps the path of the file in one of its columns, as text. Use it for a product's
photo, a post's cover or an invoice as a PDF.

## A product photo

This is the whole screen of products, with a photo for each one. The table shows the photo, and the form uploads it:

```go
// admin/products.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products is the screen of the shop's products, each with a photo.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").Icon("package").
		Columns(
			larakit.Image("photo", "Photo"),
			larakit.Text("name", "Name"),
			larakit.Text("sku", "SKU"),
		).
		Form(fillProduct,
			larakit.TextInput("name", "Name").Required(),
			larakit.TextInput("sku", "SKU").Required(),
			larakit.TextInput("price", "Price").Integer().Min(0).Suffix("cents"),
			larakit.TextInput("stock", "Stock").Integer().Min(0),
			larakit.Toggle("active", "For sale").Default(true),
			larakit.FileUpload("photo", "Photo").Image().MaxSize(2048).Directory("products/photos"),
		).
		Deletable()
}

// fillProduct copies the validated input to the product.
func fillProduct(in models.ProductInput, p *models.Product) {
	p.Name, p.Sku, p.Price, p.Stock = in.Name, in.Sku, in.Price, in.Stock
	p.Active, p.Photo = in.Active, in.Photo
}
```

```rust
// src/admin/products.rs
use larakit::{Resource, file_upload, image, text, text_input, toggle};
use laravel::model::{create, update};

use crate::models::{Product, ProductInput};

/// The screen of the shop's products, each with a photo.
pub fn products() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("package")
        .columns([
            image("photo", "Photo", |p: &Product| p.photo.clone()),
            text("name", "Name", |p: &Product| p.name.clone()),
            text("sku", "SKU", |p: &Product| p.sku.clone()),
        ])
        .form(
            [
                text_input("name", "Name", |p: &Product| p.name.clone()).required(),
                text_input("sku", "SKU", |p: &Product| p.sku.clone()).required(),
                text_input("price", "Price", |p: &Product| p.price)
                    .integer()
                    .min(0)
                    .suffix("cents"),
                text_input("stock", "Stock", |p: &Product| p.stock)
                    .integer()
                    .min(0),
                toggle("active", "For sale", |p: &Product| p.active).default_value(true),
                file_upload("photo", "Photo", |p: &Product| p.photo.clone())
                    .image()
                    .max_size(2048)
                    .directory("products/photos"),
            ],
            create_product,
            update_product,
        )
        .deletable(Product::delete)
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

Open `/admin/products/create`. The Photo field is a drop zone. Drop a picture on it: it is uploaded at once and shows
as a small preview. A file that is not a picture, or one bigger than 2 MB, is refused with an error under the field.
Save the form, and the list shows the photo in its first column.

The value of a file field is the stored file's path, such as `products/photos/9f2c...e1.png`. The form sends it like
any other text, so the input holds it as text, your rules check it as text, and your code copies it to the model.
<!-- go -->
`ProductInput` has `Photo string` with `rule.Max(255)`, and `fill` copies it to `Photo`.
<!-- /go -->
<!-- rust -->
`ProductInput` has `#[validate(max_length(255))] pub photo: String`, and `create` and `update` copy it to `photo`.
<!-- /rust -->
A field without a file sends an empty value.

## Options

<!-- go -->
| Method | What it does |
| --- | --- |
| `Image()` | Accepts JPEG, PNG, GIF and WebP pictures, and shows them as previews. |
| `Accept(kinds...)` | Accepts only these kinds of files: `"pdf"`, `"application/pdf"` or `"image/*"`. |
| `MaxSize(kb)` | The largest file, in kilobytes. The default is 10240, which is 10 MB. |
| `Directory(dir)` | The directory the files go to, such as `"covers"`. The default is the screen's name, such as `products`. |
| `Disk(name)` | The storage disk of the files, such as `"s3"`. The default is your application's default disk. |
| `Multiple()` | Accepts several files. The value is a list of paths. |
| `MaxItems(n)` | How many files, with `Multiple`. |
| `KeepFiles()` | Keeps old files on the disk when a record lets go of them. See [old files](#old-files). |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `image()` | Accepts JPEG, PNG, GIF and WebP pictures, and shows them as previews. |
| `accept(kinds)` | Accepts only these kinds of files: `"pdf"`, `"application/pdf"` or `"image/*"`. |
| `max_size(kb)` | The largest file, in kilobytes. The default is 10240, which is 10 MB. |
| `directory(dir)` | The directory the files go to, such as `"covers"`. The default is the screen's name, such as `products`. |
| `disk(name)` | The storage disk of the files, such as `"s3"`. The default is your application's default disk. |
| `multiple()` | Accepts several files. The value is a list of paths. |
| `max_items(n)` | How many files, with `multiple()`. |
| `keep_files()` | Keeps old files on the disk when a record lets go of them. See [old files](#old-files). |
<!-- /rust -->

The other options of a field, such as a helper text, a span or a condition, work on a file field too. See
[options of every field](fields.md#options-of-every-field).

### Several files

A field that takes several files has a list of paths as its value. The column holds the list, such as a JSON column,
and the input is a list of texts. This field takes up to three PDF files or pictures, in place of the photo field:

```go fragment
larakit.FileUpload("documents", "Documents").Accept("pdf", "image/*").Multiple().MaxItems(3),
```

```rust fragment
file_upload("documents", "Documents", |p: &Product| p.documents.clone())
    .accept(["pdf", "image/*"])
    .multiple()
    .max_items(3),
```

Here `documents` is a list column of your model. The server refuses a list on a field without <!-- go -->`Multiple`<!-- /go --><!-- rust -->`multiple()`<!-- /rust -->, and more files than the most it allows, with an error under the field.

## Size and kind

The server checks every file when it is uploaded, before it is stored:

- A file bigger than the field's largest size is refused with "The file may be at most 2048 KB."
- A file of a kind the field doesn't accept is refused. The kind is detected from the file's contents, not from its
  name, so a renamed file is still refused. A file of plain text is `txt` (`text/plain`), or `json`, `csv` or `tsv`.
- Kinds that a browser runs, such as HTML, SVG, XML and JavaScript, are refused unless the field names that exact
  kind, such as `"image/svg+xml"`. `"image/*"` never lets an SVG in.

The browser checks the size and the kind as well, so most mistakes are caught before anything is sent. Your
framework, or a proxy in front of the application, may limit the size of a request too. A file bigger than that limit
never reaches the panel, so keep that limit above the largest file any field allows.

## Where files are kept

Each file is stored under a random name, in the field's directory, on the field's disk. A photo uploaded on the
products screen above is kept at a path like `products/photos/9f2c...e1.png`, and that path is what the record holds.

Disks are part of your application's storage configuration, not of Larakit. The default disk is `local`, which is
`storage/app/private`, and the `FILESYSTEM_DISK` environment variable chooses another one.
<!-- go -->
The [filesystem documentation of Laravel Go](https://laravel.com/go/docs/filesystem) explains the disks, S3 and
Laravel Cloud Object Storage.
<!-- /go -->
<!-- rust -->
The [filesystem documentation of Laravel Rust](https://laravel.com/rust/docs/filesystem) explains the disks, S3 and
Laravel Cloud Object Storage.
<!-- /rust -->

The panel serves the files itself, so they don't have to be on a public disk. The default private disk is a good
place for them.

A local `storage/` directory belongs to one server, and many hosts erase it on every deploy. In production, keep
uploads on an S3-compatible disk or in Laravel Cloud Object Storage. Choose it for one field with <!-- go -->`Disk("s3")`<!-- /go --><!-- rust -->`disk("s3")`<!-- /rust -->, or for the whole application as its default disk.

### Old files

When someone removes a file from a field, replaces it, or deletes the record, Larakit deletes the old file once the
change is saved. If the change fails, the file stays. Only files in the field's own directory are deleted, so a path
that points elsewhere is left alone. Add <!-- go -->`KeepFiles()`<!-- /go --><!-- rust -->`keep_files()`<!-- /rust -->
to keep old files, for example when other records share them.

A file that is uploaded but never saved with a form, such as when someone closes the form, stays on the disk. Clear
those with your own code if they matter, such as in a scheduled task that deletes old files nobody points at.

## Who may upload and download

Uploading and downloading go through the panel's own addresses, with the same checks as the form:

| Address | What it does |
| --- | --- |
| `POST /admin/api/products/uploads/photo` | Stores a file for the Photo field. |
| `GET /admin/api/products/files/photo?path=...` | Sends a stored file of the Photo field. |

- **Uploading** needs the permission to create or to update records of the screen, and a field this visitor may see
  and change in that form. Everyone else gets a 403 or a 404 answer.
- **Downloading** works for a file of a record the visitor may see, through the screen's query, the tenant and the
  record rules, in a field they see. It also works for a file they uploaded themselves in this session. Knowing a path
  is not enough.
- **Saving** a form checks every path it sends: each must be a file this visitor uploaded in their session, or one the
  record already has. Nobody can attach somebody else's file by sending its path. A path that doesn't pass shows
  "Upload the file again." under the field.

The session remembers the last 50 files each visitor uploaded. The panel only sends files from the field's own
directory, so nobody can read other files on the disk by changing a path. Pictures (PNG, JPEG, GIF and WebP) are shown
in the browser. Every other file is downloaded, and both are sent with headers that stop an uploaded page or script
from running on the panel's site. See [security](../security.md#uploads-that-cant-run) for the rest.

The form itself saves as JSON, with the paths in it. A form posted as a multipart upload is refused.

## Pictures in the table and the view

An image column with the same key as a file field shows the uploaded picture, as `photo` does in the products screen
above. The panel turns the path into its own address for the file, so this works on a private disk too. See
[columns](columns.md#pictures) for the options of an image column, such as its size.

The view page of a record shows pictures, and links to the other files. See [infolists](infolists.md).

## Where file fields work

| Form | Files |
| --- | --- |
| The form of a screen, to create and edit records | Yes |
| The form of a [relation manager](relation-managers.md) | Yes |
| The form of an [action](actions.md#files-in-an-actions-form), on a row, above the table, on a page or in the topbar | Yes |
| A field inside a [repeater](fields.md#repeater) | No |
| The form of a [page of the panel](../panel/pages.md#a-form) | No |
| A [bulk action](actions.md#bulk-actions) | No, a bulk action has no form |

The panel refuses to start when a file field is somewhere it can't work, and the message names the field.
