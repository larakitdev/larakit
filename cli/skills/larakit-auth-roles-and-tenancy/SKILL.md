---
name: larakit-auth-roles-and-tenancy
description: Guide to Larakit Access guards, built-in sign-in pages (Auth, password reset, profile), Login/Logout, User/Visitor, Can vs DB-backed Roles, SuperAdmins, opt-in RolesScreen, Multi-Tenancy (X-Larakit-Tenant, CurrentTenant/tenant), Notifications, and GloballySearchable.
---

# Larakit Auth, Roles, Multi-Tenancy & Topbar Tools

## 1. `Access`, `Auth`, `Login`, `User` & `Logout`

- **`Access` (required):** Runs on every HTML and `/api/*` request.
  - Refused HTML request -> redirects to the sign-in page (`Auth`'s, else `Login`), or aborts `403` with neither.
  - With `Auth`, a signed-in user whom `Access` refuses gets `403` (no redirect loop).
  - Refused `/api/*` request -> returns `401` JSON (`{"message":"Please sign in again.","login":"..."}`) so active forms stay open.
- **`Auth` (built-in sign-in, password reset, profile):** the panel's own pages, signed in through the app's session guard.
  - Go: `Auth: larakit.Auth[models.User]()` (`*larakit.AuthPages`); chain `.Path("/login")`, `.NoPasswordReset()`, `.NoProfile()`, `.Columns("name", "email")`. The app must append `auth.Session[models.User]{}` to the web middleware (new apps do). Takes the place of `Login`, `User` and `Logout` (`Auth` + `Login` fails `Check()`).
  - Rust: `.auth(larakit::auth::<User>())` (`larakit::AuthPages`); chain `.path("/login")`, `.no_password_reset()`, `.no_profile()`, `.columns("name", "email")`. `User`: `#[model] #[derive(Authenticatable)]`, guard `auth.session::<model::Users<User>>()`. `.auth(..)` + `.login(..)` fails `check()`.
  - Routes: `GET {path}/login` (default; `data-auth="login"` shell), `GET {path}/forgot-password`, `GET {path}/reset-password/{token}` (Go: route name `password.reset`), JSON `GET {path}/api/auth`, `POST {path}/api/auth/login|forgot|reset`, guarded `GET|POST {path}/api/profile`, `POST {path}/api/profile/password`, `POST {path}/logout`.
  - User menu gets "Profile" (`#/profile`, panel JSON `profile: true`) and "Log out". Sign-in: 5 wrong tries/min per email+IP -> `429`. Reset email: `ResetPasswordEmail` queued; same answer for unknown emails.
  - Texts are `auth.*` locale keys. Conformance: `protocol/conformance/auth.json`.
  - Add a user from the terminal: `npx larakit make user [--name --email --password]`, which runs the panel's own `larakit:user` command (Go `go run . larakit:user`, Rust `cargo run -- larakit:user`). It hashes the password with the app's hasher, refuses a taken email or a password under 8 characters, honours `Columns`/`.columns`, and prints the new id (add it to `SuperAdmins`/`.super_admins` with roles on). Without `Auth` it exits 1.
  - `npx larakit doctor` / `larakit:doctor` checks `APP_KEY`, the database, the users'/roles'/`jobs` tables, that someone can sign in, production mail/session/`APP_DEBUG`, a panel without `Can`/`Roles`, and, in production, a panel without `CSP` / `.csp(...)`. Problems exit 1, warnings don't.
- **`User` & `UserMenu` & `Logout`:**
  - Go: `User: func(r *web.Request) *larakit.Visitor`, `UserMenu: []larakit.Link{...}`, `Logout: auth.Logout`.
  - Rust: `.user(|req| async move { ... Ok(Some(Visitor { name, detail, avatar })) })`, `.user_menu([...])`, `.logout::<User>()`.

---

## 2. `Can` vs Database `Roles`

Larakit takes **either** `Can` (code gate) **or** `Roles` (database tables `larakit_roles`, `larakit_role_permissions`, `larakit_role_users`), never both:

### Option A: Code Gate (`Panel.Can` / `Panel::can`)
```go
// Go
p.Can = func(ctx context.Context, perm string) bool {
	return auth.User(ctx).HasPermission(perm)
}
```
```rust
// Rust
panel.can(|req, perm| user_has_permission(req, perm))
```

### Option B: Database-Backed `Roles`
Enable via `npx larakit roles install --super 1` or directly in code:

```go
// Go
p.Roles = &larakit.Roles{
	User:        auth.ID,
	SuperAdmins: []string{"1"},
	// Optional dynamic super check: Super: func(ctx context.Context) bool { ... }
}
```

```rust
// Rust
panel.roles(larakit::Roles::logged_in().super_admins(["1"]))
// Or custom user resolver + async super check:
// Roles::new(|req| async move { ... }).super_admin(|req| async move { ... })
```

#### Programmatic Role Helpers (Tenant-Aware)
- **Go:** `SaveRole(ctx, Role{Name, Label, Permissions, Tenant})`, `DeleteRole(ctx, name)`, `GiveRole(ctx, userID, roleName)`, `TakeRole(ctx, userID, roleName)`, `RolesOf(ctx, userID)`, `ListRoles(ctx)`. (Empty `Tenant` uses active `TenantID(ctx)` automatically.)
- **Rust:** `save_role(&role)`, `save_role_for_tenant(tenant, &role)`, `delete_role(name)`, `delete_role_for_tenant(tenant, name)`, `give_role(user, role)`, `give_role_for_tenant(tenant, user, role)`, `take_role(user, role)`, `take_role_for_tenant(tenant, user, role)`, `roles_of(user)`, `roles_of_for_tenant(tenant, user)`, `list_roles(tenant)`, `get_role_for_tenant(tenant, name)`.

---

## 3. Built-In `#/roles` Management Screen (`RolesScreen`)

Opt in to a ready-made UI screen for creating/editing/deleting DB roles and assigning permissions from `Panel.Permissions()`:

```go
// Go
p.RolesScreen(
	larakit.RolesScreenSlug("roles"),
	larakit.RolesScreenLabel("Roles & Permissions"),
	larakit.RolesScreenIcon("shield"),
	larakit.RolesScreenGroup("Access"),
	larakit.RolesScreenAllow(func(ctx context.Context) bool { return true }),
)
```

```rust
// Rust
panel.roles_screen()
// Or customized:
panel.roles_screen_with(
    RolesScreen::new()
        .label("Roles & Permissions")
        .icon("shield")
        .group("Access")
        .slug("roles")
        .allow(|_request| true),
)
```

- Automatically scopes roles to the active tenant when tenancy is enabled.
- Permissions: `{slug}.view`, `{slug}.create`, `{slug}.update`, `{slug}.action.delete`.
- Escalation guards (server-side, Go and Rust): permissions the visitor lacks are dropped on save; unknown permissions → 422; a role holding a permission the visitor lacks can't be updated or deleted (403, bulk delete skips it). `PUT /api/roles/{id}` needs `X-Larakit-Version` (428 without, 409 when stale).
- Give roles in a person's form with `RolesField("Roles")` (Go) / `larakit::roles_field("Roles")` (Rust). It needs `Roles` and the roles screen; only visitors with `{slug}.update` see it, roles stronger than the visitor are disabled, and nobody can change their own roles (422). Under the boxes it shows "What they can do": each permission the ticked roles give, with the roles that give it (field `props`: `grants`, `permissions`, `supers`).
- The permission list is grouped by screen/page/widget (any checkbox list whose choices have `Group` is). Saving a changed role asks first and lists added/removed permissions plus how many people have the role (`ConfirmChanges()` / `.confirm_changes()`, `affects` in `GET /api/roles/{id}`).
- "See the panel as this role" (row menu, `can.preview`) previews the panel with one role's permissions: the UI sends `X-Larakit-As: <role key>`, `/api/panel` answers `preview: {role, label}`, and every non-GET request gets 403. Only visitors who see the roles screen and hold every permission of the role may preview (403, 404 for an unknown role).

---

## 4. Multi-Tenancy (`Tenancy`)

Enable workspace switching in the topbar/sidebar (`tenantSwitcher` slot) and request-scoped tenant resolution:

1. Larakit runs your tenant resolver on authenticated requests to get allowed `[]Tenant` / `Vec<Tenant>`.
2. Active tenant is resolved from the `X-Larakit-Tenant` header (or `?tenant=` query fallback in Go), defaulting to the first allowed tenant when omitted.
3. **403 Guard:** Requesting an unknown or unauthorized tenant ID immediately rejects the request with `403 Forbidden`.
4. Read the active tenant anywhere (queries, actions, widgets, badges, roles) via:
   - Go: `t, ok := larakit.CurrentTenant(ctx)` or `id := larakit.TenantID(ctx)`
   - Rust: `larakit::tenant(req)` (`Option<&Tenant>`) or `larakit::tenant_id(req)` (`Option<&str>`)

```go
// Go
p.Tenancy(func(ctx context.Context) ([]larakit.Tenant, error) {
	return loadTenantsForUser(ctx)
})
```

```rust
// Rust
use larakit::{Tenancy, Tenant};

panel.tenancy(Tenancy::new(|req| async move {
    Ok(vec![
        Tenant::new("acme", "Acme Corp").slug("acme").color("primary"),
        Tenant::new("beta", "Beta Labs").avatar("/img/beta.png"),
    ])
}))
```

---

## 5. Notifications & Global Search

### Notifications Bell (`Notifications`)
Adds a bell icon to the topbar (permission: `"notifications"`, up to 100 items, optional polling):

```go
// Go
p.Notifications = &larakit.Notifications{
	List: func(ctx context.Context) ([]larakit.Notification, error) { ... },
	Read: func(ctx context.Context, ids []string, all bool) error { ... },
	Poll: 30 * time.Second,
}
```

```rust
// Rust
panel.notifications(
    Notifications::new(
        |req| async move { load_notifications(&req).await },
        |req, ids, all| async move { mark_read(&req, ids, all).await },
    )
    .poll(30),
)
```

### Global Search (⌘K)
Call `.GloballySearchable()` (Go) or `.globally_searchable()` (Rust) on any `Resource` (or `DataResource`) that has at least one searchable column (`GET {path}/api/search?q=...`, 2–100 chars, returns up to 5 results per screen).
