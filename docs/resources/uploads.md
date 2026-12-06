---
title: File uploads
description: Upload files and pictures in a form, decide how big they may be and where they are kept, and show them in the table.
---

# File uploads

A file field gives a form a drop zone. People drop a file on it or choose one, and it is stored right away, before
the form is saved. A picture shows as a small preview, any other file as its name. The record keeps the path of the
file in one of its columns, as text.

## A cover picture

```go
larakit.FileUpload("cover", "Cover").Image().MaxSize(2048)
```

```rust
file_upload("cover", "Cover", |p: &Post| p.cover.clone())
    .image()
    .max_size(2048)
```

The value is the file's path, so the input holds it as text and copies it to the model like any other value. Your
rules check it as text:

```go
// In PostInput:
Cover string `json:"cover"`

// In Rules:
rule.Field(&in.Cover, rule.Max(255)),
```

```rust
#[validate(max_length(255))]
pub cover: Option<String>,
```

A field that has no file sends an empty value.

## Options

<!-- go -->
| Method | What it does |
| --- | --- |
| `Image()` | Accepts JPEG, PNG, GIF and WebP pictures, and shows them. |
| `Accept(kinds...)` | Accepts only these kinds of files: `"pdf"`, `"application/pdf"` or `"image/*"`. HTML, SVG, XML and JavaScript are taken only when named exactly, such as `"image/svg+xml"`. |
| `MaxSize(kb)` | The largest file, in kilobytes. The default is 10240, which is 10 MB. |
| `Directory(dir)` | The directory the files go to, such as `"covers"`. The default is the screen's name, such as `posts`. |
| `Disk(name)` | The storage disk of the files, such as `"public"`. The default is your application's default disk. |
| `Multiple()` | Accepts several files. The value is a list of paths. |
| `MaxItems(n)` | How many files, with `Multiple`. |
| `KeepFiles()` | Keeps old files on the disk. See below. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `image()` | Accepts JPEG, PNG, GIF and WebP pictures, and shows them. |
| `accept([kinds])` | Accepts only these kinds of files: `"pdf"`, `"application/pdf"` or `"image/*"`. HTML, SVG, XML and JavaScript are taken only when named exactly, such as `"image/svg+xml"`. |
| `max_size(kb)` | The largest file, in kilobytes. The default is 10240, which is 10 MB. |
| `directory(dir)` | The directory the files go to, such as `"covers"`. The default is the screen's name, such as `posts`. |
| `disk(name)` | The storage disk of the files, such as `"public"`. The default is your application's default disk. |
| `multiple()` | Accepts several files. The value is a list of paths. |
| `max_items(n)` | How many files, with `Multiple`. |
| `keep_files()` | Keeps old files on the disk. See below. |
<!-- /rust -->

```go
larakit.FileUpload("attachments", "Attachments").Accept("pdf", "image/*").Multiple().MaxItems(3)
```

```rust
file_upload("attachments", "Attachments", |p: &Post| p.attachments.clone())
    .accept(["pdf", "image/*"])
    .multiple()
    .max_items(3)
```

With `Multiple`, the column holds a list of paths, such as a JSON column, and the input is a list of texts.

Larakit checks the size and the kind of each file when it is uploaded, and answers with an error under the field if a
file is too big or not accepted. The kind is detected from the file's contents, not only from its name, so a renamed
file is still refused.

A file field works in the form of an action too: see [files in an action's form](actions.md#files-in-an-actions-form).

## Where files are kept

Each file is stored under a random name, in the field's directory, on the field's disk. A cover uploaded to the posts
screen is kept at a path like `posts/9f2c...e1.png`, and that path is what the record holds.

Disks are part of your application's storage configuration, not of Larakit. The default disk is `local`, which is
`storage/app/private`, and the `FILESYSTEM_DISK` environment variable chooses another one. The `public` disk is
`storage/app/public`.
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

A local `storage/` directory belongs to one server, and many hosts erase it on every deploy. In production, keep uploads
on an S3-compatible disk or in Laravel Cloud Object Storage, and choose it with `Disk` or as the default disk.

When someone removes a file from a field, replaces it, or deletes the record, Larakit deletes the old file once the
change is saved. If the change fails, the file stays. Only files in the field's own directory are deleted, so a path
that points elsewhere is left alone. Add <!-- go -->`KeepFiles()`<!-- /go --><!-- rust -->`keep_files()`<!-- /rust --> to keep old files, for example
when other records share them.

A file that is uploaded but never saved with a form stays on the disk. Clear those with your own code if they matter,
such as in a scheduled task.

## Uploaded files can't run

Files that people upload are not trusted, so the panel serves them in a way that keeps them from running:

- The panel sends a stored file only to those who may see the screen, through an address of its own, not from a
  public directory.
- Only pictures (PNG, JPEG, GIF and WebP) are shown in the browser. Every other file is downloaded, so an uploaded
  HTML page or script never opens on the panel's site.
- The panel only sends files from the field's own directory, so nobody can read other files on the disk by changing
  a path.

The form is checked too. When it is saved, each path it sends must be a file that this visitor uploaded in their
session, or one that the record already has. Nobody can attach somebody else's file by sending its path. If a path
doesn't pass, the field shows "Upload the file again."

Uploading needs the permission to create or update records of the screen, and a field that the visitor may change.

See [security](../security.md) for what else the panel does.

## Show pictures in the table

An image column with the same key as a file field shows the uploaded picture. The panel turns the path into its own
address for the file, so this works on a private disk too.

```go
Columns(
	larakit.Image("cover", "Cover"),
	larakit.Text("title", "Title"),
)
```

```rust
.columns([
    image("cover", "Cover", |p: &Post| p.cover.clone()),
    text("title", "Title", |p: &Post| p.title.clone()),
])
```

The view page of a record shows pictures and links to the other files. See [columns](columns.md) for the options of an
image column, such as its size.

A file field can't be part of an [action's form](actions.md#a-form-in-an-action).
