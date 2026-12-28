---
title: Topbar and render hooks
description: Links and actions in the topbar, and buttons, badges, banners and text in the 24 render hooks of the panel.
---

# Topbar and render hooks

The panel has places where you can add things of your own without replacing any part of it: links and actions in
the topbar, and 24 named spots, render hooks, around the menu, the tables, the forms, the page and the sign-in form.
Fill them from the server code with ready-made items, or with React components from a plugin.

## Topbar links

Links are buttons in the topbar. Each one opens an address, or posts to a path of your site:

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Links: []larakit.Link{
			{Label: "Docs", Href: "https://larakit.com/docs", Icon: "book", Variant: "outline", Badge: "New", BadgeColor: "success"},
			{Label: "Drafts", Href: "/admin/posts?filter.status=draft", Icon: "file", Variant: "ghost"},
			{Label: "Clear cache", Href: "/cache/clear", Icon: "refresh", Variant: "ghost", IconOnly: true, Post: true},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Link, Panel};

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some()).links([
        Link::new("Docs", "https://larakit.com/docs")
            .icon("book")
            .outline()
            .badge("New")
            .badge_color("success"),
        Link::new("Drafts", "/admin/posts?filter.status=draft")
            .icon("file")
            .ghost(),
        Link::new("Clear cache", "/cache/clear")
            .icon("refresh")
            .ghost()
            .icon_only()
            .post(),
    ])
}
```

The topbar then shows "Docs" with a green "New" badge, "Drafts", which opens the posts list filtered to drafts, and
a refresh icon that posts to `/cache/clear` with the CSRF token.

<!-- go -->
| Field | What it does |
|---|---|
| `Label` | The text. With `IconOnly`, the tooltip |
| `Href` | A path on this site, such as `/admin/posts`, or an address that starts with `https://` |
| `Icon` | An icon of the panel |
| `Color` | `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` or `cyan` |
| `Variant` | `solid`, `soft`, `outline`, `ghost` or `link` |
| `Size` | `xs`, `sm`, `md` or `lg` |
| `Badge`, `BadgeColor` | A small badge on the button, and its color |
| `IconOnly` | Shows only the icon. Needs `Icon` |
| `Post` | Sends a `POST` with the CSRF token instead of opening the address. `Href` must be a path on this site |
| `Allow` | Decides per request who sees the link |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Link::new(label, href)` | The text, and a path on this site, such as `/admin/posts`, or an address that starts with `https://` |
| `.icon(name)` | An icon of the panel |
| `.color(tone)` | `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` or `cyan` |
| `.variant(v)`, `.solid()`, `.soft()`, `.outline()`, `.ghost()`, `.link()` | The button's style |
| `.size(size)` | `xs`, `sm`, `md` or `lg` |
| `.badge(text)`, `.badge_color(tone)` | A small badge on the button, and its color |
| `.icon_only()` | Shows only the icon, with the label as its tooltip. Needs `.icon(...)` |
| `.post()` | Sends a `POST` with the CSRF token instead of opening the address. The address must be a path on this site |
| `.allow(\|request\| ...)` | Decides per request who sees the link |
<!-- /rust -->

The same links work in the user menu: see [Configuration](../configuration/user-menu.md#the-user-menu).

## Topbar actions

A topbar action is a button that runs your server code, like a row's action does: it can ask first, show a form in
a dialog or a drawer, and answer with a message.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

// Announcement is what the announce form sends.
type Announcement struct {
	Text string `json:"text"`
}

func (a *Announcement) Rules() validation.Rules {
	return validation.For(a, rule.Field(&a.Text, rule.Required, rule.Max(500)))
}

func Panel() *larakit.Panel {
	panel := &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
	}
	return panel.TopbarAction(
		larakit.HeaderAction("sync", "Sync", func(ctx context.Context) (string, error) {
			return "Synced.", nil
		}).Icon("refresh").Soft().Confirm("Sync the shop now?"),
		larakit.HeaderAsk("announce", "Announce", func(ctx context.Context, in Announcement) (string, error) {
			return "Sent: " + in.Text, nil
		}, larakit.Textarea("text").Label("Message").Required()).Icon("message").SlideOver(),
	)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Panel, Textarea};

/// What the announce form sends.
#[laravel::input]
#[validate(anyone)]
pub struct Announcement {
    #[validate(required, max_length(500))]
    pub text: String,
}

