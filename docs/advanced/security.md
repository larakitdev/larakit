---
title: Security
description: What Larakit does to keep a panel safe, and what is still your application's job.
---

# Security

An admin panel can change everything in your application, so Larakit is safe by default. You don't turn any of the
protections below on. This page says what each one does, how to change the few you can, and what is left to your
application, such as the panel's Content Security Policy: the panel's pages are Inertia pages that your root view and
your Vite bundle draw, so the policy is yours.

To report a security problem, please don't open a public issue. [SECURITY.md](../../SECURITY.md) explains how to report
it privately.

## What Larakit does

### Nobody gets in by accident

<!-- go -->
A panel needs an access rule. A `Panel` without `Access` stops the application from starting, with
`larakit: Panel.Access is required`. `larakit install` writes a rule that lets in people who are logged in.

`Access` runs first, for every address of the panel, before anything else of Larakit. A visitor it refuses gets 403,
or with `Auth` a guest is sent to the sign-in page, and the panel's requests answer 401. See
[Permissions](../users/permissions.md#who-may-enter).
<!-- /go -->
<!-- rust -->
A panel needs an access rule. The rule is an argument of `Panel::new`, so a panel can't be made without one.
`larakit install` writes a rule that lets in people who are logged in.

The access rule runs first, for every address of the panel, before anything else of Larakit. A visitor it refuses
gets 403, or with `.auth(...)` a guest is sent to the sign-in page, and the panel's requests answer 401. See
[Permissions](../users/permissions.md#who-may-enter).
<!-- /rust -->

### Every check runs on the server

Each address checks for itself: the screen, the record, the action, the field, the widget, the page. The UI hides
what the visitor may not do, but hiding a button is never the check. The tests fail when a new address of the
panel answers without asking for its permission. See [Permissions](../users/permissions.md).

The server also decides what a form may write:

- A field that the form does not declare is never written, whatever the request sends. Keys that are no field of
  the form are dropped before your input struct sees them, so a struct with more fields than the form is safe too.
  The items of a [repeater](../forms/fields/repeater.md#who-sees-and-changes-the-rows) are the exception: they are read
  and saved whole, so the rule about who may see or change them belongs to the repeater.
- A field that is hidden or disabled for the visitor keeps its value: a new record gets the default, an old one keeps
  what it had.
- A select saves only one of its options, or the value the record has already. For a select of records these are the
  records of its query, so nobody can link a record that the query keeps from them. See
  [Selects and relations](../forms/selects/overview.md#only-the-choices-are-accepted).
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

Larakit adds these headers to every answer of the panel, unless the answer has them already:

| Header | Value | What it does |
|---|---|---|
| `X-Content-Type-Options` | `nosniff` | The browser trusts the declared type of a file and doesn't guess |
| `X-Frame-Options` | `DENY` | No other site can show the panel in a frame, so nobody can trick a click |
| `Referrer-Policy` | `same-origin` | Addresses of the panel are not sent to other sites |
| `X-Robots-Tag` | `noindex` | Search engines leave the panel out, even when a link to it leaks |
| `Cache-Control` | `no-store`, under `/api/` | What an admin saw is not kept in the browser's cache, such as on a shared computer |
| `Content-Security-Policy` | only the one you give the panel | See [below](#content-security-policy) |

"Every answer of the panel" means every answer at the panel's path or under it, and at its own sign-in page wherever
you put it: the pages, the JSON requests, the sign-in and password pages, redirects, `larakit/Error`, and an error page
that your application or the framework draws there, such as the 419 of an expired form. Outside the panel your
application decides; the framework still adds `X-Frame-Options: SAMEORIGIN` and `nosniff` to everything. A header that
the answer already has wins, so a policy that your own middleware sets stays, and so does the `sandbox` policy of an
uploaded file.

[`protocol/conformance/headers.json`](../../protocol/conformance/headers.json) lists these answers, and Larakit's tests
run it.

### Content Security Policy

Larakit sends no Content Security Policy unless you give it one. The panel's pages are drawn by your root view, with
your Vite bundle (and Vite's dev server while you develop), your fonts, and, with server-side rendering, the page's
data in the HTML. Only your application knows all of that, so a policy chosen by Larakit would be wrong for some apps,
and it would break them only at the panel's address, where nobody would look for the cause.

Without a policy, React keeps text that someone saved in a record from running as a script: it escapes every text it
draws, and the panel never builds HTML from a string, with two exceptions, both cleaned. The view of a
[rich editor](../forms/fields/textarea-and-editors.md#rich-editor) is cleaned in the browser and on the server (see
[Rich text](#rich-text)), and the preview of a Markdown field escapes everything and makes links only to safe
addresses.

A policy is the second line, for the day one of those has a hole. We recommend one in production, and
`larakit:doctor` warns when the panel has none there (see [below](#what-doctor-can-see)). There are two ways.

#### A fixed policy on the panel

Give the panel a policy with <!-- go -->`CSP`<!-- /go --><!-- rust -->`.csp(...)`<!-- /rust -->, and every answer of the panel carries it. For an app that
`vite build` built, with Inertia and server-side rendering, this one fits:

```text
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:;
font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self';
frame-ancestors 'none'
```

```go fragment
CSP: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
```

```rust fragment
.csp("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
```

Why it works:

- `script-src 'self'`: the built scripts come from your own site. The page's data that server-side rendering puts in
  the HTML is a `<script type="application/json">`, which the browser never runs, so it needs nothing.
- `style-src 'self' 'unsafe-inline'`: Inertia's progress bar adds a `<style>` tag, and a component's `style` prop
  becomes a `style` attribute in the HTML that server-side rendering sends.
- `img-src ... https:`: pictures, such as avatars, may come from any `https:` address. Name the sites instead if you
  know them.
- `connect-src 'self'`: Inertia's visits and the panel's JSON requests go to your own site.
- `frame-ancestors 'none'` says what `X-Frame-Options: DENY` says, for newer browsers.

If your root view loads fonts from another site, such as `https://fonts.bunny.net`, add it to `style-src` and
`font-src`. If your built files come from a CDN (`ASSET_URL`), add it to `script-src` and `style-src`.

This policy is for a built app. While you develop, scripts and stylesheets come from Vite's dev server at another
address, React Refresh adds a script inside the page, and hot reloading opens a WebSocket; the policy blocks them. Leave the
panel's policy out in development, or use the next way, which works in both.

#### A policy with a nonce, in your middleware

A nonce is a random value that changes with every request. A policy that allows only the scripts carrying it is
stricter than `'self'`, and it works with Vite's dev server too, since the tags that `vite` and the React Refresh
helper write carry the nonce. Write a middleware that makes one, as the framework's Vite guide shows, and add it to
your global middleware. Larakit keeps the policy your middleware sets; leave the panel's own empty.

```go
package security

import (
	"crypto/rand"

	"go.laravel.com/vite"
	"go.laravel.com/web"
)

// ContentSecurityPolicy lets each page run only the scripts that carry the request's nonce.
type ContentSecurityPolicy struct{}

func (ContentSecurityPolicy) Handle(r *web.Request, next web.Next) *web.Response {
	nonce := rand.Text()
	res := next(r.WithContext(vite.WithCSPNonce(r.Context(), nonce)))
	return res.WithHeader("Content-Security-Policy", "script-src 'nonce-"+nonce+"' 'strict-dynamic'; "+
		"object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
}
```

<!-- go -->
Then add it to the global middleware in `bootstrap/app.go`:
<!-- /go -->

```go fragment
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
	m.Global.Append(security.ContentSecurityPolicy{})
},
```

```rust
use laravel::http::{Next, Request, Response, middleware};
use laravel::view;

/// Lets each page run only the scripts that carry the request's nonce.
#[middleware]
pub async fn content_security_policy(request: Request, next: Next) -> Response {
    let nonce = laravel::str::random(32);
    view::use_csp_nonce(&nonce);
    next.run(request).await.with_header(
        "content-security-policy",
        format!(
            "script-src 'nonce-{nonce}' 'strict-dynamic'; object-src 'none'; base-uri 'none'; \
             form-action 'self'; frame-ancestors 'none'"
        ),
    )
}
```

<!-- rust -->
Then add it to the global middleware in `src/app.rs`:
<!-- /rust -->

```rust fragment
.with_middleware(|middleware, _| {
    middleware.append(content_security_policy);
})
```

This policy limits scripts, which is what keeps saved text from running. It leaves styles, pictures and requests
open, so Vite's dev server keeps serving the stylesheet and hot reloading keeps its WebSocket; add `style-src` and
the rest for production if you want them closed too.

A script that you write in your root view, such as one that applies the dark theme before the page draws, needs the
nonce too: <!-- go -->`<script nonce="{{cspNonce}}">`<!-- /go --><!-- rust -->`<script nonce="{{ csp_nonce() }}">`<!-- /rust -->.

#### What doctor can see

<!-- go -->
`larakit:doctor` warns in production when the panel's `CSP` is empty.
<!-- /go -->
<!-- rust -->
`larakit:doctor` warns in production when the panel has no `.csp(...)`.
<!-- /rust -->
A command can't see the headers that your middleware or a proxy adds, so with a policy of your own, as above, the
warning stays and is yours to ignore. It is a warning, not a problem: the command still exits with 0.

### Uploads that can't run

[File uploads](../forms/file-uploads.md) are checked and stored with care:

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

The HTML of a [rich editor](../forms/fields/textarea-and-editors.md#rich-editor) is cleaned on the server before it is validated, with
the same list of tags the panel allows. Scripts, styles, frames, event attributes and `javascript:` links never reach
your models, even when the request didn't come from the panel.

### Previewing a role

Someone who manages roles can [see the panel as a role](../users/role-preview.md) before giving it
to anyone. The preview can't be used to get more than they have:

- It is offered only to someone who sees the Roles screen, and only for a role whose every permission they have.
- While it lasts, every request that would change something is refused, whatever sends it: forms, actions, deletes,
  uploads, imports, the bell's "mark as read", a plugin's routes. Only reading works.
- It is kept in the session, on the server. Nothing the browser sends can start one or keep one alive; it starts and
  ends with a POST and a DELETE to `{path}/preview`, with the CSRF token.
- It ends by itself when the role is deleted or no longer fully the visitor's, so a stale preview never shuts them
  out of the panel.

### Two people editing one record

Each form remembers the version of the record it opened. When it is saved, the server compares it with the record as
it is now, in one transaction on a locked row. If someone else changed it in between, nothing is written: the answer
is 409 with the current values, and the form says so instead of overwriting their work. A save without a version is
refused with 428.

### Plugins

A plugin runs with your application's full rights, on the server and in the browser. Its manifest's `permissions`
tell people what it does; they don't limit it. Install only plugins you trust. A plugin's own routes are reachable
only for people that <!-- go -->`Access`<!-- /go --><!-- rust -->the access rule<!-- /rust --> lets in, but they check permissions for themselves. See [Plugins](../plugins/server-part.md#routes).

### Roles

On top of [the rules of roles](../users/roles.md#the-roles-screen), ids are compared as a database may compare them:
`"7 "` and `"7"` are the same person, so nobody gets past "you can't change your own roles" with a space or another
letter case. Screens can't be named `page` or `widget`, whose permissions would share names with those of pages and
widgets.

### What we tried

[`protocol/conformance/attacks.json`](../../protocol/conformance/attacks.json) holds what someone might try to get more
than they were given, and the tests run it: every address without a role, a role that may only look trying to
write, people giving themselves roles or a stronger role, growing their own role or one stronger than them, records a
rule hides, files without a record, and searches that are too long. A new way in becomes a new case there.

Some things are known and left as they are:

- **Counts.** A record rule (<!-- go -->`AllowViewRecord`<!-- /go --><!-- rust -->`allow_view_record`<!-- /rust -->) runs for each record shown, so the number of records and the pages of
  a table, and what a search finds, still count records it hides. Use <!-- go -->`Query`<!-- /go --><!-- rust -->`.query(...)`<!-- /rust --> for records that some visitors must not
  know about at all.
- **A preview** of a role gives that role's permissions, but your rules in code still see who the visitor really is.
  See [Previewing a role](#previewing-a-role).

## What is still your application's job

Larakit protects the panel. The application around it decides the rest:

- **Content Security Policy.** The panel sends none unless you give it one. See
  [Content Security Policy](#content-security-policy).
- **HTTPS.** Serve the application over HTTPS only, and set the session cookie to be sent only over HTTPS. Without
  it, someone on the same network can read the session and act as the admin.
- **Signing in.** With the panel's own sign-in (<!-- go -->`larakit.Auth[models.User]()`<!-- /go --><!-- rust -->`larakit::auth::<User>()`<!-- /rust -->), the panel signs people in
  with your application's session guard. It allows five wrong passwords a minute for an email from one address, and
  five reset emails a minute from one address. An IPv6 `/64` network counts as one address. Its pages send the same security headers as the panel. With your
  application's sign-in (<!-- go -->`larakit.AppAuth("/login")`<!-- /go --><!-- rust -->`larakit::app_auth("/login")`<!-- /rust -->), your application signs people in: limit how
  often someone may try a password there. Either way, consider a second factor for admins.
- **Other ways in, with passwords off.** A plugin that [turns passwords off](../configuration/sign-in.md#without-passwords)
  does so for this panel's own pages only. The panel uses your application's session, so whoever signs in with a password
  on another sign-in page of your application, or in a second panel that shares the session and still takes passwords, is
  signed in here too. Close those yourself. A password field of a resource, such as one for your users, still saves a
  password. This panel's sign-in just doesn't take it.
- **Callbacks that sign people in.** End them with <!-- go -->`larakit.FinishSignIn`<!-- /go --><!-- rust -->`larakit::finish_sign_in`<!-- /rust -->,
  so that [the hook after a sign-in](../configuration/sign-in.md#after-a-sign-in) runs. A callback that calls the
  framework's own login goes around it, and would go around a second step after the sign-in too.
- **Sessions from before passwords were off.** People who are signed in already stay signed in, also with a session or a
  "Remember me" cookie that they got with a password. If you turn passwords off after a leak, end those sessions
  yourself.
- **Trusted proxies.** Behind a load balancer or a proxy, tell the application which proxies to trust, so that it
  knows the visitor's real address and whether the request came over HTTPS.
- **Who is an admin.** <!-- go -->`Access`, `Can`<!-- /go --><!-- rust -->The access rule, `.can(...)`<!-- /rust --> and roles are code of yours. Test them like any other code, such as that a
  visitor who is not an admin gets 403.
- **Old files.** A file that is replaced, or whose record is deleted, stays on the disk. Delete it yourself when you
  need to.
- **A record of changes.** Larakit doesn't log who changed what. Add it in your form functions and actions if you need
  one.
