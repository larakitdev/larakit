---
title: Actions
description: Buttons that do one thing to a record, to many records at once, or above the table, with a confirmation or a small form.
---

# Actions

An action is a button that runs your code on the server, such as "Publish" or "Send invoice". It can be on each row
of the table, on the records people choose with the checkboxes, or above the table. It can ask a question first, or
show a small form, and it tells people what it did.

<!-- go -->
| Where | Use |
| --- | --- |
| On each row, for one record | `action.New`, `larakit.Ask`, in `Actions` |
| On the chosen records | `action.NewBulk`, in `BulkActions` |
| Above the table, for no record | `larakit.HeaderAction`, `larakit.HeaderAsk`, in `HeaderActions` |
| In the topbar or a render hook | `Panel.TopbarAction`, `larakit.HookAction` |
<!-- /go -->
<!-- rust -->
| Where | Use |
| --- | --- |
| On each row, for one record | `Action::new`, `Action::ask`, in `actions` |
| On the chosen records | `Bulk::new`, in `bulk_actions` |
| Above the table, for no record | `Action::new`, `Action::ask` on `()`, in `header_actions` |
| In the topbar or a render hook | `Panel::topbar_action`, `HookItem::action` |
<!-- /rust -->

See [Topbar & Render Hooks](../panel/hooks.md) for topbar actions (`topbar.action.{name}`) and hook actions (`hook.action.{name}`).

<!-- go -->
Actions are in the package `github.com/larakitdev/larakit-go/action`. The package knows nothing about panels, so other
code can use it too.
<!-- /go -->
<!-- rust -->
Actions are in the module `larakit::action`. The module knows nothing about panels, so other code can use it too.
<!-- /rust -->

## An action for one record

An action has a name, a label and a function. The function gets the record and returns a message for the user, or an
error.

```go
Actions(
	action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
		p.Status = "published"
		return "Published.", model.Save(ctx, p)
	}).Icon("send").Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
)
```

```rust
.actions([
    Action::new("publish", "Publish", |mut post: Post| async move {
        update!(post {
            status: "published".to_string()
        })
        .await?;
        Ok("Published.".to_string())
    })
    .icon("send")
    .authorize(|_, post: &Post| post.status == "draft"),
])
```

The name is part of the action's address and of its permission, `posts.action.publish`, so it is short and has no
spaces. Each action of a screen has a name of its own.

### Who may run it

<!-- go -->
`Authorize` decides for each record whether the action may run on it. A row whose record it refuses has no button for
the action, and the server refuses a request for it too. Without `Authorize`, the action may run on every record.
<!-- /go -->
<!-- rust -->
`authorize` decides for each record whether the action may run on it. A row whose record it refuses has no button for
the action, and the server refuses a request for it too. Without `authorize`, the action may run on every record.
<!-- /rust -->

On top of that, each action has a permission, `{screen}.action.{name}`, which a role must have. See
[permissions](../permissions.md).

### The message

What the function returns is shown to the user in a notice at the bottom of the screen, such as "Published.". Return
an empty text to show nothing. The table then loads again, so it shows the record as it is now.

To refuse with a message of your own, return an error that carries a status and a text. The user sees the text:

```go
if p.Status == "archived" {
	return "", web.Errorf(http.StatusConflict, "This post is archived already.")
}
```

```rust
if post.status == "archived" {
    return Err(laravel::abort_with(409, "This post is archived already."));
}
```

Any other error stops the action, and the user sees that it failed.

## How it looks

<!-- go -->
| Method | What it does |
| --- | --- |
| `Confirm(question)` | Asks a question before the action runs. People can still say no. |
| `Danger()` | Marks an action that destroys something. Its button and its question are in the danger color, red by default. |
| `Icon(name)` | The picture on the button. Without one, the button shows its label only. |
| `Color(color)` | One of 12 colors: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` or `cyan`. |
| `Variant(v)` / `Solid()`, `Soft()`, `Outline()`, `Ghost()`, `Link()` | Button visual style variant. |
| `Size(size)` | Button size: `xs`, `sm`, `md` or `lg`. |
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
| `variant(v)` / `solid()`, `soft()`, `outline()`, `ghost()`, `link()` | Button visual style variant. |
| `size(size)` | Button size: `xs`, `sm`, `md` or `lg`. |
| `icon_only()` | Shows only the icon, with the label as its tooltip. Needs an icon. |
| `in_menu()` | Puts the action of a row in the row's ⋮ menu. Row actions only. |
| `outside()` | Keeps the action of a row out of the ⋮ menu, as a button of its own. Row actions only. |
<!-- /rust -->

## Modals and slide-overs

Confirmation dialogs and <!-- go -->`Ask`<!-- /go --><!-- rust -->`Action::ask`<!-- /rust --> action forms (on both single and bulk actions) can be customized or opened as slide-over drawers:

<!-- go -->
| Method | What it does |
| --- | --- |
| `SlideOver()` | Opens the action modal as a slide-over drawer. |
| `ModalEyebrow(text)` | Small text shown above the modal heading. |
| `ModalDescription(text)` | Explanatory text shown below the modal heading. |
| `ModalWidth(width)` | Sets modal width: `sm`, `md`, `lg`, `xl`, `2xl` or `full`. |
| `ModalSubmitLabel(text)` | Overrides the submit / confirm button label. |
| `ModalCancelLabel(text)` | Overrides the cancel button label. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `slide_over()` | Opens the action modal as a slide-over drawer. |
| `modal_eyebrow(text)` | Small text shown above the modal heading. |
| `modal_description(text)` | Explanatory text shown below the modal heading. |
| `modal_width(width)` | Sets modal width: `sm`, `md`, `lg`, `xl`, `2xl` or `full`. |
| `modal_submit_label(text)` | Overrides the submit / confirm button label. |
| `modal_cancel_label(text)` | Overrides the cancel button label. |
<!-- /rust -->

```go
larakit.Ask("reject", "Reject", rejectHandler, larakit.Textarea("text", "Reason").Required()).
	SlideOver().
	ModalEyebrow("Moderation").
	ModalDescription("Tell the author what needs to change before publishing.").
	ModalWidth("lg").
	ModalSubmitLabel("Send back").
	ModalCancelLabel("Keep draft")
