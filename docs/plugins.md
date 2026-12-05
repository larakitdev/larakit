---
title: Plugins
description: Add columns, fields, widgets, pages, themes and routes to a panel, in one package for Go and Rust.
---

# Plugins

A plugin adds to a panel what Larakit doesn't have: a column that shows a rating as stars, a field that picks a
color, a widget, a page of its own, a look, or requests of its own. One plugin can serve Go and Rust, because the
browser side is the same for both: it speaks the [protocol](../protocol/README.md).

A plugin has three parts:

- `larakit.json`, the manifest: its id, name and version, and the names of the components it brings.
- Browser code: one JavaScript module, and a stylesheet if you like. It uses the panel's React, so it needs no build
  step.
- Server code for Go, Rust or both: the widgets, pages, looks and routes, and the files to serve.

A plugin is ordinary code. On the server it can do whatever your application can, and in the browser whatever the
visitor can. Install only plugins you trust. The `permissions` in a manifest tell people what it does; they don't
limit it.

## What a plugin can bring

<!-- go -->
| Part | In the manifest | On the server | In the browser |
|---|---|---|---|
| Columns | `columns` | Your screens use them with `Custom` | `column(name, component)` |
| Fields | `fields` | Your forms use them with `CustomField` | `field(name, component)` |
| Widgets | `widgets` | `CustomWidget`, in the plugin or the panel | `widget(name, component)` |
| Pages | `pages` | `NewPage`, in the plugin | `page(name, component)` |
| Topbar buttons | `bars` | | `bar(name, component)` |
| Render hooks | `hooks` | | `hook(name, component)` |
| Parts of the UI | `replaces` | | `replace(part, component)` |
| Looks | | `Presets` | |
| Screens | | `Screens` | |
| Requests | | `Routes` | `api(path, options)` |
| Anything else | | `Boot`, such as migrations or jobs | |
<!-- /go -->
<!-- rust -->
| Part | In the manifest | On the server | In the browser |
|---|---|---|---|
| Columns | `columns` | Your screens use them with `custom` | `column(name, component)` |
| Fields | `fields` | Your forms use them with `custom_field` | `field(name, component)` |
| Widgets | `widgets` | `custom_widget`, in the plugin or the panel | `widget(name, component)` |
| Pages | `pages` | `Page::new`, in the plugin | `page(name, component)` |
| Topbar buttons | `bars` | | `bar(name, component)` |
| Render hooks | `hooks` | | `hook(name, component)` |
| Parts of the UI | `replaces` | | `replace(part, component)` |
| Looks | | `.preset` | |
| Screens | | `.screen` | |
| Requests | | `.routes` | `api(path, options)` |
| Anything else | | `.boot`, such as migrations or jobs | |
<!-- /rust -->

Names that a plugin brings start with its id: the column `stars/stars`, the widget `stars/average`, the look
`stars/night`.

## Start a plugin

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
  "version": "0.0.1",
  "protocol": 1,
  "languages": ["go", "rust"],
  "script": "plugin.js",
  "style": "plugin.css",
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
| `script`, `style` | File names in the plugin's files. A plugin with components, `hooks`, or `replaces` needs a `script` |
| `columns`, `fields`, `widgets`, `pages`, `bars` | The names of its components |
| `hooks` | Canonical render hook slots this plugin attaches to via `api.hook(...)` (22 slots; see [Topbar & Render Hooks](panel/hooks.md)) |
| `replaces` | Parts of the UI it draws itself (22 parts: `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`, `table`, `cell`, `badge`, `empty`, `pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`, `dashboard`, `widget`, `stat`, `toast`, `loading`) |
| `permissions` | Text for people, about what the plugin does |

The panel checks every plugin when the application starts. A manifest it can't read, a missing file, another protocol
version, a component type that no plugin brings, or two plugins that replace the same part stop the application with a
message that says what is wrong.

## Server code

This is the code that `plugin new` writes, for a plugin with the id `hello`:

```go
//go:embed larakit.json
var manifest []byte

//go:embed assets
var assets embed.FS

// Plugin creates the plugin.
func Plugin() *larakit.Plugin {
	files, err := fs.Sub(assets, "assets")
	if err != nil {
		panic(err)
	}
	hello := func(context.Context) (map[string]any, error) { return map[string]any{"text": "Hello"}, nil }
	return &larakit.Plugin{
		Manifest: manifest,
		Files:    files,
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
        .files(laravel::embed!("assets"))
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
| `Files` | The directory with the script and the style |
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
| `.files(laravel::embed!("assets"))` | The directory with the script and the style |
| `.screen(resource)` | Screens, after the panel's own |
| `.widget(widget)` | Widgets, after the panel's own |
| `.page(page)` | Pages, in the menu after the screens |
| `.preset(name, preset)` | Looks, used as `id/name` |
| `.routes(\|route, prefix\| ...)` | Requests of the plugin's own, below `prefix` |
| `.boot(\|app\| ...)` | Anything else for the application, such as migrations or jobs |
<!-- /rust -->

The plugin's files are served with the panel. Text files such as `.js` and `.css` are sent with gzip when the browser
accepts it.

### Pages

<!-- go -->
A page has a name from `pages` in the manifest, a label, and a function, `Load`, whose answer the browser component
gets as `data`. It lives at `#/{plugin}/{page}`, such as `#/stars/ratings`. A page with widgets and buttons only needs
no plugin: see [Custom pages](panel/pages.md).
<!-- /go -->
<!-- rust -->
A page has a name from `pages` in the manifest, a label, and a function, `.load(...)`, whose answer the browser
component gets as `data`. It lives at `#/{plugin}/{page}`, such as `#/stars/ratings`. A page with widgets and buttons
only needs no plugin: see [Custom pages](panel/pages.md).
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

A route is not covered by any permission of the panel. It checks for itself:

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

```go
Plugins: []*larakit.Plugin{lkstars.Plugin()},
```

```rust
.plugin(larakit_stars::plugin())
```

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

The script is a JavaScript module. Its default export is called once, with what it may use:

```js
// Plain JavaScript: no build step. React comes from the panel.
export default function ({ React, column, field, widget, page, api }) {
  const h = React.createElement;

  column('color', ({ value }) => h('span', null, String(value ?? '')));

  field('color', ({ id, value, onChange, invalid, describedBy }) =>
    h('input', { id, type: 'color', value: /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000',
      'aria-invalid': invalid, 'aria-describedby': describedBy, onChange: (e) => onChange(e.target.value) }));

  widget('hello', ({ data }) => h('p', null, String(data.text)));

  page('hello', ({ data }) => {
    const [answer, setAnswer] = React.useState('');
    const ask = () => api('/hello').then((r) => setAnswer(r.text), (e) => setAnswer(e.message));
    return h('div', null, h('p', null, String(data.text)), h('button', { className: 'btn', onClick: ask }, 'Ask the server'), h('p', { role: 'status' }, answer));
  });
}
```

| Name | What it is |
|---|---|
| `version` | `1` |
| `React` | The panel's React. Don't bundle another |
| `column(name, component)` | Gets `{value, row, props}` |
| `field(name, component)` | Gets `{id, value, onChange, invalid, describedBy, props}`. Values are text |
| `widget(name, component)` | Gets `{data}`, what the widget's server code answered |
| `page(name, component)` | Gets `{data, path, href, reload}` |
| `bar(name, component)` | A button in the topbar. Gets `place`, `topbar` or `side`. The class `tool` makes it look like the others |
| `hook(name, component)` | Mounts into one of the 22 render hook slots (must be listed in `hooks` in `larakit.json`). Gets `{hook, panel, screen, place}`. Multiple plugins can share one hook slot. See [Topbar & Render Hooks](panel/hooks.md) and `npx larakit hooks publish` |
| `api(path, {method, body, signal})` | Asks one of the plugin's own routes, such as `/hello`, and sends the CSRF token. Fails with `status`, `message` and `errors` |
| `replace(part, component)` | Draws any of the 22 UI parts (`nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`, `table`, `cell`, `badge`, `empty`, `pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`, `dashboard`, `widget`, `stat`, `toast`, `loading`). The component also gets `Default`, Larakit's own, to wrap it |

A page's `path` is what follows its address: on `#/stars/ratings/42` it is `42`. `href('42')` makes such a link, and
`href()` the page's own. `reload()` loads `data` again.

A plugin that fails to load, or takes over 10 seconds, is named on the page, and the rest of the panel works. If a
component breaks, a column shows its value, a field becomes a text input, and a widget or page shows a message.

The [protocol](../protocol/README.md#plugins) has every detail, including what each replaced part gets.

## Test a plugin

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
a topbar button, a dark look and two routes. Its browser code is in `assets/plugin.js`, and its server code is in the
test application, [`go/internal/testapp/stars`](../go/internal/testapp/stars/stars.go), which uses it the way an
application would.
<!-- /go -->
<!-- rust -->
[`plugins/stars`](../plugins/stars) shows ratings as stars: a column, a field, a dashboard widget, a page with a path,
a topbar button, a dark look and two routes. Its browser code is in `assets/plugin.js`, and its server code is in the
test application, [`rust/tests/testapp/stars.rs`](../rust/tests/testapp/stars.rs), which uses it the way an
application would.
<!-- /rust -->
