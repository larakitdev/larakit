# Larakit protocol

Every backend (Go, Rust) serves the same Inertia pages and JSON, which `@larakit/react` draws in the application's own
frontend. `{p}` is the panel path, such as `/admin`.

## Protocol 2: Inertia pages

The screens are Inertia pages at their own addresses, drawn by `@larakit/react` in the application's own frontend.
The application's Inertia middleware must be in the `web` group. The JSON schemas are the source of truth:

| Schema | What it describes |
|---|---|
| `pages.schema.json` | The Inertia page of a screen and its props: `larakit` (the panel), `screen`, `table`, `query`, `modal`, `errors`, and `flash.larakit` |
| `endpoints.schema.json` | The answers of the JSON endpoints that stay (below), by `$defs` |
| `panel.schema.json` | `GET {p}/api/panel`, and the parts both share: a screen (`$defs/resource`), fields, form groups, actions, links |

`@larakit/core`'s types are written from the schemas (`ui/packages/core/src/protocol.gen.ts`, `bun run types` in
`ui/`), and a test fails when they differ.

| Request | Answer |
|---|---|
| `GET {p}/{screen}?search&sort&tab&page&perPage&filter.{name}` | Page `larakit/Resource/Index`, `modal: null` |
| `GET {p}/{screen}/create` | The same page with `modal: {mode: "create"}`; 403 without the create permission |
| `GET {p}/{screen}/{id}/edit` | The same page with `modal: {mode: "edit", record}`, `record` as `GET {p}/api/{screen}/{id}` answers |
| `POST {p}/{screen}` | JSON body as for `POST {p}/api/{screen}`. 303 to the list (with the address's query) and `flash.larakit`, or back with `errors` |
| `PUT {p}/{screen}/{id}` | JSON body and `X-Larakit-Version` as for `PUT {p}/api/{screen}/{id}`. 303 to the list, back with `errors`, or, when someone else saved the record since, back with a `danger` flash and nothing written |
| `POST {p}/{screen}/{id}/actions/{action}` | 303 to the list with the action's message as `flash.larakit` |
| `POST {p}/preview` | JSON `{role}`: sees the panel as that role from now on, kept in the session for every page and JSON endpoint after it. `{role}`; 403 when the visitor may not see the Roles screen or lacks a permission of the role, 404 for an unknown role, and nothing changes. The kit then visits the dashboard |
| `DELETE {p}/preview` | Ends the preview: 204. The kit then visits the page again, with the visitor's own menu |
| `POST {p}/tenant` | JSON `{tenant}`: keeps the tenant in the session, for every page and JSON endpoint after it, and ends a role's preview. `{tenant}`, or 403 `{message}` for a tenant the visitor may not see; 404 without tenancy. The switcher then visits the page again |
| `POST {p}/mode` | JSON `{mode}`: `light` or `dark` keeps the visitor's choice in an encrypted `larakit_mode` cookie for a year, `system` takes it away. 204; 422 for any other mode. It asks for no permission and is allowed during a role's preview. See Theme below |

The rules of the JSON endpoints hold on these too: 403 before anything else for what the visitor may not do, a field
the form doesn't declare is never written, a record the visitor may not see is 404, and files go through
`uploads/{field}` first. A screen the visitor can't see is 403.

### Error pages

Inertia's client shows an answer that isn't a page in a modal over the page, so inside the panel an error is a page:

- **An Inertia visit inside the panel** (`X-Inertia`, any method: a visit, a partial reload, a form's POST or PUT)
  that ends in a 403, 404 or 5xx gets `larakit/Error` `{status}` (403, 404 or 500) with the panel's menu, whatever
  error page the application has. A 403 reads as a 404, so nobody learns what they may not open. The page's body is
  the layout part `error`, which the application can draw itself (`parts`).
- **A whole page inside the panel** (the address typed in, a reload, a form posted without Inertia) gets the
  application's own error page when its Inertia middleware has one (Go: `inertia.Middleware{ErrorPage}`, Rust:
  `inertia::Middleware::error_page`), and `larakit/Error` otherwise.
- **Outside the panel** Larakit draws nothing: the application's error page, or the framework's.
- **JSON** stays JSON (`{message}`), under `{p}/api/` and for any request that asks for JSON, and so does a 5xx in
  debug mode, where the framework's page (Inertia shows it in its modal) names the failure.
- **A request that doesn't change the page** (the kit's JSON requests: actions, inline edits, uploads, widgets)
  shows a failure as a message: a 5xx says `page.serverError` (with the server's own words in debug mode), and a
  419 asks for a new token once and tries again, then says `page.sessionExpired`. An Inertia visit that gets a 419
  (the CSRF check runs before the panel) does the same: it is sent once more with a new token, and then the page
  stays and says the session ended. A 401 says `page.signedOut`.

See `conformance/errors.json`.

### Headers

Every answer of the panel, whatever drew it (a page, the JSON API, the sign-in pages, a redirect, `larakit/Error`,
the application's or the framework's error page), carries `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: same-origin` and `X-Robots-Tag: noindex`, and `Cache-Control: no-store` under `{p}/api/`. The
panel's answers are those at `{p}`, under `{p}/` and at its own sign-in page, wherever that is. Larakit sends no
`Content-Security-Policy` of its own: the pages are drawn by the application's root view and Vite bundle, so the
policy is the application's. When the panel has one (Go `Panel.CSP`, Rust `.csp(...)`), every answer of the panel
carries it. A header the answer already has is kept, so a file's `sandbox` policy and one the application sets win.
See `conformance/headers.json`.

`larakit` is the same on every page: the layout (`name`, `logo`, `logoDark`, `icons`, `theme`, `layout`, `parts`),
who is signed in (`user`, `userMenu`, `profile`, `preview`, `tenancy`), the visitor's `mode`, the texts (`locale`, `dir`, `messages`),
`links`, `notifications`, `topbarActions`, `hooks`, `dates`, `plugins`, and `menu`. `protocol` is 2. `menu` lists, in order, the
dashboard (when the panel has one), the screens the visitor may see, then the pages of the panel and of its plugins:
`{name, label, icon, group, href}`, with `badge: true` when the screen has a number (`GET {p}/api/badges`) and
`globalSearch: true` when it is searched from the top of the panel. A screen's definition is only in `screen`, on its
own page. `larakit` and `screen` are once props (see `conformance/pages.json` below), and a partial reload of
`table` and `query` leaves them out.

`parts` names the application's components for parts of the layout, such as `{"brand": "parts/Brand"}` for `resources/js/larakit/components/parts/Brand.tsx`
(Go: `Panel.Parts`, Rust: `Panel::part`). The parts are `layoutPart` in `panel.schema.json`: `brand` and every part
a plugin can replace, `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`, `table`, `cell`, `badge`, `empty`,
`pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`, `dashboard`, `widget`, `stat`,
`toast` and `loading`, and `error`, the body of `larakit/Error`. A panel with any other part, or with a part that names no component or a component outside
`resources/js/larakit/components`, doesn't start.

### Plugins on the pages

A plugin is a Go module, a Rust crate or both, from one git repository: its `larakit.json`, routes, pages and
widgets, and a folder that `ui` in `larakit.json` names (usually `ui`) with the React code that draws it (TSX, CSS,
types, and an `index` whose default export is the plugin). Nothing goes to npm, and crates.io is optional: a git tag
is enough. The application keeps a copy of that folder at `resources/js/larakit/plugins/{id}`, with the plugin's
`larakit.json` beside it, and passes it to `larakit({ plugins: [stars()] })` in `app.tsx`; its Vite builds it with
the rest, with no Go or Rust at build time. Copying again brings a new version. `@larakit/react` exports
`definePlugin`, which takes `{id, columns, fields, widgets, pages, bars, hooks, parts}` keyed by the names in
`larakit.json` (a column `stars` is `columns.stars`, which a screen names `stars/stars`), and `pluginApi(id)`, which
asks the plugin's own routes. The copy imports only `react`, `@larakit/react`, `@larakit/core` and its own files.

`larakit.plugins` lists the panel's plugins: `{id, name, version, ui, replaces, bars, hooks}` (`PanelPlugin` in
`pages.schema.json`), `ui` saying whether it has browser code. A registered plugin draws only in a panel that lists
it, and only the bars, hooks and parts its `larakit.json` lists. A listed plugin with a `ui` that `app.tsx` doesn't
pass says so on its page and in the console.

A plugin's page is `larakit/Page` at `{p}/{plugin}/{page}` and below it, with the page's `Load` (Go) or `load` (Rust)
in `data` and what follows the page in the address, still encoded, in `rest` (`42` at `{p}/stars/ratings/42`). A
partial reload of `data` loads it again. The component gets `{data, path, href, reload}`.

A part of the layout is drawn by, from the top: an item's own component (`.component(...)`), which replaces all the
others; the server's `part(...)`; the application's `larakit({ parts })`; then the panel's plugins that list it in
`replaces`, the later one in `larakit({ plugins })` drawn above the earlier (the server's order doesn't count). Each
gets `Default`, which draws the one under it, down to Larakit's. A plugin's part that breaks shows the one under it.
`brand` and `error` are the application's alone. `conformance/parts.json` (`plugins`) has what the servers refuse.

`larakit:doctor` checks each plugin with a `ui`. It warns when `resources/js/larakit/plugins/{id}/larakit.json` is
missing or isn't the plugin's, and when its `version` differs from the installed module's or crate's: that copied
`larakit.json` is the copy's version stamp. It is a problem when no file under `resources/js`, outside the copies,
names `larakit/plugins/{id}` in quotes. It can't see a copy changed by hand, a `ui` changed without a new `version`,
or whether the import reaches `larakit({ plugins })`; the page says so when it doesn't. A `larakit.json` that names a
`script` or a `style` stops the application when it starts: a plugin draws with its `ui` folder.

