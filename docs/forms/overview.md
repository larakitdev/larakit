---
title: Forms
description: Create and edit records with a form whose input is validated on the server, arranged in sections, tabs and grids.
---

# Forms

A form creates and edits the records of a screen. Give a screen a form, and its list gets a New button and an Edit
button on every row. The server checks what was typed with your validation rules, shows the errors under the
fields, and saves the record.

<img alt="An edit form of the demo shop, with sections, a toggle and a file drop zone" src="../images/form.png">

Every kind of field is on the [fields](fields/overview.md) page. Selects have [a page of their own](selects/overview.md),
and so do [file uploads](file-uploads.md).

## A form

A form has two parts: the fields that people see, and an input type with your validation rules. This is the whole
screen of blog posts, with a form in three sections:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts is the screen of blog posts, with a form to write and edit them.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
		).
		Form(fillPost,
			larakit.Section("Post",
				larakit.TextInput("title").Required().MaxLength(120),
				larakit.TextInput("slug").Helper("The end of the post's address."),
				larakit.Textarea("body").Rows(10),
			),
			larakit.Section("Publishing",
				larakit.Select("status").Choices(
					larakit.Choice{Value: "draft", Label: "Draft"},
					larakit.Choice{Value: "published", Label: "Published"},
				).Default("draft").Required(),
				larakit.DateTimePicker("published_at").VisibleWhen("status", "published"),
				larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
				larakit.SelectFrom[models.Category]("category_id", "Category", "name", nil).Clearable(),
				larakit.SelectMany[models.Tag]("tags", "", "name", nil),
				larakit.Toggle("featured"),
			).Columns(2),
			larakit.Section("Cover",
				larakit.FileUpload("cover").Image().MaxSize(2048),
			).Collapsed(),
		)
}

// fillPost copies the validated input to the post: a new one, or the one being edited.
func fillPost(in models.PostInput, p *models.Post) {
	p.Title, p.Slug, p.Body = in.Title, in.Slug, in.Body
	p.Status, p.PublishedAt = in.Status, in.PublishedAt
	p.UserID, p.CategoryID = in.UserID, in.CategoryID
	p.Featured, p.Cover = in.Featured, in.Cover
	p.Tags = larakit.Related[models.Tag](in.Tags)
}
```

```rust
// src/admin/posts.rs
use larakit::{
    Choice, DateTimePicker, FileUpload, Resource, Select, SelectFrom, SelectMany, TextInput,
    Textarea, Toggle, badge, items, section, text,
};
use laravel::model::{create, update};

use crate::models::{Category, Post, PostInput, Tag, User};

/// The screen of blog posts, with a form to write and edit them.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::tags))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
        ])
        .form(
            items![
                section(
                    "Post",
                    items![
                        TextInput::make(Post::title).required().max_length(120),
                        TextInput::make(Post::slug).helper("The end of the post's address."),
                        Textarea::make(Post::body).rows(10),
                    ],
                ),
                section(
                    "Publishing",
                    items![
                        Select::make(Post::status)
                            .choices([
                                Choice::new("draft", "Draft"),
                                Choice::new("published", "Published")
                            ])
                            .default_value("draft")
                            .required(),
                        DateTimePicker::make(Post::published_at)
                            .visible_when("status", "published"),
                        SelectFrom::make(Post::user_id, User::query, User::name)
                            .label("Author")
                            .required(),
                        SelectFrom::make(Post::category_id, Category::query, Category::name)
                            .label("Category")
                            .clearable(),
                        SelectMany::computed("tags", Tag::query, Tag::name, |p: &Post| {
                            p.tags.iter().map(|t| t.id).collect()
                        }),
                        Toggle::make(Post::featured),
                    ],
                )
                .columns(2),
                section(
                    "Cover",
                    [FileUpload::make(Post::cover).image().max_size(2048)],
                )
                .collapsed(),
            ],
            create_post,
            update_post,
        )
}

/// Makes a new post from the validated input.
async fn create_post(input: PostInput) -> laravel::Result<Post> {
    let post = create!(Post {
        title: input.title,
        slug: input.slug,
        body: input.body,
        status: input.status,
        published_at: input.published_at,
        user_id: input.user_id,
        category_id: input.category_id,
        featured: input.featured,
        cover: input.cover,
    })
    .await?;
    post.tags().sync(input.tags).await?;
    Ok(post)
}

