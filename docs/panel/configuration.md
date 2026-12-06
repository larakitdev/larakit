---
title: Configuration
description: Every setting of a panel, from its name and address to the user menu, links and notifications.
---

# Configuration

A panel has a name, an address and a rule for who may enter. Everything else is optional: the screens and the
dashboard, sign-in and "Log out", a logo, the user menu, links and a bell for notifications.

<!-- go -->
A panel is a `*larakit.Panel` struct; name the fields you set.
<!-- /go -->
<!-- rust -->
A panel is a builder: `Panel::new` takes the three required settings, and a method adds each of the others.
<!-- /rust -->

```go
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}
```

```rust
pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .screen(posts())
}
```

## All settings

<!-- go -->
| Field | What it does |
|---|---|
| `Name` | The name in the browser's tab, and at the top of the menu when there is no logo |
| `Path` | Where the panel lives, such as `/admin` |
| `Access` | Who may enter. Required |
| `Auth` | The panel's own sign-in page, password reset and profile. See [Signing in](#signing-in) |
| `Login` | Where people sign in, on a page of your own. See [Signing in](#signing-in) |
| `Logout` | Puts "Log out" in the user menu |
| `User` | Who is using the panel. Turns on the user menu |
| `UserMenu` | More lines for the user menu |
| `Links` | Buttons in the topbar |
| `Notifications` | A bell in the topbar |
| `Logo`, `LogoDark` | A picture in place of the name, and the one for dark mode |
| `Favicon` | The picture in the browser's tab |
| `Icons` | Icons of your own. See [Navigation](navigation.md#icons-of-your-own) |
| `Screens` | The [resources](../resources/overview.md), in the order of the menu |
| `Dashboard` | The widgets of the first page. See [Dashboards](../dashboards.md) |
| `Dates` | A date filter on the dashboard. See [Dashboards](../dashboards.md) |
| `Theme` | Colors, fonts and dark mode. See [Themes and layout](themes-and-layout.md) |
| `Layout` | Menu placement, form mode and loading skeleton delay. See [Themes and layout](themes-and-layout.md#layout) |
| `Locale`, `LocaleOf` | UI language and automatic RTL. See [Localization](localization.md) |
| `LangDir`, `LangFS`, `Translations` | Vendor/custom language overrides and extra locales. See [Localization](localization.md) |
| `CSP` | A Content Security Policy for the panel's answers; none unless you set it |
| `Can` | Permissions by name. See [Permissions](../permissions.md) |
| `Roles` | Roles kept in the database. See [Permissions](../permissions.md) |
| `RolesScreen(...)` | Built-in `#/roles` management screen. See [Permissions](../permissions.md#built-in-roles-screen) |
| `Tenancy(...)` | Multi-tenant workspace switcher and scoping. See [Multi-tenancy](tenancy.md) |
| `Plugins` | Plugins. See [Plugins](../plugins.md) |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Panel::new`, first argument | The name in the browser's tab, and at the top of the menu when there is no logo |
| `Panel::new`, second argument | Where the panel lives, such as `/admin` |
| `Panel::new`, third argument | Who may enter. Required |
| `.auth(larakit::auth::<User>())` | The panel's own sign-in page, password reset and profile. See [Signing in](#signing-in) |
| `.login(path)` | Where people sign in, on a page of your own. See [Signing in](#signing-in) |
| `.logout::<User>()` | Puts "Log out" in the user menu |
| `.user(...)` | Who is using the panel. Turns on the user menu |
| `.user_menu([...])` | More lines for the user menu |
| `.links([...])` | Buttons in the topbar |
| `.notifications(...)` | A bell in the topbar |
| `.logo(path)`, `.logo_dark(path)` | A picture in place of the name, and the one for dark mode |
| `.favicon(path)` | The picture in the browser's tab |
| `.icon(name, path)` | Icons of your own. See [Navigation](navigation.md#icons-of-your-own) |
| `.screen(screen)` | The [resources](../resources/overview.md), in the order of the menu |
| `.dashboard([...])` | The widgets of the first page. See [Dashboards](../dashboards.md) |
| `.dates(days)` | A date filter on the dashboard. See [Dashboards](../dashboards.md) |
| `.theme(...)` | Colors, fonts and dark mode. See [Themes and layout](themes-and-layout.md) |
| `.layout(...)` | Menu placement, form mode and loading skeleton delay. See [Themes and layout](themes-and-layout.md#layout) |
| `.locale(code)`, `.locale_by(fn)` | UI language and automatic RTL. See [Localization](localization.md) |
| `.lang_dir(dir)`, `.translations(...)` | Vendor/custom language overrides and extra locales. See [Localization](localization.md) |
| `.csp(policy)` | A Content Security Policy for the panel's answers; none unless you set it |
| `.can(...)` | Permissions by name. See [Permissions](../permissions.md) |
| `.roles(...)` | Roles kept in the database. See [Permissions](../permissions.md) |
| `.roles_screen()`, `.roles_screen_with(...)` | Built-in `#/roles` management screen. See [Permissions](../permissions.md#built-in-roles-screen) |
| `.tenancy(...)` | Multi-tenant workspace switcher and scoping. See [Multi-tenancy](tenancy.md) |
| `.plugin(plugin)` | Plugins. See [Plugins](../plugins.md) |

Call `.screen(...)` and `.plugin(...)` once for each screen or plugin. `.user_menu(...)`, `.links(...)` and
`.dashboard(...)` take the whole list at once.
<!-- /rust -->

## Name and path

`Path` is made of lowercase letters, digits and dashes, in one or more parts that each start with `/`: `/admin`,
`/backoffice`, `/blog/admin`. Any other path stops the application.

The panel's page is at the path itself. Its JSON is below `{path}/api/`, and "Log out" posts to `{path}/logout`.
Inside the page, addresses start with `#`, such as `/admin#/posts`.

## Access

`Access` runs on every request to the panel. It decides who may enter at all; [permissions](../permissions.md) decide
what they may do inside.

<!-- go -->
A panel without `Access` refuses to start: registering it fails with `larakit: Panel.Access is required`. So a panel
is never open by accident.

`auth.Check(r)` from go.laravel.com tells whether a user is logged in on the request. A rule can ask more. It can read
the user, here a field `IsAdmin` of your own `User` model:
<!-- /go -->
<!-- rust -->
`Panel::new` takes it as its third argument, so a panel is never open by accident.

`larakit::user_id(request)` gives the id of the user logged in on the request, or `None` for a guest. A rule can ask
more. It can compare the id with a list:
<!-- /rust -->

```go
Access: func(r *web.Request) bool {
	user := auth.User[models.User](r)
	return user != nil && user.IsAdmin
},
```

```rust
const ADMINS: &[&str] = &["1", "2"];

Panel::new("Blog", "/admin", |request| {
    larakit::user_id(request).is_some_and(|id| ADMINS.contains(&id))
})
```

<!-- rust -->
The rule is not async, so it can't load the user from the database. Use `user_id` there, and keep finer rules for
[permissions](../permissions.md).
<!-- /rust -->

## Signing in

The panel can have its own sign-in page. Name the model of your application's session guard:

```go
Auth: larakit.Auth[models.User](),
```

```rust
.auth(larakit::auth::<User>())
```

<!-- rust -->
`User` is a model that derives `Authenticatable`, with the session guard registered for it with
`auth.session::<model::Users<User>>()`.
<!-- /rust -->

Then:

- A guest who opens the panel goes to its sign-in page, at the panel's path and `/login`, such as `/admin/login`. It
  has the panel's name, logo, colors and language. After signing in, they come back to the panel.
- Someone who is signed in but whom `Access` refuses gets 403, rather than the sign-in page again.
- "Forgot your password?" asks for an email and sends a link to choose a new password. The answer is the same
  whether or not the email has an account. The link works once, for an hour.
- The user menu shows who is signed in, with "Profile" and "Log out". "Profile" opens `#/profile`, where people change
  their name and email, and their password after typing the current one.
- Five wrong passwords in a minute, for an email from one address, make the next try wait.

Each part is a setting:

```go
Auth: larakit.Auth[models.User]().
	Path("/login").            // the sign-in page, in place of /admin/login
	NoPasswordReset().         // no "Forgot your password?"
	NoProfile().               // no "Profile" in the user menu
	Columns("name", "email"), // the columns of the name and the email
```

```rust
.auth(
    larakit::auth::<User>()
        .path("/login")            // the sign-in page, in place of /admin/login
        .no_password_reset()       // no "Forgot your password?"
        .no_profile()              // no "Profile" in the user menu
        .columns("name", "email"), // the columns of the name and the email
)
```

Add the first person who signs in from the command line. It asks for the name, the email and the password:

```bash
npx larakit make user
```

That runs the panel's own <!-- go -->`go run . larakit:user`<!-- /go --><!-- rust -->`cargo run -- larakit:user`<!-- /rust --> command. See
[the command line](../cli.md#make-user).

The reset link is an email on your application's queue, so the application needs a mailer and a queue worker. The
link opens `{path}/reset-password/{token}`.
<!-- go -->
That page's route is named `password.reset`, the name Laravel Go builds reset links from. If your application has a
route of that name already, use `NoPasswordReset()`.
<!-- /go -->

With <!-- go -->`Auth`<!-- /go --><!-- rust -->`.auth(...)`<!-- /rust -->, the panel needs no <!-- go -->`User`, `Logout` or `Login`<!-- /go --><!-- rust -->`.user(...)`, `.logout::<User>()` or `.login(...)`<!-- /rust -->.
A <!-- go -->`User`<!-- /go --><!-- rust -->`.user(...)`<!-- /rust --> of your own still decides what the user menu shows.

### A sign-in page of your own

To use your application's own sign-in page, leave <!-- go -->`Auth`<!-- /go --><!-- rust -->`.auth(...)`<!-- /rust --> out and give the panel its address. Without
either, a visitor that `Access` refuses gets a 403 page. With it, they are sent to your sign-in page, and the panel's
JSON requests answer 401. Then the UI keeps an open form as it is, and asks the visitor to sign in again in another
tab, so nothing they typed is lost. This is true with <!-- go -->`Auth`<!-- /go --><!-- rust -->`.auth(...)`<!-- /rust --> too.

```go
Login: "/login",
```

```rust
.login("/login")
```

## The user menu

`User` says who is using the panel. With it, the topbar has a menu with the person's name, a line below it and a
picture. Without it, or when it gives nothing, there is no user menu.

```go
User: func(r *web.Request) *larakit.Visitor {
	user := auth.User[models.User](r)
	if user == nil {
		return nil
	}
	return &larakit.Visitor{Name: user.Name, Detail: user.Email}
},
Logout:   auth.Logout,
UserMenu: []larakit.Link{{Label: "Profile", Href: "/profile", Icon: "user"}},
```

```rust
.user(|request| async move {
    let user: Option<User> = request.user().await?;
    Ok(user.map(|u| Visitor {
        name: u.name,
        detail: u.email,
        ..Default::default()
    }))
})
.logout::<User>()
.user_menu([Link::new("Profile", "/profile").icon("user")])
```

A `Visitor` has:

<!-- go -->
| Field | What it is |
|---|---|
| `Name` | The person's name |
| `Detail` | A line below the name, such as an email address |
| `Avatar` | The address of a picture. Without one, the initials are shown |
<!-- /go -->
<!-- rust -->
| Field | What it is |
|---|---|
| `name` | The person's name |
| `detail` | A line below the name, such as an email address |
| `avatar` | The address of a picture. Without one, the initials are shown |
<!-- /rust -->

`Logout` puts "Log out" at the end of the user menu. It sends a POST to `{path}/logout`, which signs the person out
and sends them to the sign-in page, or to `/` without one.
<!-- go -->
Pass a function that signs out, usually `auth.Logout`.
<!-- /go -->
<!-- rust -->
Name your user type: `.logout::<User>()`. It must implement `laravel::auth::Authenticatable`.
<!-- /rust -->

`UserMenu` adds lines above "Log out", such as a profile page. They are [links](#links).

## Links

`Links` are buttons in the topbar. A link with an icon shows only the icon, with its label as a tooltip.

```go
Links: []larakit.Link{
	{Label: "Website", Href: "/", Icon: "globe"},
	{Label: "Help", Href: "https://example.com/help", Icon: "help",
		Allow: func(ctx context.Context) bool { return auth.Check(ctx) }},
},
```

```rust
.links([
    Link::new("Website", "/").icon("globe"),
    Link::new("Help", "https://example.com/help")
        .icon("help")
        .allow(|request| larakit::user_id(request).is_some()),
])
```

<!-- go -->
| Field | What it does |
|---|---|
| `Label` | The text. Required |
| `Href` | A path on this site such as `/profile`, a panel address such as `#/posts`, or an address that starts with `https://` |
| `Icon` | A [built-in icon](navigation.md#built-in-icons) or one of your own |
| `Post` | Sends a POST with the CSRF token instead of opening the address. `Href` must then be a path on this site |
| `Allow` | Who sees the link. The default is everyone in the panel |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Link::new(label, _)` | The text. Required |
| `Link::new(_, href)` | A path on this site such as `/profile`, a panel address such as `#/posts`, or an address that starts with `https://` |
| `.icon(name)` | A [built-in icon](navigation.md#built-in-icons) or one of your own |
| `.post()` | Sends a POST with the CSRF token instead of opening the address. The address must then be a path on this site |
| `.allow(...)` | Who sees the link. The default is everyone in the panel |
<!-- /rust -->

A link without a label, or with any other kind of address, stops the application. The same goes for an unknown icon.

`Allow` only hides the link. The page it points to must check for itself.

## Logo and favicon

Without a logo, the panel shows its name at the top of the menu. `Logo` puts a picture there instead, and `LogoDark`
is the one used in dark mode. `Favicon` is the picture in the browser's tab.

```go
Logo:     "/img/logo.svg",
LogoDark: "/img/logo-dark.svg",
Favicon:  "/img/icon.svg",
```

```rust
.logo("/img/logo.svg")
.logo_dark("/img/logo-dark.svg")
.favicon("/img/icon.svg")
```

Each is a path on your own site, starting with `/`, such as a file in your application's public folder. Another site's
address stops the application. When the menu is narrowed to icons, the first letter of the name shows instead.

## Notifications

`Notifications` puts a bell in the topbar, with a count of unread notifications. Your application keeps them, such as
in a table; Larakit asks for them and tells you which ones were read.

```go
Notifications: &larakit.Notifications{
	List: func(ctx context.Context) ([]larakit.Notification, error) {
		return []larakit.Notification{
			{ID: "1", Title: "Post published", Icon: "check", Color: "success", Href: "#/posts", At: time.Now()},
		}, nil
	},
	Read: func(ctx context.Context, ids []string, all bool) error { return nil },
	Poll: time.Minute,
},
```

```rust
.notifications(
    Notifications::new(
        |_request| async {
            Ok(vec![Notification {
                id: "1".into(),
                title: "Post published".into(),
                icon: "check".into(),
                color: "success".into(),
                href: "#/posts".into(),
                at: Timestamp::now(),
                ..Default::default()
            }])
        },
        |_request, _ids, _all| async { Ok(()) },
    )
    .poll(Duration::from_secs(60)),
)
```

<!-- go -->
| Field | What it does |
|---|---|
| `List` | The visitor's notifications, newest first. At most 100 are shown |
| `Read` | Marks the visitor's notifications as read: the ones in `ids`, or all of them when `all` is true |
| `Poll` | Looks for new ones this often. Without it, only when the panel opens |

`List` and `Read` must only touch the visitor's own notifications. Both are required.

A `Notification` has `ID`, `Title`, `Body`, `Icon`, `Color`, `Href`, `At` and `Read`. `Color` is one of `gray`,
`primary`, `info`, `success`, `warning` or `danger`. `Href` is an address as for a [link](#links); a click opens it and
marks the notification as read. A notification without `Href` is marked as read when it is clicked. A notification
without `At` gets the current time.
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Notifications::new`, first argument | The visitor's notifications, newest first. At most 100 are shown |
| `Notifications::new`, second argument | Marks the visitor's notifications as read: the ones in `ids`, or all of them when `all` is true |
| `.poll(every)` | Looks for new ones this often. Without it, only when the panel opens |

Both functions must only touch the visitor's own notifications.

A `Notification` has `id`, `title`, `body`, `icon`, `color`, `href`, `at` and `read`. `color` is one of `gray`,
`primary`, `info`, `success`, `warning` or `danger`. `href` is an address as for a [link](#links); a click opens it and
marks the notification as read. A notification without `href` is marked as read when it is clicked. Set `at`
yourself.
<!-- /rust -->

The bell has a permission of its own, `notifications`. See [Permissions](../permissions.md).

## Content Security Policy

Larakit sends no Content Security Policy of its own. The panel's pages are drawn by your root view and your Vite
bundle, so only your application knows what they load. Give the panel a policy with <!-- go -->`CSP`<!-- /go --><!-- rust -->`.csp(...)`<!-- /rust -->, and every
answer of the panel carries it:

```go
CSP: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
```

```rust
.csp("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
```

A policy that your own middleware sets wins over this one. [Security](../security.md#content-security-policy)
explains which policy fits a Vite and Inertia app, in development and in production, and what else the panel sends.

## Checking a panel

When the application starts, it checks the panel: the path, `Access`, the theme and layout, every screen, widget,
link, icon and plugin. A panel that fails stops the application with a message that names the problem. Call the same
check in a test, so a mistake shows before you deploy:

```go
func TestPanel(t *testing.T) {
	if err := admin.Panel().Check(); err != nil {
		t.Fatal(err)
	}
}
```

```rust
#[test]
fn panel_is_valid() {
    crate::admin::panel().check().unwrap();
}
```

<!-- go -->
`Permissions()` lists every permission of the panel by name. See [Permissions](../permissions.md).
<!-- /go -->
<!-- rust -->
`.permissions()` lists every permission of the panel by name. See [Permissions](../permissions.md).
<!-- /rust -->
