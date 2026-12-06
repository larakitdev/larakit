---
title: Installation
description: Add a Larakit panel to a Laravel project, with one command or by hand, and run it.
---

# Installation

<!-- go -->
This page adds a panel at `/admin` to a Laravel Go application. One command does it all; the
[By hand](#by-hand) section shows each step it takes, for a project the command can't change.
<!-- /go -->
<!-- rust -->
This page adds a panel at `/admin` to a Laravel Rust application. One command does it all; the
[By hand](#by-hand) section shows each step it takes, for a project the command can't change.
<!-- /rust -->

Start from an application that `laravel new` made, with its React frontend. See [Introduction](introduction.md#what-it-needs)
for the versions it needs.

## With the command

In the project's directory, run:

```bash
npx larakit@latest install
```

`@latest` runs the newest version, not an older copy that `npx` kept; see [The command line](../cli.md).

To type only `larakit`, as in `larakit install`, install the command once instead, and run it again after each
release:

```bash
npm install -g larakit
```

It asks three questions. Press Enter to take the default:

1. **Panel path**: where the panel lives, `/admin`.
2. **Enable roles and permissions?**: whether to keep roles in the database. The default is No; see [Roles](#roles).
3. **First admin**: an email, a name and a password for the first person who signs in. The email and the name
   default to the ones in your git settings. Leave the password empty for a random one, shown once at the end.

Then it shows each step as it runs:

<!-- go -->
```text
┌  Larakit 0.5.1 · Laravel Go
│
◆  Larakit added          go.mod · @larakit/core · @larakit/react
◆  Panel created          admin/admin.go
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  8.4s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```
<!-- /go -->
<!-- rust -->
```text
┌  Larakit 0.5.1 · Laravel Rust
│
◆  Larakit added          Cargo.toml · @larakit/core · @larakit/react
◆  Panel created          src/admin.rs
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  28.9s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```
<!-- /rust -->

The steps are:

<!-- go -->
1. **Larakit added**: `go get github.com/larakitdev/larakit-go@v0.5.1`, and `@larakit/core` and `@larakit/react` in
   `package.json`, installed with the package manager the project uses (found from its lock file).
2. **Panel created**: the panel file `admin/admin.go`, and `admin.Panel()` in `bootstrap/app.go`.
3. **Frontend ready**: the panel's pages in `resources/js/pages/larakit/`, and a few lines in `resources/js/app.tsx`
   and `resources/css/app.css`.
4. **Built**: `go build`, then the project's `npm run build` (or the same script of its package manager).
5. **Database ready**: `go run . migrate`.
6. **Admin created**: `go run . larakit:user` with the first admin's name, email and password.
<!-- /go -->
<!-- rust -->
1. **Larakit added**: `cargo add larakit@=0.5.1`, and `@larakit/core` and `@larakit/react` in `package.json`,
   installed with the package manager the project uses (found from its lock file).
2. **Panel created**: the panel file `src/admin.rs`, `pub mod admin;` in `src/lib.rs`, and the panel in
   `with_providers` in `src/app.rs`.
3. **Frontend ready**: the panel's pages in `resources/js/pages/larakit/`, and a few lines in `resources/js/app.tsx`
   and `resources/css/app.css`.
4. **Built**: `cargo build`, then the project's `npm run build` (or the same script of its package manager).
5. **Database ready**: `cargo run -- migrate`.
6. **Admin created**: `cargo run -- larakit:user` with the first admin's name, email and password.
<!-- /rust -->

It also finds out what it doesn't need to ask: the language, the user model, and the address to open, from `APP_URL`
in `.env`. A new project without a `.env` gets one from `.env.example`, with a fresh `APP_KEY`.

The migrations run without asking, except when `APP_ENV` is `production`: then the command asks, with No as the
default. It runs your application's own `migrate` command, never a reset or seeders.

### When something fails

When a step up to **Built** fails, the command shows a red `✗` with the reason and puts every file back the way it
was: "All changes were rolled back." Fix the problem and run it again.

When the database can't be reached, the panel stays installed:

```text
▲  Database skipped       Can't connect. Check DB_* in .env, then run npx larakit install again.
```

Running `npx larakit install` again does only what is missing, such as the migrations and the first admin, and lists
the rest under "Already there".

### Without questions

In a script or CI, `--yes` takes every default and asks nothing. The first admin is made only when you name them:

```bash
npx larakit install --yes --roles --admin-email ada@example.com --admin-name "Ada Lovelace"
```

Without `--admin-password` the password is random and shown once. Set `LARAKIT_ADMIN_PASSWORD` instead of passing
the flag to keep the password out of your shell's history.

To see what the command would do without changing anything, run:

```bash
npx larakit install --dry-run
```

It lists each file it would create or change, and each command it would run.

| Option | What it does |
|---|---|
| `--path /admin` | The panel's address: lowercase letters, digits and dashes, such as `/admin` or `/blog/admin` |
| `--roles`, `--no-roles` | Keeps roles and permissions in the database, or not |
| `--admin-email`, `--admin-name`, `--admin-password` | The first admin. The name defaults to the first part of the email |
| `--yes`, `-y` | Takes the defaults and asks nothing |
| `--dry-run` | Lists the files and the commands, and changes nothing |
| `--migrate`, `--no-migrate` | Runs the migrations in production without asking, or skips them |
| `--scaffold-only` | Writes the files and runs nothing: no packages, build, migrations or admin |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |
| `--lang go`, `--lang rust` | The project's language, when a project has both |

[The command line](../cli.md#install) has the details of every option.

## What it writes

### The panel

<!-- go -->
The panel is `admin/admin.go`. This is the file the command writes for a new application:
<!-- /go -->
<!-- rust -->
The panel is `src/admin.rs`. This is the file the command writes for a new application:
<!-- /rust -->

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
				return []larakit.Stat{{Label: "Version", Value: larakit.Version()}}, nil
			}),
			larakit.Stats("documentation", "Documentation", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Getting started", Value: "Build your first screen", Icon: "book", Note: "Follow the guide to scaffold and register a resource."}}, nil
			}).Link("Read the docs", "https://larakit.com/docs"),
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
                Ok(vec![Stat::new("Version", larakit::version())])
            }),
            stats("documentation", "Documentation", || async {
                Ok(vec![Stat::new("Getting started", "Build your first screen")
                    .icon("book")
                    .note("Follow the guide to scaffold and register a resource.")])
            })
            .link("Read the docs", "https://larakit.com/docs"),
        ])
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
        // larakit:roles
        // larakit:roles end
}
```

What each part does:

<!-- go -->
- `Access` decides who may enter: here, everyone who is signed in. It is required. A panel without it stops the
  application at start, so a panel is never open by accident.
- `Dashboard` is the first page: two widgets with the Larakit version and a link to these docs. Replace them with
  your own; see [Dashboards](../dashboards.md).
- `Auth` gives the panel its own sign-in page at `/admin/login`, with password reset and a profile page. The command
  writes it when the project has the `User` model of a new application, with a name and an email. See
  [Signing in](../panel/sign-in.md).
- The two `larakit:roles` lines mark where roles go. Keep them if you want `npx larakit roles install` and
  `roles remove` to work later. Everything else in the file is yours to change.
<!-- /go -->
<!-- rust -->
- The closure given to `Panel::new` decides who may enter: here, everyone who is signed in. It is required, so a
  panel is never open by accident.
- `.dashboard(...)` is the first page: two widgets with the Larakit version and a link to these docs. Replace them
  with your own; see [Dashboards](../dashboards.md).
- `.auth(...)` gives the panel its own sign-in page at `/admin/login`, with password reset and a profile page. The
  command writes it when the project has the `User` model of a new application, with a name and an email. See
  [Signing in](../panel/sign-in.md).
- The two `larakit:roles` lines mark where roles go. Keep them if you want `npx larakit roles install` and
  `roles remove` to work later. Everything else in the file is yours to change.
<!-- /rust -->

When the application starts, it checks the panel: its path, its theme and layout, every screen, column, icon and
widget. A panel that fails the check stops the application with a message that names the problem.

### The frontend

The panel's pages are drawn by your application's frontend, so the command adds these to it:

- `@larakit/core` and `@larakit/react` in the `dependencies` of `package.json`, at the same version as the panel.
  Inertia, React and Tailwind are added too, if the project doesn't have them.
- Eight small files in `resources/js/pages/larakit/`, one for each page component the server names. Each one only
  passes the page on to `@larakit/react`, such as `resources/js/pages/larakit/Dashboard.tsx`:

  ```tsx
  export { Dashboard as default } from '@larakit/react/pages';
  ```

  The others are `Page`, `Profile`, `Error`, `Resource/Index`, `Auth/Login`, `Auth/ForgotPassword` and
  `Auth/ResetPassword`.
- A call to `larakit()` in `resources/js/app.tsx`, before `createInertiaApp`. It tells the panel where your own
  components are, for the screens and parts of the layout you draw yourself:

  ```tsx
  import '../css/app.css';
  import { createInertiaApp } from '@inertiajs/react';
  import { larakit } from '@larakit/react';

  // The panel's own components: Vite finds them from here.
  larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

  void createInertiaApp({
      serverHead: true,
      progress: {
          color: '#F53003',
      },
  });
  ```

- The panel's styles in `resources/css/app.css`, after Tailwind. The `@source` line lets Tailwind find the classes
  `@larakit/react` uses, which it would skip in `node_modules`:

  ```css
  @import 'tailwindcss';
  @import '@larakit/react/theme.css';

  @source '../js';
  @source '../../node_modules/@larakit/react/src';
  ```

[The frontend](../panel/frontend.md) explains these files, your own components and server-side rendering.

## Running the application

While you work, start the application with:

```bash
laravel dev
```

It runs the server, a queue worker and Vite together. Open `http://localhost:8000/admin` (or the `APP_URL` of your
project) and sign in as the first admin. The dashboard shows the two starting widgets.

