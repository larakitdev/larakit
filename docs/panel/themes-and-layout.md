---
title: Themes and layout
description: Colors, fonts, radius, dark mode and your own CSS, and where the menu sits and forms open.
---

# Themes and layout

A theme decides how the panel looks: its colors in light and dark mode, its corners, its font and its spacing. A
layout decides how pages are arranged: the menu at the side or on top, wide or narrow pages, and forms in a dialog,
a drawer or on pages of their own. Both are optional, and every part of them is too.

```go
Theme:  larakit.Theme{Preset: "ocean", Tokens: map[string]string{"primary": "#7c3aed"}},
Layout: larakit.Layout{Nav: "top", Form: "drawer", Groups: "collapsible"},
```

```rust
.theme(Theme {
    preset: "ocean".into(),
    tokens: Tokens::from([("primary".into(), "#7c3aed".into())]),
    ..Default::default()
})
.layout(Layout {
    nav: "top".into(),
    form: "drawer".into(),
    groups: "collapsible".into(),
    ..Default::default()
})
```

<!-- rust -->
`Theme` and `Layout` are structs with public fields and a `Default`, and `Tokens` is a `BTreeMap<String, String>`.
<!-- /rust -->

## The theme

<!-- go -->
| Field | What it does |
|---|---|
| `Preset` | The starting look. The default is `ink` |
| `Mode` | `system` (the default), `light` or `dark` |
| `Tokens` | Override the preset in both modes |
| `Light` | Override the preset and `Tokens` in light mode |
| `Dark` | Override the preset and `Tokens` in dark mode |
<!-- /go -->
<!-- rust -->
| Field | What it does |
|---|---|
| `preset` | The starting look. The default is `ink` |
| `mode` | `system` (the default), `light` or `dark` |
| `tokens` | Override the preset in both modes |
| `light` | Override the preset and `tokens` in light mode |
| `dark` | Override the preset and `tokens` in dark mode |
<!-- /rust -->

An unknown preset, mode or token name stops the application, so a typo shows at once.

### Presets

There are eight presets. Each one has a light and a dark version.

| Preset | Look |
|---|---|
| `ink` | The default. Near-black buttons with a lime accent; lime buttons in dark mode |
| `petrol` | Teal |
| `cobalt` | Blue |
| `savanna` | Burnt orange, on warm grays |
| `ocean` | Sky blue, on slate in dark mode |
| `forest` | Green, with rounder corners |
| `mono` | Black and white, with square corners |
| `contrast` | High contrast: black on white with blue buttons; white on black with yellow buttons in dark mode |

