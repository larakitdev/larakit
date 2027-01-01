---
name: larakit-auth-roles-and-tenancy
description: Guide to Larakit Access guards, sign-in (Auth: Larakit's own pages with password reset and profile, or the app's own sign-in via AppAuth), User/Visitor, Can vs DB-backed Roles, SuperAdmins, opt-in RolesScreen, role preview, Multi-Tenancy (the tenant kept in the session, CurrentTenant/tenant), Notifications, and GloballySearchable.
---

# Larakit Auth, Roles, Multi-Tenancy & Topbar Tools

## 1. `Access`, `Auth`, `User` & the user menu

- **`Access` (required):** Runs on every HTML and `/api/*` request.
  - Refused guest, with a sign-in (`Auth`) -> page `302` to the sign-in page; Inertia visit `409` + `X-Inertia-Location` (full load); a `GET` keeps its URL in the session as `url.intended`.
  - Refused `/api/*` request of a guest -> `401` JSON (`{"message":"Please sign in again.","login":"..."}`) so active forms stay open.
  - A signed-in user whom `Access` refuses gets `403` (no redirect loop). Without `Auth` every refused visitor gets `403`.
- **`Auth` is the one sign-in setting** (Go field `Auth larakit.SignIn`, Rust `.auth(impl Into<larakit::SignIn>)`), either:
  - **Larakit's own pages** (what `npx larakit install` writes; the frameworks' auth is typed by the user model, so this one line naming the model is the minimum):
    - Go: `Auth: larakit.Auth[models.User]()` (`*larakit.AuthPages`); chain `.Path("/login")`, `.NoPasswordReset()`, `.NoProfile()`, `.Columns("name", "email")`, `.OnSignIn(func(r *web.Request, user any) error)` (runs after a successful sign-in, once the session holds the user; `user` is the `*U` of `Auth[U]`; an error signs them back out and fails the response). The app must append `auth.Session[models.User]{}` to the web middleware (new apps do). No `User` needed.
    - Rust: `.auth(larakit::auth::<User>())` (`larakit::AuthPages`); chain `.path("/login")`, `.no_password_reset()`, `.no_profile()`, `.columns("name", "email")`, `.on_sign_in(|request: Request, user: User| async move { Ok(()) })` (runs after a successful sign-in, once the session holds the user; the closure's user type must be the `U` of `auth::<U>()`, which `Panel::check` enforces; an `Err` signs them back out and fails the response). `User`: `#[model] #[derive(Authenticatable)]`, guard `auth.session::<model::Users<User>>()`.
    - Signing in goes back to the `url.intended` page, else the panel.
    - **Finish every sign-in the app does itself** (a provider's callback) with Go `larakit.FinishSignIn(r, "/admin", &user, remember) *web.Response`, Rust `larakit::finish_sign_in(request, "/admin", user, remember).await` (`laravel::Result<Response>`), passwords on or off. It signs the user in, runs `OnSignIn` / `.on_sign_in` (an error signs them back out), and redirects to the `url.intended` page, else the panel.
      - The path is the panel's own `Path`, exactly. No panel there, a panel without Larakit's own pages, or another user type is an error, with nobody signed in.
      - The framework's login (Go `auth.Login`, Rust `Auth<User>::login`) still works in a callback but skips the hook, and would skip a second step after the sign-in. When moving a callback to the new function, remove its own copy of the hook's work.
    - **Another way to sign in:** put a button at the render hook `auth.login.after` (or `auth.login.before`), from the panel (Go `RenderHook`, Rust `.render_hook`) or a plugin (Go `Plugin.Hooks`, Rust `Plugin::render_hook`), that opens a route of the app. The callback finds the person only by the provider's id or by an email the provider verified (Go `profile.VerifiedEmail()`, Rust `profile.verified_email()`), never by an unverified email, then returns `FinishSignIn` / `finish_sign_in` as above. `Access` still decides who enters.
    - **A message on the sign-in page:** flash `larakit` = `{type: "danger" | "success", message}` with the framework's own Inertia flash and redirect to the sign-in page. It is shown once, as text, above the form. Larakit has no helper for it.
      - Go: `inertia.Flash(r, "larakit", map[string]string{"type": "danger", "message": "Only people of the shop may sign in."})`, then `return web.Redirect("/admin/login")` (`go.laravel.com/inertia`).
      - Rust: `inertia::flash("larakit", json!({ "type": "danger", "message": "Only people of the shop may sign in." }))?;`, then `Ok(Redirect::to("/admin/login"))` (`laravel::inertia`).
    - **Passwords off:** only a plugin turns them off (Go `Plugin.NoPassword`, Rust `Plugin::no_password()`), when the app asks for it with an option of the plugin; its start-up checks are in `larakit-plugins-and-cli`.
      - Sign-in page: no form, no "Remember me", no "Forgot your password?"; the flashed message and both hooks stay. `POST {path}/api/auth/login|forgot|reset` and `POST {path}/api/profile/password` answer 404. `GET {path}/forgot-password` and `/reset-password/{token}` redirect to the sign-in page; with `.NoPasswordReset()` / `.no_password_reset()` the two addresses stay the app's.
      - Profile: name and email stay, the password section is gone. People already signed in stay signed in. `OnSignIn` / `.on_sign_in` runs for callbacks that end with `FinishSignIn` / `finish_sign_in`. `larakit:user` still makes a user with a password, which the panel doesn't accept.
      - No emergency sign-in: with the provider down, change the option and deploy.
      - It covers this panel's own pages only. Another sign-in page of the app, or a second panel that shares the session and still takes passwords, is the app's to close. A resource's password field still saves a password.
  - **The app's own sign-in page:**
    - Go: `Auth: larakit.AppAuth("/login").Logout("/logout")` (`*larakit.AppSignIn`).
    - Rust: `.auth(larakit::app_auth("/login").logout("/logout"))` (`larakit::AppSignIn`).
    - The login may be a path or an `https://` URL; the logout must be a path. Larakit registers none of its sign-in, reset, profile or `{path}/logout` routes. "Log out" in the user menu POSTs (with CSRF) to the app's logout route; without `.Logout`/`.logout` there is no "Log out". The app's sign-in should end with Go `auth.RedirectIntended("/admin")` / Rust `Redirect::intended(...)` to land back on the panel page. The user menu (and so its "Log out") is drawn only with `User`/`.user(...)`.
  - Conformance: `protocol/conformance/signin.json` (both ways, none, and passwords off).
  - Routes: `GET {path}/login` (default; Inertia page `larakit/Auth/Login`, props `auth`), `GET {path}/forgot-password`, `GET {path}/reset-password/{token}` (Go: route name `password.reset`), JSON `POST {path}/api/auth/login|forgot|reset`, guarded `GET|POST {path}/api/profile`, `POST {path}/api/profile/password`, `POST {path}/logout`.
  - User menu gets "Profile" (`{path}/profile`, Inertia page `larakit/Profile`; panel JSON `profile: true`) and "Log out". Sign-in: 5 wrong tries/min per email+IP (IPv6: per /64 network) -> `429`. Reset email: `ResetPasswordEmail` queued; same answer for unknown emails.
  - Texts are `auth.*` locale keys. Conformance: `protocol/conformance/auth.json`.
  - Add a user from the terminal: `npx larakit make user [--name --email --password] [--super-admin]`, which runs the panel's own `larakit:user` command (Go `go run . larakit:user`, Rust `cargo run -- larakit:user`). With `--password` left out it reads `LARAKIT_USER_PASSWORD` (a flag shows in the process list and the shell history), else asks. It hashes the password with the app's hasher, refuses a taken email or a password under 8 characters, honours `Columns`/`.columns`, and prints the new id (with roles on, `--super-admin` of the CLI adds it to `SuperAdmins`/`.super_admins` in the panel file). Without `Auth` it exits 1.
  - Give someone a new password: `npx larakit user reset [--email --password] [--super-admin]`, or in the app `larakit:user --reset --email a@b.c` (Go `go run . larakit:user --reset`, Rust `cargo run -- larakit:user --reset`; password from `--password`, `LARAKIT_USER_PASSWORD`, or asked). It hashes the password and ends their sessions. Never write a plain password to the users' table: sign-in compares a hash.
  - `npx larakit doctor` / `larakit:doctor` checks `APP_KEY`, the database, the users'/roles'/`jobs` tables, that someone can sign in, passwords that aren't hashed (a warning), production mail/session/`APP_DEBUG`, a panel without `Can`/`Roles`, and, in production, a panel without `CSP` / `.csp(...)`; in Go, a form's `fill` that never copies a field of `In` to the model's field of the same name (a warning). With passwords off it skips the unhashed passwords and what the reset emails need (the `jobs` table, `MAIL_MAILER`), and instead of who can sign in it says "Passwords are off: a plugin signs people in at /admin/login. The users' table has 2 people." Problems exit 1, warnings don't.
- **`User` & `UserMenu`:** ("Log out" comes from `Auth`, see above)
  - Go: `User: func(r *web.Request) *larakit.Visitor`, `UserMenu: []larakit.Link{...}`.
  - Rust: `.user(|req| async move { ... Ok(Some(Visitor { name, detail, avatar })) })`, `.user_menu([...])`.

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
Enable with `npx larakit install --roles` (the first admin it creates becomes the super admin), `npx larakit roles install --super 1` on an installed panel, or directly in code. Both commands also turn the Roles screen on (Go: `return &larakit.Panel{...}` becomes `p := &larakit.Panel{...}` + `return p.RolesScreen()`; Rust: `.roles_screen()` inside the `// larakit:roles` lines); `roles install` on a panel with roles but no screen adds only the screen, and `roles remove` takes both away:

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
- **Go:** `SaveRole(ctx, Role{Name, Label, Permissions, Tenant})`, `DeleteRole(ctx, name)`, `GiveRole(ctx, userID, roleName)`, `TakeRole(ctx, userID, roleName)`, `RolesOf(ctx, userID)`, `ListRoles(ctx)`, `GetRole(ctx, name)` (nil when missing). (Empty `Tenant` uses active `TenantID(ctx)` automatically.)
- **Rust:** `save_role(&role)`, `save_role_for_tenant(tenant, &role)`, `delete_role(name)`, `delete_role_for_tenant(tenant, name)`, `give_role(user, role)`, `give_role_for_tenant(tenant, user, role)`, `take_role(user, role)`, `take_role_for_tenant(tenant, user, role)`, `roles_of(user)`, `roles_of_for_tenant(tenant, user)`, `list_roles()`, `list_roles_for_tenant(tenant)`, `get_role(name)`, `get_role_for_tenant(tenant, name)`.

---

## 3. Built-In Roles Screen at `{path}/roles` (`RolesScreen`)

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

- Automatically scopes roles to the active tenant when tenancy is enabled. A role saved without a tenant gives nothing then, also to a visitor without a tenant.
- Permissions: `{slug}.view`, `{slug}.create`, `{slug}.update`, `{slug}.action.delete`.
- Escalation guards (server-side, Go and Rust): permissions the visitor lacks are dropped on save; unknown permissions → 422; a role holding a permission the visitor lacks can't be updated or deleted (403, bulk delete skips it). `PUT /api/roles/{id}` needs `X-Larakit-Version` (428 without, 409 when stale).
- Give roles in a person's form with `RolesField()` (Go) / `larakit::RolesField::make()` (Rust). It needs `Roles` and the roles screen; only visitors with `{slug}.update` see it, roles stronger than the visitor are disabled, and nobody can change their own roles (422). Under the boxes it shows "What they can do": each permission the ticked roles give, with the roles that give it (field `props`: `grants`, `permissions`, `supers`).
- The permission list is grouped by screen/page/widget (any checkbox list whose choices have `Group` is). Saving a changed role asks first and lists added/removed permissions plus how many people have the role (`ConfirmChanges()` / `.confirm_changes()`, `affects` in `GET /api/roles/{id}`). Deleting roles asks first and says how many people have each one (`affects` of each row in `GET /api/roles`). Roles can't be chosen on all pages at once; bulk delete takes `{ids}` only.
- "See the panel as this role" (row menu, `can.preview`) previews the panel with one role's permissions: `POST {path}/preview` keeps the role in the session (`DELETE {path}/preview` ends it; the 0.4 `X-Larakit-As` header is ignored), `/api/panel` answers `preview: {role, label}`, and every panel write except `{path}/preview`, `{path}/tenant` and `{path}/mode` is refused (JSON `403` "This is a preview; nothing is saved.", or a flash + `303` back on Inertia routes; plugin routes run only `GET`). A preview of a role that no longer exists, or that the visitor may no longer preview, ends by itself. Only visitors who see the roles screen and hold every permission of the role may preview (403, 404 for an unknown role).

---

## 4. Multi-Tenancy (`Tenancy`)

Enable workspace switching in the topbar/sidebar (`tenantSwitcher` slot) and request-scoped tenant resolution:

1. Larakit runs your tenant resolver on authenticated requests to get allowed `[]Tenant` / `Vec<Tenant>`.
2. Active tenant is the one kept in the session by `POST {path}/tenant` (`{"tenant": "2"}` + CSRF), while it is still in the visitor's list; otherwise the first allowed tenant (a tenant taken away ends quietly). Pages, reloads, new tabs and SSR all see it (`larakit.tenancy.active` in the page props; nothing in localStorage). Choosing a tenant ends a role preview. The 0.4 `X-Larakit-Tenant` header and Go's `?tenant=` are ignored.
3. **403 Guard:** Choosing an unknown or unauthorized tenant ID with `POST {path}/tenant` answers `403 Forbidden` and changes nothing.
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
	Unread: func(ctx context.Context, ids []string) error { ... },           // optional: "Mark as unread"
	Delete: func(ctx context.Context, ids []string, all bool) error { ... }, // optional: remove one, "Clear all"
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
    .unread(|req, ids| async move { mark_unread(&req, ids).await }) // optional: "Mark as unread"
    .delete(|req, ids, all| async move { delete(&req, ids, all).await }) // optional: remove one, "Clear all"
    .poll(std::time::Duration::from_secs(30)),
)
```

- The ids come from the browser: every callback must limit itself to the visitor's own notifications. `all` in Delete also covers the ones beyond the 100 shown; nothing asks for confirmation.
- **Buttons on a notification** (at most 3; a link or a server action, never both):
  - Go: `Notification.Actions: []larakit.NotificationAction{{Label: "View", Href: "/admin/orders/7", Icon: "eye"}, {Label: "Ship", Name: "ship", Color: "success", Confirm: "Ship it?", KeepUnread: false}}` and `Notifications.Act: func(ctx context.Context, id, action string) error`.
  - Rust: `Notifications::with_actions(list, read)` instead of `new`, whose `list` gives `Vec<(Notification, Vec<NotificationAction>)>`; `NotificationAction::link(label, href)` or `NotificationAction::new(name, label)` with `.icon(..)`, `.color(..)`, `.confirm(..)`, `.keep_unread()`; and `.act(|request, id, action| async move { Ok(()) })`.
  - `POST {path}/api/notifications/act` `{id, action}` runs a button only when the visitor's own list has it (404 otherwise), then marks the notification as read unless it keeps unread. `Act` must still check that this visitor may do it. Buttons that can't work (a name without `Act`, a bad address, a fourth one) are left out and logged once.
- Without `Unread` / `Delete` the bell doesn't draw their buttons (`notifications.unread` / `notifications.delete` are false in the panel) and `POST {path}/api/notifications/unread|delete` answers 404. Both take `{ids}` (at most 100), delete also `{all: true}`, and answer with the new list.

### Global Search (⌘K)
Call `.GloballySearchable()` (Go) or `.globally_searchable()` (Rust) on any `Resource` (or `DataResource`) that has at least one searchable column (`GET {path}/api/search?q=...`, 2–100 chars, returns up to 5 results per screen).
