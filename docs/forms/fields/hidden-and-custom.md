---
title: Hidden and custom fields
description: A value the form sends without showing it, and a field drawn by a plugin's component.
---

# Hidden and custom fields

## Hidden field

A hidden field sends a value that nobody sees, such as where a record came from. A visitor can still change it with
the browser's tools, so your rules must check it like any other value. To keep a value that nobody may change, hide
or disable the field for the form instead (see [fields for one form only](../conditional-fields.md#fields-for-one-form-only)): then
the server keeps the value.

```go fragment
larakit.HiddenField("source").Default("admin"),
```

```rust fragment
HiddenField::make(Lead::source).default_value("admin"),
```

## Custom field

A custom field edits a value with a component that a plugin brings, such as a row of stars. `kind` is the plugin's
name and the component's name, as `plugin/name`. Settings for the component go in its props.

```go fragment
larakit.CustomField("stars/stars", "rating").Props(map[string]any{"max": 5}),
```

```rust fragment
CustomField::make("stars/stars", Post::rating)
    .props(serde_json::json!({ "max": 5 })),
```

The panel refuses to start when no installed plugin has that field. See [plugins](../../plugins/using.md).

To draw a field of any kind with a React component of your application instead, give it a component of its own. See
[layout parts](../../styling/layout-parts.md).