/// Changes the post being edited.
async fn update_post(mut post: Post, input: PostInput) -> laravel::Result<Post> {
    update!(post {
        title: input.title,
        slug: input.slug,
        body: input.body,
        status: input.status,
        published_at: input.published_at,
        user_id: input.user_id,
        category_id: input.category_id,
        featured: input.featured,
        cover: input.cover,
    })
    .await?;
    post.tags().sync(input.tags).await?;
    Ok(post)
}
```

<!-- go -->
`PostInput` is the input struct of `app/models`, with a `Rules()` method, as anywhere in
[Laravel Go](https://laravel.com/go). `Form` takes a `fill` function and the fields. Larakit validates the input,
`fill` copies it to the model, and Larakit saves the model.
<!-- /go -->
<!-- rust -->
`PostInput` is a `#[laravel::input]` struct of `crate::models`, with `#[validate]` rules. `.form` takes the fields, a
`create` function and an `update` function. Larakit validates the input, then `create` makes the record from it, or
`update` changes the record being edited. Each field is made from a column of the model and
shows its value.
<!-- /rust -->

Open `/admin/posts` in the browser. The list has a New button, and each row has an Edit button. New opens an empty
form in a dialog, with Draft already chosen. Edit opens the same form with the post's values. The cover section is
closed until someone opens it, and the date field shows up only once the status is Published.

A field's key is the name of the value in the JSON that the form sends, so it matches a field of the input.
<!-- go -->
It must also be a column of the model, because Larakit reads the field's value from it: `"user_id"` reads `UserID`.
The exceptions are a [password](fields/text-input.md#passwords), which is never read, and a
[many-to-many select](selects/relations.md#many-to-many), whose key is a relationship.
<!-- /go -->
<!-- rust -->
`make` takes a column, whose name is the key. For a value that isn't a column, such as a
[many-to-many select](selects/relations.md#many-to-many), `computed` takes a key and a closure that reads it.
<!-- /rust -->

The panel doesn't start when the input has no field for a field of the form, because what is typed in it would never
be saved. The error names the field.
<!-- go -->
A field of the input takes the key of its `json` tag, or its Go name when it has none: `Title string` takes
`"Title"`, not `"title"`.
<!-- /go -->
<!-- rust -->
A field of the input takes its own name, or the one that `#[serde(rename)]` gives it.
<!-- /rust -->
A field that nobody can change, such as one that is disabled on both forms, needs no field in the input.

<!-- go -->
When every field of the input goes to the model's field of the same name, `fill` can be `nil`. Larakit then copies
each field of the input to the model's field whose column is the field's `json` name (`"slug"` goes to `Slug`), or
without a `json` tag the column that its Go name makes, after validation, on both forms. The two fields have the same
type, or one is a pointer to the other's: a `nil` pointer copies the zero value.
<!-- /go -->

```go
// admin/categories.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Categories is the screen of categories. Their form needs no fill: CategoryInput's Name and Slug go to the
// category's Name and Slug.
func Categories() *larakit.Resource[models.Category] {
	categories := larakit.For[models.Category]("categories", "Categories").Columns(larakit.Text("name", "Name"))
	return categories.Form[models.CategoryInput](nil,
		larakit.TextInput("name").Required(),
		larakit.TextInput("slug").Required(),
	)
}
```

<!-- go -->
The panel doesn't start when a field of the input has no field of the same name and type in the model, or is for a
relationship or a password; the error says to write `fill`. Write it, as `fillPost` above does, when more than a copy
is needed: a [many-to-many select](selects/relations.md#many-to-many) set with `larakit.Related`, a password to hash,
or a value made from others.

Nothing checks a `fill` when the panel starts, so a field that it leaves out is never saved. `larakit:doctor` calls it
once with every field of the input set, and warns about each field of the input whose field of the same name in the
model stays empty: `larakit: posts: fill never copies PostInput.Slug to Post.Slug`. It is a warning, as a field can be
left out on purpose. A `fill` that panics there is reported too. So `fill` must have no side effects: it only copies,
and it can't fail.
<!-- /go -->

Options of a field such as "required", a maximum length or a minimum help in the browser only. They mark the field
and catch obvious mistakes before the form is sent, but anyone can send a request without the browser. Your rules
decide what is valid.

A screen without a form is read-only: it has no New and no Edit buttons.

## Your own components

A field or a group can be drawn by a React component of your application, with <!-- go -->`Component(name)`<!-- /go --><!-- rust -->`component(name)`<!-- /rust -->,
and get data of yours as its props. To change how every form looks, replace the layout parts `form`, `field`, `section`, `tabs`, `modal` or `button`.
Both are on the [layout parts](../styling/layout-parts.md) page.

## Next

- [Fields](fields/overview.md): every kind of field and its options.
- [Selects and relations](selects/overview.md): choices, searching, belongs-to and many-to-many.
- [File uploads](file-uploads.md): files and pictures.
- [Actions](../actions/overview.md): buttons that do one thing, with a small form of their own.
