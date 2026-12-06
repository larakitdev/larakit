---
title: The command line
description: Every npx larakit command and option.
---

# The command line

The `larakit` command adds a panel to a project, turns roles on and off, and starts and tests plugins. It runs on your
own machine with Node.js 20.11 or later; your project and your server never need Node.

```bash
npx larakit install
```

`pnpm dlx larakit ...` and `bunx larakit ...` work the same way. `npx larakit help` (or `--help`, `-h`, or no command
at all) prints every command and option. `npx larakit --version` (or `-v`) prints the version of Larakit it installs
and upgrades to.

| Command | What it does |
|---|---|
| [`larakit install`](#install) | Adds a panel to the <!-- go -->Laravel Go<!-- /go --><!-- rust -->Laravel Rust<!-- /rust --> project in this directory |
| [`larakit upgrade`](#upgrade) | Moves the project to this Larakit version, one version at a time, and changes the code that must change |
| [`larakit roles install`](#roles-install) | Keeps roles and permissions in the database |
| [`larakit roles remove`](#roles-remove) | Goes back to permissions in code |
| [`larakit make`](#make) | Scaffolds a starter resource, page, or widget |
| [`larakit make user`](#make-user) | Adds someone who signs in to the panel |
| [`larakit doctor`](#doctor) | Checks the `@larakit/*` packages, the panel's pages, settings, tables and users for problems |
| [`larakit lang list`, `lang publish`](#lang) | Lists the 64 built-in languages or publishes editable `<locale>.json` files |
| [`larakit theme list`, `theme publish`](#theme) | Lists presets/CSS tokens or writes an editable stylesheet that `app.css` imports |
| [`larakit ui list`, `ui publish`](#ui) | Lists the 24 parts of the layout or writes a `.tsx` component for each that you change |
| [`larakit hooks list`](#hooks) | Lists the 22 UI render hooks |
| [`larakit skills list`, `skills install`](#skills) | Lists the 10 bundled AI agent skills or installs them for Codex/Antigravity, Claude Code, or Cursor |
| [`larakit plugin add <plugin>`](#plugin-add) | Adds a plugin: its Go module or Rust crate, and a copy of its `ui` folder |
| [`larakit plugin update [id...]`](#plugin-update) | Updates plugins and their `ui` copies |
| [`larakit plugin new <id>`](#plugin-new) | Starts a plugin |
| [`larakit plugin test [directory]`](#plugin-test) | Checks a plugin: its manifest, its `ui` folder and its code |

`install` asks its questions and then shows each step as it runs. The other commands that change files list each file
first, as `create` or `change`, and ask before they write. Without a terminal to answer in, such as in a script, they
stop and ask for `--yes`. The changes show in git, so you can undo them there. An unknown command or option prints the
help and exits with code 2.

## install

```bash
npx larakit install [--path /admin] [--roles | --no-roles] [--admin-email ada@example.com] [--admin-name Ada] [--admin-password ...] [--yes] [--dry-run] [--migrate | --no-migrate] [--local path] [--lang go|rust]
```

Adds an admin panel to the <!-- go -->Laravel Go<!-- /go --><!-- rust -->Laravel Rust<!-- /rust --> project in the current directory. The panel's pages are
drawn by the project's own Inertia and React frontend. The command asks three questions, each with a default:

1. The panel's path, `/admin`.
2. Whether to keep roles and permissions in the database: No.
3. The first admin: an email, a name and a password, which is hidden. Leave the password empty for a random one,
   shown once at the end. With roles on, the first admin is a super admin, who may do everything.

Answering is the approval: it then shows each step, with a spinner while it runs.

```text
┌  Larakit 0.5.0 · Laravel Go
│
◆  Larakit added          go.mod · @larakit/core · @larakit/react
◆  Panel created          admin/admin.go
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  8.4s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com · super admin
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```

What it finds out itself, without asking: the language, the package manager (from the lock file), the user model,
`.env` and `APP_KEY`, and the panel's address (from `APP_URL`). The frontend step adds `@larakit/core` and
`@larakit/react` to `package.json` (and Inertia and React when they are missing), the thin pages in
`resources/js/pages/larakit/`, `larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') })` in
`resources/js/app.tsx`, and the panel's styles in `resources/css/app.css`. `laravel dev` starts Vite, so the
command adds nothing for it.

It always builds the project. The migrations run without asking, except when `APP_ENV` is `production`: then it
asks, with No as the default.

When a step fails, it shows a red `✗` with the reason, and puts every file back: "All changes were rolled back."
When the database can't be reached, the panel stays installed:

```text
▲  Database skipped       Can't connect. Check DB_* in .env, then run npx larakit install again.
```

Running the command again does only what is missing, such as the database and the first admin.

| Option | What it does |
|---|---|
| `--path /admin` | The panel's address. Lowercase letters, digits and dashes, such as `/admin` or `/blog/admin` |
| `--roles`, `--no-roles` | Keeps roles and permissions in the database, or not |
| `--admin-email`, `--admin-name`, `--admin-password` | The first admin. The name defaults to the email's first part; without a password, a random one is shown once. `LARAKIT_ADMIN_PASSWORD` can stand in for `--admin-password`, which keeps it out of the shell's history |
| `--yes`, `-y` | Takes the defaults and asks nothing. The first admin is made only with `--admin-email` |
| `--dry-run` | Lists the files it would change and the commands it would run, and changes nothing |
| `--migrate`, `--no-migrate` | Runs the migrations in production without asking, or skips them |
| `--local path` | Uses a Larakit checkout on this computer for the <!-- go -->Go module (a `require` and a `replace` in `go.mod`)<!-- /go --><!-- rust -->Rust crate (a `path` dependency)<!-- /rust --> and links `@larakit/*` to it |
| `--lang go`, `--lang rust` | The project's language. Only needed when a project is both |
| `--scaffold-only` | Writes the files and runs nothing |

The new panel lets in people who are logged in. When the project has a `User` model with a name and an email, the
panel also gets its own sign-in page at `{path}/login`, password reset, and a user menu with "Profile" and "Log out".
See [Signing in](panel/configuration.md#signing-in).

## upgrade

```bash
npx larakit upgrade [--dry-run] [--yes] [--local path] [--from 0.4.5] [--no-build] [--lang go|rust]
```

Moves the project to the Larakit version of this CLI (`npx larakit --version`). The <!-- go -->Go module<!-- /go --><!-- rust -->Rust crate<!-- /rust -->,
`@larakit/core` and `@larakit/react` move together, one version at a time, and each version has its own list of
code changes. The version the project is on comes from <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust -->; `--from` sets it when it can't be read.

It changes code only where it is sure of the change. Everything else goes to a "Do this yourself" list with the file
and line. Before it writes, it shows each change, as file:line with the old and the new text, and asks "Continue?".
With uncommitted changes in git it warns first, so the upgrade's changes stay easy to see and undo.

```text
┌  Larakit 0.4.5 → 0.5.0 · Laravel Go
│
◇  These code changes will be made:
│  admin/admin.go:16    Login: "/login" / Logout  →  Auth: larakit.AppAuth("/login")
│  admin/admin.go:17    Logout: "/logout" removed
│  admin/admin.go:19    CSP: larakit.DefaultCSP removed
│
◆  Packages updated       go.mod · @larakit/core · @larakit/react
◆  Code updated           3 files
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Copies refreshed       2 pages
◆  Built                  9.1s
│
▲  Do this yourself:
│  admin/admin.go:17    Logout: "/logout" was removed. Add a POST route that signs out, then write
│                       Auth: larakit.AppAuth("/login").Logout("/logout").
│
└  Upgraded to 0.5.0: finish the list above.
```

From 0.4 to 0.5 it changes:

| 0.4 | 0.5 |
|---|---|
| <!-- go -->`Login: "/login"`<!-- /go --><!-- rust -->`.login("/login")`<!-- /rust --> | <!-- go -->`Auth: larakit.AppAuth("/login")`<!-- /go --><!-- rust -->`.auth(larakit::app_auth("/login"))`<!-- /rust -->. A logout setting goes to the list |
| <!-- go -->`CSP: larakit.DefaultCSP`<!-- /go --><!-- rust -->`larakit::CSP`<!-- /rust --> | Removed: the app's own headers apply |
| The favicon setting | A `<link rel="icon">` in the app's root view |
| <!-- go -->`Theme.Stylesheets`<!-- /go --><!-- rust -->`.stylesheet(...)`<!-- /rust --> | An `@import` in `resources/css/app.css` (a file under `public/` is copied to `resources/css/`) |
| <!-- go -->`Plugin.Files` and its `//go:embed`<!-- /go --><!-- rust -->`.files(...)` and its `include_dir!`<!-- /rust --> | Removed: the plugin's `ui` folder is built by Vite |
| `script` and `style` in a plugin's `larakit.json` | `"ui": "ui"` with a starting `ui/index.tsx`; porting the old script goes to the list |
| The embedded UI | The frontend step of [install](#install): Inertia, React, the thin pages, `larakit({ ... })` in `app.tsx` |
| `panel-ui/` overrides | `.tsx` parts in `resources/js/larakit/components/parts/`; the folder goes only when nothing in it was edited |
| `theme publish` output in `public/` | `resources/css/larakit-theme.css`, imported from `app.css` |

It also copies the thin pages and the plugins' `ui` folders again. A copy you didn't change is replaced; a changed
one is kept, with the new file beside it as `<name>.new`, and the summary says how many lines differ.

At the end it builds the project and runs the [doctor](#doctor). When a step or the build fails, it puts every file
back: "All changes were rolled back." Running it again on an upgraded project changes nothing.

| Option | What it does |
|---|---|
| `--dry-run` | Shows the code changes, the files and the commands, and the "Do this yourself" list, and changes nothing |
| `--yes`, `-y` | Asks nothing |
| `--local path` | Uses a Larakit checkout on this computer, as [install](#install) does |
| `--from 0.4.5` | The version the project is on, when it can't be read |
| `--no-build` | Skips the build and the doctor |
| `--lang go`, `--lang rust` | The project's language. Only needed when a project is both |

## roles install

```bash
npx larakit roles install [--super id,id] [--lang go|rust] [--yes]
```

Turns roles on in a panel that `larakit install` made. It writes one setting between the `// larakit:roles` and
`// larakit:roles end` lines of the panel file:

```go
// Roles keep who may do what in the database. Super admins may do everything.
Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
```

```rust
// Roles keep who may do what in the database. Super admins may do everything.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
```

| Option | What it does |
|---|---|
| `--super id,id` | The user ids of the super admins. Without it, the command asks |
| `--lang go`, `--lang rust` | The project's language, when a project is both |
| `--yes`, `-y` | Changes the file without asking |

A user id is letters, digits and `@ . _ + -`. If the panel file has no `larakit:roles` lines, the command prints the
setting so you can add it yourself. If roles are on already, nothing changes. Run your migrations afterwards: the
panel brings the tables of the roles. [Permissions](permissions.md) explains roles.

## roles remove

```bash
npx larakit roles remove [--lang go|rust] [--yes]
```

Turns roles off again, by emptying the lines between `// larakit:roles` and `// larakit:roles end`. The tables
`larakit_roles`, `larakit_role_permissions` and `larakit_role_users` stay, with their rows; drop them yourself if you
want them gone.

To change the super admins, run `roles remove`, then `roles install --super ...`, or edit the setting in the file.

## make

```bash
npx larakit make resource <Name> [--lang go|rust] [--force]
npx larakit make page <Name> [--lang go|rust] [--force]
npx larakit make widget <Name> [--lang go|rust] [--force]
```

<!-- go -->
Scaffolds a starter resource, custom page, or dashboard stats widget in `admin/<snake>.go`. Pass `--force` to overwrite an existing file, or `--lang go` when the project also has a `Cargo.toml`.

Resources and pages are added to `Screens` and `Pages` in the `admin/admin.go` that `larakit install` made. Rerun the
same command to register an existing file and keep its source. For another panel file, the CLI prints the line to add.
<!-- /go -->
<!-- rust -->
Scaffolds a starter resource, custom page, or dashboard stats widget in `src/admin/<snake>.rs`. Pass `--force` to overwrite an existing file, or `--lang rust` when the project also has a `go.mod`.

Rust pages are registered automatically in the standard `src/admin.rs` panel builder. Rerun the same command to
register an existing page and preserve its source. For custom panel builders, the CLI prints the lines to add manually.
<!-- /rust -->

## make user

```bash
npx larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--lang go|rust]
```

Adds someone who signs in to a panel with its own [sign-in page](panel/configuration.md#signing-in). It asks for the
name, the email and the password, the password hidden, unless you pass them. The email must be free, and the password
at least 8 characters long. The password is hashed the way your application hashes passwords. Passing `--password`
leaves it in your shell's history and shows it in the process list while the command runs, so leave it out, or set
`LARAKIT_USER_PASSWORD` instead. The command reads the password from there when `--password` is left out.

It runs the panel's own command in your application, which you can also run yourself:

<!-- go -->
```bash
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user
```
<!-- /rust -->

It prints the new user's id. With roles on, add that id to the super admins to let them do everything.

## doctor

```bash
npx larakit doctor [--lang go|rust]
```

Looks for what stops the panel from working, or leaves it more open than you meant. First what only the command
line sees:

- `@larakit/core` and `@larakit/react` are missing, or not the version of <!-- go -->`larakit-go`<!-- /go --><!-- rust -->the `larakit` crate<!-- /rust -->. They must be the same.
- A page of the panel is missing from `resources/js/pages/larakit/`, or `resources/js/app.tsx` doesn't call `larakit(...)`.

Then the panel's own checks:

- A component that a screen names isn't in `resources/js/larakit/components/`.
- A plugin's copy of its `ui` folder is missing, older than the plugin, or changed by hand. The message ends with
  `npx larakit plugin update <id>`, which copies it again.
- `APP_KEY` is empty, or `APP_DEBUG` is on in production.
- The database can't be reached, or a table is missing: the users', the roles', or the `jobs` table that the password
  reset emails wait in on a database queue. `migrate` makes the roles' tables; the others come from your application's
  own migrations. The `jobs` table's migration runs <!-- go -->`queue.CreateTables`<!-- /go --><!-- rust -->`queue::tables!`<!-- /rust -->.
- Nobody can sign in yet. `larakit make user` adds someone.
- In production, the session cookie may travel without HTTPS, `APP_URL` starts with `http://`, or `MAIL_MAILER` is `log`, so
  the reset emails reach nobody.
- The panel has no <!-- go -->`Can` or `Roles`<!-- /go --><!-- rust -->`.can(...)` or `.roles(...)`<!-- /rust -->, so
  everyone whom `Access` lets in may do everything.
- In production, the panel has no Content-Security-Policy of its own (<!-- go -->`CSP`<!-- /go --><!-- rust -->`.csp(...)`<!-- /rust -->). The command can't see a
  policy that your middleware or a proxy adds, so if you send one there, this warning is yours to ignore. See
  [Security](security.md#content-security-policy).

Each check prints a line. A problem makes it exit with code 1, so it can stop a deploy; a warning doesn't. It runs the
panel's own command:

<!-- go -->
```bash
go run . larakit:doctor
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:doctor
```
<!-- /rust -->

## lang

```bash
npx larakit lang list
npx larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]
```

Lists the 64 built-in languages (`*` marks RTL locales) or publishes editable `<locale>.json` files into `lang/vendor/larakit/` so you can override individual keys or add new languages. Existing files are kept unless `--force` is passed. See [Localization](panel/localization.md).

## theme

```bash
npx larakit theme list
npx larakit theme publish [preset] [--out resources/css/larakit-theme.css] [--force]
```

Lists built-in presets and CSS tokens (`--lk-*`), or writes an editable stylesheet seeded from a preset (default `ink`) into `resources/css/larakit-theme.css`, and imports it in `resources/css/app.css` after the panel's own theme, so Vite builds it with the rest. See [Themes and layout](panel/themes-and-layout.md#shadcn-style-theming--component-overrides).

## ui

```bash
npx larakit ui list
npx larakit ui publish [part...] [--all] [--dir resources/js/larakit/components/parts] [--lang go|rust] [--force]
```

Lists the 24 parts of the layout (`brand`, `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`, `table`,
`cell`, `badge`, `empty`, `pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`,
`dashboard`, `widget`, `stat`, `toast`, `loading`, `error`), or writes a `.tsx` component for each part you name into
`resources/js/larakit/components/parts/`. The component draws Larakit's own part, `props.Default`, until you change
it:

```tsx
import type { NavProps } from '@larakit/react';

export default function Nav(props: NavProps) {
    return <props.Default {...props} />;
}
```

It also gives the part to the component in the panel file, <!-- go -->`Parts: map[string]string{"nav": "parts/Nav"}`<!-- /go --><!-- rust -->`.part("nav", "parts/Nav")`<!-- /rust -->.
`--dir` must be inside `resources/js/larakit/components/`. See [Themes and layout](panel/themes-and-layout.md#shadcn-style-theming--component-overrides).

## hooks

```bash
npx larakit hooks list
```

Lists all 22 UI render hook locations (`topbar.*`, `sidebar.*`, `content.*`, `page.header.*`, `table.*`, `form.*`,
`infolist.*`, `body.*`). The server fills them with <!-- go -->`RenderHook`<!-- /go --><!-- rust -->`.render_hook(...)`<!-- /rust -->, a plugin's
`ui` with `hooks`. See [Topbar & Render Hooks](panel/hooks.md).

## skills

```bash
npx larakit skills list
npx larakit skills install [--dir <path>] [--target agents|claude|cursor|all] [--force]
```

Lists all 10 bundled Larakit AI agent skills or copies them into `.agents/skills` (`--target agents`, default for Codex / Antigravity), `.claude/skills` (`--target claude`), `.cursor/skills` (`--target cursor`), all three (`--target all`), or a custom `--dir`. Existing skill folders are kept unless `--force` is passed.

## plugin add

```bash
npx larakit plugin add <module | crate | git URL | folder> [--version v1.2.3] [--force]
```

Adds a plugin to the project:

1. Fetches it, with <!-- go -->`go get`<!-- /go --><!-- rust -->`cargo add`<!-- /rust -->.
2. Copies its `ui` folder to `resources/js/larakit/plugins/<id>/`, with its `larakit.json` beside it.
3. Passes it to `larakit({ plugins: [...] })` in `resources/js/app.tsx`.
4. Adds it to the panel, <!-- go -->`Plugins: []larakit.Plugin{...}`<!-- /go --><!-- rust -->`.plugin(...)`<!-- /rust -->. When the plugin's function needs
   arguments, it prints the line to add instead.
5. Runs the doctor.

There is no npm step: the plugin's `ui` is built by your project's Vite. The copies are not your code, so the command
asks the project's linter and formatter to leave `resources/js/larakit/plugins/` alone. A failing step puts every file
back.

| Option | What it does |
|---|---|
| `--version v1.2.3` | The version to fetch. The default is the latest |
| `--force` | Copies the `ui` again over a copy changed by hand |

## plugin update

```bash
npx larakit plugin update [id...] [--version v1.2.3] [--force]
```

Updates the plugins you name, or all of them, and copies their `ui` again when the version changed. It prints each
plugin's old and new version. A copy that was changed by hand is kept, and named, unless you pass `--force`.

## plugin new

```bash
npx larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
```

Creates a plugin in a new directory, `larakit-<id>`, with an example of a column, a field, a widget, a page and a
route. Its browser part is the `ui/` folder: `ui/index.tsx` returns `definePlugin({ ... })` from `@larakit/react`.
The plugin's own `package.json` holds only what its types need; applications copy the folder with
`larakit plugin add`. The id is lowercase letters, digits and single dashes, and starts with a letter.

<!-- go -->
| Option | What it does |
|---|---|
| `--lang go,rust` | The languages of the plugin: `go`, `rust` or `go,rust`. The default is both |
| `--module path` | The module path. The default is `example.com/larakit-<id>` |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |
<!-- /go -->
<!-- rust -->
| Option | What it does |
|---|---|
| `--lang go,rust` | The languages of the plugin: `go`, `rust` or `go,rust`. The default is both |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |
<!-- /rust -->

It prints what to run next: `cd larakit-<id>`, <!-- go -->`go mod tidy`, <!-- /go --><!-- rust --><!-- /rust -->then `npx larakit plugin test`.
[Plugins](plugins.md) explains every part, and [Custom pages](panel/pages.md) the page.

## plugin test

```bash
npx larakit plugin test [directory] [--skip go,rust]
```

Tests the plugin in a directory, the current one by default. It prints `ok`, `FAIL`, `warn` or `skip` for each step,
and exits with code 1 when a step failed.

1. Reads `larakit.json` and checks it: names, the protocol, the languages and the `ui` folder it names.
2. Checks the `ui` folder: it imports only `react`, `react-dom`, `@inertiajs/react`, `@larakit/*` and its own files,
   since an application copies only the folder; `index.tsx` has a default export; it draws the names `larakit.json`
   lists; and its CSS loads nothing from another site.
3. Checks its types with `tsc --noEmit`, after `npm install` in the plugin. Without TypeScript the step is skipped.
<!-- go -->
4. Runs `go vet ./...` and `go test ./...`. It warns when no test calls the plugin's `Check()`. A plugin inside your
   application has no `go.mod` of its own: then the command finds the application's, in a folder above, and runs
   `go vet` and `go test` on the plugin's folder.
<!-- /go -->
<!-- rust -->
4. Runs `cargo test`. It warns when no test calls the plugin's `check()`. A plugin inside your application has no
   `Cargo.toml` of its own: then the command finds the application's, in a folder above, and runs `cargo test` on the
   whole application.
<!-- /rust -->

| Option | What it does |
|---|---|
| `--skip go,rust` | Leaves out the steps for these languages |

This runs the plugin's code, so test only code you trust.
