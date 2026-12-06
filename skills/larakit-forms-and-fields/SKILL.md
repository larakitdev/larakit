---
name: larakit-forms-and-fields
description: Complete reference for all 21 Larakit form fields (TextInput, Select/SelectFrom/SelectMany/SelectSearch, RichEditor, MarkdownEditor, CodeEditor, TagsInput, KeyValue, Repeater, Slider, OneTimeCode, FileUpload, etc.), all 6 layout groups, conditional rules, and Rust form_with_request.
---

# Larakit Forms & Fields

## 1. Wiring a Form to a Resource

### Go (`Resource.Form[In]`)
```go
posts.
	FormColumns(2).
	FormWidth("lg").
	Form(func(in PostInput, m *models.Post) {
		m.Title = in.Title
		m.Status = in.Status
		m.Tags = larakit.Related[models.Tag](in.Tags)
	},
		larakit.TextInput("title", "Title").Required().SpanFull(),
		larakit.Select("status", "Status", "draft", "published").Default("draft"),
	)
```

### Rust (`Resource::form` & `Resource::form_with_request`)
Use `items![...]` when mixing fields and layout groups (`section`, `tabs`, `grid`, etc.), or a plain `[...]` array for flat fields. Use `form_with_request` when `create` or `update` needs `&Request` (e.g. for `larakit::user_id(req)` or `larakit::tenant_id(req)`):

```rust
use larakit::{items, section, text_input, select};

posts
    .form_columns(2)
    .form_width("lg")
    .form_with_request(
        items![
            section("Post", [
                text_input("title", "Title", |p: &Post| p.title.clone()).required().span_full(),
                select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
                    .default_value("draft"),
            ])
        ],
        |req, input: PostInput| async move {
            let uid = larakit::user_id(req).unwrap_or("0").parse().unwrap_or(0);
            create!(Post { user_id: uid, title: input.title, status: input.status }).await
        },
        |_req, mut post: Post, input: PostInput| async move {
            update!(post { title: input.title, status: input.status }).await?;
            Ok(post)
        },
    )
```

---

## 2. All 21 Field Types

