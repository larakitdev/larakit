---
title: Validation
description: How the server's validation errors reach each field of the form.
---

# Validation

The server validates every form with your rules. When they refuse the input, it answers with the errors of each
field, as Laravel does, and the form shows each error under its field. Nothing is saved, and nothing that was typed
is lost. If the field is in a tab or a step that is not open, the tab opens by itself. An error for a value that has
no field in the form, such as a key that only your rules check, is shown above the fields, so it is never lost.

Errors of a field inside a list have a path as their key, such as `items.1.sku` for the SKU of the second row of a
[repeater](fields/repeater.md). The form shows such an error under that field of that row. The message names the
field by its label, "The SKU field is required.", not by its path.

A value that a unique index of the record's table has already, such as a second product with the same SKU, is refused
with "This value is already in use." under its field, also without a rule for it and when two people save the same
value at once. The field is found by its key, which must be the name of the column. If the form shows no field of
that index, the message is above the fields. An index of several columns marks each of their fields. A cell edited in
the table and a row of a CSV import say the same, and so does the small form of a
[new option](selects/relations.md#create-a-new-option), for the table of the option.

A value of a select, a radio, toggle buttons or a checkbox list must be one of its options, also without a rule for it.
Another one is refused with "This is not one of the options." under its field. See
[Selects and relations](selects/overview.md#only-the-choices-are-accepted).

NUL characters are taken out of the texts of a form and of a search before your rules see them, as no text needs one
and PostgreSQL refuses it.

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
