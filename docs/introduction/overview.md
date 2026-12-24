---
title: Introduction
description: What Larakit is, how it works, and what it needs.
---

# Introduction

<!-- go -->
Larakit gives a [Laravel Go](https://laravel.com/go) application an admin panel. You describe its screens in Go: a
table of records, a form to change them, buttons that act on them and a dashboard. Larakit turns them into pages, and
your application's own React frontend draws them.
<!-- /go -->
<!-- rust -->
Larakit gives a [Laravel Rust](https://laravel.com/rust) application an admin panel. You describe its screens in
Rust: a table of records, a form to change them, buttons that act on them and a dashboard. Larakit turns them into
pages, and your application's own React frontend draws them.
<!-- /rust -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/dashboard-dark.png">
  <img alt="A Larakit dashboard with stats, a line chart, bars, columns and a doughnut" src="../images/dashboard.png">
</picture>

You can try it in the [live demo](https://demo.larakit.com) before you install anything.

> [!NOTE]
> Larakit is in beta. Until 1.0, a minor version may still change the API. The [changelog](../../CHANGELOG.md) says
> what changed.

## How it works

- **Code describes screens.** A screen is one model, such as `Post`. In the panel file you list its columns,
  filters, form fields and actions. There are no templates to write.
- **The server sends Inertia pages.** Each screen has its own address, such as `/admin/posts` or
  `/admin/posts/7/edit`. The panel answers it with an [Inertia](https://inertiajs.com) page: the name of a page
  component and the data to show.
- **Your frontend draws them.** The npm packages `@larakit/core` and `@larakit/react` hold the components. Your
  application's Vite build bundles them with the rest of its React code, so the panel is part of your app's
  frontend: it uses your Tailwind setup, can use your own components, and can be rendered on the server (SSR) like
  your other Inertia pages. See [The frontend](../styling/frontend.md).
- **The server decides.** Every rule runs on the server, for every request: who may enter, who may see a screen,
  which actions they may run, what a form accepts. The browser only hides what the server would refuse anyway.

The panel is added to your application like any other <!-- go -->package<!-- /go --><!-- rust -->service provider<!-- /rust -->. It adds its routes
under its own path, such as `/admin`, and uses your application's database, models, validation, session and sign-in.

## What's in the box

- **Tables** with search, sorting, filters, pages, columns people can hide, bulk actions, a view page and delete.
  On a phone each record becomes a card.
- **Forms** with text, numbers, selects with search, many-to-many, checkboxes, toggles, dates, file and image uploads,
  sections, tabs and grids. Your validation rules run on the server.
- **Actions** for one record, for many, or above the table, with a confirmation or a small form of their own.
- **Dashboards** with stats, charts, lists and a date filter.
- **A topbar** with global search (⌘K or Ctrl+K), a user menu, links and a bell for notifications.
- **Sign-in pages** of its own, with password reset and a profile page, or your application's own sign-in.
- **Themes**, light and dark mode, your own colors and CSS, a menu at the side or on top, and any part of the layout
  drawn by a component of your own.
- **Permissions** in code, by name, or as roles kept in the database.
- **Plugins** that add columns, fields, widgets, pages and themes.
- **Safe defaults:** CSRF, no framing, security headers on every answer, and a panel without an access rule refuses
  to start. See [Security](../advanced/security.md).

## What it needs

<!-- go -->
| | Version |
|---|---|
| Go | 1.27.4 or later (it fixes a crash in `net/http`, GO-2026-6859) |
| Laravel Go | go.laravel.com v0.5, and the `laravel` command that makes and runs an application |
| Node.js | 20.11 or later, for the `npx larakit` command and the app's Vite build |
| Databases | SQLite, PostgreSQL and MySQL |
<!-- /go -->
<!-- rust -->
| | Version |
|---|---|
| Rust | 1.99 or later |
| Laravel Rust | laravel-rust 0.5, and the `laravel` command that makes and runs an application |
| Node.js | 20.11 or later, for the `npx larakit` command and the app's Vite build |
| Databases | SQLite, PostgreSQL and MySQL |
<!-- /rust -->

The application needs the React frontend that `laravel new` makes: Inertia, React, Tailwind and Vite. Like any
Inertia app, it builds its frontend with `npm run build` before it goes to production. The server itself doesn't run
Node, unless you turn on server-side rendering.

## Next

Read these in order. Each one starts where the one before it ends:

1. [Installation](installation.md): make an application, add a panel, run it and sign in.
2. [Your first resource](../guides/first-resource.md): a table of blog posts, with a form, a filter and a button.
3. [A page of your own](../guides/custom-page.md): a page that your own React component draws, with data from the
   server.
4. [A dashboard](../guides/dashboard.md): numbers, a chart and the latest posts on the first page.
5. [Roles](../guides/roles.md): decide who may see and change what, on the Roles screen.

A project moves to a new Larakit version, such as from 0.4 to 0.5, with the [Upgrade guide](upgrading.md).