| Field Type | Go Constructor | Rust Constructor | Key Modifiers |
|---|---|---|---|
| `text` | `TextInput(k, l)` | `text_input(k, l, r)` | `Email`, `Tel`, `URL`, `Search`, `Numeric`, `Integer`, `Color`, `Password`, `Revealable`, `Copyable`, `Mask`, `Datalist`, `Prefix`, `Suffix`, `Min`, `Max`, `Step`, `MinLength`, `MaxLength`, `Autocomplete`, `Autocapitalize`, `InputMode` |
| `textarea` | `Textarea(k, l)` | `textarea(k, l, r)` | `Rows(n)`, `Autosize()`, `MinLength`, `MaxLength` |
| `select` | `Select(k, l, opts...)` | `select(k, l, opts, r)` | `Choices`, `Searchable`, `Multiple`, `MaxItems`, `Clearable`, `Native`, `AsCheckboxes` |
| `select` (remote) | `SelectSearch`, `SelectFrom`, `SelectMany` | `select_search`, `select_from`, `select_many` | `Creating` + `AllowCreating`, `Multiple`, `MaxItems`, `Clearable` |
| `radio` | `Radio(k, l, opts...)` | `radio(k, l, opts, r)` | `Choices`, `Inline`, `Columns`, `Boolean`/`yes_no` |
| `checkbox` | `Checkbox(k, l)` | `checkbox(k, l, r)` | `LabelAbove`, `Default`/`default_value` |
| `checkboxes` | `CheckboxList(k, l, opts...)` | `checkbox_list(k, l, opts, r)` | `SelectAll`, `Columns`, `Searchable`, `Choices`, `ConfirmChanges` (Rust `confirm_changes`); choices with `Group` show grouped boxes |
| `toggle` | `Toggle(k, l)` | `toggle(k, l, r)` | `OnColor`, `OffColor`, `LabelAbove` |
| `buttons` | `ToggleButtons(k, l, opts...)` | `toggle_buttons(k, l, opts, r)` | `FullWidth`, `Grouped`, `Solid`/`Soft`/`Outline`, `Size`, `Colors`, `Boolean`/`yes_no`, `Choice.Icon` |
| `date` | `DatePicker(k, l)` | `date_picker(k, l, r)` | `Min`, `Max` (format `YYYY-MM-DD`) |
| `datetime` | `DateTimePicker(k, l)` | `date_time_picker(k, l, r)` | `Min`, `Max` (UTC RFC3339, localized in browser) |
| `time` | `TimePicker(k, l)` | `time_picker(k, l, r)` | `Seconds`, `Min`, `Max` |
| `file` | `FileUpload(k, l)` | `file_upload(k, l, r)` | `Image`, `Directory`, `Disk`, `Accept`, `MaxSize` (KB), `Multiple`, `MaxItems`, `KeepFiles` |
| `rich` | `RichEditor(k, l)` | `rich_editor(k, l, r)` | `Toolbar(...)`, `MinHeight(px)`, `MaxHeight(px)` |
| `markdown` | `MarkdownEditor(k, l)` | `markdown_editor(k, l, r)` | `MinHeight(px)`, `MaxHeight(px)` |
| `code` | `CodeEditor(k, l)` | `code_editor(k, l, r)` | `Language("go")`, `Wrap()`, `Rows(n)` |
| `tags` | `TagsInput(k, l)` | `tags_input(k, l, r)` | `Separator(",")`, `Suggestions(...)`, `MinItems(n)`, `MaxItems(n)`, `Tone(color)` |
| `keyvalue` | `KeyValue(k, l)` | `key_value(k, l, r)` | `KeyLabel`, `ValueLabel`, `KeyPlaceholder`, `ValuePlaceholder`, `AddLabel`, `DisableEditingKeys`, `DisableEditingValues`, `Reorderable` |
| `repeater` | `Repeater(k, l, fields...)` | `repeater(k, l, fields, r)` | `Table()`, `Collapsible()`, `Collapsed()`, `Cloneable()`, `Reorderable()`, `ItemLabel(key)`, `MinItems(n)`, `MaxItems(n)`, `AddLabel(s)`, `Columns(n)` (no nested repeaters or files) |
| `slider` | `Slider(k, l)` | `slider(k, l, r)` | `Min`, `Max`, `Step`, `Range()`, `Marks()`, `Tone(color)` |
| `otp` | `OneTimeCode(k, l)` | `one_time_code(k, l, r)` | `Length(2..12)`, `Numeric()`, `SubmitOnCompletion()` |
| `hidden` | `HiddenField(k)` | `hidden_field(k, r)` | Server-validated via input struct |
| plugin | `CustomField("stars/stars", k, l)` | `custom_field("stars/stars", k, l, r)` | `Props(map)` / `.props(json!(...))`; kind is `plugin/name`, a field the plugin's `larakit.json` lists (`fields`); the panel refuses to start otherwise |

### Common Field Modifiers
- Labels & Help: `.Required()`, `.Helper(...)`, `.Hint(...)`, `.Placeholder(...)`, `.HiddenLabel()`, `.InlineLabel()`, `.LabelAbove()`, `.Autofocus()`, `.ReadOnly()`, `.Default(...)` (`.default_value(...)`), `.Span(n)`, `.SpanFull()`.

### Select Relations & Inline Option Creation (`SelectFrom` / `SelectMany` / `Creating`)

```go
// Go
larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).
	Creating(func(ctx context.Context, in AuthorInput) (larakit.Choice, error) {
		u := models.User{Name: in.Name}
		if err := model.Create(ctx, &u); err != nil {
			return larakit.Choice{}, err
		}
		return larakit.Choice{Value: u.ID, Label: u.Name}, nil
	}, larakit.TextInput("name", "Name").Required())

larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil).AsCheckboxes()
```

```rust
// Rust
select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
    .creating([text_input("name", "Name", nothing).required()], |in_: AuthorInput| async move {
        let u = create!(User { name: in_.name }).await?;
        Ok(Choice::new(u.id, u.name))
    })

select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
    p.tags.iter().map(|t| t.id).collect()
}).as_checkboxes()
```

### Repeater (Card & Table Modes)

```go
// Go
larakit.Repeater("items", "Line Items",
	larakit.TextInput("sku", "SKU").Required(),
	larakit.TextInput("qty", "Qty").Integer().Default(1),
).Table().Reorderable().Cloneable().MinItems(1).MaxItems(10).AddLabel("Add line")
```

```rust
// Rust
repeater("items", "Line Items", [
    text_input("sku", "SKU", nothing).required(),
    text_input("qty", "Qty", nothing).integer().default_value(1),
], |o: &Order| o.items.clone())
    .table()
    .reorderable()
    .cloneable()
    .min_items(1)
    .max_items(10)
    .add_label("Add line")
```

