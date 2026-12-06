---
name: larakit-hooks-and-overrides
description: Progressive customization ladder for Larakit panels — from zero-JS native Links/TopbarActions/RenderHooks and plugin JS hooks, to CSS theme tokens, locale overrides, and full 22-slot component replacement, plus the complete 22-hook reference table.
---

# Larakit Hooks, Themes, Locales & UI Overrides

Always prefer the **lightest layer** on the customization ladder that solves your requirement.

## The Progressive Customization Ladder

### Level 1: Native Server APIs (Zero JS)
Use Go or Rust directly — no JavaScript files, no plugin manifest, full server-side permissions & CSP safety:
- **Topbar `Links`:** Styled links & POST actions (`Panel.Links` / `Panel::links`).
- **Topbar `TopbarActions`:** Server actions & modal `Ask` forms (`Panel.TopbarAction` / `Panel::topbar_action`).
- **Native `RenderHook` items:** Attach `HookButton`, `HookAction`, `HookBadge`, `HookBanner`, or `HookText` (`HookItem::button|action|badge|banner|text` in Rust) to any of the **22 canonical hooks**:

```go
// Go
p.RenderHook("content.start",
	larakit.HookBanner("Scheduled maintenance").
		Description("Read-only mode starts at 02:00 UTC.").
		Icon("warning").
		Color("warning"),
)
```

```rust
// Rust
panel.render_hook(
    "content.start",
    HookItem::banner("Scheduled maintenance")
        .description("Read-only mode starts at 02:00 UTC.")
        .icon("warning")
        .color("warning"),
)
```

### Level 2: Plugin Render Hooks (`hooks` of a plugin's ui)
When you need custom interactive React UI inside a slot **without** replacing core Larakit components:

```bash
npx larakit hooks list
```

In `larakit.json`, list the hook names in `"hooks"` (validated against `protocol/plugin.schema.json`). In the plugin's
`ui/index.tsx` (copied into the app by `npx larakit plugin add`):

```tsx
import { definePlugin, type PluginHookProps } from '@larakit/react';

export default () => definePlugin({
  id: 'acme',
  hooks: {
    'topbar.end': ({ screen }: PluginHookProps) => <span className="text-xs text-muted">Screen: {screen || 'dashboard'}</span>,
  },
});
```

Multiple plugins can mount into the same hook slot cleanly (unlike `replaces`, which allows only one plugin per slot).
(`npx larakit hooks publish` was the 0.4 scaffold for a script plugin; 0.5 has no such command.)

### Level 3: CSS Theme Tokens & Your Own CSS (`larakit theme publish`)
Customize colors, radii, fonts, shadows, and dark mode without touching React:

```bash
npx larakit theme list
npx larakit theme publish ink   # writes resources/css/larakit-theme.css and imports it in resources/css/app.css
```

- **8 built-in presets:** `ink` (default), `petrol`, `cobalt`, `savanna`, `ocean`, `forest`, `mono`, `contrast`.
- **3 modes:** `system` (default), `light`, `dark`.
- **33 CSS tokens (`--lk-<token>`):**
  - Surfaces & Text: `bg`, `surface`, `surface-2`, `text`, `muted`, `border`, `ring`, `shadow`
  - Brand & Semantics: `primary`, `on-primary`, `accent`, `on-accent`, `info`, `success`, `warning`, `danger`
  - Chrome: `sidebar-bg`, `sidebar-text`, `sidebar-border`, `topbar-bg`, `topbar-border`
  - Charts: `chart`, `chart-2`, `chart-3`, `chart-4`
  - Radius & Typography: `radius`, `btn-radius`, `input-radius`, `card-radius`, `badge-radius`, `font`, `font-mono`, `space`
