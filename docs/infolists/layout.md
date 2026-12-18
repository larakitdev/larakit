---
title: Layout
description: The grid of an infolist, and its sections, fieldsets, tabs and callouts.
---

# Layout

The infolist is a grid. Its number of columns is set on the resource, from 1 to 12, and each entry or group takes
one of them unless its span says otherwise. Entries are grouped the way a form's fields are: in sections, fieldsets,
grids, tabs and callouts, with the same options. [Forms](../forms/overview.md) describes each group.

<!-- go -->
| Group | What it draws |
| --- | --- |
| `Section(heading, items...)` | A card with a heading. |
| `Fieldset(label, items...)` | A border with a label. |
| `Grid(columns, items...)` | Items next to each other, without a frame. |
| `Tabs(Tab(label, items...), ...)` | Tabs, of which one is shown at a time. |
| `Callout(heading)` | A notice, with a description, an icon and a color. |

A group takes `Columns(n)`, `Span(n)`, `SpanFull()`, `Description(text)`, `Icon(name)`, `Color(tone)`,
`Badge(text)`, `BadgeColor(tone)`, `Collapsible()`, `Collapsed()`, `Aside()`, `Compact()`, `VisibleWhen` and
`HiddenWhen`. `Aside()` makes a section a narrower card beside the others.
<!-- /go -->
<!-- rust -->
| Group | What it draws |
| --- | --- |
| `section(heading, items)` | A card with a heading. |
| `fieldset(label, items)` | A border with a label. |
| `grid(columns, items)` | Items next to each other, without a frame. |
| `tabs([tab(label, items), ...])` | Tabs, of which one is shown at a time. |
| `callout(heading)` | A notice, with a description, an icon and a color. |

A group takes `columns(n)`, `span(n)`, `span_full()`, `description(text)`, `icon(name)`, `color(tone)`,
`badge(text)`, `badge_color(tone)`, `collapsible()`, `collapsed()`, `aside()`, `compact()`, `visible_when` and
`hidden_when`. `aside()` makes a section a narrower card beside the others.

When a group mixes entries with other groups, put the items in `infolist_items![...]`, which turns each of them
into an item of the infolist:

```rust fragment
use larakit::{TextEntry, callout, infolist_items, section};

section(
    "Post",
    infolist_items![
        callout("Drafts are only seen in the panel")
            .icon("help")
            .color("warning")
            .visible_when("status", "draft"),
        TextEntry::make(Post::title),
    ],
)
```
<!-- /rust -->

A section can also be drawn by a component of your app: give it a component and props, as for a
[column](../tables/columns/custom.md#cells-of-your-own). [Layout parts](../styling/layout-parts.md) shows how, and the `section`, `tabs` and
`badge` parts that draw every section, tab row and badge.
