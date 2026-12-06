---
title: Actions
description: Buttons that do one thing to a record, to many records at once, or above the table, with a confirmation or a small form.
---

# Actions

An action is a button that runs your code on the server, such as "Publish" or "Send invoice". It can be on each row
of the table, on the records people choose with the checkboxes, or above the table. It can ask a question first, or
show a small form, and it tells people what it did. Use an action for anything that is not plain editing.

## A screen with actions

This posts screen has every kind of action: Publish, Send back and Archive on each row, Publish on the chosen rows,
Refresh above the table, and Delete:

```go
// admin/posts.go
package admin

import (
	"context"
	"fmt"
	"net/http"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// Reason is what the Send back action asks for.
type Reason struct {
	Text string `json:"text"`
}

func (in *Reason) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.Text, rule.Required, rule.Max(200)))
}

// Posts is the screen of blog posts, with buttons to publish, send back and archive them.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Badge("status", "Status").Colors(map[string]string{
				"draft": "warning", "published": "success", "archived": "gray",
			}),
		).
		Actions(
			action.New("publish", "Publish", publish).Icon("send").Authorize(isDraft),
			larakit.Ask("send-back", "Send back", sendBack,
				larakit.Textarea("text", "Reason").Required().MaxLength(200),
			).Icon("x").Authorize(isPublished),
			action.New("archive", "Archive", archive).
				Confirm("Archive this post? Readers can't see it any more.").
				Danger().Icon("archive").InMenu(),
		).
		BulkActions(
			action.NewBulk("publish", "Publish", publishAll).Icon("send").Authorize(isDraft),
		).
		HeaderActions(
			larakit.HeaderAction("refresh", "Refresh feed", refreshFeed).Icon("refresh"),
		).
		Deletable().
		AllowDelete(isDraft)
}

func isDraft(_ context.Context, p *models.Post) bool     { return p.Status == "draft" }
func isPublished(_ context.Context, p *models.Post) bool { return p.Status == "published" }

// publish publishes one post.
func publish(ctx context.Context, p *models.Post) (string, error) {
	p.Status = "published"
	return "Published.", model.Save(ctx, p)
}

// sendBack makes a published post a draft again, with the reason that was typed.
func sendBack(ctx context.Context, p *models.Post, in Reason) (string, error) {
	p.Status = "draft"
	return "Sent back: " + in.Text, model.Save(ctx, p)
}

// archive hides a post, and refuses one that is archived already.
func archive(ctx context.Context, p *models.Post) (string, error) {
	if p.Status == "archived" {
		return "", web.Errorf(http.StatusConflict, "This post is archived already.")
	}
	p.Status = "archived"
	return "Archived.", model.Save(ctx, p)
}

// publishAll publishes the chosen drafts.
func publishAll(ctx context.Context, posts []*models.Post) (string, error) {
	for _, p := range posts {
		p.Status = "published"
		if err := model.Save(ctx, p); err != nil {
			return "", err
		}
	}
	return fmt.Sprintf("%d published.", len(posts)), nil
}

// refreshFeed is about no post: it runs from the button above the table.
func refreshFeed(ctx context.Context) (string, error) {
	return "The feed is up to date.", nil
}
```

```rust
// src/admin/posts.rs
use larakit::action::{Action, Bulk};
use larakit::{Resource, badge, nothing, text, textarea};
use laravel::http::Request;
use laravel::model::update;

use crate::models::Post;

/// What the Send back action asks for.
#[laravel::input]
#[validate(anyone)]
pub struct Reason {
    #[validate(required, max_length(200))]
    pub text: String,
}

/// The screen of blog posts, with buttons to publish, send back and archive them.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            badge("status", "Status", |p: &Post| p.status.clone()).colors([
                ("draft", "warning"),
                ("published", "success"),
                ("archived", "gray"),
            ]),
        ])
        .actions([
            Action::new("publish", "Publish", publish)
                .icon("send")
                .authorize(is_draft),
            Action::ask(
                "send-back",
                "Send back",
                [textarea("text", "Reason", nothing)
                    .required()
                    .max_length(200)],
                send_back,
            )
            .icon("x")
            .authorize(is_published),
            Action::new("archive", "Archive", archive)
                .confirm("Archive this post? Readers can't see it any more.")
                .danger()
                .icon("archive")
                .in_menu(),
        ])
        .bulk_actions([Bulk::new("publish", "Publish", publish_all)
            .icon("send")
            .authorize(is_draft)])
        .header_actions([Action::new("refresh", "Refresh feed", refresh_feed).icon("refresh")])
        .deletable(remove_post)
        .allow_delete(is_draft)
}

fn is_draft(_: &Request, post: &Post) -> bool {
    post.status == "draft"
}

fn is_published(_: &Request, post: &Post) -> bool {
    post.status == "published"
}

/// Publishes one post.
async fn publish(mut post: Post) -> laravel::Result<String> {
    update!(post {
        status: "published".to_string(),
    })
    .await?;
    Ok("Published.".to_string())
}

/// Makes a published post a draft again, with the reason that was typed.
async fn send_back(mut post: Post, input: Reason) -> laravel::Result<String> {
    update!(post {
        status: "draft".to_string(),
    })
    .await?;
    Ok(format!("Sent back: {}", input.text))
}

/// Hides a post, and refuses one that is archived already.
async fn archive(mut post: Post) -> laravel::Result<String> {
    if post.status == "archived" {
        return Err(laravel::abort_with(409, "This post is archived already."));
    }
    update!(post {
        status: "archived".to_string(),
    })
    .await?;
    Ok("Archived.".to_string())
}

/// Publishes the chosen drafts.
async fn publish_all(posts: Vec<Post>) -> laravel::Result<String> {
    let done = posts.len();
    for mut post in posts {
        update!(post {
            status: "published".to_string(),
        })
        .await?;
    }
    Ok(format!("{done} published."))
}

/// Is about no post: it runs from the button above the table.
async fn refresh_feed(_: ()) -> laravel::Result<String> {
    Ok("The feed is up to date.".to_string())
}

/// Deletes a post and its links to tags.
async fn remove_post(post: Post) -> laravel::Result<()> {
    post.tags().sync(Vec::<i64>::new()).await?;
    post.delete().await
}
```

