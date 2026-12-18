---
title: Conditional fields
description: Fields that show, hide, become required or disabled by another field's value, or only for some forms and people.
---

# Conditional fields

A field can show, hide, become required or become disabled while another field of the form has some value. These
conditions run in the browser as people type.

```go fragment
larakit.Select("status").Choices(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
),
larakit.DateTimePicker("published_at").
	VisibleWhen("status", "published").
	RequiredWhen("status", "published"),
larakit.Textarea("body").DisabledWhen("status", "published"),
```

```rust fragment
Select::make(Post::status).choices([
    Choice::new("draft", "Draft"),
    Choice::new("published", "Published"),
]),
DateTimePicker::make(Post::published_at)
    .visible_when("status", "published")
    .required_when("status", "published"),
Textarea::make(Post::body).disabled_when("status", "published"),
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
[validation errors](validation.md).

## Fields for one form only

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
SelectFrom::make(Post::user_id, User::query, User::name).label("Author").disabled_on(EDIT),
```

## Fields for some people

<!-- go -->
`AllowSee` and `AllowChange` decide for each request. A visitor that `AllowSee` refuses doesn't get the field and
can't read or change its value. A visitor that `AllowChange` refuses sees the field disabled, and the server keeps its
value.

```go fragment
larakit.Toggle("featured").AllowChange(isEditor),
```

Here `isEditor` is a function of yours: `func(ctx context.Context) bool`.
<!-- /go -->
<!-- rust -->
`allow_see` and `allow_change` decide for each request. A visitor that `allow_see` refuses doesn't get the field and
can't read or change its value. A visitor that `allow_change` refuses sees the field disabled, and the server keeps its
value.

```rust fragment
Toggle::make(Post::featured).allow_change(is_editor),
```

Here `is_editor` is a function of yours: `fn(&Request) -> bool`.
<!-- /rust -->
