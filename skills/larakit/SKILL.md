---
name: larakit
description: Master overview and router for Larakit 0.5 admin panels in Laravel Go and Laravel Rust (server-described screens drawn as Inertia pages by the app's own Vite + React frontend with @larakit/react). Use when starting or installing a panel, upgrading from 0.4, choosing between Go/Rust APIs, or routing to specialized skills for buttons, hooks and layout parts, tables, forms, actions, infolists, widgets, auth/roles/tenancy, or plugins/CLI.
---

# Larakit Admin Panels (Go & Rust) — 0.5

Larakit builds server-driven admin panels for **Laravel Go** (`go.laravel.com` + `github.com/larakitdev/larakit-go`) and **Laravel Rust** (`laravel-rust` + the `larakit` crate). You describe screens, forms, actions and widgets in Go or Rust; both languages share one protocol (`protocol/panel.schema.json`, checked by the same `protocol/conformance` cases).

**How a page is drawn (0.5):** every panel address (`/admin`, `/admin/posts`, `/admin/posts/7/edit`, …) is an **Inertia page**. The server sends a page name (`larakit/Dashboard`, `larakit/Resource/Index`, `larakit/Page`, `larakit/Profile`, `larakit/Error`, `larakit/Auth/Login|ForgotPassword|ResetPassword`) and its props; the **app's own Vite + React frontend** draws it with the npm packages `@larakit/core` and `@larakit/react` (server-side rendering works with the app's Inertia SSR). So a panel app needs Node and a Vite build, like every Inertia app; a new `laravel new` app already has both. Small interactions (relation managers, actions, options, search, notifications, uploads) use the JSON endpoints under `{path}/api/`.

The frontend files install adds:
- `resources/js/pages/larakit/*.tsx` — 8 thin pages, each one line such as `export { ResourceIndex as default } from '@larakit/react/pages';`. Leave them as they are.
- `resources/js/app.tsx` — `larakit({ components, parts, plugins })` before `createInertiaApp` (all keys optional):

```tsx
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';

// The panel's own components (Component("...") / .component("..."), Parts / .part(...)) live in resources/js/larakit/components.
larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

void createInertiaApp({ serverHead: true });
```

- `resources/css/app.css` — `@import '@larakit/react/theme.css';` after Tailwind, and an `@source` line so Tailwind reads `@larakit/react`'s classes.

