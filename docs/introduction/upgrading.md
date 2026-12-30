---
title: Upgrade guide
description: Move a project to a new Larakit version with npx larakit@latest upgrade, from a patch such as 0.5.4 to 0.5.5 to the moves from 0.4 to 0.5 and from 0.5 to 0.6.
---

# Upgrade guide

A project's Larakit is three things that move together: <!-- go -->the Go module `github.com/larakitdev/larakit-go`<!-- /go --><!-- rust -->the `larakit` crate<!-- /rust -->, the npm
packages `@larakit/core` and `@larakit/react`, and the files that [install](what-install-writes.md) copied into the
project, such as the pages in `resources/js/pages/larakit/`. One command moves all of them to a new version, and
changes your code where the new version needs it.

## Upgrade in one command

In the project's directory, with your work committed, run:

```bash
npx larakit@latest upgrade
```

That is the whole upgrade from one version to the next, such as from 0.5.4 to 0.5.5. Then start the application
again, with `laravel dev`, and commit what changed.

- **Nothing to update first.** `@latest` fetches the newest Larakit command from npm each time; the project keeps no
  copy of it. With Bun, `bunx larakit@latest upgrade` does the same.
- **Not `install`.** [install](../cli/install.md) sets up a project that has no Larakit yet. On a project that has
  it, install changes no version: it says "Already there", builds, and runs the migrations.
- **Always `@latest`.** Without it, `npx` may run a copy it kept from an earlier run, and the command moves the
  project only as far as its own version. `npx larakit --version` shows which version runs.

If you installed the `larakit` command to type only `larakit upgrade`, update the command first. `@latest` doesn't
touch it, and it stays on the version you installed until you run the same command again:

```bash
npm install -g larakit
```