Try them in the [live demo](https://demo.larakit.com). A [plugin](../plugins.md) can bring presets of its own, which
you choose by the plugin's id and the preset's name, such as <!-- go -->`Preset: "acme/night"`<!-- /go --><!-- rust -->`preset: "acme/night"`<!-- /rust -->.

### Dark mode

With <!-- go -->`Mode: "system"`<!-- /go --><!-- rust -->`mode: "system"`<!-- /rust -->, the panel follows the visitor's computer, and the visitor can choose light, dark or system in
the user menu (or with a button in the topbar when the panel has no user menu). The browser remembers the choice.

`light` or `dark` fixes the mode: everyone sees it, and there is no choice to make.

```go
Theme: larakit.Theme{Mode: "dark"},
```

```rust
.theme(Theme {
    mode: "dark".into(),
    ..Default::default()
})
```

### Tokens

Tokens are the named values that the whole UI is drawn with.
<!-- go -->
`Tokens` sets them for both modes; `Light` and `Dark` set them for one mode. The order is the preset, then `Tokens`,
then `Light` or `Dark`: the last one wins.
<!-- /go -->
<!-- rust -->
`tokens` sets them for both modes; `light` and `dark` set them for one mode. The order is the preset, then `tokens`,
then `light` or `dark`: the last one wins.
<!-- /rust -->

```go
Theme: larakit.Theme{
	Preset: "ocean",
	Tokens: map[string]string{"primary": "#7c3aed", "radius": "0.25rem"},
	Dark:   map[string]string{"primary": "#a78bfa"},
},
```

```rust
.theme(Theme {
    preset: "ocean".into(),
    tokens: Tokens::from([
        ("primary".into(), "#7c3aed".into()),
        ("radius".into(), "0.25rem".into()),
    ]),
    dark: Tokens::from([("primary".into(), "#a78bfa".into())]),
    ..Default::default()
})
```

| Token | What it colors or sets |
|---|---|
| `bg` | The page's background |
| `surface`, `surface-2` | Cards/tables/dialogs (`surface`) and recessed secondary surfaces (`surface-2`) |
| `text`, `muted` | Primary foreground text and secondary/hint text |
| `border`, `ring`, `shadow` | Hairline borders, focus ring color (`--lk-ring`) and card elevation shadow |
| `primary`, `on-primary` | Main buttons, active controls, focus ring and the count on the bell |
| `accent`, `on-accent` | Soft highlights: the current menu entry, badges, selected rows and the chosen search result |
| `info`, `success`, `warning`, `danger` | Semantic status and button palette colors |
| `sidebar-bg`, `sidebar-text`, `sidebar-border` | Side navigation background, link text and border |
| `topbar-bg`, `topbar-border` | Top navigation bar background and bottom border |
| `chart`, `chart-2`, `chart-3`, `chart-4` | The four dashboard chart series colors |
| `radius`, `btn-radius`, `input-radius`, `card-radius`, `badge-radius` | Global corner radius plus per-component radius overrides |
| `font`, `font-mono` | UI sans-serif font stack and monospace code/color font stack |
| `space` | A factor for spacing. `1` is the default; `0.9` is a little tighter |

Colors take any CSS color, such as `#7c3aed` or `oklch(55% 0.2 290)`. When you set `primary` without `on-primary`,
the UI picks black or white text, whichever reads better on it. When you set `primary` without `chart`, charts follow
`primary` too.

A value may not contain `;`, `{`, `}`, `<`, `>` or `url(`. Such a value stops the application, so a token can't carry
more CSS than one value.

The list of tokens is part of the protocol: <!-- go -->`larakit.TokenNames`<!-- /go --><!-- rust -->`larakit::TOKENS`<!-- /rust --> and
[`protocol/theme.json`](../../protocol/theme.json).

### Fonts and radius

`font` sets the font of the whole panel. A font installed on most computers needs nothing else:

```go
Tokens: map[string]string{"font": "Georgia, serif", "radius": "0", "space": "0.9"},
```

```rust
tokens: Tokens::from([
    ("font".into(), "Georgia, serif".into()),
    ("radius".into(), "0".into()),
    ("space".into(), "0.9".into()),
]),
```

To use a web font, serve its files from your own site and declare it with `@font-face` in a
[stylesheet](#your-own-css). Then name it in `font`. If you give the panel a Content Security Policy, a font from another
site needs room in it (`font-src` and `style-src`): see [Content Security Policy](configuration.md#content-security-policy).

### Shadcn-style theming & component overrides

You can scaffold an editable CSS stylesheet seeded from any built-in preset:

```bash
npx larakit theme list
npx larakit theme publish ink
```

It writes `resources/css/larakit-theme.css` and imports it in `resources/css/app.css`, so Vite builds it with the panel.

Because Larakit places all built-in rules inside `@layer base` and `@layer components`, your own stylesheet overrides CSS tokens (`--lk-*`) and component hooks cleanly without `!important`. Every core element exposes stable `data-lk`, `data-variant`, `data-color` and `data-size` attributes (for example `[data-lk="button"][data-variant="solid"][data-color="indigo"]`).

To override or wrap React components directly (like shadcn's local UI components) without forking Larakit:

```bash
npx larakit ui list
npx larakit ui publish button badge modal
```

This writes `Button.tsx`, `Badge.tsx` and `Modal.tsx` in `resources/js/larakit/components/parts/`, each drawing Larakit's own part (`props.Default`) until you change it, and gives the parts to them in the panel: <!-- go -->`Parts: map[string]string{"button": "parts/Button", ...}`<!-- /go --><!-- rust -->`.part("button", "parts/Button")`<!-- /rust -->.

When the side menu is narrowed to its icons, the `brand` and `tenantSwitcher` parts get `rail: true`. A brand
with a picture and the panel's name can show only the picture there:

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

A `nav` of your own has no narrow form, so the button that narrows the menu goes away with it.

### Your own CSS

For anything tokens can't reach, import a CSS file of your own in `resources/css/app.css`, after Larakit's, so your
application's Vite builds it with the rest and the page drawn on the server has it too:

```css
@import './panel.css';
```

Each token is a CSS variable named `--lk-` and the token, such as `--lk-primary`. The parts of the UI have a stable
`data-lk` attribute, and some also have `data-name`: `nav-item`, `main`, `column`, `cell`, `field` and `widget`. Both
are public API, so your CSS keeps working when Larakit changes inside.

```css
/* The title column, a little wider and bold. */
[data-lk="cell"][data-name="title"] { min-width: 16rem; font-weight: 600; }

/* The posts screen in the menu, in the primary color. */
[data-lk="nav-item"][data-name="posts"] { color: var(--lk-primary); }
```

Other parts include `nav`, `topbar`, `brand`, `table`, `row`, `form`, `section`, `tabs`, `dashboard`, `stat` and
`empty`. The browser's inspector shows the rest.

## Layout

<!-- go -->
| Field | Values | What it does |
|---|---|---|
| `Nav` | `side` (default), `top` | The menu at the side or as a row at the top |
| `Topbar` | `on` (default), `off` | Without the topbar, the user menu, the bell and the other buttons are at the bottom of the side menu |
| `Width` | `full` (default), `narrow` | Pages as wide as the window, or narrower and centered |
| `Form` | `dialog` (default), `drawer`, `page` | Where forms open |
| `Groups` | `fixed` (default), `collapsible` | Whether the menu's groups fold away. See [Navigation](navigation.md#groups-that-fold-away) |
<!-- /go -->
<!-- rust -->
| Field | Values | What it does |
|---|---|---|
| `nav` | `side` (default), `top` | The menu at the side or as a row at the top |
| `topbar` | `on` (default), `off` | Without the topbar, the user menu, the bell and the other buttons are at the bottom of the side menu |
| `width` | `full` (default), `narrow` | Pages as wide as the window, or narrower and centered |
| `form` | `dialog` (default), `drawer`, `page` | Where forms open |
| `groups` | `fixed` (default), `collapsible` | Whether the menu's groups fold away. See [Navigation](navigation.md#groups-that-fold-away) |
<!-- /rust -->

An unknown value stops the application.

```go
Layout: larakit.Layout{Nav: "side", Topbar: "off", Width: "narrow", Form: "page", Groups: "collapsible"},
```

```rust
.layout(Layout {
    nav: "side".into(),
    topbar: "off".into(),
    width: "narrow".into(),
    form: "page".into(),
    groups: "collapsible".into(),
})
```

### Where forms open

- `dialog` opens a form in the middle of the page, over the table.
- `drawer` opens it at the side of the page, so the table stays in sight.
- `page` gives each record pages of its own, with addresses you can share: `#/posts/new` to create,
  `#/posts/7` to view and `#/posts/7/edit` to edit. A new record opens for editing once it is saved.

In every case, a form someone changed asks before it closes, and two people editing one record never overwrite each
other. [Forms](../resources/forms.md) has the rest.

## Going further

A [plugin](../plugins.md) can replace whole parts of the UI: the menu, the topbar, the table, the form or the
dashboard.
