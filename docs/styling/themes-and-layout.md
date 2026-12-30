---
title: Themes and layout
description: Colors, fonts, corners and dark mode of the panel, your own CSS, and where the menu sits and forms open.
---

# Themes and layout

A theme decides how the panel looks: its colors in light and dark mode, its corners, its font and its spacing. The
layout decides how pages are arranged: the menu at the side or on top, wide or narrow pages, and forms in a dialog,
a drawer or on pages of their own. Both are optional; without them the panel uses the `ink` theme and a side menu.

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Theme: larakit.Theme{
			Preset: "ocean",
			Tokens: map[string]string{"primary": "#7c3aed"},
		},
		Layout: larakit.Layout{Nav: "top", Form: "drawer"},
	}
}
```

```rust
// src/admin.rs
use larakit::{Layout, Panel, Theme, Tokens};

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .theme(Theme {
            preset: "ocean".into(),
            tokens: Tokens::from([("primary".into(), "#7c3aed".into())]),
            ..Default::default()
        })
        .layout(Layout {
            nav: "top".into(),
            form: "drawer".into(),
            ..Default::default()
        })
}
```

After a restart, the panel is sky blue with violet buttons, the menu is a row at the top, and a record's form slides
in at the side of the table.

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

An unknown preset, mode or token name stops the application when it starts, so a typo shows at once.

### Presets

There are eight presets. Each one has a light and a dark version.

| Preset | Look |
|---|---|
| `ink` | The default. Near-black buttons on light gray; green buttons in dark mode |
| `petrol` | Teal |
| `cobalt` | Blue |
| `savanna` | Burnt orange, on warm grays |
| `ocean` | Sky blue, on slate in dark mode |
| `forest` | Green, with rounder corners |
| `mono` | Black and white, with square corners |
| `contrast` | High contrast: black on white with blue buttons; white on black with yellow buttons in dark mode |

`npx larakit theme list` lists them, with every token. Try them in the [live demo](https://demo.larakit.com).

A [plugin](../plugins/using.md) can bring presets of its own. Choose one by the plugin's id and the preset's name, such
as <!-- go -->`Preset: "stars/night"`<!-- /go --><!-- rust -->`preset: "stars/night".into()`<!-- /rust -->.

### Dark mode

With the mode `system`, the panel follows the visitor's computer, and the visitor can choose light, dark or system in
the user menu (or with a button in the topbar when the panel has no user menu). The server keeps the choice in a
cookie, `larakit_mode`, for a year. It is one cookie for the whole application, since light or dark is the visitor's
preference rather than a panel's. So a page drawn on the server (see
[Server-side rendering](../deployment/overview.md#server-side-rendering)) is in the visitor's mode from the start,
and so is the sign-in page.

`light` or `dark` fixes the mode for everyone, and the choice goes away from the menu.

### Tokens

Tokens are the named values the whole panel is drawn with. The order is the preset, then the tokens for both modes,
then those for one mode: the last one wins.

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Theme: larakit.Theme{
			Preset: "ocean",
			Tokens: map[string]string{"primary": "#7c3aed", "radius": "0.25rem"},
			Dark:   map[string]string{"primary": "#a78bfa"},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Theme, Tokens};

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some()).theme(Theme {
        preset: "ocean".into(),
        tokens: Tokens::from([
            ("primary".into(), "#7c3aed".into()),
            ("radius".into(), "0.25rem".into()),
        ]),
        dark: Tokens::from([("primary".into(), "#a78bfa".into())]),
        ..Default::default()
    })
}
```

| Token | What it colors or sets |
|---|---|
| `bg` | The page's background |
| `surface`, `surface-2` | Cards, tables and dialogs (`surface`), and recessed areas (`surface-2`) |
| `text`, `muted` | Text, and secondary text such as hints |
| `border`, `ring`, `shadow` | Thin borders, the focus ring, and the shadow under cards |
| `primary`, `on-primary` | Main buttons, active controls and the count on the bell, and the text on them |
| `accent`, `on-accent` | Soft highlights: the current menu entry, badges, selected rows, and the text on them |
| `info`, `success`, `warning`, `danger` | Status colors, for badges, messages and buttons |
| `sidebar-bg`, `sidebar-text`, `sidebar-border` | The side menu |
| `topbar-bg`, `topbar-border` | The topbar |
| `chart`, `chart-2`, `chart-3`, `chart-4` | The four series of the dashboard's charts |
| `radius`, `btn-radius`, `input-radius`, `card-radius`, `badge-radius` | Corners: all of them, then per kind |
| `font`, `font-mono` | The font of the panel, and the one for code |
| `space` | A factor for spacing. `1` is the default; `0.9` is a little tighter |

Colors take any CSS color, such as `#7c3aed` or `oklch(55% 0.2 290)`. When you set `primary` without `on-primary`,
the panel picks black or white text, whichever reads better on it. When you set `primary` without `chart`, the
charts follow `primary` too. The text on a solid `info` or `success` button is black or white in the same way.

