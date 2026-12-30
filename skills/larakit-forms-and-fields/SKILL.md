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
		larakit.TextInput("title").Required().SpanFull(),
		larakit.Select("status").Choices(
			larakit.Choice{Value: "draft", Label: "Draft"},
			larakit.Choice{Value: "published", Label: "Published"},
		).Default("draft"),
	)

// fill may be nil: Larakit copies each field of In to the model's field of the same name.
categories.Form[models.CategoryInput](nil,
	larakit.TextInput("name").Required(),
	larakit.TextInput("slug").Required(),
)
```

**Go `fill` is optional** (`Form[In](nil, items...)`). After validation, on create and edit, each exported field of `In`
is copied to the model's top-level field whose column (`db` tag or snake_case Go name, as column keys resolve) is the
`In` field's `json` name (or, untagged, the column its Go name makes); untagged embedded structs of `In` are walked.
Types: assignable (same type), `T` → `*T` (a new pointer), or `*T` → `T` (`nil` copies the zero value). `Panel.Check`
fails, saying to write `fill`, for a field with no model field of the same name and type
(`larakit: posts: PostInput.Password has no field of the same name and type in Post; write fill to copy it`), a
`SelectMany` field or a model field with a `model:"..."` tag (relationship: `...is for a relationship, which is not
copied by itself; write fill to set it (with larakit.Related)`), and a `.Password()` field (`...is a password, which is
not copied by itself; write fill to hash it`). The roles field is skipped. Write `fill` for relations, hashing and
derived values. Page forms (`NewPageForm`) always take `save`.

**`larakit:doctor` checks a Go `fill`**: it calls it once with every field of `In` set non-zero and a zero model, and
warns for each `In` field whose same-named model field stays zero
(`larakit: posts: fill never copies PostInput.Slug to Post.Slug`); a panic is a warning too
(`larakit: posts: fill couldn't be checked: it panicked when every field of PostInput was set: ...`). Warnings don't
change the exit code. So `fill` must have no side effects. Rust has no such check (`create!` names every column).

### Rust (`Resource::form` & `Resource::form_with_request`)
Use `items![...]` when mixing fields and layout groups (`section`, `tabs`, `grid`, etc.), or a plain `[...]` array for flat fields. Use `form_with_request` when `create` or `update` needs `&Request` (e.g. for `larakit::user_id(req)` or `larakit::tenant_id(req)`):

```rust
use larakit::{Choice, Select, TextInput, items, section};

posts
    .form_columns(2)
    .form_width("lg")
    .form_with_request(
        items![
            section("Post", [
                TextInput::make(Post::title).required().span_full(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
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

**The input must take every field.** `Panel.Check` / `panel.check()` fails when `In` has no field for a form field's key
(resource forms and page forms), because what is typed in it would never be saved. Go matches the `json` tag, or the Go
name when there is none (`Title string` takes `"Title"`, not `"title"`); Rust matches the serde name (after `rename` /
`rename_all`; an input with `#[serde(flatten)]` is not checked). Fields disabled on both forms (`Disabled()` /
`.disabled()`) and the roles field are skipped.

---

## 2. All 21 Field Types

