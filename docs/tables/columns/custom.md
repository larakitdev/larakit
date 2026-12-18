---
title: Custom columns
description: Cells drawn by your own React component, and columns that plugins bring.
---

# Custom columns

A column can be drawn by a component of your own application, or by one that a plugin brings.

## Cells of your own

A column's cells can be drawn by a React component of your app. Name it on the column, and give it settings, which
it gets as `data`:

```go fragment
larakit.TextColumn("title").Component("posts/Title").Props(map[string]any{"max": 40})
```

```rust fragment
TextColumn::make(Post::title).component("posts/Title")
    .props(serde_json::json!({ "max": 40 }))
```

The component lives in `resources/js/larakit/components/posts/Title.tsx`. It gets the cell's `value`, its `row` and
the `column`, and Larakit's own drawing as `Default`:

```tsx
import type { ColumnCellProps } from '@larakit/react';

type Props = ColumnCellProps<{ max: number }, string>;

/** A title cut to `max` letters, the whole title on hover. */
export default function Title({ value, data }: Props) {
    const title = value ?? '';
    const short = title.length > data.max ? title.slice(0, data.max) + '…' : title;
    return <span title={title}>{short}</span>;
}
```

To draw every cell of every table your way, replace the `cell` part instead. [Layout parts](../../styling/layout-parts.md) shows
both, and the other parts of a table: `table`, `filters`, `pagination`, `tabs`, `empty` and `badge`.
`npx larakit doctor` checks that every component a column names is there.

## Columns from plugins

A plugin can bring a kind of column of its own, such as stars for a rating. Name it as `plugin/name`, and give it
settings besides the value:

```go fragment
larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5})
```

```rust fragment
custom("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(serde_json::json!({ "max": 5 }))
```

The panel refuses to start when no installed plugin has that column. [Plugins](../../plugins/using.md) shows how to make one.
