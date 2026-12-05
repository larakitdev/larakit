---
title: Fields
description: Every kind of form field, and the options that change how it looks and what it accepts.
---

# Fields

A field edits one value of a record. This page lists every kind of field and every option. How fields are arranged,
and how a form is saved, is on the [forms](forms.md) page.

In Go, a field is made by a function of the `larakit` package and changed by chained methods. In Rust, it is made by
a function of the `larakit` crate that also takes a closure to read the value from the model, and changed the same
way.

```go
larakit.TextInput("title", "Title").Required().MaxLength(120).Placeholder("A short title")
```

```rust
text_input("title", "Title", |p: &Post| p.title.clone())
    .required()
    .max_length(120)
    .placeholder("A short title")
```

## Kinds of fields

| Go | Rust | What it edits |
| --- | --- | --- |
| `TextInput(key, label)` | `text_input(key, label, read)` | A line of text, a number, an email address, a password, a color and more. See [text input](#text-input). |
| `Textarea(key, label)` | `textarea(key, label, read)` | Several lines of text. |
| `RichEditor(key, label)` | `rich_editor(key, label, read)` | Formatted prose (headings, lists, links, quotes, code) saved as HTML. See [rich editor](#rich-editor). |
| `MarkdownEditor(key, label)` | `markdown_editor(key, label, read)` | Markdown text with formatting and height controls. |
| `CodeEditor(key, label)` | `code_editor(key, label, read)` | Source code with syntax highlighting. |
| `Checkbox(key, label)` | `checkbox(key, label, read)` | True or false, with a checkbox. |
| `Toggle(key, label)` | `toggle(key, label, read)` | True or false, with a switch. |
| `Select(key, label, options...)` | `select(key, label, options, read)` | One or several of a list. See [selects and relations](selects-and-relations.md). |
| `Radio(key, label, options...)` | `radio(key, label, options, read)` | One of a few options that are all in sight. |
| `ToggleButtons(key, label, options...)` | `toggle_buttons(key, label, options, read)` | One of a few options that look like buttons. |
| `CheckboxList(key, label, options...)` | `checkbox_list(key, label, options, read)` | Several of a few options. The value is a list. |
| `TagsInput(key, label)` | `tags_input(key, label, read)` | A list of short text tags. |
| `KeyValue(key, label)` | `key_value(key, label, read)` | A map of string keys to string values. |
| `Repeater(key, label, fields...)` | `repeater(key, label, fields, read)` | A repeatable list of structured items, in cards or a table. |
| `Slider(key, label)` | `slider(key, label, read)` | A number or two-thumb numeric range along a track. |
| `OneTimeCode(key, label)` | `one_time_code(key, label, read)` | A verification code split into character boxes. |
| `RolesField(label)` | `roles_field(label)` | A person's roles, with roles in the database. See [Permissions](../permissions.md#roles-in-a-persons-form). |
| `DatePicker(key, label)` | `date_picker(key, label, read)` | A day, with a calendar. |
| `DateTimePicker(key, label)` | `date_time_picker(key, label, read)` | A day and a time. |
| `TimePicker(key, label)` | `time_picker(key, label, read)` | A time of day. |
| `FileUpload(key, label)` | `file_upload(key, label, read)` | A file or a picture. See [file uploads](uploads.md). |
| `HiddenField(key)` | `hidden_field(key, read)` | A value that nobody sees. |
| `CustomField(kind, key, label)` | `custom_field(kind, key, label, read)` | A value, with a component of a plugin. |

The selects that get their choices from the database, `SelectFrom`, `SelectMany` and `SelectSearch`, are on the
[selects and relations](selects-and-relations.md) page.

A color is a text input with `Color()`, see [colors](#colors). A [color column](columns.md) shows it in the table.

## Text input

A text input is a line of text. Its options make it fit other values, with the right keyboard on a phone. There is no
separate number or email field: they are text inputs with an option.

| Go | Rust | What it does |
| --- | --- | --- |
| `Email()` | `email()` | An email address. |
| `Tel()` | `tel()` | A phone number. |
| `URL()` | `url()` | A web address. |
| `Search()` | `search()` | A search text. |
| `Numeric()` | `numeric()` | Sends a number instead of text. |
| `Integer()` | `integer()` | Sends a whole number. It is `Numeric` with a step of 1. |
| `Password()` | `password()` | Hides what is typed. See [passwords](#passwords). |
| `Color()` | `color()` | Picks a hex color with a visual swatch and text input. |
| `Revealable()` | `revealable()` | Adds a button that shows the password. Needs `Password`. |
| `Mask(pattern)` | `mask(pattern)` | Shapes what is typed: `9` is a digit, `a` is a letter, `*` is either, the rest is text. |
| `Copyable()` | `copyable()` | Adds a button that copies the text. |
| `Datalist(texts...)` | `datalist(&[texts])` | Suggests texts as the user types. They can still type something else. |
| `Color()` | `color()` | A color, with a swatch that opens the color picker. See [colors](#colors). |

```go
larakit.TextInput("price", "Price").Numeric().Step(0.01).Min(0).Suffix("EUR"),
larakit.TextInput("views", "Views").Integer().Min(0),
larakit.TextInput("code", "Code").Mask("aa-999").Placeholder("AB-123").Copyable(),
larakit.TextInput("city", "City").Datalist("Berlin", "Lisbon", "Oslo"),
```

```rust
text_input("price", "Price", |p: &Post| p.price).numeric().step(0.01).min(0).suffix("EUR"),
text_input("views", "Views", |p: &Post| p.views).integer().min(0),
text_input("code", "Code", |p: &Post| p.code.clone()).mask("aa-999").placeholder("AB-123").copyable(),
text_input("city", "City", |p: &Post| p.city.clone()).datalist(&["Berlin", "Lisbon", "Oslo"]),
```

These options only check in the browser. `Email` doesn't make an address valid: your rules check it, with
`rule.Email` in Go or `#[validate(email)]` in Rust.

### Colors

`Color()` turns a text input into a color: a swatch opens the browser's color picker, and the text next to it shows
the value, such as `#0e7a4d`, which can be typed too.

```go
larakit.TextInput("color", "Color").Color().Default("#0e7a4d"),
```

```rust
text_input("color", "Color", |t: &Tag| t.color.clone()).color().default_value("#0e7a4d"),
```

The value is text, so the column is a string. Like the other options, it only checks in the browser; check the value
with your rules if it must be a color. Show it in the table with a [color column](columns.md), `Color(key, label)` in
Go and `color(key, label, read)` in Rust.

### Passwords

The server never sends the value of a password field to the browser. It is empty in every form, so your code should
treat an empty password as "unchanged":

```go
larakit.TextInput("password", "Password").Password().Revealable(),
```

```rust
text_input("password", "Password", |_: &User| "").password().revealable(),
```

A password can't be copyable and can't have a default. In Go, its key doesn't have to be a column of the model, since
Larakit never reads it. Hash the password in `fill`, or in `create` and `update`, before you store it.

## Textarea

A textarea is text with several lines.

| Go | Rust | What it does |
| --- | --- | --- |
| `Rows(n)` | `rows(n)` | How tall the textarea is, in lines. |
| `Autosize()` | `autosize()` | Lets the textarea grow with its text. |

```go
larakit.Textarea("body", "Body").Rows(10).Autosize(),
```

```rust
textarea("body", "Body", |p: &Post| p.body.clone()).rows(10).autosize(),
```

## Rich editor

A rich editor writes formatted text: bold, headings, lists, quotes, code and links. Its value is HTML.

| Go | Rust | What it does |
| --- | --- | --- |
| `Toolbar(buttons...)` | `toolbar(buttons)` | Which buttons the toolbar has, such as `"bold"`, `"h2"`, `"link"`. |

```go
larakit.RichEditor("body", "Body").Toolbar("bold", "italic", "h2", "bulletList", "link"),
```

```rust
rich_editor("body", "Body", |p: &Post| p.body.clone()).toolbar(["bold", "italic", "h2", "bulletList", "link"]),
```

The server cleans the HTML before `In` is validated, so what you save is safe to show even if it didn't come from
the panel. It keeps paragraphs, line breaks, bold, italic, underline, strikethrough, headings (`h2` to `h4`), lists,
quotes, code, rules and links to `http`, `https`, `mailto`, a path or an anchor. Everything else is removed: scripts,
styles, frames, pictures, `on...` attributes and every other attribute.

## Checkbox and toggle

Both edit a true or false value. A toggle is a switch.

| Go | Rust | What it does |
| --- | --- | --- |
| `LabelAbove()` | `label_above()` | Puts the label above the checkbox or toggle instead of next to it. |
| `OnColor(color)` | `on_color(color)` | The color of a toggle that is on. |
| `OffColor(color)` | `off_color(color)` | The color of a toggle that is off. |

The 12 supported colors are `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` and `cyan`.

```go
larakit.Toggle("featured", "Featured").OnColor("success").Helper("Shown first on the home page."),
```

```rust
toggle("featured", "Featured", |p: &Post| p.featured)
    .on_color("success")
    .helper("Shown first on the home page."),
```

## Radio, toggle buttons and checkbox list

These show all of their options at once, so they suit a short list. They take their options the way a select does:
as texts, or as `Choice` values with labels and descriptions, set with `Choices` (`choices` in Rust). See [selects
and relations](selects-and-relations.md#choices).

A radio and toggle buttons have one value. A checkbox list has several, as a list.

| Go | Rust | What it does |
| --- | --- | --- |
| `Inline()` | `inline()` | Puts the options of a radio next to each other. |
| `Grouped()` | `grouped()` | Joins toggle buttons into one bar. |
| `FullWidth()` | `full_width()` | Stretches toggle buttons across the available width. |
| `Colors(map)` | `colors([(value, color)])` | The color of each chosen toggle button (any of the 12 colors). |
| `Variant(v)` / `Solid()`, `Soft()`, `Outline()` | `variant(v)` / `solid()`, `soft()`, `outline()` | Style of chosen toggle buttons (`soft` is default). |
| `Size(size)` | `size(size)` | Toggle button size: `xs`, `sm`, `md` or `lg`. |
| `Columns(n)` | `columns(n)` | Spreads the options over columns. |
| `SelectAll()` | `select_all()` | Adds buttons to a checkbox list that choose all or none. |
| `ConfirmChanges()` | `confirm_changes()` | Asks before an edit form saves a changed checkbox list, and lists what was added and taken away. |
| `Boolean(yes, no)` | `yes_no(yes, no)` | Offers two options, true and false, for a radio or toggle buttons. |

When the choices of a checkbox list have a `Group`, the list shows each group in its own box, with a box that ticks
the whole group and how many of it are ticked. Columns then spread the groups.

```go
larakit.ToggleButtons("status", "Status", "draft", "published").
	Grouped().Colors(map[string]string{"draft": "warning", "published": "success"}),
larakit.Radio("pinned", "Pinned").Boolean("Yes", "No").Inline(),
larakit.CheckboxList("days", "Days", "mon", "tue", "wed", "thu", "fri").Columns(3).SelectAll(),
```

```rust
toggle_buttons("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
    .grouped()
    .colors([("draft", "warning"), ("published", "success")]),
radio("pinned", "Pinned", &[], |p: &Post| p.pinned).yes_no("Yes", "No").inline(),
checkbox_list("days", "Days", &["mon", "tue", "wed", "thu", "fri"], |p: &Post| p.days.clone())
    .columns(3)
    .select_all(),
```

For the records of a many-to-many relationship as checkboxes, use `SelectMany` with `AsCheckboxes`. See [selects and
relations](selects-and-relations.md#many-to-many).

## Rich, Markdown and code editors

`RichEditor` edits formatted prose and sends sanitized HTML. `MarkdownEditor` edits Markdown text, and `CodeEditor` edits source code with syntax highlighting.

| Go | Rust | What it does |
| --- | --- | --- |
| `Toolbar(buttons...)` | `toolbar([...])` | Limits the formatting buttons of a `RichEditor`. |
| `MinHeight(px)`, `MaxHeight(px)` | `min_height(px)`, `max_height(px)` | Sets editor height bounds in pixels on `RichEditor` or `MarkdownEditor`. |
| `Language(lang)` | `language(lang)` | Sets the syntax highlighting language on `CodeEditor`. |
| `Wrap()` | `wrap()` | Wraps long lines in `CodeEditor`. |
| `Rows(n)` | `rows(n)` | Sets the height in lines for `Textarea` or `CodeEditor`. |

```go
larakit.RichEditor("body", "Body").MinHeight(200).MaxHeight(500).Toolbar("bold", "italic", "link"),
larakit.MarkdownEditor("notes", "Notes").MinHeight(180),
larakit.CodeEditor("config", "Config").Language("json").Wrap().Rows(12),
```

```rust
rich_editor("body", "Body", |p: &Post| p.body.clone())
    .min_height(200)
    .max_height(500)
    .toolbar(["bold", "italic", "link"]),
markdown_editor("notes", "Notes", |p: &Post| p.notes.clone()).min_height(180),
code_editor("config", "Config", |p: &Post| p.config.clone())
    .language("json")
    .wrap()
    .rows(12),
```

## Tags input

`TagsInput` edits a list of short text strings.

| Go | Rust | What it does |
| --- | --- | --- |
| `Separator(s)` | `separator(s)` | Character or delimiter that commits a tag as the user types (such as `","`). |
| `Suggestions(tags...)` | `suggestions([...])` | Autocomplete tag suggestions shown as the user types. |
| `MinItems(n)`, `MaxItems(n)` | `min_items(n)`, `max_items(n)` | Minimum or maximum number of tags. |
| `Tone(color)` | `tone(color)` | Accent color of tag chips (any of the 12 colors). |

```go
larakit.TagsInput("keywords", "Keywords").Separator(",").Suggestions("go", "rust", "laravel").MaxItems(8).Tone("indigo"),
```

```rust
tags_input("keywords", "Keywords", |p: &Post| p.keywords.clone())
    .separator(",")
    .suggestions(["go", "rust", "laravel"])
    .max_items(8)
    .tone("indigo"),
```

## Key-value pairs

`KeyValue` edits a map of string keys to string values.

| Go | Rust | What it does |
| --- | --- | --- |
| `KeyLabel(s)`, `ValueLabel(s)` | `key_label(s)`, `value_label(s)` | Column headers for keys and values. |
| `KeyPlaceholder(s)`, `ValuePlaceholder(s)` | `key_placeholder(s)`, `value_placeholder(s)` | Placeholders for new key/value inputs. |
| `AddLabel(s)` | `add_label(s)` | Label on the button that adds a row. |
| `DisableEditingKeys()`, `DisableEditingValues()` | `disable_editing_keys()`, `disable_editing_values()` | Prevents editing existing keys or values. |
| `Reorderable()` | `reorderable()` | Lets users drag rows to reorder them. |

```go
larakit.KeyValue("headers", "HTTP Headers").KeyLabel("Header").ValueLabel("Value").AddLabel("Add header").Reorderable(),
```

```rust
key_value("headers", "HTTP Headers", |p: &Post| p.headers.clone())
    .key_label("Header")
    .value_label("Value")
    .add_label("Add header")
    .reorderable(),
```

## Repeater

`Repeater` edits a list of structured items, each composed of subfields. By default items render as stacked cards; `.Table()` renders them as a compact table.

| Go | Rust | What it does |
| --- | --- | --- |
| `Table()` | `table()` | Displays items in a compact table instead of stacked cards. |
| `ItemLabel(fieldKey)` | `item_label(fieldKey)` | Uses a subfield value as the header of each card row. |
| `Collapsible()`, `Collapsed()` | `collapsible()`, `collapsed()` | Lets users collapse card rows, or starts them collapsed. |
| `Cloneable()` | `cloneable()` | Lets users duplicate an existing item. |
| `Reorderable()` | `reorderable()` | Lets users drag items to reorder them. |
| `AddLabel(s)` | `add_label(s)` | Customizes the add button label. |
| `MinItems(n)`, `MaxItems(n)` | `min_items(n)`, `max_items(n)` | Minimum or maximum number of items. |

```go
larakit.Repeater("links", "Links",
	larakit.TextInput("label", "Label").Required(),
	larakit.TextInput("url", "URL").URL().Required(),
).Table().Reorderable().Cloneable().AddLabel("Add link").MinItems(1).MaxItems(10),
```

```rust
repeater(
    "links",
    "Links",
    [
        text_input("label", "Label", nothing).required(),
        text_input("url", "URL", nothing).url().required(),
    ],
    |p: &Post| p.links.clone(),
)
.table()
.reorderable()
.cloneable()
.add_label("Add link")
.min_items(1)
.max_items(10),
```

A repeater cannot contain a nested repeater or a `FileUpload` field.

## Slider and one-time code

`Slider` picks a number (or a two-element `[min, max]` range with `Range()`) along a track. `OneTimeCode` renders character boxes for verification codes.

| Go | Rust | What it does |
| --- | --- | --- |
| `Range()` | `range()` | Turns a `Slider` into a two-thumb range selector. |
| `Marks()` | `marks()` | Shows tick marks along a `Slider`. |
| `Tone(color)` | `tone(color)` | Accent color of a `Slider` track (any of the 12 colors). |
| `Length(n)` | `length(n)` | Number of boxes in `OneTimeCode` (from 2 to 12). |
| `Numeric()` | `numeric()` | Sends a number on `TextInput`, or restricts `OneTimeCode` to digits. |
| `SubmitOnCompletion()` | `submit_on_completion()` | Submits the form as soon as all `OneTimeCode` boxes are filled. |

```go
larakit.Slider("budget", "Budget").Range().Min(100).Max(5000).Step(100).Marks().Tone("primary"),
larakit.OneTimeCode("otp", "Verification code").Length(6).Numeric().SubmitOnCompletion(),
```

```rust
slider("budget", "Budget", |p: &Post| p.budget.clone())
    .range()
    .min(100)
    .max(5000)
    .step(100)
    .marks()
    .tone("primary"),
one_time_code("otp", "Verification code", nothing)
    .length(6)
    .numeric()
    .submit_on_completion(),
```

## Dates and times

The pickers show a calendar and send text in a fixed form, so your input can read it.

| Go | Rust | Sends | Notes |
| --- | --- | --- | --- |
| `DatePicker` | `date_picker` | `2026-01-31` | In Go, the column is a `time.Time`, a `date.Date` or text. |
| `DateTimePicker` | `date_time_picker` | `2026-01-31T12:00:00Z` | Shown in the visitor's time zone, sent in UTC. |
| `TimePicker` | `time_picker` | `12:00`, or `12:00:30` with seconds | |

`Seconds()` (`seconds()` in Rust) lets users choose the seconds of a time. `Min` and `Max` limit the days or times
users can choose, in the same form as the value.

```go
larakit.DateTimePicker("published_at", "Published at").Hint("Your time"),
larakit.DatePicker("starts_on", "Starts on").Min("2026-01-01"),
```

```rust
date_time_picker("published_at", "Published at", |p: &Post| {
    p.published_at.map(|t| t.to_string())
})
.hint("Your time"),
date_picker("starts_on", "Starts on", |p: &Post| p.starts_on.map(|d| d.to_string()))
    .min("2026-01-01"),
```

In Rust, the read closure gives the value as text in the same form, as `to_string()` does for `Timestamp` and
`civil::Date`. In Go, Larakit writes a `time.Time` in the right form by itself.

## Hidden field

A hidden field sends a value that nobody sees, such as where a record came from. A visitor can still change it with
their browser's tools, so your rules must check it like any other value. To keep a value that nobody may change, use
[`Hidden` or `Disabled`](forms.md#fields-for-one-form-only) instead: then the server keeps the value.

```go
larakit.HiddenField("source").Default("admin"),
```

```rust
hidden_field("source", |p: &Post| p.source.clone()).default_value("admin"),
```

## Custom field

A custom field edits a value with a component that a plugin brings, such as a star rating. `kind` is the plugin's name
and the component's name, as `plugin/name`. `Props` (`props` in Rust) passes settings to the component.

```go
larakit.CustomField("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
```

```rust
custom_field("stars/stars", "rating", "Rating", |p: &Post| p.rating.clone())
    .props(serde_json::json!({ "max": 5 })),
```

The panel refuses to start if no installed plugin has that field. See [plugins](../plugins.md).

## Options of every field

These options work on every kind of field, unless the table says otherwise.

| Go | Rust | What it does |
| --- | --- | --- |
| `Required()` | `required()` | Marks the field as required. Your rules must still check it. |
| `Default(v)` | `default_value(v)` | What a new record starts with: a list for a field with several values, true or false for a checkbox. |
| `Placeholder(text)` | `placeholder(text)` | Text shown while the field is empty. For a select, it is the text when nothing is chosen. |
| `Helper(text)` | `helper(text)` | Small text below the field. |
| `Hint(text)` | `hint(text)` | Small text at the end of the label's line. |
| `Prefix(text)` | `prefix(text)` | Text in front of what users type, such as `https://`. It is not part of the value. |
| `Suffix(text)` | `suffix(text)` | Text behind what users type, such as `EUR`. It is not part of the value. |
| `Min(v)`, `Max(v)` | `min(v)`, `max(v)` | Limit a number, date or time in the browser. |
| `Step(v)` | `step(v)` | The step of a number, such as `0.01`. |
| `MinLength(n)`, `MaxLength(n)` | `min_length(n)`, `max_length(n)` | Limit the length of a text in the browser. |
| `ReadOnly()` | `read_only()` | Shows the text without letting users type. It is not a permission. |
| `Disabled()` | `disabled()` | Shows the field, but nobody can change it. The server keeps its value. |
| `Autofocus()` | `autofocus()` | Puts the cursor in this field when the form opens. |
| `Autocomplete(kind)` | `autocomplete(kind)` | The browser's autocomplete, such as `email`, `name` or `off`. |
| `Autocapitalize(kind)` | `autocapitalize(kind)` | The phone keyboard's capitals, such as `words`. |
| `InputMode(mode)` | `input_mode(mode)` | The phone keyboard, such as `decimal` or `numeric`. |
| `HiddenLabel()` | `hidden_label()` | Hides the label, but not from screen readers. |
| `InlineLabel()` | `inline_label()` | Puts the label in front of the field instead of above it. |
| `Span(n)` | `span(n)` | How many columns of the form the field takes. |
| `SpanFull()` | `span_full()` | Makes the field as wide as the form. |
| `AllowSee(f)` | `allow_see(f)` | Decides for each request who sees the field. Others can't read or change its value. |
| `AllowChange(f)` | `allow_change(f)` | Decides for each request who may change the field. For others it is disabled. |
| `Props(map)` | `props(json)` | Settings for the component of a custom field. |

The options that show or hide a field, or make it required or disabled, depending on another field or on the form,
are on the [forms](forms.md#conditional-fields) page: `VisibleWhen`, `HiddenWhen`, `RequiredWhen`, `DisabledWhen`,
`HiddenOn`, `VisibleOn`, `Hidden` and `DisabledOn`.

The options of the browser, such as `Required`, `MaxLength`, `Min` and `Max`, help people fill in the form. Anyone can
send a request without them, so put every check that matters in your rules too.

## Which option fits which field

Larakit checks the fields when the panel starts, and refuses an option that a field can't use, with a message that
names the field. These are the rules:

- Only a text input can have a type (`Email`, `Numeric`, `Password`, `Color` and the others), a mask or a copy button.
- `Revealable` needs `Password`. A password can't be copyable or have a default.
- Only `Textarea` has `Autosize`; only `Textarea` and `CodeEditor` have `Rows`.
- `Span` and `Columns` are from 1 to 12.
- The 12 supported tones are `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` and `cyan`.
- Two fields of one form can't have the same key.

The rules for selects and their options are on the [selects and relations](selects-and-relations.md) page.
