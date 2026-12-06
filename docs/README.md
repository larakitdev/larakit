---
title: Larakit documentation
description: Admin panels for Laravel, described in your project's language.
---

# Larakit documentation

Larakit gives a Laravel app an admin panel. You describe tables, forms, actions and dashboards in code, the server
sends them as Inertia pages, and your app's own React frontend draws them with the `@larakit/react` package.

Try the [live demo](https://demo.larakit.com) to see what you are building.

## Getting started

- [Introduction](getting-started/introduction.md): what Larakit is, how it works and what it needs.
- [Installation](getting-started/installation.md): add a panel to a project with one command, or by hand.
- [Your first screen](getting-started/first-screen.md): a table of posts with search, a filter, a form, an action and a dashboard.
- [Upgrading from 0.4](getting-started/upgrading.md): move a project to 0.5 with `npx larakit@latest upgrade`.

## The panel

- [Configuration](panel/configuration.md): name, address, access, logo, the user menu, links and notifications.
- [Signing in](panel/sign-in.md): the panel's own sign-in, password reset and profile pages, or your app's sign-in.
- [Navigation](panel/navigation.md): groups, icons, badges and the order of the menu.
- [The frontend](panel/frontend.md): how the app draws the panel, the files Larakit adds, Vite, SSR and builds.
- [Layout parts](panel/parts.md): the 24 parts of the layout, and drawing any of them with a component of your own.
- [Topbar & render hooks](panel/hooks.md): links and actions in the topbar, and the 22 render hooks.
- [Themes and layout](panel/themes-and-layout.md): colors, fonts, dark mode, your own CSS, where the menu sits and forms open.
- [Localization](panel/localization.md): 64 languages, right to left, and your own texts.
- [Multi-tenancy](panel/tenancy.md): switch between teams or workspaces, each with its own records and roles.
- [Pages](panel/pages.md): pages of your own in the menu, and pages for each record.

## Resources

- [Resources](resources/overview.md): one screen for one model, and what it allows.
- [Tables](resources/tables.md): sorting, search, tabs, grouping, reordering, CSV export and import, and empty states.
- [Columns](resources/columns.md): every kind of column, icons, inline editing, summaries and formatting.
- [Filters](resources/filters.md): selects, dates, yes/no, deferred filters, layouts and filters of your own.
- [Forms](resources/forms.md): sections, tabs, grids, callouts, wizards and rules that run on the server.
- [Fields](resources/fields.md): every kind of field and its options.
- [Selects and relations](resources/selects-and-relations.md): choices, searching, many-to-many and "create new".
- [File uploads](resources/uploads.md): files and pictures, where they are kept and how big they may be.
- [Actions](resources/actions.md): buttons for one record, for many, or above the table, with modals and slide-overs.
- [Infolists](resources/infolists.md): read-only record views with formatted entries and layouts.
- [Relation managers](resources/relation-managers.md): a record's related records, on the record's own page.
- [Data screens](resources/data-screens.md): tables of rows that don't come from a model.

## More

- [Dashboards](dashboards.md): stats, charts, lists, widget filters, the date filter and widgets of your own.
- [Permissions](permissions.md): who may see and change what, in code or with roles in the database.
- [Plugins](plugins.md): add a plugin, or make one with server code and a `ui` folder.
- [Large tables](performance.md): keep a table of a million records fast.
- [Security](security.md): what Larakit does for you, and what is left to you.
- [The command line](cli.md): every `npx larakit` command.
- [The protocol](../protocol/README.md): the Inertia pages and JSON the server sends, for plugins and new languages.
