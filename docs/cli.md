---
title: The command line
description: Every npx larakit command and option.
---

# The command line

The `larakit` command adds a panel to a project, upgrades it to a new Larakit, scaffolds screens, and adds, starts and
tests plugins. You run it in the project's directory. It needs Node.js 20.11 or later, which the project needs anyway
for its Vite build.

```bash
npx larakit install
```

On larakit.com each command can be shown for npm, pnpm or bun.

`npx` and `bunx` keep the package they downloaded, and may run that copy again even after a new version is out. Add
`@latest` to run the newest one, as in `npx larakit@latest upgrade`. To type only `larakit`, install the command once,
and run the same command again after each release:

```bash
npm install -g larakit
```

`larakit --version` shows which version runs.

```bash
npx larakit@latest --version
```

| Command | What it does |
|---|---|
| [`larakit install`](#install) | Adds a panel to the project in this directory |
| [`larakit upgrade`](#upgrade) | Moves the project to this Larakit version, and changes the code that must change |
| [`larakit roles install`](#roles-install) | Keeps roles and permissions in the database |
| [`larakit roles remove`](#roles-remove) | Goes back to permissions in code |
| [`larakit make resource`, `page`, `widget`](#make) | Writes a starting resource, page or dashboard widget |
| [`larakit make user`](#make-user) | Adds someone who signs in to the panel |
| [`larakit doctor`](#doctor) | Looks for what stops the panel from working |
| [`larakit lang list`, `lang publish`](#lang) | Lists the 64 built-in languages, or copies their texts into the project to change |
| [`larakit theme list`, `theme publish`](#theme) | Lists the theme presets and CSS tokens, or writes a stylesheet of tokens to change |
| [`larakit ui list`, `ui publish`](#ui) | Lists the 24 parts of the layout, or writes a component for a part to change |
| [`larakit hooks list`](#hooks) | Lists the 22 render hooks |
| [`larakit skills list`, `skills install`](#skills) | Lists the 10 bundled agent skills, or copies them for an AI coding agent |
| [`larakit plugin add`](#plugin-add) | Adds a plugin to the project |
| [`larakit plugin update`](#plugin-update) | Updates plugins and their copies |
| [`larakit plugin new`](#plugin-new) | Starts a plugin |
| [`larakit plugin test`](#plugin-test) | Checks a plugin |
| [`larakit help`, `larakit version`](#help-and-version) | Lists the commands, a command's options, or the version |

Commands that change files show what they change. `install` and `upgrade` ask their questions, then show each step
as it runs; when a step fails, they put every file back. Without a terminal to answer in, such as in a script or in
CI, pass `--yes`. The changes show in git, so you can review and undo them there.

An unknown command or option prints the help and exits with code 2.

## install

```bash
npx larakit install [--path /admin] [--roles | --no-roles] [--admin-email ada@example.com] [--admin-name Ada] [--admin-password ...] [--yes] [--dry-run] [--migrate | --no-migrate] [--local path] [--lang go|rust] [--scaffold-only]
```

Adds an admin panel to the project in the current directory. The panel's pages are drawn by the project's own
Inertia and React frontend. The command asks three questions, each with a default:

1. The panel's path: `/admin`.
2. Whether to keep roles and permissions in the database: No.
3. The first admin: an email, a name and a password, which is hidden. Leave the password empty for a random one,
   shown once at the end. With roles on, the first admin is a super admin, who may do everything. When the email
   has an account already, that account becomes the super admin and keeps its password.

Then it shows each step, with a spinner while it runs:

<!-- go -->
```text
┌  Larakit 0.5.1 · Laravel Go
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
<!-- /go -->
<!-- rust -->
```text
┌  Larakit 0.5.1 · Laravel Rust
│
◆  Larakit added          Cargo.toml · @larakit/core · @larakit/react
◆  Panel created          src/admin.rs
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  41.2s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com · super admin
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```
<!-- /rust -->

Open the address and sign in as the first admin: you see the dashboard of the new panel, with the Larakit version
and a link to these docs.

What the command does:

<!-- go -->
- Adds the Go module `github.com/larakitdev/larakit-go` to `go.mod`.
- Writes the panel to `admin/admin.go` and adds `admin.Panel()` to the application's packages in `bootstrap/app.go`.
<!-- /go -->
<!-- rust -->
- Adds the `larakit` crate to `Cargo.toml`.
- Writes the panel to `src/admin.rs` and registers it in `src/app.rs`.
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
When the database can't be reached, the panel stays installed:

<!-- go -->
```text
▲  Database skipped       Run go run . migrate, then npx larakit install again for the first admin.
```
<!-- /go -->
<!-- rust -->
```text
▲  Database skipped       Run cargo run -- migrate, then npx larakit install again for the first admin.
```
<!-- /rust -->

Running the command again does only what is missing, such as the database and the first admin.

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
See [Signing in](panel/sign-in.md).

## upgrade

```bash
npx larakit upgrade [--dry-run] [--yes] [--local path] [--from 0.4.5] [--no-build] [--lang go|rust]
```

Moves the project to the Larakit version of this command (`npx larakit --version`), so run it as
`npx larakit@latest upgrade`: an older copy that `npx` kept moves the project only as far as its own version. The <!-- go -->Go module<!-- /go --><!-- rust -->`larakit` crate<!-- /rust -->,
`@larakit/core` and `@larakit/react` move together, one version at a time, and each version has its own list of code changes. The version the project is on
comes from <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust -->; `--from` sets it when it can't be read.

It changes code only where it is sure of the change. Everything else goes to a "Do this yourself" list, with the file
and the line. Before it writes, it shows each change as file:line with the old and the new text, and asks
"Continue?". With uncommitted changes in git it warns first, so that the upgrade's own changes stay easy to see.

<!-- go -->
```text
┌  Larakit 0.4.5 → 0.5.1 · Laravel Go
│
◇  These code changes will be made:
│  admin/admin.go:16    Login: "/login" / Logout  →  Auth: larakit.AppAuth("/login")
│  admin/admin.go:17    Logout: "/logout" removed
│  admin/admin.go:19    CSP: larakit.DefaultCSP removed (no default policy in 0.5: the app sets its own)
│
◆  Packages updated       go.mod · @larakit/core · @larakit/react
◆  Code updated           1 file
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Copies refreshed       2 pages
◆  Built                  9.1s
│
▲  Do this yourself:
│  admin/admin.go:17    Logout: "/logout" was removed. Add a POST route that signs out, then write
│                       Auth: larakit.AppAuth("/login").Logout("/logout").
│
└  Upgraded to 0.5.1: finish the list above.
```
<!-- /go -->
<!-- rust -->
```text
┌  Larakit 0.4.5 → 0.5.1 · Laravel Rust
│
◇  These code changes will be made:
│  src/admin.rs:14      .login("/login") / .logout()  →  .auth(larakit::app_auth("/login"))
│  src/admin.rs:15      .logout::<User>() removed
│  src/admin.rs:18      .csp(larakit::CSP) removed (no default policy in 0.5: the app sets its own)
│
◆  Packages updated       Cargo.toml · @larakit/core · @larakit/react
◆  Code updated           1 file
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Copies refreshed       2 pages
◆  Built                  38.5s
│
▲  Do this yourself:
│  src/admin.rs:15      .logout::<User>() was removed. Add a POST route that signs out, then write
│                       .auth(larakit::app_auth("/login").logout("/logout")).
│
└  Upgraded to 0.5.1: finish the list above.
```
<!-- /rust -->

From 0.4 to 0.5 it changes:

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")`. A `Logout` setting goes to the list |
| `CSP: larakit.DefaultCSP` | Removed, with the import it leaves unused: the application's own headers apply |
| `Favicon` | A `<link rel="icon">` in the application's root view |
| `Theme.Stylesheets` | An `@import` in `resources/css/app.css`; a file under `public/` is copied to `resources/css/` |
| `Plugin.Files` and its `//go:embed` | Removed: the plugin's `ui` folder is built by Vite |
| `script` and `style` in a plugin's `larakit.json` | `"ui": "ui"` with a starting `ui/index.tsx`, copied into the project; porting the old script goes to the list |
| The embedded UI | The frontend of [install](#install): Inertia, React, the thin pages and `larakit({ ... })` in `app.tsx` |
| `panel-ui/` overrides | Components in `resources/js/larakit/components/parts/`, given to their parts in `Parts`. The folder goes only when nothing in it was edited |
| `theme publish` output in `public/` | `resources/css/larakit-theme.css`, imported from `app.css` |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))`. A `.logout(...)` goes to the list |
| `larakit::CSP` | Removed, with its `use`: the application's own headers apply |
| `.favicon(...)` | A `<link rel="icon">` in the application's root view |
| `Theme { stylesheets: ... }` | An `@import` in `resources/css/app.css`; a file under `public/` is copied to `resources/css/` |
| `Plugin::files(...)` | Removed, with its `laravel::embed` use: the plugin's `ui` folder is built by Vite |
| `script` and `style` in a plugin's `larakit.json` | `"ui": "ui"` with a starting `ui/index.tsx`, copied into the project; porting the old script goes to the list |
| The embedded UI | The frontend of [install](#install): Inertia, React, the thin pages and `larakit({ ... })` in `app.tsx` |
| `panel-ui/` overrides | Components in `resources/js/larakit/components/parts/`, given to their parts with `.part(...)`. The folder goes only when nothing in it was edited |
| `theme publish` output in `public/` | `resources/css/larakit-theme.css`, imported from `app.css` |
<!-- /rust -->

It also copies the thin pages and the plugins' `ui` folders again. A copy you didn't change is replaced. A copy you
changed is kept, with the new file beside it as `<name>.new`, and the summary says how many lines differ.

At the end it builds the project and runs the [doctor](#doctor). When a step or the build fails, it puts every file
back: "All changes were rolled back." Running it again on an upgraded project changes nothing.

The project moves only to the version of the command that runs. When the project is already on a newer Larakit,
on the server side or in `@larakit/react`, the command stops and says to run `npx larakit@latest upgrade`.

| Option | What it does |
|---|---|
| `--dry-run` | Shows the code changes, the files, the commands and the "Do this yourself" list, and changes nothing |
| `--yes`, `-y` | Asks nothing |
| `--local path` | Uses a Larakit checkout on this computer, as [install](#install) does |
| `--from 0.4.5` | The version the project is on, when it can't be read |
| `--no-build` | Leaves out the build and the doctor, such as in CI or where the project can't build |
| `--lang go`, `--lang rust` | The project's language. Only needed when a directory has both |

## roles install

```bash
npx larakit roles install [--super id,id] [--lang go|rust] [--yes]
```

Turns roles on in a panel that `larakit install` made, with the [Roles screen](permissions.md#the-roles-screen)
that manages them. It writes the roles setting between the `// larakit:roles` and `// larakit:roles end` lines of the
panel file, and turns the screen on:

<!-- go -->
```go fragment
p := &larakit.Panel{
	// ...
	// larakit:roles
	// Roles keep who may do what in the database. Super admins may do everything, by their user id.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
	// larakit:roles end
}
// The Roles screen manages the roles and what each may do, from the menu.
return p.RolesScreen()
```

The panel is kept in `p` so that the screen can go on it: `return &larakit.Panel{...}` becomes `p := &larakit.Panel{...}`.
<!-- /go -->
<!-- rust -->
```rust fragment
// larakit:roles
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// The Roles screen manages the roles and what each may do, from the menu.
.roles_screen()
// larakit:roles end
```
<!-- /rust -->

| Option | What it does |
|---|---|
| `--super id,id` | The user ids of the super admins. Without it, the command asks |
| `--lang go`, `--lang rust` | The project's language, when a directory has both |
| `--yes`, `-y` | Changes the file without asking |

A user id is letters, digits and `@ . _ + -`. Without a super admin, the command warns: nobody has a role yet, so
the panel is empty for everyone. When the panel file has no `larakit:roles` lines, the command prints the setting so
you can add it yourself. When roles and the screen are on already, nothing changes; when roles are on without the
screen, as an older `larakit` left them, it turns only the screen on. "Roles" is then in the menu, at `/admin/roles`.

Run your migrations afterwards: the panel brings the tables of the roles. [Permissions](permissions.md) explains
roles.

## roles remove

```bash
npx larakit roles remove [--lang go|rust] [--yes]
```

Turns roles off again by emptying the lines between `// larakit:roles` and `// larakit:roles end`, and takes the
Roles screen that `roles install` turned on away with them. The tables
`larakit_roles`, `larakit_role_permissions` and `larakit_role_users` stay, with their rows; drop them yourself if you
want them gone.

To change the super admins, run `roles remove` and then `roles install --super ...`, or edit the setting in the file.

## make

```bash
npx larakit make resource <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> --resource <resource> --type list|create|edit|view [--lang go|rust] [--force] [--dry-run]
npx larakit make widget <Name> [--lang go|rust] [--force] [--dry-run] [--stats]
```

Writes the files to start from. The name may be `Post`, `BlogPost`, `blog-post` or `blog post`; the address and the
title come from it (`blog-post`, "Blog Post").

A page and a widget are drawn by a React component of your own, so the command writes two files: the server's and
the component's.

<!-- go -->
The server file is `admin/<snake>.go` in package `admin`, such as `admin/blog_post.go`:

| Kind | What the server file has | The component |
|---|---|---|
| `resource` | `func BlogPost() *larakit.Resource[models.BlogPost]`: a table with an `id` and a `name` column, sorted by `-id`. The model is `models.BlogPost` of your application | None |
| `page` | `func BlogPost() *larakit.Page`: a page at `/admin/blog-post` with `Component("pages/BlogPost")`, a `Load` function that sends a message, and a "Say hello" call | `resources/js/larakit/components/pages/BlogPost.tsx` shows the message and a button that runs the call |
| `widget` | `func BlogPost() *larakit.Widget`: a `ComponentWidget` that sends `{"value": 0}` | `resources/js/larakit/components/widgets/BlogPost.tsx` shows the value |
| `widget --stats` | `func BlogPost() *larakit.Widget`: a stats widget with one number to replace, drawn by Larakit | None |

In the `admin/admin.go` that `larakit install` made, the command adds a resource to `Screens`, a page to `Pages` and
a widget to `Dashboard`. For a panel file that `install` didn't make, it prints the line to add.
<!-- /go -->
<!-- rust -->
The server file is `src/admin/<snake>.rs`, such as `src/admin/blog_post.rs`:

| Kind | What the server file has | The component |
|---|---|---|
| `resource` | `pub fn resource() -> Resource<BlogPost>`: a table with an `id` column, sortable with `.sortable(BlogPost::id)`. The model is `crate::models::BlogPost` of your application, with an `id` field | None |
| `page` | `pub fn page() -> Page`: a page at `/admin/blog-post` with `.component("pages/BlogPost")`, a `.load(...)` that sends a message, and a "Say hello" call | `resources/js/larakit/components/pages/BlogPost.tsx` shows the message and a button that runs the call |
| `widget` | `pub fn widget() -> Widget`: a `component_widget` that sends `{"value": 0}` | `resources/js/larakit/components/widgets/BlogPost.tsx` shows the value |
| `widget --stats` | `pub fn widget() -> Widget`: a stats widget with one number to replace, drawn by Larakit | None |

In the `src/admin.rs` that `larakit install` made, the command adds the `mod blog_post;` line and registers a page
with `.page(blog_post::page())` and a widget in `.dashboard([...])`. For a resource, it prints the `mod` line and the
`.screen(...)` to add.
<!-- /rust -->

The page's component gets the props of every [page of your own](panel/pages.md): `data`, what the server's load
function sent, and `run`, which runs one of the page's calls. The widget's component gets `data` and `reload`; see
[Dashboards](dashboards.md#a-widget-drawn-by-your-own-component). Vite picks both up while `laravel dev` runs, so the
page shows in the menu and the widget on the dashboard after the server restarts.

`--dry-run` says which files it would write and where it would register them, and writes nothing. A file that exists
is kept: the command stops, unless you pass `--force` to write it again. Running the command again for a server file
that exists but is not registered yet registers it and keeps the file.

### A resource's own page

```bash
npx larakit make page Edit --resource orders --type edit
```

With `--resource` and `--type`, `make page` draws one of a resource's own pages, `list`, `create`, `edit` or `view`,
with a component of your own. It writes only `resources/js/larakit/components/orders/Edit.tsx`, which wraps
Larakit's page, and names it in the resource's server file:
<!-- go -->
`PageComponent("edit", "orders/Edit")` right after `larakit.For[...](...)` in `admin/orders.go`.
<!-- /go -->
<!-- rust -->
`.page_component("edit", "orders/Edit")` right after `Resource::new(...)` in `src/admin/orders.rs`.
<!-- /rust -->
[Resources](resources/overview.md#drawing-a-resources-pages-yourself) shows what the component gets.

Run `make resource` first: without the resource's server file the command stops. When it can't find the resource
in the file, it prints the line to add. Running it again says the page is already named; to give the page another
component, pass `--force`, which replaces the name. An existing `.tsx` is kept unless you pass `--force`.
`--dry-run` writes nothing.

## make user

```bash
npx larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--lang go|rust]
```

Adds someone who signs in to a panel with its own [sign-in page](panel/sign-in.md). It asks for the
name, the email and the password, the password hidden, unless you pass them. The email must be free, and the password
at least 8 characters long. The password is hashed the way your application hashes passwords.

`--password` stays in your shell's history, so leave it out and type the password when asked, or set
`LARAKIT_USER_PASSWORD`. The command passes the password to the application in that variable, never as an argument.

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

It prints the new user's id. With roles on, add that id to the super admins to let them do everything. When another
account has the email, it stops and prints that account's id.

## doctor

```bash
npx larakit doctor [--lang go|rust]
```

Looks for what stops the panel from working, or leaves it more open than you meant. First what only the command
line sees:

- `@larakit/core` or `@larakit/react` is missing, or not the version of <!-- go -->`larakit-go`<!-- /go --><!-- rust -->the `larakit` crate<!-- /rust -->. They must be the same: the message ends with `npx larakit@latest upgrade`, which moves both.
- A page of the panel is missing from `resources/js/pages/larakit/`, or `resources/js/app.tsx` doesn't call `larakit(...)`.

Then the panel's own checks:

- A component that a screen or page names isn't in `resources/js/larakit/components/`.
- A plugin's copy of its `ui` folder is missing or older than the plugin. The message ends with
  `npx larakit plugin update <id>`, which copies it again.
- `APP_KEY` is empty, or `APP_DEBUG` is on in production.
- The database can't be reached, or a table is missing: the users', the roles', or the `jobs` table that the password
  reset emails wait in on a database queue. `migrate` makes the roles' tables; the others come from your
  application's own migrations. The `jobs` table's migration runs <!-- go -->`queue.CreateTables`<!-- /go --><!-- rust -->`queue::tables!`<!-- /rust -->.
- Nobody can sign in yet. `larakit make user` adds someone.
- In production, the session cookie may travel without HTTPS, `APP_URL` starts with `http://`, or `MAIL_MAILER` is
  `log`, so the reset emails reach nobody.
- The panel has no <!-- go -->`Can` or `Roles`<!-- /go --><!-- rust -->`.can(...)` or `.roles(...)`<!-- /rust -->, so
  everyone who may enter may do everything.
- In production, the panel has no Content-Security-Policy of its own. The command can't see a policy that your
  middleware or a proxy adds; if you send one there, this warning is yours to ignore. See
  [Security](security.md#content-security-policy).

Each check prints a line. A problem makes the command exit with code 1, so it can stop a deploy; a warning doesn't.
The panel's checks are its own command, which you can also run yourself:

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

`lang list` prints the 64 built-in languages; `*` marks those written right to left. `lang publish tr de` copies
their texts as `tr.json` and `de.json` into `lang/vendor/larakit/`, where you change the texts you want. The panel
reads them from there. `--all` copies every language, and `--dir` another folder. A file that exists is kept unless
you pass `--force`. See [Localization](panel/localization.md).

## theme

```bash
npx larakit theme list
npx larakit theme publish [preset] [--out resources/css/larakit-theme.css] [--force]
```

`theme list` prints the presets (`ink`, `petrol`, `cobalt`, `savanna`, `ocean`, `forest`, `mono`, `contrast`) and the
CSS tokens, which the panel uses as `--lk-<token>`. `theme publish` writes a stylesheet of every token for light and
dark mode, starting from a preset (`ink` when you name none), to `resources/css/larakit-theme.css`, and imports it in
`resources/css/app.css` after Larakit's own theme. Change the values there: Vite builds the file with the rest of the
styles. `--out` writes it elsewhere, and a file that exists is kept unless you pass `--force`. See
[Themes and layout](panel/themes-and-layout.md).

## ui

```bash
npx larakit ui list
npx larakit ui publish [part...] [--all] [--dir resources/js/larakit/components/parts] [--lang go|rust] [--force]
```

`ui list` prints the 24 parts of the layout: `brand`, `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`,
`table`, `cell`, `badge`, `empty`, `pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`,
`dashboard`, `widget`, `stat`, `toast`, `loading` and `error`.

`ui publish nav` writes a component for each part you name to `resources/js/larakit/components/parts/`. It draws
Larakit's own part, `props.Default`, until you change it:

```tsx
import type { NavProps } from '@larakit/react';

/** Sidebar / topbar navigation menu, drawn by the app. props.Default is Larakit's own drawing, with the same props. */
export default function Nav(props: NavProps) {
    return <props.Default {...props} />;
}
```

It also gives the part to the component in the panel file, <!-- go -->`Parts: map[string]string{"nav": "parts/Nav"}`<!-- /go --><!-- rust -->`.part("nav", "parts/Nav")`<!-- /rust -->,
or prints the line when it can't tell where. `--all` writes all 24. `--dir` must be inside
`resources/js/larakit/components/`, where Vite finds the components. A file that exists stops the command unless you
pass `--force`. See [Parts of the layout](panel/parts.md).

## hooks

```bash
npx larakit hooks list
```

Prints the 22 render hooks, the places where the panel takes extra buttons, badges and text: `topbar.*`,
`sidebar.*`, `content.*`, `page.header.*`, `table.*`, `form.*`, `infolist.*` and `body.*`. The server fills them
with <!-- go -->`RenderHook`<!-- /go --><!-- rust -->`.render_hook(...)`<!-- /rust -->, and a plugin's `ui` with `hooks`.
See [Render hooks](panel/hooks.md).

## skills

```bash
npx larakit skills list
npx larakit skills install [--dir <path>] [--target agents|claude|cursor|all] [--force]
```

`skills list` prints the 10 agent skills that come with Larakit: instructions that teach an AI coding agent how to
build with Larakit. `skills install` copies them into the project:

| `--target` | Folder |
|---|---|
| `agents` (the default) | `.agents/skills`, for Codex and Antigravity |
| `claude` | `.claude/skills`, for Claude Code |
| `cursor` | `.cursor/skills`, for Cursor |
| `all` | All three |

`--dir` copies them to another folder instead; it can't be combined with `--target`. A skill that is there already is
kept unless you pass `--force`.

## plugin add

<!-- go -->
```bash
npx larakit plugin add <module | git URL | folder> [--version v1.2.3] [--force] [--lang go|rust]
```
<!-- /go -->
<!-- rust -->
```bash
npx larakit plugin add <crate | git URL | folder> [--version v1.2.3] [--force] [--lang go|rust]
```
<!-- /rust -->

A plugin in a folder of a repository is named by the repository's git URL followed by the folder, such as
`https://github.com/larakitdev/larakit/plugins/stars`.
<!-- rust -->
`cargo add` gets the repository and the crate in that folder. When a repository holds several crates and you name
only the repository, the plugin's crate is the one with a `larakit.json` beside its `Cargo.toml`; when several have
one, the command lists their folders for you to pick one.
<!-- /rust -->

Adds a plugin to the project:

1. Fetches it with <!-- go -->`go get`<!-- /go --><!-- rust -->`cargo add`<!-- /rust -->.
2. Copies its `ui` folder to `resources/js/larakit/plugins/<id>/`, with its `larakit.json` beside it.
3. Imports it in `resources/js/app.tsx` and passes it to `larakit({ plugins: [...] })`.
4. Adds it to the panel, <!-- go -->`Plugins: []*larakit.Plugin{stars.Plugin()}`<!-- /go --><!-- rust -->`.plugin(larakit_stars::plugin())`<!-- /rust -->.
   When the plugin's function takes arguments, it prints the line to add under "Do this yourself" instead, and exits
   with code 1.
5. Runs the doctor.

There is no npm step: your project's Vite builds the plugin's `ui` with the rest. The copies are not your code, so
the command asks the project's linter and formatter to leave `resources/js/larakit/plugins/` alone. When a step fails,
it puts every file back.

| Option | What it does |
|---|---|
| `--version v1.2.3` | The version to fetch, a tag for a git URL. The default is the latest |
| `--force` | Copies the `ui` over a folder that holds something else |
| `--lang go`, `--lang rust` | The project's language, when a directory has both |

A plugin without a `ui` folder is refused. See [Plugins](plugins.md).

## plugin update

```bash
npx larakit plugin update [id...] [--version v1.2.3] [--force] [--lang go|rust]
```

Updates the plugins you name, or all of them, and copies their `ui` again when it changed. It prints each plugin's
old and new version. A copy that was changed by hand is kept, with the files named, unless you pass `--force`.

## plugin new

```bash
npx larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
```

Creates a plugin in a new directory, `larakit-<id>`. It has a `larakit.json`, the server code with a column, a field,
a widget, a page and a route as examples, and the browser part in `ui/`: `ui/index.tsx` exports
`definePlugin({ ... })` from `@larakit/react`. The plugin's own `package.json` holds only what its types need;
applications copy the folder with `larakit plugin add`. The id is lowercase letters, digits and single dashes, and
starts with a letter.

<!-- go -->
| Option | What it does |
|---|---|
| `--lang go,rust` | The languages of the plugin: `go`, `rust` or `go,rust`. The default is both |
| `--module path` | The Go module path. The default is `example.com/larakit-<id>` |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |

It prints what to run next:

```bash
cd larakit-<id>
go mod tidy
npm install
npx larakit plugin test
```
<!-- /go -->
<!-- rust -->
| Option | What it does |
|---|---|
| `--lang go,rust` | The languages of the plugin: `go`, `rust` or `go,rust`. The default is both |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |

It prints what to run next:

```bash
cd larakit-<id>
npm install
npx larakit plugin test
```
<!-- /rust -->

`npm install` is only there to check the types of `ui/`. [Plugins](plugins.md) explains every part, and
[Pages](panel/pages.md) the page.

## plugin test

```bash
npx larakit plugin test [directory] [--skip go,rust]
```

Tests the plugin in a directory, the current one by default. It prints `ok`, `FAIL`, `warn` or `skip` for each step,
and exits with code 1 when a step failed.

1. Reads `larakit.json` and checks it: names, the protocol, the languages and the `ui` folder it names.
2. Checks the `ui` folder. It may import only `react`, `@inertiajs/react`, `@larakit/react`, `@larakit/core` and its
   own files, since an application copies only the folder. `index.tsx` has a default export. It draws the names that
   `larakit.json` lists. Its CSS loads nothing from another site.
3. Checks the types of `ui/` with `tsc --noEmit`. Run `npm install` in the plugin first; without TypeScript there, the
   step is skipped.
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

## help and version

```bash
npx larakit help
npx larakit help install
npx larakit --version
```

`help`, `--help`, `-h`, or no command at all, lists the commands, one line each. `help <command>`, or `--help` after
a command, shows that command's options. A command it doesn't know gets one line back, with the closest command, such
as `doctor` for `doct`. `version`, `--version` or `-v` prints
the version of Larakit that this command installs and upgrades to, such as `0.5.1`.
