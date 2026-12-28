---
name: larakit-buttons
description: Complete guide to Larakit button styling (12 tones, 5 variants, 4 sizes, IconOnly), ToggleButtons, and every native placement (topbar links, topbar actions, 24 render hooks, page/header/row/bulk actions, ViewButton/EditButton, and the replaceable `button` layout part).
---

# Larakit Buttons & Placement

Larakit gives you rich, consistent button styling across every surface **without writing custom React or overriding core UI**.

## 1. Button Tokens: Colors, Variants, Sizes & IconOnly

### 12 Color Tones
- `gray`, `primary`, `info`, `success`, `warning`, `danger`
- `indigo`, `purple`, `rose`, `orange`, `teal`, `cyan`

### 5 Button Variants
- `solid`, `soft`, `outline`, `ghost`, `link`
- Builder helpers: `.Solid()` / `.Soft()` / `.Outline()` / `.Ghost()` / `.Link()` (Go) and `.solid()` / `.soft()` / `.outline()` / `.ghost()` / `.link()` (Rust).
- Default inference: when `Danger()` is set without an explicit color, color defaults to `danger`; when a color is set without a variant, variant defaults to `soft`.

### 4 Sizes
- `xs`, `sm`, `md` (default), `lg`

### Icon-Only Mode
- `IconOnly()` (Go) / `.icon_only()` (Rust) hides the label text and uses the label as both `title` tooltip and `aria-label`.
- **Rule:** An `IconOnly` button **must** also specify an `Icon` (otherwise `Panel.Check()` fails at startup).

---

## 2. `ToggleButtons` Form Field

`ToggleButtons` renders a single-choice button group inside forms. Note: `ToggleButtons` supports **3 variants** (`solid`, `soft`, `outline` — not `ghost` or `link`), plus `FullWidth`, `Grouped`, `Size`, `Colors`, and `Choice.Icon`.