- Larakit puts built-in CSS inside `@layer base` and `@layer components`, so custom rules in a CSS file you import in `resources/css/app.css` (after Larakit's) override cleanly without `!important` using `[data-lk="..."]`, `[data-variant="..."]`, `[data-color="..."]`, `[data-size="..."]`.
- **Security rule:** Token values cannot contain `;`, `{`, `}`, `<`, `>`, or `url(`. (`Theme.Stylesheets` of 0.4 is gone: import your CSS in `app.css`.)

### Level 4: Locale & String Overrides (`larakit lang publish`)
Larakit ships **64 built-in languages** (including RTL: `ar`, `ckb`, `fa`, `he`, `ur`).

```bash
npx larakit lang list
npx larakit lang publish en tr --dir lang/vendor/larakit
```

- **Auto-discovery:** Larakit automatically loads `<locale>.json` from `lang/vendor/larakit/` (or `lang/larakit/`) when present (disable with `LangDir: "-"` in Go or `.no_lang_dir()` in Rust).
- **Panel configuration:**
  - Go: `Locale`, `LocaleOf`, `LangDir`, `LangFS`, `Translations`, `TranslationsOf`.
  - Rust: `.locale(...)`, `.locale_by(...)`, `.lang_dir(...)`, `.lang_fs(...)`, `.translations(...)`, `.translations_by(...)`, `.no_lang_dir()`.

### Level 5: Full Slot Component Override (`larakit ui publish`)
Replace or wrap any part of the layout (like shadcn local components), keeping Larakit's error boundary fallback to `Default`:

```bash
npx larakit ui list
npx larakit ui publish button tenantSwitcher
```

This writes `resources/js/larakit/components/parts/Button.tsx` and `TenantSwitcher.tsx`, each drawing Larakit's own
part until you change it, and registers them in the panel (Go `Parts: map[string]string{"button": "parts/Button", ...}`,
Rust `.part("button", "parts/Button")`):

```tsx
import type { TenantSwitcherProps } from '@larakit/react';

export default function TenantSwitcher(props: TenantSwitcherProps) {
    return <props.Default {...props} />;
}
```

`ui publish` also offers `brand` and `error` (24 parts in all). A plugin replaces a slot through `replaces` in
`larakit.json` and its ui instead.

When the side menu is narrowed to its icons, `brand` and `tenantSwitcher` get `rail: true` (`BrandProps.rail`,
`TenantSwitcherProps.rail`): draw only the picture there. An app `nav` has no narrow form; the narrow button goes away.

**All 22 Replaceable Slots (`larakit.Parts` / `larakit::PARTS`):**
- **Layout & Chrome:** `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`
- **Data Display:** `table`, `cell`, `badge`, `empty`, `pagination`, `filters`
- **Forms & Controls:** `form`, `field`, `button`, `section`, `tabs`, `modal`
- **Dashboard & Feedback:** `dashboard`, `widget`, `stat`, `toast`, `loading`

*(Note: Only one installed plugin may replace a given slot; `Panel.Check()` rejects two plugins replacing the same slot.)*

---

## Complete Table of All 22 Render Hooks

| Hook Name | Exact UI Mount Point | Context (`place` if set) |
|---|---|---|
| `topbar.start` | Left side of the topbar, after nav toggle / brand / tenant switcher | `topbar` |
| `topbar.before-search` | Immediately before the global search trigger | `topbar` or `side` |
| `topbar.after-search` | Immediately after the global search trigger | `topbar` or `side` |
| `topbar.end` | Far right of topbar tools (after user menu), or in side-rail tools when topbar is off | `topbar` or `side` |
| `sidebar.header` | Top of sidebar above navigation items (when `nav == "side"`) | `side` |
| `sidebar.nav.start` | Inside sidebar nav scroll area, before the first navigation group/link | `side` |
| `sidebar.nav.end` | Inside sidebar nav scroll area, after the last navigation group/link | `side` |
| `sidebar.footer` | Bottom footer area of the sidebar | `side` |
| `content.start` | Top of `<main>` content area, above the active screen/dashboard/page | — |
| `content.end` | Bottom of `<main>` content area, below the active screen/dashboard/page | — |
| `page.header.actions.before` | Left of page/resource header action buttons | — |
| `page.header.actions.after` | Right of page/resource header action buttons | — |
| `table.toolbar.start` | Start of the table toolbar (before search/filters) | — |
| `table.toolbar.end` | End of the table toolbar (after search/filters/export/import) | — |
| `table.before` | Above the table card (below header/tabs) | — |
| `table.after` | Below the table card (after pagination) | — |
| `form.before` | Above form fields inside resource create/edit & page forms (not infolist view) | — |
| `form.after` | Below form fields inside resource create/edit & page forms (not infolist view) | — |
| `infolist.before` | Above standalone infolist entries on record view | — |
| `infolist.after` | Below standalone infolist entries on record view | — |
| `body.start` | Very top of the panel shell (`<div class="min-h-screen ...">`), above topbar/sidebar | — |
| `body.end` | Very bottom of the panel shell, below `<main>` | — |
