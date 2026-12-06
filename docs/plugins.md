---
title: Plugins
description: Add columns, fields, widgets, pages, themes and routes to a panel, in one package for Go and Rust.
---

# Plugins

A plugin adds to a panel what Larakit doesn't have: a column that shows a rating as stars, a field that picks a
color, a widget, a page of its own, a look, or requests of its own. One plugin can serve Go and Rust, because the
browser side is the same for both: it speaks the [protocol](../protocol/README.md).

A plugin has three parts:

- `larakit.json`, the manifest: its id, name and version, the folder with its browser code, and the names of the
  components it brings.
- Server code for Go, Rust or both: a Go module or a Rust crate with the widgets, pages, looks and routes.
- A `ui` folder with its React components, CSS and types. Your application keeps a copy of it in
  `resources/js/larakit/plugins/{id}` and passes it to `larakit()` in `app.tsx`, and your Vite builds it with the rest,
  with TypeScript, HMR and server-side rendering.

All three live in one git repository, such as `go.mod` and `Cargo.toml` next to `larakit.json` and `ui/`. Nothing is
published to npm, and crates.io is optional: a git tag is enough.

A plugin is ordinary code. On the server it can do whatever your application can, and in the browser whatever the
visitor can. Install only plugins you trust. The `permissions` in a manifest tell people what it does; they don't
limit it.

## What a plugin can bring

<!-- go -->
| Part | In the manifest | On the server | In the browser |
|---|---|---|---|
| Columns | `columns` | Your screens use them with `Custom` | `columns` |
| Fields | `fields` | Your forms use them with `CustomField` | `fields` |
| Widgets | `widgets` | `CustomWidget`, in the plugin or the panel | `widgets` |
| Pages | `pages` | `NewPage`, in the plugin | `pages` |
| Topbar buttons | `bars` | | `bars` |
| Render hooks | `hooks` | | `hooks` |
| Parts of the UI | `replaces` | | `parts` |
| Looks | | `Presets` | |
| Screens | | `Screens` | |
| Requests | | `Routes` | `pluginApi(id)` |
| Anything else | | `Boot`, such as migrations or jobs | |
<!-- /go -->
<!-- rust -->
| Part | In the manifest | On the server | In the browser |
|---|---|---|---|
| Columns | `columns` | Your screens use them with `custom` | `columns` |
| Fields | `fields` | Your forms use them with `custom_field` | `fields` |
| Widgets | `widgets` | `custom_widget`, in the plugin or the panel | `widgets` |
| Pages | `pages` | `Page::new`, in the plugin | `pages` |
| Topbar buttons | `bars` | | `bars` |
| Render hooks | `hooks` | | `hooks` |
| Parts of the UI | `replaces` | | `parts` |
| Looks | | `.preset` | |
| Screens | | `.screen` | |
| Requests | | `.routes` | `pluginApi(id)` |
| Anything else | | `.boot`, such as migrations or jobs | |
<!-- /rust -->

Names that a plugin brings start with its id: the column `stars/stars`, the widget `stars/average`, the look
`stars/night`.

## Start a plugin

