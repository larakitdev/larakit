---
title: Signing in
description: Larakit's own sign-in, password reset and profile pages, or your application's own sign-in.
---

# Signing in

A panel needs to know who is signed in, and where guests go to sign in. One setting decides it: the panel can have
its own sign-in pages, or send guests to your application's sign-in page. Either way it uses your application's
session, so whoever is signed in to the application is signed in to the panel.

## The panel's own sign-in

This is what `npx larakit install` writes for a new application. The panel gets a sign-in page, "Forgot your
password?" and a profile page:

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access: func(r *web.Request) bool { return auth.Check(r) },
		// Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
		Auth: larakit.Auth[models.User](),
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
}
```

<!-- go -->
`models.User` is the model your application's session guard signs in, the one in
`m.Web.Append(auth.Session[models.User]{})` in `bootstrap/app.go`. The panel needs to be told the model: it signs
people in, checks passwords and changes profiles through the guard, and the guard works with that one type. The model
implements `auth.Authenticatable` (`AuthIdentifier`, `AuthPassword`, `AuthRememberToken`), as the `User` of a new
Laravel Go application does.
<!-- /go -->
<!-- rust -->
`User` is the model your application's session guard signs in, the one in
`auth.session::<model::Users<User>>()` in `src/app.rs`, and it derives `Authenticatable`. The panel needs to be told
the model: it signs people in, checks passwords and changes profiles through the guard, and the guard works with
that one type.
<!-- /rust -->

### What people see

- A guest who opens any page of the panel, such as `/admin/posts?filter.status=draft`, goes to `/admin/login`. The
  page has the panel's name, logo, colors and language.
- They sign in with their email and password, and come back to the page they first opened. A guest who opened
  `/admin/login` itself goes to `/admin`.
- "Remember me" keeps them signed in after the browser closes.
- Five wrong passwords in a minute, for one email from one address (for IPv6, one `/64` network), make the next try wait.
- The user menu in the topbar shows their name and email, with "Profile" and "Log out". "Log out" signs them out and
  brings them back to `/admin/login`.

The panel's addresses for signing in are:

| Address | What it is |
|---|---|
| `GET /admin/login` | The sign-in page |
| `GET /admin/forgot-password` | "Forgot your password?": asks for an email |
| `GET /admin/reset-password/{token}` | The page the reset email links to, where people choose a new password |
| `GET /admin/profile` | The profile page of who is signed in |
| `POST /admin/logout` | Signs out |

### Adding people who sign in

The panel signs in the users of your application's user table. To add one from the command line:

```bash
npx larakit make user
```

It asks for the name, the email and the password (hidden), and prints the new user's id. The email must be free, and
the password at least 8 characters long. It is hashed the way your application hashes passwords. Pass
`--name`, `--email` and `--password` to ask nothing; set `LARAKIT_USER_PASSWORD` instead of `--password` to keep the
password out of your shell's history.

The command runs the panel's own command in your application, which you can also run yourself, such as on a server:

<!-- go -->
```bash
go run . larakit:user --name "Ada Lovelace" --email ada@example.com
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user --name "Ada Lovelace" --email ada@example.com
```
<!-- /rust -->

To give someone a new password, such as an admin who forgot theirs, run
[`npx larakit user reset`](../cli/tools.md#user-reset). Don't write a password to the users' table by hand: it keeps a
hash, so a plain password never matches.

People who sign up on your application's own pages can sign in to the panel too, as long as the access check lets
them in. With roles on, add the first admin with
`npx larakit make user --super-admin`; see [Permissions](../users/permissions.md).

### The profile page

"Profile" in the user menu opens `/admin/profile`. There people change their name and email, and their password
after typing the current one. A new password needs at least 8 characters, typed twice. An email that another user
has is refused.

### Password reset

"Forgot your password?" on the sign-in page asks for an email and sends a link to choose a new password. The answer
is the same whether or not the email has an account, so nobody can find out who has one. The link works once, for an
hour, and opens `/admin/reset-password/{token}`. After the new password is saved, the person signs in with it.

The email goes out on your application's queue, through its mailer, so the application needs both:

- A mailer in `.env`, such as `MAIL_MAILER=smtp` with its settings. With `log`, the email is written to the log,
  which is fine while you work.
- A queue worker. `laravel dev` runs one; in production, run your application's queue worker. With the `database`
  queue, the `jobs` table must exist.

The panel's `larakit:doctor` command, which `npx larakit doctor` runs, warns about an empty mailer and a missing
`jobs` table.

<!-- go -->
The reset page's route is named `password.reset`, the name Laravel Go builds reset links from. If your application
has a route of that name already, turn the panel's password reset off with `NoPasswordReset()`.
<!-- /go -->

### Settings

Each part can be moved or left out:

```go fragment
Auth: larakit.Auth[models.User]().
	Path("/login").            // the sign-in page, in place of /admin/login
	NoPasswordReset().         // no "Forgot your password?"
	NoProfile().               // no "Profile" in the user menu
	Columns("name", "email"), // the columns of the name and the email
