---
title: Creating records
description: A resource's form for new and existing records, and its Delete button.
---

# Creating records

## Create, update and delete

A resource with a form lets people create and change records: it gets a New button, and a click on a row opens the
record's form. Without a form, a resource is read only. [Forms](../forms/overview.md) covers the fields and the layout.

The Delete button is opt-in. It adds Delete to every row and a bulk Delete to the table. Both ask before they
delete.

```go fragment
larakit.For[models.Post]("posts", "Posts").Deletable()
```

```rust fragment
Resource::new("posts", "Posts", Post::query).deletable(Post::delete)
```

<!-- go -->
`Deletable` also removes the record's links of [many-to-many fields](../forms/selects/overview.md) in the same
transaction.
<!-- /go -->
<!-- rust -->
`deletable` takes the function that deletes one record, such as `Post::delete`, or a function of your own that also
removes its links of [many-to-many fields](../forms/selects/overview.md).
<!-- /rust -->

To replace the Delete button with your own, add an action named `delete`. Larakit then adds none. See
[Actions](../actions/overview.md).

## Create and edit

The same fields make both forms. The form for a new record starts with each field's default. The form for a record
that is already there starts with the record's values.

<!-- go -->
`fill` runs for both. When creating, `m` is a new, empty model, and Larakit saves it with `model.Create`. When
editing, `m` is the record from the database, and Larakit saves it with `model.Save`. To do something only for a new
record, check whether the model's key is still zero. Both run in a database transaction, together with the links of
[many-to-many fields](../forms/selects/relations.md#many-to-many). With a `nil` fill, Larakit copies the input to `m`
itself, the same way for both: see [Forms](../forms/overview.md).
<!-- /go -->
<!-- rust -->
`create` and `update` are two functions, so each does what its form needs. Both run in a database transaction: if one
of them fails, nothing is saved. Use `.form_with_request` instead of `.form` when they need the `&Request`, such as
to read who is signed in. Its `create` gets `(&Request, In)` and its `update` gets `(&Request, M, In)`.
<!-- /rust -->

A field that the visitor may not change in this form is not taken from the request. That is a field that is hidden or
disabled for this form, or one that a rule refuses to this visitor (see [fields for one form
only](../forms/conditional-fields.md#fields-for-one-form-only) and [fields for some people](../forms/conditional-fields.md#fields-for-some-people)). Larakit puts the server's
value in its place: the record's value when editing, and the field's default when creating. So your code can copy
every field of the input, and nobody can change a disabled field by sending a request of their own. Conditions that
depend on another field, such as "disabled while the status is Published", run in the browser and don't count here.

Who may create and who may update records is decided by <!-- go -->`AllowCreate` and `AllowUpdate`<!-- /go --><!-- rust -->`allow_create` and `allow_update`<!-- /rust -->,
and by the panel's permissions. See [permissions](../users/permissions.md).

## Edit only

Some records are only ever made somewhere else, such as orders that come from the shop, but their form still changes
them. <!-- go -->`Creatable(false)`<!-- /go --><!-- rust -->`.creatable(false)`<!-- /rust --> keeps the form for
editing and takes creating away for everyone:

```go fragment
larakit.For[models.Order]("orders", "Orders").
	Form(fill, larakit.TextInput("status")).
	Creatable(false)
```

```rust fragment
Resource::new("orders", "Orders", Order::query)
    .form(fields, create, update)
    .creatable(false)
```

The table has no New button, the screen has no `orders.create` permission on the [Roles screen](../users/roles.md),
and its create addresses, the create page and saving a new record, answer 404. Editing works as before. A
resource that isn't creatable can't also have <!-- go -->`AllowCreate`, a create page in `Pages` or `Importable`<!-- /go --><!-- rust -->`allow_create`, a create page in `.pages` or `.importable`<!-- /rust -->:
the panel doesn't start, and says why. The same holds for the resource of a
[relation manager](relation-managers.md). The default is <!-- go -->`Creatable(true)`<!-- /go --><!-- rust -->`.creatable(true)`<!-- /rust -->, which changes nothing.

## Create and create another

The form for a new record has a second button, "Create & create another". It saves the record, empties the form and
puts the cursor in the first field, so someone who adds ten records in a row doesn't have to open the form ten times.
It needs no setting.