The JSON endpoints under `{p}/api/` that stay next to the pages are small interactions, not visits: a select's
options and new options, uploads and files, global search, menu badges, notifications, inline cell edits, CSV
export and import, row, header and bulk actions, topbar and render hook actions, and the widgets of the dashboard and
of pages. The table below lists all of them.

## JSON endpoints

`GET {p}/api/panel` answers the panel's definition (`panel.schema.json`, `protocol` 1 there). The frontend asks it
for a new CSRF token after a 419; everything it holds also comes with every page as the `larakit` prop.

| Request | Answer |
|---|---|
| `GET {p}` | The dashboard, an Inertia page drawn by the application's frontend, see `pages.schema.json` |
| `GET {p}/api/panel` | Panel definition, see `panel.schema.json` |
| `GET {p}/api/search?q=` | `{groups: [{screen, label, results: [{id, title, details}]}]}`, see Global search |
| `GET {p}/api/badges` | `{badges: {resource: number}}`, see Menu badges |
| `GET {p}/api/dashboard/{widget}?from&to&filter.{name}` | What a widget shows, see Dashboard |
| `GET {p}/api/{page}/widgets/{widget}` | What a widget of a page of the panel shows, see Pages of the panel |
| `POST {p}/api/{page}/actions/{action}` | 200 `{message}`, a button of a page of the panel, see Pages of the panel |
| `GET {p}/api/{resource}?page&perPage&search&sort&tab&group&groupDir&filter.{name}` | `{data: [{id, cells, can}], total, page, lastPage, summaries?, tabCounts?}`, see Tables |
| `GET {p}/api/{resource}/export?search&sort&tab&group&groupDir&filter.{name}` | CSV download (`text/csv; charset=utf-8`), see Tables |
| `POST {p}/api/{resource}/import` | `multipart/form-data` with CSV `file`. `200 {imported, skipped, errors}`, see Tables |
| `POST {p}/api/{resource}/reorder` | `{ids}`. `200 {message}`, see Tables |
| `GET {p}/api/{resource}/filters/{filter}` | `{options, more}`, as for Selects |
| `POST {p}/api/{resource}/bulk/{action}` | 200 `{message, done, skipped}`, see Tables |
| `GET {p}/api/{resource}/{id}` | `{id, version, values, cells, can, infolist?}`; `cells` are as a table row shows them; `infolist` holds entry values when `infolist` is set, see Infolists |
| `PATCH {p}/api/{resource}/{id}/cell` | `{column, value}`. `200 {id, cells}`, inline cell edit, see Tables |
| `GET {p}/api/{resource}/options/{field}` | `{options, more}`, see Selects |
| `POST {p}/api/{resource}/options/{field}` | 201 `{option}`, see Selects |
| `GET {p}/api/{resource}/options/{repeater}/{field}` | `{options, more}`, a select in a repeater's row, see Selects |
| `POST {p}/api/{resource}/options/{repeater}/{field}` | 201 `{option}`, see Selects |
| `GET {p}/api/notifications` | `{data, unread}`, see Topbar |
| `POST {p}/api/notifications/read` | `{ids}` (at most 100) or `{all: true}`. Answers as above, or 422 |
| `POST {p}/api/notifications/unread` | `{ids}` (at most 100). Answers as above, or 422. 404 when the panel's `notifications.unread` is false |
| `POST {p}/api/notifications/delete` | `{ids}` (at most 100) or `{all: true}`. Answers as above, or 422. 404 when the panel's `notifications.delete` is false |
| `POST {p}/api/notifications/act` | `{id, action}`: runs the button named `action` of that notification. The server looks both up in the visitor's own list, and answers 404 when they aren't there, or when the panel's `notifications.act` is false. Then it marks the notification as read, unless the button has `keepUnread`. Answers as above, or 422 |
| `POST {p}/api/topbar/actions/{action}` | `200 {message?}`, a topbar action (permission `topbar.action.{name}`), see Topbar |
| `POST {p}/api/hooks/actions/{action}` | `200 {message?}`, a render hook action (permission `hook.action.{name}`), see Render hooks |
| `GET {p}/api/roles` | `{roles: [{id, name, label, permissions, users?}], permissions: [{name, label, group}], canManage?}`, see Roles & Permissions screen |
| `POST {p}/api/roles` | `{name, label, permissions}`. `201 {id}`, see Roles & Permissions screen |
| `PUT {p}/api/roles/{id}` | `{name?, label, permissions}`. `200 {id}`, see Roles & Permissions screen |
| `DELETE {p}/api/roles/{id}` | `200 {message}`, see Roles & Permissions screen |
| `POST {p}/api/{resource}` | 201 `{id}` |
| `PUT {p}/api/{resource}/{id}` | 200 `{id}`, or 409 `{message, version, values}` |
| `POST {p}/api/{resource}/{id}/actions/{action}` | 200 `{message}`, see Actions |
| `POST {p}/api/{resource}/actions/{action}` | 200 `{message}`, an action above the table, see Actions |
| `POST {p}/api/{resource}/uploads/{field}` | `multipart/form-data` with `file`. 201 `{value, name, size}`, see Files |
| `GET {p}/api/{resource}/files/{field}?path&record` | The stored file, see Files |
| `POST {action}/uploads/{field}` | `multipart/form-data` with `file`. 201 `{value, name, size}`, a file of an action's form; `{action}` is any address an action runs at. See Files of an action's form |
| `GET {action}/files/{field}?path` | A file this visitor uploaded for that field at that `{action}`, see Files of an action's form |
| `GET {p}/api/{resource}/{id}/relations/{relation}?page&perPage&search&sort&tab&group&groupDir&filter.{name}` | `{data: [{id, cells, can}], total, page, lastPage, summaries?, tabCounts?}`, see Relation managers |
| `GET {p}/api/{resource}/{id}/relations/{relation}/export?search&sort&tab&group&groupDir&filter.{name}` | CSV download (`text/csv; charset=utf-8`), see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}/import` | `multipart/form-data` with CSV `file`. `200 {imported, skipped, errors}`, see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}/reorder` | `{ids}`. `200 {message}`, see Relation managers |
| `GET {p}/api/{resource}/{id}/relations/{relation}/filters/{filter}` | `{options, more}`, see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}/bulk/{action}` | `200 {message, done, skipped}`, see Relation managers |
| `GET {p}/api/{resource}/{id}/relations/{relation}/{childId}` | `{id, version, values, cells, can, infolist?}`, see Relation managers |
| `PATCH {p}/api/{resource}/{id}/relations/{relation}/{childId}/cell` | `{column, value}`. `200 {id, cells}`, see Relation managers |
| `GET {p}/api/{resource}/{id}/relations/{relation}/options/{field}` | `{options, more}`, see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}/options/{field}` | 201 `{option}`, see Relation managers |
| `GET {p}/api/{resource}/{id}/relations/{relation}/options/{repeater}/{field}` | `{options, more}`, see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}/options/{repeater}/{field}` | 201 `{option}`, see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}` | 201 `{id}`, see Relation managers |
| `PUT {p}/api/{resource}/{id}/relations/{relation}/{childId}` | 200 `{id}`, or 409 `{message, version, values}`, see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}/{childId}/actions/{action}` | 200 `{message}`, see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}/actions/{action}` | 200 `{message}`, see Relation managers |
| `POST {p}/api/{resource}/{id}/relations/{relation}/uploads/{field}` | `multipart/form-data` with `file`. 201 `{value, name, size}`, see Relation managers |
| `GET {p}/api/{resource}/{id}/relations/{relation}/files/{field}?path&record` | The stored file, see Relation managers |

Rules every backend must follow:

1. `id` is a string.
2. `sort` is a column key, with `-` in front for descending. A column that is not sortable answers 422. Records with the same
   value follow their key in the same direction, so an index on the column and the key serves the whole order.
3. `search` looks only at searchable columns and ignores case, on every database also for `Çç Ğğ Öö Şş Üü`.
   `I`, `ı`, `İ` and `i` count as one letter, because their case depends on the language.
4. Invalid input answers 422 `{message, errors: {field: [text]}}`. A field inside a list, such as a repeater's subfield (`items.1.sku`) or an item of a
   multiple select (`tags.0`), keeps its path as the key, and its texts name it by the field's `label`, not by the path
   ("The SKU field is required."), unless the application's own rules gave it a label. A value that a unique index of
   the table has already is such an error of its field, `form` when the visitor sees no field of the index, and `value`
   of a cell. NUL characters are taken out of the input and the query first.
5. Unauthorized answers 403. Hiding a button is never the check.
6. A field the form does not declare is never written.
7. Writes carry the `X-XSRF-TOKEN` header, read from the `XSRF-TOKEN` cookie.
8. `visibleWhen`, `requiredWhen` and `disabledWhen` run in the browser only. The server still validates everything.
   `hiddenOn` and `disabledOn` are the server's: it puts its own value in place of what was sent.
9. The number of queries for a page does not depend on the number of rows.
10. `version` is opaque text that changes when a form value that the visitor sees changes. `PUT` sends it
    back in `X-Larakit-Version`. Without it the answer is 428. If the record changed since, nothing
    is written and the answer is 409 with the current version and values.
11. The version check and the write happen in one transaction, on a locked row.
    Order of answers: 404, 403, 428, 422, 409.
12. When multi-tenancy is enabled, every panel request, pages included, is answered for the tenant chosen with
    `POST {p}/tenant` and kept in the session, or the first tenant. `POST {p}/tenant` answers 403 for a tenant the
    visitor doesn't belong to.

## Signing in again

`Access` decides who may enter. `Auth` (Go) or `.auth(...)` (Rust) says who signs people in: Larakit's own pages
(`larakit.Auth[User]()`, `larakit::auth::<User>()`, which `npx larakit install` sets up) or the application's own sign-in
page (`larakit.AppAuth("/login")`, `larakit::app_auth("/login")`). With either, a guest that `Access` refuses is sent
from the panel's pages to `{login}`, the sign-in page: a 302, or for an Inertia visit a 409 with `X-Inertia-Location`,
so the page loads in full. A `GET` keeps its URL in the session as `url.intended`, where the frameworks' own sign-in
(`auth.RedirectIntended`, `Redirect::intended`) and Larakit's go back to. The panel's requests under `{p}/api/` answer
401 `{message, login}`. Someone signed in whom `Access` refuses gets 403 (the sign-in page would only send them back),
and so does every refused visitor of a panel without `Auth`. See `conformance/signin.json`.