```

```rust fragment
.auth(
    larakit::auth::<User>()
        .path("/login")            // the sign-in page, in place of /admin/login
        .no_password_reset()       // no "Forgot your password?"
        .no_profile()              // no "Profile" in the user menu
        .columns("name", "email"), // the columns of the name and the email
)
```

<!-- go -->
| Setting | What it does |
|---|---|
| `Path("/login")` | Moves the sign-in page. The default is the panel's path and `/login` |
| `NoPasswordReset()` | Leaves out "Forgot your password?" and its pages, such as when the application has its own |
| `NoProfile()` | Leaves out the profile page and "Profile" in the user menu |
| `Columns(name, email)` | The columns of the user's name and email, `name` and `email` by default |
| `OnSignIn(fn)` | Runs `fn` after each sign-in to the panel that succeeds; see below |
<!-- /go -->
<!-- rust -->
| Setting | What it does |
|---|---|
| `.path("/login")` | Moves the sign-in page. The default is the panel's path and `/login` |
| `.no_password_reset()` | Leaves out "Forgot your password?" and its pages, such as when the application has its own |
| `.no_profile()` | Leaves out the profile page and "Profile" in the user menu |
| `.columns(name, email)` | The columns of the user's name and email, `name` and `email` by default |
| `.on_sign_in(hook)` | Runs `hook` after each sign-in to the panel that succeeds; see below |
<!-- /rust -->

### After a sign-in

To do something each time someone signs in with their password on the panel's sign-in page, such as keeping the
time of their last sign-in, give the pages a hook. It runs once the session holds the user, and only when the sign-in
succeeded:

```go
// admin/admin.go
package admin

import (
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		// Keeps the time of each user's last sign-in.
		Auth: larakit.Auth[models.User]().OnSignIn(func(r *web.Request, user any) error {
			return model.Update(r.Context(), user.(*models.User), db.Values{"last_login_at": time.Now()})
		}),
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;
use laravel::db::Values;
use laravel::time::Timestamp;

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some()).auth(
        // Keeps the time of each user's last sign-in.
        larakit::auth::<User>().on_sign_in(|_, user: User| async move {
            User::query()
                .filter(User::id.eq(user.id))
                .update_values(Values::new().set("last_login_at", Timestamp::now()))
                .await?;
            Ok(())
        }),
    )
}
```

<!-- go -->
`user` is a `*models.User`, the type given to `larakit.Auth`. It comes as `any` because `AuthPages` isn't generic.
<!-- /go -->
<!-- rust -->
The hook names the user's type, which must be the one given to `larakit::auth`. The panel's check refuses another.
<!-- /rust -->

An error from the hook signs the person back out and answers the sign-in with an error, so a failed hook is a
failed sign-in.

The hook runs for a sign-in with a password on the panel's own page, and for one that your application ends with <!-- go -->`FinishSignIn`<!-- /go --><!-- rust -->`finish_sign_in`<!-- /rust -->,
as the callback below does. It doesn't run when your application calls the framework's own login.

### Another way to sign in

The sign-in page can have more than the form, such as a "Sign in with Google" button. Add it at the render hook
`auth.login.after`, from the [panel](../styling/render-hooks.md#the-sign-in-page) or from a
[plugin](../plugins/server-part.md#items-in-the-render-hooks). The button opens a route of your application, and your
application signs the person in. The framework has <!-- go -->[social login](https://laravel.com/go/docs/social-login)<!-- /go --><!-- rust -->[social login](https://laravel.com/rust/docs/social-login)<!-- /rust -->
for that.

These are the two routes behind the button. The first sends people to Google, and the second is the callback, where
Google sends them back. It lets in only people who are users already:

```go
// handlers/google/google.go
package google

