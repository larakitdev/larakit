<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Admin-Panels für Laravel.</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="Live-Demo testen" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="../../docs/README.md"><img alt="Dokumentation lesen" src="../../docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="../../LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">

[English](../../README.md) · [Türkçe](README.tr.md) · [Español](README.es.md) · **Deutsch** · [Français](README.fr.md) · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

</p>

Beschreiben Sie Ihre Ansichten in der Sprache Ihres Projekts: Tabellen, Formulare, Aktionen, Infolists und Dashboards.
Larakit liefert sie mit einer direkt ins Paket eingebetteten React-Oberfläche aus — Ihr Projekt benötigt weder Node
noch einen Build-Schritt. Jede Sprache spricht ein gemeinsames JSON-Protokoll, sodass alle dieselbe Oberfläche,
dieselben Themes und dieselben Plugins erhalten. Aktuell werden [Laravel Go](https://laravel.com/go) und
[Laravel Rust](https://laravel.com/rust) unterstützt.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="Ein Larakit-Dashboard mit Kennzahlen, Liniendiagramm, Balken, Säulen und Ringdiagramm" src="../../docs/images/dashboard.png">
</picture>

Larakit befindet sich vor Version 1.0, sodass Minor-Versionen die API noch ändern können. Das
[Changelog](../../CHANGELOG.md) dokumentiert alle Änderungen.

## Schnellstart

### 1. Larakit installieren

In einem Laravel-Go- oder Laravel-Rust-Projekt:

```bash
npx larakit install
```

Der Befehl erkennt die Projektsprache, richtet das Panel unter `/admin` ein, fügt optional datenbankgestützte Rollen
und ein Benutzermenü hinzu, listet jede betroffene Datei auf und fragt vor dem Schreiben nach. Details finden Sie in
der [Installationsanleitung](../../docs/getting-started/installation.md).

### 2. Ressourcen, Seiten und Widgets generieren

```bash
npx larakit make resource Post
npx larakit make page Settings
npx larakit make widget Overview
```

Jeder Befehl erzeugt eine Startdatei unter `admin/` (Go) oder `src/admin/` (Rust), die direkt im Panel registriert
werden kann. Eine Schritt-für-Schritt-Anleitung finden Sie unter
[Ihr erster Screen](../../docs/getting-started/first-screen.md).

### 3. Nativ erweitern — ganz ohne JavaScript

Fügen Sie gestaltete Topbar-Links (`Link`), serverseitige `TopbarActions` und deklarative `RenderHook`-Elemente an
22 Stellen im Panel direkt aus Go oder Rust hinzu — ohne JS-Dateien und ohne Kernkomponenten zu überschreiben:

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

Alle 22 Hook-Positionen, Berechtigungen und Plugin-Hooks finden Sie unter
[Topbar & Render Hooks](../../docs/panel/hooks.md).

## Funktionsumfang

- **Button- & Aktionssystem:** 12 semantische Farben × 5 Varianten (`solid`, `soft`, `outline`, `ghost`, `link`), 4
  Größen, `IconOnly`, `ToggleButtons`, Zeilen-, Sammel-, Header-, Seiten-, Topbar- und Hook-[Aktionen](../../docs/resources/actions.md),
  `Confirm`, `Ask`-Formulare, `SlideOver`-Drawer sowie anpassbare Modal-Breiten und -Beschriftungen.
- **Formulare & 20+ Feldtypen:** `RichEditor`, `MarkdownEditor`, `CodeEditor`, `TagsInput`, `KeyValue`, `Repeater`,
  `Slider`, `OneTimeCode`, `FileUpload` und durchsuchbare Relations-Selects mit „Neu erstellen“, strukturiert über
  `Section`, `Tabs`, `Grid`, `Fieldset`, `Callout` und mehrstufige `Wizard`-Layouts — vollständig auf dem Server
  validiert. Siehe [Formulare](../../docs/resources/forms.md) und [Felder](../../docs/resources/fields.md).
- **Tabellen & Data Screens:** Suche, Sortierung, [Tabellen-Tabs](../../docs/resources/tables.md) mit Live-`tabCounts`,
  Spaltenzusammenfassungen (`sum`, `avg`, `min`, `max`, `count`), Inline-Zellenbearbeitung, Zeilengruppierung,
  Drag-and-Drop-Sortierung, CSV-Export und -Import, verzögerte/obere/modale Filter sowie modellfreie
  [Data Screens](../../docs/resources/data-screens.md) auf Basis von Go-Slices oder Rust-Structs.
- **Infolists & Relation Managers:** Eigene schreibgeschützte Detailansichten
  ([Infolists](../../docs/resources/infolists.md)) mit 11 Eintragstypen und verschachtelte `HasMany`-
  [Relation Managers](../../docs/resources/relation-managers.md) mit vollständigem Child-CRUD.
- **Dashboards & Diagramme:** Stats, Listen-Widgets, Balken-, Linien-, Säulen-, Ring-, Kreis- und Flächendiagramme
  (Einzel- & Mehrfachserien), globaler Datumsfilter und Widget-Filter mit `DeferFilters`. Siehe
  [Dashboards](../../docs/dashboards.md).
- **Mandantenfähigkeit & RBAC:** Request-basierte [Multi-Tenancy](../../docs/panel/tenancy.md) mit Workspace-Wechsler
  und in der Session gehaltener Mandanten-Isolierung, serverseitige `Can`-Callbacks oder datenbankgestützte `Roles` sowie ein
  optionaler [Rollen-Screen](../../docs/permissions.md#built-in-roles-screen) (`#/roles`).
- **Stufenweise Anpassung:**
  - **22 Render Hooks:** Serverseitige `RenderHook`-Elemente ohne JS (`HookButton`, `HookAction`, `HookBadge`,
    `HookBanner`, `HookText`) oder Client-Plugins mit `api.hook(...)` über `npx larakit hooks publish`.
  - **22 UI-Slot-Overrides:** Lokale React-Wrapper ohne Forking über `npx larakit ui publish` erzeugen.
  - **33 CSS-Tokens im shadcn-Stil & 8 Presets:** Dark Mode (`system`/`light`/`dark`) und editierbares `@layer`-CSS
    über `npx larakit theme publish`. Siehe [Themes und Layout](../../docs/panel/themes-and-layout.md).
  - **64 integrierte Sprachen:** Automatische RTL-Unterstützung (`ar`, `ckb`, `fa`, `he`, `ur`) und Laravel-typische
    JSON-Überschreibungen über `npx larakit lang publish`. Siehe [Lokalisierung](../../docs/panel/localization.md).
- **Sicher by Default:** CSRF-Schutz, strikte Content Security Policy, optimistisches Locking bei Bearbeitungen und
  Panels, die ohne `Access`-Regel den Start verweigern. Siehe [Sicherheit](../../docs/security.md).

## KI-fähige Skills (AI-Ready Skills)

Larakit hält jede Go-, Rust-, CLI- und Protokoll-API durch **10 mitgelieferte Agent-Skills** direkt für KI-Assistenten
auffindbar:

```bash
# Alle enthaltenen Skills anzeigen
npx larakit skills list

# In .agents/skills installieren (Codex / Antigravity, Standard)
npx larakit skills install

# Oder gezielt für Claude Code (.claude/skills), Cursor (.cursor/skills) oder alle zugleich
npx larakit skills install --target claude
npx larakit skills install --target cursor
npx larakit skills install --target all
```

| Skill | Inhalt |
|---|---|
| `larakit` | Gesamtübersicht und Einstiegspunkt für die Go- & Rust-Panel-APIs |
| `larakit-buttons` | 12 Farben × 5 Varianten Button-System, `ToggleButtons`, Topbar- & Hook-Platzierung |
| `larakit-hooks-and-overrides` | 22 Render Hooks, `Link`/`TopbarActions`, CSS-Tokens, Sprachen & 22 UI-Slot-Overrides |
| `larakit-resources-and-tables` | Ressourcen, `DataScreen`, Spalten, Tabs, Zusammenfassungen, Inline-Edits, Gruppierung & CSV |
| `larakit-forms-and-fields` | 20+ Formularfelder, `Callout`, `Wizard`, bedingte Sichtbarkeit & Server-Validierung |
| `larakit-actions-and-modals` | Zeilen-, Sammel-, Header-, Seiten-, Topbar- & Hook-Aktionen, `Ask`-Formulare & `SlideOver` |
| `larakit-infolists-and-relations` | Eigenständige `Infolist`-Ansichten und `HasMany`-Relation-Manager |
| `larakit-dashboards-and-widgets` | Dashboards, eigene `Page` / `PageForm` / `RecordPage`, Diagramme & Widget-Filter |
| `larakit-auth-roles-and-tenancy` | `Access`, `User`/`Visitor`, `Can` vs. `Roles`, `RolesScreen` & Multi-Tenancy |
| `larakit-plugins-and-cli` | `npx larakit`-CLI, `larakit.json`-Schema, Plugin-JS-`api` & Browser-Tests |

Details finden Sie unter [Die Kommandozeile](../../docs/cli.md) und [Plugins](../../docs/plugins.md).

## Voraussetzungen

| | Version |
|---|---|
| Go | 1.27.4 oder neuer, mit go.laravel.com v0.2 |
| Rust | 1.99 oder neuer, mit laravel-rust 0.2 |
| Datenbanken | SQLite, PostgreSQL und MySQL |
| Der Befehl `larakit` | Node.js 20.11 oder neuer, nur auf Ihrem Entwicklungsrechner |

## Mitwirken

Larakit wird in diesem Repository entwickelt: `go` und `rust` enthalten die Pakete, `ui` die React-Oberfläche, `cli`
den Befehl `larakit`, `skills` die mitgelieferten Agent-Skills und `protocol` das JSON-Protokoll samt den Tests, die
jede Sprache bestehen muss. [larakit-go](https://github.com/larakitdev/larakit-go) und
[larakit-rust](https://github.com/larakitdev/larakit-rust) sind schreibgeschützte Spiegel. Issues und Pull Requests
sind willkommen; bei größeren Änderungen öffnen Sie bitte zuerst ein Issue.

Sicherheitsprobleme melden Sie bitte vertraulich wie in [SECURITY.md](../../SECURITY.md) beschrieben.

## Lizenz

MIT. Siehe [LICENSE](../../LICENSE). Laravel ist eine Marke von Laravel Holdings Inc. Larakit ist ein unabhängiges
Projekt, nicht von Laravel entwickelt und nicht mit Laravel verbunden.
