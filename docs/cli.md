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

`pnpm dlx larakit ...` and `bunx larakit ...` work the same way. `npx larakit --help` (or `-h`, or no command at all)
prints every command and option.

| Command | What it does |
|---|---|
| [`larakit install`](#install) | Adds a panel to the <!-- go -->Laravel Go<!-- /go --><!-- rust -->Laravel Rust<!-- /rust --> project in this directory |
| [`larakit roles install`](#roles-install) | Keeps roles and permissions in the database |
| [`larakit roles remove`](#roles-remove) | Goes back to permissions in code |
| [`larakit make`](#make) | Scaffolds a starter resource, page, or widget |
| [`larakit make user`](#make-user) | Adds someone who signs in to the panel |
| [`larakit doctor`](#doctor) | Checks the panel's settings, tables and users for problems |
| [`larakit lang list`, `lang publish`](#lang) | Lists the 64 built-in languages or publishes editable `<locale>.json` files |
| [`larakit theme list`, `theme publish`](#theme) | Lists presets/CSS tokens or generates an editable stylesheet |
| [`larakit ui list`, `ui publish`](#ui) | Lists the 22 overridable UI components or scaffolds a local override plugin |
| [`larakit hooks list`, `hooks publish`](#hooks) | Lists the 22 UI render hooks or scaffolds a local `api.hook` plugin without component overrides |
| [`larakit skills list`, `skills install`](#skills) | Lists the 10 bundled AI agent skills or installs them for Codex/Antigravity, Claude Code, or Cursor |
| [`larakit plugin new <id>`](#plugin-new) | Starts a plugin |
| [`larakit plugin test [directory]`](#plugin-test) | Checks a plugin, also in a real browser |

Commands that change files list each file first, as `create` or `change`, and ask before they write. Without a
terminal to answer in, such as in a script, they stop and ask for `--yes`. The changes show in git, so you can undo
them there. An unknown command or option prints the help and exits with code 2.

## install

```bash
npx larakit install [--path /admin] [--roles | --no-roles] [--super id,id] [--lang go|rust] [--local path] [--yes]
```

Adds an admin panel to the <!-- go -->Laravel Go<!-- /go --><!-- rust -->Laravel Rust<!-- /rust --> project in the current directory. It asks for what the options leave
out. [Installation](getting-started/installation.md) shows what it writes.

<!-- go -->
| Option | What it does |
|---|---|
| `--path /admin` | The panel's address. Lowercase letters, digits and dashes, such as `/admin` or `/blog/admin`. Without it, the command asks, with `/admin` as the default |
| `--roles` | Keeps roles and permissions in the database |
| `--no-roles` | Doesn't. Without either, the command asks; the answer defaults to yes. With `--yes` or without a terminal, roles stay off |
| `--super id,id` | The user ids of the super admins, who may do everything. Only with roles. Without it, the command asks |
| `--lang go` | The project's language. Only needed when the project is also a Rust project |
| `--local path` | Uses a Larakit checkout on this computer in place of the published package. It adds a `require` and a `replace` to `go.mod` |
| `--yes`, `-y` | Changes the files without asking |
<!-- /go -->
<!-- rust -->
| Option | What it does |
|---|---|
| `--path /admin` | The panel's address. Lowercase letters, digits and dashes, such as `/admin` or `/blog/admin`. Without it, the command asks, with `/admin` as the default |
| `--roles` | Keeps roles and permissions in the database |
| `--no-roles` | Doesn't. Without either, the command asks; the answer defaults to yes. With `--yes` or without a terminal, roles stay off |
| `--super id,id` | The user ids of the super admins, who may do everything. Only with roles. Without it, the command asks |
| `--lang rust` | The project's language. Only needed when the project is also a Go project |
| `--local path` | Uses a Larakit checkout on this computer in place of the published package. It adds a `path` dependency to `Cargo.toml` |
| `--yes`, `-y` | Changes the files without asking |
<!-- /rust -->

What it does:

<!-- go -->
- Writes the panel to `admin/admin.go`. If that file exists and the command did not make it, it stops.
- Registers the panel: `admin.Panel()` in `Packages` in `bootstrap/app.go`. When it can't tell where the line goes,
  it tells you to add it yourself and exits with code 1.
- Adds nothing to `go.mod`: `go mod tidy` fetches the module afterwards.
- Runs `gofmt` on the files it wrote.
- Prints what to run next: `go mod tidy`, then `go run . migrate`.
<!-- /go -->
<!-- rust -->
- Writes the panel to `src/admin.rs`. If that file exists and the command did not make it, it stops.
- Registers the panel: `providers.add(crate::admin::panel())` in `with_providers` in `src/app.rs`. It also adds
  `pub mod admin;` to `src/lib.rs`. When it can't tell where the line goes, it tells you to add it yourself and exits
  with code 1.
- Adds `larakit` to `[dependencies]` in `Cargo.toml`.
- Prints what to run next: `cargo run -- migrate`.
<!-- /rust -->

The new panel lets in people who are logged in. When the project has a `User` model with a name and an email, the
panel also gets its own sign-in page at `{path}/login`, password reset, and a user menu with "Profile" and "Log out".
See [Signing in](panel/configuration.md#signing-in). Running the command again when the panel is there changes nothing.

With roles on and no super admin, the panel is empty for everyone, and the command says so.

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
Scaffolds a starter resource, custom page, or dashboard stats widget in `admin/<snake>.go`, and prints the exact line to register it in `admin/admin.go`. Pass `--force` to overwrite an existing file, or `--lang go` when the project also has a `Cargo.toml`.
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
leaves it in your shell's history, so leave it out when you can.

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

Looks for what stops the panel from working, or leaves it more open than you meant:

- `APP_KEY` is empty, or `APP_DEBUG` is on in production.
- The database can't be reached, or a table is missing: the users', the roles', or the `jobs` table that the password
  reset emails wait in on a database queue. `migrate` makes the roles' tables; the others come from your application's
  own migrations. The `jobs` table's migration runs <!-- go -->`queue.CreateTables`<!-- /go --><!-- rust -->`queue::tables!`<!-- /rust -->.
- Nobody can sign in yet. `larakit make user` adds someone.
- In production, the session cookie may travel without HTTPS, `APP_URL` starts with `http://`, or `MAIL_MAILER` is `log`, so
  the reset emails reach nobody.
- The panel has no <!-- go -->`Can` or `Roles`<!-- /go --><!-- rust -->`.can(...)` or `.roles(...)`<!-- /rust -->, so
  everyone whom `Access` lets in may do everything, or it sends no Content-Security-Policy.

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
npx larakit theme publish [preset] [--out public/css/panel.css] [--force]
```

Lists built-in presets and CSS tokens (`--lk-*`), or scaffolds an editable stylesheet seeded from a preset (default `ink`) into `public/css/panel.css`. See [Themes and layout](panel/themes-and-layout.md#shadcn-style-theming--component-overrides).

## ui

```bash
npx larakit ui list
npx larakit ui publish [component...] [--all] [--dir panel-ui] [--lang go|rust] [--force]
```

Lists all 22 overridable UI components (`nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`, `table`, `cell`, `badge`, `empty`, `pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`, `dashboard`, `widget`, `stat`, `toast`, `loading`) or scaffolds a local `panel-ui/` override plugin that wraps or replaces them. See [Themes and layout](panel/themes-and-layout.md#shadcn-style-theming--component-overrides) and [Plugins](plugins.md).

## hooks

```bash
npx larakit hooks list
npx larakit hooks publish [hook...] [--all] [--dir panel-hooks] [--lang go|rust] [--force]
```

Lists all 22 UI render hook locations (`topbar.*`, `sidebar.*`, `content.*`, `page.header.*`, `table.*`, `form.*`, `infolist.*`, `body.*`) or scaffolds a local `panel-hooks/` plugin registering `api.hook(name, ...)` without overriding core components. See [Topbar & Render Hooks](panel/hooks.md).

## skills

```bash
npx larakit skills list
npx larakit skills install [--dir <path>] [--target agents|claude|cursor|all] [--force]
```

Lists all 10 bundled Larakit AI agent skills or copies them into `.agents/skills` (`--target agents`, default for Codex / Antigravity), `.claude/skills` (`--target claude`), `.cursor/skills` (`--target cursor`), all three (`--target all`), or a custom `--dir`. Existing skill folders are kept unless `--force` is passed.

## plugin new

```bash
npx larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
```

Creates a plugin in a new directory, `larakit-<id>`, with an example of a column, a field, a widget, a page and a
route. The id is lowercase letters, digits and single dashes, and starts with a letter.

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
npx larakit plugin test [directory] [--skip go,rust,browser]
```

Tests the plugin in a directory, the current one by default. It prints `ok`, `FAIL`, `warn` or `skip` for each step,
and exits with code 1 when a step failed.

1. Reads `larakit.json` and checks it: names, the protocol, the languages and the files it names.
2. Warns when the stylesheet loads something from another site.
3. Loads the script outside a browser, checks that it adds exactly what the manifest lists, and draws each component
   with odd values and with the examples in `larakit.test.json`.
4. Opens the plugin in a Chrome, Chromium or Edge on this computer, in Larakit's real UI with a pretend server,
   light on a computer and dark on a phone. Errors, fields the keyboard can't reach and requests without the CSRF
   token fail; hard-to-read text and controls without a name are named. Your own browser tests go in
   `larakit.browser.mjs`.
<!-- go -->
5. Runs `go vet ./...` and `go test ./...`. It warns when no test calls the plugin's `Check()`. A plugin inside your
   application has no `go.mod` of its own: then the command finds the application's, in a folder above, and runs
   `go vet` and `go test` on the plugin's folder.
<!-- /go -->
<!-- rust -->
5. Runs `cargo test`. It warns when no test calls the plugin's `check()`. A plugin inside your application has no
   `Cargo.toml` of its own: then the command finds the application's, in a folder above, and runs `cargo test` on the
   whole application.
<!-- /rust -->

| Option | What it does |
|---|---|
| `--skip go,rust,browser` | Leaves out the steps for these languages, or the browser, or both |

The browser has an empty profile and reaches only this computer. Without a browser the step is skipped; set
`LARAKIT_BROWSER` to the path of one to say where it is.

This runs the plugin's code, so test only code you trust.