Removed in 0.5 (don't suggest them): the embedded React UI and "no Node, no build step", `#/...` hash addresses (old bookmarks are still redirected), Go `Panel.Favicon` / Rust `.favicon(...)` (put a `<link rel="icon">` in the root view), `Theme.Stylesheets` / `Theme { stylesheets }` (`@import` your CSS in `app.css`), `Plugin.Files` / `.files(...)` and `script`/`style` in `larakit.json` (plugins have a `ui` folder), Go `Login`/`Logout` and Rust `.login()`/`.logout::<U>()` (one `Auth` / `.auth(...)` setting), `DefaultCSP` / `larakit::CSP`, the `X-Larakit-As` / `X-Larakit-Tenant` headers and Go's `?tenant=` (role preview and tenant live in the session), `GET {path}/api/auth`, `npx larakit hooks publish`, `api.hook` script plugins. Response compression is the proxy's or framework's job, not Larakit's.

Docs: https://larakit.com/docs (each page in a Go and a Rust edition, e.g. `https://larakit.com/docs/latest/go/styling/frontend` or `.../latest/rust/styling/frontend`).

## Which Specialized Skill Do You Need?

| Task | Load Skill |
|---|---|
| Colors, variants, sizes, icon-only, topbar links, header/row/bulk/hook buttons | [`larakit-buttons`](../larakit-buttons/SKILL.md) |
| Customizing the panel: 22 render hooks, CSS theme tokens, locales, the 24 replaceable layout parts (`.tsx` components), the app's frontend | [`larakit-hooks-and-overrides`](../larakit-hooks-and-overrides/SKILL.md) |
| `Resource`, columns, formatting, tabs, summaries, inline editing, groups, reorder, CSV, filters, `Data` / `DataResource` | [`larakit-resources-and-tables`](../larakit-resources-and-tables/SKILL.md) |
| All 21 form fields, layout groups (`Section`, `Tabs`, `Wizard`, `Callout`, etc.), conditions, `form_with_request` | [`larakit-forms-and-fields`](../larakit-forms-and-fields/SKILL.md) |
| Row/Bulk/Header/Page/Topbar/Hook actions, `Ask` forms (with files), modals, `SlideOver`, permissions | [`larakit-actions-and-modals`](../larakit-actions-and-modals/SKILL.md) |
| Standalone `Infolist`, 11 entry types, `HasMany` / relation managers | [`larakit-infolists-and-relations`](../larakit-infolists-and-relations/SKILL.md) |
| Dashboards, custom `Page`s (widgets, `PageForm`, or your component with `Load`/`Calls`), `RecordPages`, a resource's own pages (`Pages` with `ListPage`/`EditPage`/... and `Load`; `PageComponent` deprecated), all widget types incl. `ComponentWidget`, `DateRange`, `WidgetFilter` | [`larakit-dashboards-and-widgets`](../larakit-dashboards-and-widgets/SKILL.md) |
| `Access`, the `Auth` sign-in setting (Larakit's pages or the app's), `User`, `Can` vs DB `Roles`, `RolesScreen`, role preview, multi-tenancy, notifications, global search | [`larakit-auth-roles-and-tenancy`](../larakit-auth-roles-and-tenancy/SKILL.md) |
| `npx larakit` CLI (install, upgrade, plugin add/update/new/test, …), `larakit.json`, plugins (Go module / Rust crate + `ui` folder), CSP | [`larakit-plugins-and-cli`](../larakit-plugins-and-cli/SKILL.md) |

---

## Quickstart Setup

### 1. Install into an existing Laravel Go or Rust project

Start from an app that `laravel new` made, with its React frontend.

```bash
npx larakit install
# Non-interactive, with DB-backed roles; the first admin becomes the super admin:
npx larakit install --yes --path /admin --roles --admin-email ada@example.com
# What it would change and run, without changing anything:
npx larakit install --dry-run
```

It asks three questions (panel path, roles, first admin), then runs steps: **Larakit added** (`go get` / `cargo add` + `@larakit/core` and `@larakit/react` at the same version), **Panel created** (`admin/admin.go` / `src/admin.rs`, with `Auth` and two starter widgets: a welcome card and a documentation card), **Frontend ready** (the thin pages, `larakit(...)` in `app.tsx`, the CSS lines in `app.css`; Inertia, React and Tailwind only if missing), **Built**, **Database ready** (migrations run without asking unless `APP_ENV=production`; `--migrate` says yes), **Admin created**. A failing step up to the build rolls every file back; when the database can't be reached the panel stays installed and a rerun does only what is missing. Then run `laravel dev` (it starts Vite, which also serves Inertia SSR in development) and open the panel. Supports Laravel Go and Laravel Rust 0.4.x; on another Laravel version `install` and `upgrade` stop and say to upgrade Laravel first (Laravel's upgrade skill). In Go the user type given to `larakit.Auth[U]()` implements `auth.Authenticatable` (`AuthIdentifier`, `AuthPassword`, `AuthRememberToken`, value receivers).

### Upgrade a 0.4 app

```bash
npx larakit@latest upgrade --dry-run   # shows each code change (file:line, old → new) and the "Do this yourself" list
npx larakit@latest upgrade   # @latest: an older copy npx/bunx kept upgrades only to its own version
```

Moves the Go module / Rust crate and `@larakit/*` together, one version at a time, with codemods (e.g. `Login: "/login"` → `Auth: larakit.AppAuth("/login")`, `.login(x)` → `.auth(larakit::app_auth(x))`, removed `DefaultCSP`/`larakit::CSP`, favicon → `<link rel="icon">`, stylesheets → `@import` in `app.css`, `panel-ui/` overrides → layout parts, plugin `script`/`style` → a `ui` folder), adds the frontend, refreshes the thin pages and plugin `ui` copies (an edited copy gets `<name>.new` beside it), builds and runs the doctor. A failing step or build rolls everything back. Details: `larakit-plugins-and-cli`.