pub fn panel() -> Panel {
    let sync = Action::new("sync", "Sync", |_: ()| async { Ok("Synced.".to_owned()) })
        .icon("refresh")
        .soft()
        .confirm("Sync the shop now?");
    let announce = Action::ask(
        "announce",
        "Announce",
        [Textarea::keyed("text").label("Message").required()],
        |_: (), input: Announcement| async move { Ok(format!("Sent: {}", input.text)) },
    )
    .icon("message")
    .slide_over();
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .topbar_actions([sync, announce])
}
```

"Sync" asks before it runs; "Announce" opens a form in a drawer. The answer shows as a message.

Each action has the permission `topbar.action.{name}`, such as `topbar.action.sync`, in the panel's list of
permissions. Someone without it, or whom the action's own authorization refuses, doesn't see the button, and the
server refuses the request with 403. See [Permissions](../users/permissions.md).

## Render hooks

A render hook is a named spot in the panel. Unknown names stop the application when it starts.
`npx larakit hooks list` lists them.

| Area | Hook | Where |
|---|---|---|
| Topbar | `topbar.start` | At the start of the topbar, after the menu button, brand and tenant switcher |
| | `topbar.before-search` | Just before the search |
| | `topbar.after-search` | Just after the search |
| | `topbar.end` | At the end of the topbar (at the bottom of the side menu when the topbar is off) |
| Side menu | `sidebar.header` | At the top of the side menu |
| | `sidebar.nav.start` | In the menu, before its first entry |
| | `sidebar.nav.end` | In the menu, after its last entry |
| | `sidebar.footer` | At the bottom of the side menu |
| Content | `content.start` | Above the screen, dashboard or page |
| | `content.end` | Below the screen, dashboard or page |
| Page header | `page.header.actions.before` | Before the buttons of a screen's or page's heading |
| | `page.header.actions.after` | After those buttons |
| Table | `table.toolbar.start` | At the start of the table's toolbar, before the search and filters |
| | `table.toolbar.end` | At the end of the table's toolbar |
| | `table.before` | Above the table, under its tabs |
| | `table.after` | Below the table, after the pages |
| Form | `form.before` | Above a form's fields |
| | `form.after` | Below a form's fields |
| Record | `infolist.before` | Above the entries of a record's view |
| | `infolist.after` | Below them |
| Body | `body.start` | At the very top of the panel, above the topbar and menu |
| | `body.end` | At the very bottom of the panel |
| Sign-in page | `auth.login.before` | In the sign-in card, above the form |
| | `auth.login.after` | In the sign-in card, below the form |

The side menu's hooks are there only with the menu at the side. The sign-in page's hooks have
[rules of their own](#the-sign-in-page).

### Items from the server

Five kinds of items fill a hook, drawn by Larakit in the panel's style:

<!-- go -->
| Item | Made with | Options |
|---|---|---|
| Button | `larakit.HookButton(label, href)` | `Icon`, `Color`, `Variant`, `Solid`, `Soft`, `Outline`, `Ghost`, `Link`, `Size`, `Badge`, `BadgeColor`, `IconOnly`, `Post` |
| Action | `larakit.HookAction(action)` | Set on the action. Its permission is `hook.action.{name}` |
| Badge | `larakit.HookBadge(label)` | `Icon`, `Color`, `Href` |
| Banner | `larakit.HookBanner(title)` | `Description`, `Icon`, `Color` |
| Text | `larakit.HookText(text)` | `Icon`, `Color` |
<!-- /go -->
<!-- rust -->
| Item | Made with | Options |
|---|---|---|
| Button | `HookItem::button(label, href)` | `.icon`, `.color`, `.variant`, `.solid`, `.soft`, `.outline`, `.ghost`, `.link`, `.size`, `.badge`, `.badge_color`, `.icon_only`, `.post` |
| Action | `HookItem::action(action)` | Set on the action. Its permission is `hook.action.{name}` |
| Badge | `HookItem::badge(label)` | `.icon`, `.color`, `.href` |
| Banner | `HookItem::banner(title)` | `.description`, `.icon`, `.color` |
| Text | `HookItem::text(text)` | `.icon`, `.color` |
<!-- /rust -->

Every item also takes <!-- go -->`Allow`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust -->, which decides per
request who sees it.

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	deploy := larakit.HeaderAction("deploy", "Deploy", func(ctx context.Context) (string, error) {
		return "Deploy started.", nil
	}).Icon("send").Color("success").Confirm("Deploy the current build?")

	panel := &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
	}
	return panel.
		RenderHook("topbar.start", larakit.HookBadge("Staging").Icon("flag").Color("warning")).
		RenderHook("page.header.actions.after", larakit.HookAction(deploy)).
		RenderHook("form.before",
			larakit.HookBanner("Maintenance tonight").
				Description("Saving pauses for a few minutes at 02:00 UTC.").
				Icon("warning").Color("warning"),
		).
		RenderHook("sidebar.footer", larakit.HookButton("Help", "/help").Icon("book").Ghost()).
		RenderHook("body.end",
			larakit.HookText("Build 42").Icon("code").Color("gray").
				Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" }),
		)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{HookItem, Panel};

pub fn panel() -> Panel {
    let deploy = Action::new("deploy", "Deploy", |_: ()| async {
        Ok("Deploy started.".to_owned())
    })
    .icon("send")
    .color("success")
    .confirm("Deploy the current build?");

    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .render_hook(
            "topbar.start",
            HookItem::badge("Staging").icon("flag").color("warning"),
        )
        .render_hook("page.header.actions.after", HookItem::action(deploy))
        .render_hook(
            "form.before",
            HookItem::banner("Maintenance tonight")
                .description("Saving pauses for a few minutes at 02:00 UTC.")
                .icon("warning")
                .color("warning"),
        )
        .render_hook(
            "sidebar.footer",
            HookItem::button("Help", "/help").icon("book").ghost(),
        )
        .render_hook(
            "body.end",
            HookItem::text("Build 42")
                .icon("code")
                .color("gray")
                .allow(|request| larakit::user_id(request) == Some("1")),
        )
}
```