On 401, and when a request was sent to a page that is not JSON, the UI keeps an open form as it is and
asks the visitor to sign in again in another tab, with a link to `login`. On 419 it asks for a new token once and tries again, then says the session
ended (`page.sessionExpired`); Inertia visits do the same (see Error pages).
A form that has changes asks before it closes.

## Signing in

A panel with Larakit's own pages (`larakit.Auth[User]()`, `larakit::auth::<User>()`) has its own sign-in page, at
`{login}`, which is `{p}/login` unless the panel moves it. Guests are sent there as above. With the application's
sign-in (`AppAuth`, `app_auth`) none of the requests below are there, and the user menu's `Log out`, if the panel gives
the application's sign-out route (`.Logout("/logout")`, `.logout("/logout")`), posts to that route instead. A plugin can
turn passwords off (Go `Plugin.NoPassword`, Rust `Plugin::no_password`). The table says what then changes.

| Request | Answer |
|---|---|
| `GET {login}` | The Inertia page `larakit/Auth/Login`, its props `auth` (see `pages.schema.json`). A visitor who is signed in is sent to `{p}` |
| `GET {p}/forgot-password` | The Inertia page `larakit/Auth/ForgotPassword`. With passwords off, a 302 to `{login}` |
| `GET {p}/reset-password/{token}?email=` | The Inertia page `larakit/Auth/ResetPassword`, the page a reset link opens. With passwords off, a 302 to `{login}` |
| `POST {p}/api/auth/login` | `{email, password, remember}`. `200 {redirect}`: the intended URL, which the session then forgets, or `{p}`; 422 on `email` or `password`, 429 `{message, errors}` after 5 wrong tries a minute. 404 with passwords off |
| `POST {p}/api/auth/forgot` | `{email}`. `200 {message}`, the same whether or not the email has an account; 422, or 429. 404 with passwords off |
| `POST {p}/api/auth/reset` | `{email, token, password, password_confirmation}`. `200 {message, redirect}`, or 422 on `password` or `password_confirmation`. 404 with passwords off |
| `GET {p}/api/profile` | `{name, email}` of who is signed in, and `passwords: false` with passwords off (left out otherwise) |
| `POST {p}/api/profile` | `{name, email}`. `200 {message, name, email}`, or 422 on `name` or `email` |
| `POST {p}/api/profile/password` | `{current_password, password, password_confirmation}`. `200 {message}`, 422, or 429. 404 with passwords off |

An application that signs people in itself, such as in the callback of a provider, ends with
`larakit.FinishSignIn(r, "{p}", &user, remember)` or `larakit::finish_sign_in(request, "{p}", user, remember)`, with
passwords on or off. It signs the user in, runs the panel's `OnSignIn` / `on_sign_in`, and answers with a 302 to the
intended URL, which the session then forgets, or `{p}`. A failed hook signs them back out. A path without a panel, a
panel without Larakit's own pages and a user of another type are errors (500) that sign nobody in. The framework's own
login works as before, without the hook. See `conformance/signin.json`.

The `auth` prop of `larakit/Auth/Login` (not of the forgot password or reset password pages) has three optional
properties for what is drawn around the sign-in form (see Render hooks), each left out when empty. `pages.schema.json`
(`authProps`) has their exact shape.

| Property of `auth` | What it holds |
|---|---|
| `hooks` | Only `auth.login.before` and `auth.login.after`, each an array of the hook items this request may see |
| `plugins` | `{id, hooks}` for each plugin whose `larakit.json` lists one of those two, with only those names. A guest learns no name, version or other hook of a plugin |
| `icons` | A name and its SVG path, only for the panel's own icons that the visible items name |

With passwords off, `auth` has `passwords: false`, and `reset` is `false`. The page then draws no form, only the message
and what its two hooks hold. `passwords` is left out otherwise. The two redirects don't keep their address as
`url.intended`.

The sign-in page shows what is flashed under `larakit`, once: `flash.larakit` is `{type, message}`, `type` being
`danger` or `success`, the same key and shape as the panel's own messages.

Without password reset (`NoPasswordReset()`, `no_password_reset()`), its pages and requests
are not there, and with passwords off its two pages don't redirect either. With the profile, the panel's JSON has
`profile: true`, the user menu starts with a link to the profile, and `GET {p}/profile` is the
Inertia page `larakit/Profile`. A new password has 8 to 200 characters. The texts are the `auth.*` texts of the locales. See `conformance/auth.json`.

## Menu badges

A resource with `badge` true has a number next to it in the menu. `GET {p}/api/badges` answers with the number of each
such resource that the visitor may see; a 0 is left out. The UI asks when the panel opens, on every new address and
after every request that changes something. Go: `NavigationBadge(func(ctx) (int, error))`, Rust:
`.navigation_badge(|| async { ... })`.

## Global search

A resource with `globalSearch` true is searched from the box at the top of the panel (⌘K or Ctrl+K). Go: `GloballySearchable()`,
Rust: `.globally_searchable()`. It needs a searchable column. `GET {p}/api/search?q=` searches its searchable columns, as the
table's search does, and answers with up to 5 records of each such screen, newest first, that the visitor may see.
A result's `title` is the first searchable column, `details` the others. Screens with nothing found are left out; `q` shorter
than two letters finds nothing, and longer than 100 is 422. A result opens the record's view, or its form when the screen has
no view: `{p}/{resource}/{id}` or `{p}/{resource}/{id}/edit`, which open the record over its table (see Layout).

## Actions

`actions` of a resource are buttons of a row, `headerActions` buttons above the table. Each is `{name, label, confirm, danger, icon, form}`,
and when they are set `color` (`gray`, `primary`, `info`, `success`, `warning` or `danger`, for the icon and the text), `iconOnly`
(the label is the tooltip; it needs an icon) and, for a row's action, `place`: `menu` puts it in the row's ⋮ menu, `row` keeps it out.
Without `place`, a row with more than one such action puts them in the menu. An action without an icon shows its label only.
Go: `.Color`, `.IconOnly`, `.InMenu`, `.Outside`. Rust: `.color`, `.icon_only`, `.in_menu`, `.outside`. Bulk actions have `color` and `iconOnly` too.
With `form`, a list of fields as in Forms, the UI asks for them first and sends them as the body. Invalid input answers 422.
The fields of such a form are not remote, don't create options and are not hidden. A `file` field of such a form
(not inside a repeater) uploads to the action's own address, see Files of an action's form. A header action's permission is
`{screen}.action.{name}` too, so its name differs from those of the row's actions. `headerActions` lists only those this visitor may run.

An action (row, header, bulk or page) may also set modal options when opening a confirmation prompt or `form` modal:
`eyebrow` (small kicker text above the modal heading), `description` (supporting text below the heading),
`slideOver` (`true` to open as a side drawer instead of a centered dialog), `modalWidth` (`sm`, `md`, `lg`, `xl`, `2xl` or `full`),
`submitLabel` (custom label for the confirm/submit button) and `cancelLabel` (custom label for the cancel button).

`Deletable()` (Go) and `.deletable(delete)` (Rust) add the action and the bulk action `delete`, which ask first.
`AllowDelete` decides which records may go. Go removes the links of `SelectMany` fields with the record, in one transaction;
in Rust, `delete` does that, such as a function that calls `sync` and then `delete`.

A resource with `view` true has a View button on every row. It shows each field's value as text, with the column of the
same name's look, such as money or a colored badge, and an Edit button when the visitor may update it. Clicking a row opens
its view, or its edit form when there is no view. A row with more than one action shows them in a menu. A new record's form
also has "Create & create another".

## Tables

`filters` is a list of `{key, label, type, options, select, default}`, as fields are. The UI sends what is chosen, also the defaults.
An empty value is no filter. An unknown filter or value answers 422. Filters, search and the screen's own limits all apply together.

| Filter type | Values of `filter.{key}` |
|---|---|
| `select` | One value, or several with `multiple`: a record needs one of them |
| `toggle` | `on` |
| `dates` | Always two days, `2026-01-31`. Either may be empty. Both are included, and days start at midnight UTC |

`perPages` are the sizes a page may have and `perPage` the first one. `sort` is the order without a choice.
`table` has `striped`, `poll` (seconds), `empty` and `emptyDescription`, `iconActions` (icons only), `textButtons` (written out filter and column buttons), `defaultGroup`, `defaultGroupDir` (`asc` or `desc`), `reorderable` (order column/field key), `exportable`, `importable` (`{columns: [{key, label, required}]}`), `deferFilters` and `filtersLayout` (`popover`, `above` or `modal`), each only when it is set.
`viewButton` and `editButton` change a row's View and Edit buttons: `{label, icon, color, iconOnly, noIcon, inMenu}`, each only when
it is set. Go: `ViewButton(larakit.Button{IconOnly: true})`. Rust: `.view_button(Button { icon_only: true, ..Default::default() })`.

With `deferFilters` true, changing filter controls does not immediately reload the table; the visitor clicks Apply to send `filter.{key}` (or Reset to clear them). `filtersLayout` chooses where filter controls appear: `popover` (default, toolbar popover), `above` (inline bar above the table) or `modal` (dialog).

A resource may define `tabs`, a list of `{name, label, icon, color, default}` (`name` and `label` required; `color` is a tone; `default` marks the initial tab). `GET {p}/api/{resource}` (and `export`) accepts `?tab={name}`; an unknown `tab` answers 422. When `tabs` are set, the list response may include `tabCounts` (`{tabName: number}`) giving each tab's record count under the active search and filters (excluding the tab itself).