| Field Type | Go Constructor | Rust Constructor | Key Modifiers |
|---|---|---|---|
| `text` | `TextInput(k)` | `TextInput::make(col)` | `Email`, `Tel`, `URL`, `Search`, `Numeric`, `Integer`, `Color`, `Password`, `Revealable`, `Copyable`, `Mask`, `Datalist`, `Prefix`, `Suffix`, `Min`, `Max`, `Step`, `MinLength`, `MaxLength`, `Autocomplete`, `Autocapitalize`, `InputMode` |
| `textarea` | `Textarea(k)` | `Textarea::make(col)` | `Rows(n)`, `Autosize()`, `MinLength`, `MaxLength` |
| `select` | `Select(k)` | `Select::make(col)` | `Choices`, `Searchable`, `Multiple`, `MaxItems`, `Clearable`, `Native`, `AsCheckboxes` |
| `select` (remote) | `SelectSearch`, `SelectFrom`, `SelectMany` | `SelectSearch::make(col, search, find)`, `SelectFrom::make(col, Model::query, Model::name)`, `SelectMany::computed(k, Model::query, Model::name, r)` | `Creating` + `AllowCreating`, `Multiple`, `MaxItems`, `Clearable` |
| `radio` | `Radio(k)` | `Radio::make(col)` | `Choices`, `Inline`, `Columns`, `Boolean`/`yes_no` |
| `checkbox` | `Checkbox(k)` | `Checkbox::make(col)` | `LabelAbove`, `Default`/`default_value` |
| `checkboxes` | `CheckboxList(k)` | `CheckboxList::make(col)` | `SelectAll`, `Columns`, `Searchable`, `Choices`, `ConfirmChanges` (Rust `confirm_changes`); choices with `Group` show grouped boxes |
| `toggle` | `Toggle(k)` | `Toggle::make(col)` | `OnColor`, `OffColor`, `LabelAbove` |
| `buttons` | `ToggleButtons(k)` | `ToggleButtons::make(col)` | `FullWidth`, `Grouped`, `Solid`/`Soft`/`Outline`, `Size`, `Colors`, `Boolean`/`yes_no`, `Choice.Icon` |
| `date` | `DatePicker(k)` | `DatePicker::make(col)` | `Min`, `Max` (format `YYYY-MM-DD`) |
| `datetime` | `DateTimePicker(k)` | `DateTimePicker::make(col)` | `Min`, `Max` (UTC RFC3339, localized in browser) |
| `time` | `TimePicker(k)` | `TimePicker::make(col)` | `Seconds`, `Min`, `Max` |
| `file` | `FileUpload(k)` | `FileUpload::make(col)` | `Image`, `Directory`, `Disk`, `Accept`, `MaxSize` (KB), `Multiple`, `MaxItems`, `KeepFiles` |
| `rich` | `RichEditor(k)` | `RichEditor::make(col)` | `Toolbar(...)`, `MinHeight(px)`, `MaxHeight(px)` |
| `markdown` | `MarkdownEditor(k)` | `MarkdownEditor::make(col)` | `MinHeight(px)`, `MaxHeight(px)` |
| `code` | `CodeEditor(k)` | `CodeEditor::make(col)` | `Language("go")`, `Wrap()`, `Rows(n)` |
| `tags` | `TagsInput(k)` | `TagsInput::make(col)` | `Separator(",")`, `Suggestions(...)`, `MinItems(n)`, `MaxItems(n)`, `Tone(color)` |
| `keyvalue` | `KeyValue(k)` | `KeyValue::make(col)` | `KeyLabel`, `ValueLabel`, `KeyPlaceholder`, `ValuePlaceholder`, `AddLabel`, `DisableEditingKeys`, `DisableEditingValues`, `Reorderable` |
| `repeater` | `Repeater(k, "", fields...)` | `Repeater::make(col, [fields])` | `Table()`, `Collapsible()`, `Collapsed()`, `Cloneable()`, `Reorderable()`, `ItemLabel(key)`, `MinItems(n)`, `MaxItems(n)`, `AddLabel(s)`, `Columns(n)` (no nested repeaters or files) |
| `slider` | `Slider(k)` | `Slider::make(col)` | `Min`, `Max`, `Step`, `Range()`, `Marks()`, `Tone(color)` |
| `otp` | `OneTimeCode(k)` | `OneTimeCode::make(col)` | `Length(2..12)`, `Numeric()`, `SubmitOnCompletion()` |
| `hidden` | `HiddenField(k)` | `HiddenField::make(col)` | Server-validated via input struct |
| plugin | `CustomField("stars/stars", k)` | `CustomField::make("stars/stars", col)` | `Props(map)` / `.props(json!(...))`; kind is `plugin/name`, a field the plugin's `larakit.json` lists (`fields`); the panel refuses to start otherwise |

