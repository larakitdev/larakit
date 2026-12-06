---
title: Layout parts
description: The 24 parts of the panel's layout, the props each one gets, and how to draw one with a React component of your own.
---

# Layout parts

The panel is built from 24 parts: the brand, the menu, the topbar, the table, the form, the buttons, the dialogs and
so on. You can draw any of them with a `.tsx` component of your own, to wrap Larakit's drawing or to replace it.
Use this when [themes and CSS](themes-and-layout.md) are not enough.

## Replace a part in two steps

Publish the part:

```bash
npx larakit ui publish brand
```

This writes `resources/js/larakit/components/parts/Brand.tsx`:

```tsx
import type { BrandProps } from '@larakit/react';

/** Logo and name at the top of the menu, drawn by the app. props.Default is Larakit's own drawing, with the same props. */
export default function Brand(props: BrandProps) {
    return <props.Default {...props} />;
}
```

and gives the part to it in the panel, in <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->.
The component draws Larakit's own brand (`props.Default`) until you change it. Then change it, for example to a
logo and the panel's name:

```tsx
import type { BrandProps } from '@larakit/react';

export default function Brand(props: BrandProps) {
    return (
        <a href={props.href} title={props.rail ? props.name : undefined} className="flex items-center gap-2">
            <img src="/images/logo.svg" alt="" className="size-7" />
            {!props.rail && <span className="truncate font-semibold">{props.name}</span>}
        </a>
    );
}
```

Vite reloads it while the dev server runs: the menu shows your logo at once. When the side menu is narrowed to its
icons, `rail` is true and only the picture fits.

`npx larakit ui list` lists the parts. `ui publish` takes several (`npx larakit ui publish table toast`) or `--all`,
`--dir` for another folder inside `resources/js/larakit/components`, and `--force` to overwrite a file.

## Give a part to a component

<!-- go -->
`ui publish` adds the part to `Parts` of the panel. Each entry is a part and a component, named by its path in
`resources/js/larakit/components` without `.tsx`:
<!-- /go -->
<!-- rust -->
`ui publish` adds `.part(name, component)` to the panel. The component is named by its path in
`resources/js/larakit/components` without `.tsx`:
<!-- /rust -->

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
		// The app's own components draw these parts: resources/js/larakit/components/<name>.tsx.
		Parts: map[string]string{
			"brand": "parts/Brand",
			"empty": "parts/Empty",
			"error": "parts/Error",
		},
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

use crate::models::User;

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        // The app's own components draw these parts: resources/js/larakit/components/<name>.tsx.
        .part("brand", "parts/Brand")
        .part("empty", "parts/Empty")
        .part("error", "parts/Error")
}
```

An unknown part stops the application when it starts. `larakit:doctor` (and `npx larakit doctor`) checks that each
component file is there.

### In app.tsx

A component can also be given to a part in `resources/js/app.tsx`. This draws the part in every panel of the app,
and needs no change on the server:

```tsx
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';
import Empty from './larakit/components/parts/Empty';

