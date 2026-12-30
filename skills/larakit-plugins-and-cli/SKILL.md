---
name: larakit-plugins-and-cli
description: Complete npx larakit CLI reference (install, upgrade, roles, make, discover, doctor, hooks, ui, theme, lang, skills, plugin add/update/new/test), larakit.json manifest schema, plugins as a Go module / Rust crate with a ui folder the app copies and registers with larakit({ plugins }), part precedence, and CSP rules.
---

# Larakit Plugins & CLI Reference

## 1. Complete CLI Reference (`npx larakit ...`)

`npx larakit --version` / `-v` prints the CLI's Larakit version; `npx larakit help` / `--help` / `-h` lists the commands, one line each; `npx larakit help <command>` (or `<command> --help`) prints that command's options; an unknown command gets one line naming the closest one, and so does a group's unknown command (`make resorce` → `make resource`); a missing or extra argument gets one line naming it (`larakit make resource needs a name`), each ending with the `larakit help` page to read, exit code 2. In a terminal, `make`, `plugin new`, `ui publish`, `theme publish`, `lang publish` and `skills install` ask for what is left out (arrow-key selects, text prompts) instead; scripts and CI get the line. `make` in a terminal asks, besides the kind and the name (checked by make's own rules, a refused name asked again): for `resource` without `--model`, the model (a select of the models found, the one named like the resource first; a `--model` not found is said, then asked); for `page` without `--resource`, where it goes (its own page, or one of the project's resources, folder or one-file layout); for a resource page without `--type`, which of `list`/`create`/`edit`/`view` (hinting what draws each now, and `Viewable()`/`.viewable()` for view); for `widget` without `--stats`, component vs stats; for a file that exists without `--force`, "Overwrite <file>?" (No → "Nothing changed.", exit 0), and the same for a page another component draws; for a missing `--resource`, a resource that is there or making it first (then its model); for a project that is both Go and Rust, the language. Flags given are never asked; `--dry-run` asks, then says what it would write; Ctrl+C/Esc → nothing changed, exit 130. Without a terminal (agents, CI, pipes) it asks nothing: pass the name and every flag. `doctor` and `upgrade` say `npx larakit@latest upgrade` when `@larakit/*` and the server package differ; `upgrade` and `install` stop when the project is on a newer Larakit (or Laravel) than the CLI, with the update for how it runs (`bun add -g` / `npm install -g` / `pnpm add -g larakit@latest`, or `npx`/`bunx larakit@latest <command>`); `upgrade` run with npx/bunx ends with a line when a global `larakit` on PATH is older. Runs locally with Node.js 20.11+ (`bunx larakit` and `pnpm dlx larakit` work identically). Production needs Node only to run the app's Inertia SSR server, like any Inertia app.

| Command | Purpose |
|---|---|
| `npx larakit install [--path /admin] [--roles \| --no-roles] [--admin-email a@b.c] [--admin-name Ada] [--admin-password ...] [--yes] [--dry-run] [--migrate \| --no-migrate] [--local path] [--lang go\|rust] [--scaffold-only]` | Installs a panel for Laravel Go/Rust 0.5.x: asks path, roles and first admin (each with a default), then shows steps: Larakit added (go get / cargo add + `@larakit/core`, `@larakit/react`), Panel created (`admin/admin.go` / `src/admin.rs`), Frontend ready (pages in `resources/js/pages/larakit/`, `larakit({ components })` in `app.tsx`, theme CSS in `app.css`), Built, Database ready (asks only with `APP_ENV=production`), Admin created (super admin with roles; the password reaches `larakit:user` through `LARAKIT_USER_PASSWORD`, never as an argument; `LARAKIT_ADMIN_PASSWORD` can replace `--admin-password`; when the email has an account already, `larakit:user` fails with "another account uses x. Their id is N." and install makes that account the super admin, shown as "Admin exists"). A failing step rolls everything back; an unreachable database leaves the panel installed and a rerun does only what is missing. A migration that fails because a table "already exists" (another app's database, often the default one in `.env`) says so, with the database's name, and that the admin was not created: give the app its own database, then rerun install |
| `npx larakit upgrade [--dry-run] [--yes] [--local path] [--from 0.4.5] [--no-build] [--lang go\|rust]` | Moves the Go module / Rust crate and `@larakit/core` + `@larakit/react` together to the CLI's version (so run `npx larakit@latest upgrade`: npx/bunx may rerun an older cached copy; `larakit --version` shows which runs; `npm install -g larakit` / `bun add -g larakit` installs it as `larakit`), one version at a time, each with its own codemods. 0.4 → 0.5: Go `Login`/`Logout` → `Auth: larakit.AppAuth(...)`, Rust `.login(x)` → `.auth(larakit::app_auth(x))` (a logout setting goes to the manual list); `CSP: larakit.DefaultCSP` / `larakit::CSP` removed; favicon → `<link rel="icon">` in the root view; `Theme.Stylesheets` / `.stylesheet(...)` → `@import` in `resources/css/app.css`; `Plugin.Files` / `.files(...)` and their embeds removed; `larakit.json` `script`/`style` → `"ui": "ui"` with a stub `ui/index.tsx`; the embedded UI → the install frontend step; `panel-ui/` overrides → `resources/js/larakit/components/parts/*.tsx`; `theme publish` output → `resources/css/larakit-theme.css`. 0.5 → 0.6: Go `""` label of `Repeater`/`RepeatableEntry`/`SelectFrom`/`SelectMany`/`SelectSearch` → the call plus `.Label("")` (no label, as in 0.5); `Label:` in `larakit.Column{}`/`Field{}`/`Entry{}` → `Text:`; a theme published before 0.6 gets 0.6's dark selectors (SSR) with its own colors; listed for hand work: options spread from a slice (`larakit.Select("tags", "Tags", tags...)` no longer compiles → `.Label(...).Choices(...)`), `AllowCreate`/`.allow_create` always `false` → `Creatable(false)`/`.creatable(false)` (404, not 403), `.Label =` assignments. Changes code only where certain, shows each change (file:line, old → new) and asks "Continue?", warns on uncommitted git changes, lists the rest under "Do this yourself" with file:line. Refreshes thin pages and plugin `ui` copies (unchanged → replaced, edited → `<name>.new` beside it). Builds and runs the doctor; a failing step or build rolls every file back. Re-running is a no-op. Any new version (a patch such as 0.5.3 → 0.5.4 too) is this one command: nothing to update first, and `install` on a project that has Larakit changes no version ("Already there", build, migrations) |
| `npx larakit roles install [--super id,id] [--lang go\|rust] [--yes] [--migrate \| --no-migrate]` | Enables DB-backed roles and the Roles screen in a generated panel file (Go `p.RolesScreen()`, Rust `.roles_screen()`), then runs the app's migrations for the roles tables (`--no-migrate` skips; in production it asks unless `--migrate`); on a panel with roles but no screen it adds only the screen |
| `npx larakit roles remove [--lang go\|rust] [--yes]` | Disables DB-backed roles and the Roles screen `roles install` added (keeps DB tables/rows) |
| `npx larakit make resource <Name> [--model <Model>] [--lang go\|rust] [--force] [--dry-run]` | Scaffolds a `Resource` in a folder of its own, its table and form written from the model's fields, read from source (no build): the model `--model` names, else the one named like the resource or its singular (`Posts` → `Post`); Go models = structs of `models/` not ending in `Input`, Rust = `#[model]` structs of `src/models.rs`/`src/models/`. In a terminal: a select of the models found (default the one named like the resource); without one, a missing model → `There is no model X in models/. The models found: A and B. Name one with --model, such as --model A.` (none at all → write the model first). Table: one column per field in struct order, hidden (`json:"-"` / `#[serde(skip)]`) and other relations (has_many, belongs_to_many...) left out; text → searchable, number → sortable, bool → `larakit.IconColumn` / `IconColumn::make`, `time.Time`/`Timestamp` → date-time sortable, other types → plain text; a belongs-to key (`UserID` + `User *User model:"belongs_to"` / `user_id` + `#[belongs_to] user: BelongsTo<User>`, `foreign_key=` honored) → the related row's `name`/`title`/`label`/`email`/first text field (`larakit.TextColumn("user.name").Label("User")` / `TextColumn::computed("user.name", \|p: &Post\| p.user.name.clone()).label("User")` + `.with(Post::user)` in the query). Form: every field people fill in (not `id`, `created_at`, `updated_at`, `deleted_at`, hidden, other types): text → `larakit.TextInput("title")` / `TextInput::make(Post::title)` (`Textarea` for body/description/content/notes), bool → `Toggle`, number → `TextInput` `.Integer()`/`.Numeric()`, time → `DateTimePicker`, belongs-to → `SelectFrom[models.User]("user_id", "User", "name", nil)` (label `""` when the key's own) / `SelectFrom::make(Post::user_id, User::query, User::name).label("User")`, belongs-to-many → `SelectMany` / `SelectMany::computed("tags", Tag::query, Tag::name, \|p: &Post\| ...)`; `.Label(...)`/`.label(...)` only where the key's own label differs; `*T`/`Option<T>` not required (a nullable select `.Clearable()`). Labels from the column name (`created_at` → "Created at", `id` → "ID"). Go: `admin/resources/<pkg>/resource.go` (`func Resource() *larakit.Resource[models.Name]`, `Columns(columns()...)`, `Form[In](nil, fields()...)` or `Form(fill, fields()...)`, `DefaultSort("-id")` when there's an id), `table.go` (`func columns() []larakit.Column` with `larakit.TextColumn("title")`, `.Label(...)` only where the key's own label differs, such as `.Label("ID")`), `form.go` (`func fields() []larakit.Item`); the input is `models.<Model>Input` when it exists (required = its `Rules` `rule.Required`; a `[]K` field for a `belongs_to_many` → `SelectMany` + `larakit.Related` in fill), else a new `Input` in form.go (model's field types, `json` = column, `Rules()` with `rule.Required` on non-pointer text/time/belongs-to keys); `fill` is nil when every input field maps to a same-named same-type (or `T`/`*T`) model field, else written. A model hiding text a create needs (`Password string json:"-"`) gets no form, with a note. Package `<pkg>` = snake_case without underscores (`BlogPost` → `blogpost`); lists `<pkg>.Resource()` in the generated `admin/discovered.go` (`discoveredScreens()`), adding nothing to `admin/admin.go`. Rust: `src/admin/resources/<snake>/mod.rs` (`pub fn resource() -> Resource<Name>`, `Resource::new("name", "Name", Name::query)` or `\|\| Name::query().with(Name::rel)`, `.columns(table::columns())`, `.form(form::fields(), form::create_<snake>, form::update_<snake>)`), `table.rs` (`pub fn columns() -> Vec<Column<Name, Typed>>` with `TextColumn::make(Name::col)`), `form.rs` (`pub fn fields() -> Vec<Field<Name>>`, `async fn create_<snake>(input) -> laravel::Result<Name>` with `create!`, `update_<snake>(mut rec, input)` with `update!`); input = `crate::models::<Model>Input` when it sets every column `create!` needs, else a new `#[laravel::input] #[validate(anyone)] pub struct Input` (`#[validate(required)]` on non-`Option`, non-`#[default]` text/time/belongs-to keys, `#[serde(default)]` on bool and `#[default]`); a `Vec` for a `#[belongs_to_many]` in the model's input → `SelectMany::computed` + `.sync()` after create/update. A model with a hidden column `create!` needs (`#[serde(skip)] password: PasswordHash`) gets no form, with a note. Runs `rustfmt` on the files when it's there; rewrites the generated `src/admin/resources/mod.rs` (`pub mod <snake>;`) and `src/admin/discovered.rs` (`.screen(resources::<snake>::resource())`), adding nothing to `src/admin.rs`. A name that can't be a package/module (Go keyword or predeclared name, `models`/`pages`/`widgets`/`admin`/..., a package admin.go imports; Rust keyword or `std`/`core`/`alloc`/`larakit`) is refused: `Func can't be a Go resource: ... Pick another name, such as larakit make resource FuncItem.` A resource made before in one file (`admin/<snake>.go` / `src/admin/<snake>.rs`) keeps working, registered by hand; `make resource` only registers it in the panel. A resource whose `resource.go`/`mod.rs` is there with its function: "is there already", only the list is rewritten (no model needed) |
| `npx larakit make page <Name> [--lang go\|rust] [--force] [--dry-run]` | Writes a `Page` with `Component("pages/<Name>")` / `.component(...)`, a `Load` / `.load(...)` and a "Say hello" call, plus `resources/js/larakit/components/pages/<Name>.tsx`. Server file: Go `admin/pages/<snake>.go` (package `pages`, `func <Name>() *larakit.Page`), Rust `src/admin/pages/<snake>.rs` (`pub fn page()`); listed in the discovered file, nothing added to the panel. Go refuses a snake name ending `_test` or a GOOS/GOARCH suffix, Rust a keyword |
| `npx larakit make page <Name> --resource <resource> --type list\|create\|edit\|view [--force] [--dry-run]` | Writes `resources/js/larakit/components/<snake>/<Name>.tsx` (wraps Larakit's page) and the page in the resource's folder: Go `pages/<type>.go` (package `pages`, `func Edit() *larakit.ResourcePage[models.Name]` = `larakit.EditPage[models.Name]("<snake>/Edit").Load(...)`), Rust `pages/<type>.rs` + `pages/mod.rs` (`pub fn page() -> ResourcePage<Name>` = `ResourcePage::edit("<snake>/Edit").load(\|_record: Name\| async move { ... })`); the loader sends `loadedAt`. Adds `Pages(pages.Edit())` (with the `pages` import) / `mod pages;` + `.pages([pages::edit::page()])` right after the constructor, or appends to an existing call. `--type view` on a resource without `Viewable()`/`.viewable()` says to make it viewable (with a form or an infolist). For a resource in one file, writes only the `.tsx` and names it with the deprecated `PageComponent` / `.page_component`. An existing `.tsx` is kept unless `--force`, which writes it again; `--force` also replaces another component named for that page |
| `npx larakit make widget <Name> [--lang go\|rust] [--force] [--dry-run] [--stats]` | Writes a `ComponentWidget` / `component_widget` sending `{"value": 0}` plus `resources/js/larakit/components/widgets/<Name>.tsx`, in Go `admin/widgets/<snake>.go` (package `widgets`) / Rust `src/admin/widgets/<snake>.rs` (`pub fn widget()`), listed in the discovered file so it lands on the dashboard after the panel's own widgets; `--stats` writes a stats widget drawn by Larakit, no component. An existing file is kept unless `--force` |
| `npx larakit make user [--name --email --password] [--super-admin] [--lang go\|rust]` | Adds a user who signs in to a panel with `Auth`, through the app's `larakit:user` command (`go run .` / `cargo run --`). When the email has an account it offers to give that account a new password; with the password passed it fails with "another account uses x. Their id is N.". `--super-admin` also adds their id to the super admins in the panel file (needs roles on; restart the app); without a terminal pass the name, the email and the password |
| `npx larakit user reset [--email --password] [--super-admin] [--lang go\|rust]` | Gives an existing user a new password through the app's `larakit:user --reset` (hashed as the app does; their sessions end). Asks what is left out (Enter = a random password, shown once); without a terminal pass `--email` and `LARAKIT_USER_PASSWORD` or `--password`. `--super-admin` also adds their id to the super admins in the panel file (needs roles on; restart the app). Never write a password to the users' table by hand: it holds a hash. After `migrate:fresh`, `npx larakit install` asks for the first admin again |
| `npx larakit discover [--dry-run] [--lang go\|rust]` | Rewrites the generated list of the panel's folders (Go `admin/discovered.go`; Rust `src/admin/discovered.rs` + the folders' `mod.rs`), sorted by name; `make` runs it itself, so run it after adding/renaming/removing a file there by hand. On an install-made panel that doesn't use the list yet it adopts it: Go adds `discoveredScreens()`/`discoveredPages()`/`discoveredWidgets()` (an existing list becomes `append([]T{rest}, discoveredX()...)`), removes the registrations the list now has and their unused imports (gofmt); Rust adds `mod discovered; mod pages; mod resources; mod widgets;`, `use discovered::Discovered;` and `.discovered()` after `.dashboard(...)`, removing `.screen/.page` calls and dashboard entries the list has. Another panel file: prints the lines to add/remove, exit 1. A Go `Dashboard` without `discoveredWidgets()` or a Rust `.dashboard(...)` after `.discovered()` is left as set by hand. `upgrade` does the same for projects with items in the folders; `doctor` warns when the list is stale, unused, duplicated by hand, or a folder widget is on the dashboard neither way |
| `npx larakit doctor [--lang go\|rust]` | Checks `@larakit/core`/`@larakit/react` are the version of the Go module / Rust crate and the panel's pages and `app.tsx` call are there, then runs the app's `larakit:doctor`: components the screens name, plugins' `ui` copies (fix: `npx larakit plugin update <id>`), APP_KEY, database, tables, users (a password that isn't hashed is a warning, not checked with passwords off, when it only counts the people in the table), mail, session, `Can`/`Roles`, and (Go) a form `fill` that leaves a field of `In` uncopied (warning); exit 1 on a problem |
| `npx larakit hooks list` | Lists all 24 canonical UI render hook slots (filled by Go `RenderHook` / Rust `.render_hook(...)` of the panel, Go `Plugin.Hooks` / Rust `Plugin::render_hook`, or a plugin ui's `hooks`). `hooks publish` is gone in 0.5 |
| `npx larakit ui list` | Lists the 24 layout parts (`brand`, the 22 slots, `error`) |
| `npx larakit ui publish [part...] [--all] [--dir resources/js/larakit/components/parts] [--lang go\|rust] [--force]` | Writes `resources/js/larakit/components/parts/<Pascal>.tsx` (`export default function Nav(props: NavProps) { return <props.Default {...props} />; }`) and gives the part to it: Go `Parts: map[string]string{"nav": "parts/Nav"}`, Rust `.part("nav", "parts/Nav")` |
| `npx larakit theme list` | Lists all 8 built-in presets and 33 `--lk-*` CSS tokens |
| `npx larakit theme publish [preset] [--out resources/css/larakit-theme.css] [--force]` | Writes an editable token stylesheet seeded from a preset and adds `@import './larakit-theme.css';` to `resources/css/app.css` |
| `npx larakit lang list` | Lists all 64 built-in languages (`*` marks RTL) |
| `npx larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]` | Publishes editable `<locale>.json` translation overrides |
| `npx larakit skills list` | Lists bundled AI skills for Larakit |
| `npx larakit skills install [--dir <path>] [--target agents\|claude\|cursor\|all] [--force]` | Copies the bundled `SKILL.md` files to `.agents/skills` (default), `.claude/skills`, `.cursor/skills`, or `--dir`; existing ones are kept unless `--force` |
| `npx larakit plugin add <module \| crate \| git URL \| folder> [--version v1.2.3] [--force]` | `go get` / `cargo add`, copies the plugin's `ui` to `resources/js/larakit/plugins/<id>/` with `larakit.json`, adds `plugins: [id()]` to `larakit()` in `app.tsx` and the plugin to Go `Plugins` / Rust `.plugin(...)` (prints the line when its function takes arguments), then runs the doctor. No npm step. A plugin in a repository folder is the git URL + folder (`https://github.com/larakitdev/larakit/plugins/stars`, like Go's module path); in a Rust repo of several crates the crate with a `larakit.json` beside its `Cargo.toml` is picked. `--version` is a tag for a git URL |
| `npx larakit plugin update [id...] [--version v1.2.3] [--force]` | Updates plugins and copies their `ui` again when the version changed; a copy edited by hand is kept unless `--force` |
| `npx larakit plugin new <id> [--lang go,rust] [--module path] [--local path]` | Creates `larakit-<id>` laid out like `plugins/stars`: Go module + Rust crate, `larakit.json` with `"ui": "ui"`, `ui/index.tsx` (`definePlugin`), `ui/<id>.css`, and a `package.json`/`tsconfig.json` only for type checks |
| `npx larakit plugin test [directory] [--skip go,rust]` | Runs the plugin's code (test only code you trust). Validates `larakit.json`, the `ui` folder (imports only react, react-dom, @inertiajs/react, @larakit/* and its own files; default export; draws the manifest's names; no remote CSS; `tsc --noEmit` after `npm install`), and Go/Rust tests. A 0.4 `script`/`style` in `larakit.json` fails |

---

## 2. `larakit.json` Manifest Schema (`protocol/plugin.schema.json`)

A plugin (0.5) is a **Go module and/or Rust crate** (manifest, pages, widgets, presets, routes) **with a `ui` folder**
(TSX, CSS, types; `ui/index.tsx` default-exports the plugin), all in one git repo: e.g. `go.mod`, `Cargo.toml`,
`larakit.json` and `ui/` at the root. Nothing is published to npm; crates.io is optional (a git tag is enough: Go
`go get module@vX`, Rust `cargo add <crate> --git <repo> --tag <tag>`).

```json
{
  "$schema": "https://raw.githubusercontent.com/larakitdev/larakit/main/protocol/plugin.schema.json",
  "id": "acme-rating",
  "name": "Acme Rating",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["go", "rust"],
  "ui": "ui",
  "columns": ["stars"],
  "fields": ["stars"],
  "widgets": ["average"],
  "pages": ["ratings"],
  "bars": ["quick-rate"],
  "hooks": ["table.before"],
  "replaces": ["empty"],
  "permissions": ["Reads and saves star ratings"]
}
```

- **Required:** `id` (`^[a-z0-9-]+$`), `name`, `version`, `protocol` (`1`), `languages` (`["go"]`, `["rust"]`, or both).
- **Rules:**
  - `ui` is a folder below `larakit.json` (no `..`, no leading `/`, at most 200 characters). It is required if
    `columns`, `fields`, `widgets`, `pages`, `bars`, `hooks`, or `replaces` is non-empty ("... but no ui" otherwise).
  - `script`/`style` are gone (0.5 has no embedded UI, no `Files` / `.files(...)`, no `/vendor/larakit-{id}/`). Go,
    Rust and `plugin test` refuse a manifest that still names them: draw with a `ui` folder instead.
  - `replaces` entries are unique, from the 22 parts; never `brand` or `error`. Several plugins MAY replace the same part.
  - `hooks` entries are unique, from the 24 canonical render hook names. They are only the hooks that the plugin's React draws: items from the server part need no entry and no `ui`.
- The server sends the panel's plugins to the browser as `larakit.plugins`: `[{id, name, version, ui, replaces, bars, hooks}]` (`ui`: boolean, has browser code).

---

## 3. The `ui` folder (`definePlugin`)

The application copies the plugin's `ui/` to `resources/js/larakit/plugins/{id}/`, **with the plugin's `larakit.json`
beside it** (the copy's version stamp), commits it, and registers it in `resources/js/app.tsx`. Updating = copying
again. Keep `resources/js/larakit/plugins/**` out of the app's formatter/linter.

```tsx
import { larakit } from '@larakit/react';
import rating from './larakit/plugins/acme-rating';

larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [rating()] });
```

The folder imports only `react`, `@inertiajs/react`, `@larakit/react`, `@larakit/core` and its own files (and its own CSS); the app's Vite builds it (SSR,
HMR, types) with no Go/Rust toolchain at build time.

```tsx
import { definePlugin, pluginApi, type PluginPageProps, type EmptyProps } from '@larakit/react';

const api = pluginApi('acme-rating'); // asks {panel}/api/plugins/acme-rating/..., with the CSRF token

function Ratings({ data, path, href, reload }: PluginPageProps) {
  return <button onClick={reload}>{String(data.count ?? 0)} at [{path}] <a href={href('about')}>About</a></button>;
}

export default function rating() {
  return definePlugin({
    id: 'acme-rating',                                                // = larakit.json id
    columns: { stars: ({ value, row, props }) => <span>{'★'.repeat(Number(value) || 0)}</span> },
    fields: { stars: ({ id, value, onChange, invalid, describedBy, props }) =>
      <input id={id} value={value} aria-invalid={invalid} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} /> },
    widgets: { average: ({ data }) => <p>{String(data.avg ?? 0)}</p> },
    pages: { ratings: Ratings },
    bars: { 'quick-rate': ({ place }) => <span className="tool">{place}</span> },
    hooks: { 'table.before': ({ hook, screen }) => <p>{screen}</p> },
    parts: { empty: (props: EmptyProps) => <div><props.Default {...props} /></div> },
  });
}
```

- Prop types: `PluginColumnProps`, `PluginFieldProps` (values are text), `PluginWidgetProps`, `PluginPageProps`
  (= `PageProps`: `{data, path, href, reload, run}`), `PluginBarProps`, `PluginHookProps`, `PluginParts`, `LarakitPlugin`, `AppParts`.
- A plugin page is `larakit/Page` at `{panel}/{plugin}/{page}` and below it; `data` is the page's `Load`/`.load(...)`
  answer (drawn on the server too), `path` what follows the page in the address, still encoded. `reload()` is a partial
  reload of `data`.
- Components draw only in a panel whose `larakit.plugins` lists the plugin; bars, hooks and parts only if
  `larakit.json` lists them (console.error once otherwise). A listed plugin with a `ui` that `app.tsx` doesn't pass shows
  a message on its page (`data-lk="missing-plugin"`) and a console.error.
- **Part precedence**, from the top: the item's own `.component(...)` (replaces every layer) → the server's
  `part(...)` (Go `Panel.Parts`, Rust `.part(name, component)`) → `larakit({ parts })` in `app.tsx` → plugins that
  replace it, the later one in `larakit({ plugins })` above the earlier (server order doesn't count). Each layer's
  `Default` draws the one under it; a plugin part that throws falls back to the one under it.

---

## 4. Go & Rust Plugin Packaging

### Go (`larakit.Plugin`)
```go
package acmerating

import (
	_ "embed"

	larakit "github.com/larakitdev/larakit-go"
)

//go:embed larakit.json
var manifest []byte

func Plugin() *larakit.Plugin {
	return &larakit.Plugin{
		Manifest: manifest,
		// Optional: Screens, Dashboard, Pages, Hooks, NoPassword, Presets, Routes, Boot
	}
}
```
Register with `Plugins: []*larakit.Plugin{acmerating.Plugin()}`. Always test with `p.Check()` in `plugin_test.go`.
Example: `plugins/stars` (module `github.com/larakitdev/larakit/plugins/stars`, tag `plugins/stars/vX.Y.Z`).

### Rust (`larakit::Plugin`)
```rust
use larakit::Plugin;

pub fn plugin() -> Plugin {
    Plugin::new(include_str!("../larakit.json"))
    // Optional: .screen(...), .widget(...), .page(...), .render_hook(...), .no_password(), .preset(...), .routes(...), .boot(...)
}
```
Register with `.plugin(acme_rating::plugin())`. Always test with `plugin().check().unwrap()`.
Example: `plugins/stars` (crate `larakit-stars`, added with `npx larakit plugin add https://github.com/larakitdev/larakit/plugins/stars`). Publishing to crates.io needs `ui/**` in `include`. Depend on `larakit` by version (in-repo, `[patch.crates-io] larakit = { path = ... }`), never by a `path` only: a git or path `larakit` is another crate than the app's and its types don't match.

### Render hook items from the server part

Items for any of the 24 hooks, drawn by Larakit, after the panel's own and in the order of the panel's plugins. Same
checks as the panel's items; a problem names the plugin (`larakit: plugin google-sign-in: ...`).

```go
// Go
Hooks: []larakit.RenderHook{
	{Name: "auth.login.after", Items: []larakit.HookItem{
		larakit.HookButton("Sign in with Google", "/auth/google/redirect").Icon(options.Icon),
	}},
},
```

```rust
// Rust
.render_hook(
    "auth.login.after",
    HookItem::button("Sign in with Google", "/auth/google/redirect").icon(options.icon),
)
```

- An icon the panel doesn't have stops the panel's start: take its name as an option of the plugin that is empty by
  default (an empty name draws no icon). The panel adds the icon with Go `Icons` / Rust `.icon(name, path)`.
- `auth.login.before` and `auth.login.after` (Larakit's own sign-in page only) take every item but an action. A guest
  can't reach the plugin's `Routes` / `.routes(...)`: point the button at a route of the app, or one added in `Boot` /
  `.boot(...)`.

### Turning passwords off

Go `NoPassword: options.NoPassword`, Rust `if options.no_password { plugin.no_password() }`: the panel's sign-in page then
has no form and the panel signs nobody in with a password (what changes: `larakit-auth-roles-and-tenancy`). Set it only when the
application asked for it with an option of the plugin, never by default. The panel refuses to start when:

- The plugin itself has no button at `auth.login.before` or `auth.login.after`, and lists neither in `hooks` of its
  `larakit.json`: `larakit: plugin google-sign-in: it turns passwords off, so it needs a button of its own at auth.login.before or auth.login.after, or one of them in the hooks of larakit.json`.
  A badge, banner or text doesn't count, nor does a button of the panel or of another plugin.
- The panel has no sign-in pages of its own (`AppAuth` / `app_auth`, or no `Auth`):
  `larakit: plugin google-sign-in: it turns passwords off, which needs a panel with sign-in pages of its own`.
  `p.Check()` / `.check()` of the plugin alone skips only this one.
- Go only: a `Boot` changed `NoPassword`, which is read once, when the panel is checked:
  `larakit: plugin google-sign-in: NoPassword changed in Boot; set it before the panel is registered`.

The checks can't see three things, and any of them can leave a sign-in card with no way in: a button that `Allow` /
`.allow(...)` hides for a request, a button that points at one of the plugin's own routes (`{panel}/api/plugins/{id}/`
answers a guest 401, so start the sign-in at a route of the application, such as one added with `Boot` / `.boot(...)`),
and a component of the plugin's `ui` that the application didn't register in `app.tsx`.

Plugin routes live below `{panel}/api/plugins/{id}`, inside the panel's guard; during a role preview only `GET` runs.

`larakit:doctor` checks each plugin with a `ui`: warns when `resources/js/larakit/plugins/{id}/larakit.json` is
missing / not this plugin's, or its `version` differs from the installed module's/crate's; a problem when no file
under `resources/js` (outside the copies) names `larakit/plugins/{id}` in quotes. It can't see hand edits to the copy,
a `ui` changed without a new version, or whether the import reaches `larakit({ plugins })`. A plugin with only a `script` gets a warning: it draws nothing on the Inertia pages.

---

## 5. Content Security Policy (CSP) Rules

- **No default CSP (0.5):** Larakit sends no Content-Security-Policy unless the panel sets `Panel.CSP` (Go) / `.csp(policy)` (Rust); then every answer of the panel carries it. A policy the app's own middleware sets wins. The recommended policy for a built Vite + Inertia + SSR app (and a nonce policy that also works with Vite's dev server) is in `docs/advanced/security.md`.
- **Plugin code:** A plugin's copied `ui` is bundled by the app's own Vite, so the app's policy covers it like the rest.
- **Stylesheet warning:** `npx larakit plugin test` warns if the `ui` folder's CSS loads external URLs (e.g. `https://...` fonts/imports), because a policy the app sets may block them; widen `font-src`/`style-src` for the host you need.
- `larakit:doctor` warns in production when the panel has no CSP of its own; it can't see one set by middleware or a proxy.