The topbar now starts with a yellow "Staging" badge, every screen's heading has a "Deploy" button that asks first,
every form has a warning banner above its fields, and the user with id 1 sees "Build 42" at the bottom.

<!-- go -->
`Hooks` on the panel holds the same as a list of `larakit.RenderHook{Name, Items}`, if you prefer to set it in the
struct.
<!-- /go -->

An action in a hook runs like a topbar action, needs the permission `hook.action.{name}`, and its name must differ
from every other action in the hooks, also those of the panel's plugins.

A plugin can bring items for any hook too, without any React: see
[Items in the render hooks](../plugins/server-part.md#items-in-the-render-hooks).

### The sign-in page

`auth.login.before` and `auth.login.after` are inside the card of the panel's own
[sign-in page](../configuration/sign-in.md), above and below its form. Here they say who the page is for, and add a
second way to sign in:

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	panel := &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
	}
	return panel.
		RenderHook("auth.login.before", larakit.HookText("For the people of the shop.")).
		RenderHook("auth.login.after",
			larakit.HookText("or"),
			larakit.HookButton("Sign in with Google", "/auth/google/redirect").Outline(),
		)
}
```

```rust
// src/admin.rs
use larakit::{HookItem, Panel};

use crate::models::User;

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .render_hook(
            "auth.login.before",
            HookItem::text("For the people of the shop."),
        )
        .render_hook("auth.login.after", HookItem::text("or"))
        .render_hook(
            "auth.login.after",
            HookItem::button("Sign in with Google", "/auth/google/redirect").outline(),
        )
}
```

[Another way to sign in](../configuration/sign-in.md#another-way-to-sign-in) has the code behind that button.

- Buttons and banners are as wide as the card. Text and badges are centered.
- They take every item except an action. An action there stops the application when it starts, since nobody is signed
  in on that page.
- A button with an address that starts with `https://` opens it in the same tab. Everywhere else in the panel it
  opens a new one.
- Guests see these items. <!-- go -->`Allow`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust --> still decides per
  request who sees one, but there is no user in that request.
- They are drawn only on the panel's own sign-in page. A panel that uses your application's sign-in, or has none, never
  draws them. Filling them there is not an error.

### Components from a plugin

For a hook that needs React of its own, such as a live counter or a small form, a [plugin](../plugins/using.md) draws it.
The plugin lists the hook in `hooks` of its `larakit.json`:

```json
{
  "id": "status",
  "name": "Status",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["go", "rust"],
  "ui": "ui",
  "hooks": ["topbar.after-search", "table.toolbar.end"]
}
```

and gives a component for each in `ui/index.tsx`:

```tsx
import { definePlugin, type PluginHookProps } from '@larakit/react';

function Online({ place }: PluginHookProps) {
    return <span className="muted text-xs">Online{place === 'side' ? ' (menu)' : ''}</span>;
}

function TableNote({ screen }: PluginHookProps) {
    return <span className="muted text-xs">Screen: {screen}</span>;
}

export default () =>
    definePlugin({
        id: 'status',
        hooks: {
            'topbar.after-search': Online,
            'table.toolbar.end': TableNote,
        },
    });
```

Each component gets `hook`, the hook's name, `screen`, the screen it is on (empty elsewhere), and for the topbar's
hooks `place`, `topbar` or `side`. The type is `PluginHookProps`. On the sign-in page a component gets less, and must be
self-contained: see [On the sign-in page](../plugins/browser-part.md#on-the-sign-in-page).

- Server items and several plugins can fill the same hook. The panel's own items come first, then the items of the
  plugins' server parts, then the plugins' components.
- A component that fails is left out; the rest of the panel keeps working.
- A hook that the plugin's `larakit.json` doesn't list is not drawn, and the browser's console names the plugin.

## Which to use

1. A link or a topbar action, for a button in the topbar.
2. An item from the server, for a button, action, badge, banner or text anywhere else.
3. A plugin's component, for a hook that needs React of its own.
4. A [layout part](layout-parts.md), to change how a part of the panel itself is drawn.