A resource may define `groups`, a list of `{key, label, collapsible}` (`key` and `label` required). `table.defaultGroup` chooses the initial group `key` and `table.defaultGroupDir` (`asc` or `desc`, default `asc`) its direction. `GET {p}/api/{resource}` accepts `?group={key}&groupDir=asc|desc`; an unknown `group` or invalid `groupDir` answers 422. The server orders rows by the group key in `groupDir` before `sort` so rows of a group stay contiguous, and the UI renders group headers (foldable when `collapsible` is true).

A column may define `summaries`, a list of `{kind, label, hiddenLabel, format, decimals, currency, cents, prefix, suffix}` where `kind` is `sum`, `avg`, `min`, `max` or `count`. Formatting keys behave as in `look`; `label` overrides the default label and `hiddenLabel` hides it. When any column has `summaries`, `GET {p}/api/{resource}` includes `summaries: {columnKey: {kind: value}}` computed over all records matching the active tab, search and filters (not only the current page).

A column may define `editable`: `{type, options, placeholder}` where `type` is `toggle`, `select`, `text` or `number` (`options` is as in Selects). Visitors who may update the record (`can.edit`) can edit the cell inline; others see a normal cell and requests answer 403. `PATCH {p}/api/{resource}/{id}/cell` takes `{column, value}` (with `X-XSRF-TOKEN`, and optionally `X-Larakit-Version`), validates and persists that field, and answers `200 {id, cells}` (or `422` `{message, errors: {column: [text]}}` on an unknown/non-editable column or invalid value, `403`, `404` or `409`).

With `table.reorderable` set to the order key, visitors who may update the resource (`{screen}.update`) can drag rows and send `POST {p}/api/{resource}/reorder` with `{ids: [string]}` (and `X-XSRF-TOKEN`). All order updates run in one transaction and answer `200 {message}` (`403` if unauthorized, `422` if `ids` is empty or invalid, `404` if any record is missing).

With `table.exportable` true, `GET {p}/api/{resource}/export` streams a CSV (`Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="{resource}.csv"`) applying the same `tab`, `search`, `sort`, `group`, `groupDir` and `filter.{key}` parameters and enforcing `{screen}.view` and record scoping. The file begins with a UTF-8 BOM (`\xEF\xBB\xBF`) so Excel opens Unicode text cleanly, and neutralizes spreadsheet formulas by prefixing any cell whose value starts with `=`, `+`, `-`, `@`, `\t` or `\r` with a single quote (`'`).

With `table.importable` (`{columns: [{key, label, required}]}`), visitors who may create records (`{screen}.create`) may upload a CSV via `POST {p}/api/{resource}/import` (`multipart/form-data` with `file`). The server strips an optional UTF-8 BOM, matches headers by `key` or `label`, checks `required` columns, validates every row against the resource's rules, and answers `200 {imported, skipped, errors}` where `errors` is `[{row, message}]` (1-based data row index). A missing file, malformed CSV, or missing required header answers 422; unauthorized visitors answer 403.

`bulk` are actions for several records, with the keys of `actions`. `can.bulk` of a row says which of them may run on it.
The request is `{ids: [text]}` with at most 500, or `{all: true}` for every record that the address's search and filters find, at most 5000.
Records the visitor may not touch are skipped and counted. All of them refused answers 403, none found 404.
Everything happens in one transaction, on locked rows.

A column's `look` holds how it shows a value. Every key is optional:

| Key | Meaning |
|---|---|
| `format` | `date`, `datetime`, `time`, `since`, `number`, `money`, in the visitor's language and time zone |
| `decimals`, `currency` | For `number` and `money` |
| `cents` | With `money`: the value is in the currency's smallest unit, so the UI divides it by 10 to the power of the currency's decimals |
| `prefix`, `suffix`, `limit`, `tooltip`, `placeholder` | Text around, the longest length, hover text, text for nothing |
| `align`, `noWrap` | `center` or `end`; one line |
| `copyable` | A click copies the value |
| `description` | Small text below, in the cell `{key}:description` |
| `toggleable`, `hidden` | People may hide it; it starts hidden |
| `colors` | For a badge: value to `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` or `cyan` |
| `labels` | For a badge: value to the text it shows. Without it, a badge of a field with options shows their labels |
| `icon`, `iconAfter`, `iconColors` | Panel icon name shown beside the value; place it after the text; value to a tone for the icon |
| `size`, `round` | For a picture |

Column types are `text`, `badge`, `boolean`, `image`, `color` and a plugin's own.

## Data resources

A resource in `resources` does not have to come from a database model. A non-model `Data` resource is backed by any source (an in-memory list, computed rows, external API or custom store) and serves the exact same `/api/panel` definition and resource endpoints (`GET {p}/api/{resource}`, `GET {p}/api/{resource}/{id}`, and optionally create, update, delete, cell edit, reorder, actions, export and import when handlers are provided).

- Every row's `id` is still a string (Rule 1).
- Pagination, `sort`, `search`, `filters`, `tabs`, `groups` and `summaries` follow the same protocol rules: unknown parameters answer 422, missing records answer 404, and access checks answer 403.
- Read-only `Data` resources set `canCreate` false and `can.edit` / `can.delete` false, with an empty `form.items` list.

## Forms

`form` of a resource has `items`, `columns` and `width` (`sm`, `md`, `lg`, `xl`, `full`). An item is `{field: key}` or a group:
`{type, heading, description, icon, color, badge, badgeColor, columns, span, collapsible, collapsed, aside, compact, skippable, visibleWhen, items}`, where `type` is
`section`, `fieldset`, `grid`, `tabs`, `tab`, `callout`, `wizard` or `step`. `span` -1 is the whole row. On a narrow screen there is one column.
`tabs` holds only `tab` groups, and a `tab` is only in `tabs`. One tab is shown at a time; a tab with an error opens and is marked.
`wizard` holds only `step` groups, and a `step` is only in `wizard`. One step is shown at a time with Back/Next navigation; `skippable` lets the visitor advance past a step without filling its fields, and a step with an error opens and is marked.
`callout` shows a notice box with optional `heading`, `description`, `icon`, `color` (a tone) and optional `items`.
`section`, `tab` and `step` groups support `icon`, `badge` and `badgeColor` (a tone).

| Field type | Value |
|---|---|
| `text`, `textarea` | Text. With `look.input` `number` a number, or null |
| `rich` | Sanitized HTML prose (`toolbar`, `minHeight`, `maxHeight`) |
| `checkbox`, `toggle` | `true` or `false` |
| `select`, `radio`, `buttons`, `checkboxes` | See Selects. A list with `multiple`, which `checkboxes` always has |
| `date` | `2026-01-31` or null |
| `datetime` | `2026-01-31T12:00:00Z` or null, shown in the visitor's time zone |
| `time` | `12:00`, `12:00:30` or null |
| `hidden` | Goes back as it came. It is not secret |
| `file` | A path on a storage disk, or a list of them with `file.multiple`; `""` for none. See Files |
| `tags` | A list of strings (`separator`, `suggestions`, `minItems`, `maxItems`, `color`, `reorderable`) |
| `keyvalue` | An object mapping string keys to string values (`keyLabel`, `valueLabel`, `keyPlaceholder`, `valuePlaceholder`, `addLabel`, `editableKeys`, `editableValues`, `reorderable`, `minItems`, `maxItems`) |
| `repeater` | A list of objects matching `look.fields` (`fields`, `addLabel`, `itemLabel`, `minItems`, `maxItems`, `collapsible`, `collapsed`, `reorderable`, `cloneable`, `table`) |
| `slider` | A number, or `[min, max]` with `look.range` (`min`, `max`, `step`, `range`, `marks`, `color`) |
| `code` | Source code or structured text (`language`, `wrap`, `minHeight`, `maxHeight`, `copyable`) |
| `markdown` | Markdown text (`toolbar`, `minHeight`, `maxHeight`) |
| `otp` | One-time verification code text (`length`, `numeric`, `submitOnCompletion`) |

A condition is `{field, values, not}`: the field has one of the values, or any without `values`. All conditions of a list must hold.
`look` has only what is set: `helper`, `hint`, `placeholder`, `prefix`, `suffix`, `hiddenLabel`, `inlineLabel`, `labelAbove`, `autofocus`,
`readOnly`, `required`, `input`, `inputMode`, `autocomplete`, `autocapitalize`, `mask`, `datalist`, `revealable`, `copyable`, `step`, `min`,
`max`, `minLength`, `maxLength`, `rows`, `autosize`, `minHeight`, `maxHeight`, `seconds`, `inline`, `grouped`, `selectAll`, `confirmChanges`, `columns`, `colors`,
`color`, `variant`, `size`, `onColor`, `offColor`, `span`, `fullWidth`, `toolbar`, `separator`, `suggestions`, `minItems`, `maxItems`,
`keyLabel`, `valueLabel`, `keyPlaceholder`, `valuePlaceholder`, `addLabel`, `editableKeys`, `editableValues`, `reorderable`, `fields`,
`itemLabel`, `collapsible`, `collapsed`, `cloneable`, `table`, `range`, `marks`, `language`, `wrap`, `length`, `numeric`, `submitOnCompletion`.
`fullWidth` spans the field across all columns of the form; `minHeight` and `maxHeight` bound editor height in pixels. These help the visitor; the form's rules must check the value.

`hiddenOn` and `disabledOn` list `create` and `edit`. The server decides them for each request. A field that is hidden on both is
not in the definition, and its value is never sent. For a field the visitor may not change, a new record gets the default and an
old one keeps its value, whatever was sent. Such a form must be a JSON object that is not empty: otherwise 415 or 422.
If a kept value changes before the write, the answer is 409. A `password` is never sent to the browser and not part of `version`.

## Infolists

A resource may define a standalone `infolist` for viewing records: `{columns, entries, items}`.
`columns` (`1`..`12`) sets the layout grid width, `entries` is the list of `infolistEntry` definitions and `items` (optional) arranges
them using the same `place` layout items and groups as Forms (`section`, `fieldset`, `grid`, `tabs`, `tab`, `callout`, `wizard`, `step`),
with `{field: key}` referencing an entry's `key`. When `items` is omitted, all `entries` appear in order.