```

```rust
Action::ask("reject", "Reject", [textarea("text", "Reason", nothing).required()], reject_handler)
    .slide_over()
    .modal_eyebrow("Moderation")
    .modal_description("Tell the author what needs to change before publishing.")
    .modal_width("lg")
    .modal_submit_label("Send back")
    .modal_cancel_label("Keep draft")
```

<!-- rust -->
`Action::new_with_request`, `Action::ask_with_request`, and `Bulk::new_with_request` pass `&Request` as the first argument to your handler when you need the current user or tenant.
<!-- /rust -->

Without `InMenu` or `Outside`, the table decides: a row with more than one action puts them in its ⋮ menu. How the
View and Edit buttons of a row look, and whether all row buttons are icons, is on the [tables](tables.md) page.

The icon names are those of the panel's icon set, such as `send`, `check`, `archive`, `trash`, `mail` or `download`.
The whole list is <!-- go -->`larakit.Icons`<!-- /go --><!-- rust -->`larakit::ICONS`<!-- /rust -->, and you can add icons of your own to the panel.
Larakit refuses an icon it doesn't know when the panel starts.

```go
action.New("archive", "Archive", archive).
	Confirm("Archive this post? Readers can't see it any more.").
	Danger().Icon("archive").InMenu(),
```

```rust
Action::new("archive", "Archive", archive)
    .confirm("Archive this post? Readers can't see it any more.")
    .danger()
    .icon("archive")
    .in_menu(),
```

## A form in an action

An action can ask for a few values first, such as the reason to reject a post. The fields are the same as in a
[form](fields.md), and their input is validated by its own rules. Errors show under the fields, as in a form.

<!-- go -->
`larakit.Ask` makes the action. Its function gets the record and the validated input.
<!-- /go -->
<!-- rust -->
`Action::ask` makes the action. It takes the fields before the function, and the fields read `nothing`, because they
start empty. The function gets the record and the validated input.
<!-- /rust -->

```go
type Reason struct {
	Text string `json:"text"`
}

func (in *Reason) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.Text, rule.Required, rule.Max(200)))
}

// In Actions:
larakit.Ask("reject", "Reject", func(ctx context.Context, p *models.Post, in Reason) (string, error) {
	p.Status = "draft"
	return "Sent back to the author.", model.Save(ctx, p)
}, larakit.Textarea("text", "Reason").Required()).Icon("x"),
```

```rust
#[laravel::input]
#[validate(anyone)]
pub struct Reason {
    #[validate(required, max_length(200))]
    pub text: String,
}

// In actions:
Action::ask(
    "reject",
    "Reject",
    [textarea("text", "Reason", nothing).required()],
    |mut post: Post, input: Reason| async move {
        update!(post {
            status: "draft".to_string()
        })
        .await?;
        Ok("Sent back to the author.".to_string())
    },
)
.icon("x"),
```

An action with a form is an action like any other, so `Authorize`, `Icon`, `Danger` and the rest work on it.

### Files in an action's form

A [file field](uploads.md) works in an action's form as in a screen's. A chosen file is uploaded at once, to the
action's own address with `/uploads/{field}` added, and the action gets its stored path as the field's value, or a list
of paths with <!-- go -->`Multiple`<!-- /go --><!-- rust -->`multiple`<!-- /rust -->. The files go to the field's
directory, or to `actions/{name}`, such as `actions/attach`.

```go
type Proof struct {
	File string `json:"file"`
}

func (in *Proof) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.File, rule.Required))
}

// In Actions:
larakit.Ask("attach", "Attach a receipt", func(ctx context.Context, o *models.Order, in Proof) (string, error) {
	o.Receipt = in.File
	return "Receipt attached.", model.Save(ctx, o)
}, larakit.FileUpload("file", "Receipt").Accept("pdf", "image/*").MaxSize(4096)),
```

```rust
#[laravel::input]
#[validate(anyone)]
pub struct Proof {
    #[validate(required)]
    pub file: String,
}

