<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img alt="Larakit" src="docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Admin panels for Laravel.</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="Try the live demo" src="docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="https://larakit.com/docs"><img alt="Read the docs" src="docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">

**English** · [Türkçe](docs/readme/README.tr.md) · [Español](docs/readme/README.es.md) · [Deutsch](docs/readme/README.de.md) · [Français](docs/readme/README.fr.md) · [日本語](docs/readme/README.ja.md) · [简体中文](docs/readme/README.zh-CN.md)

</p>

Describe your screens in your project's language: tables, forms, actions, infolists, and dashboards. Larakit draws them
with `@larakit/react` as Inertia pages in your application's own React frontend, drawn on the server too.
Every language speaks one JSON protocol, so each gets the same UI, the same themes, and the same plugins.
Today that is [Laravel Go](https://laravel.com/go) and [Laravel Rust](https://laravel.com/rust).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img alt="A Larakit dashboard with stats, a line chart, bars, columns and a doughnut" src="docs/images/dashboard.png">
</picture>

Larakit is before 1.0, so a minor version may still change the API. The [changelog](CHANGELOG.md) says what
changed.

## Quickstart

### 1. Install Larakit

In a Laravel Go or Laravel Rust project:

```bash
npx larakit install
```

It detects your project's language, sets up the panel at `/admin`, optionally adds database-backed roles and a user
menu, shows every file it will touch, and asks before writing. See the
[installation guide](docs/getting-started/installation.md).

Add who signs in, and check the setup:

```bash
npx larakit make user
npx larakit doctor
```

### 2. Scaffold resources, pages, and widgets

```bash
npx larakit make resource Post
npx larakit make page Settings
npx larakit make widget Overview
```

Each command generates a starter file in `admin/` (Go) or `src/admin/` (Rust) ready to register in your panel.
Follow [your first screen](docs/getting-started/first-screen.md) for a step-by-step walkthrough.

### 3. Extend natively with zero JavaScript

Add styled topbar links (`Link`), server-backed `TopbarActions`, and declarative `RenderHook` items across 22 shell
and screen slots directly from Go or Rust — no JS files and no core component overrides needed:

```go
panel := &larakit.Panel{
	Name:   "Admin",
	Path:   "/admin",
	Access: func(r *web.Request) bool { return auth.Check(r) },
	Links: []larakit.Link{
		{
			Label: "Docs", Href: "https://larakit.com", Icon: "book",
			Color: "indigo", Variant: "soft", Size: "sm",
			Badge: "v1", BadgeColor: "success",
		},
	},
	TopbarActions: []action.Action[larakit.None]{
		larakit.HeaderAction("sync", "Sync", func(ctx context.Context) (string, error) {
			return "Synced.", nil
		}).Icon("refresh").Color("primary").Soft().Size("sm"),
	},
}
panel.RenderHook("content.start",
	larakit.HookBanner("Maintenance").
		Description("Read-only mode starts at 02:00 UTC.").
		Icon("warning").Color("warning"),
)
```

```rust
let panel = Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .links([
        Link::new("Docs", "https://larakit.com")
            .icon("book").color("indigo").soft().size("sm")
            .badge("v1").badge_color("success"),
    ])
    .topbar_action(
        Action::new("sync", "Sync", |_: ()| async { Ok("Synced.".to_owned()) })
            .icon("refresh").color("primary").soft().size("sm"),
    )
    .render_hook(
        "content.start",
        HookItem::banner("Maintenance")
            .description("Read-only mode starts at 02:00 UTC.")
            .icon("warning").color("warning"),
    );
```

See [Topbar & Render Hooks](docs/panel/hooks.md) for all 22 hook slots, permissions, and plugin hooks.

## What's inside

- **Button & Action System:** 12 semantic colors × 5 variants (`solid`, `soft`, `outline`, `ghost`, `link`), 4 sizes,
  `IconOnly`, `ToggleButtons`, row/bulk/header/page/topbar/hook [actions](docs/resources/actions.md), `Confirm`,
  `Ask` forms, `SlideOver` drawers, and customizable modal widths and labels.
- **Forms & 20+ Fields:** `RichEditor`, `MarkdownEditor`, `CodeEditor`, `TagsInput`, `KeyValue`, `Repeater`, `Slider`,
  `OneTimeCode`, `FileUpload`, and searchable relation selects with "create new", arranged in `Section`, `Tabs`, `Grid`,
  `Fieldset`, `Callout`, and multi-step `Wizard` layouts — all validated on the server. See
  [Forms](docs/resources/forms.md) and [Fields](docs/resources/fields.md).
- **Tables & Data Screens:** Search, sorting, [table tabs](docs/resources/tables.md) with live `tabCounts`, column
  summaries (`sum`, `avg`, `min`, `max`, `count`), inline cell editing, row grouping, drag-and-drop reordering, CSV
  export & import, deferred/above/modal filters, and non-model [Data screens](docs/resources/data-screens.md) backed by
  Go slices or Rust structs.
- **Infolists & Relation Managers:** Dedicated read-only record views ([Infolists](docs/resources/infolists.md)) with
  11 entry types and nested `HasMany` [Relation managers](docs/resources/relation-managers.md) with full child CRUD.
- **Dashboards & Charts:** Stats, List widgets, Bar, Line, Column, Doughnut, Pie, and Area charts (single &
  multi-series), global date filter, and per-widget filters with `DeferFilters`. See [Dashboards](docs/dashboards.md).
- **Multi-Tenancy & RBAC:** Request-scoped [multi-tenancy](docs/panel/tenancy.md) with workspace switcher and
  session-kept tenant isolation, server-enforced `Can` callbacks or DB-backed `Roles`, and an opt-in
  [Roles screen](docs/permissions.md#built-in-roles-screen) (`#/roles`).
- **Progressive Customization:**
  - **22 Render Hooks:** Zero-JS server `RenderHook` items (`HookButton`, `HookAction`, `HookBadge`, `HookBanner`,
    `HookText`) or a plugin's `hooks` in its `ui` folder.
  - **22 UI Slot Overrides:** Scaffold local `.tsx` parts without forking Larakit via `npx larakit ui publish`.
  - **33 shadcn-style CSS Tokens & 8 Presets:** Dark mode (`system`/`light`/`dark`) and editable `@layer` CSS via
    `npx larakit theme publish`. See [Themes and layout](docs/panel/themes-and-layout.md).
  - **64 Built-in Languages:** Automatic RTL (`ar`, `ckb`, `fa`, `he`, `ur`) and Laravel-style JSON overrides via
    `npx larakit lang publish`. See [Localization](docs/panel/localization.md).
- **Safe by default:** CSRF protection, strict Content Security Policy, optimistic edit locking, and panels that refuse
  to start without an `Access` rule. See [Security](docs/security.md).

## AI-Ready Skills

Larakit keeps every Go, Rust, CLI, and protocol API AI-discoverable with **10 bundled agent skills**:

```bash
# Inspect all bundled skills
npx larakit skills list

# Install to .agents/skills (Codex / Antigravity, default)
npx larakit skills install

# Or target Claude Code (.claude/skills), Cursor (.cursor/skills), or all at once
npx larakit skills install --target claude
npx larakit skills install --target cursor
npx larakit skills install --target all
```

| Skill | What it covers |
|---|---|
| `larakit` | Master overview and router across Go & Rust panel APIs |
| `larakit-buttons` | 12-color × 5-variant button system, `ToggleButtons`, topbar & hook placement |
| `larakit-hooks-and-overrides` | 22 render hooks, `Link`/`TopbarActions`, CSS tokens, locales, and 22 UI slot overrides |
| `larakit-resources-and-tables` | Resources, `DataScreen`, columns, tabs, summaries, inline edits, grouping, CSV import/export |
| `larakit-forms-and-fields` | 20+ form fields, `Callout`, `Wizard`, conditional visibility, and server validation |
| `larakit-actions-and-modals` | Row, bulk, header, page, topbar & hook actions, `Ask` forms, `SlideOver` drawers |
| `larakit-infolists-and-relations` | Standalone `Infolist` views and `HasMany` relation managers |
| `larakit-dashboards-and-widgets` | Dashboards, custom `Page` / `PageForm` / `RecordPage`, charts, and widget filters |
| `larakit-auth-roles-and-tenancy` | `Access`, sign-in pages (`Auth`), `User`/`Visitor`, `Can` vs `Roles`, `RolesScreen`, and multi-tenancy |
| `larakit-plugins-and-cli` | `npx larakit` CLI, `larakit.json` schema, plugin JS `api`, and browser testing |

See [The command line](docs/cli.md) and [Plugins](docs/plugins.md) for details.

## Requirements

| | Version |
|---|---|
| Go | 1.27.4 or later, with go.laravel.com v0.2 |
| Rust | 1.99 or later, with laravel-rust 0.2 |
| Databases | SQLite, PostgreSQL, and MySQL |
| The `larakit` command | Node.js 20.11 or later, only on your machine |

## Contributing

Larakit is made in this repository: `go` and `rust` hold the packages, `ui` the `@larakit/core` and `@larakit/react` packages, `cli` the `larakit`
command, `skills` the bundled agent skills, and `protocol` the JSON protocol with the tests every language must pass.
[larakit-go](https://github.com/larakitdev/larakit-go) and [larakit-rust](https://github.com/larakitdev/larakit-rust)
are read-only copies. Issues and pull requests are welcome; for a larger change, please open an issue first.

Please report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## License

MIT. See [LICENSE](LICENSE). Laravel is a trademark of Laravel Holdings Inc. Larakit is an independent project, not
made by or affiliated with Laravel.
