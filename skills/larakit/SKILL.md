---
name: larakit
description: Master overview and router for Larakit admin panels in Laravel Go and Laravel Rust. Use when starting a panel, choosing between Go/Rust APIs, or routing to specialized skills for buttons, hooks, tables, forms, actions, infolists, widgets, auth/tenancy, or plugins/CLI.
---

# Larakit Admin Panels (Go & Rust)

Larakit builds server-driven admin panels for **Laravel Go** (`go.laravel.com` + `github.com/larakitdev/larakit-go`) and **Laravel Rust** (`laravel-rust` + `larakit`). Both languages share one JSON protocol (`protocol/panel.schema.json`) and one embedded React UI — **your app needs zero Node.js or frontend build step in production**.

## Which Specialized Skill Do You Need?

| Task | Load Skill |
|---|---|
| Colors, variants, sizes, icon-only, topbar links, header/row/bulk/hook buttons | [`larakit-buttons`](../larakit-buttons/SKILL.md) |
| Customizing chrome, 22 render hooks, CSS theme tokens, locales, 22 UI slot overrides | [`larakit-hooks-and-overrides`](../larakit-hooks-and-overrides/SKILL.md) |
| `Resource`, columns, formatting, tabs, summaries, inline editing, groups, reorder, CSV, filters, `DataScreen` / `DataResource` | [`larakit-resources-and-tables`](../larakit-resources-and-tables/SKILL.md) |
| All 21 form fields, layout groups (`Section`, `Tabs`, `Wizard`, `Callout`, etc.), conditions, `form_with_request` | [`larakit-forms-and-fields`](../larakit-forms-and-fields/SKILL.md) |
| Row/Bulk/Header/Page/Topbar/Hook actions, `Ask` forms, modals, `SlideOver`, permissions | [`larakit-actions-and-modals`](../larakit-actions-and-modals/SKILL.md) |
| Standalone `Infolist`, 11 entry types, `HasMany` / `Relation` managers | [`larakit-infolists-and-relations`](../larakit-infolists-and-relations/SKILL.md) |
| Dashboards, custom `Page`s, `PageForm`, `RecordPages`, all 8 widget types, `DateRange`, `WidgetFilter` | [`larakit-dashboards-and-widgets`](../larakit-dashboards-and-widgets/SKILL.md) |
| `Access` guard, `Auth` sign-in pages, `User`/`Logout`, `Can` vs DB `Roles`, `RolesScreen`, Multi-Tenancy, `Notifications`, global search | [`larakit-auth-roles-and-tenancy`](../larakit-auth-roles-and-tenancy/SKILL.md) |
| `npx larakit` CLI commands, `larakit.json` manifest, JS plugin `api`, Go/Rust plugin packaging, CSP | [`larakit-plugins-and-cli`](../larakit-plugins-and-cli/SKILL.md) |

---

## Quickstart Setup

### 1. Install into an existing Laravel Go or Rust project

```bash
bunx larakit install
# Non-interactive, with DB-backed roles; the first admin becomes the super admin:
bunx larakit install --yes --path /admin --roles --admin-email ada@example.com
# What it would change and run, without changing anything:
bunx larakit install --dry-run
```

New installs scaffold two starter widgets in Go `Panel.Dashboard` or Rust `.dashboard(...)`: a welcome card and a documentation card. Edit them in the generated panel file.

The installer supports Laravel Go and Laravel Rust 0.2.x. It adds the Go module or Rust crate and `@larakit/core` +
`@larakit/react`, writes the panel, the Inertia pages (`resources/js/pages/larakit/`) and the `larakit(...)` call in
`app.tsx`, builds, runs the migrations (asking only when `APP_ENV=production`; `--migrate` says yes) and creates the
first admin. A failing step rolls everything back; when the database can't be reached the panel stays installed and
a rerun does only what is missing. Then `laravel dev` (which starts Vite) and open the panel.

### 2. Scaffold screens, pages, or widgets

```bash
npx larakit make resource Post
npx larakit make page Settings
npx larakit make widget RevenueChart
npx larakit make user      # add who signs in, with Auth
npx larakit doctor         # check settings, tables and users
```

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
   - Refused HTML page requests from guests redirect to the sign-in page of `Auth` (Larakit's own, `larakit.Auth[models.User]()` / `larakit::auth::<User>()`, or the app's, `larakit.AppAuth("/login").Logout("/logout")` / `larakit::app_auth("/login").logout("/logout")`), keeping the page as `url.intended`, or abort `403` without `Auth`. A signed-in user whom `Access` refuses gets `403`. Refused `/api/*` requests return `401` JSON (`{"message":"Please sign in again.","login":"..."}`) so open forms stay intact.
2. **Security Headers; CSP is the app's (0.5):**
   - Every answer of the panel (its path, everything under it, and its own sign-in page; pages, JSON, redirects, error pages, whoever drew them) gets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `X-Robots-Tag: noindex`, unless the answer already has the header. Every `{p}/api/*` answer gets `Cache-Control: no-store`. Global middleware (Go `securityHeaders`, Rust `headers::SecurityHeaders`), checked by `protocol/conformance/headers.json`.
   - No default Content-Security-Policy: `DefaultCSP` (Go) / `larakit::CSP` (Rust) are gone. The pages are drawn by the app's root view + Vite bundle, so the policy is the app's. Opt in with `Panel.CSP` (Go) / `.csp(policy)` (Rust): then every panel answer carries it. A policy set by the app's own middleware (e.g. a Vite nonce policy via `vite.WithCSPNonce` / `view::use_csp_nonce`) wins. `"-"` has no special meaning any more.
   - `larakit:doctor` warns in production when `Panel.CSP` / `.csp(...)` is empty; it can't see a policy set by middleware or a proxy. See `docs/security.md` for the recommended policy for a built Vite + Inertia + SSR app.
3. **Layered Server Authorization:**
   - Panel gate (`Panel.Can` / `Panel.Roles`) checks named permissions (`posts.view`, `posts.create`, `posts.update`, `posts.action.publish`, `topbar.action.sync`, `hook.action.purge`, `widget.overview`, `page.settings`, `notifications`) **before** resource/action/field callbacks (`AllowView`, `AllowViewRecord`, `AllowCreate`, `AllowUpdate`, `AllowDelete`, `Action.Authorize`, `Field.AllowSee`, `Field.AllowChange`). Both must agree.
4. **Server-Side Field Guarding & File Ownership:**
   - Fields marked `Hidden`, `HiddenOn`, `Disabled`, `DisabledOn`, `AllowSee(false)`, or `AllowChange(false)` have their server-side values restored before validation/saving.
   - Uploaded file paths are tracked in the user's session (`larakit.uploads`) or existing record so visitors cannot attach arbitrary storage paths.
5. **Startup Validation (`Check()`):**
   - Invalid paths, unknown icons, unknown colors/variants/sizes, non-sortable default sorts, unknown theme tokens, invalid plugin manifests, or duplicate names fail fast at boot.
