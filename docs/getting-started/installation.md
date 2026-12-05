---
title: Installation
description: Add a Larakit panel to a Laravel Go or Laravel Rust project, with the command or by hand.
---

# Installation

At the end of this page your application has an empty panel at `/admin`. People who are logged in can open it, see
who they are in the user menu and log out.

## With the command

<!-- go -->
In the directory of a Laravel Go project, run:
<!-- /go -->
<!-- rust -->
In the directory of a Laravel Rust project, run:
<!-- /rust -->

```bash
npx larakit install
```

`pnpm dlx larakit install` and `bunx larakit install` work too. The command needs Node.js 20.11 or later on your
machine; the project itself never needs Node.

The command:

<!-- go -->
1. Finds out the project's language: Go when `go.mod` requires `go.laravel.com`. If the project is also a Rust
   project, pass `--lang go`.
<!-- /go -->
<!-- rust -->
1. Finds out the project's language: Rust when `Cargo.toml` has `laravel-rust`. If the project is also a Go
   project, pass `--lang rust`.
<!-- /rust -->
2. Asks for the panel's address. The default is `/admin`.
3. Asks whether to keep roles and permissions in the database. See [Roles](#roles) below.
4. Lists every file it will create or change, and asks before it changes anything.

These are the files it touches:

<!-- go -->
| | |
|---|---|
| The panel | creates `admin/admin.go` |
| Registering it | adds `admin.Panel()` to `Packages` in `bootstrap/app.go`, and imports your `admin` package |
| The dependency | none: `go mod tidy` fetches the module |

It runs `gofmt` on the files it wrote. When it is done it prints what to run next:

```bash
go mod tidy
go run . migrate
```
<!-- /go -->
<!-- rust -->
| | |
|---|---|
| The panel | creates `src/admin.rs` |
| Registering it | adds `providers.add(crate::admin::panel());` to `with_providers` in `src/app.rs` |
| The module | adds `pub mod admin;` to `src/lib.rs` |
| The dependency | adds `larakit = "0.4.0"` to `[dependencies]` in `Cargo.toml` |

When it is done it prints what to run next:

```bash
cargo run -- migrate
```
<!-- /rust -->

The changes show in git, so you can look at them and undo them there.

If the command can't tell where to register the panel, it writes the rest and tells you the one line to add
yourself. It never overwrites a panel file it did not make: if <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->
exists already and is not its own, it stops and asks you to move the file away first. Running it again on a project that already has
the panel changes nothing.

Without a terminal to answer in, such as in a script, add `--yes`. [The command line](../cli.md) lists every option.

### The panel it writes

When the project has the `User` model of a new application, with a name and an email, the panel gets a user menu
with "Log out" too. It looks like this:

```go
// Package admin is the admin panel. Created by larakit install.
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin. Add your screens to Screens.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{},
		// The user menu shows who is logged in, and lets them log out.
		User: func(r *web.Request) *larakit.Visitor {
			user := auth.User[models.User](r)
			if user == nil {
				return nil
			}
			return &larakit.Visitor{Name: user.Name, Detail: user.Email}
		},
		Logout: auth.Logout,
		// larakit:roles
		// larakit:roles end
	}
}
```

```rust
//! The admin panel. Created by larakit install.
use larakit::{Panel, Visitor};

use crate::models::User;

/// The admin panel at /admin. Add your screens with `.screen(...)`.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        // The user menu shows who is logged in, and lets them log out.
        .user(|request| async move {
            let user: Option<User> = request.user().await?;
            Ok(user.map(|u| Visitor {
                name: u.name,
                detail: u.email,
                avatar: String::new(),
            }))
        })
        .logout::<User>()
        // larakit:roles
        // larakit:roles end
}
```

The two `larakit:roles` lines mark where roles go. Leave them in place if you want `larakit roles install` and
`larakit roles remove` to work later. Everything else in the file is yours to change.

## By hand

You can also add Larakit yourself. First add the package:

<!-- go -->
```bash
go get github.com/larakitdev/larakit-go@v0.4.0
```

Then write a panel. `Access` decides who may enter. It is required: a panel without `Access` refuses to start, so a
panel is never open by accident.
<!-- /go -->
<!-- rust -->
```bash
cargo add larakit@0.4.0
```

Then write a panel. The access check decides who may enter. It is required: `Panel::new` takes it as its third
argument, so a panel is never open by accident.
<!-- /rust -->

```go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{},
	}
}
```

```rust
use larakit::Panel;

pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
}
```

### Registering the panel

<!-- go -->
A `*larakit.Panel` is a Laravel package: add it to `Packages` in the `laravel.Options` of `bootstrap/app.go`, and
import your `admin` package.
<!-- /go -->
<!-- rust -->
A `Panel` is a service provider: add it in `with_providers` in `src/app.rs`, and declare the module with
`pub mod admin;` in `src/lib.rs`.
<!-- /rust -->

```go
Packages: []laravel.Package{admin.Panel()},
```

```rust
.with_providers(|providers| {
    providers.add(crate::admin::panel());
})
```

When the application starts, it checks the panel: its path, its theme and layout, every screen, icon and widget.
A panel that fails the check stops the application with a message that names the problem. You can run the same
check in a test with <!-- go -->`Panel().Check()`<!-- /go --><!-- rust -->`panel().check()`<!-- /rust -->.

## Signing in

Larakit has no sign-in page of its own. It uses your application's: whoever your application has logged in is the
person in the panel, and `Access` decides whether they may enter.

To try the panel, create a user the way your application does, such as on its sign-up page or in a seeder, and log
in. Then open `/admin`. See the authentication guide of <!-- go -->[Laravel Go](https://laravel.com/go)<!-- /go --><!-- rust -->[Laravel Rust](https://laravel.com/rust)<!-- /rust -->
for how logging in works.

By default a visitor that `Access` refuses gets a 403 page. To send them to your sign-in page instead, give the
panel its address:

```go
Login: "/login",
```

```rust
Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .login("/login")
```

With a login page set, a visitor whose session ended while a form was open keeps the form. The panel asks them to
sign in again in another tab, and they can save afterwards. See [Configuration](../panel/configuration.md) for the
user menu and "Log out".

## Roles

`Access` lets everybody who is logged in into the panel, and inside it everybody may do everything. To decide who
may see and change what, you can write rules in code, or keep roles in the database. The command can set up roles
for you: answer yes to the question, or pass `--roles`. Name the people who may do everything, the super admins, by
their user id:

```bash
npx larakit install --roles --super 1
```

That adds one setting to the panel, between the `larakit:roles` lines:

```go
// Roles keep who may do what in the database. Super admins may do everything.
Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
```

```rust
// Roles keep who may do what in the database. Super admins may do everything.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
```

The panel brings the migration for its three tables itself, so run your migrations afterwards. A visitor without a
role sees an empty panel, so without a super admin the panel is empty for everyone; the command warns you about
that.

You can turn roles on later with `npx larakit roles install`, and off with `npx larakit roles remove`. Removing them
keeps the tables and their rows. [Permissions](../permissions.md) explains roles, rules in code and how to give a role.

## Upgrading

Read the [changelog](../../CHANGELOG.md) first: until 1.0 a minor version may change the API. Then:

<!-- go -->
```bash
go get github.com/larakitdev/larakit-go@latest
go mod tidy
```
<!-- /go -->
<!-- rust -->
Change the version of `larakit` in `Cargo.toml`, then:

```bash
cargo update -p larakit
```
<!-- /rust -->

The UI comes inside the package, so there is nothing else to build or copy. If the changelog mentions a new
migration, run your migrations again. Start the application once: the panel's check at start names anything that no
longer fits.

<!-- go -->
The Go module moved to `github.com/larakitdev/larakit-go` in 0.1.0-beta.2. If your imports use the old path, change
them and run `go mod tidy`.
<!-- /go -->

## Next

- Scaffold your first resource, page, or widget with `npx larakit make resource Post` (see [The command line](../cli.md#make)), or follow [Your first screen](first-screen.md) step by step.
- Install Larakit's bundled AI agent skills for Codex/Antigravity, Claude Code, or Cursor with `npx larakit skills install` (see [The command line](../cli.md#skills)).