Each `infolistEntry` has `{key, label, type, look, visibleWhen, items}` (`key`, `label`, `type` required):

| Entry type | Shows |
|---|---|
| `text` | Formatted text, dates, numbers or money (`format`, `decimals`, `currency`, `cents`, `prefix`, `suffix`, `limit`, `copyable`, `tooltip`, `placeholder`, `icon`, `iconAfter`) |
| `badge` | Colored pill using `look.colors`, `look.labels`, `look.icon` and `look.iconColors` |
| `boolean` | Check/cross or custom `look.labels` / `look.colors` |
| `icon` | A panel icon name (from the value or `look.icon`) with optional `look.color` or `look.colors` |
| `image` | A stored picture or image URL (`look.size`, `look.round`) |
| `color` | A color swatch and code |
| `keyvalue` | A map of string keys to string values (`look.keyLabel`, `look.valueLabel`, `look.empty`) |
| `repeatable` | A list of nested objects rendered with `items` (an array of child `infolistEntry` definitions; supports `look.itemLabel`, `look.collapsible`, `look.collapsed`, `look.empty`) |
| `rich` | Sanitized HTML prose |
| `markdown` | Rendered Markdown text |
| `code` | Monospaced source code (`look.language`, `look.wrap`, `look.copyable`, `look.minHeight`, `look.maxHeight`) |

Entries also support layout and label options in `look` (`span`, `fullWidth`, `hiddenLabel`, `inlineLabel`, `labelAbove`) and
client-side `visibleWhen` conditions (`[{field, values, not}]`) evaluated against the record's values.

When `infolist` is set on a resource, `GET {p}/api/{resource}/{id}` includes `infolist` (`{key: value}` mapping entry keys to their
resolved values, with the UI falling back to `cells` and `values` for keys not separately populated in `infolist`), and the View
dialog, drawer or page renders `infolist` instead of the default field/column view.

## Relation managers

A resource may define `relations`, an array of child resource definitions (using the same schema as `resources[]`: `name`, `label`,
`columns`, `fields`, `form`, `actions`, `canCreate`, `filters`, `bulk`, `sort`, `perPage`, `perPages`, `table`, and optional `icon`,
`view`, `headerActions`, `tabs`, `groups`, `infolist`). Only relations the visitor may view are included in `/api/panel`.

On a parent record's View (and Edit) screen, each entry in `relations` renders a nested child table and CRUD/infolist/action UI
scoped to the parent record `{id}`. Every endpoint under `{p}/api/{resource}/{id}/relations/{relation}/...` mirrors the
corresponding `{p}/api/{resource}/...` endpoint with these additional rules:

1. The server first checks `{resource}.view` (403) and resolves the parent record `{id}` under the parent resource's scoping rules (404 if missing or hidden).
2. An unknown `{relation}` answers 404.
3. All queries, exports, imports, creates, updates, cell edits, reorders, options (a repeater's row select asks `options/{repeater}/{field}` under the relation), file uploads/downloads and actions are scoped to parent `{id}`.
4. Reading, updating or acting on a `{childId}` that does not exist or does not belong to parent `{id}` answers 404.
5. Relation permissions (`{resource}.relation.{relation}.view`, `.create`, `.update`, `.action.{name}`, `.bulk.{name}`) are enforced on every request (403).

## Files

A `file` field has `file: {accept, maxSize, multiple, maxFiles, image}`. `maxSize` is in kilobytes, `accept` lists MIME types such as
`image/png` or `image/*`, or extensions such as `pdf`. The UI uploads each file at once to `uploads/{field}`, which checks the size and
the kind detected from the bytes, stores it under a random name and answers its path as `value`. The form then sends that path.

The server remembers the last 50 paths each visitor uploaded, in the session. A form may only send those and the paths the record
already has; any other path is 422, so nobody can attach another person's file by guessing its path. Only visitors who may create
or update records may upload.

`files/{field}?path&record` sends a file of that field's folder. It is sent only when the record of `record` is one the
visitor may see (the screen's query and record rule), the field is in their edit form and the record has that path, or
when the visitor uploaded the path themselves and may use the field. Anything else is 404. Pictures (PNG, JPEG, GIF, WebP) are shown;
every other file is downloaded. Both come with `Content-Security-Policy: sandbox` and `nosniff`, so an uploaded page can't run.
An `image` column whose value is a path of a `file` field with the same key shows the picture from there.

When a file from a `file` field is removed or replaced, or its record is deleted, the server deletes the old file from the
field's folder after the database change commits (only paths in the field's own folder are deleted; if the database change fails,
the file stays, and a deletion error does not undo the saved change). Configure `KeepFiles` (Go) / `keep_files` (Rust) — the
`keepFiles` behavior — to keep old files on disk when replaced, removed, or when the record is deleted (this option stays on
the server and is not emitted in the `file` JSON object). Files uploaded before a form is saved stay on disk if the form is never saved.

### Files of an action's form

Every address that runs an action with a form also takes the files of that form, under the same address:
`{action}/uploads/{field}` stores one and `{action}/files/{field}?path` sends it back, where `{action}` is
`{p}/api/{resource}/{id}/actions/{name}`, `{p}/api/{resource}/actions/{name}`, `{p}/api/{resource}/{id}/pages/{page}/actions/{name}`,
`{p}/api/{page}/actions/{name}`, `{p}/api/topbar/actions/{name}`, `{p}/api/hooks/actions/{name}`, or the two action addresses of a
relation manager. Keeping the action's address, instead of one upload address per screen, means the same checks as running the
action apply: the screen or page is visible (403), the record is found in the current tenant (404), the action exists (404),
the permission and the action's own `Authorize` allow it (403), and then its form must have that file field (404). Then the
field's `maxSize` and `accept` are checked (422 on `file`). A role preview refuses the upload like every write.

The file is stored in the field's `Directory`, or `actions/{name}`. The session remembers the last 50 such files with the action's
address and the field. When the action runs, a file field's value must be one of those, uploaded for that field at that very
address: a path uploaded by another session, for another record, another field or action, or for a screen's form, and any
path forgotten since (such as one of an older session), answers 422 `Upload the file again.`, so the visitor uploads it again.
A list for a field that takes one file, or more than `maxFiles`, answers 422; a value that is not a path or a list of paths
answers 422. An action whose form has a file field takes its form only as JSON (415 otherwise). The action gets the stored path,
or the list of paths with `multiple`, as the field's value. Files the action doesn't keep stay on the disk.

`{action}/files/{field}?path` sends only a file that this visitor uploaded for that field at that address; anything else is 404.
Pictures are shown and every other file is downloaded, with `Content-Security-Policy: sandbox` and `nosniff`, as above.

## Selects

A `select` field (and `radio`, `buttons`, `checkboxes`) has `options`, a list of `{value, label, group, description, disabled, icon}`. Only the first two are required; `icon` is an optional panel icon name shown with the choice.
A value is text, a whole number, true or false, and a form sends it back as that same type. `multiple` sends a list.
`default` is what a new record starts with: text, or a list of texts with `multiple`. How a select works is in `select`:

| Key | What it does |
|---|---|
| `multiple` | Several values, shown as chips |
| `maxItems` | At most this many of them. The server's rules must check it too |
| `searchable` | Search in labels, descriptions and groups |
| `clearable` | A button that empties the field |
| `native` | The browser's own select: no search, no several values |
| `placeholder` | Text of an empty field |
| `remote` | The options come from the server while the user types |
| `create` | `{fields}`, the form that adds an option. Only for visitors who may, and only with `remote` |

A remote select asks `GET {p}/api/{resource}/options/{field}` with `?search=` and gets at most 50 options; `more` says
that there are others. With `?value=1&value=2` it gets the labels of values that are already chosen. Over 200 values
answer 422, a field that is unknown or not remote 404. The options are for those who fill in the form: a visitor who
may create records and change the field there, or update them and change it there. Anyone else gets 403, except for
labels with `&record={id}`: when the visitor may see that record and the field, and every value asked for is one the
record has in the field, its labels are sent. A view page asks so.

`POST {p}/api/{resource}/options/{field}` adds an option and answers 201 `{option: {value, label}}`. Invalid input answers 422,
a visitor who may not 403, a field without `create` 404. The option stays when the record is not saved after all.
A value that a unique index of the options' table has already is a 422 of its field of the `create` form ("This value is
already in use."), or `form` when that form has no field of the index. The table is that of the model that the select
chooses from. A select with a search of its own has none, so there the error stays as it is, and so does one that the
application gave a status below 500.

A select in a repeater's row asks `{p}/api/{resource}/options/{repeater}/{field}` instead (under a relation manager,
`{p}/api/{resource}/{id}/relations/{relation}/options/{repeater}/{field}`), with the same `search`, `value`, `record`
and `POST` rules. Who may ask follows the repeater, which is a field of the form. A viewer with `record` gets only the
labels that the record's rows hold. A field that is not a repeater, or a row field without options, answers 404.

A form's value of these fields must be one of the choices that are not `disabled`, else the answer is 422 with
"This is not one of the options." on the field, or on `{repeater}.{row}.{field}` in a row. A field with `multiple` has one
error for all its values. For a remote select the choices are the records of its query, or what its `find` gives back.
A value the record or page has already is accepted, and so is none. A field opts out on the server with `AnyValue` /
`any_value`; the panel's JSON doesn't say so. This holds for the forms of records, actions, pages and new options.

A select of a belongs-to-many relationship has `multiple` and `remote`. Its value lists the linked keys in order, and the
links count for `version`. The record and its links are written in one transaction. Go: `SelectMany` and `Related`.
Rust: `select_many`, and the form's `create` and `update` call `sync`. Delete a record's links with the record.

The options only help the visitor. The form's rules must check the value, also that the visitor may choose it.

## Dashboard

