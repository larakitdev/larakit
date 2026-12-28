---
title: Making a plugin
description: What a plugin is, and how to make, test and publish one.
---

# Making a plugin

A plugin brings server code and a `ui` folder to a panel.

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

`larakit.json` describes the plugin, following [`protocol/plugin.schema.json`](../../protocol/plugin.schema.json).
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
| `hooks` | The [render hooks](../styling/render-hooks.md#render-hooks) its React draws in, such as `topbar.after-search`. Not for [items from the server part](server-part.md#items-in-the-render-hooks), which need no `ui` |
| `replaces` | The [layout parts](../styling/layout-parts.md) it draws: any part but `brand` and `error` |
| `permissions` | Text for people, about what the plugin does |

The panel checks every plugin when the application starts. A manifest it can't read, a `ui` that isn't a folder
below `larakit.json`, another protocol, components or `hooks` without a `ui`, an unknown hook or part, or a page of the
server part that `pages` doesn't list stop the application with a message that says what is wrong. Several plugins
may replace the same part.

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
[`plugins/stars`](../../plugins/stars) is the plugin this page shows: a column, a field, a dashboard widget, a page with
a path below it, a topbar button, the `empty` part, a dark look and two routes. Its module is
`github.com/larakitdev/larakit/plugins/stars`, and the [demo](https://github.com/larakitdev/demo) rates its reviews
with it.
<!-- /go -->
<!-- rust -->
[`plugins/stars`](../../plugins/stars) is the plugin this page shows: a column, a field, a dashboard widget, a page with
a path below it, a topbar button, the `empty` part, a dark look and two routes. Its crate is `larakit-stars`.
<!-- /rust -->
