---
title: Upgrading from 0.4
description: Move a project from Larakit 0.4 to 0.5 with npx larakit@latest upgrade, and what changed in the API.
---

# Upgrading from 0.4

Larakit 0.5 draws the panel with your application's own Inertia and React frontend, instead of a UI that came inside
the package. This page moves a project that uses Larakit 0.4 to 0.5. One command does most of it; the tables at the
end list every change, for what it leaves to you.

## Before you start

- Commit your work. The upgrade's changes are then easy to see and to undo in git.
- The application needs the React frontend that `laravel new` makes: a `package.json`, Vite, Inertia and React. See
  [Introduction](introduction.md#what-it-needs).
- To see what would change first, without changing anything, run:

```bash
npx larakit@latest upgrade --dry-run
```

It lists the code changes, the files, the commands it would run, and the "Do this yourself" list.

## Run the upgrade

In the project's directory, run:

```bash
npx larakit@latest upgrade
```

`@latest` runs the newest Larakit from npm, not an older copy that `npx` or `bunx` kept: the upgrade moves the
project to the version of the command that runs.

It reads the version the project is on from <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust -->, and warns when there are uncommitted
changes. Then it shows each code change it will make, as file:line with the old and the new text, and asks
"Continue?". After that it runs these steps:

1. **Packages updated**: <!-- go -->the Go module<!-- /go --><!-- rust -->the crate<!-- /rust -->, `@larakit/core` and `@larakit/react` move to the command's version together.
2. **Code updated**: the code changes you saw.
3. **Frontend ready**: what [install](installation.md#the-frontend) adds to the frontend: the pages in
   `resources/js/pages/larakit/`, `larakit()` in `resources/js/app.tsx` and the styles in `resources/css/app.css`.
4. **Copies refreshed**: the copied pages and the copies of plugins' `ui` folders are written again. A copy you
   changed is kept, with the new one beside it as `<name>.new`.
5. **Built**: the application and the frontend are built, and `npx larakit doctor` runs.

At the end it prints the "Do this yourself" list, each item with its file and line. When a step or the build fails,
it puts every file back: "All changes were rolled back." Running it again on an upgraded project changes nothing.

| Option | What it does |
|---|---|
| `--dry-run` | Shows everything it would do, and changes nothing |
| `--yes`, `-y` | Asks nothing |
| `--from 0.4.5` | The version the project is on, when it can't be read |
| `--no-build` | Skips the build and the doctor, such as in CI |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |
| `--lang go`, `--lang rust` | The project's language, when a project has both |

[The command line](../cli.md#upgrade) shows an example run.

### What it changes for you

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
  `Auth: larakit.AppAuth("/login").Logout("/logout")`. See [Signing in](../panel/sign-in.md#your-applications-own-sign-in).
- **A panel with both `Login` and `Auth`.** Keep one.
<!-- /go -->
<!-- rust -->
- **Sign-out with your application's sign-in.** `.logout::<User>()` is gone. "Log out" now posts to your
  application's own route: add a POST route that signs out and redirects, then write
  `.auth(larakit::app_auth("/login").logout("/logout"))`. See [Signing in](../panel/sign-in.md#your-applications-own-sign-in).
- **A panel with both `.login(...)` and `.auth(...)`.** Keep one.
<!-- /rust -->
- **A plugin's old script.** The starting `ui/index.tsx` draws Larakit's own parts. Port what the old `plugin.js`
  did into it; see [Plugins](../plugins.md).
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

## What changed

Every change from 0.4 to 0.5, for code the command can't change, such as code outside the panel file.

### The panel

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

### The frontend

| 0.4 | 0.5 |
|---|---|
| The UI inside the package, served at `{panel}/embedded` | The npm packages `@larakit/core` and `@larakit/react`, built by the app's Vite. See [The frontend](../panel/frontend.md) |
| Hash addresses, such as `/admin#/posts/7` | Real addresses, such as `/admin/posts/7`. Old links still land on the page they meant |
| `public/vendor/larakit*` and `/vendor/larakit-{id}/...` | Gone: delete the files |
| A custom stylesheet from the theme setting | An `@import` in `resources/css/app.css` |
| `ui publish` writing a `panel-ui/` plugin | `ui publish` writes `.tsx` parts to `resources/js/larakit/components/parts/`. See [Layout parts](../panel/parts.md) |
| `hooks publish` | Gone: fill a hook from the server, or from a plugin's `ui`. See [Topbar & render hooks](../panel/hooks.md) |
| `theme publish` writing `public/css/panel.css` | `theme publish` writes `resources/css/larakit-theme.css`, imported from `app.css` |

### Plugins

| 0.4 | 0.5 |
|---|---|
| `script` and `style` in `larakit.json`, with `assets/plugin.js` | `"ui": "ui"` and a `ui/index.tsx` made with `definePlugin` |
| `api.hook(...)` in a plugin script | `hooks` in the plugin's `ui` |
| The app loads the plugin from the package | `npx larakit plugin add` copies the `ui` folder to `resources/js/larakit/plugins/<id>/` and passes it to `larakit({ plugins })` in `app.tsx` |
| `npx larakit plugin test --skip ...,browser`, `larakit.test.json`, `larakit.browser.mjs` | `npx larakit plugin test --skip go,rust`, with no browser step |
| A plugin page's data from `GET {panel}/api/plugins/{id}/pages/{page}` | `props.data` of the Inertia page `GET {panel}/{id}/{page}` |

[Plugins](../plugins.md) has the whole plugin format.

### Requests and headers

| 0.4 | 0.5 |
|---|---|
| `X-Larakit-As: role` to see the panel as a role | `POST {panel}/preview` with `{role}`, and `DELETE {panel}/preview` to end it. The choice is kept in the session |
| `X-Larakit-Tenant: id` or `?tenant=id` | `POST {panel}/tenant` with `{tenant}`, kept in the session |
| `GET {panel}/api/auth` | The `auth` prop of the sign-in pages |

### The command line

| 0.4 | 0.5 |
|---|---|
| `npx larakit install --super id` | The first admin that install creates is the super admin when roles are on. `npx larakit roles install --super id` still takes ids |
| Install asked before migrating | Migrations run without asking, except with `APP_ENV=production` |
| — | `npx larakit upgrade`, `npx larakit plugin add` and `npx larakit plugin update` are new |

The [changelog](../../CHANGELOG.md) lists every change of each version.
