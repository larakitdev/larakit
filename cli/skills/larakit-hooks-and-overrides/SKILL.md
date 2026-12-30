---
name: larakit-hooks-and-overrides
description: Progressive customization ladder for Larakit 0.5 panels — native Links/TopbarActions/RenderHooks, plugin ui hooks, CSS theme tokens and your own CSS in app.css, locale overrides, the app's Vite + React frontend (larakit({ components, parts, plugins }) in app.tsx), the 24 replaceable layout parts (Go Parts, Rust .part(), app.tsx parts, item .component()/.props()) with their @larakit/react props types and precedence, plus the complete 24-hook reference table.
---

# Larakit Hooks, Themes, Locales & UI Overrides

Always prefer the **lightest layer** on the customization ladder that solves your requirement.

## The Progressive Customization Ladder

### Level 1: Native Server APIs (Zero JS)
Use Go or Rust directly — no `.tsx` files, no plugin manifest, full server-side permissions:
- **Topbar `Links`:** Styled links & POST actions (`Panel.Links` / `Panel::links`).
- **Topbar `TopbarActions`:** Server actions & modal `Ask` forms (`Panel.TopbarAction` / `Panel::topbar_action`).
- **Native `RenderHook` items:** Attach `HookButton`, `HookAction`, `HookBadge`, `HookBanner`, or `HookText` (`HookItem::button|action|badge|banner|text` in Rust) to any of the **24 canonical hooks**:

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

A plugin's server part brings the same items for any hook, with no `ui` folder and no entry in `larakit.json`: Go
`Plugin.Hooks []larakit.RenderHook`, Rust `Plugin::render_hook(hook, item)`. At each hook the panel's items come first, then
the plugins' items in the order of the panel's plugins, then the plugins' React components. Action names are unique
across the panel and its plugins (permission `hook.action.{name}`).

**Around the sign-in form:** `auth.login.before` and `auth.login.after` are in the card of Larakit's own sign-in page
(Go `larakit.Auth[...]()`, Rust `larakit::auth::<...>()`). A panel with `AppAuth` / `app_auth`, or without `Auth`, never
draws them; filling them there is not an error.

```go
// Go
p.RenderHook("auth.login.after",
	larakit.HookText("or"),
	larakit.HookButton("Sign in with Google", "/auth/google/redirect").Outline(),
)
```

```rust
// Rust
panel
    .render_hook("auth.login.after", HookItem::text("or"))
    .render_hook(
        "auth.login.after",
        HookItem::button("Sign in with Google", "/auth/google/redirect").outline(),
    )
```

- Every item but an action. An action stops the panel's start: `larakit: hook "auth.login.after" can't have an action, since nobody is signed in there`.
- Buttons and banners fill the card's width, text and badges are centered. A button's `https://` address opens in the same tab (elsewhere a new one).
- `Allow` / `.allow(...)` decides per request, without a signed-in user.
- The route behind the button, and the message it may flash under `larakit`: see `larakit-auth-roles-and-tenancy`.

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

