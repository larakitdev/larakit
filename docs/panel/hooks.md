---
title: Topbar & Render Hooks
description: Styled topbar links, native server topbar actions, all 22 render hook slots, and plugin hooks without overriding core UI components.
---

# Topbar & Render Hooks

Larakit lets you add navigation buttons, server-backed actions, status badges, announcement banners, and custom
components across the panel shell and resource views **without replacing core UI components**.

## Styled topbar links (`Link`)

Panel `Links` (and `UserMenu` items) support the full 12-color × 5-variant button system, optional badges, sizes,
icon-only tooltips, and CSRF-protected `POST` links.

```go
panel := &larakit.Panel{
	Name:   "Admin",
	Path:   "/admin",
	Access: func(r *web.Request) bool { return auth.Check(r) },
	Links: []larakit.Link{
		{
			Label:      "Docs",
			Href:       "https://larakit.com",
			Icon:       "book",
			Color:      "indigo",
			Variant:    "outline",
			Size:       "sm",
			Badge:      "New",
			BadgeColor: "success",
		},
		{
			Label:    "Clear cache",
			Href:     "/admin/clear-cache",
			Icon:     "refresh",
			Variant:  "ghost",
			IconOnly: true,
			Post:     true,
			Allow:    func(ctx context.Context) bool { return isAdmin(ctx) },
		},
	},
}
```

```rust
let panel = Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .links([
        Link::new("Docs", "https://larakit.com")
            .icon("book")
            .color("indigo")
            .outline()
            .size("sm")
            .badge("New")
            .badge_color("success"),
        Link::new("Clear cache", "/admin/clear-cache")
            .icon("refresh")
            .ghost()
            .icon_only()
            .post()
            .allow(|request| is_admin(request)),
    ]);
```

<!-- go -->
| Field | Values & behavior |
|---|---|
| `Label` | Required button text (used as tooltip when `IconOnly` is true) |
| `Href` | Path on this site (`/path`), panel hash route (`#/posts`), or `https://...` |
| `Icon` | Built-in or custom panel icon |
| `Color` | `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal`, `cyan` |
| `Variant` | Button visual style |
| `Size` | `xs`, `sm`, `md`, `lg` |
| `Badge` | Small badge rendered next to the link label |
| `BadgeColor` | Semantic tone for the badge |
| `IconOnly` | Hides the label and renders only the icon with tooltip (requires `Icon`) |
| `Post` | Sends a CSRF-protected `POST` to a path on your site (`/`) instead of navigating |
| `Allow` | Per-request visibility callback |
<!-- /go -->
<!-- rust -->
| Method | Values & behavior |
|---|---|
| `Link::new(label, _)` | Required button text (used as tooltip with `.icon_only()`) |
| `Link::new(_, href)` | Path on this site (`/path`), panel hash route (`#/posts`), or `https://...` |
| `.icon(name)` | Built-in or custom panel icon |
| `.color(tone)` | `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal`, `cyan` |
| `.variant(v)` / `.solid()`, `.soft()`, `.outline()`, `.ghost()`, `.link()` | Button visual style |
| `.size(size)` | `xs`, `sm`, `md`, `lg` |
| `.badge(text)` | Small badge rendered next to the link label |
| `.badge_color(tone)` | Semantic tone for the badge |
| `.icon_only()` | Hides the label and renders only the icon with tooltip (requires `.icon(...)`) |
| `.post()` | Sends a CSRF-protected `POST` to a path on your site (`/`) instead of navigating |
| `.allow(fn)` | Per-request visibility callback |
<!-- /rust -->

## Native `TopbarActions`

Unlike a `Link` (which navigates or hits a custom route), a `TopbarAction` is a first-class Larakit server action
mounted directly in the topbar. It supports confirmation dialogs, `Ask` modal forms, `SlideOver` drawers, button
styling, server-side `Authorize` callbacks, and automatic role permissions.

- **Endpoint:** `POST {p}/api/topbar/actions/{action}` (with `X-XSRF-TOKEN`)
- **Permission:** `topbar.action.{name}` (included in <!-- go -->`Panel.Permissions()`<!-- /go --><!-- rust -->`Panel::permissions()`<!-- /rust -->)

```go
panel := &larakit.Panel{
	Name:   "Admin",
	Path:   "/admin",
	Access: func(r *web.Request) bool { return auth.Check(r) },
}

panel.TopbarAction(
	larakit.HeaderAction("sync", "Sync", func(ctx context.Context) (string, error) {
		return "Synced.", nil
	}).Icon("refresh").Color("primary").Soft().Size("sm"),

	larakit.HeaderAsk("announce", "Announce", func(ctx context.Context, in NoteInput) (string, error) {
		return "Sent: " + in.Text, nil
	}, larakit.Textarea("text", "Message").Required()).
		Icon("message").
		SlideOver().
		ModalWidth("md"),
)
```

