---
title: Introduction
description: What Larakit is, how it works, and what it needs.
---

# Introduction

Larakit gives a Laravel application an admin panel. You describe screens in code: a table of records, a form to
change them, buttons that act on them and a dashboard. Larakit serves them with a React UI that is built into the
package. Today it works with [Laravel Go](https://laravel.com/go) and [Laravel Rust](https://laravel.com/rust).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/dashboard-dark.png">
  <img alt="A Larakit dashboard with stats, a line chart, bars, columns and a doughnut" src="../images/dashboard.png">
</picture>

> [!NOTE]
> Larakit is in beta. Until 1.0, a minor version may still change the API. The [changelog](../../CHANGELOG.md) says
> what changed.

## How it works

- **Code describes screens.** A screen is one model, such as `Post`. You list its columns, filters, form fields and
  actions in <!-- go -->Go<!-- /go --><!-- rust -->Rust<!-- /rust -->. There are no templates to write.
- **One JSON protocol.** The panel tells the browser what to show as JSON, and the browser sends the changes back.
  The [protocol](../../protocol/README.md) is the same for every language, and shared tests check that Go and Rust
  answer the same way.
- **The UI is built in.** The React UI comes inside the <!-- go -->Go module<!-- /go --><!-- rust -->Rust crate<!-- /rust -->. Your project needs no Node, no
  `npm install` and no build step. The browser loads the panel from your own server.
- **The same UI in every language.** Because Go and Rust speak the same protocol, they get the same tables, forms,
  themes and plugins. A plugin written once works in both.
- **The server decides.** Every rule runs on the server, for every request. The UI only hides what the server would
  refuse anyway.

A panel is a <!-- go -->Laravel package<!-- /go --><!-- rust -->service provider<!-- /rust -->. It adds its routes under its own path, such as
`/admin`, and uses your application's database, models, validation and sign-in.

## What's in the box

- **Tables** with search, sorting, filters, pages, columns people can hide, bulk actions, a view page and delete.
  On a phone each record becomes a card.
- **Forms** with text, numbers, selects with search, many-to-many, checkboxes, toggles, dates, file and image uploads,
  sections, tabs and grids. Your validation rules run on the server.
- **Actions** for one record, for many, or above the table, with a confirmation or a small form of their own.
- **Dashboards** with stats, five kinds of charts, lists and a date filter.
- **A topbar** with global search (⌘K or Ctrl+K), a user menu, links and a bell for notifications.
- **Eight themes**, light and dark mode, your own colors and CSS, and a menu at the side or on top.
- **Permissions** in code, by name, or as roles kept in the database.
- **Plugins** that add columns, fields, widgets, pages and themes, for Go and Rust at once.
- **Safe defaults:** CSRF, a strict Content Security Policy, no framing, and a panel without an access rule refuses
  to start. See [Security](../security.md).

You can try all of it in the [live demo](https://demo.larakit.com).

## What it needs

<!-- go -->
| | Version |
|---|---|
| Go | 1.27.4 or later (it fixes a crash in `net/http`, GO-2026-6859), with go.laravel.com v0.2 |
| Databases | SQLite, PostgreSQL and MySQL, all tested |
| The `larakit` command | Node.js 20.11 or later, only on your machine, never in the project |
<!-- /go -->
<!-- rust -->
| | Version |
|---|---|
| Rust | 1.99 or later, with laravel-rust 0.2 |
| Databases | SQLite, PostgreSQL and MySQL, all tested |
| The `larakit` command | Node.js 20.11 or later, only on your machine, never in the project |
<!-- /rust -->

Node is only needed to run `npx larakit` on your own computer. Your server never runs it.

## Next

- [Installation](installation.md): add a panel to your project.
- [Your first screen](first-screen.md): build a list of blog posts, step by step.