When you save a file of the panel, the server restarts and the browser reloads. When you change a component in
`resources/js`, Vite updates the page at once.

For production, build the frontend and the application:

<!-- go -->
```bash
npm run build
go build -o app .
```
<!-- /go -->
<!-- rust -->
```bash
npm run build
cargo build --release
```
<!-- /rust -->

`npm run build` writes the bundle to `public/build/`, which the panel's pages load. For server-side rendering, set
`INERTIA_SSR=true`, build with `npm run build:ssr` instead, and run `node bootstrap/ssr/app.js` next to the
application.

## Roles

As written, the panel lets in everyone who is signed in, and inside it everyone may do everything. To decide who may
see and change what, write rules in code or keep roles in the database. The command sets up roles when you answer
yes to the question, or pass `--roles`. The first admin it creates is then the super admin, who may do everything:

```bash
npx larakit install --roles --admin-email ada@example.com
```

That adds one setting to the panel, between the `larakit:roles` lines, with the first admin's id:

```go fragment
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
```

```rust fragment
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
```

The panel brings the migration for its three tables itself. Someone without a role sees an empty panel.

You can turn roles on later with `npx larakit roles install`, and off with `npx larakit roles remove`. Removing them
keeps the tables and their rows. [Permissions](../permissions.md) explains roles, rules in code and how to give a
role.

