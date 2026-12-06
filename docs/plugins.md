---
title: Plugins
description: Add a plugin to your panel, make your own with a manifest, server code and a ui folder, test it and publish it.
---

# Plugins

A plugin brings to a panel what Larakit doesn't have: a column that shows a rating as stars, a field that picks a
color, a dashboard widget, a page of its own, a button in the topbar, a component in a render hook, its own drawing
of a layout part, a look, or requests of its own. Use one to share such things between applications. For one
application, your own [components](panel/parts.md) are enough.

## Add a plugin

<!-- go -->
A plugin is a Go module. Add it with the CLI, by its module path, a git URL or a folder on your computer:

```bash
npx larakit plugin add github.com/larakitdev/larakit/plugins/stars
```
<!-- /go -->
<!-- rust -->
A plugin is a crate. Add it with the CLI, by its name on crates.io, a git URL or a folder on your computer. Stars is
in a folder of Larakit's repository, so its git URL is the repository's followed by the folder:

```bash
npx larakit plugin add https://github.com/larakitdev/larakit/plugins/stars
```
<!-- /rust -->

This adds Larakit's example plugin, Stars, and:

<!-- go -->
1. fetches it with `go get`,
<!-- /go -->
<!-- rust -->
1. fetches it with `cargo add`,
<!-- /rust -->
2. copies its `ui` folder to `resources/js/larakit/plugins/stars`, with its `larakit.json` beside it,
3. imports it in `resources/js/app.tsx` and passes it to `larakit({ plugins })`,
4. adds it to the panel in <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->, or
   prints the line to add when the plugin needs arguments of yours,
5. keeps `resources/js/larakit/plugins` out of your linter and formatter, if the app has one,
6. runs the doctor.

When a step fails, every change is rolled back. `--force` replaces a folder at
`resources/js/larakit/plugins/stars` that isn't a copy of this plugin.

In `app.tsx`, the plugin's `ui` is imported and passed to `larakit()`:

```tsx
import stars from './larakit/plugins/stars';

larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });
```

Stars needs the average rating that its widget and page show, so `plugin add` prints the line for the panel and you
add it yourself:

<!-- go -->
```go fragment
// admin/admin.go: in the imports, "context" and "github.com/larakitdev/larakit/plugins/stars";
// in the panel:
Plugins: []*larakit.Plugin{
	stars.Plugin(func(ctx context.Context) (float64, error) { return 4.2, nil }),
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
// src/admin.rs, on the panel:
.plugin(larakit_stars::plugin(|| async { Ok(4.2) }))
```
<!-- /rust -->

A real application computes the average from its database there.

### Use what it brings

Some things join the panel by themselves: the plugin's widgets go on the dashboard, its pages into the menu, its
topbar buttons into the topbar, and the parts it draws replace Larakit's. Columns and fields you use in your own
screens, by the plugin's id and the component's name, `stars/stars`:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts is the list of posts, with their rating as stars.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{Resource, custom, text};
use serde_json::json;

use crate::models::Post;