```rust
let sync = Action::new("sync", "Sync", |_: ()| async { Ok("Synced.".to_owned()) })
    .icon("refresh")
    .color("primary")
    .soft()
    .size("sm");

let announce = Action::ask(
    "announce",
    "Announce",
    [textarea("text", "Message", nothing).required()],
    |_: (), input: NoteInput| async move { Ok(format!("Sent: {}", input.text)) },
)
.icon("message")
.slide_over()
.modal_width("md");

let panel = Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .topbar_action(sync)
    .topbar_actions([announce]);
```

<!-- go -->
You can also set `TopbarActions: []action.Action[larakit.None]{...}` directly on the `Panel` struct.
<!-- /go -->

Topbar actions that the visitor lacks permission for—or whose `Authorize` callback returns false—are omitted from
`/api/panel` and rejected with `403` if called directly.

## All 22 render hook locations

Larakit exposes 22 canonical render hook slots (<!-- go -->`larakit.Hooks`<!-- /go --><!-- rust -->`larakit::HOOKS`<!-- /rust -->) across the shell and
every resource view. Unknown hook names fail <!-- go -->`Panel.Check()`<!-- /go --><!-- rust -->`Panel::check()`<!-- /rust --> at startup.

| Area | Hook name | Mount location | `place` context |
|---|---|---|---|
| **Topbar** | `topbar.start` | Left side of the topbar, after nav toggle / brand / tenant switcher | `topbar` |
| | `topbar.before-search` | Immediately before the global search trigger | `topbar` or `side` |
| | `topbar.after-search` | Immediately after the global search trigger | `topbar` or `side` |
| | `topbar.end` | Far right of topbar tools (or side-rail tools when `topbar: "off"`) | `topbar` or `side` |
| **Sidebar** | `sidebar.header` | Top header area of the sidebar (when `nav: "side"`) | `side` |
| | `sidebar.nav.start` | Inside sidebar navigation, before the first menu group or item | `side` |
| | `sidebar.nav.end` | Inside sidebar navigation, after the last menu group or item | `side` |
| | `sidebar.footer` | Bottom footer area of the sidebar | `side` |
| **Content** | `content.start` | Top of `<main>` content area, above the active screen/dashboard/page | — |
| | `content.end` | Bottom of `<main>` content area, below the active screen/dashboard/page | — |
| **Page header** | `page.header.actions.before` | Left of page and resource header action buttons | — |
| | `page.header.actions.after` | Right of page and resource header action buttons | — |
| **Table** | `table.toolbar.start` | Start of the resource table toolbar (before search/filters) | — |
| | `table.toolbar.end` | End of the resource table toolbar (after search/filters/export/import) | — |
| | `table.before` | Immediately above the resource table card (below tabs) | — |
| | `table.after` | Immediately below the resource table card (after pagination) | — |
| **Form** | `form.before` | Immediately above form fields (resource create/edit & page forms) | — |
| | `form.after` | Immediately below form fields (resource create/edit & page forms) | — |
| **Infolist** | `infolist.before` | Immediately above standalone infolist entries on record view | — |
| | `infolist.after` | Immediately below standalone infolist entries on record view | — |
| **Body** | `body.start` | Very top of the panel shell, above topbar/sidebar | — |
| | `body.end` | Very bottom of the panel shell, below `<main>` | — |

## Server-side `RenderHook` items (Zero JS)

You can populate any of the 22 hook slots directly from your panel's code with five native item types. Everything renders
with Larakit's own accessible React components and theme tokens—no JavaScript or plugin manifest required.

<!-- go -->
| Item type | Constructor | Extra options |
|---|---|---|
| **Button** | `larakit.HookButton(label, href)` | `Icon`, `Color`, `Variant`/`Solid`/`Soft`/`Outline`/`Ghost`/`Link`, `Size`, `Badge`, `BadgeColor`, `IconOnly`, `Post`, `Allow` |
| **Action** | `larakit.HookAction(a)` | Configured on the `Action`; `Allow` / `Authorize` + permission `hook.action.{name}` |
| **Badge** | `larakit.HookBadge(label)` | `Icon`, `Color`, `Href`, `Allow` |
| **Banner** | `larakit.HookBanner(title)` | `Description`, `Icon`, `Color`, `Allow` |
| **Text** | `larakit.HookText(text)` | `Icon`, `Color`, `Allow` |
<!-- /go -->
<!-- rust -->
| Item type | Constructor | Extra options |
|---|---|---|
| **Button** | `HookItem::button(label, href)` | `.icon`, `.color`, `.variant`/`.solid`/`.soft`/`.outline`/`.ghost`/`.link`, `.size`, `.badge`, `.badge_color`, `.icon_only`, `.post`, `.allow` |
| **Action** | `HookItem::action(action)` | Configured on the `Action`; `.allow` / `.authorize` + permission `hook.action.{name}` |
| **Badge** | `HookItem::badge(label)` | `.icon`, `.color`, `.href`, `.allow` |
| **Banner** | `HookItem::banner(title)` | `.description`, `.icon`, `.color`, `.allow` |
| **Text** | `HookItem::text(text)` | `.icon`, `.color`, `.allow` |
<!-- /rust -->

