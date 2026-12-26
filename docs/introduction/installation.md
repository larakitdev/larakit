---
title: Installation
description: Make a new Laravel application, add a Larakit panel with one command, run it and sign in.
---

# Installation

<!-- go -->
This page takes you from nothing to a running admin panel at `/admin` in a new Laravel Go application. Follow the
steps in order. After each step, "You should see" says what the step leaves behind, so you know it worked.
<!-- /go -->
<!-- rust -->
This page takes you from nothing to a running admin panel at `/admin` in a new Laravel Rust application. Follow the
steps in order. After each step, "You should see" says what the step leaves behind, so you know it worked.
<!-- /rust -->

You need the tools in [What it needs](overview.md#what-it-needs) and the `laravel` command of the Laravel installer.
If you already have an application, start at [step 3](#3-add-larakit). To add the panel to a project that the
command can't change, see [Installing by hand](manual-installation.md).

## 1. Make the application

Make a new application and go into its directory. This guide calls it `blog`:

<!-- go -->
```bash
laravel new blog --go
cd blog
```
<!-- /go -->
<!-- rust -->
```bash
laravel new blog --rust
cd blog
```
<!-- /rust -->

**You should see** a `blog` directory with the React frontend that Larakit uses: `package.json`,
`resources/js/app.tsx` and `resources/css/app.css`.

## 2. Choose a database

<!-- go -->
A new application uses PostgreSQL. Its `.env` file has `DATABASE_URL=postgres://postgres@127.0.0.1/laravel`: a
PostgreSQL server on this computer, with a database named `laravel`.

- **To use PostgreSQL**, start the server, change `DATABASE_URL` if your user, password or port differ, and run
  `laravel migrate` once. When the database doesn't exist yet, `migrate` offers to create it.
- **To try Larakit without a database server**, use SQLite, which keeps the database in one file. In
  `bootstrap/app.go`, import `go.laravel.com/db/sqlite` in place of `go.laravel.com/db/postgres`, and use its driver:

  ```go fragment
  // bootstrap/app.go
  Drivers: []db.Driver{sqlite.Driver},
  ```

  Then add the driver's packages to `go.mod`, and point `.env` at the file:

  ```bash
  go mod tidy
  ```

  ```text
  DATABASE_URL=sqlite:storage/database.sqlite
  ```

  The file is created the first time the application uses it.
<!-- /go -->
<!-- rust -->
A new application uses PostgreSQL. Its `.env` file has `DB_CONNECTION=postgres` and
`DATABASE_URL=postgres://postgres@127.0.0.1/laravel`: a PostgreSQL server on this computer, with a database named
`laravel`.

- **To use PostgreSQL**, start the server, change `DATABASE_URL` if your user, password or port differ, and run
  `laravel migrate` once. When the database doesn't exist yet, `migrate` offers to create it.
- **To try Larakit without a database server**, use SQLite, which keeps the database in one file. In `Cargo.toml`,
  change the `database-postgres` feature of `laravel-rust` to `database-sqlite`:

  ```toml
  laravel-rust = { version = "0.5", features = ["database-sqlite", "redis", "sqs"] }
  ```

  Then point `.env` at the file:

  ```text
  DB_CONNECTION=sqlite
  DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc
  ```

  `?mode=rwc` creates the file the first time the application connects.
<!-- /rust -->

MySQL works too; see the database page of the Laravel docs.

**You should see** nothing yet. The next step runs the migrations, and tells you when it can't reach the database.

## 3. Add Larakit

In the application's directory, run:

```bash
npx larakit@latest install
```

`@latest` runs the newest version, not an older copy that `npx` kept; see [The command line](../cli/overview.md).
To type only `larakit`, install the command once, and update it after each release: see
[The larakit command](#the-larakit-command).

It asks three questions. Press Enter to take the answer it shows:

1. **Panel path**: where the panel lives, `/admin`.
2. **Enable roles and permissions?**: whether to keep roles in the database. The default is No. You can turn them on
   later; the [Roles](../guides/roles.md) guide does.
3. **First admin**: the email, name and password of the first person who signs in. The email and the name default
   to the ones in your git settings. Press Enter at the password for a random one, which is shown once at the end.
   **Write down the email and the password**: you sign in with them in step 5.

Then it shows each step as it runs:

<!-- go -->
```text
┌   LARAKIT   Larakit 0.6.5 · Laravel Go
│
✓  First admin
│  ada@example.com · Ada
│
✓  Larakit added            go.mod · @larakit/core · @larakit/react
✓  Panel created            admin/admin.go
✓  Frontend ready           Inertia · React · resources/js/pages/larakit
✓  Built                    6.94s
✓  Database ready           3 migrations ran
✓  Admin created            ada@example.com
│
✓  Panel ready ────────────────────────────────────────────────────────────╮
│  Start local development using:                                          │
│                                                                          │
│    1. laravel dev                                                        │
│    2. Open http://localhost:8000/admin                                   │
│    3. npx larakit make resource Post  # Scaffold your first CRUD screen  │
╰──────────────────────────────────────────────────────────────────────────╯
```
<!-- /go -->
<!-- rust -->
```text
┌   LARAKIT   Larakit 0.6.5 · Laravel Rust
│
✓  First admin
│  ada@example.com · Ada
│
✓  Larakit added            Cargo.toml · @larakit/core · @larakit/react
✓  Panel created            src/admin.rs
✓  Frontend ready           Inertia · React · resources/js/pages/larakit
✓  Built                    50.66s
✓  Database ready           3 migrations ran
✓  Admin created            ada@example.com
│
✓  Panel ready ────────────────────────────────────────────────────────────╮
│  Start local development using:                                          │
│                                                                          │
│    1. laravel dev                                                        │
│    2. Open http://localhost:8000/admin                                   │
│    3. npx larakit make resource Post  # Scaffold your first CRUD screen  │
╰──────────────────────────────────────────────────────────────────────────╯
```
<!-- /rust -->

The steps are:

<!-- go -->
1. **Larakit added**: `go get github.com/larakitdev/larakit-go@v0.6.5`, and `@larakit/core` and `@larakit/react` in
   `package.json`, installed with the package manager the project uses (found from its lock file).
2. **Panel created**: the panel file `admin/admin.go`, the list of what is in its folders `admin/discovered.go`, and
   `admin.Panel()` in `Packages` in `bootstrap/app.go`.
3. **Frontend ready**: the panel's pages in `resources/js/pages/larakit/`, and a few lines in `resources/js/app.tsx`
   and `resources/css/app.css`.
4. **Built**: `go build`, then the project's `npm run build` (or the same script of its package manager).
5. **Database ready**: `go run . migrate`. A new application has 3 migrations: its users, cache and jobs tables.
6. **Admin created**: `go run . larakit:user` with the first admin's name, email and password.
<!-- /go -->
<!-- rust -->
1. **Larakit added**: `cargo add larakit@=0.6.5`, and `@larakit/core` and `@larakit/react` in `package.json`,
   installed with the package manager the project uses (found from its lock file).
2. **Panel created**: the panel file `src/admin.rs`, the list of what is in its folders `src/admin/discovered.rs`
   with their `mod.rs`, `pub mod admin;` in `src/lib.rs`, and the panel in `with_providers` in `src/app.rs`.
3. **Frontend ready**: the panel's pages in `resources/js/pages/larakit/`, and a few lines in `resources/js/app.tsx`
   and `resources/css/app.css`.
4. **Built**: `cargo build`, then the project's `npm run build` (or the same script of its package manager).
5. **Database ready**: `cargo run -- migrate`. A new application has 3 migrations: its users, cache and jobs tables.
6. **Admin created**: `cargo run -- larakit:user` with the first admin's name, email and password.
<!-- /rust -->

[What install writes](what-install-writes.md) shows each file it adds or changes. It also finds out what it doesn't
need to ask: the language, the user model, and the address to open, from `APP_URL` in `.env`. A project without a
`.env` gets one from `.env.example`, with a fresh `APP_KEY`.

**You should see** "Panel ready" in the box at the end. When a line says "Database skipped" instead of "Database ready", the
database didn't answer: fix the database settings of step 2 and run `npx larakit install` again. It does only what
is missing: the migrations and the first admin.

## 4. Run the application

Start the application with:

```bash
laravel dev
```

It runs the server, a queue worker and Vite together, and keeps running until you press Ctrl+C. Leave it running
while you work: when you save a server file, the application is built again and restarts, and the browser reloads.
When you change a component in `resources/js`, Vite updates the page at once.

**You should see** the line "Server running at `http://127.0.0.1:8000`".

The server listens on port 8000. When another program already uses that port, start it on another one, and tell the
frontend the new address too:

```bash
SERVER_PORT=8001 APP_URL=http://127.0.0.1:8001 laravel dev
```

## 5. Sign in

Open `http://127.0.0.1:8000/admin` in your browser (or the port you chose).

**You should see** the page "Sign in to Admin", with an email and a password field. The panel sends everyone who is
not signed in there, at `/admin/login`.

Sign in with the email and the password of step 3.

**You should see** the dashboard: a menu with "Dashboard" on the left, and two cards, "Welcome to Larakit" with the
version and "Documentation" with a link to these docs. Your initial is in the round button at the top right; it
opens the user menu, with "Profile" and "Log out".

To let someone else in, add them with:

```bash
npx larakit make user
```

It asks for their name, email and password, and prints their user id. [Signing in](../configuration/sign-in.md) has
the password reset and the profile page.

## Next

- [Your first resource](../guides/first-resource.md): a table of blog posts with a form, a filter and a button. It
  starts where this page ends.
- [Upgrade guide](upgrading.md), for a project that has Larakit already.
- Install Larakit's AI agent skills for Claude Code, Cursor or Codex with `npx larakit skills install` (see
  [The command line](../cli/tools.md#skills)).

## Without questions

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

[The command line](../cli/install.md) has the details of every option.

The migrations run without asking, except when `APP_ENV` is `production`: then the command asks, with No as the
default. It runs your application's own `migrate` command, never a reset or seeders.

## The larakit command

To type only `larakit`, as in `larakit install` or `larakit upgrade`, install the command once:

```bash
npm install -g larakit
```

It doesn't update itself, and `npx larakit@latest` doesn't update it either. Run the same command again after each
Larakit release, or it stays on the version you installed while your projects move on. `larakit --version` shows
which version it is. A `larakit` older than the project says so, and names the command that updates it.

## When something fails

When a step up to **Built** fails, the command shows a red `✗` with the reason and puts every file back the way it
was: "All changes were rolled back." Fix the problem and run it again.

When the database can't be reached, the panel stays installed:

```text
▲  Database skipped         Can't connect. Check DB_* in .env, then run npx larakit install again.
```

Running `npx larakit install` again does only what is missing, such as the migrations and the first admin, and lists
the rest under "Already there".

## For production

Build the frontend and the application:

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
application. See [Deployment](../deployment/overview.md).

## Troubleshooting

<!-- go -->
- **"Larakit needs Laravel Go 0.5.x".** Larakit needs go.laravel.com v0.5. Upgrade the application first: ask your
  agent to use Laravel's upgrade skill, or follow the
  [Laravel Go upgrade guide](https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md). Then run the command
  again.
- **"Do this first, then run npx larakit install again".** The command couldn't find where to register the panel, or
  a frontend file it needs (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`). It
  changed nothing. Do the listed steps [by hand](manual-installation.md), or start from an application that `laravel new` made.
- **Vendored dependencies.** In a project with a `vendor/` folder, add Larakit with `go get` and refresh the folder
  with `go mod vendor` before you run the command.
- **An alternate module file.** The command refuses `-modfile` in `GOFLAGS`. Run it with the application's own
  `go.mod`.
<!-- /go -->
<!-- rust -->
- **"Larakit needs Laravel Rust 0.5.x".** Larakit needs laravel-rust 0.5. Upgrade the application first: ask your
  agent to use Laravel's upgrade skill, or follow the
  [Laravel Rust upgrade guide](https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md). Then run the
  command again.
- **"Do this first, then run npx larakit install again".** The command couldn't find where to register the panel, or
  a frontend file it needs (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`). It
  changed nothing. Do the listed steps [by hand](manual-installation.md), or start from an application that `laravel new` made.
- **"Database skipped: Set default-run in Cargo.toml".** A package with more than one binary needs `default-run` in
  `Cargo.toml`, so that the command knows which one is the application. Set it and run the command again.
- **"The existing larakit dependency is optional".** Make the dependency in `Cargo.toml` a normal one, then run the
  command again.
<!-- /rust -->
- **"Database skipped".** The database didn't answer. Check the database settings in `.env` (step 2), start the
  database, and run `npx larakit install` again: it migrates and adds the first admin.
- **"The database already has a table that this app's migrations didn't make".** Another application may use the same
  database, such as one that `.env` names by default. The migrations stop and the first admin isn't created. Give this
  application a database of its own in `.env`. If nothing in the database is needed, `migrate:fresh` deletes all its
  tables and migrates. Then run `npx larakit install` again: it adds the first admin.
- **You ran `migrate:fresh` and the admin is gone.** Run `npx larakit install` again. It asks for the first admin when
  nobody can sign in.
- **"Another installation is in progress".** A run that was stopped can leave `.larakit-install.lock` behind. Check
  that no other install is running, delete the file, and run the command again.
- **"address already in use" when the server starts.** Another program uses port 8000. Start the application on
  another port, as in [step 4](#4-run-the-application).
- **The panel has no styles.** The frontend wasn't built, or `@larakit/react/theme.css` is missing from
  `resources/css/app.css`. Run `laravel dev`, or `npm run build`. `npx larakit doctor` checks the packages, the pages
  and the `larakit()` call.
- **Nobody can sign in.** Add someone with `npx larakit make user`, or give someone a new password with
  `npx larakit user reset`. See [Signing in](../configuration/sign-in.md).
