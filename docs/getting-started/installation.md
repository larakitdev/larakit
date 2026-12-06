---
title: Installation
description: Add a Larakit panel to a Laravel Go or Laravel Rust project, with the command or by hand.
---

# Installation

Install a panel at `/admin` with a starter dashboard. Signed-in users with access can open the panel,
see who they are in the user menu and log out.

## With the command

<!-- go -->
In the directory of a Laravel Go project, run:
<!-- /go -->
<!-- rust -->
In the directory of a Laravel Rust project, run:
<!-- /rust -->

```bash
bunx larakit install
```

The installer supports Laravel Go and Laravel Rust **0.2.x**. Use Go 1.27.3 or newer (1.27.4 or newer is recommended)
or Rust 1.99 or newer, subject to your project's toolchain requirements. For older Laravel applications, follow the
[Go upgrade notes](https://github.com/laravel/go/releases/tag/v0.2.0) or the
[Rust upgrade notes](https://github.com/laravel/rust-framework/releases/tag/v0.2.0) first.

The command detects your framework, asks for the panel address and optional database-backed roles, and shows the
project changes for approval. It registers the panel, adds the matching Larakit dependency if needed, and compiles
the application using the normal Go or Cargo caches. For a fresh starter with an empty key in `.env.example`,
it creates `.env` and supplies an application key if one is absent from the process environment. It keeps existing
environment files and dependency requirements. A recognized 0.3.0 Rust installer entry is offered a repair because
that version is missing from the registry.

<!-- go -->
Go projects get `admin/admin.go`, a registration in `bootstrap/app.go`, and dependency resolution through
`go.mod` and `go.sum`.
<!-- /go -->
<!-- rust -->
Rust projects get `src/admin.rs`, registration in `src/app.rs` and `src/lib.rs`, and dependency resolution through
`Cargo.toml` and `Cargo.lock`.
<!-- /rust -->

After a successful build, the installer offers to run all pending Laravel migrations against the application's
configured database. The default is to skip. Configure the database and its driver in your application before
approving migrations. The installer delegates to Laravel's normal `migrate` command and preserves the framework's
production confirmation. It applies neither a reset nor seeders.

For CI or a non-interactive shell:

```bash
bunx larakit install --yes
bunx larakit install --yes --migrate
```

Use the second command only when the job is authorized to migrate the configured database. `--no-migrate` skips
the interactive migration prompt. If migration fails, the compiled configuration remains so you can fix the database
and retry. Build failures restore installer-written application files and the tracked dependency manifests and sums.
Run the same command after fixing the error. The CLI reuses existing Larakit panel files on subsequent runs.

When the panel has its own sign-in page, add who signs in with `npx larakit make user`.

See [CLI options](../cli.md#install) for `--local`, `--scaffold-only`, and a custom panel address. For manual
installation and nonstandard bootstraps, use the package instructions below. See [compatibility and recovery](installer-compatibility.md)
for tested versions and the dependency-resolution details.

### The panel it writes

New panels open on a dashboard with **Welcome to Larakit** and **Documentation** widgets.
Edit the starter widgets in `Panel.Dashboard` (Go) or `.dashboard(...)` (Rust) as your panel grows.

When the project has the `User` model of a new application, with a name and an email, the panel gets a user menu
with "Log out" too. It looks like this:

```go
// Package admin is the admin panel. Created by larakit install.
package admin

import (
	"context"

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
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Dashboard: []*larakit.Widget{
			larakit.Stats("welcome", "Welcome to Larakit", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Panel status", Value: "Ready to build", Icon: "check", Note: "Add your first resource to start managing records."}}, nil
			}),
			larakit.Stats("documentation", "Documentation", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Getting started", Value: "Build your first screen", Icon: "book", Note: "Follow the guide to scaffold and register a resource."}}, nil
			}).Link("Read the docs", "https://github.com/larakitdev/larakit/blob/main/docs/getting-started/first-screen.md"),
		},
		// Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
		Auth: larakit.Auth[models.User](),
		// larakit:roles
		// larakit:roles end
	}
}
```

```rust
//! The admin panel. Created by larakit install.
use larakit::{Panel, Stat, stats};

use crate::models::User;

/// The admin panel at /admin. Add your screens with `.screen(...)`.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .dashboard([
            stats("welcome", "Welcome to Larakit", || async {
                Ok(vec![Stat::new("Panel status", "Ready to build")
                    .icon("check")
                    .note("Add your first resource to start managing records.")])
            }),
            stats("documentation", "Documentation", || async {
                Ok(vec![Stat::new("Getting started", "Build your first screen")
                    .icon("book")
                    .note("Follow the guide to scaffold and register a resource.")])
            })
            .link("Read the docs", "https://github.com/larakitdev/larakit/blob/main/docs/getting-started/first-screen.md"),
        ])
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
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
go get github.com/larakitdev/larakit-go@v0.4.5
```

Then write a panel. `Access` decides who may enter. It is required: a panel without `Access` refuses to start, so a
panel is never open by accident.
<!-- /go -->
<!-- rust -->
```bash
cargo add larakit@=0.4.5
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

With <!-- go -->`Auth: larakit.Auth[models.User]()`<!-- /go --><!-- rust -->`.auth(larakit::auth::<User>())`<!-- /rust -->, which `larakit install` writes when the
application has the `User` model of a new application, the panel has its own sign-in page. That one line is all it
needs: the panel is told which model signs in, because your application's session guard is for that model. A guest
who opens `/admin` goes to `/admin/login`, signs in with their email and password, and comes back to the page they
opened. "Forgot your password?" emails a link to choose a new one, and
"Profile" in the user menu changes the person's name, email and password.

To try it, create a user the way your application does, such as on its sign-up page or in a seeder. Then open
`/admin`. See [Signing in](../panel/configuration.md#signing-in) to move the page or leave parts out.

The panel signs people in with your application's session guard, so it is the same sign-in as the rest of the
application: whoever is logged in there is the person in the panel, and `Access` decides whether they may enter.

To use your application's own sign-in page instead, give the panel its address, and the route that signs out, in
the same setting:

```go
Auth: larakit.AppAuth("/login").Logout("/logout"),
```

```rust
Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .auth(larakit::app_auth("/login").logout("/logout"))
```

Then the panel has none of its own sign-in pages, and guests go to `/login`. See
[Your application's sign-in page](../panel/configuration.md#your-applications-sign-in-page). Without the setting, a
visitor that `Access` refuses gets a 403 page.

## Roles

`Access` lets everybody who is logged in into the panel, and inside it everybody may do everything. To decide who
may see and change what, you can write rules in code, or keep roles in the database. The command can set up roles
for you: answer yes to the question, or pass `--roles`. The first admin the command creates is the super admin, who
may do everything:

```bash
npx larakit install --roles --admin-email ada@example.com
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
