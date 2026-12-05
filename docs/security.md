---
title: Security
description: What Larakit does to keep a panel safe, and what is still your application's job.
---

# Security

An admin panel can change everything in your application, so Larakit is safe by default. You don't turn any of the
protections below on. This page says what each one does, how to change the few you can, and what is left to your
application.

To report a security problem, please don't open a public issue. [SECURITY.md](../SECURITY.md) explains how to report
it privately.

## What Larakit does

### Nobody gets in by accident

<!-- go -->
A panel needs an access rule. A `Panel` without `Access` stops the application from starting, with
`larakit: Panel.Access is required`. `larakit install` writes a rule that lets in people who are logged in.

`Access` runs first, for every address of the panel, before anything else of Larakit. A visitor it refuses gets 403,
or with `Auth` or `Login` a guest is sent to the sign-in page, and the panel's requests answer 401. See
[Permissions](permissions.md#who-may-enter).
<!-- /go -->
<!-- rust -->
A panel needs an access rule. The rule is an argument of `Panel::new`, so a panel can't be made without one.
`larakit install` writes a rule that lets in people who are logged in.

The access rule runs first, for every address of the panel, before anything else of Larakit. A visitor it refuses
gets 403, or with `.auth(...)` or `.login(...)` a guest is sent to the sign-in page, and the panel's requests answer 401. See
[Permissions](permissions.md#who-may-enter).
<!-- /rust -->

### Every check runs on the server

Each address checks for itself: the screen, the record, the action, the field, the widget, the page. The UI hides
what the visitor may not do, but hiding a button is never the check. The tests fail when a new address of the
panel answers without asking for its permission. See [Permissions](permissions.md).

The server also decides what a form may write:

- A field that the form does not declare is never written, whatever the request sends. Keys that are no field of
  the form are dropped before your input struct sees them, so a struct with more fields than the form is safe too.
- A field that is hidden or disabled for the visitor keeps its value: a new record gets the default, an old one keeps
  what it had.
- A password field is never sent to the browser.
- Conditions such as "show this field when another one says so" only help in the browser. The form's rules still
  validate everything.
- The same holds for the form of a page: a field the visitor may not see isn't sent to them, and one they may not
  change keeps the value your load function gives. An action's form is for everyone who may run the action, so its
  fields can't have <!-- go -->`AllowSee`, `AllowChange`, `HiddenOn` or `DisabledOn`<!-- /go --><!-- rust -->`allow_see`, `allow_change`, `hidden_on` or `disabled_on`<!-- /rust -->; the panel refuses to start with them.
- The options of a select that asks the server are only for those who fill in the form. Someone who may only look
  gets the labels of what a record they see already has, so nobody can list your users through an "Author" field.
  A table filter's options are for everyone who sees the table, as the filter is.
- A widget that lists the records of a screen (<!-- go -->`Screen("orders")`<!-- /go --><!-- rust -->`.screen("orders")`<!-- /rust -->) is shown only to visitors who may see that screen.

### Forged requests

Every request that changes something, such as saving, deleting, running an action or uploading, must carry the
session's CSRF token. The panel's routes run in your application's `web` middleware, which checks the token
(<!-- go -->`middleware.ValidateCSRFToken`<!-- /go --><!-- rust -->`PreventRequestForgery`<!-- /rust -->). The UI sends it in the `X-XSRF-TOKEN`
header, read from the `XSRF-TOKEN` cookie. If the token has expired, the UI asks for a new one once and tries again.
"Log out" is a POST, so another site can't sign people out with a link.

Keep the panel's path out of the exceptions of the CSRF middleware.

### Headers

Larakit adds these headers to the panel's answers, unless the answer has them already:

| Header | Value | What it does |
|---|---|---|
| `Content-Security-Policy` | see below, on the panel's page | Lets the page run only its own scripts |
| `X-Content-Type-Options` | `nosniff` | The browser trusts the declared type of a file and doesn't guess |
| `X-Frame-Options` | `DENY` | No other site can show the panel in a frame, so nobody can trick a click |
| `Referrer-Policy` | `same-origin` | Addresses of the panel are not sent to other sites |
| `Cache-Control` | `no-store`, on the API | What an admin saw is not kept in the browser's cache, such as on a shared computer |

The panel's page itself is sent with `Cache-Control: no-cache`, and its scripts and styles have addresses that change
when the files do.

### Content Security Policy

The panel's page is sent with this policy, <!-- go -->`larakit.DefaultCSP`<!-- /go --><!-- rust -->`larakit::CSP`<!-- /rust -->:

```text
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:;
font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self';
frame-ancestors 'none'
```

Only scripts from your own site run, so text that someone saved in a record can't become a script. Pictures may come
from any `https:` address. Plugins' scripts are served from your site too, so they fit the policy.

You can replace it with <!-- go -->`CSP`<!-- /go --><!-- rust -->`.csp(...)`<!-- /rust -->. Widen it rather than drop it, such as to load fonts from another
site:

```go
CSP: strings.Replace(larakit.DefaultCSP, "font-src 'self' data:", "font-src 'self' data: https://fonts.example.com", 1),
```

```rust
.csp(larakit::CSP.replace("font-src 'self' data:", "font-src 'self' data: https://fonts.example.com"))
```

<!-- go -->
`"-"` sends none.
<!-- /go -->
<!-- rust -->
An empty policy sends none.
<!-- /rust -->

### Uploads that can't run

[File uploads](resources/uploads.md) are checked and stored with care:

- The server checks the size (10 MB unless you set <!-- go -->`MaxSize`<!-- /go --><!-- rust -->`max_size`<!-- /rust -->) and the kind of file, detected from
  its bytes, not from its name.
- Files are stored under random names, in the screen's directory or the one you set.
- Only visitors who may create or update records may upload.
- The session remembers the last 50 files each visitor uploaded. A form may only point at those and at the files the
  record already has, so nobody can attach another person's file by guessing its path.
- A file is sent only from its field's directory, and only when it belongs to a record the visitor may see (with
  the screen's <!-- go -->`Query`<!-- /go --><!-- rust -->`.query(...)`<!-- /rust --> and record rule) in a field they see, or when they uploaded it themselves. Knowing a path is
  not enough.
- Kinds of file that a browser runs, such as HTML, SVG, XML and JavaScript, are refused unless the field names that
  exact kind in <!-- go -->`Accept`<!-- /go --><!-- rust -->`.accept(...)`<!-- /rust -->. `image/*` never lets an SVG in.
- Pictures (PNG, JPEG, GIF, WebP) are shown; every other file is downloaded. Both are sent with
  `Content-Security-Policy: sandbox` and `nosniff`, so an uploaded HTML page or script can't run on your site.

### Rich text

The HTML of a [rich editor](resources/fields.md#rich-editor) is cleaned on the server before it is validated, with
the same list of tags the panel allows. Scripts, styles, frames, event attributes and `javascript:` links never reach
your models, even when the request didn't come from the panel.

### Two people editing one record

Each form remembers the version of the record it opened. When it is saved, the server compares it with the record as
it is now, in one transaction on a locked row. If someone else changed it in between, nothing is written: the answer
is 409 with the current values, and the form says so instead of overwriting their work. A save without a version is
refused with 428.

### Plugins

A plugin runs with your application's full rights, on the server and in the browser. Its manifest's `permissions`
tell people what it does; they don't limit it. Install only plugins you trust. A plugin's own routes are reachable
only for people that <!-- go -->`Access`<!-- /go --><!-- rust -->the access rule<!-- /rust --> lets in, but they check permissions for themselves. See [Plugins](plugins.md#routes).

### Roles

On top of [the rules of roles](permissions.md#the-roles-screen), ids are compared as a database may compare them:
`"7 "` and `"7"` are the same person, so nobody gets past "you can't change your own roles" with a space or another
letter case. Screens can't be named `page` or `widget`, whose permissions would share names with those of pages and
widgets.

### What we tried

[`protocol/conformance/attacks.json`](../protocol/conformance/attacks.json) holds what someone might try to get more
than they were given, and the tests run it: every address without a role, a role that may only look trying to
write, people giving themselves roles or a stronger role, growing their own role or one stronger than them, records a
rule hides, files without a record, and searches that are too long. A new way in becomes a new case there.

Some things are known and left as they are:

- **Counts.** A record rule (<!-- go -->`AllowViewRecord`<!-- /go --><!-- rust -->`allow_view_record`<!-- /rust -->) runs for each record shown, so the number of records and the pages of
  a table, and what a search finds, still count records it hides. Use <!-- go -->`Query`<!-- /go --><!-- rust -->`.query(...)`<!-- /rust --> for records that some visitors must not
  know about at all.
- **A preview** of a role gives that role's permissions, but your rules in code still see who the visitor really is.

## What is still your application's job

Larakit protects the panel. The application around it decides the rest:

- **HTTPS.** Serve the application over HTTPS only, and set the session cookie to be sent only over HTTPS. Without
  it, someone on the same network can read the session and act as the admin.
- **Signing in.** With <!-- go -->`Auth`<!-- /go --><!-- rust -->`.auth(...)`<!-- /rust -->, the panel signs people in with your application's session guard. It allows
  five wrong passwords a minute for an email from one address, and five reset emails a minute from one address. Its
  pages send the same security headers as the panel. Without it, your application signs people in, at
  the <!-- go -->`Login`<!-- /go --><!-- rust -->`.login(...)`<!-- /rust --> address: limit how often someone may try a password there. Either way, consider a second
  factor for admins.
- **Trusted proxies.** Behind a load balancer or a proxy, tell the application which proxies to trust, so that it
  knows the visitor's real address and whether the request came over HTTPS. The addresses of Larakit's own files leave the host
  out, so they work either way.
- **Who is an admin.** <!-- go -->`Access`, `Can`<!-- /go --><!-- rust -->The access rule, `.can(...)`<!-- /rust --> and roles are code of yours. Test them like any other code, such as that a
  visitor who is not an admin gets 403.
- **Old files.** A file that is replaced, or whose record is deleted, stays on the disk. Delete it yourself when you
  need to.
- **A record of changes.** Larakit doesn't log who changed what. Add it in your form functions and actions if you need
  one.
