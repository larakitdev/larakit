---
title: Layout
description: Sections, tabs, grids, callouts and wizards.
---

# Layout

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
only, such as `[TextInput::make(...), Textarea::make(...)]`, works too.
<!-- /rust -->

The posts form of [A form](overview.md#a-form), in two tabs with a notice on top. These lines replace the fields in `posts`:

```go fragment
larakit.Callout("Check before publishing").
	Description("A published post is on the home page at once.").
	Icon("warning").Color("warning"),
larakit.Tabs(
	larakit.Tab("Post",
		larakit.TextInput("title").Required(),
		larakit.Textarea("body").Autosize(),
	).Icon("file"),
	larakit.Tab("Publishing",
		larakit.Select("status").Choices(
			larakit.Choice{Value: "draft", Label: "Draft"},
			larakit.Choice{Value: "published", Label: "Published"},
		).Default("draft"),
		larakit.DateTimePicker("published_at"),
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
            TextInput::make(Post::title).required(),
            Textarea::make(Post::body).autosize(),
        ])
        .icon("file"),
        tab("Publishing", items![
            Select::make(Post::status)
                .choices([
                    Choice::new("draft", "Draft"),
                    Choice::new("published", "Published"),
                ])
                .default_value("draft"),
            DateTimePicker::make(Post::published_at),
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
	larakit.Step("Details", larakit.TextInput("title").Required()).Icon("file"),
	larakit.Step("Schedule", larakit.DateTimePicker("published_at")),
).Skippable(),
```

```rust fragment
items![wizard([
    step("Details", [TextInput::make(Post::title).required()])
        .icon("file"),
    step("Schedule", [DateTimePicker::make(Post::published_at)]),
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
| `VisibleWhen(field, values...)` | Shows the group only while a field has one of the values. See [conditional fields](conditional-fields.md). |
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
| `visible_when(field, values)` | Shows the group only while a field has one of the values. See [conditional fields](conditional-fields.md). |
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