Several plugins can mount into the same hook. A hook component draws only if the plugin's `larakit.json` lists the hook and
the app passes the plugin to `larakit({ plugins })`. (`npx larakit hooks publish` and `api.hook(...)` script plugins were
0.4; 0.5 has neither. For your own app's React in a hook spot, use a small local plugin, or replace a layout part.)

At `auth.login.before` and `auth.login.after` a component gets `hook` and `screen: "login"`, and no `panel`. It must be
self-contained: `useLarakit()` and the plugin's guarded routes don't work for a guest. If it fails, nothing is drawn in
its place.

### Level 3: CSS Theme Tokens & Your Own CSS (`larakit theme publish`)
Customize colors, radii, fonts, shadows, and dark mode without touching React:

```bash
npx larakit theme list
npx larakit theme publish ink   # writes resources/css/larakit-theme.css and imports it in resources/css/app.css
```

- **8 built-in presets:** `ink` (default), `petrol`, `cobalt`, `savanna`, `ocean`, `forest`, `mono`, `contrast`.
- **3 modes:** `system` (default), `light`, `dark`. With `system`, the visitor's choice is kept by the server: `POST {path}/mode` `{"mode": "light"|"dark"|"system"}` (+ CSRF, 204, 422 otherwise; allowed during a role preview) sets or removes the encrypted `larakit_mode` cookie, one for the whole app. `/api/panel`, the `larakit` prop and the sign-in pages' `auth` prop then carry `mode: "light"|"dark"` (left out for the system), so Inertia SSR draws the page in it. A fixed theme mode wins. The kit puts the drawn mode on the root `.larakit` as `data-lk-theme`; `theme.css` and a published theme use it (or `prefers-color-scheme`) until the script sets `data-lk-mode` on `<html>`. The root `.larakit` also carries the theme's `data-lk-preset`, which the preset rules of `theme.css` follow until then, and the theme's own tokens (`tokens` + the drawn mode's, with `on-primary` for a hex `primary`, `chart` and `ring` filled in) as an inline `style` of `--lk-*` variables, dropped once `useTheme` has set them on `<html>`. With no drawn mode, a color token that differs between `light` and `dark` is written `light-dark(<light>, <dark>)`; other differing tokens and ones only one mode sets wait for the script. A theme file published before 0.6.0 lacks those dark selectors: publish it again.
- **33 CSS tokens (`--lk-<token>`):**
  - Surfaces & Text: `bg`, `surface`, `surface-2`, `text`, `muted`, `border`, `ring`, `shadow`
  - Brand & Semantics: `primary`, `on-primary`, `accent`, `on-accent`, `info`, `success`, `warning`, `danger` (the text on a solid `info` or `success` is black or white by itself, whichever reads better)
  - Chrome: `sidebar-bg`, `sidebar-text`, `sidebar-border`, `topbar-bg`, `topbar-border`
  - Charts: `chart`, `chart-2`, `chart-3`, `chart-4`
  - Radius & Typography: `radius`, `btn-radius`, `input-radius`, `card-radius`, `badge-radius`, `font`, `font-mono`, `space`
- Larakit's styles are `@larakit/react/theme.css`, imported in `resources/css/app.css` after Tailwind and compiled by the app's Tailwind. They sit in `@layer base` and `@layer components`, so rules in your own CSS (imported in `app.css` after Larakit's) win without `!important`, e.g. on `[data-lk="..."]`, `[data-variant="..."]`, `[data-color="..."]`, `[data-size="..."]`.
- Server side, the preset and mode are chosen with Go `Theme: larakit.Theme{...}` / Rust `.theme(Theme { ... })`.
- **Security rule:** Token values cannot contain `;`, `{`, `}`, `<`, `>`, or `url(`. (`Theme.Stylesheets` / `Theme { stylesheets }` of 0.4 are gone: `@import` your CSS in `app.css`.)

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
- **Labels made from keys (`labels.<key>`):** a column label made from its key (Go `TextColumn("published_at")`/`IconColumn`/`ImageColumn`/`ColorColumn`, Rust `TextColumn::make(Post::published_at)`/`TextColumn::computed("user.name", ...)` and the other `::make`) is looked up per request as the text `labels.<key>`, the key as written (`labels.published_at`, `labels.user.name`), in any of the sources above (lang file `{"labels.published_at": "Yayın tarihi"}`, Go `Translations: {"tr": {"labels.published_at": "Yayın tarihi"}}`, Rust `.translations("tr", [("labels.published_at", "Yayın tarihi")])`); missing → the English made label. Used in the table, CSV export headers and dashboard `List`/`list` heads. A label written with Go `.Label(...)` / Rust `.label(...)` or an old constructor's label argument is never looked up. Larakit's shipped locales have no `labels.*` keys: they are the app's.

### Level 5: Layout Parts — Your Own `.tsx` Components (`larakit ui publish`)
Every part of the layout (24: `brand`, the 22 below, `error`) can be drawn by the app's own React component in
`resources/js/larakit/components/` (like shadcn local components). The component gets Larakit's own drawing as
`props.Default`, so it can wrap it, change it, or draw everything itself.

```bash
npx larakit ui list
npx larakit ui publish button tenantSwitcher
```

This writes `resources/js/larakit/components/parts/Button.tsx` and `TenantSwitcher.tsx`, each drawing Larakit's own
part until you change it, and gives the parts to them in the panel:

```go
// Go, in the larakit.Panel literal (paths below resources/js/larakit/components, without .tsx)
Parts: map[string]string{"button": "parts/Button", "tenantSwitcher": "parts/TenantSwitcher"},
```

```rust
// Rust
panel.part("button", "parts/Button").part("tenantSwitcher", "parts/TenantSwitcher")
```

```tsx
// resources/js/larakit/components/parts/TenantSwitcher.tsx
import type { TenantSwitcherProps } from '@larakit/react';

export default function TenantSwitcher(props: TenantSwitcherProps) {
    return <props.Default {...props} />;
}
```

An unknown part name stops the app at startup; `larakit:doctor` / `npx larakit doctor` checks the files exist.
A part can also be given in `resources/js/app.tsx`, for every panel and with no server change:

```tsx
import { larakit } from '@larakit/react';
import Empty from './larakit/components/parts/Empty';

larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), parts: { empty: Empty } });
```

**What a part's component gets:** the props of Larakit's drawing (typed per part in `@larakit/react`, all collected in
`LayoutPartProps`), plus `data` (`{}` for layout parts; an item's `.props(...)` for `cell`/`field`/`section`),
`partKey`, and `Default`. `<props.Default {...props} />` draws the layer under it.

| Part | Props type | Gets (besides `data`, `partKey`, `Default`) |
|---|---|---|
| `brand` | `BrandProps` | `name`, `logo?`, `href`, `rail?` |
| `nav` | `NavProps` | `items: NavItem[]` (`name`, `label`, `href`, `current`, `icon?`, `group?`) |
| `topbar` | `TopbarProps` | `title`, `user?` (`name`, `email?`) |
| `tenantSwitcher` | `TenantSwitcherProps` | `tenants`, `active?`, `choose(tenant)`, `rail?` |
| `header` | `HeaderProps` | `title`, `actions` |
| `breadcrumb` | `BreadcrumbProps` | `items` (`label`, `href?`; the last is the page) |
| `table` | `TableProps` | `columns`, `rows`, `sort?`, `sortBy(column)`, `Cell`, `Actions` |
| `cell` | `CellProps` (= `ColumnCellProps`) | `value`, `row`, `column` |
| `badge` | `BadgeProps` | `color?`, `children` |
| `empty` | `EmptyProps` | `text` |
| `pagination` | `PaginationProps` | `page`, `lastPage`, `total`, `from`, `to`, `go(page)` |
| `filters` | `FiltersProps` | `filters`, `values`, `set(filter, value)`, `Filter` |
| `form` | `FormProps` | `fields`, `mode`, `values`, `errors`, `children` (the laid-out fields), `Field` |
| `field` | `FieldProps` | `field`, `id`, `path`, `error?`, `required?`, `disabled?`, `children` (the input) |
| `button` | `ButtonProps` | `<button>` attributes + `tone?` (`primary`, `plain`, `danger`), `color?`, `variant?`, `size?`, `icon?`, `iconOnly?`, `data-lk` |
| `section` | `SectionProps` | `heading?`, `description?`, `place`, `children` (section, fieldset, wizard step cards) |
| `tabs` | `TabsProps` | `tabs` (`name`, `label`, `badge?`, `color?`, `wrong?`), `active`, `select(name)`, `children?` (list tabs and form tabs) |
| `modal` | `ModalProps` | `title`, `width`, `close()`, `footer?`, `children` |
| `dashboard` | `DashboardProps` | `widgets`, `Widget` |
| `widget` | `WidgetProps` | `widget`, `children` |
| `stat` | `StatProps` | `stat`, `href?` |
| `toast` | `ToastProps` | `type` (`success`/`danger`), `message`, `close()` |
| `loading` | `LoadingProps` | `kind` (`page`, `table`, `form`, `widget`) |
| `error` | `ErrorProps` | `status`, `title`, `message`, `home`, `retry?` (only when the page failed); the body of `larakit/Error` |

When the side menu is narrowed to its icons, `brand` and `tenantSwitcher` get `rail: true`: draw only the picture.
An app `nav` has no narrow form, so the narrow button goes away.

**One item of its own:** a column, field, form group or action can have its own component, which replaces every
layer of the part for that item. Go `Component("posts/Title")` + `Props(map[string]any{"max": 40})`, Rust
`.component("posts/Title")` + `.props(json!({"max": 40}))`; the component gets the props as `data`
(`ColumnCellProps`, `FieldInputProps` — only the input, Larakit keeps the label/helper/error —, `SectionProps`,
`ActionButtonProps`). Whole pages and widgets can be drawn by the app's components too: a panel page (Go `Page.Component(...)` +
`Load` + `Calls`, Rust `.component(...)` + `.load(...)` + `.calls(...)`; props `PageProps`), one of a resource's pages
(Go `Pages(larakit.EditPage[models.Order]("orders/Edit").Load(...))`, Rust `.pages([ResourcePage::edit("orders/Edit").load(...)])`;
props `ResourcePageProps<R, T>` with `Default` and `data`; `PageComponent`/`.page_component` are deprecated), and
a widget (Go `ComponentWidget(...)`, Rust `component_widget(...)`; props `ComponentWidgetProps`). `npx larakit make page`
/ `make widget` scaffold them; see `larakit-dashboards-and-widgets`.

**Who draws a part**, from the top: the item's own component → the server's Go `Parts` / Rust `.part(...)` →
`larakit({ parts })` in `app.tsx` → plugins that list the part in `replaces` (the later in `larakit({ plugins })`
above the earlier; several plugins may replace one part). Each layer's `Default` draws the one under it, down to
Larakit's; a plugin component that throws falls back to the layer under it. `brand` and `error` are the app's only
(plugins can't replace them).

**Part name lists:** Go `larakit.Parts` / Rust `larakit::PARTS` (the 22 a plugin may replace), Go `larakit.LayoutParts`
/ Rust `larakit::LAYOUT_PARTS` (all 24):
- **Layout & Chrome:** `brand`*, `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`
- **Data Display:** `table`, `cell`, `badge`, `empty`, `pagination`, `filters`
- **Forms & Controls:** `form`, `field`, `button`, `section`, `tabs`, `modal`
- **Dashboard & Feedback:** `dashboard`, `widget`, `stat`, `toast`, `loading`, `error`*

(* app only.) Docs: https://larakit.com/docs/latest/go/styling/layout-parts and https://larakit.com/docs/latest/go/styling/frontend
(swap `go` for `rust`).

### The app's frontend in short
- Pages are Inertia pages drawn by `@larakit/react`; the 8 thin pages in `resources/js/pages/larakit/` just re-export
  them (`export { ResourceIndex as default } from '@larakit/react/pages';`). Don't edit them; replace parts instead.
- `larakit({ components, parts, plugins })` in `app.tsx`, before `createInertiaApp`. The `import.meta.glob` must stay in
  an app file so Vite finds the components. `larakitReady()` (from `@larakit/react`) resolves when the lazy components
  are loaded; an SSR entry may await it before drawing the first page.
- Development: `laravel dev` runs Vite (HMR for parts and plugin copies). Production: the app's normal `vite build`
  (+ SSR build if it uses SSR). `@larakit/core`/`@larakit/react` must be the same version as the Go module / Rust
  crate (`npx larakit doctor` checks).
- `larakit.Version()` / `larakit::version()` give the Larakit version the server is built with.

---

## Complete Table of All 24 Render Hooks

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
| `body.start` | Very top of the panel shell, above topbar/sidebar | — |
| `body.end` | Very bottom of the panel shell, below `<main>` | — |
| `auth.login.before` | In the card of Larakit's own sign-in page, below a flashed message and above the form (no actions) | none |
| `auth.login.after` | In the card of Larakit's own sign-in page, below the form (no actions) | none |
