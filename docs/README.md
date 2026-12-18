---
title: Larakit documentation
description: Admin panels for Laravel, described in your project's language.
---

# Larakit documentation

Larakit gives a Laravel app an admin panel. You describe tables, forms, actions and dashboards in code, the server
sends them as Inertia pages, and your app's own React frontend draws them with the `@larakit/react` package.

Try the [live demo](https://demo.larakit.com) to see what you are building.

## Introduction

- [Overview](introduction/overview.md): what Larakit is, how it works and what it needs.
- [Installation](introduction/installation.md): make an application, add a panel with one command, run it and sign in.
  - [What install writes](introduction/what-install-writes.md): the panel and frontend files the command adds.
  - [Installing by hand](introduction/manual-installation.md): every step of the command, for a project it can't change.
- [Upgrade guide](introduction/upgrading.md): move a project to a new version with `npx larakit@latest upgrade`.

## Guides

- [Your first resource](guides/first-resource.md): the posts table and model, then a screen with a form, search, a filter and a button.
- [A page of your own](guides/custom-page.md): a page drawn by your own React component, with data from the server.
- [A dashboard](guides/dashboard.md): the number of posts, a chart and the latest posts, made with `npx larakit make widget`.
- [Roles](guides/roles.md): turn roles on, make a role on the Roles screen and give it to someone.

## Resources

- [Overview](resources/overview.md): one screen for one model, its names, icon, rules and every setting.
- [Listing records](resources/listing-records.md): which records the screen reaches, and what a row opens.
- [Creating records](resources/creating-records.md): the form for new records, and the Delete button.
- [Editing records](resources/editing-records.md): where forms open, two people editing one record, and ended sessions.
- [Viewing records](resources/viewing-records.md): a read-only page for each record.
- [A resource's own pages](resources/pages.md): draw its pages with your own component, and pages for each record.
- [Relation managers](resources/relation-managers.md): a record's related records, on the record's own page.
- [Global search](resources/global-search.md): the search box at the top of the panel.

## Tables

- [Overview](tables/overview.md): pages, tabs, hidden columns, row buttons, looks and every setting.
- [Sorting and searching](tables/sorting-and-searching.md): sorting, search and the table's address.
- [Columns](tables/columns/overview.md): every kind of column, its key and value, and the checks at start.
  - [Text](tables/columns/text.md): formats, text around the value, icons and alignment.
  - [Badge](tables/columns/badge.md): a color and a label for each value.
  - [Image](tables/columns/image.md): pictures and avatars.
  - [Editable](tables/columns/editable.md): switches, selects and text boxes in the table.
  - [Custom](tables/columns/custom.md): cells of your own and columns from plugins.
- [Filters](tables/filters/overview.md): defaults, where the filters show, and their addresses.
  - [Kinds of filters](tables/filters/kinds.md): selects, dates, yes/no, toggles and filters of your own.
- [Summaries](tables/summaries.md): sums, averages and counts below a column.
- [Grouping and reordering](tables/grouping.md): rows below headings, and rows people drag into order.
- [Import and export](tables/import-export.md): CSV files out of and into a table.

## Forms

- [Overview](forms/overview.md): a form, its input and its rules on the server.
- [Fields](forms/fields/overview.md): every kind of field, and the options of every field.
  - [Text input](forms/fields/text-input.md): text, numbers, emails, colors and passwords.
  - [Textarea and editors](forms/fields/textarea-and-editors.md): long text, rich text, Markdown and code.
  - [Checkboxes and radios](forms/fields/checkboxes-and-radios.md): checkboxes, toggles, radios and checkbox lists.
  - [Tags and key-value pairs](forms/fields/tags-and-key-value.md): lists of words, and keys with values.
  - [Repeater](forms/fields/repeater.md): a list of items with fields of their own.
  - [Slider and one-time code](forms/fields/slider-and-code.md): a number on a track, and a code in boxes.
  - [Dates and times](forms/fields/dates.md): date, time and date-time pickers.
  - [Hidden and custom fields](forms/fields/hidden-and-custom.md): hidden values and a plugin's fields.
- [Selects and relations](forms/selects/overview.md): choices, options and who gets them.
  - [Relationships](forms/selects/relations.md): belongs-to, many-to-many and "create new".
  - [Your own search](forms/selects/search.md): a select's options from search code of your own.
- [File uploads](forms/file-uploads.md): files and pictures, where they are kept and how big they may be.
- [Layout](forms/layout.md): sections, tabs, grids, callouts and wizards.
- [Conditional fields](forms/conditional-fields.md): fields that follow other fields, forms and people.
- [Validation](forms/validation.md): the server's errors under each field.

## Infolists

- [Overview](infolists/overview.md): read-only record views, and every setting of an infolist.
- [Entries](infolists/entries.md): every kind of entry, and how values are formatted.
- [Layout](infolists/layout.md): the grid, sections and tabs of an infolist.

## Actions

- [Overview](actions/overview.md): buttons for one record, who may run them, and Delete.
- [Modals and forms](actions/modals.md): questions, modals, slide-overs and forms with files.
- [Bulk actions](actions/bulk-actions.md): actions for the checked records.
- [Header actions](actions/header-actions.md): buttons above the table.

## Widgets

- [Overview](widgets/overview.md): a first dashboard, the kinds of widgets and their options.
- [Stats](widgets/stats.md): a row of numbers.
- [Charts](widgets/charts.md): bars, lines and slices.
- [Lists](widgets/lists.md): records of one model on the dashboard.
- [Filters](widgets/filters.md): widget filters and the date filter.
- [Your own widget](widgets/custom.md): widgets and dashboards drawn by your own component.

## Configuration

- [Panel](configuration/panel.md): name, address, access, every setting and the checks at start.
  - [User menu, links and notifications](configuration/user-menu.md): the topbar's user menu, links, logo and bell.
- [Signing in](configuration/sign-in.md): the panel's own sign-in, password reset and profile pages, or your app's sign-in.
- [Navigation](configuration/navigation.md): groups, icons, badges and the order of the menu.
- [Pages](configuration/pages.md): pages of your own in the menu, with widgets and buttons.
  - [A form on a page](configuration/page-forms.md): a page with a form, such as settings.
  - [Pages of your own](configuration/custom-pages.md): a page drawn by your own React component, and plugin pages.
- [Localization](configuration/localization.md): 64 languages, right to left, and your own texts.
- [Multi-tenancy](configuration/tenancy.md): switch between teams or workspaces, each with its own records and roles.

## Users

- [Permissions](users/permissions.md): who may enter, rules in code and permissions by name.
- [Roles](users/roles.md): roles in the database, the Roles screen, and giving roles.
- [Role preview](users/role-preview.md): see the panel as a role sees it.

## Styling

- [Themes and layout](styling/themes-and-layout.md): colors, fonts, dark mode, your own CSS, where the menu sits and forms open.
- [Layout parts](styling/layout-parts.md): the 24 parts of the layout, and drawing any of them with a component of your own.
- [Topbar and render hooks](styling/render-hooks.md): links and actions in the topbar, and the 22 render hooks.
- [The frontend](styling/frontend.md): how the app draws the panel, the files Larakit adds, and Vite.

## Advanced

- [Data screens](advanced/data-screens.md): tables of rows that don't come from a model.
- [Large tables](advanced/large-tables.md): keep a table of a million records fast.
- [Security](advanced/security.md): what Larakit does for you, and what is left to you.
- [The protocol](../protocol/README.md): the Inertia pages and JSON the server sends, for plugins and new languages.

## Plugins

- [Using plugins](plugins/using.md): add a plugin, use what it brings, update and check it.
- [Making a plugin](plugins/making.md): what a plugin is, its manifest, tests and publishing.
  - [The browser part](plugins/browser-part.md): the `ui` folder and what it draws.
  - [The server part](plugins/server-part.md): widgets, pages, looks and routes from server code.

## Command line

- [Overview](cli/overview.md): every `npx larakit` command at a glance.
- [install](cli/install.md): add a panel to a project.
- [upgrade](cli/upgrade.md): move a project to a new version.
- [roles](cli/roles.md): roles in the database, or permissions in code.
- [make](cli/make.md): starting resources, pages, widgets and users.
- [discover](cli/discover.md): the panel finds the resources, pages and widgets in its folders.
- [Project tools](cli/tools.md): doctor, lang, theme, ui, hooks and skills.
- [plugin](cli/plugin.md): add, update, start and check plugins.

## Deployment

- [Deployment](deployment/overview.md): production builds, versions, server-side rendering and compression.
