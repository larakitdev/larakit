---
title: Forms
description: Create and edit records with a form whose input is validated on the server, arranged in sections, tabs and grids.
---

# Forms

A form creates and edits the records of a screen. Give a screen a form, and its list gets a New button and an Edit
button on every row. The server checks what was typed with your validation rules, shows the errors under the
fields, and saves the record.

<img alt="An edit form of the demo shop, with sections, a toggle and a file drop zone" src="../images/form.png">

Every kind of field is on the [fields](fields.md) page. Selects have [a page of their own](selects-and-relations.md),
and so do [file uploads](uploads.md).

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
				larakit.TextInput("title", "Title").Required().MaxLength(120),
				larakit.TextInput("slug", "Slug").Helper("The end of the post's address."),
				larakit.Textarea("body", "Body").Rows(10),
			),
			larakit.Section("Publishing",
				larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
				larakit.DateTimePicker("published_at", "Published at").VisibleWhen("status", "published"),
				larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
				larakit.SelectFrom[models.Category]("category_id", "Category", "name", nil).Clearable(),
				larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil),
				larakit.Toggle("featured", "Featured"),
			).Columns(2),
			larakit.Section("Cover",
				larakit.FileUpload("cover", "Cover").Image().MaxSize(2048),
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
    Resource, badge, date_time_picker, file_upload, items, section, select, select_from,
    select_many, text, text_input, textarea, toggle,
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
                        text_input("title", "Title", |p: &Post| p.title.clone())
                            .required()
                            .max_length(120),
                        text_input("slug", "Slug", |p: &Post| p.slug.clone())
                            .helper("The end of the post's address."),
                        textarea("body", "Body", |p: &Post| p.body.clone()).rows(10),
                    ],
                ),
                section(
                    "Publishing",
                    items![
                        select("status", "Status", &["draft", "published"], |p: &Post| {
                            p.status.clone()
                        })
                        .default_value("draft")
                        .required(),
                        date_time_picker("published_at", "Published at", |p: &Post| {
                            p.published_at.as_ref().map(|t| t.to_string())
                        })
                        .visible_when("status", "published"),
                        select_from("user_id", "Author", User::query, User::name, |p: &Post| {
                            p.user_id
                        })
                        .required(),
                        select_from(
                            "category_id",
                            "Category",
                            Category::query,
                            Category::name,
                            |p: &Post| p.category_id,
                        )
                        .clearable(),
                        select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
                            p.tags.iter().map(|t| t.id).collect()
                        }),
                        toggle("featured", "Featured", |p: &Post| p.featured),
                    ],
                )
                .columns(2),
                section(
                    "Cover",
                    [file_upload("cover", "Cover", |p: &Post| p.cover.clone())
                        .image()
                        .max_size(2048)],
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
`update` changes the record being edited. Each field reads its value from the model with a closure.
<!-- /rust -->

Open `/admin/posts` in the browser. The list has a New button, and each row has an Edit button. New opens an empty
form in a dialog, with Draft already chosen. Edit opens the same form with the post's values. The cover section is
closed until someone opens it, and the date field shows up only once the status is Published.

A field's key is the name of the value in the JSON that the form sends, so it matches a field of the input.
<!-- go -->
It must also be a column of the model, because Larakit reads the field's value from it: `"user_id"` reads `UserID`.
The exceptions are a [password](fields.md#passwords), which is never read, and a
[many-to-many select](selects-and-relations.md#many-to-many), whose key is a relationship.
<!-- /go -->
<!-- rust -->
The closure reads the value, so a key doesn't have to be a column.
<!-- /rust -->

Options of a field such as "required", a maximum length or a minimum help in the browser only. They mark the field
and catch obvious mistakes before the form is sent, but anyone can send a request without the browser. Your rules
decide what is valid.

A screen without a form is read-only: it has no New and no Edit buttons.

## Create and edit

The same fields make both forms. The form for a new record starts with each field's default. The form for a record
that is already there starts with the record's values.

<!-- go -->
`fill` runs for both. When creating, `m` is a new, empty model, and Larakit saves it with `model.Create`. When
editing, `m` is the record from the database, and Larakit saves it with `model.Save`. To do something only for a new
record, check whether the model's key is still zero. Both run in a database transaction, together with the links of
[many-to-many fields](selects-and-relations.md#many-to-many).
<!-- /go -->
<!-- rust -->
`create` and `update` are two functions, so each does what its form needs. Both run in a database transaction: if one
of them fails, nothing is saved. Use `.form_with_request` instead of `.form` when they need the `&Request`, such as
to read who is signed in. Its `create` gets `(&Request, In)` and its `update` gets `(&Request, M, In)`.
<!-- /rust -->

A field that the visitor may not change in this form is not taken from the request. That is a field that is hidden or
disabled for this form, or one that a rule refuses to this visitor (see [fields for one form
only](#fields-for-one-form-only) and [fields for some people](#fields-for-some-people)). Larakit puts the server's
value in its place: the record's value when editing, and the field's default when creating. So your code can copy
every field of the input, and nobody can change a disabled field by sending a request of their own. Conditions that
depend on another field, such as "disabled while the status is Published", run in the browser and don't count here.

Who may create and who may update records is decided by <!-- go -->`AllowCreate` and `AllowUpdate`<!-- /go --><!-- rust -->`allow_create` and `allow_update`<!-- /rust -->,
and by the panel's permissions. See [permissions](../permissions.md).

## Where forms open

Every form has an address of its own. For the posts screen:

| Address | What it shows |
| --- | --- |
| `/admin/posts/create` | The form for a new post. |
| `/admin/posts/7/edit` | The form of post 7. |
| `/admin/posts/7` | The view of post 7, or its form when the screen has no view. |

The New and Edit buttons go to these addresses, so the browser's Back button closes the form, and an address can be
shared or opened in a new tab. Where the form is drawn is a setting of the whole panel:

| Setting | Where the form opens |
| --- | --- |
| `dialog` | In a dialog in the middle of the page, over the list. This is the default. |
| `drawer` | In a drawer at the side of the page, over the list. |
| `page` | On a page of its own, in place of the list. |

<!-- go -->
Set it with `Layout` in the panel, in `admin/admin.go`:

```go fragment
Layout: larakit.Layout{Form: "drawer"},
```
<!-- /go -->
<!-- rust -->
Set it with `.layout` on the panel, in `src/admin.rs`:

```rust fragment
.layout(Layout {
    form: "drawer".into(),
    ..Layout::default()
})
```
<!-- /rust -->

See [themes and layout](../panel/themes-and-layout.md#where-forms-open) for the other layout settings. The forms of a
[relation manager](relation-managers.md) always open in a dialog, since they belong to the record's page.

When someone closes a form with changes in it, the panel asks before it throws them away. When the form is a page of
its own, the browser also asks before the tab closes or another site loads.

After a save, the panel goes back to the list, with its search, sort, filters and page as they were, and shows
"Saved." or "Created." at the bottom of the screen.

## Validation errors

The server validates every form with your rules. When they refuse the input, it answers with the errors of each
field, as Laravel does, and the form shows each error under its field. Nothing is saved, and nothing that was typed
is lost. If the field is in a tab or a step that is not open, the tab opens by itself. An error for a value that has
no field in the form, such as a key that only your rules check, is shown above the fields, so it is never lost.

Errors of a field inside a list have a path as their key, such as `items.1.sku` for the SKU of the second row of a
[repeater](fields.md#repeater). The form shows such an error under that field of that row. The message names the
field by its label, "The SKU field is required.", not by its path.

<!-- go -->
`fill` can't fail, so every check belongs in `Rules`. A rule can depend on another value of the input, such as a
date that is required once a post is published:

```go fragment
rule.Field(&f.PublishedAt, rule.When(f.Status == "published", rule.Required)),
```
<!-- /go -->
<!-- rust -->
A rule can depend on another value of the input, such as a date that is required once a post is published:

```rust fragment
#[validate(required_if(status, "published"))]
pub published_at: Option<Timestamp>,
```

`create` and `update` may also refuse the input with an error of their own, made with
`laravel::validation::InvalidInput`. The form shows it under the field:

```rust fragment
async fn create_post(input: PostInput) -> laravel::Result<Post> {
    if input.title.contains("TODO") {
        return Err(InvalidInput::new()
            .with("title", "Finish the title first.")
            .into());
    }
    // ...
}
```
<!-- /rust -->

## Layout

Without groups, the fields are below each other on one card. Groups arrange them. They nest, so a tab can hold
sections and a section can hold a grid.

<!-- go -->
| Function | What it makes |
| --- | --- |
| `Section(heading, items...)` | A card with a heading. |
| `Fieldset(label, items...)` | A border with a label. |
| `Tabs(tabs...)` | Shows one tab at a time. It holds only tabs. |
| `Tab(label, items...)` | One tab of `Tabs`. A tab with an error opens by itself. |
| `Grid(columns, items...)` | Puts fields next to each other. |
| `Callout(heading)` | A notice with an icon, a description and a color. |
| `Wizard(steps...)` | Shows one step at a time, with Next and Back buttons. It holds only steps. |
| `Step(heading, items...)` | One step of `Wizard`. |
<!-- /go -->
<!-- rust -->
| Function | What it makes |
| --- | --- |
| `section(heading, items)` | A card with a heading. |
| `fieldset(label, items)` | A border with a label. |
| `tabs(tabs)` | Shows one tab at a time. It holds only tabs. |
| `tab(label, items)` | One tab of `tabs`. A tab with an error opens by itself. |
| `grid(columns, items)` | Puts fields next to each other. |
| `callout(heading)` | A notice with an icon, a description and a color. |
| `wizard(steps)` | Shows one step at a time, with Next and Back buttons. It holds only steps. |
| `step(heading, items)` | One step of `wizard`. |

The items of a group are a list. `items![...]` makes one from fields and groups of different kinds. A list of fields
only, such as `[text_input(...), textarea(...)]`, works too.
<!-- /rust -->

The posts form from above, in two tabs with a notice on top. These lines replace the fields in `posts`:

```go fragment
larakit.Callout("Check before publishing").
	Description("A published post is on the home page at once.").
	Icon("warning").Color("warning"),
larakit.Tabs(
	larakit.Tab("Post",
		larakit.TextInput("title", "Title").Required(),
		larakit.Textarea("body", "Body").Autosize(),
	).Icon("file"),
	larakit.Tab("Publishing",
		larakit.Select("status", "Status", "draft", "published").Default("draft"),
		larakit.DateTimePicker("published_at", "Published at"),
	).Icon("calendar").Badge("Optional").BadgeColor("gray"),
),
```

```rust fragment
items![
    callout("Check before publishing")
        .description("A published post is on the home page at once.")
        .icon("warning")
        .color("warning"),
    tabs([
        tab("Post", items![
            text_input("title", "Title", |p: &Post| p.title.clone()).required(),
            textarea("body", "Body", |p: &Post| p.body.clone()).autosize(),
        ])
        .icon("file"),
        tab("Publishing", items![
            select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
                .default_value("draft"),
            date_time_picker("published_at", "Published at", |p: &Post| {
                p.published_at.as_ref().map(|t| t.to_string())
            }),
        ])
        .icon("calendar")
        .badge("Optional")
        .badge_color("gray"),
    ]),
],
```

A form in steps, where each step is checked before the next one opens:

```go fragment
larakit.Wizard(
	larakit.Step("Details", larakit.TextInput("title", "Title").Required()).Icon("file"),
	larakit.Step("Schedule", larakit.DateTimePicker("published_at", "Published at")),
).Skippable(),
```

```rust fragment
items![wizard([
    step("Details", [text_input("title", "Title", |p: &Post| p.title.clone()).required()])
        .icon("file"),
    step("Schedule", [date_time_picker("published_at", "Published at", |p: &Post| {
        p.published_at.as_ref().map(|t| t.to_string())
    })]),
])
.skippable()],
```

These options change a group:

<!-- go -->
| Method | What it does |
| --- | --- |
| `Columns(n)` | How many fields are next to each other, from 1 to 12. |
| `Span(n)` | How many columns of the form around it the group takes. |
| `SpanFull()` | Makes the group as wide as the form around it. |
| `Description(text)` | Small text below the heading. Sections, callouts and steps only. |
| `Icon(name)` | An icon in the header of a section, tab, callout or step. |
| `Color(tone)` | The color of a `Callout`, one of the 12 tones. |
| `Badge(text)` | A short badge on a tab or step. |
| `BadgeColor(tone)` | The color of the badge. |
| `Skippable()` | Lets people jump to any step of a `Wizard`. |
| `Collapsible()` | Lets people close the section. Sections only. |
| `Collapsed()` | Closes the section at first. People can open it. Sections only. |
| `Aside()` | Puts the heading of the section next to its fields instead of above them. Sections only. |
| `Compact()` | Makes the section smaller. Sections only. |
| `VisibleWhen(field, values...)` | Shows the group only while a field has one of the values. See [conditional fields](#conditional-fields). |
| `HiddenWhen(field, values...)` | Hides the group while a field has one of the values. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `columns(n)` | How many fields are next to each other, from 1 to 12. |
| `span(n)` | How many columns of the form around it the group takes. |
| `span_full()` | Makes the group as wide as the form around it. |
| `description(text)` | Small text below the heading. Sections, callouts and steps only. |
| `icon(name)` | An icon in the header of a section, tab, callout or step. |
| `color(tone)` | The color of a `callout`, one of the 12 tones. |
| `badge(text)` | A short badge on a tab or step. |
| `badge_color(tone)` | The color of the badge. |
| `skippable()` | Lets people jump to any step of a `wizard`. |
| `collapsible()` | Lets people close the section. Sections only. |
| `collapsed()` | Closes the section at first. People can open it. Sections only. |
| `aside()` | Puts the heading of the section next to its fields instead of above them. Sections only. |
| `compact()` | Makes the section smaller. Sections only. |
| `visible_when(field, values)` | Shows the group only while a field has one of the values. See [conditional fields](#conditional-fields). |
| `hidden_when(field, values)` | Hides the group while a field has one of the values. |
<!-- /rust -->

The 12 tones are `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`,
`teal` and `cyan`. A field takes columns too, with the same span options as a group.

Two options of the screen change the whole form:

<!-- go -->
| Method | What it does |
| --- | --- |
| `FormColumns(n)` | How many fields or groups are next to each other at the top, from 1 to 12. |
| `FormWidth(width)` | How wide the form is: `sm`, `md`, `lg`, `xl` or `full`. |

Without `FormWidth`, a form is `md`, or `lg` when it has more than one column or an aside section.
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `form_columns(n)` | How many fields or groups are next to each other at the top, from 1 to 12. |
| `form_width(width)` | How wide the form is: `sm`, `md`, `lg`, `xl` or `full`. |

Without `form_width`, a form is `md`, or `lg` when it has more than one column or an aside section.
<!-- /rust -->

On a phone, every form has one column.

Larakit checks the layout when the panel starts. A tab outside of tabs, a description on a fieldset, or 13 columns
stop the application with a message that names the problem.

## Conditional fields

A field can show, hide, become required or become disabled while another field of the form has some value. These
conditions run in the browser as people type.

```go fragment
larakit.Select("status", "Status", "draft", "published"),
larakit.DateTimePicker("published_at", "Published at").
	VisibleWhen("status", "published").
	RequiredWhen("status", "published"),
larakit.Textarea("body", "Body").DisabledWhen("status", "published"),
```

```rust fragment
select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone()),
date_time_picker("published_at", "Published at", |p: &Post| {
    p.published_at.as_ref().map(|t| t.to_string())
})
.visible_when("status", "published")
.required_when("status", "published"),
textarea("body", "Body", |p: &Post| p.body.clone()).disabled_when("status", "published"),
```

<!-- go -->
| Method | What it does |
| --- | --- |
| `VisibleWhen(field, values...)` | Shows the field only while the other field has one of the values. |
| `HiddenWhen(field, values...)` | Hides the field while the other field has one of the values. |
| `RequiredWhen(field, values...)` | Marks the field as required while the other field has one of the values. |
| `DisabledWhen(field, values...)` | Stops people from changing the field while the other field has one of the values. |

Give several values to match any of them: `VisibleWhen("status", "draft", "review")`. Without values, the condition
asks whether the other field has any value: `VisibleWhen("title")`.
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `visible_when(field, values)` | Shows the field only while the other field has one of the values. |
| `hidden_when(field, values)` | Hides the field while the other field has one of the values. |
| `required_when(field, values)` | Marks the field as required while the other field has one of the values. |
| `disabled_when(field, values)` | Stops people from changing the field while the other field has one of the values. |

Give several values to match any of them: `visible_when("status", ["draft", "review"])`. With `FILLED`, the
condition asks whether the other field has any value: `visible_when("title", FILLED)`.
<!-- /rust -->

The values are text, as the form holds them: a toggle or a checkbox is `"true"` or `"false"`. A field with several
conditions needs all of them to be true. The other field must be a field of the same form, or the panel refuses to
start.

These conditions help the person who fills in the form. They are not rules and not permissions: a hidden field still
sends its value, and a request from outside the browser ignores them. Check the same thing in your rules, as in
[validation errors](#validation-errors).

### Fields for one form only

These options depend on the form, not on another field. The server enforces them: a hidden or disabled field keeps
its value, whatever the request sends.

<!-- go -->
| Method | What it does |
| --- | --- |
| `HiddenOn(forms...)` | Leaves the field out of the form for `larakit.Create`, `larakit.Edit` or both. |
| `VisibleOn(forms...)` | Leaves the field out of every other form. |
| `Hidden()` | Leaves the field out of both forms. |
| `DisabledOn(forms...)` | Shows the field in these forms, but nobody can change it. |
| `Disabled()` | Shows the field in both forms, but nobody can change it. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `hidden_on(forms)` | Leaves the field out of the form for `CREATE`, `EDIT` or both. |
| `visible_on(forms)` | Leaves the field out of every other form. |
| `hidden()` | Leaves the field out of both forms. |
| `disabled_on(forms)` | Shows the field in these forms, but nobody can change it. |
| `disabled()` | Shows the field in both forms, but nobody can change it. |
<!-- /rust -->

An author that is chosen once, when the post is created, and never changed:

```go fragment
larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).DisabledOn(larakit.Edit),
```

```rust fragment
select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id).disabled_on(EDIT),
```

### Fields for some people

<!-- go -->
`AllowSee` and `AllowChange` decide for each request. A visitor that `AllowSee` refuses doesn't get the field and
can't read or change its value. A visitor that `AllowChange` refuses sees the field disabled, and the server keeps its
value.

```go fragment
larakit.Toggle("featured", "Featured").AllowChange(isEditor),
```

Here `isEditor` is a function of yours: `func(ctx context.Context) bool`.
<!-- /go -->
<!-- rust -->
`allow_see` and `allow_change` decide for each request. A visitor that `allow_see` refuses doesn't get the field and
can't read or change its value. A visitor that `allow_change` refuses sees the field disabled, and the server keeps its
value.

```rust fragment
toggle("featured", "Featured", |p: &Post| p.featured).allow_change(is_editor),
```

Here `is_editor` is a function of yours: `fn(&Request) -> bool`.
<!-- /rust -->

## Create and create another

The form for a new record has a second button, "Create & create another". It saves the record, empties the form and
puts the cursor in the first field, so someone who adds ten records in a row doesn't have to open the form ten times.
It needs no setting.

## When two people edit one record

Two people may open the same record and both press Save. Larakit makes sure that neither of them overwrites the other
without noticing.

The form remembers the version of the record that it showed. When it is saved, the server compares that version with
the record in the database, inside a transaction that locks the row. If someone else saved in between, nothing is
written. Instead, the form:

- takes the other person's values for every field that this person didn't change,
- keeps this person's values for the fields they did change,
- marks each field that both changed, with what the other person saved and a "Use theirs" button.

Then it says that someone else changed the record, and nothing is saved until the person checks the form and presses
Save again. This works for every screen. You don't add a version column or write any code.

## When the session ends while someone types

A session may end while a form is open, such as when it times out or someone signs out in another tab. When the form
is sent, the panel doesn't throw the work away or leave the page. It shows a message that the person was signed out,
and keeps everything they typed. When the panel has a sign-in page, the message has a link to it, which opens in a
new tab. The person signs in there, comes back and presses the button again. See [signing in](../panel/configuration.md#signing-in).

A form that stayed open for a long time may have an old CSRF token. The panel gets a new one and sends the form once
more by itself, so the form still saves.

## Your own components

A field or a group can be drawn by a React component of your application, with <!-- go -->`Component(name)`<!-- /go --><!-- rust -->`component(name)`<!-- /rust -->,
and get data of yours as its props. To change how every form looks, replace the layout parts `form`, `field`, `section`, `tabs`, `modal` or `button`.
Both are on the [layout parts](../panel/parts.md) page.

## Next

- [Fields](fields.md): every kind of field and its options.
- [Selects and relations](selects-and-relations.md): choices, searching, belongs-to and many-to-many.
- [File uploads](uploads.md): files and pictures.
- [Actions](actions.md): buttons that do one thing, with a small form of their own.
