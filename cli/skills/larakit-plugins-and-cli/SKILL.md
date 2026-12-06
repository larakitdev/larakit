---
name: larakit-plugins-and-cli
description: Complete npx larakit CLI reference (install, roles, make, hooks, ui, theme, lang, skills, plugin new/test), larakit.json manifest schema, plugin JS api, Go/Rust plugin packaging, and CSP rules.
---

# Larakit Plugins & CLI Reference

## 1. Complete CLI Reference (`npx larakit ...`)

Runs locally with Node.js 20.11+ (`bunx larakit` and `pnpm dlx larakit` work identically). Production servers never need Node.

| Command | Purpose |
|---|---|
| `npx larakit install [--path /admin] [--roles \| --no-roles] [--super id,id] [--lang go\|rust] [--local path] [--yes] [--migrate \| --no-migrate] [--scaffold-only]` | Installs, registers and builds a Larakit panel for Laravel Go/Rust 0.2.x (`admin/admin.go` or `src/admin.rs`) |
| `npx larakit roles install [--super id,id] [--lang go\|rust] [--yes]` | Enables DB-backed roles in a generated panel file |
| `npx larakit roles remove [--lang go\|rust] [--yes]` | Disables DB-backed roles (keeps DB tables/rows) |
| `npx larakit make resource <Name>` | Scaffolds a Larakit `Resource` screen in Go or Rust |
| `npx larakit make page <Name>` | Scaffolds a custom `Page` and registers it in the standard Rust `src/admin.rs` panel builder |
| `npx larakit make widget <Name>` | Scaffolds a dashboard `Widget` in Go or Rust |
| `npx larakit make user [--name --email --password] [--lang go\|rust]` | Adds a user who signs in to a panel with `Auth`, through the app's `larakit:user` command (`go run .` / `cargo run --`) |
| `npx larakit doctor [--lang go\|rust]` | Runs the app's `larakit:doctor`: APP_KEY, database, tables, users, mail, session, `Can`/`Roles`, CSP in production; exit 1 on a problem |
| `npx larakit hooks list` | Lists all 22 canonical UI render hook slots |
| `npx larakit hooks publish [hook...]` | Scaffolds a plugin hook module wired to `api.hook(...)` |
| `npx larakit ui list` | Lists all 22 overridable UI component slots |
| `npx larakit ui publish [component...] [--all] [--dir panel-ui] [--lang go\|rust] [--force]` | Scaffolds a local `panel-ui/` override plugin wrapping or replacing core components |
| `npx larakit theme list` | Lists all 8 built-in presets and 33 `--lk-*` CSS tokens |
| `npx larakit theme publish [preset] [--out public/css/panel.css] [--force]` | Generates an editable shadcn-style CSS stylesheet seeded from a preset |
| `npx larakit lang list` | Lists all 64 built-in languages (`*` marks RTL) |
| `npx larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]` | Publishes editable `<locale>.json` translation overrides |
| `npx larakit skills list` | Lists bundled AI skills for Larakit |
| `npx larakit skills install` | Installs Larakit AI `SKILL.md` files into a project |
| `npx larakit plugin new <id> [--lang go,rust] [--module path] [--local path]` | Creates a standalone plugin in `larakit-<id>` |
| `npx larakit plugin test [directory] [--skip go,rust,browser]` | Validates `larakit.json`, JS bundle, headless browser accessibility/CSRF checks, and Go/Rust tests |

---

## 2. `larakit.json` Manifest Schema (`protocol/plugin.schema.json`)

```json
{
  "$schema": "https://raw.githubusercontent.com/larakitdev/larakit/main/protocol/plugin.schema.json",
  "id": "acme-rating",
  "name": "Acme Rating",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["go", "rust"],
  "script": "plugin.js",
  "style": "plugin.css",
  "columns": ["stars"],
  "fields": ["stars"],
  "widgets": ["average"],
  "pages": ["ratings"],
  "bars": ["quick-rate"],
  "hooks": ["topbar.end", "table.toolbar.end"],
  "replaces": ["badge"],
  "permissions": ["Reads and saves star ratings"]
}
```

