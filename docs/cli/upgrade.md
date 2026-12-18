---
title: larakit upgrade
description: Move a project to a new Larakit version, and every option of the command.
---

# larakit upgrade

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

`--dry-run` shows what a run would do. From 0.5.4 to 0.5.5:

<!-- go -->
```text
┌   LARAKIT   Larakit 0.5.4 → 0.5.5 · Laravel Go · dry run
│
✓  These files would change
│  change  package.json  (package.json)
│
✓  These commands would run
│  go get github.com/larakitdev/larakit-go@v0.5.5
│  npm install
│  go build .
│  npm run build
│  larakit:doctor
│
│
└  Dry run: nothing changed.
```
<!-- /go -->
<!-- rust -->
```text
┌   LARAKIT   Larakit 0.5.4 → 0.5.5 · Laravel Rust · dry run
│
✓  These files would change
│  change  package.json  (package.json)
│
✓  These commands would run
│  cargo add larakit@=0.5.5
│  npm install
│  cargo build
│  npm run build
│  larakit:doctor
│
│
└  Dry run: nothing changed.
```
<!-- /rust -->

The [Upgrade guide](../introduction/upgrading.md) shows the run itself, and what to run when.

When the project has resources, pages or widgets in the panel's folders, the upgrade also writes their list again, as
[larakit discover](discover.md) does, and makes a panel that `larakit install` made use it.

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
| The embedded UI | The frontend of [install](install.md): Inertia, React, the thin pages and `larakit({ ... })` in `app.tsx` |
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
| The embedded UI | The frontend of [install](install.md): Inertia, React, the thin pages and `larakit({ ... })` in `app.tsx` |
| `panel-ui/` overrides | Components in `resources/js/larakit/components/parts/`, given to their parts with `.part(...)`. The folder goes only when nothing in it was edited |
| `theme publish` output in `public/` | `resources/css/larakit-theme.css`, imported from `app.css` |
<!-- /rust -->

From 0.5 to 0.6 it changes:

<!-- go -->
| 0.5 | 0.6 |
|---|---|
| `""` as the label of `Repeater`, `RepeatableEntry`, `SelectFrom`, `SelectMany` and `SelectSearch` | The same call with `.Label("")`, which keeps no label |
| `Label:` in a `larakit.Column{...}`, `larakit.Field{...}` or `larakit.Entry{...}` | `Text:` |
| The dark colors of a theme published before 0.6 | The same colors, also before the panel's script runs (Inertia SSR) |

It lists options spread from a slice (`larakit.Select("tags", "Tags", tags...)`, which no longer compiles), an
`AllowCreate` that always answers `false`, and an assignment to `.Label` in a file that uses columns, fields or
entries.
<!-- /go -->
<!-- rust -->
| 0.5 | 0.6 |
|---|---|
| The dark colors of a theme published before 0.6 | The same colors, also before the panel's script runs (Inertia SSR) |

It lists an `.allow_create(...)` that always answers `false`.
<!-- /rust -->
See the [Upgrade guide](../introduction/upgrading.md#from-05-to-06).

It also copies the thin pages and the plugins' `ui` folders again. A copy you didn't change is replaced. A copy you
changed is kept, with the new file beside it as `<name>.new`, and the summary says how many lines differ.

At the end it builds the project and runs the [doctor](tools.md#doctor). When a step or the build fails, it puts every file
back: "All changes were rolled back." Running it again on an upgraded project changes nothing.

The project moves only to the version of the command that runs. When the project is already on a newer Larakit,
on the server side or in `@larakit/react`, the command is the old one: it stops and says how to get the newer one,
for the way it runs. A `larakit` installed with bun says "Update it with `bun add -g larakit@latest`, then run larakit
upgrade again." (npm and pnpm the same with their own command), one run with `bunx` says
"Run `bunx larakit@latest upgrade`.", and one run another way says "Run `npx larakit@latest upgrade`, or update the
larakit you installed."

Larakit moves with Laravel's minor version: Larakit 0.6.2 needs Laravel 0.4. When the application is on an older
Laravel version, the command stops before it changes anything and says to upgrade Laravel first: ask your agent to
use Laravel's upgrade skill, then run `npx larakit@latest upgrade` again. On a newer one, the command is likely the
old one, and it says a newer `larakit` may support it, with the same command to get it.

After an upgrade run with `npx` or `bunx`, when a `larakit` installed globally is on the `PATH` and older than the
version the project moved to, the summary ends with a line such as "The larakit you installed is 0.5.2. Update it
with `bun add -g larakit@latest`." The command never updates it itself.

| Option | What it does |
|---|---|
| `--dry-run` | Shows the code changes, the files, the commands and the "Do this yourself" list, and changes nothing |
| `--yes`, `-y` | Asks nothing |
| `--local path` | Uses a Larakit checkout on this computer, as [install](install.md) does |
| `--from 0.4.5` | The version the project is on, when it can't be read |
| `--no-build` | Leaves out the build and the doctor, such as in CI or where the project can't build |
| `--lang go`, `--lang rust` | The project's language. Only needed when a directory has both |
