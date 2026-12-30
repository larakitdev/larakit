---
title: Relationships
description: Selects for belongs-to and many-to-many relationships, and creating a new option from the select.
---

# Relationships

A select can choose related records, and can let people create a new one.

## Belongs to

<!-- go -->
`SelectFrom` chooses a record of another model, such as the author of a post. The type parameter is the other model,
`"name"` is the column people read and search, and the last argument narrows the records, with `nil` for all of them.
The value is the record's key.
<!-- /go -->
<!-- rust -->
`SelectFrom` chooses a record of another model, such as the author of a post. After the column comes the query to
start from, such as `User::query`, and then the column people read and search, such as `User::name`. The value
is the record's key.
<!-- /rust -->

The select shows 50 records at a time, sorted by the column, and asks the server again as people type. When the form
of a record opens, the select asks for the labels of the keys the record already has, so it shows "Ada Lovelace" and
not `7`.

The query decides which records people can choose, as `notArchived` does for the category in the posts screen. It
runs for each request, so it can depend on who is asking. The server accepts only a record of this query, or the one
that is saved already.

<!-- go -->
The column must be a text column of the other model itself, not of one of its relationships. Larakit checks that when
the panel starts.
<!-- /go -->

## Many to many

<!-- go -->
`SelectMany` chooses records of a many-to-many relationship, such as the tags of a post. Its key is the name of the
relationship, a field with the `model:"belongs_to_many"` tag, and its value is the list of the linked records' keys.
The input holds those keys, and `fill` turns them into models with `larakit.Related`. Larakit then links the post to
exactly these tags, in the same transaction as the post itself.
<!-- /go -->
<!-- rust -->
`SelectMany` chooses records of a many-to-many relationship, such as the tags of a post. Its value is the list of
the linked records' keys. A relationship isn't a column, so it has only `computed`, whose closure gives those keys. The
resource's query must load the relationship, with `Post::query().with(Post::tags)`. Your `create` and `update` link the
post to exactly the chosen tags with `sync`. Both run in a transaction, so the post and its links are saved together.
<!-- /rust -->

For a short list, show the records as checkboxes in place of a select:

```go fragment
larakit.SelectMany[models.Tag]("tags", "", "name", nil).AsCheckboxes(),
```

```rust fragment
SelectMany::computed("tags", Tag::query, Tag::name, |p: &Post| {
    p.tags.iter().map(|t| t.id).collect()
})
.as_checkboxes(),
```

When a record is deleted, its links must go too.
<!-- go -->
The built-in [delete action](../../actions/overview.md#delete) removes the links of every `SelectMany` field by itself, in the same
transaction.
<!-- /go -->
<!-- rust -->
That is why the posts screen gives `deletable` a function of its own, `remove_post`, which empties the tags before it
deletes the post. See the [delete action](../../actions/overview.md#delete).
<!-- /rust -->

## Create a new option

A select that asks the server, made with <!-- go -->`SelectFrom`, `SelectMany` or `SelectSearch`<!-- /go --><!-- rust -->`SelectFrom`, `SelectMany` or `SelectSearch`<!-- /rust -->,
can let people add an option that is not there yet, as the tags of the posts screen do. The select offers "New" with
what they typed. It opens a small form above the form they are filling in, with its first field already filled in.
When it is saved, the new option is chosen, and nothing else in the form changes.

<!-- go -->
`Creating` takes the function that saves the new option and the fields of the small form. Its input is validated by
its own rules, here `models.TagInput`, and the function gives back the new option as a `Choice`.
<!-- /go -->
<!-- rust -->
`creating` takes the fields of the small form and the function that saves the new option. Its input is validated by
its own rules, here `TagInput`, and the function gives back the new option as a `Choice`. The fields are made
with `keyed`, because there is no record yet.
<!-- /rust -->

A value that a unique index of the options' table has already, such as a second tag with the same name, is refused with
"This value is already in use." under its field, also without a rule for it. The field's key must be the name of the
column. If the small form has no field of that index, the message is above its fields. `SelectFrom` and `SelectMany`
know the table from their model. `SelectSearch` can't: its options may come from anywhere, so there a value that is
taken is an error of the server, unless the rules of the small form check it.

By default, everyone who may fill in the form may add an option. <!-- go -->`AllowCreating`<!-- /go --><!-- rust -->`allow_creating`<!-- /rust -->
decides who may, such as only editors. Add it after the select's other options:

```go fragment
.AllowCreating(isEditor)
```

```rust fragment
.allow_creating(is_editor)
```

<!-- go -->
Here `isEditor` is a function of yours: `func(ctx context.Context) bool`.
<!-- /go -->
<!-- rust -->
Here `is_editor` is a function of yours: `fn(&Request) -> bool`.
<!-- /rust -->

The fields of the small form are always shown: they can't be hidden, disabled or limited to some people, and they
can't be a select that asks the server. A select with a list of its own can't add options. A select in a repeater's
row can add one too: see [selects in a row](../fields/repeater.md#selects-in-a-row).