`dashboard` in the panel definition lists the widgets this visitor may see, in order. It may be empty.
Each widget is loaded on its own, so a slow or broken one does not hold up the others.
`poll` is how many seconds later to ask again; 0 means never, otherwise it is at least 5.
`dates` in the panel definition turns the date filter on: a whole number from 1 to 366, the days that it starts with. 0 is off.
Then a widget is asked with `?from=YYYY-MM-DD&to=YYYY-MM-DD`. Both days count, and days start at midnight UTC. Send both or
neither: neither means the last `dates` days. A wrong date, a first day after the last, a year outside 1970 to 9000 or a
range over 10 years (3660 days) answers 422. With `dates` 0 both are ignored. Each widget decides whether it uses the dates.
The UI keeps the filter and the title itself, so they also work when a plugin replaces `dashboard`.

An unknown widget answers 404, one the visitor may not see 403. `panel`, `dashboard` and `plugins` can't be resource names.

| Type | Answer |
|---|---|
| `stats` | `{stats: [{label, value, note, screen, href, icon, color, chart}]}`. `value` is a number or text. `color` is a tone or empty and colors `note` and `chart`, a list of finite numbers drawn as a small line. The text may be empty |
| `bar`, `line`, `column`, `doughnut`, `pie` | `{points: [{label, value, href}]}`. `value` is a finite number, for `doughnut` and `pie` not below zero. `href` may be empty |
| `bar`, `line`, `column`, `area` with series | `{labels: [...], series: [{label, values: [...], color?}]}` (or for `area`, `{labels?: [...], series: [{label, data: [...], color?}], stacked?: boolean}`). At most 4 series, each with one finite number per label |
| `list` | `{columns: [{key, label, type}], rows: [{id, cells}]}` |

A list loads its relationships up front (rule 9) and never has more rows than its limit. A `doughnut` or `pie` past 4 slices
shows the smallest together as "Other"; its table shows each one.

A widget in the panel definition also has `screen`, `links`, and optional `empty`, `filters`, `deferFilters` and `assistive`.
With a `screen` that the visitor may see, a list's rows open their records there. `links` are `[{label, href}]` at the
widget's top corner, such as "View all". `empty` overrides the default empty-state text when the widget has no data.
`assistive` provides an accessible screen-reader description for the widget or chart.

`filters` on a widget is a list of `{name, label, type?, options?, select?, default?}` (matching panel filter/choice options;
`key` may be used equivalently to `name`, and `type` defaults to `select`). With `deferFilters` true, changing widget filters
waits until Apply is clicked before reloading. When requesting `GET {p}/api/dashboard/{widget}` (or
`GET {p}/api/{page}/widgets/{widget}`), chosen filter values are sent alongside `?from=...&to=...` using `filter.{name}=...`
(repeated for multi-value filters, matching table `filter.{key}`); backends may also accept `filter_{name}=...` or a JSON
`filters` query parameter. Unknown filter names or invalid values answer 422.

An `href` is an address in the panel, such as `orders/12`, or one starting with `http:`, `https:`, `mailto:`, `/` or `#`.
A screen's address can choose what its table starts with: `orders?search=ada&sort=-total&filter.status=pending`. Filters
take `filter.{key}` as in the table's request, repeated for many values; unknown keys and sorts are ignored.

## Pages of the panel

`pages` in the panel definition lists the pages this visitor may open, in the order of the menu, after the screens.
A page of the panel has `{name, label, icon, group, description, actions, widgets, component, form}`; a plugin's page
has `type` in place of `name` (see Pages under Plugins). A page of the panel is the Inertia page `larakit/Page` at
`{p}/{name}`, with what its `Load` (Go) or `load` (Rust) answers as `data`. With `component`, the application's
component under `resources/js/larakit/components` draws its body (`PageProps` of `@larakit/react`). Its name shares
one list with the resources, so the two never meet.

`widgets` are as in `dashboard`, and each is asked at `{p}/api/{page}/widgets/{widget}`, without dates. `actions` are as
`headerActions` of a resource, and run with a POST to `{p}/api/{page}/actions/{action}`. After one runs, the UI asks
the widgets again. A page the visitor may not open answers 403 at both addresses, as does a widget or an action they
may not use; an unknown one answers 404.

A page may have a `form`: `{fields, canSave}`, with fields as in an action's form. `GET {p}/api/{page}/form` answers
with `{values}`, the values it starts with; a secret field starts empty. `POST {p}/api/{page}/form` sends every field,
answers with `{message}`, or 422 with `errors` by field. Saving needs the permission `page.{name}.save`; without it,
`canSave` is false, the form is read only and the POST answers 403. A page without a form answers 404 at both.
Go: `Form(NewPageForm(load, save, fields...))`, Rust: `.form([fields], load, save)`.

## Pages of a record

A resource may have `pages`, as pages of the panel without `form`, which the visitor may open for each record. One is
the Inertia page `larakit/Page` at `{p}/{resource}/{id}/{page}`, and the UI lists them in the ⋮ menu of each row. Its widgets are asked at
`{p}/api/{resource}/{id}/pages/{page}/widgets/{widget}` and its actions run with a POST to
`{p}/api/{resource}/{id}/pages/{page}/actions/{action}`. The record is found as for `GET {p}/api/{resource}/{id}`, so one
the visitor may not see answers 404. The permissions are `{resource}.page.{page}` and `{resource}.page.{page}.action.{action}`.
A page's name is not `edit` or `new`.

## Plugins

A plugin has a `larakit.json` (see `plugin.schema.json`), code for Go, Rust or both, and a `ui` folder that draws
it (see Plugins on the pages, above). It may bring screens, widgets, pages, bars, render hook items and components, its own
drawing of layout parts, theme presets and requests under `{p}/api/plugins/{id}`.
A panel checks its plugins when the application starts. A wrong manifest, another protocol version or an unknown
component type stops the application.

Names that a plugin brings start with its id: component `stars/average`, preset `stars/night`.
A custom component may have `props`, an object from the server.

The plugin's `ui/index.tsx` default-exports `definePlugin({...})` of `@larakit/react`. What each component gets is a
type of `@larakit/react`:

| Key of `definePlugin` | Its components get |
|---|---|
| `columns` | `PluginColumnProps`: `{value, row, props}`, in a table's or a list widget's cell |
| `fields` | `PluginFieldProps`: `{id, value, onChange, invalid, describedBy, props}`. Values are text. Larakit keeps the label, helper and error |
| `widgets` | `PluginWidgetProps`: `{data}`, what the widget's server code answered |
| `pages` | `PluginPageProps`: `{data, path, href, reload, run}`, see Pages below |
| `bars` | `PluginBarProps`: `{place}`, `topbar` or `side`, see Topbar |
| `hooks` | `PluginHookProps`: `{hook, screen, place?, ...}`, see Render hooks |
| `parts` | The part's own props type (`NavProps`, `TableProps`, ...) with `Default`, see Plugins on the pages |

`pluginApi(id)` of `@larakit/react` asks the plugin's own routes under `{p}/api/plugins/{id}` and sends the CSRF
token. Larakit draws the card, the title, loading and errors around a widget and a page. If a component breaks, a
column shows its value, a field becomes a text input, a part shows the one under it, and a widget or a page shows a
message.

A plugin is not a sandbox: on the server it can do whatever the application can, and in the browser
whatever the visitor can. Permissions in the manifest inform people, they don't limit code.

`larakit plugin new <id>` (in `cli`, needs Node 20.11) creates a plugin, and `larakit plugin test` tests one: the
manifest, the `ui` folder (it imports only `react`, `react-dom`, `@inertiajs/react`, `@larakit/react`,
`@larakit/core` and its own files, has a default export, draws the names that `larakit.json` lists and loads no CSS
from another site), its types with `tsc --noEmit`, and `go vet`, `go test` and `cargo test`. Call the plugin's
`Check()` (Go) or `check()` (Rust) in a test, so that a panel's own checks run too.

`plugins/stars` is the example: one folder that is the Go module `github.com/larakitdev/larakit/plugins/stars`, the
crate `larakit-stars` and its `ui`. `bun run build` in `ui/` copies its `larakit.json` to both test applications,
`go/internal/testapp` and `rust/tests/testapp`.

### Pages

A plugin lists its page components in `pages` and adds the pages in its server code. `pages` in the panel definition
has `{type, label}` for each page this visitor may open, such as `stars/ratings`. They follow the screens in the menu.
A page without permission answers 403, an unknown one 404. The permission covers the page and its data, not the
plugin's own routes: those check for themselves. A page is the Inertia page `larakit/Page` at `GET {p}/{plugin}/{page}`,
with what its server code loads as `data`, and its actions run with a POST to `{p}/api/{plugin}/{page}/actions/{action}`.

What follows the page in the address, as `42` in `{p}/stars/ratings/42`, is its `path` (empty without one).
It is as in the address, so encode what you put in. `href('42')` makes such a link, `href()` the page's own.
The component starts anew when the path changes. `data` is loaded when the page is opened and on `reload()`.
Larakit draws the title, loading and errors.

### Replacing parts

A plugin that lists a part in `replaces` may draw it with `parts` in its `definePlugin`. Several may replace the same
part (see Plugins on the pages for the order). Every component gets the part's props, typed `<Part>Props` in
`@larakit/react` (all of them in `LayoutPartProps`), and `Default`, what would be drawn without it, so it can wrap it:
`(props) => <props.Default {...props} />`. If the component breaks, `Default` is shown. `brand` and `error` are the
application's alone.

Search, pages, saving, errors and edit conflicts stay with Larakit. The server checks every request, whatever a component shows.

## Topbar

`layout.topbar` is `on` or `off`. Without it, its buttons and the user menu are at the bottom of the side menu.
From left to right: the menu button, plugins' `bars`, `topbarActions`, `links`, the bell, the user menu.