import (
	"database/sql"
	"errors"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth/social"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Redirect sends people to Google.
func Redirect(r *web.Request) *web.Response {
	return social.Redirect(r, social.Google)
}

// Callback signs in the user who has the email that Google verified.
func Callback(r *web.Request) *web.Response {
	profile, err := social.User(r, social.Google)
	if errors.Is(err, social.ErrDenied) {
		return refuse(r, "The sign-in with Google was cancelled.")
	}
	if err != nil {
		return web.Fail(err)
	}
	email := profile.VerifiedEmail()
	if email == "" {
		return refuse(r, "Google hasn't verified your email.")
	}
	user, err := model.Query[models.User]().WhereEq("email", email).First(r)
	if errors.Is(err, sql.ErrNoRows) {
		return refuse(r, "Only people of the shop may sign in.")
	}
	if err != nil {
		return web.Fail(err)
	}
	// Signs them in, and goes back to the page of the panel they first opened.
	return larakit.FinishSignIn(r, "/admin", &user, false)
}

// refuse sends people back to the sign-in page, which shows them the message.
func refuse(r *web.Request, message string) *web.Response {
	inertia.Flash(r, "larakit", map[string]string{"type": "danger", "message": message})
	// The panel's sign-in page. Change it here too when Path moves the page.
	return web.Redirect("/admin/login")
}
```

```rust
// src/http/handlers/google.rs
use laravel::auth::social::{self, Provider};
use laravel::http::{IntoResponse, Redirect, Request, Response};
use laravel::inertia;
use serde_json::json;

use crate::models::User;

/// Sends people to Google.
pub async fn redirect() -> laravel::Result<Redirect> {
    social::redirect(Provider::GOOGLE)
}

/// Signs in the user who has the email that Google verified.
pub async fn callback(request: Request) -> laravel::Result<Response> {
    let profile = match social::user(Provider::GOOGLE).await {
        Err(social::Error::Denied) => return refuse("The sign-in with Google was cancelled."),
        profile => profile?,
    };
    let Some(email) = profile.verified_email().map(str::to_lowercase) else {
        return refuse("Google hasn't verified your email.");
    };
    let Some(user) = User::first_where(User::email.eq(&email)).await? else {
        return refuse("Only people of the shop may sign in.");
    };
    // Signs them in, and goes back to the page of the panel they first opened.
    larakit::finish_sign_in(request, "/admin", user, false).await
}

/// Sends people back to the sign-in page, which shows them the message.
fn refuse(message: &str) -> laravel::Result<Response> {
    inertia::flash("larakit", json!({ "type": "danger", "message": message }))?;
    // The panel's sign-in page. Change it here too when `.path(...)` moves the page.
    Ok(Redirect::to("/admin/login").into_response())
}
```

Give them their addresses among your application's web routes:

<!-- go -->
```go fragment
route.Get("/auth/google/redirect", google.Redirect)
route.Get("/auth/google/callback", google.Callback)
```
<!-- /go -->
<!-- rust -->
```rust fragment
route.get("/auth/google/redirect", google::redirect);
route.get("/auth/google/callback", google::callback);
```
<!-- /rust -->

The callback ends with <!-- go -->`larakit.FinishSignIn`<!-- /go --><!-- rust -->`larakit::finish_sign_in`<!-- /rust -->. It takes
the panel's path, the user, and whether to remember them, as "Remember me" does. Then it does what the panel's own page
does after a right password: it signs the person in, runs [the hook](#after-a-sign-in), and sends them to the page they
first opened, or else to the panel. If the hook fails, they are signed back out.

These are errors, and nobody is signed in:

- No panel is at that path. Write it exactly as in the panel, without a slash at the end.
- The panel has no sign-in pages of its own, because it uses [your application's](#your-applications-own-sign-in).
- The user is of another type than the one given to the panel's sign-in.

A callback that calls the framework's own login still signs people in, but the panel doesn't take part
in it. The hook doesn't run, and neither would a second step after the sign-in, if the panel gets one later. When you
change such a callback, take out what it repeats of the hook's work, or that work is done twice.

The framework's page on social login has the rest: the client's id and secret in `.env`, and how to keep the
provider's own id of a user, so that they are found again after their email changes.

The example finds people by their email alone, so it trusts the emails in the users' table. The panel's profile page
saves a new email without verifying it, so someone could have entered another person's address there. If an account was
created with an address its owner never verified, whoever created it keeps its password and shares the account with the
address's real owner once that owner signs in through the provider. So look people up by the provider's id first, and
clear the password of an account whose email was never verified, as the framework's page shows.

<!-- go -->
The example looks the email up exactly as the provider gives it, and PostgreSQL and SQLite tell capitals apart, so there
an address saved with other capitals isn't found. Save your users' emails in lowercase, and lowercase the provider's with
`strings.ToLower` too: the panel's profile page keeps an email as it was typed.
<!-- /go -->

<!-- rust -->
The example looks the email up in lowercase, so save your users' emails in lowercase too: the panel's profile page keeps
an email as it was typed, and PostgreSQL and SQLite tell capitals apart.
<!-- /rust -->

The access check still decides who may enter the panel. Someone whom the callback signs in and the check refuses sees
the panel's 403 page.

### A message on the sign-in page

The sign-in page shows a message that your application flashed under the key `larakit`, as the callback above does when
it refuses someone. It is the framework's own Inertia flash, with two values:

| Key | What it holds |
|---|---|
| `type` | `danger` for a problem, or `success` |
| `message` | The text |

The message is above the form, and above what `auth.login.before` holds. It is shown once: loading the page again
leaves it out. It is shown as text, so HTML in it is not drawn as HTML.

### Without passwords

The other way to sign in can also be the only one. The panel has no setting of its own for that: a plugin that brings
such a way [turns passwords off](../plugins/server-part.md#turning-passwords-off), when you ask for it with an option of
that plugin.

| Part | With passwords off |
|---|---|
| The sign-in page | Has no form, no "Remember me" and no "Forgot your password?". The message and both render hooks stay |
| `POST /admin/api/auth/login` | Not found (404), so even a right password signs nobody in there |
| `POST /admin/api/auth/forgot`, `POST /admin/api/auth/reset` | Not found (404) |
| `/admin/forgot-password`, `/admin/reset-password/{token}` | Redirect to the sign-in page, so an old link in an email still leads somewhere |
| The profile page | Keeps the name and email. The password section is gone, and `POST /admin/api/profile/password` is not found (404) |
| People who are signed in already | Stay signed in |
| The `larakit:user` command | Still makes a user with a password, which the panel doesn't accept |
| The hook after a sign-in | Runs when the other way to sign in ends with <!-- go -->`FinishSignIn`<!-- /go --><!-- rust -->`finish_sign_in`<!-- /rust --> |

If the panel also has <!-- go -->`NoPasswordReset()`<!-- /go --><!-- rust -->`.no_password_reset()`<!-- /rust -->, the two addresses of a forgotten password stay your application's, as before.

There is no emergency sign-in. While the provider is down, nobody can sign in on the panel's page, and the way back is to
change the plugin's option and deploy. When it starts, the panel checks that the plugin brings a button or a component, not that
the button works. So sign in with it once before you turn passwords off.

The profile page still lets people change their email, so a callback that finds people by email alone no longer finds
someone who changed it, and they have no password to fall back on: find people by the provider's id, or leave the profile
page out with <!-- go -->`NoProfile()`<!-- /go --><!-- rust -->`.no_profile()`<!-- /rust -->.

This covers this panel's own pages only. Another sign-in page of your application, or a second panel that shares the
session and still takes passwords, is yours to close: see
[Security](../advanced/security.md#what-is-still-your-applications-job).

## Your application's own sign-in

When your application has its own sign-in page, send the panel's guests there instead. Give its address, and the
route that signs out:

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access: func(r *web.Request) bool { return auth.Check(r) },
		// Guests sign in at the application's /login. "Log out" posts to its /logout.
		Auth: larakit.AppAuth("/login").Logout("/logout"),
		// Who is signed in, for the user menu.
		User: func(r *web.Request) *larakit.Visitor {
			user := auth.User[models.User](r)
			if user == nil {
				return nil
			}
			return &larakit.Visitor{Name: user.Name, Detail: user.Email}
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Visitor};

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        // Guests sign in at the application's /login. "Log out" posts to its /logout.
        .auth(larakit::app_auth("/login").logout("/logout"))
        // Who is signed in, for the user menu.
        .user(|request| async move {
            let user: Option<User> = request.user().await?;
            Ok(user.map(|u| Visitor {
                name: u.name,
                detail: u.email,
                ..Default::default()
            }))
        })
}
```

Then:

- A guest who opens a page of the panel goes to `/login`. The session keeps the page they opened as the intended
  URL, so a sign-in that ends with <!-- go -->`auth.RedirectIntended("/admin")`<!-- /go --><!-- rust -->`Redirect::intended(...)`<!-- /rust --> brings them
  back to it.
- The panel has none of its own sign-in, password reset or profile pages: `/admin/login`, `/admin/profile` and the
  others don't exist. An old link to `/admin/login` leads to your `/login`.
- "Log out" in the user menu sends a POST, with the CSRF token, to your `/logout` route, and the browser follows the
  redirect it answers. Your application needs that route. Without the logout setting, the menu has no "Log out".
- The panel can't tell on its own who is signed in, so it needs the user setting shown above for the user menu.
  Without it there is no user menu, and so no "Log out" either. [Configuration](panel.md) has more on the
  user menu.

The sign-in address may also be a URL on another site, such as `https://accounts.example.com/login`. It can't be the
panel's own path.

## Who gets in

The access check decides who may enter. The sign-in setting only decides where people go when the check refuses
them:

| Visitor | With a sign-in setting | Without one |
|---|---|---|
| A guest opening a page | Goes to the sign-in page | 403 page |
| Signed in, and the access check refuses them | 403 page | 403 page |
| Signed in, and the access check lets them in | The panel | The panel |

A signed-in person whom the check refuses sees the panel's 403 page, not the sign-in page again: signing in once more
wouldn't change the answer.

<!-- go -->
To let only some users in, check something about them, such as a column of the user:

```go fragment
Access: func(r *web.Request) bool {
	user := auth.User[models.User](r)
	return user != nil && user.TeamID != nil
},
```

For roles and rules about what people may do inside the panel, see [Permissions](../users/permissions.md).
<!-- /go -->
<!-- rust -->
To let only some users in, check their id:

```rust fragment
Panel::new("Admin", "/admin", |request| {
    matches!(larakit::user_id(request), Some("1" | "2"))
})
```

The access check is synchronous. To decide by something the database knows, such as a role, use roles or rules in
code; see [Permissions](../users/permissions.md).
<!-- /rust -->

### When a session ends

When someone is signed out while a page of the panel is open, such as when the session expires, the panel's next
request answers 401. The page keeps an open form as it is and asks them to sign in again in another tab, so nothing
they typed is lost. A click on a link of the panel loads the sign-in page in full.