### Go
```go
larakit.ToggleButtons("status").
	Choices(
		larakit.Choice{Value: "draft", Label: "Draft", Icon: "edit"},
		larakit.Choice{Value: "review", Label: "In Review", Icon: "clock"},
		larakit.Choice{Value: "published", Label: "Published", Icon: "check"},
	).
	Colors(map[string]string{
		"draft":     "gray",
		"review":    "warning",
		"published": "success",
	}).
	Solid().
	Size("sm").
	Grouped().
	FullWidth()
```
*(Valid tones for `Colors` are strictly the 12 protocol tones: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal`, `cyan`.)*

### Rust
```rust
use larakit::{Choice, ToggleButtons};

ToggleButtons::make(Post::status)
    .choices([
        Choice::new("draft", "Draft").icon("edit"),
        Choice::new("review", "In Review").icon("clock"),
        Choice::new("published", "Published").icon("check"),
    ])
    .colors([
        ("draft", "gray"),
        ("review", "warning"),
        ("published", "success"),
    ])
    .solid()
    .size("sm")
    .grouped()
    .full_width()
```

---

## 3. Where Buttons Can Be Placed (Zero UI Override)

### A. Topbar Styled Links (`Panel.Links` / `Panel::links`)

Use `Link` for navigation (a path on this site such as `/` or `/admin/posts`, or `https://...`) or POST endpoints (`/sync` with `Post: true` / `.post()`).

```go
// Go
Panel.Links = []larakit.Link{
	{
		Label:      "Docs",
		Href:       "https://example.com/docs",
		Icon:       "book",
		Color:      "indigo",
		Variant:    "soft",
		Size:       "sm",
		Badge:      "New",
		BadgeColor: "success",
	},
	{
		Label:    "Quick Help",
		Href:     "/admin/help",
		Icon:     "help",
		Variant:  "ghost",
		IconOnly: true,
	},
}
```

```rust
// Rust
panel.links([
    Link::new("Docs", "https://example.com/docs")
        .icon("book")
        .color("indigo")
        .soft()
        .size("sm")
        .badge("New")
        .badge_color("success"),
    Link::new("Quick Help", "/admin/help")
        .icon("help")
        .ghost()
        .icon_only(),
])
```

### B. Topbar Native Server Actions (`TopbarActions` / `topbar_action`)

Runs a server handler via `POST /api/topbar/actions/{name}` with permission `topbar.action.{name}` (supports `Confirm`, `Danger`, `Ask` modal forms, `SlideOver`, and tenant context).

```go
// Go
p.TopbarAction(
	larakit.HeaderAction("clear-cache", "Clear Cache", func(ctx context.Context) (string, error) {
		return "Cache cleared.", nil
	}).Icon("refresh").Color("teal").Outline().Size("sm").Confirm("Clear all caches?"),
	larakit.HeaderAsk("broadcast", "Broadcast", func(ctx context.Context, in NoteInput) (string, error) {
		return "Sent: " + in.Text, nil
	}, larakit.TextInput("text").Label("Message")).Icon("send").Color("primary").Solid().Size("sm"),
)
```

```rust
// Rust
use larakit::action::Action;

panel
    .topbar_action(
        Action::new("clear-cache", "Clear Cache", |_: ()| async {
            Ok("Cache cleared.".to_owned())
        })
        .icon("refresh")
        .color("teal")
        .outline()
        .size("sm")
        .confirm("Clear all caches?"),
    )
    .topbar_action(
        Action::ask(
            "broadcast",
            "Broadcast",
            [TextInput::keyed("text").label("Message").required()],
            |_: (), input: NoteInput| async move { Ok(format!("Sent: {}", input.text)) },
        )
        .icon("send")
        .color("primary")
        .solid()
        .size("sm"),
    )
```

### C. Server Render Hook Buttons & Actions (`RenderHook` / `render_hook`)

Place link buttons (`HookButton` / `HookItem::button`) or interactive server actions (`HookAction` / `HookItem::action`, permission `hook.action.{name}`) into any of the **24 canonical render hooks** (e.g., `topbar.start`, `sidebar.footer`, `page.header.actions.before`, `table.toolbar.end`, `form.after`). On the sign-in page (`auth.login.before`, `auth.login.after`) a link button is as wide as the card and opens an `https://` address in the same tab; an action there stops the panel's start. A plugin's server part brings the same items: Go `Plugin.Hooks`, Rust `Plugin::render_hook`.

```go
// Go
p.RenderHook("topbar.start",
	larakit.HookButton("Status", "/status").
		Icon("check").Color("success").Soft().Size("xs").Badge("OK").BadgeColor("success"),
)
p.RenderHook("table.toolbar.end",
	larakit.HookAction(
		larakit.HeaderAction("sync-all", "Sync All", func(ctx context.Context) (string, error) {
			return "Synced.", nil
		}).Icon("refresh").Color("indigo").Outline().Size("sm"),
	).Allow(func(ctx context.Context) bool { return true }),
)
```

```rust
// Rust
panel
    .render_hook(
        "topbar.start",
        HookItem::button("Status", "/status")
            .icon("check")
            .color("success")
            .soft()
            .size("xs")
            .badge("OK")
            .badge_color("success"),
    )
    .render_hook(
        "table.toolbar.end",
        HookItem::action(
            Action::new("sync-all", "Sync All", |_: ()| async {
                Ok("Synced.".to_owned())
            })
            .icon("refresh")
            .color("indigo")
            .outline()
            .size("sm"),
        )
        .allow(|_req| true),
    )
```

### D. Resource & Page Header Actions

- **Resource header actions:** `Resource.HeaderActions(...)` (Go) / `Resource::header_actions([...])` (Rust). Rendered next to the "New" button above the table. Permission: `{screen}.action.{name}` (names must not collide with row action names).
- **Page header actions:** `Page.Actions(...)` (Go) / `Page::actions([...])` (Rust). Permission: `page.{page}.action.{name}` (or `{screen}.page.{page}.action.{name}` for `RecordPages`).

### E. Table Row Actions & Bulk Actions

- **Row actions:** `Resource.Actions(...)` / `Resource::actions([...])`.
  - `.InMenu()` / `.in_menu()` forces the action into the row's `⋮` dropdown menu.
  - `.Outside()` / `.outside()` keeps the action rendered inline in the row as its own button.
  - Leaving placement unset lets the table decide (multiple row actions collapse into `⋮` automatically).
  - `Resource.IconActions()` / `Resource::icon_actions()` renders row buttons as icons only when an icon is present.
- **Bulk actions:** `Resource.BulkActions(...)` / `Resource::bulk_actions([...])` (`action.NewBulk` / `Bulk::new`). Support full `.Color()`, `.Variant()` (`.Solid()`, `.Soft()`, `.Outline()`, `.Ghost()`, `.Link()`), `.Size()`, `.Icon()`, `.IconOnly()`.

### F. Built-In Resource Buttons (`ViewButton`, `EditButton`, New/Create, and the `button` Part)

- **`ViewButton` / `EditButton`:** Customize the built-in row View and Edit buttons using `larakit.Button` (Go) or `larakit::Button` (Rust):

```go
// Go
posts.
	ViewButton(larakit.Button{Color: "cyan", Variant: "ghost", Size: "sm", IconOnly: true}).
	EditButton(larakit.Button{Label: "Modify", Color: "indigo", Variant: "soft", Size: "xs", InMenu: true})
```

```rust
// Rust
posts
    .view_button(Button {
        color: "cyan",
        variant: "ghost",
        size: "sm",
        icon_only: true,
        ..Default::default()
    })
    .edit_button(Button {
        label: "Modify",
        color: "indigo",
        variant: "soft",
        size: "xs",
        in_menu: true,
        ..Default::default()
    })
```

- **Built-in New / Create button:** Rendered automatically whenever the resource has a `Form`, is not `Creatable(false)` / `.creatable(false)`, and `AllowCreate` / `{screen}.create` permits it (`data-lk="new"`, `solid` `primary` with `plus` icon and `table.new` translation key). To change its text, override `table.new` via `npx larakit lang publish`.
- **The `button` layout part:** To draw the panel's buttons with your own React component (e.g. extra Tailwind classes or an animation around `Default`):

```bash
npx larakit ui publish button
```
Then change `resources/js/larakit/components/parts/Button.tsx`, which draws `<props.Default {...props} />` until you do. It gets `ButtonProps` (from `@larakit/react`): the `<button>` attributes (`type`, `disabled`, `onClick`, `title`, `aria-label`, `children`) plus `tone?` (`primary` for a solid button, `danger`, `plain`), the button's `color?`, `variant?`, `size?`, `icon?`, `iconOnly?`, `data-lk` (which button: `save`, `new`, `action-<name>`...), and `data`, `partKey`, `Default`. The command also gives the part to the panel: Go `Parts: map[string]string{"button": "parts/Button"}`, Rust `.part("button", "parts/Button")`; or pass it for every panel with `larakit({ parts: { button: Button } })` in `resources/js/app.tsx`. Only the look changes: what a button does, and who may press it, stays on the server.

```tsx
// resources/js/larakit/components/parts/Button.tsx
import type { ButtonProps } from '@larakit/react';

export default function Button(props: ButtonProps) {
    return <props.Default {...props} className={`${props.className ?? ''} transition active:scale-95`} />;
}
```