```go
deploy := larakit.HeaderAction("deploy", "Deploy", func(ctx context.Context) (string, error) {
	return "Deploy triggered.", nil
}).Icon("send").Color("success").Confirm("Deploy current build?")

panel.
	RenderHook("topbar.start",
		larakit.HookBadge("Staging").Icon("flag").Color("warning").Href("#/status"),
	).
	RenderHook("page.header.actions.after",
		larakit.HookAction(deploy),
	).
	RenderHook("form.before",
		larakit.HookBanner("Maintenance window").
			Description("Edits pause briefly at 02:00 UTC.").
			Icon("warning").Color("warning"),
	).
	RenderHook("body.end",
		larakit.HookText("Build 42").Icon("code").Color("gray").
			Allow(func(ctx context.Context) bool { return isAdmin(ctx) }),
	)
```

```rust
let deploy = Action::new("deploy", "Deploy", |_: ()| async {
    Ok("Deploy triggered.".to_owned())
})
.icon("send")
.color("success")
.confirm("Deploy current build?");

let panel = panel
    .render_hook(
        "topbar.start",
        HookItem::badge("Staging").icon("flag").color("warning").href("#/status"),
    )
    .render_hook("page.header.actions.after", HookItem::action(deploy))
    .render_hook(
        "form.before",
        HookItem::banner("Maintenance window")
            .description("Edits pause briefly at 02:00 UTC.")
            .icon("warning")
            .color("warning"),
    )
    .render_hook(
        "body.end",
        HookItem::text("Build 42")
            .icon("code")
            .color("gray")
            .allow(|request| is_admin(request)),
    );
```

Server-side action items execute via `POST {p}/api/hooks/actions/{action}` with `X-XSRF-TOKEN`, require the
`hook.action.{name}` permission, and validate action names for uniqueness across all render hooks at startup.

## Plugin client hooks (`api.hook`)

When you need custom interactive React UI in a hook slot—still without overriding any core Larakit component—use a
hook plugin.

### 1. Scaffold with the CLI

```bash
# Inspect all 22 hook slots
npx larakit hooks list

# Scaffold a local hook plugin in panel-hooks/
npx larakit hooks publish topbar.after-search table.toolbar.end
```

<!-- go -->
`larakit hooks publish` generates `larakit.json`, `assets/panel.js`, and the Go package binding (`hooks.go`).
<!-- /go -->
<!-- rust -->
`larakit hooks publish` generates `larakit.json`, `assets/panel.js`, and the crate binding (`src/lib.rs`).
<!-- /rust -->

### 2. Declare `"hooks"` in `larakit.json`

Every hook name a plugin registers must be listed in `"hooks"` (validated against [`protocol/plugin.schema.json`](../../protocol/plugin.schema.json)):

<!-- go -->
```json
{
  "id": "panel-hooks",
  "name": "Panel Hooks",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["go"],
  "script": "panel.js",
  "hooks": ["topbar.after-search", "table.toolbar.end"]
}
```
<!-- /go -->
<!-- rust -->
```json
{
  "id": "panel-hooks",
  "name": "Panel Hooks",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["rust"],
  "script": "panel.js",
  "hooks": ["topbar.after-search", "table.toolbar.end"]
}
```
<!-- /rust -->

### 3. Register with `api.hook(name, component)`

In `assets/panel.js`:

```js
export default ({ React, hook }) => {
  const h = React.createElement;

  hook('topbar.after-search', ({ hook: slotName, screen, place }) =>
    h('span', { className: 'text-xs muted', 'data-lk': 'hook-item' }, `${slotName} (${place || screen || 'dashboard'})`)
  );

  hook('table.toolbar.end', ({ screen }) =>
    h('span', { className: 'text-xs muted' }, `Table: ${screen}`)
  );
};
```

- Multiple plugins and server-side render hook items can target the same hook slot and render in order.
- Each plugin hook component is wrapped in a React error boundary, so a broken hook never crashes the panel.
- Calling `hook(name, ...)` for a name not listed in `larakit.json` fails plugin loading and reports the plugin name.

## Choosing the right customization layer

Prefer the lightest layer that solves your requirement:

1. **Native `Link` & topbar actions:** Use when you want styled links, POST shortcuts, or server-backed actions in the topbar. Zero JS, built-in permissions (`topbar.action.{name}`), and `Ask`/modal support.
2. **Server-side render hooks (<!-- go -->`HookButton` / `HookAction` / `HookBadge` / `HookBanner` / `HookText`<!-- /go --><!-- rust -->`HookItem::button` / `action` / `badge` / `banner` / `text`<!-- /rust -->):** Use when you want declarative buttons, actions, status badges, callout banners, or text in any of the 22 hook slots with zero JS.
3. **Plugin `api.hook(...)` (`npx larakit hooks publish`):** Use when you need custom interactive React state inside one of the 22 hook slots without touching core components.
4. **UI Slot Overrides (`npx larakit ui publish`):** Use only when you want to wrap or replace one of Larakit's 22 core UI components (`table`, `form`, `topbar`, `nav`, `button`, `modal`, etc.). Only one plugin may replace a given slot. See [Themes and layout](themes-and-layout.md#shadcn-style-theming--component-overrides) and [Plugins](../plugins.md).