**Go labels.** A field is made from its key alone, and its label from the key (`published_at` is "Published at"), translated
through the panel's text `labels.<key>`. `.Label("...")` replaces it and is shown as written; the label is in `Field.Text`.
`Repeater`, `SelectFrom`, `SelectMany` and `SelectSearch` take a label before their other arguments, where `""` means
"made from the key". Give `Select`, `Radio`, `ToggleButtons` and `CheckboxList` their options with
`.Choices(larakit.Choice{Value: "draft", Label: "Draft"})`. Texts after the key are the deprecated form, gone in 0.7.0:
the first is the label, so never write `Select("status", "draft", "published")`.
A `SelectFrom` or `SelectSearch` in a `Repeater`'s rows (`larakit.SelectFrom[models.Product]("product_id", "", "name", nil)`) asks the server at `options/{repeater}/{field}` (`GET|POST {p}/api/{resource}/options/{repeater}/{field}`, also under a relation manager), and `Creating` adds an option there. Who may ask follows the repeater field. Someone who only views gets the labels of the row values. Forms of actions and pages refuse a remote or creating select, and a hidden field, in a row at start-up. Do not put a `SelectMany` there.

**Rust constructors.** Every type has `make(Post::title)` (a column of the model: key, label and value come from it),
`keyed("title")` (gives `Field<()>`, for page forms, action forms, repeater rows and `creating` fields) and
`computed("title", |p: &Post| ...)` (a value no single column holds). `SelectFrom::keyed(key, query, name)` and `SelectSearch::keyed(key, search, find)` (both `Field<()>`) are for a
repeater's rows in a resource's form. The row's select asks `GET|POST {p}/api/{resource}/options/{repeater}/{field}`
(also under a relation manager), and `.creating(...)` adds an option there. Who may ask follows the repeater field.
Someone who only views gets the labels of the row values. Forms of actions and pages refuse a remote or creating
select, and a hidden field, in a row at start-up. Every form refuses a `SelectMany` in a row: "larakit: field
{repeater}.{sub} in a repeater's row can't choose from a relationship". `SelectMany` has only `computed`. `Toggle` and `Checkbox` take a `bool`
or `Option<bool>` column. A password is `TextInput::password(User::password)`, whose value is never read. Roles are
`RolesField::make()`. Pickers write a `Timestamp` column in the right form. Options go through
`.choices([Choice::new("draft", "Draft")])`. The label is made and translated as in Go; `.label("...")` replaces it. The
functions `text_input(k, l, r)` and so on are deprecated and go in 0.7.0.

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
	}, larakit.TextInput("name").Required())

larakit.SelectMany[models.Tag]("tags", "", "name", nil).AsCheckboxes()
```

```rust
// Rust
SelectFrom::make(Post::user_id, User::query, User::name)
    .label("Author")
    .creating([TextInput::keyed("name").required()], |in_: AuthorInput| async move {
        let u = create!(User { name: in_.name }).await?;
        Ok(Choice::new(u.id, u.name))
    })

SelectMany::computed("tags", Tag::query, Tag::name, |p: &Post| {
    p.tags.iter().map(|t| t.id).collect()
}).as_checkboxes()
```

- **A new option whose value is taken (0.6.7):** with `SelectFrom`/`SelectMany`, also in a repeater's row and under a relation manager, a value that a unique index of the option model's table has already is a 422 under the field of the `Creating`/`.creating` form whose key is the column ("This value is already in use."), above its fields when it has none. Return the database error as it is; no rule is needed. `SelectSearch` knows no table, so there it is a 500 unless the small form's input has a unique rule. An error the save function gives a 4xx status of its own stays.

### Only the Choices Are Accepted (0.6.6)
The server refuses, with a 422 "This is not one of the options." on the field (`items.1.status` in a repeater's row), a value of a `select`, `radio`, `buttons` or `checkboxes` field that is not one of its choices, or is a disabled one. For `SelectFrom`/`SelectMany` it must be a record of the field's query; for `SelectSearch` one that `find` gives back (asked once per field, for all rows). This holds in resource forms, repeater rows, action forms, page forms and `Creating` forms. The value the record or page already has is always accepted, and so is nothing chosen.
- No `rule.In` / `one_of` / `exists` rule is needed for the choices. Rules still say what is required and how many (`MaxItems`/`max_items` is not checked by the server).
- Opt out with `.AnyValue()` (Go) / `.any_value()` (Rust) when a field may save other values, and check the value in the input's rules.

### Repeater (Card & Table Modes)

```go
// Go
larakit.Repeater("items", "Line Items",
	larakit.TextInput("sku").Label("SKU").Required(),
	larakit.TextInput("qty").Integer().Default(1),
).Table().Reorderable().Cloneable().MinItems(1).MaxItems(10).AddLabel("Add line")
```

```rust
// Rust
Repeater::make(Order::items, [
    TextInput::keyed("sku").label("SKU").required(),
    TextInput::keyed("qty").integer().default_value(1),
])
.label("Line Items")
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