Open `/admin/posts`. A draft has a Publish button, a published post a Send back button, and every row has Archive
and Delete in its ⋮ menu. Press Publish: the post is published at once, "Published." shows at the bottom of the
screen, and the table loads again with the new status. Send back opens a small form that asks for a reason. Archive
and Delete ask first. Check a few drafts, and the bar above the table offers Publish and Delete for all of them.
Refresh feed is next to the New button.

<!-- go -->
Actions are in the package `github.com/larakitdev/larakit-go/action`, which knows nothing about panels. The functions
that add a form or that are about no record, `Ask`, `HeaderAction` and `HeaderAsk`, are in `larakit`.
<!-- /go -->
<!-- rust -->
Actions are in the module `larakit::action`: `Action` for one record or none, and `Bulk` for the chosen records.
<!-- /rust -->

## Kinds of actions

<!-- go -->
| Where | Made with | Given to |
| --- | --- | --- |
| On each row, for one record | `action.New`, `larakit.Ask` | `Actions` |
| On the chosen records | `action.NewBulk` | `BulkActions` |
| Above the table, for no record | `larakit.HeaderAction`, `larakit.HeaderAsk` | `HeaderActions` |
| On a [page of the panel](../panel/pages.md#buttons) | `larakit.HeaderAction`, `larakit.HeaderAsk` | the page's `Actions` |
| In the topbar or a render hook | `larakit.HeaderAction`, `larakit.HeaderAsk` | `Panel.TopbarAction`, `larakit.HookAction` |
<!-- /go -->
<!-- rust -->
| Where | Made with | Given to |
| --- | --- | --- |
| On each row, for one record | `Action::new`, `Action::ask` | `actions` |
| On the chosen records | `Bulk::new` | `bulk_actions` |
| Above the table, for no record | `Action::new`, `Action::ask` on `()` | `header_actions` |
| On a [page of the panel](../panel/pages.md#buttons) | `Action::new`, `Action::ask` on `()` | the page's `actions` |
| In the topbar or a render hook | `Action::new`, `Action::ask` on `()` | `Panel::topbar_action`, `HookItem::action` |
<!-- /rust -->

Actions of a [relation manager](relation-managers.md) and of a [record's page](../panel/pages.md#pages-of-a-record)
work as those of a screen. See [topbar and render hooks](../panel/hooks.md) for actions in the topbar and in hooks.

## An action for one record

An action has a name, a label and a function. The function gets the record and gives back a message for the user, or
an error.

The name is part of the action's address and of its permission, `posts.action.publish`, so it is short, in lower case
and has no spaces. Each action of a screen has a name of its own.

### Who may run it

<!-- go -->
`Authorize` decides for each record whether the action may run on it, as `isDraft` does for Publish. A row whose record
it refuses has no button for the action, and the server refuses a request for it too. Without `Authorize`, the action
may run on every record.
<!-- /go -->
<!-- rust -->
`authorize` decides for each record whether the action may run on it, as `is_draft` does for Publish. A row whose
record it refuses has no button for the action, and the server refuses a request for it too. Without `authorize`, the
action may run on every record.
<!-- /rust -->

On top of that, each action has a permission, `{screen}.action.{name}`, which a role must have when the panel uses
roles. See [permissions](../permissions.md).

### The message

What the function gives back is shown in a notice at the bottom of the screen, such as "Published.". Give back an
empty text to show nothing. The table then loads again, so it shows the record as it is now.

To refuse with a message of your own, give back an error with a status and a text, as Archive does for a post that is
archived already. The user sees the text. Any other error stops the action, and the user sees that it failed.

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
[tables](tables.md#the-view-and-edit-buttons) page.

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
[layout parts](../panel/parts.md) page.

## A form in an action

An action can ask for a few values first, such as the reason to send a post back. The fields are the same as in a
[form](fields.md), and their input is validated by its own rules. Errors show under the fields, as in a screen's form,
and nothing runs until the input is valid.

<!-- go -->
`larakit.Ask` makes the action: the name, the label, the function and then the fields. The function gets the record
and the validated input, here a `Reason`. Its rules are those of any input of
[Laravel Go](https://laravel.com/go): a `Rules()` method.
<!-- /go -->
<!-- rust -->
`Action::ask` makes the action: the name, the label, the fields and then the function. The fields read `nothing`,
because they start empty. The function gets the record and the validated input, here a `Reason`, a
`#[laravel::input]` struct with its `#[validate]` rules.
<!-- /rust -->

An action with a form is an action like any other, so who may run it, its icon, its question and its looks work the
same. Above the table, <!-- go -->`HeaderAsk`<!-- /go --><!-- rust -->`Action::ask` on `()`<!-- /rust --> makes one
with a form that is about no record.

The fields of an action's form are for everyone who may run it. So they can't be hidden, can't be limited to some
people or to one form, and can't be a select that asks the server or adds options. A select with a list of its own
works.

### Files in an action's form

A [file field](uploads.md) works in an action's form as in a screen's form. This products screen has a row action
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
				larakit.FileUpload("file", "Photo").Image().MaxSize(2048).Directory("products/photos"),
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
use larakit::{Resource, file_upload, nothing, text};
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
            [file_upload("file", "Photo", nothing)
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
error under the field: "Upload the file again." The size, the kind and the [other checks](uploads.md#size-and-kind)
are those of every file field.

The action decides what happens to the file. A file it doesn't keep stays on the disk, and so does the old photo
here, so move or delete files in the action if that matters. A file field can't be inside a repeater, as in a
screen's form.

### What can't take files

A [bulk action](#bulk-actions) has no form, so it can't take files. The form of a [custom
page](../panel/pages.md#a-form) can't have a file field either: put the file in an action on the page instead.

## Bulk actions

A bulk action runs on the records people choose with the checkboxes of the table. They can choose records on the
page, or every record that the search and filters find. The posts screen above has a bulk Publish.

<!-- go -->
`action.NewBulk` makes one, and its function gets the chosen records as a list. It has `Confirm`, `Danger`, `Icon`,
`Color`, `Variant`, `Size`, `IconOnly`, `Authorize` and the options of its question, as a row action does. It has no
form, and no `InMenu` or `Outside`.
<!-- /go -->
<!-- rust -->
`Bulk::new` makes one, and its function gets the chosen records as a list. It has `confirm`, `danger`, `icon`,
`color`, `variant`, `size`, `icon_only`, `authorize` and the options of its question, as a row action does. It has no
form, and no `in_menu` or `outside`.
<!-- /rust -->

What happens when it runs:

- The authorize function decides for each record. The action's function only gets the records it may run on. The
  others are skipped, and the panel says how many.
- Records that the visitor may not see are left out, as if they were not there.
- It all happens in one database transaction, with the records locked, so it happens for all of them or for none.
- People can choose up to 500 records one by one, or every record that the filters find, up to 5000. For more, they
  filter first.

The permission of a bulk action is `{screen}.bulk.{name}`. When the screen has a row action with the same name, as
Publish does above, the two share the row action's permission, `{screen}.action.{name}`.

## Actions above the table

An action above the table, next to the New button, is about no record, such as an import or a report.
<!-- go -->
`HeaderAction` makes one, and `HeaderAsk` makes one with a form. The function gets no record.
<!-- /go -->
<!-- rust -->
`Action::new` makes one, and `Action::ask` makes one with a form, both on `()`, the model of no record. The function
gets `()`.
<!-- /rust -->

Their permissions are `{screen}.action.{name}`, as for the actions of a row, so their names must differ from those.

## Delete

Deleting is a built-in action. It gives every row a Delete button and the table a bulk Delete. Both ask first, with
"This can't be undone.", are marked as danger and have the `trash` icon. Their permission is `{screen}.action.delete`.
When the record has [uploaded files](uploads.md#old-files), they are deleted too, once the record is gone.

<!-- go -->
`Deletable` turns it on. It deletes the record with `model.Delete`, and removes the record's links of every
[many-to-many field](selects-and-relations.md#many-to-many) in the same transaction.
<!-- /go -->
<!-- rust -->
`deletable` turns it on. It takes the function that deletes one record, such as `Post::delete`, or a function of your
own, as `remove_post` above, which also removes the post's links to its tags. It runs in a transaction.
<!-- /rust -->

<!-- go -->
`AllowDelete` decides which records may go, as `isDraft` does above. The others have no Delete button, and a bulk
Delete skips them.
<!-- /go -->
<!-- rust -->
`allow_delete` decides which records may go, as `is_draft` does above. The others have no Delete button, and a bulk
Delete skips them.
<!-- /rust -->

To delete in your own way, add a row action or a bulk action named `delete`. Larakit then uses yours instead of its
own.

## Next

- [Forms](forms.md): create and edit records.
- [Fields](fields.md): every kind of field, for an action's form too.
- [Permissions](../permissions.md): who may run which action.