- **Required:** `id` (`^[a-z0-9-]+$`), `name`, `version`, `protocol` (`1`), `languages` (`["go"]`, `["rust"]`, or both).
- **Rules:**
  - `script` is required if `columns`, `fields`, `widgets`, `pages`, `bars`, `hooks`, or `replaces` is non-empty.
  - `replaces` entries must be unique from the 22 valid parts; two installed plugins cannot replace the same part.
  - `hooks` entries must be unique from the 22 canonical render hook names.

---

## 3. Plugin Browser JS API (`api`)

Plugin scripts are plain ES modules using Larakit's embedded `React` (no bundler required):

```js
export default ({ version, React, column, field, widget, page, bar, hook, replace, api }) => {
  const h = React.createElement;

  // Custom table column ("acme-rating/stars")
  column('stars', ({ value, row, props }) => {
    return h('span', null, '★'.repeat(Number(value) || 0));
  });

  // Custom form field ("acme-rating/stars")
  field('stars', ({ id, value, onChange, invalid, describedBy, props }) => {
    return h('input', {
      id,
      value: value ?? '',
      'aria-invalid': invalid || undefined,
      'aria-describedby': describedBy,
      onChange: (e) => onChange(e.target.value),
    });
  });

  // Custom dashboard widget ("acme-rating/average")
  widget('average', ({ data }) => h('div', null, `Avg: ${data.avg ?? 0}`));

  // Custom plugin page ("acme-rating/ratings")
  page('ratings', ({ data, path, href, reload }) => {
    return h('button', { onClick: reload }, `Reload (${data.count ?? 0})`);
  });

  // Topbar / side-rail bar widget
  bar('quick-rate', ({ place }) => h('span', null, place));

  // Render hook (must be listed in manifest `hooks`)
  hook('topbar.end', ({ hook: slot, panel, screen, place }) => {
    return h('span', { className: 'text-xs' }, screen || 'dashboard');
  });

  // Slot replacement (must be listed in manifest `replaces`)
  replace('badge', ({ Default, ...props }) => h(Default, props));

  // Call plugin backend route at {panel}/api/plugins/{id}/summary
  // api('/summary', { method: 'GET' })
};
```

---

## 4. Go & Rust Plugin Packaging

### Go (`larakit.Plugin`)
```go
package acmerating

import (
	"embed"
	"io/fs"

	larakit "github.com/larakitdev/larakit-go"
)

//go:embed larakit.json
var manifest []byte

//go:embed assets
var assets embed.FS

func Plugin() *larakit.Plugin {
	files, err := fs.Sub(assets, "assets")
	if err != nil {
		panic(err)
	}
	return &larakit.Plugin{
		Manifest: manifest,
		Files:    files,
		// Optional: Screens, Dashboard, Pages, Presets, Routes, Boot
	}
}
```
Always test with `p.Check()` in `plugin_test.go`.

### Rust (`larakit::Plugin`)
```rust
use larakit::Plugin;

pub fn plugin() -> Plugin {
    Plugin::new(include_str!("../larakit.json"))
        .files(laravel::embed!("assets"))
    // Optional: .screen(...), .widget(...), .page(...), .preset(...), .routes(...), .boot(...)
}
```
Always test with `plugin().check().unwrap()`.

---

## 5. Content Security Policy (CSP) Rules

- **No default CSP (0.5):** Larakit sends no Content-Security-Policy unless the panel sets `Panel.CSP` (Go) / `.csp(policy)` (Rust); then every answer of the panel carries it. A policy the app's own middleware sets wins. The recommended policy for a built Vite + Inertia + SSR app (and a nonce policy that also works with Vite's dev server) is in `docs/security.md`.
- **Plugin assets:** Served locally from `/vendor/larakit-{id}/...` with gzip/brotli support, so a `'self'` policy allows them.
- **Stylesheet warning:** `npx larakit plugin test` warns if `style` loads external URLs (e.g. `https://...` fonts/imports), because a policy the app sets may block them; widen `font-src`/`style-src` for the host you need.
- `larakit:doctor` warns in production when the panel has no CSP of its own; it can't see one set by middleware or a proxy.
