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
  <a href="https://demo.larakit.com"><img alt="Live-Demo ausprobieren" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="https://larakit.com/docs"><img alt="Dokumentation lesen" src="../../docs/images/docs-button.svg" height="52"></a>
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

Larakit gibt einer [Laravel-Go](https://laravel.com/go)- oder [Laravel-Rust](https://laravel.com/rust)-Anwendung ein Admin-Panel. Tabellen, Formulare, Aktionen und Dashboards beschreiben Sie im Servercode. Larakit sendet sie als Inertia-Seiten, und das React-Frontend Ihrer Anwendung zeichnet sie mit dem Paket `@larakit/react`, auch auf dem Server.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="Ein Larakit-Dashboard mit Kennzahlen, einem Liniendiagramm, Balken, Säulen und einem Ringdiagramm" src="../../docs/images/dashboard.png">
</picture>

Larakit ist vor 1.0, daher kann auch eine Minor-Version die API ändern. Das [Changelog](../../CHANGELOG.md) sagt, was sich geändert hat.

## Schnellstart

In einem neuen Laravel-Go- oder Laravel-Rust-Projekt:

```bash
npx larakit install
```

Der Befehl stellt drei Fragen (die Adresse des Panels, Rollen, der erste Admin), fügt das Panel und seine Seiten zum Frontend hinzu, baut die Anwendung und legt den ersten Admin an. Starten Sie die Anwendung und öffnen Sie `/admin`.

Sie kommen von Larakit 0.4? `npx larakit upgrade` bringt Ihre Anwendung auf 0.5 und listet auf, was von Hand zu tun bleibt.

## Mehr

Die [Dokumentation](https://larakit.com/docs) (auf Englisch) zeigt jede Seite einmal für Go und einmal für Rust: Installation, der erste Screen, Formulare, Aktionen, Dashboards, Rollen, Themes, Layout-Teile, Plugins und die Kommandozeile.

## Voraussetzungen

| | Version |
|---|---|
| Go | 1.27.4 oder neuer, go.laravel.com v0.2 |
| Rust | 1.99 oder neuer, laravel-rust 0.2 |
| Node.js | 20.11 oder neuer (Für das Frontend der Anwendung und den Befehl `larakit`) |
| Datenbanken | SQLite, PostgreSQL, MySQL |

## Lizenz

MIT. Siehe [LICENSE](../../LICENSE). Laravel ist eine Marke der Laravel Holdings Inc. Larakit ist ein unabhängiges Projekt, nicht von Laravel gemacht oder mit Laravel verbunden.