### 2. Scaffold screens, pages, or widgets

```bash
npx larakit make resource Post        # from models.Post's fields: Go admin/resources/post/{resource,table,form}.go (package post); Rust src/admin/resources/post/{mod,table,form}.rs
npx larakit make page Settings          # admin/pages/settings.go | src/admin/pages/settings.rs + components/pages/Settings.tsx
npx larakit make widget RevenueChart    # admin/widgets/ | src/admin/widgets/ + components/widgets/RevenueChart.tsx (--stats: no component)
npx larakit discover       # rewrite the folders' list (admin/discovered.go | src/admin/discovered.rs) after adding files by hand
npx larakit make page Edit --resource orders --type edit   # resource's own page: pages/edit.go|rs + components/orders/Edit.tsx, added to Pages/.pages
npx larakit make user      # add who signs in, with Auth (--super-admin: also a super admin)
npx larakit user reset     # give someone who signs in a new password (--super-admin: also a super admin)
npx larakit doctor         # check versions, pages, components, plugins, settings, tables and users
```

The panel finds what is in its folders by itself: `make` writes there and rewrites the generated list, so it adds
nothing to the panel file. Go: `admin/resources/<pkg>/resource.go` (`func Resource()`), `admin/pages/*.go` (package
`pages`, exported funcs returning `*larakit.Page`), `admin/widgets/*.go` (package `widgets`, `*larakit.Widget`) →
`admin/discovered.go` with `discoveredScreens()`, `discoveredPages()`, `discoveredWidgets()`; the install-made panel
has `Screens: discoveredScreens(), Pages: discoveredPages(), Dashboard: append([]*larakit.Widget{...}, discoveredWidgets()...)`.
Rust: modules of `src/admin/resources/` (`pub fn resource()`), `src/admin/pages/` (`pub fn page()`),
`src/admin/widgets/` (`pub fn widget()`) → generated `mod.rs` files and `src/admin/discovered.rs` (trait `Discovered`,
`.discovered()` chains `.screen/.page/.widget`); the install-made `src/admin.rs` has `mod discovered; mod pages; mod
resources; mod widgets;`, `use discovered::Discovered;` and `.discovered()` after `.dashboard(...)`. Never edit the
generated files; after adding, renaming or removing a file there by hand, run `npx larakit discover`. Resources,
pages and widgets elsewhere (one-file layout before 0.6.0) stay registered by hand.

### 3. Minimal `Panel` in Go

```go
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
		// Sign-in page at /admin/login, password reset, and "Profile" in the user menu.
		Auth: larakit.Auth[models.User](),
		Screens: []larakit.Screen{
			Posts(),
		},
	}
}
```

Register in `bootstrap/app.go` under `Packages: []laravel.Package{ admin.Panel() }`.

### 4. Minimal `Panel` in Rust

```rust
use larakit::Panel;
use laravel::http::Request;

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request: &Request| {
        larakit::user_id(request).is_some()
    })
    // Sign-in page at /admin/login, password reset, and "Profile" in the user menu.
    .auth(larakit::auth::<crate::models::User>())
    .screen(posts())
}
```

Register in `src/app.rs` inside `with_providers`: `providers.add(crate::admin::panel());`.

---

## Server-Side Security Guarantees

Larakit enforces defense-in-depth on the server — UI hiding (`VisibleWhen`, `AllowSee`, hidden actions) is never trusted alone:

1. **Fail-Closed `Access` Guard:**
   - In Go, `Panel.Check()` fails at startup if `Panel.Access == nil`.
   - In Rust, `Panel::new(name, path, access)` requires an `access` closure.
   - A guest whom `Access` refuses is sent to the sign-in page of `Auth` (Larakit's own, `larakit.Auth[models.User]()` / `larakit::auth::<User>()`, or the app's, `larakit.AppAuth("/login").Logout("/logout")` / `larakit::app_auth("/login").logout("/logout")`): a page `GET` gets `302` and is kept as `url.intended`, an Inertia visit gets `409` + `X-Inertia-Location` (a full load). Without `Auth` every refused visitor gets `403`. A signed-in user whom `Access` refuses gets `403`. Refused `/api/*` requests return `401` JSON (`{"message":"Please sign in again.","login":"..."}`) so open forms stay intact.
2. **Security Headers; CSP is the app's (0.5):**
   - Every answer of the panel (its path, everything under it, and its own sign-in page; pages, JSON, redirects, error pages, whoever drew them) gets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `X-Robots-Tag: noindex`, unless the answer already has the header. Every `{p}/api/*` answer gets `Cache-Control: no-store`. Larakit appends this global middleware itself (checked by `protocol/conformance/headers.json`); nothing to configure.
   - No default Content-Security-Policy: `DefaultCSP` (Go) / `larakit::CSP` (Rust) are gone. The pages are drawn by the app's root view + Vite bundle, so the policy is the app's. Opt in with `Panel.CSP` (Go) / `.csp(policy)` (Rust): then every panel answer carries it. A policy set by the app's own middleware (e.g. a Vite nonce policy via `vite.WithCSPNonce` / `view::use_csp_nonce`) wins. `"-"` has no special meaning any more.
   - `larakit:doctor` warns in production when `Panel.CSP` / `.csp(...)` is empty; it can't see a policy set by middleware or a proxy. The recommended policy for a built Vite + Inertia + SSR app, and a nonce policy that also works with Vite's dev server, are at https://larakit.com/docs/latest/go/advanced/security (or `/rust/advanced/security`).
3. **Layered Server Authorization:**
   - Panel gate (`Panel.Can` / `Panel.Roles`) checks named permissions (`posts.view`, `posts.create`, `posts.update`, `posts.action.publish`, `topbar.action.sync`, `hook.action.purge`, `widget.overview`, `page.settings`, `notifications`) **before** resource/action/field callbacks (`AllowView`, `AllowViewRecord`, `AllowCreate`, `AllowUpdate`, `AllowDelete`, `Action.Authorize`, `Field.AllowSee`, `Field.AllowChange`). Both must agree. `Creatable(false)` / `.creatable(false)` takes creating away entirely: no `{screen}.create` permission, create addresses answer `404`.
4. **Server-Side Field Guarding & File Ownership:**
   - Fields marked `Hidden`, `HiddenOn`, `Disabled`, `DisabledOn`, `AllowSee(false)`, or `AllowChange(false)` have their server-side values restored before validation/saving.
   - Uploaded file paths are tracked in the user's session (`larakit.uploads`; action forms: `larakit.actionUploads`, bound to that action's address) or the existing record, so visitors cannot attach arbitrary storage paths (`422 Upload the file again.`).
5. **Startup Validation (`Check()`):**
   - Invalid paths, unknown icons, unknown colors/variants/sizes, non-sortable default sorts, unknown theme tokens, invalid plugin manifests, or duplicate names fail fast at boot.
6. **Role preview and tenant in the session:**
   - While a role preview is active (`POST {path}/preview`), every panel write (`POST`/`PUT`/`PATCH`/`DELETE`, except `{path}/preview`, `{path}/tenant` and `{path}/mode`) is refused: JSON `403` "This is a preview; nothing is saved.", or a flash + `303` back on Inertia routes. The tenant chosen with `POST {path}/tenant` is checked against the visitor's allowed tenants on every request. See `larakit-auth-roles-and-tenancy`.
7. **Error pages:** a `403`/`404`/`5xx` of a panel route reached by an Inertia request becomes `larakit/Error` inside the menu (a `403` reads as `404`); a full page load uses the app's own error page when it has one (the `ErrorPage` of the app's Go `inertia.Middleware`, or the app's Rust Inertia `error_page()`), else `larakit/Error`. Its body is the replaceable `error` layout part.