| Key | Meaning |
|---|---|
| `user` | `{name, detail, avatar}` or null. Then there is no user menu, and the theme has a button of its own |
| `userMenu`, `links` | `{label, href, icon, post, color?, variant?, size?, badge?, badgeColor?, iconOnly?}`. `href` starts with `/` or `https://`. `post` sends a POST with the CSRF token, then follows a redirect, shows `message` or loads the page again. Optional styling fields match panel buttons: `color` (a tone), `variant` (`solid`, `soft`, `outline`, `ghost`, `link`), `size` (`xs`, `sm`, `md`, `lg`), `badge` (text), `badgeColor` (a tone), and `iconOnly` (boolean). A panel that signs people out ends `userMenu` with `Log out`: a POST to `{path}/logout` with Larakit's own sign-in, or to the application's sign-out route |
| `topbarActions` | Optional list of panel actions (`{name, label, confirm, danger, icon?, color?, variant?, size?, iconOnly?, form?, ...}`) shown in the topbar (only those the visitor may run). Invoked via `POST {p}/api/topbar/actions/{action}` with `X-XSRF-TOKEN`, answering `200 {message?}` (permission `topbar.action.{name}`) |
| `notifications` | `{poll, unread, delete, act}`, or null for no bell. `poll` is in seconds. `unread` and `delete` say whether the bell can mark a notification as unread, and delete one or all of them, and `act` whether it can run a button of a notification |
| `logo`, `logoDark`, `icons` | Paths on this site. Own icons: a name and an SVG path, 24 by 24 |

A notification is `{id, title, body, icon, color, href, at, read, actions}`. At most 100 are sent. The application decides whose they are.
`actions` are its buttons, at most 3: `{label, icon?, color?, keepUnread?}` with either `href`, a link, or `name`, which
`/act` runs, after the question in `confirm?`. The server leaves out a button that can't work, such as one with a `name`
in a panel that can't act, and logs that once. A link marks the notification as read too, unless it has `keepUnread`.
`icon` and `group` of a resource and a page are for the menu; an action has `icon` too. An unknown icon stops the application.

A plugin lists `bars` in its `larakit.json` and draws them with `bars` in its `definePlugin`. The component gets `place`, `topbar` or `side`. The class `tool` makes it look like the others.

## Render hooks

Panels and plugins can inject UI elements into 24 canonical render hook locations across the shell, the screens and the sign-in page:

| Area | Hook names |
|---|---|
| Topbar | `topbar.start`, `topbar.before-search`, `topbar.after-search`, `topbar.end` |
| Sidebar | `sidebar.header`, `sidebar.nav.start`, `sidebar.nav.end`, `sidebar.footer` |
| Content | `content.start`, `content.end` |
| Page header | `page.header.actions.before`, `page.header.actions.after` |
| Table | `table.toolbar.start`, `table.toolbar.end`, `table.before`, `table.after` |
| Form | `form.before`, `form.after` |
| Infolist | `infolist.before`, `infolist.after` |
| Body | `body.start`, `body.end` |
| Sign-in page | `auth.login.before`, `auth.login.after` |

