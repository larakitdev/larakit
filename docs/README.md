---
title: Larakit documentation
description: Admin panels for Laravel, described in your project's language.
---

# Larakit documentation

Larakit gives a Laravel app an admin panel. You describe tables, forms, actions and dashboards in code, and Larakit
serves them with a polished React UI that is built into the package. Here every example shows Go first and Rust second;
[larakit.com/docs](https://larakit.com/docs) shows each language on its own.

Try the [live demo](https://demo.larakit.com) to see what you are building.

## Getting started

- [Introduction](getting-started/introduction.md): what Larakit is and how it works.
- [Installation](getting-started/installation.md): add a panel to a Laravel Go or Laravel Rust project.
- [Your first screen](getting-started/first-screen.md): a list of posts with search, a form and an action.

## The panel

- [Configuration](panel/configuration.md): name, address, access, sign-in, logo, tenancy and the signed-in user.
- [Navigation](panel/navigation.md): groups, icons, badges and the order of the menu.
- [Topbar & render hooks](panel/hooks.md): styled topbar links, `TopbarActions`, all 22 render hook slots and plugin `api.hook`.
- [Themes and layout](panel/themes-and-layout.md): colors, fonts, dark mode, a menu on top, where forms open, and CSS/component overrides.
- [Localization](panel/localization.md): all 64 built-in languages, RTL, vendor publishing and custom overrides.
- [Multi-tenancy](panel/tenancy.md): workspace switching, request-scoped tenants, and tenant-scoped queries and roles.
- [Custom pages](panel/pages.md): a page of your own inside the panel.

## Resources

- [Resources](resources/overview.md): one screen for one model, and what it allows.
- [Tables](resources/tables.md): sorting, search, tabs, grouping, reordering, CSV export/import and empty states.
- [Columns](resources/columns.md): every kind of column, icons, inline editing, summaries and formatting.
- [Filters](resources/filters.md): selects, dates, yes/no, deferred filters, layouts and filters of your own.
- [Forms](resources/forms.md): sections, tabs, grids, callouts, wizards and rules that run on the server.
- [Fields](resources/fields.md): every kind of field (`TagsInput`, `KeyValue`, `Repeater`, `Slider`, editors, OTP) and its options.
- [Selects and relations](resources/selects-and-relations.md): choices, icons, searching, many-to-many and "create new".
- [File uploads](resources/uploads.md): files and images, where they are kept and how big they may be.
- [Actions](resources/actions.md): buttons for one record, for many, or above the table, with modals and slide-overs.
- [Infolists](resources/infolists.md): dedicated read-only record views with formatted entries and layouts.
- [Relation managers](resources/relation-managers.md): nested child resource tables on a parent record.
- [Data screens](resources/data-screens.md): custom non-model tables backed by data of your own.

## More

- [Dashboards](dashboards.md): stats, charts, area/pie charts, widget filters, lists and the date filter.
- [Permissions](permissions.md): who may see and change what, roles in the database and the built-in roles screen.
- [Plugins](plugins.md): columns, fields, widgets, pages, themes, 22 render hooks and 22 replaceable UI parts.
- [Large tables](performance.md): keep a table of a million records fast.
- [Security](security.md): what Larakit does for you, and what is left to you.
- [The command line](cli.md): every `npx larakit` command (`install`, `roles`, `make`, `lang`, `theme`, `ui`, `hooks`, `skills`, `plugin`).
- [The protocol](../protocol/README.md): the JSON the UI speaks, for plugins and new languages.