## By hand

These are the steps the command takes. Follow them when it can't change your project, such as a project with a
bootstrap of its own.

**1. Add the package.**

<!-- go -->
```bash
go get github.com/larakitdev/larakit-go@v0.5.1
```
<!-- /go -->
<!-- rust -->
```bash
cargo add larakit@=0.5.1
```
<!-- /rust -->

**2. Add the npm packages**, at the same version:

```bash
npm install @larakit/core@^0.5.1 @larakit/react@^0.5.1
```

<!-- go -->
**3. Write the panel** in `admin/admin.go`. This is the shortest panel: a name, a path and who may enter. `Access` is
required.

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
		Auth:   larakit.Auth[models.User](),
	}
}
```

**4. Register it.** A panel is a Laravel package: add it to `Packages` in `bootstrap/app.go`, and import the `admin`
package (by your module's name, which is `app` in a new application).

```go fragment
// bootstrap/app.go
import (
	// ...
	"app/admin"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{admin.Panel()},
		// ...
	}
}
```
<!-- /go -->
<!-- rust -->
**3. Write the panel** in `src/admin.rs`. This is the shortest panel: a name, a path and who may enter, which
`Panel::new` requires.

```rust
// src/admin.rs
use larakit::Panel;

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
}
```

**4. Register it.** A panel is a service provider: add it in `with_providers` in `src/app.rs`, and declare the
module with `pub mod admin;` in `src/lib.rs`.

```rust fragment
// src/app.rs
pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_providers(|providers| {
            providers.add(crate::admin::panel());
        })
        // ...
}
```
<!-- /rust -->

The panel's pages are Inertia pages, so the application's web middleware needs Inertia's middleware, as a new
application has.

**5. Add the pages.** Create the eight files in `resources/js/pages/larakit/`, each with one line:

| File | Content |
|---|---|
| `Dashboard.tsx` | `export { Dashboard as default } from '@larakit/react/pages';` |
| `Page.tsx` | `export { Page as default } from '@larakit/react/pages';` |
| `Profile.tsx` | `export { Profile as default } from '@larakit/react/pages';` |
| `Error.tsx` | `export { Error as default } from '@larakit/react/pages';` |
| `Resource/Index.tsx` | `export { ResourceIndex as default } from '@larakit/react/pages';` |
| `Auth/Login.tsx` | `export { Login as default } from '@larakit/react/pages';` |
| `Auth/ForgotPassword.tsx` | `export { ForgotPassword as default } from '@larakit/react/pages';` |
| `Auth/ResetPassword.tsx` | `export { ResetPassword as default } from '@larakit/react/pages';` |

**6. Call `larakit()`** in `resources/js/app.tsx`, before `createInertiaApp`, and **add the styles** to
`resources/css/app.css`, as in [The frontend](#the-frontend) above.

**7. Build and migrate.** Run `npm install` and `npm run build`, then your application's migrations:

<!-- go -->
```bash
go run . migrate
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- migrate
cargo run -- larakit:user
```
<!-- /rust -->

The second command asks for the name, email and password of someone who signs in. Then run `laravel dev` and open
`/admin`.

## Troubleshooting

<!-- go -->
- **"This installer targets Laravel Go 0.2.x".** Larakit needs go.laravel.com v0.2. Upgrade the application first,
  with the [Laravel Go upgrade guide](https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md).
- **"Do this first, then run npx larakit install again".** The command couldn't find where to register the panel, or
  a frontend file it needs (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`). It
  changed nothing. Do the listed steps [by hand](#by-hand), or start from an application that `laravel new` made.
- **Vendored dependencies.** In a project with a `vendor/` folder, add Larakit with `go get` and refresh the folder
  with `go mod vendor` before you run the command.
- **An alternate module file.** The command refuses `-modfile` in `GOFLAGS`. Run it with the application's own
  `go.mod`.
<!-- /go -->
<!-- rust -->
- **"This installer targets Laravel Rust 0.2.x".** Larakit needs laravel-rust 0.2. Upgrade the application first,
  with the [Laravel Rust upgrade guide](https://github.com/laravel/rust-framework/blob/0.x/UPGRADE.md).
- **"Do this first, then run npx larakit install again".** The command couldn't find where to register the panel, or
  a frontend file it needs (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`). It
  changed nothing. Do the listed steps [by hand](#by-hand), or start from an application that `laravel new` made.
- **"Database skipped: Set default-run in Cargo.toml".** A package with more than one binary needs `default-run` in
  `Cargo.toml`, so that the command knows which one is the application. Set it and run the command again.
- **"The existing larakit dependency is optional".** Make the dependency in `Cargo.toml` a normal one, then run the
  command again.
<!-- /rust -->
- **"Database skipped".** The database didn't answer. Check the `DB_*` settings in `.env`, start the database, and
  run `npx larakit install` again: it migrates and adds the first admin.
- **"Another installation is in progress".** A run that was stopped can leave `.larakit-install.lock` behind. Check
  that no other install is running, delete the file, and run the command again.
- **The panel has no styles.** The frontend wasn't built, or `@larakit/react/theme.css` is missing from
  `resources/css/app.css`. Run `laravel dev`, or `npm run build`. `npx larakit doctor` checks the packages, the pages
  and the `larakit()` call.
- **Nobody can sign in.** Add someone with `npx larakit make user`. See [Signing in](../panel/sign-in.md).

## Next

- [Your first screen](first-screen.md): build a screen for blog posts, step by step. Or scaffold one with
  `npx larakit make resource Post` (see [The command line](../cli.md#make)).
- [Upgrading from 0.4](upgrading.md), for a project that has Larakit 0.4.
- Install Larakit's AI agent skills for Claude Code, Cursor or Codex with `npx larakit skills install` (see
  [The command line](../cli.md#skills)).