/// The list of posts, with their rating as stars.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query).columns([
        text("title", "Title", |p: &Post| p.title.clone()),
        custom("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(json!({ "max": 5 })),
    ])
}
```

A field works the same way, in a form:

<!-- go -->
```go fragment
larakit.CustomField("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
```
<!-- /go -->
<!-- rust -->
```rust fragment
custom_field("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(json!({ "max": 5 })),
```
<!-- /rust -->

The settings you pass reach the plugin's component as `props`: here, how many stars there are.

After a restart, and with the Vite dev server running, the posts list shows each rating as ★★★★☆, the dashboard has
an "Average rating" widget, the menu has a "Ratings" page at `/admin/stars/ratings`, the topbar has a star button
that opens it, and a table without rows shows a star above its text.

A plugin's components draw only in a panel that has the plugin. A plugin that runs on the server but isn't passed to
`larakit({ plugins })` shows a note on its page, and the browser's console says what to do.

### Update a plugin

```bash
npx larakit plugin update stars
```

This fetches the newest version (or the one `--version` names), copies its `ui` again where it changed, and prints
the old and new version. Without an id, it updates every plugin that has a `ui`. A copy you changed by hand is kept,
with a warning; `--force` copies the new version over it.

The copy in `resources/js/larakit/plugins` is part of your app: commit it. Change the plugin itself rather than the
copy, since an update replaces it.

### Check the plugins

```bash
npx larakit doctor
```

For each plugin with a `ui`, the doctor says one of these:

| The doctor says | What to do |
|---|---|
| The ui of the plugin is copied and imported. | Nothing |
| The plugin Stars has no copy of its ui at `resources/js/larakit/plugins/stars` | `npx larakit plugin update stars` |
| `…/stars/larakit.json` is not the plugin Stars's | `npx larakit plugin update stars --force` |
| The copy of the plugin Stars's ui at `…` is version 0.0.9, the plugin is 0.1.0 | `npx larakit plugin update stars` |
| No file in resources/js imports `./larakit/plugins/stars` | Import it in `app.tsx` and pass it to `larakit({ plugins })` |

The doctor compares the version in the copied `larakit.json` with the plugin's. It can't see a copy changed by hand,
or a `ui` changed without a new version.

## What a plugin is

A plugin is one directory, usually its own git repository:

<!-- go -->
```text
larakit-stars/
├── larakit.json     the manifest: its id, version and the names of its components
├── go.mod
├── stars.go         the server part: widgets, pages, looks and routes
├── stars_test.go
└── ui/              the browser part, which applications copy
    ├── index.tsx
    └── stars.css
```
<!-- /go -->
<!-- rust -->
```text
larakit-stars/
├── larakit.json     the manifest: its id, version and the names of its components
├── Cargo.toml
├── src/lib.rs       the server part and its test: widgets, pages, looks and routes
└── ui/              the browser part, which applications copy
    ├── index.tsx
    └── stars.css
```
<!-- /rust -->

A plugin may serve both editions from the same directory, with the server part written twice and one `ui` folder.
Nothing goes to npm: the application's Vite builds the copied `ui` with the rest of its frontend, with TypeScript,
hot reloading and server-side rendering.

A plugin is ordinary code. On the server it can do whatever your application can, and in the browser whatever the
visitor can. Add only plugins you trust. The `permissions` in its manifest tell people what it does; they don't
limit it.

## Make a plugin

```bash
npx larakit plugin new acme-rating
```

This creates the directory `larakit-acme-rating` with a working example of each kind: a column and a field
`acme-rating/color`, a widget, a page and a route. The id is lowercase letters, digits and dashes, and starts with
a letter.

<!-- go -->
| Option | What it does |
|---|---|
| `--module github.com/you/larakit-acme-rating` | The module path. The default is `example.com/larakit-<id>` |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |

| File | What it is |
|---|---|
| `larakit.json` | The manifest |
| `ui/index.tsx`, `ui/acme-rating.css` | The browser part |
| `package.json`, `tsconfig.json` | TypeScript and `@larakit/react`, only so that `plugin test` can check the types of `ui` |
| `go.mod`, `plugin.go`, `plugin_test.go` | The server part. The package is `lk` and the id without dashes: `lkacmerating` |
| `README.md` | How to add the plugin to a panel |

Then, in the new directory:

```bash
go mod tidy
npm install
npx larakit plugin test
```
<!-- /go -->
<!-- rust -->
| Option | What it does |
|---|---|
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |

| File | What it is |
|---|---|
| `larakit.json` | The manifest |
| `ui/index.tsx`, `ui/acme-rating.css` | The browser part |
| `package.json`, `tsconfig.json` | TypeScript and `@larakit/react`, only so that `plugin test` can check the types of `ui` |
| `Cargo.toml`, `src/lib.rs` | The server part, the crate `larakit_acme_rating`, with its test |
| `README.md` | How to add the plugin to a panel |

Then, in the new directory:

```bash
npm install
npx larakit plugin test
```
<!-- /rust -->

To try it in an application while you write it, add it from its folder:

```bash
npx larakit plugin add ../larakit-acme-rating
```

After a change to its `ui`, run `npx larakit plugin update acme-rating` in the application to copy it again.

## The manifest

`larakit.json` describes the plugin, following [`protocol/plugin.schema.json`](../protocol/plugin.schema.json).
This is the one of Stars:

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
  "replaces": ["empty"],
  "permissions": ["Reads the ratings of posts"]
}
```

| Key | What it is |
|---|---|
| `id` | Lowercase letters, digits and dashes. The names of what the plugin brings start with it: `stars/stars`, `stars/average`, `stars/night` |
| `name`, `version` | Required text. Raise `version` with each release: the doctor compares it with the application's copy |
| `protocol` | `1` |
| `languages` | `go`, `rust` or both. An application of another language refuses the plugin |
| `ui` | The folder next to `larakit.json` with the browser part, such as `ui`. Needed for anything the plugin draws |
| `columns`, `fields`, `widgets`, `pages`, `bars` | The names of its components |
| `hooks` | The [render hooks](panel/hooks.md#render-hooks) it draws in, such as `topbar.after-search` |
| `replaces` | The [layout parts](panel/parts.md) it draws: any part but `brand` and `error` |
| `permissions` | Text for people, about what the plugin does |

The panel checks every plugin when the application starts. A manifest it can't read, a `ui` that isn't a folder
below `larakit.json`, another protocol, components or hooks without a `ui`, an unknown hook or part, or a page of the
server part that `pages` doesn't list stop the application with a message that says what is wrong. Several plugins
may replace the same part.

## The browser part

`ui/index.tsx` exports a function that returns `definePlugin({...})` from `@larakit/react`. Its names are those of
`larakit.json`: the column `stars` is `columns.stars`. This is the one of Stars, which draws a column, a field, a
widget, a page, a topbar button and the `empty` part:

```tsx
// The browser part of Larakit's example plugin. The application copies this folder to
// resources/js/larakit/plugins/stars, with the plugin's larakit.json beside it, and passes it to larakit() in
// resources/js/app.tsx:
//
//   import stars from './larakit/plugins/stars';
//   larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });
//
// The names are the ones in larakit.json: a column "stars" is used as stars/stars by the server.
import { useState } from 'react';
import {
  definePlugin, pluginApi, useLarakit,
  type EmptyProps, type PluginBarProps, type PluginColumnProps, type PluginFieldProps, type PluginPageProps,
  type PluginWidgetProps,
} from '@larakit/react';
import './stars.css';

const api = pluginApi('stars');

/** ★★★☆☆ for 3 of 5. */
const shown = (n: number, max: number) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
/** A whole number of stars between 0 and max. */
const count = (value: unknown, max: number) => Math.min(max, Math.max(0, Math.round(Number(value) || 0)));
const most = (props: Record<string, unknown>) => (typeof props.max === 'number' ? props.max : 5);

/** The cell of a stars/stars column: `.props({"max": 5})` on the column sets how many. */
function Column({ value, props }: PluginColumnProps) {
  const max = most(props), n = count(value, max);
  return <span className="stars" role="img" aria-label={`${n} / ${max}`}>{shown(n, max)}</span>;
}

/** The input of a stars/stars field. */
function Field({ id, value, onChange, invalid, describedBy, props }: PluginFieldProps) {
  const max = most(props), n = count(value, max);
  return (
    <div className="stars-field">
      <input id={id} className="stars" type="range" min={0} max={max} step={1} value={n} aria-invalid={invalid}
        aria-describedby={describedBy} aria-valuetext={`${n} / ${max}`} onChange={(e) => onChange(e.target.value)} />
      <output htmlFor={id} aria-hidden><span className="stars">{shown(n, max)}</span> {n} / {max}</output>
    </div>
  );
}

/** The average, as the stars/average widget and the page show it. */
function Average({ data }: PluginWidgetProps) {
  const max = Number(data.max) || 5, average = Number(data.average) || 0;
  return <p className="stars stars-big">{shown(count(average, max), max)} <span>{average.toFixed(1)}</span></p>;
}

/** /{panel}/stars/ratings, and /{panel}/stars/ratings/about below it. */
function Ratings({ data, path, href, reload }: PluginPageProps) {
  const [answer, setAnswer] = useState('');
  if (path === 'about') {
    return (
      <div className="surface stars-page">
        <button type="button" className="btn" onClick={() => api('/about').then((r) => setAnswer(`Plugin: ${(r as { name: string }).name}`), (e: Error) => setAnswer(e.message))}>Who am I?</button>
        <a href={href()}>Back</a>
        <p role="status">{answer}</p>
      </div>
    );
  }
  return (
    <div className="surface stars-page">
      <Average data={data} />
      <button type="button" className="btn" onClick={reload}>Reload</button>
      <button type="button" className="btn" onClick={() => api('/thanks', { method: 'POST', body: { stars: 5 } }).then((r) => setAnswer((r as { message: string }).message), (e: Error) => setAnswer(e.message))}>Say thanks</button>
      <a href={href('about')}>About</a>
      <p role="status">{answer}</p>
    </div>
  );
}

/** A button in the topbar that opens the page. */
function Bar({ place }: PluginBarProps) {
  const { path } = useLarakit();
  return <a className="tool stars-bar" data-place={place} href={`${path}/stars/ratings`} title="Ratings" aria-label="Ratings"><span aria-hidden>★</span></a>;
}

/** A table without rows: Larakit's text, under a star. */
function Empty(props: EmptyProps) {
  return <div className="stars-empty" data-plugin="stars"><span aria-hidden>☆</span><props.Default {...props} /></div>;
}

/** The plugin, for larakit({ plugins: [stars()] }). */
export default function stars() {
  return definePlugin({
    id: 'stars',
    columns: { stars: Column },
    fields: { stars: Field },
    widgets: { average: Average },
    pages: { ratings: Ratings },
    bars: { ratings: Bar },
    parts: { empty: Empty },
  });
}
```

The folder may import `react`, `@inertiajs/react`, `@larakit/react`, `@larakit/core` and its own files: an
application has nothing else for it. It may import its own CSS, which the application's Vite builds too. Scope the
rules below `.larakit`, so the application's other pages stay as they are:

```css
.larakit .stars { color: var(--lk-primary); letter-spacing: 0.1em; }
```

| Key of `definePlugin` | Each component gets | Type |
|---|---|---|
| `columns` | `value`, `row` and `props`, the settings the column passes. In tables and list widgets | `PluginColumnProps` |
| `fields` | `id`, `value`, `onChange(value)`, `invalid`, `describedBy` and `props`. Values are text. Larakit draws the label, helper and error | `PluginFieldProps` |
| `widgets` | `data`, what the widget's server part loaded | `PluginWidgetProps` |
| `pages` | `data`, `path`, `href(path)` and `reload()` (see [Pages](#pages)) | `PluginPageProps` |
| `bars` | `place`: `topbar`, or `side` when the panel has no topbar. The class `tool` makes it look like the other buttons there | `PluginBarProps` |
| `hooks` | `hook`, `screen` and, in the topbar, `place` (see [Render hooks](panel/hooks.md#components-from-a-plugin)) | `PluginHookProps` |
| `parts` | The part's own props and `Default` | the part's type, such as `EmptyProps` |

`pluginApi(id)` returns a function that asks one of the plugin's own [routes](#routes), such as
`api('/thanks', { method: 'POST', body: { stars: 5 } })`, with the CSRF token. It returns the answer's JSON, fails
with `status`, `message` and `errors`, and refuses a path that leaves the plugin's routes.

A bar, hook or part draws only when `larakit.json` lists it. When a plugin's component breaks, the page around it
stays: a part falls back to the drawing under it.

### Replace a part

A plugin draws a layout part when `replaces` in `larakit.json` lists it and `parts` in its `ui` gives a component,
as Stars does with `empty`. The component gets the same props as an application's own component for that part,
and `Default`, the drawing it replaces, so it can wrap it.

When several draw one part, the application comes first: an item's own component, then the panel's parts, then
`larakit({ parts })` in `app.tsx`, then the plugins, the later one in `larakit({ plugins })` above the earlier.
[Who draws a part](panel/parts.md#who-draws-a-part) has the details. `brand` and `error` are the application's alone.

## The server part

The server part reads `larakit.json` and brings the widgets, pages, looks and routes. This is the one of Stars,
without its look; the whole file is <!-- go -->[`plugins/stars/stars.go`](../plugins/stars/stars.go):<!-- /go --><!-- rust -->[`plugins/stars/src/lib.rs`](../plugins/stars/src/lib.rs):<!-- /rust -->

```go fragment
//go:embed larakit.json
var manifest []byte

// Plugin shows ratings as stars. average is what the widget and the page show.
func Plugin(average func(ctx context.Context) (float64, error)) *larakit.Plugin {
	data := func(ctx context.Context) (map[string]any, error) {
		n, err := average(ctx)
		return map[string]any{"average": n, "max": 5}, err
	}
	return &larakit.Plugin{
		Manifest: manifest,
		Dashboard: []*larakit.Widget{
			larakit.CustomWidget("stars/average", "stars-average", "Average rating", data),
		},
		Pages: []*larakit.Page{larakit.NewPage("ratings", "Ratings").Load(data).Icon("star")},
		Routes: func(route *routing.Router, prefix string) {
			route.Get(prefix+"/about", func(*web.Request) *web.Response { return web.JSON(map[string]string{"name": "Stars"}) })
			route.Post(prefix+"/thanks", func(*web.Request) *web.Response { return web.JSON(map[string]string{"message": "Thank you"}) })
		},
	}
}
```

```rust fragment
/// Shows ratings as stars. `average` is what the widget and the page show.
pub fn plugin<F>(average: impl Fn() -> F + Send + Sync + 'static) -> Plugin
where
    F: Future<Output = laravel::Result<f64>> + Send + 'static,
{
    let average = Arc::new(average);
    let data = move || {
        let average = average();
        async move { Ok(json!({ "average": average.await?, "max": 5 })) }
    };
    Plugin::new(include_str!("../larakit.json"))
        .widget(custom_widget("stars/average", "stars-average", "Average rating", data.clone()))
        .page(Page::new("ratings", "Ratings").load(data).icon("star"))
        .routes(|route, prefix| {
            route.get(&format!("{prefix}/about"), || async {
                Json(json!({ "name": "Stars" }))
            });
            route.post(&format!("{prefix}/thanks"), || async {
                Json(json!({ "message": "Thank you" }))
            });
        })
}
```

<!-- go -->
`//go:embed` reads `larakit.json` next to the code, so the manifest is in one place. `Plugin` is a struct: name the
fields you set.

| Field | What it holds |
|---|---|
| `Manifest` | The text of `larakit.json` |
| `Screens` | Screens, after the panel's own |
| `Dashboard` | Widgets, after the panel's own |
| `Pages` | Pages, in the menu after the screens |
| `Presets` | Looks, chosen as `id/name` |
| `Routes` | Requests of the plugin's own, below `prefix` |
| `Boot` | Anything else for the application, such as migrations or jobs |

`Check()` runs the panel's own checks on the plugin, with each of its looks: call it in a test.
<!-- /go -->
<!-- rust -->
`include_str!` reads `larakit.json` from the crate, so the manifest is in one place. `Plugin::new` takes it, and the
rest are methods:

| Method | What it adds |
|---|---|
| `.screen(resource)` | A screen, after the panel's own |
| `.widget(widget)` | A widget, after the panel's own |
| `.page(page)` | A page, in the menu after the screens |
| `.preset(name, preset)` | A look, chosen as `id/name` |
| `.routes(\|route, prefix\| ...)` | Requests of the plugin's own, below `prefix` |
| `.boot(\|app\| ...)` | Anything else for the application, such as migrations or jobs |

`.check()` runs the panel's own checks on the plugin, with each of its looks: call it in a test.
<!-- /rust -->

### Pages

A plugin's page has a name from `pages` in `larakit.json`, a label, and a load function, whose answer the browser
component gets as `data`. It lives at `{panel}/{plugin}/{page}`, such as `/admin/stars/ratings`, and the server draws
it too when server-side rendering is on.

What follows the page's address is the component's `path`: on `/admin/stars/ratings/about` it is `about`, still
encoded. `href('about')` makes such a link, `href()` links to the page itself, and `reload()` loads `data` again.

The page also takes an icon for the menu, a group heading, and a check of who may open it. Its permission is
`page.{plugin}/{page}`, such as `page.stars/ratings`; see [Permissions](permissions.md).

<!-- go -->
```go fragment
larakit.NewPage("ratings", "Ratings").Load(data).
	Icon("star").
	Group("Content").
	Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" })
```
<!-- /go -->
<!-- rust -->
```rust fragment
Page::new("ratings", "Ratings")
    .load(data)
    .icon("star")
    .group("Content")
    .allow(|request| larakit::user_id(request) == Some("1"))
```
<!-- /rust -->

A plugin's page is drawn by its `ui` alone: widgets, forms and components of the panel's own pages are not for it.
For a page of one application, see [Pages](panel/pages.md).

### Looks

A look has tokens for both modes, and for light and dark mode alone, as a [theme](panel/themes-and-layout.md#tokens)
has. Stars brings `night`:

<!-- go -->
```go fragment
Presets: map[string]larakit.Preset{
	"night": {
		Tokens: map[string]string{"primary": "#7c3aed", "radius": "1rem"},
		Dark:   map[string]string{"primary": "#a78bfa", "on-primary": "#1e1b4b", "bg": "#0b0a1a", "surface": "#17152b"},
	},
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.preset(
    "night",
    Preset {
        tokens: tokens(&[("primary", "#7c3aed"), ("radius", "1rem")]),
        dark: tokens(&[("primary", "#a78bfa"), ("on-primary", "#1e1b4b"), ("bg", "#0b0a1a")]),
        ..Preset::default()
    },
)
```

`tokens` there is a small function of the plugin that makes a `Tokens` map from pairs.
<!-- /rust -->

A panel chooses it by the plugin's id and its name:

<!-- go -->
```go fragment
Theme: larakit.Theme{Preset: "stars/night"},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.theme(Theme { preset: "stars/night".into(), ..Theme::default() })
```
<!-- /rust -->

### Routes

The plugin's own requests live below `prefix`, which is `{panel}/api/plugins/{id}`, such as
`/admin/api/plugins/stars`. Only people the panel lets in can reach them, and a request that changes something needs
the CSRF token, as every request of the panel does. `pluginApi` sends it.

While someone previews the panel as a role, the routes answer only `GET`. No permission of the panel covers a route,
so a route that needs one checks it itself:

<!-- go -->
```go fragment
Routes: func(route *routing.Router, prefix string) {
	route.Post(prefix+"/thanks", func(r *web.Request) *web.Response {
		if auth.ID(r) != "1" {
			return web.Abort(403)
		}
		return web.JSON(map[string]string{"message": "Thank you"})
	})
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.routes(|route, prefix| {
    route.post(&format!("{prefix}/thanks"), |request: Request| async move {
        if larakit::user_id(&request) != Some("1") {
            return Err(laravel::abort(403));
        }
        Ok(Json(json!({ "message": "Thank you" })))
    });
})
```
<!-- /rust -->

## Test a plugin

```bash
npx larakit plugin test
```

It runs in the plugin's directory, or takes one: `npx larakit plugin test ../larakit-stars`. It checks:

- the manifest,
- that `ui` imports only what an application has, has a default export, draws what the manifest lists, loads nothing
  from another site in its CSS, and has no type errors (after `npm install` in the plugin),
<!-- go -->
- `go vet` and `go test`, and that a test calls `Check()`.
<!-- /go -->
<!-- rust -->
- `cargo test`, and that a test calls `check()`.
<!-- /rust -->

`--skip go,rust` leaves a language out. The test runs the plugin's code, so test only code you trust.

The test that `plugin new` writes:

<!-- go -->
```go fragment
func TestPanelAcceptsPlugin(t *testing.T) {
	if err := Plugin().Check(); err != nil {
		t.Fatal(err)
	}
}
```
<!-- /go -->
<!-- rust -->
```rust fragment
#[cfg(test)]
mod tests {
    #[test]
    fn panel_accepts_plugin() {
        assert_eq!(super::plugin().check(), Ok(()));
    }
}
```
<!-- /rust -->

Test what the `ui` draws as you test any React code, for example with Vitest.

## Publish a plugin

Push the plugin's directory to a git repository. Nothing goes to npm.

<!-- go -->
Tag each release with its version, the same as `version` in `larakit.json`: `v0.1.0`. When the module is in a
folder of a larger repository, the tag starts with that folder: Stars lives in `plugins/stars` of Larakit's
repository, so its tags are `plugins/stars/v0.1.0`. Applications then add it by its module path:

```bash
npx larakit plugin add github.com/you/larakit-acme-rating --version v0.1.0
```
<!-- /go -->
<!-- rust -->
Tag each release with its version, the same as `version` in `larakit.json`. Applications add it from git:

```bash
npx larakit plugin add https://github.com/you/larakit-acme-rating --version v0.1.0
```

Publishing the crate on crates.io is optional. If you do, keep `ui/**` and `larakit.json` in `include` of
`Cargo.toml`, since applications copy the `ui` from the crate:

```toml
include = ["src/**", "ui/**", "larakit.json", "README.md"]
```
<!-- /rust -->

## The example plugin

<!-- go -->
[`plugins/stars`](../plugins/stars) is the plugin this page shows: a column, a field, a dashboard widget, a page with
a path below it, a topbar button, the `empty` part, a dark look and two routes. Its module is
`github.com/larakitdev/larakit/plugins/stars`, and the [demo](https://github.com/larakitdev/demo) rates its reviews
with it.
<!-- /go -->
<!-- rust -->
[`plugins/stars`](../plugins/stars) is the plugin this page shows: a column, a field, a dashboard widget, a page with
a path below it, a topbar button, the `empty` part, a dark look and two routes. Its crate is `larakit-stars`.
<!-- /rust -->