`plugin new` and `plugin test` still write and test the browser code of the panel's embedded UI, `assets/plugin.js`.
Until they make a `ui` folder, start from [`plugins/stars`](../plugins/stars) (see [The example plugin](#the-example-plugin)):
it is a Go module, a Rust crate and a `ui` folder in one directory.

```bash
npx larakit plugin new acme-rating
```

This creates the directory `larakit-acme-rating` with an example of each part: a column and a field `acme-rating/color`,
a widget, a page and a route. The id is lowercase letters, digits and single dashes, and starts with a letter.

<!-- go -->
| Option | What it does |
|---|---|
| `--lang go,rust` | The languages, `go`, `rust` or both (the default) |
| `--module github.com/you/larakit-acme-rating` | The module path. The default is `example.com/larakit-<id>` |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |
<!-- /go -->
<!-- rust -->
| Option | What it does |
|---|---|
| `--lang go,rust` | The languages, `go`, `rust` or both (the default) |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |
<!-- /rust -->

It holds:

<!-- go -->
| File | What it is |
|---|---|
| `larakit.json` | The manifest |
| `assets/plugin.js`, `assets/plugin.css` | The browser code and its style |
| `larakit.test.json` | Examples that `plugin test` draws the components with |
| `larakit.browser.mjs` | Tests of your own, in a real browser |
| `plugin.go`, `plugin_test.go`, `go.mod` | The package. Its name is `lk` and the id without dashes, such as `lkacmerating` |
| `README.md` | How to add the plugin to a panel |
<!-- /go -->
<!-- rust -->
| File | What it is |
|---|---|
| `larakit.json` | The manifest |
| `assets/plugin.js`, `assets/plugin.css` | The browser code and its style |
| `larakit.test.json` | Examples that `plugin test` draws the components with |
| `larakit.browser.mjs` | Tests of your own, in a real browser |
| `src/lib.rs`, `Cargo.toml` | The crate, `larakit_` and the id, such as `larakit_acme_rating` |
| `README.md` | How to add the plugin to a panel |
<!-- /rust -->

Then, in the new directory:

<!-- go -->
```bash
go mod tidy
npx larakit plugin test
```
<!-- /go -->
<!-- rust -->
```bash
npx larakit plugin test
```
<!-- /rust -->

## The manifest

`larakit.json` follows [`protocol/plugin.schema.json`](../protocol/plugin.schema.json).

```json
{
  "id": "stars",
  "name": "Stars",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["go", "rust"],
  "ui": "ui",
  "columns": ["stars"],
  "fields": ["stars"],
  "widgets": ["average"],
  "pages": ["ratings"],
  "bars": ["ratings"],
  "hooks": ["topbar.after-search"],
  "permissions": ["Reads the ratings of posts"]
}
```

| Key | What it is |
|---|---|
| `id` | Lowercase letters, digits and dashes. Names of the plugin's parts start with it |
| `name`, `version` | Required text |
| `protocol` | `1` |
| `languages` | `go`, `rust` or both. A panel refuses a plugin that doesn't list its language |
| `ui` | The folder next to `larakit.json` with its browser code, such as `ui`. A plugin with components, `hooks` or `replaces` needs one |
| `columns`, `fields`, `widgets`, `pages`, `bars` | The names of its components |
| `hooks` | Render hook slots it draws in, with `hooks` of its `ui` (22 slots; see [Topbar & Render Hooks](panel/hooks.md)) |
| `replaces` | Parts of the UI it draws itself (22 parts: `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`, `table`, `cell`, `badge`, `empty`, `pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`, `dashboard`, `widget`, `stat`, `toast`, `loading`) |
| `permissions` | Text for people, about what the plugin does |

The panel checks every plugin when the application starts. A manifest it can't read, a `ui` that isn't a folder below it,
another protocol version, a component type that no plugin brings, or a hook or part that it lists twice stop the
application with a message that says what is wrong. Several plugins may replace the same part.

An older manifest with `script` and `style` still works in the panel's embedded UI, which loads them from the plugin's
`Files`, but draws nothing on the panel's pages.

## Server code

This is the server code of a plugin with the id `hello`:

```go
//go:embed larakit.json
var manifest []byte

// Plugin creates the plugin.
func Plugin() *larakit.Plugin {
	hello := func(context.Context) (map[string]any, error) { return map[string]any{"text": "Hello"}, nil }
	return &larakit.Plugin{
		Manifest: manifest,
		Dashboard: []*larakit.Widget{
			larakit.CustomWidget("hello/hello", "hello-hello", "Hello", hello),
		},
		Pages: []*larakit.Page{larakit.NewPage("hello", "Hello").Load(hello)},
		Routes: func(route *routing.Router, prefix string) {
			route.Get(prefix+"/hello", func(*web.Request) *web.Response { return web.JSON(map[string]string{"text": "Hello"}) })
		},
	}
}
```

```rust
pub fn plugin() -> Plugin {
    Plugin::new(include_str!("../larakit.json"))
        .widget(custom_widget(
            "hello/hello",
            "hello-hello",
            "Hello",
            || async { Ok(json!({ "text": "Hello" })) },
        ))
        .page(Page::new("hello", "Hello").load(|| async { Ok(json!({ "text": "Hello" })) }))
        .routes(|route, prefix| {
            route.get(&format!("{prefix}/hello"), || async {
                Json(json!({ "text": "Hello" }))
            });
        })
}
```

<!-- go -->
`Plugin` is a struct: name the fields you set, since new ones may be added.
<!-- /go -->
<!-- rust -->
`Plugin::new` takes the manifest, and the rest are methods.
<!-- /rust -->

<!-- go -->
| Field | What it holds |
|---|---|
| `Manifest` | The text of `larakit.json` |
| `Screens` | Screens, after the panel's own |
| `Dashboard` | Widgets, after the panel's own |
| `Pages` | Pages, in the menu after the screens |
| `Presets` | Looks, used as `id/name` |
| `Routes` | Requests of the plugin's own, below `prefix` |
| `Boot` | Anything else for the application, such as migrations or jobs |
<!-- /go -->
<!-- rust -->
| Method | What it holds |
|---|---|
| `Plugin::new(manifest)` | The text of `larakit.json` |
| `.screen(resource)` | Screens, after the panel's own |
| `.widget(widget)` | Widgets, after the panel's own |
| `.page(page)` | Pages, in the menu after the screens |
| `.preset(name, preset)` | Looks, used as `id/name` |
| `.routes(\|route, prefix\| ...)` | Requests of the plugin's own, below `prefix` |
| `.boot(\|app\| ...)` | Anything else for the application, such as migrations or jobs |
<!-- /rust -->

<!-- go -->
Put `larakit.json` next to the code, so that `go:embed` finds it, and keep its names the same as those of the `ui`.
<!-- /go -->
<!-- rust -->
Put `larakit.json` in the crate, so that `include_str!` finds it, and keep its names the same as those of the `ui`.
Put `ui/**` in `include` of `Cargo.toml` if you publish the crate.
<!-- /rust -->

### Pages

<!-- go -->
A page has a name from `pages` in the manifest, a label, and a function, `Load`, whose answer the browser component
gets as `data`. It lives at `{panel}/{plugin}/{page}`, such as `/admin/stars/ratings`, and is drawn on the server too.
A page with widgets and buttons only needs no plugin: see [Custom pages](panel/pages.md).
<!-- /go -->
<!-- rust -->
A page has a name from `pages` in the manifest, a label, and a function, `.load(...)`, whose answer the browser
component gets as `data`. It lives at `{panel}/{plugin}/{page}`, such as `/admin/stars/ratings`, and is drawn on the
server too. A page with widgets and buttons only needs no plugin: see [Custom pages](panel/pages.md).
<!-- /rust -->

```go
larakit.NewPage("ratings", "Ratings").Load(func(ctx context.Context) (map[string]any, error) {
	return map[string]any{"average": 4.2}, nil
}).Icon("star").Group("Content").Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" })
```

```rust
Page::new("ratings", "Ratings")
    .load(|| async { Ok(json!({ "average": 4.2 })) })
    .icon("star")
    .group("Content")
    .allow(|request| larakit::user_id(request) == Some("1"))
```

<!-- go -->
`Icon` is its picture in the menu and `Group` the heading it is under. `Allow` decides who may open it, and its
permission is `page.{plugin}/{page}`; see [Permissions](permissions.md).
<!-- /go -->
<!-- rust -->
`.icon` is its picture in the menu and `.group` the heading it is under. `.allow` decides who may open it, and its
permission is `page.{plugin}/{page}`; see [Permissions](permissions.md).
<!-- /rust -->

### Looks

A `Preset` has <!-- go -->`Tokens`, `Light` and `Dark`<!-- /go --><!-- rust -->`tokens`, `light` and `dark`<!-- /rust -->, as a theme has. The panel chooses it
by its full name:

```go
Theme: larakit.Theme{Preset: "stars/night"},
```

```rust
.theme(Theme { preset: "stars/night".into(), ..Theme::default() })
```

See [Themes and layout](panel/themes-and-layout.md) for the token names.

### Routes

<!-- go -->
`Routes` adds requests below `prefix`, which is `{panel}/api/plugins/{id}`, such as `/admin/api/plugins/stars`.
Only people that the panel's `Access` lets in can reach them, and writes need the CSRF token as every request of the
panel does. Paths below `{prefix}/pages` are Larakit's.
<!-- /go -->
<!-- rust -->
`.routes` adds requests below `prefix`, which is `{panel}/api/plugins/{id}`, such as `/admin/api/plugins/stars`.
Only people that the panel's access check lets in can reach them, and writes need the CSRF token as every request of
the panel does. Paths below `{prefix}/pages` are Larakit's.
<!-- /rust -->

While someone previews the panel as a role, the routes answer only `GET`. A route is not covered by any permission of
the panel. It checks for itself:

```go
Routes: func(route *routing.Router, prefix string) {
	route.Post(prefix+"/thanks", func(r *web.Request) *web.Response {
		if auth.ID(r) != "1" {
			return web.Abort(403)
		}
		return web.JSON(map[string]string{"message": "Thank you"})
	})
},
```

```rust
.routes(|route, prefix| {
    route.post(&format!("{prefix}/thanks"), |request: Request| async move {
        if larakit::user_id(&request) != Some("1") {
            return Err(laravel::abort(403));
        }
        Ok(Json(json!({ "message": "Thank you" })))
    });
})
```

## Add a plugin to a panel

A plugin is added twice: its server code to the panel, and its `ui` to the application's `resources/js`.

<!-- go -->
```bash
go get github.com/larakitdev/larakit/plugins/stars@v0.1.0
```
<!-- /go -->
<!-- rust -->
```bash
cargo add larakit-stars --git https://github.com/larakitdev/larakit --tag plugins/stars/v0.1.0
```
<!-- /rust -->

```go
Plugins: []*larakit.Plugin{stars.Plugin(averageRating)},
```

```rust
.plugin(larakit_stars::plugin(|| async { Ok(4.2) }))
```

Then copy the plugin's `ui` folder to `resources/js/larakit/plugins/stars`, with its `larakit.json` beside it, and
pass it to `larakit()`:

```tsx
// resources/js/app.tsx
import { larakit } from '@larakit/react';
import stars from './larakit/plugins/stars';

larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });
```

The copy is yours to commit; copy it again when you update the plugin. The `larakit.json` beside it says which
version it is. Leave `resources/js/larakit/plugins` out of your formatter and linter, since an update replaces it.

`larakit:doctor` warns when a plugin has no copy, or a copy of another version than the plugin you installed, and says
when no file under `resources/js` imports it. It can't see a copy changed by hand, a `ui` changed without a new
version, or whether the import reaches `larakit({ plugins })`: a plugin page says so, and so does the browser's
console.

The plugin's screens, widgets and pages join the panel's. Its columns and fields are used in your own screens, by
their full name. <!-- go -->`Props`<!-- /go --><!-- rust -->`.props`<!-- /rust --> sends settings of your own to the component:

```go
larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
larakit.CustomField("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
```

```rust
custom("stars/stars", "rating", "Rating", |p: &Post| p.rating.clone()).props(json!({ "max": 5 })),
custom_field("stars/stars", "rating", "Rating", |p: &Post| p.rating.clone()).props(json!({ "max": 5 })),
```

A widget of a plugin can also be made by the panel, <!-- go -->with `CustomWidget("stars/average", ...)`,<!-- /go --><!-- rust -->with `custom_widget("stars/average", ...)`,<!-- /rust --> as in
[Dashboards](dashboards.md#widgets-of-your-own).

## Browser code

`ui/index.tsx` exports a function that gives `definePlugin(...)` from `@larakit/react`. Its names are those of
`larakit.json`: the column `stars` is `columns.stars`, which your screens name `stars/stars`.

```tsx
import { useState } from 'react';
import { definePlugin, pluginApi, type PluginPageProps } from '@larakit/react';

const api = pluginApi('hello');

function Hello({ data }: PluginPageProps) {
  const [answer, setAnswer] = useState('');
  const ask = () => api('/hello').then((r) => setAnswer((r as { text: string }).text), (e: Error) => setAnswer(e.message));
  return <div><p>{String(data.text)}</p><button className="btn" onClick={ask}>Ask the server</button><p role="status">{answer}</p></div>;
}

export default function hello() {
  return definePlugin({
    id: 'hello',
    columns: { color: ({ value }) => <span>{String(value ?? '')}</span> },
    widgets: { hello: ({ data }) => <p>{String(data.text)}</p> },
    pages: { hello: Hello },
  });
}
```

The folder imports only `react`, `@larakit/react`, `@larakit/core` and its own files, which the application has: it
ships as TypeScript or JavaScript, and the application's Vite builds it. A stylesheet that it imports is built too;
scope it below `.larakit`.

| Key | Each component gets |
|---|---|
| `columns` | `{value, row, props}` (`PluginColumnProps`). Tables and list widgets |
| `fields` | `{id, value, onChange, invalid, describedBy, props}` (`PluginFieldProps`). Values are text |
| `widgets` | `{data}` (`PluginWidgetProps`), what the widget's server code answered |
| `pages` | `{data, path, href, reload}` (`PluginPageProps`) |
| `bars` | `{place}`, `topbar` or `side` (`PluginBarProps`). The class `tool` makes it look like the others |
| `hooks` | `{hook, screen, place, ...}` (`PluginHookProps`) at a render hook that `hooks` of `larakit.json` lists. See [Topbar & Render Hooks](panel/hooks.md) |
| `parts` | The part's props and `Default`, as a part of your own gets: any part but `brand` and `error`, if `replaces` lists it |

`pluginApi(id)(path, {method, body, signal})` asks one of the plugin's own routes, such as `/hello`, and sends the
CSRF token. It fails with `status`, `message` and `errors`, and refuses a path that leaves the plugin's routes.

A page's `path` is what follows its address: on `/admin/stars/ratings/42` it is `42`, still encoded. `href('42')`
makes such a link, and `href()` the page's own. `reload()` loads `data` again.

A component draws only in a panel that has the plugin, and a bar, hook or part only when `larakit.json` lists it.
When a plugin's part breaks, the part under it is drawn.

### Who draws a part

A part, such as `empty`, can be drawn by your own components and by plugins. From the top:

1. a column's, field's or action's own component (`.component(...)`), which replaces all the others,
2. the panel's <!-- go -->`Parts`<!-- /go --><!-- rust -->`.part(...)`<!-- /rust -->, a component in `resources/js/larakit/components`,
3. `larakit({ parts: { empty: MyEmpty } })` in `app.tsx`, for every panel,
4. the plugins whose `replaces` lists it, the later one in `larakit({ plugins })` above the earlier.

Each gets `Default`, which draws the one under it, down to Larakit's own, so each can wrap the others. `brand` and
`error` are your application's alone.

The [protocol](../protocol/README.md#plugins-on-the-pages) has every detail, including what each part gets.

## Test a plugin

`plugin test` tests the embedded UI's `assets/plugin.js` (see [Start a plugin](#start-a-plugin)). The `ui` folder is
tested as any React code is, for example with Vitest; the Go module and the Rust crate with `go test` and `cargo test`.

```bash
npx larakit plugin test
```

It runs in the plugin's directory, or takes one: `npx larakit plugin test ../larakit-stars`. It checks:

- the manifest, and that the script adds exactly what the manifest lists,
- that the components survive odd values,
<!-- go -->
- `go vet` and `go test`,
- that a test calls `Check()`, which runs the panel's own checks on the plugin.
<!-- /go -->
<!-- rust -->
- `cargo test`,
- that a test calls `check()`, which runs the panel's own checks on the plugin.
<!-- /rust -->

The template has such a test:

```go
func TestPanelAcceptsPlugin(t *testing.T) {
	if err := Plugin().Check(); err != nil {
		t.Fatal(err)
	}
}
```

```rust
#[test]
fn panel_accepts_plugin() {
    assert_eq!(super::plugin().check(), Ok(()));
}
```

Then it opens the plugin in a Chrome, Chromium or Edge on this computer, in Larakit's real UI with a pretend server.
It draws every component with the examples of `larakit.test.json`, light on a computer and dark on a phone. Errors,
fields the keyboard can't reach and requests without the CSRF token fail. Text that is hard to read, controls without
a name and requests to other sites are named.

```json
{
  "columns": { "color": [{ "value": "#7c3aed" }] },
  "fields": { "color": [{ "value": "#7c3aed" }] },
  "widgets": { "hello": [{ "text": "Hello" }] },
  "pages": { "hello": [{ "data": { "text": "Hello" } }] }
}
```

Without an example, a widget or page is not drawn. `api` in `larakit.test.json` says what the plugin's routes answer,
such as `{"GET /hello": {"text": "Hello"}}`.

`larakit.browser.mjs` holds tests of your own:

```js
import assert from 'node:assert/strict';

export default (test) => {
  test('the color is saved', async ({ field, fill, save }) => {
    await field('color', { value: '#000000' });
    await fill('#f-color', '#7c3aed');
    assert.equal((await save()).color, '#7c3aed');
  });
};
```

| Option | What it does |
|---|---|
| `--skip go,rust,browser` | Leaves those parts out |
| `LARAKIT_BROWSER=/path/to/chrome` | The browser to use, when none is found |

The test runs the plugin's code, so test only code you trust.

## The example plugin

<!-- go -->
[`plugins/stars`](../plugins/stars) shows ratings as stars: a column, a field, a dashboard widget, a page with a path,
a topbar button, a table without rows, a dark look and two routes. Its Go module is
[`github.com/larakitdev/larakit/plugins/stars`](../plugins/stars/stars.go) and its browser code is
[`plugins/stars/ui`](../plugins/stars/ui/index.tsx). The [demo](https://github.com/larakitdev/demo) draws its
reviews' ratings with it.
<!-- /go -->
<!-- rust -->
[`plugins/stars`](../plugins/stars) shows ratings as stars: a column, a field, a dashboard widget, a page with a path,
a topbar button, a table without rows, a dark look and two routes. Its crate is
[`larakit-stars`](../plugins/stars/src/lib.rs) and its browser code is [`plugins/stars/ui`](../plugins/stars/ui/index.tsx).
<!-- /rust -->