// In actions:
Action::ask(
    "attach",
    "Attach a receipt",
    [file_upload("file", "Receipt", nothing)
        .accept(["pdf", "image/*"])
        .max_size(4096)],
    |mut order: Order, input: Proof| async move {
        update!(order { receipt: input.file }).await?;
        Ok("Receipt attached.".to_string())
    },
),
```

Uploading asks the same as running the action: a visitor who may not run it on that record can't upload for it either,
and a role preview uploads nothing. The action only takes files this visitor uploaded for that field of that action, on
that record. Any other path, such as one typed by hand or one of an older session, is an error under the field ("Upload
the file again."). A file the action doesn't keep stays on the disk, so move or delete it in the action if you don't
need it. A file field can't be inside a repeater, as in a screen's form.

An action's form can't have hidden fields.
<!-- go -->
It also can't have a select that asks the server, such as `SelectFrom`, or one that adds options.
<!-- /go -->

## Bulk actions

A bulk action runs on the records that people choose with the checkboxes of the table. They can choose records on the
page, or every record that the search and filters find.

```go
BulkActions(
	action.NewBulk("publish", "Publish", func(ctx context.Context, posts []*models.Post) (string, error) {
		for _, p := range posts {
			p.Status = "published"
			if err := model.Save(ctx, p); err != nil {
				return "", err
			}
		}
		return fmt.Sprintf("%d published.", len(posts)), nil
	}).Icon("send").Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
)
```

```rust
.bulk_actions([Bulk::new("publish", "Publish", |posts: Vec<Post>| async move {
    let done = posts.len();
    for mut post in posts {
        update!(post {
            status: "published".to_string()
        })
        .await?;
    }
    Ok(format!("{done} published."))
})
.icon("send")
.authorize(|_, post: &Post| post.status == "draft")])
```

A bulk action has `Confirm`, `Danger`, `Icon`, `Color`, `IconOnly` and `Authorize`, as a row action does. It has no
form, and no `InMenu` or `Outside`.

What happens when it runs:

- `Authorize` decides for each record. The function only gets the records it may run on. The others are skipped, and
  the message says how many.
- Records that the visitor may not see are left out, as if they were not there.
- It all happens in one database transaction, with the records locked, so it happens for all of them or for none.
- People can choose up to 500 records one by one, or every record that the filters find, up to 5000. For more, they
  filter first.

The permission of a bulk action is `{screen}.bulk.{name}`. If the screen has a row action with the same name, such as
`delete`, the two share the row action's permission, `{screen}.action.{name}`.

## Actions above the table

An action above the table, next to the New button, is about no record, such as an import or a report.

<!-- go -->
`HeaderAction` makes one, and `HeaderAsk` makes one with a form.
<!-- /go -->
<!-- rust -->
`Action::new` makes one, and `Action::ask` makes one with a form, both on `()`, the model of no record.
<!-- /rust -->

```go
HeaderActions(
	larakit.HeaderAction("refresh", "Refresh feed", func(ctx context.Context) (string, error) {
		return "The feed is up to date.", nil
	}).Icon("refresh"),
	larakit.HeaderAsk("invite", "Invite author", func(ctx context.Context, in Invite) (string, error) {
		return "Invited " + in.Email + ".", nil
	}, larakit.TextInput("email", "Email").Email().Required()).Icon("mail"),
)
```

```rust
.header_actions([
    Action::new("refresh", "Refresh feed", |_: ()| async move {
        Ok("The feed is up to date.".to_string())
    })
    .icon("refresh"),
    Action::ask(
        "invite",
        "Invite author",
        [text_input("email", "Email", nothing).email().required()],
        |_: (), input: Invite| async move { Ok(format!("Invited {}.", input.email)) },
    )
    .icon("mail"),
])
```

Here `Invite` is an input with an `email` field and its rules. Their permissions are `{screen}.action.{name}`, as for
the actions of a row, so their names must differ from those.

## Delete

Deleting is a built-in action. It gives every row a Delete button and the table a bulk Delete. Both ask first, with
"This can't be undone.", and are marked as danger, with the `trash` icon. Their permission is `{screen}.action.delete`.

<!-- go -->
`Deletable` turns it on. It deletes the record with `model.Delete`, and removes the record's links of every
[many-to-many field](selects-and-relations.md#many-to-many) in the same transaction.
<!-- /go -->
<!-- rust -->
`deletable` turns it on. It takes the function that deletes one record, such as `Post::delete`, or a function of your
own that also removes its links.
<!-- /rust -->

The method <!-- go -->`AllowDelete`<!-- /go --><!-- rust -->`allow_delete`<!-- /rust --> decides which records may go. The others have no Delete button, and a bulk
Delete skips them.

```go
Deletable().
	AllowDelete(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" })
```

```rust
.deletable(remove)
.allow_delete(|_, post: &Post| post.status == "draft")

// ...

async fn remove(post: Post) -> laravel::Result<()> {
    post.tags().sync(Vec::<i64>::new()).await?;
    post.delete().await
}
```

To delete in your own way, add a row action or a bulk action named `delete`. Larakit then uses yours instead of its
own.