- **Duplicates:** a value that a unique index of the resource's table has already is a 422 under the field whose key is the column ("This value is already in use."), above the form when no such field is shown. No rule is needed; a unique rule still answers earlier, together with the other errors.
- **Browser-reactive conditions** (UI UX only — always validate on server too):
  - Go: `.VisibleWhen("type", "article")`, `.HiddenWhen("type", "note")`, `.RequiredWhen("status", "published")`, `.DisabledWhen("locked", "true")` (omit values to check "any non-empty value").
  - Rust: `.visible_when("type", "article")`, `.hidden_when("type", ["note", "draft"])`, `.required_when("status", FILLED)`, `.disabled_when("locked", "true")`.
- **Form mode & server-enforced guards:**
  - `.HiddenOn(larakit.Create)` / `.hidden_on(CREATE)`, `.VisibleOn(larakit.Edit)` / `.visible_on(EDIT)`, `.Hidden()` / `.hidden()`.
  - `.DisabledOn(larakit.Edit)` / `.disabled_on(EDIT)`, `.Disabled()` / `.disabled()`.
  - `.AllowSee(fn)` / `.allow_see(fn)` and `.AllowChange(fn)` / `.allow_change(fn)` — **server-enforced** via `guard` so forbidden/disabled fields cannot be tampered with in JSON payloads.
  - None of `AllowSee`, `AllowChange`, `Hidden`, `HiddenOn`, `VisibleOn`, `Disabled`, `DisabledOn` (Rust the same in snake case) goes on a field **inside a `Repeater`'s row**, nor does a password in a resource's or a page's form: rows are read and saved whole, so the panel refuses to start (`larakit: field items.cost in a repeater's row can't have AllowSee, ...`). Put the rule on the repeater, and keep what a visitor may not see out of the rows, since a row's undeclared keys are sent too.

---

## 5. Where Forms Open, Saving, and Your Own Components

- **Addresses (0.5, real Inertia pages):** `/admin/posts/create` (new), `/admin/posts/7/edit` (edit), `/admin/posts/7` (view, or the form when the screen has no view). The browser's Back button closes the form; addresses can be shared.
- **Where it is drawn** is a panel setting: Go `Layout: larakit.Layout{Form: "drawer"}`, Rust `.layout(Layout { form: "drawer".into(), ..Layout::default() })`; `dialog` (default), `drawer`, `page`. Relation manager forms always open in a dialog.
- Built in, no code: "Create & create another"; unsaved-changes prompt; edit conflicts (the form keeps the version it showed, the save is checked inside a row lock, and fields both people changed are marked with "Use theirs"); a session that ends while typing keeps the form and links to the sign-in page; an old CSRF token is renewed and the form sent again.
- **Your own component** for one field or group: Go `.Component("posts/Title").Props(map[string]any{"max": 40})`, Rust `.component("posts/Title").props(json!({"max": 40}))` — a `.tsx` file under `resources/js/larakit/components/` (path without `.tsx`). A field's component gets `FieldInputProps` (only the input; Larakit keeps label, helper and error), a group's `SectionProps`; your props arrive as `data`. To change every form, replace the layout parts `form`, `field`, `section`, `tabs`, `modal` or `button` (see `larakit-hooks-and-overrides`). Validation and guards stay on the server.