A page drawn on the server (see [Server-side rendering](../deployment/overview.md#server-side-rendering)) is in the
preset and these tokens from the start. When the visitor follows the system, the server can't know the mode, so a
color that differs between light and dark is written for both, and the browser picks one by the system's mode. A few
things wait for the panel's script, a moment after the page shows: while the visitor follows the system, a token that
isn't a color and differs between the modes, such as a different `radius` in dark mode, and a token that only one mode
sets; and the black or white text on a `primary` that isn't a hex color.

A value may not contain `;`, `{`, `}`, `<`, `>` or `url(`: such a value stops the application, so a token can't
carry more CSS than one value.

The list of tokens is part of the protocol: <!-- go -->`larakit.TokenNames`<!-- /go --><!-- rust -->`larakit::TOKENS`<!-- /rust --> and
[`protocol/theme.json`](../../protocol/theme.json).

### Fonts

The `font` token sets the font of the whole panel. A font installed on most computers needs nothing else, such as
`Georgia, serif`. For a web font, add its `@font-face` (or the font's own CSS) to your
[stylesheet](#your-own-css), so Vite builds it with the panel, then name it in `font`. If you give the panel a
Content Security Policy, a font from another site needs room in it: see
[Content Security Policy](../configuration/panel.md#content-security-policy).

## A stylesheet of tokens

To keep the theme in CSS rather than in the server code, publish a stylesheet seeded from a preset:

```bash
npx larakit theme publish ocean
```

This writes `resources/css/larakit-theme.css` and imports it in `resources/css/app.css`, after Larakit's own
theme:

```css
@import 'tailwindcss';
@import '@larakit/react/theme.css';
@import './larakit-theme.css';

@source '../js';
@source '../../node_modules/@larakit/react/src';
```

The file sets every token as a CSS variable, `--lk-` and the token's name, in `:root` for light mode and in
`:root[data-lk-mode="dark"]` for dark mode. The dark tokens are there twice more: for the mode the panel's root element
names (`data-lk-theme`) and for a system in dark mode. Those hold only until the panel's script sets `data-lk-mode`,
so a page the server drew is not light for a moment. Change all three together:

```css
:root {
  --lk-primary: #0369a1;
  --lk-radius: 0.5rem;
}

:root[data-lk-mode="dark"], :root:not([data-lk-mode]):has(.larakit[data-lk-theme="dark"]) {
  --lk-primary: #38bdf8;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-lk-mode]):has(.larakit:not([data-lk-theme="light"])) {
    --lk-primary: #38bdf8;
  }
}
```

Change the values, and Vite shows them at once while the dev server runs. Without a preset name, it starts from
`ink`; `--out` writes another file, and `--force` overwrites one.

## Your own CSS

For anything tokens can't reach, import a CSS file of your own in `resources/css/app.css`, after Larakit's:

```css
@import './panel.css';
```

Your app's Vite builds it with the rest, and the pages drawn on the server have it too. Larakit's own rules are in
`@layer base` and `@layer components`, so your rules win without `!important`.

The parts of the panel have a stable `data-lk` attribute, and some also have `data-name`, such as `nav-item`,
`main`, `cell`, `field` and `widget`. Both are public, so your CSS keeps working when Larakit changes inside:

```css
/* The title column, a little wider and bold. */
[data-lk="cell"][data-name="title"] { min-width: 16rem; font-weight: 600; }

/* The posts screen in the menu, in the primary color. */
[data-lk="nav-item"][data-name="posts"] { color: var(--lk-primary); }
```

Other parts include `nav`, `topbar`, `brand`, `table`, `row`, `form`, `section`, `tabs`, `dashboard`, `stat` and
`empty`. The browser's inspector shows the rest.

To change what a part draws, not only how it looks, give it a component of your own: see
[Layout parts](layout-parts.md).

## Layout

<!-- go -->
| Field | Values | What it does |
|---|---|---|
| `Nav` | `side` (default), `top` | The menu at the side, or as a row at the top |
| `Topbar` | `on` (default), `off` | Without the topbar, the user menu, the bell and the other buttons are at the bottom of the side menu |
| `Width` | `full` (default), `narrow` | Pages as wide as the window, or narrower and centered |
| `Form` | `dialog` (default), `drawer`, `page` | [Where forms open](#where-forms-open) |
| `Groups` | `fixed` (default), `collapsible` | Whether the menu's groups fold away. See [Navigation](../configuration/navigation.md#groups-that-fold-away) |
| `LoadingDelay` | Milliseconds, `150` by default | How long to wait before a loading placeholder shows. A faster answer shows none. Negative is `0` |
<!-- /go -->
<!-- rust -->
| Field | Values | What it does |
|---|---|---|
| `nav` | `side` (default), `top` | The menu at the side, or as a row at the top |
| `topbar` | `on` (default), `off` | Without the topbar, the user menu, the bell and the other buttons are at the bottom of the side menu |
| `width` | `full` (default), `narrow` | Pages as wide as the window, or narrower and centered |
| `form` | `dialog` (default), `drawer`, `page` | [Where forms open](#where-forms-open) |
| `groups` | `fixed` (default), `collapsible` | Whether the menu's groups fold away. See [Navigation](../configuration/navigation.md#groups-that-fold-away) |
| `loading_delay` | Milliseconds, `150` by default | How long to wait before a loading placeholder shows. A faster answer shows none |
<!-- /rust -->

An unknown value stops the application.

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Layout: larakit.Layout{
			Nav:    "side",
			Topbar: "off",
			Width:  "narrow",
			Form:   "page",
			Groups: "collapsible",
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Layout, Panel};

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some()).layout(Layout {
        nav: "side".into(),
        topbar: "off".into(),
        width: "narrow".into(),
        form: "page".into(),
        groups: "collapsible".into(),
        ..Default::default()
    })
}
```

### Where forms open

- `dialog` opens a form in the middle of the page, over the table.
- `drawer` opens it at the side of the page, so the table stays in sight.
- `page` gives each record pages of its own, with addresses you can share: `/admin/posts/create` to create,
  `/admin/posts/7` to view and `/admin/posts/7/edit` to edit. A new record opens for editing once it is saved.

In every case, a form someone changed asks before it closes, and two people editing one record never overwrite each
other. [Forms](../forms/overview.md) has the rest.