---

## 3. Layout Groups

Available in both Go and Rust (`Form` and `Infolist` share `Section`, `Fieldset`, `Grid`, `Tabs`/`Tab`, `Callout`; `Wizard`/`Step` is forms-only):

| Group | Go | Rust | Modifiers |
|---|---|---|---|
| `Section` | `larakit.Section(heading, items...)` | `section(heading, items)` | `Description`, `Icon`, `Columns`, `Span`, `SpanFull`, `Collapsible`, `Collapsed`, `Aside`, `Compact`, `VisibleWhen`, `HiddenWhen` |
| `Fieldset` | `larakit.Fieldset(label, items...)` | `fieldset(label, items)` | `Columns`, `Span`, `SpanFull`, `VisibleWhen`, `HiddenWhen` |
| `Grid` | `larakit.Grid(cols, items...)` | `grid(cols, items)` | `Span`, `SpanFull`, `VisibleWhen`, `HiddenWhen` |
| `Tabs` / `Tab` | `larakit.Tabs(larakit.Tab(label, items...)...)` | `tabs([tab(label, items)...])` | `Tab`: `Icon`, `Badge`, `BadgeColor`, `Columns`, `VisibleWhen`, `HiddenWhen` |
| `Callout` | `larakit.Callout(heading)` | `callout(heading)` | `Description`, `Icon`, `Color`, `Span`, `SpanFull`, `VisibleWhen`, `HiddenWhen` |
| `Wizard` / `Step` | `larakit.Wizard(larakit.Step(heading, items...)...)` | `wizard([step(heading, items)...])` | `Wizard`: `Skippable`; `Step`: `Description`, `Icon`, `Badge`, `BadgeColor`, `Columns` |

---

## 4. Conditional Rules & Server-Side Field Guards

- **Browser-reactive conditions** (UI UX only — always validate on server too):
  - Go: `.VisibleWhen("type", "article")`, `.HiddenWhen("type", "note")`, `.RequiredWhen("status", "published")`, `.DisabledWhen("locked", "true")` (omit values to check "any non-empty value").
  - Rust: `.visible_when("type", "article")`, `.hidden_when("type", ["note", "draft"])`, `.required_when("status", FILLED)`, `.disabled_when("locked", "true")`.
- **Form mode & server-enforced guards:**
  - `.HiddenOn(larakit.Create)` / `.hidden_on(CREATE)`, `.VisibleOn(larakit.Edit)` / `.visible_on(EDIT)`, `.Hidden()` / `.hidden()`.
  - `.DisabledOn(larakit.Edit)` / `.disabled_on(EDIT)`, `.Disabled()` / `.disabled()`.
  - `.AllowSee(fn)` / `.allow_see(fn)` and `.AllowChange(fn)` / `.allow_change(fn)` — **server-enforced** via `guard` so forbidden/disabled fields cannot be tampered with in JSON payloads.

---

## 5. Where Forms Open, Saving, and Your Own Components

- **Addresses (0.5, real Inertia pages):** `/admin/posts/create` (new), `/admin/posts/7/edit` (edit), `/admin/posts/7` (view, or the form when the screen has no view). The browser's Back button closes the form; addresses can be shared.
- **Where it is drawn** is a panel setting: Go `Layout: larakit.Layout{Form: "drawer"}`, Rust `.layout(Layout { form: "drawer".into(), ..Layout::default() })`; `dialog` (default), `drawer`, `page`. Relation manager forms always open in a dialog.
- Built in, no code: "Create & create another"; unsaved-changes prompt; edit conflicts (the form keeps the version it showed, the save is checked inside a row lock, and fields both people changed are marked with "Use theirs"); a session that ends while typing keeps the form and links to the sign-in page; an old CSRF token is renewed and the form sent again.
- **Your own component** for one field or group: Go `.Component("posts/Title").Props(map[string]any{"max": 40})`, Rust `.component("posts/Title").props(json!({"max": 40}))` — a `.tsx` file under `resources/js/larakit/components/` (path without `.tsx`). A field's component gets `FieldInputProps` (only the input; Larakit keeps label, helper and error), a group's `SectionProps`; your props arrive as `data`. To change every form, replace the layout parts `form`, `field`, `section`, `tabs`, `modal` or `button` (see `larakit-hooks-and-overrides`). Validation and guards stay on the server.