Then `larakit upgrade` does what `npx larakit@latest upgrade` does. See
[The larakit command](installation.md#the-larakit-command).

## Before you start

- Commit your work. The upgrade's changes are then easy to see and to undo in git. With uncommitted changes, the
  command warns first.
- Larakit moves with Laravel's minor version: Larakit 0.6.5 needs Laravel 0.5. When a new Larakit needs a newer
  Laravel, upgrade Laravel first (ask your agent to use Laravel's upgrade skill, or follow Laravel's upgrade guide),
  then run the command. On another Laravel version it stops before it changes anything, and says so.
- To see what would change, without changing anything, run:

```bash
npx larakit@latest upgrade --dry-run
```

It lists the files, the commands it would run, the code changes and the "Do this yourself" list.

## What the command does

It reads the version the project is on from <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust -->. When the new version changes code, it
shows each change as file:line with the old and the new text, and asks "Continue?". Then it runs these steps, each
only when there is something to do:

1. **Packages updated**: <!-- go -->the Go module<!-- /go --><!-- rust -->the crate<!-- /rust -->, `@larakit/core` and `@larakit/react` move to the command's version together.
2. **Code updated**: the code changes you saw.
3. **Frontend ready**: what [install](what-install-writes.md#the-frontend) adds to the frontend, where something is
   missing.
4. **Copies refreshed**: the copied pages and the copies of plugins' `ui` folders are written again. A copy you
   changed is kept, with the new one beside it as `<name>.new`.
5. **Built**: the application and the frontend are built.
6. **Doctor**: `npx larakit doctor` checks the project.

From 0.5.4 to 0.5.5 only the packages move:

<!-- go -->
```text
┌   LARAKIT   Larakit 0.5.4 → 0.5.5 · Laravel Go
│
✓  Packages updated         larakit-go 0.5.5 · @larakit/* 0.5.5
│  Already there: the frontend.
✓  Built                    3.33s
✓  Doctor                   no problems
│
✓  Upgraded to 0.5.5 ────────────────────────────────────────╮
│  Everything is up to date on Larakit 0.5.5.                │
╰────────────────────────────────────────────────────────────╯
```
<!-- /go -->
<!-- rust -->
```text
┌   LARAKIT   Larakit 0.5.4 → 0.5.5 · Laravel Rust
│
✓  Packages updated         larakit 0.5.5 · @larakit/* 0.5.5
│  Already there: the frontend.
✓  Built                    10.87s
✓  Doctor                   no problems
│
✓  Upgraded to 0.5.5 ────────────────────────────────────────╮
│  Everything is up to date on Larakit 0.5.5.                │
╰────────────────────────────────────────────────────────────╯
```
<!-- /rust -->

When a step or the build fails, it puts every file back: "All changes were rolled back." Running it again on an
upgraded project changes nothing. What it leaves to you comes at the end as "Do this yourself", each item with its
file and line.

| Option | What it does |
|---|---|
| `--dry-run` | Shows everything it would do, and changes nothing |
| `--yes`, `-y` | Asks nothing |
| `--from 0.4.5` | The version the project is on, when it can't be read |
| `--no-build` | Skips the build and the doctor, such as in CI |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |
| `--lang go`, `--lang rust` | The project's language, when a project has both |

[The command line](../cli/upgrade.md) has more on each option.

## From 0.6.5 to 0.6.6

The server now refuses a value that is not one of the options of a select, a radio, toggle buttons or a checkbox list,
and for a select of records, a record that its query leaves out. Until 0.6.5 it was saved unless your rules refused it.
A value that a record already has is still accepted.

Nothing changes for a form that only sends what its lists offer. Look for two kinds of field:

- **A field that saves values outside its list**, such as those your own component sends. Give it <!-- go -->`AnyValue()`<!-- /go --><!-- rust -->`any_value()`<!-- /rust -->, and check
  the value in your rules.
- **A select with your own `find`** that gives back fewer choices than people may save. Let it give back every
  value that may be saved.

See [Selects and relations](../forms/selects/overview.md#only-the-choices-are-accepted).

## From 0.5 to 0.6

Most of 0.6 is new: the panel finds its resources, pages and widgets in their folders, a resource's own pages can be
your components, columns are named once, and a label made from a key is translated. Code written for 0.5 keeps
working. The same command moves a project from 0.5 to 0.6.

### What the command changes

- **The list of the panel's folders.** The command writes <!-- go -->`admin/discovered.go`<!-- /go --><!-- rust -->`src/admin/discovered.rs`<!-- /rust -->, the list of what is in
  the panel's folders, and on a panel that `install` made it uses the list and takes out the lines the list has. For
  another panel file it prints the lines to add. See [The command line](../cli/discover.md).
- **A theme file you published.** A file written by `npx larakit theme publish` before 0.6 draws a page drawn with
  Inertia SSR in light colors until the scripts run. The command gives its dark colors, yours, the selectors of 0.6.
<!-- go -->
- **An empty label before other arguments.** `""` as the label of `Repeater`, `RepeatableEntry`, `SelectFrom`,
  `SelectMany` and `SelectSearch` means a label made from the key now. The command adds `.Label("")`, which keeps
  none.
- **`Label` in a `larakit.Column{...}`, `larakit.Field{...}` or `larakit.Entry{...}`.** The command writes `Text`.
<!-- /go -->

The rest it lists under "Do this yourself", with the file and line.

### Do this yourself

- **A theme file the command can't read.** When the dark block of a theme published before 0.6 has rules inside it,
  the command lists the file. Write the theme again, and carry your changes over:

```bash
npx larakit theme publish
```

- **A resource that never creates.** A resource that refused creating with <!-- go -->`AllowCreate` returning `false`<!-- /go --><!-- rust -->`allow_create` returning `false`<!-- /rust -->
  keeps working. Write <!-- go -->`Creatable(false)`<!-- /go --><!-- rust -->`.creatable(false)`<!-- /rust --> instead: the Roles screen then lists no
  `<name>.create`, and the create page and saving a new record answer 404, as an unknown address does, where they
  answered 403 before. Change a test that expects 403 there to expect 404. The command lists each
  check of who may create that always answers `false`. See
  [Creating records](../resources/creating-records.md#edit-only).
<!-- go -->
- **The `Column.Label` field.** A column's label is in the field `Column.Text` now, so that `.Label(...)` can set
  it. Code that reads or sets the field uses `Text`. Columns made with `Text`, `Badge` and the other functions need
  no change. The command lists an assignment to `.Label` in a file that uses columns, fields or entries.
- **The `Field.Label` and `Entry.Label` fields.** The label of a form field and of an infolist entry is in `Text` too,
  for the same reason.
- **Options spread from a slice.** The command lists each such call. `larakit.Select("tags", "Tags", tags...)` no longer compiles, and neither does the
  same call of `Radio`, `ToggleButtons` and `CheckboxList`. Give the options with `Choices`, which takes
  `larakit.Choice` values. Calls with the options written out keep working.

```go fragment
tags := []string{"go", "rust"}
var choices []larakit.Choice
for _, tag := range tags {
	choices = append(choices, larakit.Choice{Value: tag, Label: tag})
}
larakit.Select("tags").Label("Tags").Choices(choices...)
```

<!-- /go -->
<!-- rust -->
- **A computed column with a dot in its key.** The label made from `TextColumn::computed("user.name", ...)` is
  "User name" now, where it was "User.name". Give `.label(...)` to keep another one.
<!-- /rust -->
- **Pages and widgets made before.** `npx larakit make page` and `make widget` write into the panel's folders now,
  and the panel finds them there. Those made before stay registered by hand and keep working; move them into the
  folders when you like, and run `npx larakit discover`.

### Deprecated

<!-- go -->
- `Resource.PageComponent(page, component)` keeps working. Write `Pages(larakit.EditPage[T](component))` and the
  other pages instead, which also take a loader. See [Pages](../resources/pages.md).
- The label argument of the form fields and infolist entries, such as `larakit.TextInput("title", "Headline")`, keeps
  working until 0.7.0. Write `larakit.TextInput("title")`, with `.Label("Headline")` when the label made from the key
  isn't the one you want. The options after the label of `Select`, `Radio`, `ToggleButtons` and `CheckboxList` go with
  it: write `.Choices(...)`. See [Fields](../forms/fields/overview.md).
<!-- /go -->
<!-- rust -->
- `Resource::page_component(page, component)` keeps working. Write `.pages([ResourcePage::edit(component)])` and
  the other pages instead, which also take a loader. See [Pages](../resources/pages.md).
- The functions that make form fields and infolist entries, such as `text_input("title", "Headline", read)` and
  `text_entry(...)`, keep working until 0.7.0. Each has a type now, which names the field once. Old and new fields can be
  in one form. See [Fields](../forms/fields/overview.md) and [Entries](../infolists/entries.md).

```rust fragment
// Instead of text_input("title", "Headline", |p: &Post| p.title.clone()):
TextInput::make(Post::title).label("Headline"),
// Instead of select("status", "Status", &["draft"], |p: &Post| p.status.clone()), whose label was the value:
Select::make(Post::status).choices([Choice::new("draft", "draft")]),
// Instead of text_input("reason", "Reason", nothing), in a form without a model:
TextInput::keyed("reason"),
// Instead of text_entry("user.name", "User name", |p: &Post| p.user.name.clone()):
TextEntry::computed("user.name", |p: &Post| p.user.name.clone()),
```

<!-- /rust -->

The columns of 0.5 keep working too. New code names a column once: <!-- go -->`larakit.TextColumn("title")`<!-- /go --><!-- rust -->`TextColumn::make(Post::title)`<!-- /rust -->.
See [Columns](../tables/columns/overview.md).

## From 0.4 to 0.5

Larakit 0.5 draws the panel with your application's own Inertia and React frontend, instead of a UI that came inside
the package. The same command moves a project from 0.4 to 0.5. The application needs the React frontend that
`laravel new` makes: a `package.json`, Vite, Inertia and React. See [Introduction](overview.md#what-it-needs). The
tables below list every change, for what the command leaves to you.

### What the command changes

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")` |
| `CSP: larakit.DefaultCSP` | Removed, with the imports it no longer needs |
| `Favicon: "/favicon.svg"` | A `<link rel="icon">` in the application's root view |
| `Theme{Stylesheets: ...}` | An `@import` in `resources/css/app.css`. A file under `public/` is copied to `resources/css/` |
| `Plugin{Files: ...}` and its `//go:embed` | Removed: the plugin's `ui` folder is built by Vite |
| `script` and `style` in a plugin's `larakit.json` | `"ui": "ui"`, with a starting `ui/index.tsx` |
| `panel-ui/` overrides from `ui publish` | `.tsx` parts in `resources/js/larakit/components/parts/`, given to the panel with `Parts` |
| `theme publish` output in `public/` | `resources/css/larakit-theme.css`, imported from `app.css` |
| The embedded UI | The frontend step above |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))` |
| `larakit::CSP` | Removed, with the `use` lines it no longer needs |
| `.favicon("/favicon.svg")` | A `<link rel="icon">` in the application's root view |
| `.stylesheet(...)`, `Theme { stylesheets, .. }` | An `@import` in `resources/css/app.css`. A file under `public/` is copied to `resources/css/` |
| `.files(...)` and its `include_dir!` | Removed: the plugin's `ui` folder is built by Vite |
| `script` and `style` in a plugin's `larakit.json` | `"ui": "ui"`, with a starting `ui/index.tsx` |
| `panel-ui/` overrides from `ui publish` | `.tsx` parts in `resources/js/larakit/components/parts/`, given to the panel with `.part(...)` |
| `theme publish` output in `public/` | `resources/css/larakit-theme.css`, imported from `app.css` |
| The embedded UI | The frontend step above |
<!-- /rust -->

### Do this yourself

The command changes code only where it is sure. These are left to you, and listed with their file and line:

<!-- go -->
- **Sign-out with your application's sign-in.** `Logout` is gone. "Log out" now posts to your application's own
  route: add a POST route that signs out and redirects, then write
  `Auth: larakit.AppAuth("/login").Logout("/logout")`. See [Signing in](../configuration/sign-in.md#your-applications-own-sign-in).
- **A panel with both `Login` and `Auth`.** Keep one.
<!-- /go -->
<!-- rust -->
- **Sign-out with your application's sign-in.** `.logout::<User>()` is gone. "Log out" now posts to your
  application's own route: add a POST route that signs out and redirects, then write
  `.auth(larakit::app_auth("/login").logout("/logout"))`. See [Signing in](../configuration/sign-in.md#your-applications-own-sign-in).
- **A panel with both `.login(...)` and `.auth(...)`.** Keep one.
<!-- /rust -->
- **A plugin's old script.** The starting `ui/index.tsx` draws Larakit's own parts. Port what the old `plugin.js`
  did into it; see [Plugins](../plugins/using.md).
- **A changed `panel-ui/` folder.** Its parts were moved, but the folder stays because you edited something in it.
  Check the new parts, then delete the folder.
- **A stylesheet that isn't a file of the project**, such as one on another site: `@import` it in
  `resources/css/app.css` yourself.
- **An application without a root view** for the favicon: add the `<link rel="icon">` to the HTML page your
  application serves.
- **Leftovers** the command finds in your code: the `X-Larakit-As` and `X-Larakit-Tenant` headers, `/api/auth`, the
  plugin pages API, `/vendor/larakit` addresses, `public/vendor/larakit*` files, `hooks publish` and plugin browser
  tests. The tables below say what replaces each.

Then run `laravel dev`, open the panel, and run `npx larakit doctor` once more.

### Everything that changed

Every change from 0.4 to 0.5, for code the command can't change, such as code outside the panel file.

#### The panel

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")` |
| `Logout: auth.Logout` | With Larakit's sign-in (`Auth: larakit.Auth[models.User]()`): nothing, "Log out" is built in. With your application's: `AppAuth("/login").Logout("/logout")` and a POST `/logout` route in the application |
| `CSP: larakit.DefaultCSP` | Removed. The panel sends no CSP of its own; set `CSP` to a policy of yours, or send one from your application |
| `Favicon` | Removed: add `<link rel="icon" href="...">` to the root view |
| `Theme.Stylesheets` | Removed: `@import` the file in `resources/css/app.css` |
| `Plugin.Files` | Removed: a plugin draws with a `ui` folder |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))` |
| `.logout::<User>()` | With Larakit's sign-in (`.auth(larakit::auth::<User>())`): nothing, "Log out" is built in. With your application's: `.auth(larakit::app_auth("/login").logout("/logout"))` and a POST `/logout` route in the application |
| `larakit::CSP` | Removed. The panel sends no CSP of its own; pass a policy of yours to `.csp(...)`, or send one from your application |
| `.favicon(...)` | Removed: add `<link rel="icon" href="...">` to the root view |
| `Theme { stylesheets, .. }` | Removed: `@import` the file in `resources/css/app.css` |
| `Plugin::files(...)` | Removed: a plugin draws with a `ui` folder |
<!-- /rust -->

#### The frontend

| 0.4 | 0.5 |
|---|---|
| The UI inside the package, served at `{panel}/embedded` | The npm packages `@larakit/core` and `@larakit/react`, built by the app's Vite. See [The frontend](../styling/frontend.md) |
| Hash addresses, such as `/admin#/posts/7` | Real addresses, such as `/admin/posts/7`. Old links still land on the page they meant |
| `public/vendor/larakit*` and `/vendor/larakit-{id}/...` | Gone: delete the files |
| A custom stylesheet from the theme setting | An `@import` in `resources/css/app.css` |
| `ui publish` writing a `panel-ui/` plugin | `ui publish` writes `.tsx` parts to `resources/js/larakit/components/parts/`. See [Layout parts](../styling/layout-parts.md) |
| `hooks publish` | Gone: fill a hook from the server, or from a plugin's `ui`. See [Topbar & render hooks](../styling/render-hooks.md) |
| `theme publish` writing `public/css/panel.css` | `theme publish` writes `resources/css/larakit-theme.css`, imported from `app.css` |

#### Plugins

| 0.4 | 0.5 |
|---|---|
| `script` and `style` in `larakit.json`, with `assets/plugin.js` | `"ui": "ui"` and a `ui/index.tsx` made with `definePlugin` |
| `api.hook(...)` in a plugin script | `hooks` in the plugin's `ui` |
| The app loads the plugin from the package | `npx larakit plugin add` copies the `ui` folder to `resources/js/larakit/plugins/<id>/` and passes it to `larakit({ plugins })` in `app.tsx` |
| `npx larakit plugin test --skip ...,browser`, `larakit.test.json`, `larakit.browser.mjs` | `npx larakit plugin test --skip go,rust`, with no browser step |
| A plugin page's data from `GET {panel}/api/plugins/{id}/pages/{page}` | `props.data` of the Inertia page `GET {panel}/{id}/{page}` |

[Plugins](../plugins/using.md) has the whole plugin format.

#### Requests and headers

| 0.4 | 0.5 |
|---|---|
| `X-Larakit-As: role` to see the panel as a role | `POST {panel}/preview` with `{role}`, and `DELETE {panel}/preview` to end it. The choice is kept in the session |
| `X-Larakit-Tenant: id` or `?tenant=id` | `POST {panel}/tenant` with `{tenant}`, kept in the session |
| `GET {panel}/api/auth` | The `auth` prop of the sign-in pages |

#### The command line

| 0.4 | 0.5 |
|---|---|
| `npx larakit install --super id` | The first admin that install creates is the super admin when roles are on. `npx larakit roles install --super id` still takes ids |
| Install asked before migrating | Migrations run without asking, except with `APP_ENV=production` |
| — | `npx larakit upgrade`, `npx larakit plugin add` and `npx larakit plugin update` are new |

The [changelog](../../CHANGELOG.md) lists every change of each version.