The two hooks of the sign-in page are drawn only on the panel's own sign-in page, around its form. A panel that uses
the application's sign-in, or none, never draws them, and filling them there is not an error. Guests see them, so they
take no `action` item (the panel doesn't start), and they are left out of `larakit.hooks` and of `GET {p}/api/panel`.
The sign-in page has them in its `auth` prop, see Signing in.

### Server-side `hooks` payload

The `larakit` prop of every page (and `GET {p}/api/panel`) may include an optional `hooks` object mapping any hook name except the two of the sign-in page to an array of hook items rendered at that slot:

| Item `type` | Shape |
|---|---|
| `button` (default when `type` is omitted) | `{type?: "button", label, href, icon?, color?, variant?, size?, badge?, badgeColor?, iconOnly?, post?}` |
| `action` | `{type: "action", action}` where `action` follows the panel action schema and posts to `POST {p}/api/hooks/actions/{action}` with `X-XSRF-TOKEN`, answering `200 {message?}` (permission `hook.action.{name}`) |
| `badge` | `{type: "badge", label, icon?, color?, href?}` |
| `banner` | `{type: "banner", title, description?, icon?, color?}` |
| `text` | `{type: "text", text, icon?, color?}` |

Server-side hook actions only appear when the visitor has `hook.action.{name}`; unauthorized or unknown hook actions answer `403` / `404` on `POST {p}/api/hooks/actions/{action}`.

### Plugin hooks

A plugin's server part may give ready-made hook items for any hook (Go `Plugin.Hooks`, Rust `Plugin::render_hook`).
They join the panel's own: the panel's items first, then the plugins' items in the order of the panel's plugins, then
the plugins' React components. They follow the same checks and the same `hook.action.{name}` permission, and an action's
name is unique across the panel and its plugins. They need no `ui` and no entry in `larakit.json`, whose `hooks` lists
only the hooks that the plugin's React draws.

A plugin's React declares the hooks it draws in `larakit.json` under `hooks` (canonical hook names; `larakit.plugins` echoes `hooks` on each entry). Its `definePlugin` draws them with `hooks`, one component per hook name it declares. Multiple plugins may draw at the same location, and their components render in registration order. The component gets `PluginHookProps`, `{hook, screen, place?, ...context}` (for example `resource` or `id` inside a resource table, form or infolist), and is wrapped in an error boundary so a failing hook component does not break the surrounding view. At the two hooks of the sign-in page it gets only `{hook, screen}`, with `screen` as `"login"`, and no panel. It must be self-contained there: `useLarakit()` and the plugin's guarded routes don't work for a guest.

## Permissions

Every check asks one function, `Panel.Can` in Go and `Panel::can` in Rust, by name. Without it, everything is allowed. The rules in code are asked too: both must agree.

| Name | Opens |
|---|---|
| `{screen}.view` | The screen in the menu and every address of it |
| `{screen}.create`, `{screen}.update` | The form, and adding an option to a select. Only with a form |
| `{screen}.action.{name}` | One action, and the bulk action of the same name |
| `{screen}.bulk.{name}` | A bulk action without an action of the same name |
| `{resource}.relation.{relation}.view`, `.create`, `.update`, `.action.{name}`, `.bulk.{name}` | A relation manager on a parent record (checked after `{resource}.view`) |
| `page.{page}` | A page of the panel, its widgets and its buttons |
| `page.{page}.action.{name}` | One button of a page of the panel |
| `page.{plugin}/{page}` | A plugin's page |
| `widget.{name}` | A dashboard widget |
| `topbar.action.{name}` | A topbar action (`POST {p}/api/topbar/actions/{action}`) |
| `hook.action.{name}` | A render hook action (`POST {p}/api/hooks/actions/{action}`) |
| `notifications` | The bell |

A screen nobody may see is left out of `resources`. Its addresses answer 403; a record that `AllowViewRecord` hides answers 404.
A plugin's own requests check for themselves. Both test suites fail when a new address answers without asking.

Roles are optional and take the place of `can`: `Panel.Roles` in Go, `Panel::roles` in Rust. They keep roles in the tables
`larakit_roles`, `larakit_role_permissions` and `larakit_role_users`, read once per request. A visitor without a role sees an
empty panel. A super admin, decided in code, has every permission but still follows the rules in code.
If the permissions can't be read, nothing is given. A role that is given or taken counts from the next request.
The panel brings the migration of these tables itself, only when roles are on. `larakit install` and
`larakit roles install` / `roles remove` write and remove the setting; removing it keeps the tables and rows.
When multi-tenancy is active, `larakit_roles` and `larakit_role_users` are scoped by the active tenant so role definitions
and permissions apply per tenant.

### Roles screen

Panels using `Roles` may add the built-in roles screen with `Panel.RolesScreen()` (Go) or `Panel::roles_screen()`
(Rust). It is a screen like the others, named `roles` unless its slug says otherwise: it is in `resources` of
`/api/panel` for visitors who may see it, and its addresses answer as a resource's do.

- `GET {p}/api/roles?page&perPage&sort&search` answers `{data: [{id, cells: {name, label, permissions_count, users_count}, can, affects}], total, page, lastPage}`. `affects` is how many people have the role; the question before a delete says it, for each role when several are deleted. `sort` is `name` or `label`, with `-` for the other direction.
- `POST {p}/api/roles` takes `{name, label, permissions}` and answers `201 {id}`, or 422 for an empty name or label, a name already taken, or an unknown permission.
- `GET {p}/api/roles/{id}` answers `{id, version, values: {name, label, permissions}, cells, can, affects}`. `affects` is
  how many people have the role; an edit form whose field has `confirmChanges` says it before it saves.
- `PUT {p}/api/roles/{id}` takes `{label, permissions}` with `X-Larakit-Version`: 428 without it, 409 `{message, version, values}` when the role changed since.
- `POST {p}/api/roles/{id}/actions/delete` answers `{message}`; `POST {p}/api/roles/bulk/delete` takes `{ids}` (at most 500), and not `{all}` as a resource does.

They need `roles.view`, and `roles.create`, `roles.update` or `roles.action.delete` to change something. A permission
the visitor doesn't have is left out when they save a role. A role with a permission the visitor doesn't have answers
403 to a change or a delete, a bulk delete skips it, and its `can` says so. With multi-tenancy, roles belong to the
active tenant. See `conformance/roles.json` and `conformance/attacks.json`.

The panel can be seen as a role. `POST {p}/preview {role}` keeps the role in the session, so pages, JSON endpoints,
a reload and a new tab all answer with that role's permissions instead of the visitor's; `DELETE {p}/preview` ends
it, and so does choosing a tenant. The rules in code still apply. Nothing is saved: every request in the panel but
`GET` and `HEAD` is refused, `403 {message}` on `/api/` and a `danger` flash with 303 back on a page. That covers
creates, updates, deletes, row, header, bulk, page, record page, topbar and render hook actions, inline cells,
imports, reordering, uploads, new options, relation managers, page forms, the profile, notifications marked read and
plugins' own routes. `{p}/preview`, `{p}/tenant`, `{p}/mode` and `{p}/logout` are not refused. Only a visitor who sees the Roles
screen and has every permission of the role may start one (403 otherwise, 404 for an unknown role), so a preview
never gives more than the visitor has. When that stops being true (the role was deleted, or the visitor lost one of
its permissions), the preview ends by itself on the next request instead of refusing it. `/api/panel` and the
`larakit` prop then have `preview: {role, label}`, which the kit draws as a bar on the server's first render. A role
the visitor may see as has `can.preview: <role key>` in the list, but not during a preview.

The preview is kept only in the session. An `X-Larakit-As` header names no role: requests that carry it are answered
as without it.

A `checkboxes` field with `RolesField` (Go) / `roles_field` (Rust) gives a person roles in their own form. Its
`options` are the roles; one that has a permission the visitor lacks has `disabled: true` and is kept as it was. It is
shown only to visitors who may update roles, and nobody can change their own roles (422). Its `props` say what the
roles give, so the form can show what someone can do and why: `grants` (each role's key with its permissions),
`permissions` (`[{name, label, group}]`, every permission of the panel in menu order) and `supers` (the super admins by
id, who can do everything).

## Multi-tenancy

Multi-tenancy is optional. When enabled on a panel, the `larakit` prop of every page and `GET {p}/api/panel` include `tenancy`:

```json
{
  "enabled": true,
  "tenants": [
    { "id": "1", "name": "Acme Corp", "slug": "acme", "avatar": "", "color": "primary", "active": true }
  ]
}
```

Each entry in `tenants` lists a tenant the authenticated visitor belongs to (`id` and `name` required; `slug`, `avatar`, `color`,
and `active` optional). When tenancy is disabled, `tenancy` is left out.

`active` is the id of the tenant the request is answered for, so a page drawn on the server shows the right tenant in
the switcher.

The tenant is kept in the session. The switcher sends `POST {p}/tenant` with `{tenant}`, then visits the page again;
the server answers `{tenant}`, or 403 when the visitor may not see that tenant, and nothing changes. A role's preview
ends with it, since roles belong to a tenant. Every panel request after it, pages and JSON endpoints alike, is
answered for that tenant. When none was chosen, or the visitor may no longer see the chosen one, it is the first of
their tenants. An `X-Larakit-Tenant` header and a `?tenant=` in the address name no tenant. All resource queries, writes, relation managers, dashboard widgets, badges, global search, notifications, and
tenant-scoped `larakit_roles` are isolated to the active tenant, so a record of another tenant is 404, on a page as
`larakit/Error`. See `conformance/tenant.json`.

## Layout

`layout` in the panel definition has `nav` (`side`, `top`), `topbar` (`on`, `off`), `width` (`full`, `narrow`), `form` (`dialog`, `drawer`, `page`), `groups` (`fixed`, `collapsible`) and `loadingDelay` (`0`..`10000` ms, default `150`). With `collapsible`, a click on a heading of the side menu folds its group away, and
browser remembers it. The narrow menu and the top menu show every group.
The addresses are the same for each: `{p}/{resource}/create`, `{p}/{resource}/{id}` to view and `{p}/{resource}/{id}/edit`.
With `dialog` and `drawer` the record opens over its table, with `page` it is a page of its own. A new record
opens for editing once it is saved; an edited one stays open with what was saved.
The first of each is the default.

## Localization

The `larakit` prop and `/api/panel` optionally include `locale` (BCP/Filament code such as `"en"`, `"tr"`, `"pt_BR"` or `"ar"`), `dir` (`"ltr"` or `"rtl"`), and `messages` (a key-value translation map). See `locales.json` for all 64 bundled languages and the 5 default RTL locales (`ar`, `ckb`, `fa`, `he`, `ur`). The frontend sets `lang` and `dir` on `<html>`, and backends translate `userMenu`'s log-out item via `messages["nav.logout"]`. `layout.loadingDelay` is how long the UI waits before it shows loading placeholders.

## Theme

`theme` in the panel definition has `preset`, `mode`, `tokens`, `light` and `dark`.
Names are in `theme.json`. The UI turns a token into the CSS variable `--lk-<token>`.
Order, last wins: preset, `tokens`, `light` or `dark`, then the application's own CSS, imported in
`resources/css/app.css` after the panel's.
The parts of the UI have a stable `data-lk` attribute for custom CSS. `nav-item`, `main`, `column`, `cell`, `field` and
`widget` also have `data-name`, such as `[data-lk="cell"][data-name="title"]`. Both are public API.
A visitor may pick light or dark unless `mode` is fixed.

The visitor's choice is kept on the server, so a page drawn there (Inertia SSR) is already in it. `POST {p}/mode`
keeps it in the `larakit_mode` cookie, one for the whole application, since light or dark is the visitor's preference
rather than a panel's. The server sets the cookie, encrypted like the application's other cookies, so the browser's
scripts never write it. `/api/panel`, the `larakit` prop and the sign-in pages' `auth` prop then have `mode: "light"`
or `"dark"`, left out while the visitor follows the system. A theme whose `mode` is `light` or `dark` wins over it.
The kit puts the mode the page is drawn in on the panel's root element as `data-lk-theme`, and `theme.css` uses it
(or, without it, `prefers-color-scheme`) until the scripts set `data-lk-mode` on `<html>`. See
`conformance/signin.json`.

`conformance/cases.json` holds requests that every backend must answer the same way,
against the data of the test applications: 30 posts titled `Post 01` to `Post 30`;
odd ones `draft`, even ones `published`. `Post 30` is by `Linus` in group `release`, all others by
`Ada` in group `news`. `group` is a reserved word in SQL on purpose. Cases run in order.
A case may `save` a value from its answer under a name. Paths and headers may then use it as `$name`,
and a body or expected value that is exactly `"$name"` becomes the saved value, keeping its type.
No saved name may start with another one.

`conformance/pages.json` holds whole Inertia pages of the same data, which Go and Rust must send alike: the list on
a first visit, the edit modal of a browser that already holds the panel and the screen, and a reload of the table.
Times, a record's `version`, an asset's `?id=` and the fingerprint in a once prop's key are masked as `*` first.
`go test -run TestPagesConformance` with `LARAKIT_WRITE_PAGES=1` writes it again.
`larakit` and `screen` are once props keyed `larakit:<fingerprint>` and `screen:<fingerprint>`: a browser that sends
the key in `X-Inertia-Except-Once-Props` keeps its own copy, and any change to what they say makes a new key.
Each page there and each page a test asks for must follow `pages.schema.json`. Go puts the keys of every object of
a table and a record in order, so the same page is the same bytes on every request; Rust writes them in the order
it makes them. Go and Rust differ in key order, so a page is compared as JSON, not as bytes.

`conformance/preview.json` runs against the role panel with a relation manager (users' posts), a topbar action and a
render hook's action added, and sends the session's cookie back: every address that would save is refused while a
role is previewed, and what was there before is still there afterwards.

`conformance/signin.json` runs a panel for each way of signing in (Larakit's own pages, the application's sign-in
page, none), one with items and plugins at the sign-in page's hooks and the same one with passwords off, and sends each
one's cookies back from case to case: where guests go, what the panel's JSON answers them, which of Larakit's sign-in
routes are there, the intended page after signing in, and the user menu's `Log out`. Its file says what the test applications are.

`conformance/action-uploads.json` runs against the test app's panel with tenants (Acme has the drafts, Beta the published
posts), where posts have a row action `attach` with a picture field `proof` (not allowed on post 1) and a header action `docs`
with up to two files of 1 KB, the topbar an action `logo` with a picture, and users their posts as a relation manager. It
sends the session's cookie back; a case with `upload` sends a file as multipart under `file` (`image`: a small PNG, `text`,
or `kb` kilobytes of zeros), and `browser: "other"` sends it from a second browser with its own session. A text in
`expect` may hold a saved value, such as `"Attached $proof to Post 03"`.

`conformance/tenant.json` runs against a panel with two tenants, Acme (the drafts) and Beta (the published posts);
`X-User: bob` may see only Beta. Its cases send the session's cookie back, as a browser does.

`conformance/errors.json` asks for errors of the panel and outside it, as Inertia visits of every method, whole pages
and JSON, from a test app without an error page of its own and one with `Error`, in debug mode and not, and names
the page that must answer (`larakit/Error`, `Error`, or none: the framework's page or JSON).

`conformance/parts.json` lists the layout's parts and sets of parts with what a panel with them says when it
starts: nothing, or the error that stops it. Go and Rust must take the same parts and refuse the others with the
same words, and `panel.schema.json` must list the same names.

A case in `cases.json`, `roles.json` or `attacks.json` may also have `schema`, the schema its answer follows, such as
`endpoints.schema.json#/$defs/upload` or `pages.schema.json`; `inertia: true`, which sends it as Inertia's client
does (`X-Inertia`, HTML accepted, redirects not followed); and `location`, where its answer redirects, without `{p}`.

Both test suites use SQLite in memory unless `LARAKIT_TEST_DATABASE_URL` is set, such as
`postgres://user@127.0.0.1/larakit_test` or `mysql://user@127.0.0.1/larakit_test`.
Give it an empty database used for nothing else: tests delete what is in it.
`conformance/taken.json` runs against a screen of members whose emails are unique, with Ada and Bob in it: a value that
a unique index has already is a 422 of its field (`errors.form` when the visitor sees no field of the index), and a NUL
character is taken out of a form's texts and of a search. A screen `clubs`, also a relation manager of the members, adds
members as new options with every kind of select, and in a repeater's row. A name `clash` also breaks a unique index of
another table, which stays a 500.

`conformance/choices.json` runs against a screen `picks` of posts with every kind of field that has choices, the same
screen as a relation manager of `users`, and a page `look` with a form. Post 2 holds values that are no longer among
the choices. A value that is not one of them is a 422 of its field, unless the record has it already.

`conformance/race.py` checks simultaneous edits against a running test application, such as `go run ./internal/testapp serve`
after `migrate`.