larakit({
    components: import.meta.glob('./larakit/components/**/*.tsx'),
    parts: { empty: Empty },
});

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
});
```

A component given here is imported by `app.tsx`, so it is part of the first bundle the browser loads.

## What a part's component gets

Every part's component gets the props of Larakit's own drawing, plus three:

| Prop | What it is |
|---|---|
| `Default` | Larakit's drawing of the part (or the layer under yours, see [Who draws a part](#who-draws-a-part)). `<props.Default {...props} />` draws it with the same props |
| `data` | For `cell`, `field` and `section`: the item's own props from the server. Empty for the other parts |
| `partKey` | The part's key in the page, also its `data-key` attribute |

Each part has a props type in `@larakit/react`, named after it: `BrandProps`, `TableProps`, and so on.
`LayoutPartProps` maps every part name to its type.

### Every part

| Part | What it draws | Props type | Props |
|---|---|---|---|
| `brand` | The panel's name or logo at the top of the menu | `BrandProps` | `name`, `logo?`, `href`, `rail?` |
| `nav` | The menu of screens and pages | `NavProps` | `items`: `{name, label, href, current, icon?, group?}[]` |
| `topbar` | The bar above the page | `TopbarProps` | `title`, `user?`: `{name, email?}` |
| `tenantSwitcher` | The choice of tenant, under the brand, when the panel has [tenancy](tenancy.md) | `TenantSwitcherProps` | `tenants`, `active?`, `choose(tenant)`, `rail?` |
| `header` | A screen's heading with its buttons | `HeaderProps` | `title`, `actions` |
| `breadcrumb` | Where the page is, above its heading. The last item is the page | `BreadcrumbProps` | `items`: `{label, href?}[]` |
| `table` | The table of a screen's list | `TableProps` | `columns`, `rows`, `sort?`, `sortBy(column)`, `Cell`, `Actions` |
| `cell` | Every cell of a table | `CellProps` | `value`, `row`, `column`; `data` is the column's props |
| `badge` | Every small colored label, such as a status or a count | `BadgeProps` | `color?`, `children` |
| `empty` | What a table without rows shows | `EmptyProps` | `text` |
| `pagination` | The page links under a table | `PaginationProps` | `page`, `lastPage`, `total`, `from`, `to`, `go(page)` |
| `filters` | The filters above a table | `FiltersProps` | `filters`, `values`, `set(filter, value)`, `Filter` |
| `form` | A record's form, with every field in its layout | `FormProps` | `fields`, `mode`, `values`, `errors`, `children`, `Field` |
| `field` | Every field of a form: label, helper and error around the input | `FieldProps` | `field`, `id`, `path`, `error?`, `required?`, `disabled?`, `children` (the input); `data` is the field's props |
| `button` | Every button Larakit draws | `ButtonProps` | The attributes of a `<button>`; `tone?`: `primary`, `plain` or `danger`; the button's `color?`, `variant?`, `size?`, `icon?` and `iconOnly?`; and `data-lk`, which button it is, such as `save` or `new` |
| `section` | A section, fieldset or step of a form, drawn as a card | `SectionProps` | `heading?`, `description?`, `place`, `children`; `data` is the group's props |
| `tabs` | A row of tabs: a list's tabs, and a form's tabs | `TabsProps` | `tabs`: `{name, label, badge?, color?, wrong?}[]`, `active`, `select(name)`, `children?` |
| `modal` | Every dialog: a record's form, an action's question | `ModalProps` | `title`, `width`, `close()`, `footer?`, `children` |
| `dashboard` | The dashboard's widgets | `DashboardProps` | `widgets`, `Widget` |
| `widget` | One widget, around what it shows | `WidgetProps` | `widget`, `children` |
| `stat` | One number of a stats widget | `StatProps` | `stat`, `href?` |
| `toast` | The message after a save or an action | `ToastProps` | `type`: `success` or `danger`, `message`, `close()` |
| `loading` | What shows while a part waits for the server | `LoadingProps` | `kind`: `page`, `table`, `form` or `widget` |
| `error` | The body of a page that is forbidden (403), missing (404) or failed (500), inside the menu | `ErrorProps` | `status`, `title`, `message`, `home`, `retry?` |

Some notes:

- `table` gets the rows, not a drawn table, so your component can draw them any way it likes. `Cell` draws one cell
  the way Larakit does (including the `cell` part and a column's own component), and `Actions` a row's buttons.
- `tabs` has `children` only for a form's tabs: the open tab's fields. A list's tabs filter the table under them,
  and `badge` is a tab's count. `wrong` marks a form's tab with an error inside.
- `field` is the frame around the input. A field's own component replaces only the input inside it.
- `section` draws card groups only. Grids, callouts and wizards stay Larakit's, and tabs go through `tabs`.
- A 403 reads as a 404, so nobody learns which pages exist that they may not open. `retry` is there only when the
  page failed.
- `brand` and `error` are your app's alone: a plugin can't replace them.

## Examples

### Wrap Larakit's drawing

Most parts only need a little around Larakit's drawing. An empty table with a picture above the text:

```tsx
import type { EmptyProps } from '@larakit/react';

export default function Empty(props: EmptyProps) {
    return (
        <div className="grid justify-items-center gap-2 py-6">
            <img src="/images/empty.svg" alt="" className="size-16 opacity-60" />
            <props.Default {...props} />
        </div>
    );
}
```

### Draw it yourself

A table drawn as cards, one per row. `Cell` and `Actions` keep each cell and the row's buttons the way the screen
describes them:

```tsx
import type { TableProps } from '@larakit/react';

