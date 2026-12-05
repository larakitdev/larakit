---
title: Forms
description: Create and edit records with a form whose input is validated on the server, arranged in sections, tabs and grids.
---

# Forms

A resource with a form gets a New button above its table and an Edit button on every row. The form checks what was
typed with your validation rules on the server, shows errors under the fields, and saves the record. It also takes
care of the hard parts: two people editing one record, a session that ends while someone types, and fields that only
some people may see or change.

<img alt="An edit form of the demo shop, with sections, a toggle and a file drop zone" src="../images/form.png">

Every kind of field and its options are on the [fields](fields.md) page. Selects have [a page of their
own](selects-and-relations.md), and so do [file uploads](uploads.md).

## A form

A form has two parts: the fields that people see, and an input type with your validation rules. Larakit validates the
input on the server before anything is saved.

<!-- go -->
`Form` takes a `fill` function and the fields. `In` is your input struct with a `Rules()` method, as anywhere in
[Laravel Go](https://laravel.com/go). After validation, `fill` copies the input to the model, and Larakit saves it.
<!-- /go -->

```go
type PostInput struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Status string `json:"status"`
	UserID int64  `json:"user_id"`
}

func (in *PostInput) Rules() validation.Rules {
	return validation.For(in,
		rule.Field(&in.Title, rule.Required, rule.Max(120)),
		rule.Field(&in.Body, rule.Max(10000)),
		rule.Field(&in.Status, rule.Required, rule.In("draft", "published")),
		rule.Field(&in.UserID, rule.Required, rule.Exists("users", "id")),
	)
}

func fill(in PostInput, p *models.Post) {
	p.Title, p.Body, p.Status, p.UserID = in.Title, in.Body, in.Status, in.UserID
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Columns(larakit.Text("title", "Title")).
		Form(fill,
			larakit.TextInput("title", "Title").Required(),
			larakit.Textarea("body", "Body").Rows(8),
			larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
		)
}
```

<!-- rust -->
`.form` takes the fields, a `create` function and an `update` function (use `.form_with_request` when `create` or `update` also needs `&Request`, such as to inspect the signed-in user or active tenant). The input is a `#[laravel::input]`
struct with `#[validate]` rules. `create` makes the record from the input, `update` gets the record and the input. Each
field reads its value from the model with a closure.
<!-- /rust -->

```rust
#[laravel::input]
#[validate(anyone)]
pub struct PostInput {
    #[validate(required, max_length(120))]
    pub title: String,
    #[validate(max_length(10000))]
    pub body: Option<String>,
    #[validate(required, one_of("draft", "published"))]
    pub status: String,
    #[validate(required, exists("users", "id"))]
    pub user_id: i64,
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
        .form(
            items![
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                textarea("body", "Body", |p: &Post| p.body.clone()).rows(8),
                select("status", "Status", &["draft", "published"], |p: &Post| {
                    p.status.clone()
                })
                .default_value("draft")
                .required(),
                select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
                    .required(),
            ],
            |input: PostInput| async move {
                create!(Post {
                    title: input.title,
                    body: input.body.unwrap_or_default(),
                    status: input.status,
                    user_id: input.user_id,
                })
                .await
            },
            |mut post: Post, input: PostInput| async move {
                update!(post {
                    title: input.title,
                    body: input.body.unwrap_or_default(),
                    status: input.status,
                    user_id: input.user_id
                })
                .await?;
                Ok(post)
            },
        )
}
```

A field's key is the name of the value in the JSON the form sends, so it matches a field of your input.
<!-- go -->
It must also be a column of the model, because Larakit reads the field's value from it: `"user_id"` reads `UserID`.
The one exception is a [password](fields.md#passwords), which is never read.
<!-- /go -->
<!-- rust -->
The closure reads the value, so a key doesn't have to be a column.
<!-- /rust -->

The options of a field such as <!-- go -->`Required`, `MaxLength` and `Min`<!-- /go --><!-- rust -->`required`, `max_length` and `min`<!-- /rust --> help in the browser only.
They mark the field and stop obvious mistakes before the form is sent, but anyone can send a request without the
browser. Your rules decide what is valid.

A resource without a form is read-only: it has no New and no Edit buttons.

## Create and edit

The same fields make both forms. The form for a new record starts with each field's default, and the form for a
record that is already there starts with the record's values.

<!-- go -->
`fill` runs for both. When creating, `m` is a new, empty model, and Larakit saves it with `model.Create`. When
editing, `m` is the record from the database, and Larakit saves it with `model.Save`. To do something only for a new
record, check whether the model's key is still zero. Both run in a database transaction, together with the links of
[many-to-many fields](selects-and-relations.md#many-to-many).
<!-- /go -->
<!-- rust -->
`create` and `update` are two functions, so each does what its form needs. Both run in a database transaction, so
if one of them fails, nothing is saved.
<!-- /rust -->

<!-- go -->
A field that the visitor may not change in this form, because of `Disabled`, `DisabledOn`, `Hidden` or `HiddenOn`, or
because an `AllowSee` or `AllowChange` rule refuses it, is not taken from the request (see [fields for one form
only](#fields-for-one-form-only)). Conditions such as `DisabledWhen` run in the browser and don't count here. Larakit
puts the server's value in its place: the record's value when editing, and the field's default when creating. So your
input and `fill` can copy every field, and nobody can change a disabled field by sending a request of their own.
<!-- /go -->
<!-- rust -->
A field that the visitor may not change in this form, because of `disabled`, `disabled_on`, `hidden` or `hidden_on`,
or because an `allow_see` or `allow_change` rule refuses it, is not taken from the request (see [fields for one form
only](#fields-for-one-form-only)). Conditions such as `disabled_when` run in the browser and don't count here. Larakit
puts the server's value in its place: the record's value when editing, and the field's default when creating. So your
input, `create` and `update` can copy every field, and nobody can change a disabled field by sending a request of
their own.
<!-- /rust -->

Who may create and who may update a record is up to <!-- go -->`AllowCreate` and `AllowUpdate`<!-- /go --><!-- rust -->`allow_create` and `allow_update`<!-- /rust -->, and to
the panel's permissions. See [permissions](../permissions.md).

## Layout

Without groups, the fields are below each other on one card. Groups arrange them. They nest, so a tab can hold
sections and a section can hold a grid.

<!-- go -->
| Method | What it is |
| --- | --- |
| `Section(heading, items...)` | A card with a heading. |
| `Fieldset(label, items...)` | A border with a label. |
| `Tabs(tabs...)` | Shows one tab at a time. It holds only tabs. |
| `Tab(label, items...)` | One tab of `Tabs`. A tab with an error opens by itself. |
| `Grid(columns, items...)` | Puts fields next to each other. |
| `Callout(heading)` | A notice banner with an icon, description and color tone. |
| `Wizard(steps...)` | Guides users through one `Step` at a time. |
| `Step(heading, items...)` | One step of a `Wizard`. |
<!-- /go -->
<!-- rust -->
| Method | What it is |
| --- | --- |
| `section(heading, items)` | A card with a heading. |
| `fieldset(label, items)` | A border with a label. |
| `tabs(tabs)` | Shows one tab at a time. It holds only tabs. |
| `tab(label, items)` | One tab of `Tabs`. A tab with an error opens by itself. |
| `grid(columns, items)` | Puts fields next to each other. |
| `callout(heading)` | A notice banner with an icon, description and color tone. |
| `wizard(steps)` | Guides users through one `Step` at a time. |
| `step(heading, items)` | One step of a `Wizard`. |
<!-- /rust -->

<!-- rust -->
The items of a group are a list, which `items![...]` makes from fields and groups of different kinds. A list of
fields only, such as `[text_input(...), textarea(...)]`, works too.
<!-- /rust -->

```go
Form(fill,
	larakit.Callout("Review before publishing").
		Description("Published posts appear immediately on the home page.").
		Icon("info").
		Color("info"),
	larakit.Tabs(
		larakit.Tab("Post",
			larakit.TextInput("title", "Title").Required(),
			larakit.Textarea("body", "Body").Autosize(),
		).Icon("file"),
		larakit.Tab("Publishing",
			larakit.Section("Publishing",
				larakit.Select("status", "Status", "draft", "published").Default("draft"),
				larakit.DateTimePicker("published_at", "Published at"),
			).Icon("clock").Description("When readers see the post.").Columns(2),
			larakit.Section("Cover",
				larakit.FileUpload("cover", "Cover").Image(),
			).Collapsed(),
		).Icon("calendar").Badge("Optional").BadgeColor("gray"),
	),
)
```

```rust
.form(
    items![
        callout("Review before publishing")
            .description("Published posts appear immediately on the home page.")
            .icon("info")
            .color("info"),
        tabs([
            tab(
                "Post",
                items![
                    text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                    textarea("body", "Body", |p: &Post| p.body.clone()).autosize(),
                ],
            )
            .icon("file"),
            tab(
                "Publishing",
                items![
                    section(
                        "Publishing",
                        items![
                            select("status", "Status", &["draft", "published"], |p: &Post| {
                                p.status.clone()
                            })
                            .default_value("draft"),
                            date_time_picker("published_at", "Published at", |p: &Post| {
                                p.published_at.map(|t| t.to_string())
                            }),
                        ],
                    )
                    .icon("clock")
                    .description("When readers see the post.")
                    .columns(2),
                    section(
                        "Cover",
                        [file_upload("cover", "Cover", |p: &Post| p.cover.clone()).image()],
                    )
                    .collapsed(),
                ],
            )
            .icon("calendar")
            .badge("Optional")
            .badge_color("gray"),
        ]),
    ],
    create_post,
    update_post,
)
```

Multi-step forms use <!-- go -->`Wizard` and `Step`<!-- /go --><!-- rust -->`wizard` and `step`<!-- /rust -->:

```go
Form(fill,
	larakit.Wizard(
		larakit.Step("Details", larakit.TextInput("title", "Title").Required()).Icon("file"),
		larakit.Step("Schedule", larakit.DateTimePicker("published_at", "Published at")).Badge("2"),
	).Skippable(),
)
```

```rust
.form(
    items![wizard([
        step("Details", [text_input("title", "Title", |p: &Post| p.title.clone()).required()]).icon("file"),
        step("Schedule", [date_time_picker("published_at", "Published at", |p: &Post| p.published_at.map(|t| t.to_string()))]).badge("2"),
    ])
    .skippable()],
    create_post,
    update_post,
)
```

These options change a group:

<!-- go -->
| Method | What it does |
| --- | --- |
| `Columns(n)` | How many fields are next to each other, from 1 to 12. |
| `Span(n)` | How many columns of the form around it the group takes. |
| `SpanFull()` | Makes the group as wide as the form around it. |
| `Description(text)` | Small text below the heading. Sections, callouts and steps only. |
| `Icon(name)` | Icon shown in the header of a section, tab, callout or step. |
| `Color(tone)` | Tone color of a `Callout` (any of the 12 tones). |
| `Badge(text)` | Short badge text shown on a tab or step. |
| `BadgeColor(tone)` | Tone color of the badge. |
| `Skippable()` | Lets users jump to any step of a `Wizard`. |
| `Collapsible()` | Lets users close the section. Sections only. |
| `Collapsed()` | Closes the section at first. Users can open it. Sections only. |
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
| `icon(name)` | Icon shown in the header of a section, tab, callout or step. |
| `color(tone)` | Tone color of a `Callout` (any of the 12 tones). |
| `badge(text)` | Short badge text shown on a tab or step. |
| `badge_color(tone)` | Tone color of the badge. |
| `skippable()` | Lets users jump to any step of a `Wizard`. |
| `collapsible()` | Lets users close the section. Sections only. |
| `collapsed()` | Closes the section at first. Users can open it. Sections only. |
| `aside()` | Puts the heading of the section next to its fields instead of above them. Sections only. |
| `compact()` | Makes the section smaller. Sections only. |
| `visible_when(field, values)` | Shows the group only while a field has one of the values. See [conditional fields](#conditional-fields). |
| `hidden_when(field, values)` | Hides the group while a field has one of the values. |
<!-- /rust -->

A field takes columns too: <!-- go -->`Span(n)` and `SpanFull()`<!-- /go --><!-- rust -->`span(n)` and `span_full()`<!-- /rust --> on a field work as they do
on a group.

Two options of the resource change the whole form:

<!-- go -->
| Method | What it does |
| --- | --- |
| `FormColumns(n)` | How many fields or groups are next to each other at the top level, from 1 to 12. |
| `FormWidth(width)` | How wide the form is: `sm`, `md`, `lg`, `xl` or `full`. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `form_columns(n)` | How many fields or groups are next to each other at the top level, from 1 to 12. |
| `form_width(width)` | How wide the form is: `sm`, `md`, `lg`, `xl` or `full`. |
<!-- /rust -->

Without <!-- go -->`FormWidth`<!-- /go --><!-- rust -->`form_width`<!-- /rust -->, a form is `md`, or `lg` when it has more than one column or an aside section. On a phone every form has one column.

Larakit checks the layout when the panel starts. A tab outside <!-- go -->`Tabs`<!-- /go --><!-- rust -->`tabs`<!-- /rust -->, a description on a fieldset, or 13 columns
stop the application with a message that names the problem.

## Where forms open

A form opens in a dialog in the middle of the page by default. The panel's layout can open it in a drawer at the
side instead, or on a page of its own with an address you can share, such as `#/posts/7/edit`. This is a setting of
the whole panel: see [themes and layout](../panel/themes-and-layout.md#where-forms-open).

When someone closes a form with changes in it, Larakit asks before it throws them away. On a page of its own, the
browser also asks before the tab closes or another site loads.

## Conditional fields

A field can show, hide, become required or become disabled while another field of the form has some value. These
conditions run in the browser as the user types.

```go
larakit.Select("status", "Status", "draft", "published"),
larakit.DateTimePicker("published_at", "Published at").
	VisibleWhen("status", "published").
	RequiredWhen("status", "published"),
larakit.Textarea("body", "Body").DisabledWhen("status", "published"),
```

```rust
select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone()),
date_time_picker("published_at", "Published at", |p: &Post| {
    p.published_at.map(|t| t.to_string())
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
| `DisabledWhen(field, values...)` | Stops users from changing the field while the other field has one of the values. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `visible_when(field, values)` | Shows the field only while the other field has one of the values. |
| `hidden_when(field, values)` | Hides the field while the other field has one of the values. |
| `required_when(field, values)` | Marks the field as required while the other field has one of the values. |
| `disabled_when(field, values)` | Stops users from changing the field while the other field has one of the values. |
<!-- /rust -->

The values are text, as the form holds them: a toggle or checkbox is `"true"` or `"false"`.
<!-- go -->
Give several values to match any of them: `VisibleWhen("status", "draft", "review")`. Without values, the condition
asks whether the other field has any value: `VisibleWhen("title")`.
<!-- /go -->
<!-- rust -->
Give several values to match any of them: `visible_when("status", ["draft", "review"])`. Without values, the
condition asks whether the other field has any value: `visible_when("title", FILLED)`.
<!-- /rust -->
A field with several conditions needs all of them to be true. The other field must be a field of the same form, or the
panel refuses to start.

These conditions help the person who fills in the form. They are not rules and not permissions: a field that is
hidden still sends its value, and a request from outside the browser ignores them. Check the same thing in your
rules. For a date that is required once a post is published:

```go
rule.Field(&in.PublishedAt, rule.When(in.Status == "published", rule.Required)),
```

```rust
#[validate(required_if(status, "published"))]
pub published_at: Option<Timestamp>,
```

### Fields for one form only

These options depend on the form, not on another field. The server enforces them: a hidden or disabled field keeps
its value, whatever the request sends.

<!-- go -->
| Method | What it does |
| --- | --- |
| `HiddenOn(forms...)` | Leaves the field out of the form for `Create`, `Edit` or both. |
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

```go
larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).DisabledOn(larakit.Edit),
```

```rust
select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id).disabled_on(EDIT),
```

### Fields for some people

<!-- go -->
`AllowSee` and `AllowChange` decide for each request. A visitor that `AllowSee` refuses doesn't get the field and
can't read or change its value. A visitor that `AllowChange` refuses sees the field disabled, and the server keeps its
value.
<!-- /go -->
<!-- rust -->
`allow_see` and `allow_change` decide for each request. A visitor that `allow_see` refuses doesn't get the field
and can't read or change its value. A visitor that `allow_change` refuses sees the field disabled, and the server keeps
its value.
<!-- /rust -->

```go
larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).AllowChange(isEditor),
```

```rust
select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
    .allow_change(is_editor),
```

Here <!-- go -->`isEditor` is a function of yours: `func(ctx context.Context) bool`<!-- /go --><!-- rust -->`is_editor` is a function of yours: `fn(&Request) -> bool`<!-- /rust -->.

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
Save again. This works for every resource. You don't add a version column or write any code.

## When the session ends while someone types

A session may end while a form is open, such as when it times out or someone signs out in another tab. When the form
is sent, the panel doesn't throw the work away or leave the page. It shows a message that the person was signed out,
and keeps everything they typed in the form. If the panel has a sign-in address, the message has a link that opens it
in a new tab. The person signs in there, comes back and presses the button again. The sign-in address is set in the
[panel's configuration](../panel/configuration.md).

An old CSRF token is renewed and the request is sent once more by itself, so a form that stayed open for a long time
still saves.

## Validation errors

When your rules refuse the input, the server answers with the errors of each field, as Laravel does. The form shows
each error under its field. If the field is in a tab that is not open, the tab opens by itself. An error for a value
that has no field in the form, such as a key your rules check on their own, is shown above the fields, so it is never
lost.

<!-- go -->
`fill` can't fail, so every check belongs in `Rules`.
<!-- /go -->
<!-- rust -->
`create` and `update` may also refuse the input with an error of their own, such as one made with
`laravel::validation::InvalidInput`, and the form shows it under the field:
<!-- /rust -->

```rust
|input: PostInput| async move {
    if input.title.contains("TODO") {
        return Err(InvalidInput::new()
            .with("title", "Finish the title first.")
            .into());
    }
    create!(Post {
        title: input.title,
        body: input.body.unwrap_or_default(),
        status: input.status,
        user_id: input.user_id,
    })
    .await
},
```

## Next

- [Fields](fields.md): every kind of field and its options.
- [Selects and relations](selects-and-relations.md): choices, searching, belongs-to and many-to-many.
- [File uploads](uploads.md): files and images.
- [Actions](actions.md): buttons that do one thing, with a small form of their own.
