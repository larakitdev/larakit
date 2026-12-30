---
title: Checkboxes, toggles and radios
description: Yes or no, one of a few choices, or several of them.
---

# Checkboxes, toggles and radios

## Checkbox and toggle

Both edit a true or false value. A toggle is a switch.

<!-- go -->
| Method | What it does |
| --- | --- |
| `LabelAbove()` | Puts the label above the checkbox or toggle instead of next to it. |
| `OnColor(tone)` | The color of a toggle that is on. |
| `OffColor(tone)` | The color of a toggle that is off. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `label_above()` | Puts the label above the checkbox or toggle instead of next to it. |
| `on_color(tone)` | The color of a toggle that is on. |
| `off_color(tone)` | The color of a toggle that is off. |
<!-- /rust -->

The colors are the 12 tones: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`,
`orange`, `teal` and `cyan`.

```go fragment
larakit.Toggle("featured").OnColor("success").Helper("Shown first on the home page."),
```

```rust fragment
Toggle::make(Post::featured)
    .on_color("success")
    .helper("Shown first on the home page."),
```

## Radio, toggle buttons and checkbox list

These show all their options at once, so they suit a short list. They take their options the way a select does: as
texts, or as choices with labels and descriptions. See [selects and relations](../selects/overview.md#choices).

A radio and toggle buttons have one value. A checkbox list has several, as a list.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Inline()` | Puts the options of a radio next to each other. |
| `Boolean(yes, no)` | Offers true and false, with these labels, on a radio or toggle buttons. |
| `Grouped()` | Joins toggle buttons into one bar. |
| `FullWidth()` | Stretches toggle buttons across the field. |
| `Colors(map)` | The color of each chosen toggle button, one of the 12 tones. |
| `Variant(v)`, `Solid()`, `Soft()`, `Outline()` | How a chosen toggle button looks. `soft` is the default. |
| `Size(size)` | The size of toggle buttons: `xs`, `sm`, `md` or `lg`. |
| `Columns(n)` | Spreads the options over columns. |
| `SelectAll()` | Adds buttons to a checkbox list that choose all or none. |
| `ConfirmChanges()` | Asks before an edit form saves a changed checkbox list, and lists what was added and taken away. |
| `AnyValue()` | Saves a value that is not one of the choices too. Your rules must then check it. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `inline()` | Puts the options of a radio next to each other. |
| `yes_no(yes, no)` | Offers true and false, with these labels, on a radio or toggle buttons. |
| `grouped()` | Joins toggle buttons into one bar. |
| `full_width()` | Stretches toggle buttons across the field. |
| `colors([(value, tone)])` | The color of each chosen toggle button, one of the 12 tones. |
| `variant(v)`, `solid()`, `soft()`, `outline()` | How a chosen toggle button looks. `soft` is the default. |
| `size(size)` | The size of toggle buttons: `xs`, `sm`, `md` or `lg`. |
| `columns(n)` | Spreads the options over columns. |
| `select_all()` | Adds buttons to a checkbox list that choose all or none. |
| `confirm_changes()` | Asks before an edit form saves a changed checkbox list, and lists what was added and taken away. |
| `any_value()` | Saves a value that is not one of the choices too. Your rules must then check it. |
<!-- /rust -->

When the choices of a checkbox list have groups, the list shows each group in a box of its own, with a box that ticks
the whole group and how many of it are ticked. Columns then spread the groups.

```go fragment
larakit.ToggleButtons("status").Choices(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
).Grouped().Colors(map[string]string{"draft": "warning", "published": "success"}),
larakit.Radio("approved").Boolean("Yes", "No").Inline(),
larakit.CheckboxList("days").Choices(
	larakit.Choice{Value: "mon", Label: "Mon"},
	larakit.Choice{Value: "tue", Label: "Tue"},
	larakit.Choice{Value: "wed", Label: "Wed"},
	larakit.Choice{Value: "thu", Label: "Thu"},
	larakit.Choice{Value: "fri", Label: "Fri"},
).Columns(3).SelectAll(),
```

```rust fragment
ToggleButtons::make(Post::status)
    .choices([
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ])
    .grouped()
    .colors([("draft", "warning"), ("published", "success")]),
Radio::make(Comment::approved)
    .yes_no("Yes", "No")
    .inline(),
CheckboxList::make(Shift::days)
    .choices([
        Choice::new("mon", "Mon"),
        Choice::new("tue", "Tue"),
        Choice::new("wed", "Wed"),
        Choice::new("thu", "Thu"),
        Choice::new("fri", "Fri"),
    ])
    .columns(3)
    .select_all(),
```

To show the records of a many-to-many relationship as checkboxes, see [many to
many](../selects/relations.md#many-to-many).