export default function Table({ columns, rows, Cell, Actions }: TableProps) {
    return (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((row) => (
                <article key={row.id} className="surface border p-4">
                    {columns.map((column) => (
                        <div key={column.key}>
                            <span className="muted text-xs">{column.label}</span>
                            <Cell column={column} row={row} />
                        </div>
                    ))}
                    <Actions row={row} />
                </article>
            ))}
        </div>
    );
}
```

### The error page

The `error` part draws the body of a failed page; the menu stays around it:

```tsx
import type { ErrorProps } from '@larakit/react';

export default function Error({ status, title, message, home, retry }: ErrorProps) {
    return (
        <div className="mx-auto max-w-md py-16 text-center">
            <p className="text-5xl font-bold">{status}</p>
            <h1 className="mt-2 text-xl font-semibold">{title}</h1>
            <p className="muted mt-2">{message}</p>
            <p className="mt-6 flex justify-center gap-3">
                {retry && <button type="button" className="btn" onClick={retry}>Try again</button>}
                <a className="btn" href={home}>Back to the dashboard</a>
            </p>
        </div>
    );
}
```

### A toast

```tsx
import type { ToastProps } from '@larakit/react';

export default function Toast({ type, message, close }: ToastProps) {
    return (
        <div role="status" className={type === 'danger' ? 'tone-danger border p-3' : 'tone-success border p-3'}>
            {message}
            <button type="button" className="ml-3 underline" onClick={close}>Close</button>
        </div>
    );
}
```

## A column, field or section of its own

One column, field, form group or action can have a component of its own, which replaces every layer of the part
for that item. Give it with <!-- go -->`Component(...)`<!-- /go --><!-- rust -->`.component(...)`<!-- /rust -->,
and send it settings with <!-- go -->`Props(...)`<!-- /go --><!-- rust -->`.props(...)`<!-- /rust -->, which it
gets as `data`:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts is the posts screen. Its title column is drawn by resources/js/larakit/components/posts/Title.tsx.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Columns(
			larakit.Text("title", "Title").Component("posts/Title").Props(map[string]any{"max": 40}),
			larakit.Text("status", "Status"),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{Resource, text};
use serde_json::json;

use crate::models::Post;

/// The posts screen. Its title column is drawn by resources/js/larakit/components/posts/Title.tsx.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query).columns([
        text("title", "Title", |p: &Post| p.title.clone())
            .component("posts/Title")
            .props(json!({ "max": 40 })),
        text("status", "Status", |p: &Post| p.status.clone()),
    ])
}
```

`resources/js/larakit/components/posts/Title.tsx`:

```tsx
import type { ColumnCellProps } from '@larakit/react';

type Props = ColumnCellProps<{ max: number }, string>;

/** A title cut to `max` characters, the whole title on hover. */
export default function Title({ value, data }: Props) {
    const title = value ?? '';
    const short = title.length > data.max ? title.slice(0, data.max) + '…' : title;
    return <span title={title}>{short}</span>;
}
```

| Item | Props type | What the component draws |
|---|---|---|
| Column | `ColumnCellProps` | The cell: `value`, `row`, `column` |
| Field | `FieldInputProps` | Only the input: `value`, `set(value)`, `field`, `id`, `invalid`, … Larakit keeps the label, helper and error |
| Form group | `SectionProps` | The group: `heading?`, `description?`, `place`, `children` |
| Action | `ActionButtonProps` | A row action's button: `action`, `row`, `run()` |

Without a component of their own, a column, field and group still send their props: the `cell`, `field` and
`section` parts get them as `data`.

## Who draws a part

A part can have several layers. From the top:

1. an item's own component (a column's, field's, group's or action's), which replaces all the others for that item,
2. the panel's <!-- go -->`Parts`<!-- /go --><!-- rust -->`.part(...)`<!-- /rust -->,
3. `larakit({ parts })` in `app.tsx`,
4. the [plugins](../plugins.md#replace-a-part) that replace the part, the later one in `larakit({ plugins })` above the
   earlier.

Each layer's `Default` draws the layer under it, down to Larakit's own, so each can wrap the others. When a
plugin's component fails, the layer under it is drawn.
