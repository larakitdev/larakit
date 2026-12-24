---
title: larakit install
description: Add a panel to a project, and every option of the command.
---

# larakit install

```bash
npx larakit install [--path /admin] [--roles | --no-roles] [--admin-email ada@example.com] [--admin-name Ada] [--admin-password ...] [--yes] [--dry-run] [--migrate | --no-migrate] [--local path] [--lang go|rust] [--scaffold-only]
```

Adds an admin panel to the project in the current directory. The panel's pages are drawn by the project's own
Inertia and React frontend. The command asks three questions, each with a default:

1. The panel's path: `/admin`.
2. Whether to keep roles and permissions in the database: No.
3. The first admin: an email, a name and a password, which is hidden. Leave the password empty for a random one,
   shown once at the end. With roles on, the first admin is a super admin, who may do everything. When the email
   has an account already, that account becomes the super admin and keeps its password
   ([larakit user reset](tools.md#user-reset) gives it a new one).

Then it shows each step, with a spinner while it runs:

<!-- go -->
```text
┌   LARAKIT   Larakit 0.6.4 · Laravel Go
│
✓  Enable roles and permissions?
│  Yes
│
✓  First admin
│  ada@example.com · Ada
│
✓  Larakit added            go.mod · @larakit/core · @larakit/react
✓  Panel created            admin/admin.go
✓  Frontend ready           Inertia · React · resources/js/pages/larakit
✓  Built                    6.65s
✓  Database ready           5 migrations ran
✓  Admin created            ada@example.com · super admin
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
┌   LARAKIT   Larakit 0.6.4 · Laravel Rust
│
✓  Enable roles and permissions?
│  Yes
│
✓  First admin
│  ada@example.com · Ada
│
✓  Larakit added            Cargo.toml · @larakit/core · @larakit/react
✓  Panel created            src/admin.rs
✓  Frontend ready           Inertia · React · resources/js/pages/larakit
✓  Built                    56.38s
✓  Database ready           4 migrations ran
✓  Admin created            ada@example.com · super admin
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

Open the address and sign in as the first admin: you see the dashboard of the new panel, with the Larakit version
and a link to these docs.

What the command does:

<!-- go -->
- Adds the Go module `github.com/larakitdev/larakit-go` to `go.mod`.
- Writes the panel to `admin/admin.go` and adds `admin.Panel()` to the application's packages in `bootstrap/app.go`.
- Writes `admin/discovered.go`, the list of the resources, pages and widgets in `admin/resources`, `admin/pages` and
  `admin/widgets`, which the panel names. See [larakit discover](discover.md).
<!-- /go -->
<!-- rust -->
- Adds the `larakit` crate to `Cargo.toml`.
- Writes the panel to `src/admin.rs` and registers it in `src/app.rs`.
- Writes `src/admin/discovered.rs` and the `mod.rs` of `src/admin/resources`, `src/admin/pages` and
  `src/admin/widgets`: the list of what is in them, which the panel names. See [larakit discover](discover.md).
<!-- /rust -->
- Adds `@larakit/core` and `@larakit/react` to `package.json`, and Inertia and React when they are missing.
- Writes the thin pages the panel shows into `resources/js/pages/larakit/`.
- Calls `larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') })` in `resources/js/app.tsx`.
- Imports the panel's styles in `resources/css/app.css`.
- Builds the project, runs the migrations and creates the first admin.

It finds out the rest without asking: the package manager (from the lock file), the user model, `.env` and
`APP_KEY`, and the panel's address (from `APP_URL`). `laravel dev` starts Vite, so the command adds nothing for that.

The migrations run without asking, except when `APP_ENV` is `production`: then it asks, with No as the default.

When a step fails, it shows a red `✗` with the reason and puts every file back: "All changes were rolled back."
When the migrations don't run, because you said No in production or passed `--no-migrate`, the panel stays
installed:

<!-- go -->
```text
▲  Database skipped         Run go run . migrate, then npx larakit install again for the first admin.
```
<!-- /go -->
<!-- rust -->
```text
▲  Database skipped         Run cargo run -- migrate, then npx larakit install again for the first admin.
```
<!-- /rust -->

Running the command again does only what is missing, such as the database and the first admin.

When the project is already on a newer Larakit than the command, the command is the old one: it stops before it changes
anything and says how to get the newer one, such as "Update it with `bun add -g larakit@latest`, then run larakit install
again." for a `larakit` installed with bun, or "Run `bunx larakit@latest install`." for one run with `bunx`. On a newer
Laravel than its own, it says the same way that a newer `larakit` may support it.

| Option | What it does |
|---|---|
| `--path /admin` | The panel's address. Lowercase letters, digits and dashes, such as `/admin` or `/blog/admin` |
| `--roles`, `--no-roles` | Keeps roles and permissions in the database, or not |
| `--admin-email`, `--admin-name`, `--admin-password` | The first admin. The name defaults to the first part of the email; without a password, a random one is shown once. `LARAKIT_ADMIN_PASSWORD` can stand in for `--admin-password`, which keeps the password out of the shell's history |
| `--yes`, `-y` | Takes the defaults and asks nothing. The first admin is made only with `--admin-email` |
| `--dry-run` | Lists the files it would change and the commands it would run, and changes nothing |
| `--migrate`, `--no-migrate` | Runs the migrations in production without asking, or skips them |
| `--local path` | Uses a Larakit checkout on this computer for <!-- go -->the Go module (a `require` and a `replace` in `go.mod`)<!-- /go --><!-- rust -->the `larakit` crate (a `path` dependency)<!-- /rust --> and for `@larakit/*` |
| `--lang go`, `--lang rust` | The project's language. Only needed when a directory has both |
| `--scaffold-only` | Writes the files and runs nothing: no packages, no build, no migrations, no admin. Run `install` again later for the rest |

The new panel lets in people who are signed in. When the project has a `User` model with a name and an email, the
panel also gets its own sign-in page at `{path}/login`, password reset, and a user menu with "Profile" and "Log out".
See [Signing in](../configuration/sign-in.md).
