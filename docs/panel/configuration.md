---
title: Configuration
description: Every setting of a panel, from its name and address to the user menu, links and notifications.
---

# Configuration

A panel has a name, an address and a rule for who may enter. Everything else is optional: sign-in, the screens and
the dashboard, a logo, the user menu, links, a bell for notifications and more. This page lists every setting and
explains the ones that have no page of their own.

<!-- go -->
A panel is a `*larakit.Panel` struct: you name the fields you set. `npx larakit install` writes one in
`admin/admin.go`.
<!-- /go -->
<!-- rust -->
A panel is a builder: `Panel::new` takes the three required settings, and a method adds each of the others.
`npx larakit install` writes one in `src/admin.rs`.
<!-- /rust -->

## A complete panel

Here is the panel of a blog. It has its own sign-in page, a logo, a user menu, a link to the website, and a bell that
lists the comments that wait for approval:

```go
// admin/admin.go
package admin

import (
	"context"
	"strconv"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
		User: func(r *web.Request) *larakit.Visitor {
			user := auth.User[models.User](r)
			if user == nil {
				return nil
			}
			return &larakit.Visitor{Name: user.Name, Detail: user.Email}
		},
		UserMenu: []larakit.Link{
			{Label: "Help", Href: "https://example.com/help", Icon: "help"},
		},
		Links: []larakit.Link{
			{Label: "Website", Href: "/", Icon: "globe", IconOnly: true},
		},
		Notifications: &larakit.Notifications{
			List: waitingComments,
			Read: func(ctx context.Context, ids []string, all bool) error { return nil },
			Poll: time.Minute,
		},
		Logo:     "/img/logo.svg",
		LogoDark: "/img/logo-dark.svg",
		Screens:  []larakit.Screen{Posts(), Comments()},
	}
}

// waitingComments are the bell's notifications: the newest comments that wait for approval.
func waitingComments(ctx context.Context) ([]larakit.Notification, error) {
	comments, err := model.Query[models.Comment]().
		WhereEq("approved", false).
		Latest("created_at").
		Limit(20).
		Get(ctx)
	if err != nil {
		return nil, err
	}
	list := make([]larakit.Notification, 0, len(comments))
	for _, c := range comments {
		id := strconv.FormatInt(c.ID, 10)
		list = append(list, larakit.Notification{
			ID:    id,
			Title: "New comment",
			Body:  c.Body,
			Icon:  "message",
			Color: "info",
			Href:  "/admin/comments/" + id,
			At:    c.CreatedAt,
		})
	}
	return list, nil
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status"))
}

func Comments() *larakit.Resource[models.Comment] {
	return larakit.For[models.Comment]("comments", "Comments").
		Icon("message").
		Columns(larakit.Text("body", "Comment"))
}
```

```rust
// src/admin.rs
use std::time::Duration;

use larakit::{Link, Notification, Notifications, Panel, Resource, Visitor, text};
use laravel::http::Request;

use crate::models::{Comment, Post, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .user(|request| async move {
            let user: Option<User> = request.user().await?;
            Ok(user.map(|u| Visitor {
                name: u.name,
                detail: u.email,
                ..Default::default()
            }))
        })
        .user_menu([Link::new("Help", "https://example.com/help").icon("help")])
        .links([Link::new("Website", "/").icon("globe").icon_only()])
        .notifications(
            Notifications::new(waiting_comments, |_request, _ids, _all| async { Ok(()) })
                .poll(Duration::from_secs(60)),
        )
        .logo("/img/logo.svg")
        .logo_dark("/img/logo-dark.svg")
        .screen(posts())
        .screen(comments())
}

/// The bell's notifications: the newest comments that wait for approval.
async fn waiting_comments(_request: Request) -> laravel::Result<Vec<Notification>> {
    let comments = Comment::query()
        .filter(Comment::approved.eq(false))
        .order_by(Comment::created_at.desc())
        .limit(20)
        .get()
        .await?;
    Ok(comments
        .into_iter()
        .map(|c| Notification {
            id: c.id.to_string(),
            title: "New comment".into(),
            body: c.body,
            icon: "message".into(),
            color: "info".into(),
            href: format!("/admin/comments/{}", c.id),
            at: c.created_at,
            read: false,
        })
        .collect())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
}

pub fn comments() -> Resource<Comment> {
    Resource::new("comments", "Comments", Comment::query)
        .icon("message")
        .columns([text("body", "Comment", |c: &Comment| c.body.clone())])
}
```

Open `/admin` as a guest and you land on the panel's sign-in page, with the logo. Once you are signed in, the menu
has Posts and Comments, and the topbar has a globe that opens the website, a bell with the number of comments that
wait, and your name. Your name opens the user menu: "Profile", "Help" and "Log out".

## All settings

<!-- go -->
| Field | What it does |
|---|---|
| `Name` | The name in the browser's tab, and at the top of the menu when there is no logo. Required |
| `Path` | Where the panel lives, such as `/admin`. Required. See [Name and path](#name-and-path) |
| `Access` | Who may enter. Required. See [Access](#access) |
| `Auth` | Who signs people in. See [Signing in](#signing-in) |
| `User` | Who is using the panel. Turns on the user menu. See [The user menu](#the-user-menu) |
| `UserMenu` | More lines for the user menu |
| `Links` | Buttons in the topbar. See [Links](#links) |
| `TopbarActions` | Buttons in the topbar that run code on the server. See [Topbar and render hooks](hooks.md#topbar-actions) |
| `Hooks` | Your own elements in named places of the layout. See [Topbar and render hooks](hooks.md#render-hooks) |
| `Notifications` | A bell in the topbar. See [Notifications](#notifications) |
| `Logo`, `LogoDark` | A picture in place of the name, and the one for dark mode. See [Logo](#logo) |
| `Icons` | Icons of your own. See [Navigation](navigation.md#icons-of-your-own) |
| `Screens` | The [resources](../resources/overview.md), in the order of the menu |
| `Dashboard` | The widgets of the first page. See [Dashboards](../dashboards.md) |
| `Dates` | A date filter on the dashboard, with this many last days. See [Dashboards](../dashboards.md#the-date-filter) |
| `Pages` | Pages of their own in the menu. See [Pages](pages.md) |
| `Theme` | Colors, fonts and dark mode. See [Themes and layout](themes-and-layout.md) |
| `Layout` | Where the menu sits, where forms open, and more. See [Themes and layout](themes-and-layout.md#layout) |
| `Parts` | Parts of the layout drawn by components of your own. See [Layout parts](parts.md) |
| `Locale`, `LocaleOf` | The language of the panel, or one for each visitor. See [Localization](localization.md) |
| `LangDir`, `LangFS`, `Translations`, `TranslationsOf` | Texts of your own, and languages of your own. See [Localization](localization.md#changing-texts) |
| `CSP` | A Content Security Policy for the panel's answers; none unless you set it. See [Content Security Policy](#content-security-policy) |
| `Can` | Permissions by name. See [Permissions](../permissions.md#permissions-by-name) |
| `Roles` | Roles kept in the database, in place of `Can`. See [Permissions](../permissions.md#roles-in-the-database) |
| `Plugins` | Plugins. See [Plugins](../plugins.md) |

A few settings are methods, which you call on the panel before you return it:

| Method | What it does |
|---|---|
| `RolesScreen(...)` | A screen to manage roles. See [The Roles screen](../permissions.md#the-roles-screen) |
| `Tenancy(...)` | Teams or workspaces with a switcher. See [Multi-tenancy](tenancy.md) |
| `TopbarAction(...)`, `RenderHook(...)` | Add to `TopbarActions` and `Hooks`. See [Topbar and render hooks](hooks.md) |
| `Check()` | Checks the panel. See [Checking a panel](#checking-a-panel) |
| `Permissions()` | Lists every permission of the panel. See [Permissions](../permissions.md#permissions-by-name) |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Panel::new(name, path, access)` | The name in the browser's tab and at the top of the menu, where the panel lives, and who may enter. See [Name and path](#name-and-path) and [Access](#access) |
| `.auth(...)` | Who signs people in. See [Signing in](#signing-in) |
| `.user(...)` | Who is using the panel. Turns on the user menu. See [The user menu](#the-user-menu) |
| `.user_menu([...])` | More lines for the user menu |
| `.links([...])` | Buttons in the topbar. See [Links](#links) |
| `.topbar_action(...)`, `.topbar_actions([...])` | Buttons in the topbar that run code on the server. See [Topbar and render hooks](hooks.md#topbar-actions) |
| `.render_hook(name, item)` | Your own elements in named places of the layout. See [Topbar and render hooks](hooks.md#render-hooks) |
| `.notifications(...)` | A bell in the topbar. See [Notifications](#notifications) |
| `.logo(path)`, `.logo_dark(path)` | A picture in place of the name, and the one for dark mode. See [Logo](#logo) |
| `.icon(name, path)` | Icons of your own. See [Navigation](navigation.md#icons-of-your-own) |
| `.screen(screen)` | The [resources](../resources/overview.md), in the order of the menu |
| `.dashboard([...])` | The widgets of the first page. See [Dashboards](../dashboards.md) |
| `.dates(days)` | A date filter on the dashboard, with this many last days. See [Dashboards](../dashboards.md#the-date-filter) |
| `.page(page)` | Pages of their own in the menu. See [Pages](pages.md) |
| `.theme(...)` | Colors, fonts and dark mode. See [Themes and layout](themes-and-layout.md) |
| `.layout(...)` | Where the menu sits, where forms open, and more. See [Themes and layout](themes-and-layout.md#layout) |
| `.part(name, component)` | A part of the layout drawn by a component of your own. See [Layout parts](parts.md) |
| `.locale(code)`, `.locale_by(...)` | The language of the panel, or one for each visitor. See [Localization](localization.md) |
| `.lang_dir(dir)`, `.no_lang_dir()`, `.lang_fs(...)`, `.translations(...)`, `.translations_by(...)` | Texts of your own, and languages of your own. See [Localization](localization.md#changing-texts) |
| `.csp(policy)` | A Content Security Policy for the panel's answers; none unless you set it. See [Content Security Policy](#content-security-policy) |
| `.can(...)` | Permissions by name. See [Permissions](../permissions.md#permissions-by-name) |
| `.roles(...)` | Roles kept in the database, in place of `.can(...)`. See [Permissions](../permissions.md#roles-in-the-database) |
| `.roles_screen()`, `.roles_screen_with(...)` | A screen to manage roles. See [The Roles screen](../permissions.md#the-roles-screen) |
| `.tenancy(...)` | Teams or workspaces with a switcher. See [Multi-tenancy](tenancy.md) |
| `.plugin(plugin)` | Plugins. See [Plugins](../plugins.md) |
| `.check()` | Checks the panel. See [Checking a panel](#checking-a-panel) |
| `.permissions()` | Lists every permission of the panel. See [Permissions](../permissions.md#permissions-by-name) |

Call `.screen(...)`, `.page(...)` and `.plugin(...)` once for each screen, page or plugin. `.user_menu(...)`,
`.links(...)` and `.dashboard(...)` take the whole list at once.
<!-- /rust -->

## Name and path

The path is made of lowercase letters, digits and dashes, in one or more parts that each start with `/`: `/admin`,
`/backoffice`, `/blog/admin`. Any other path stops the application.

Every address of the panel is below its path: the dashboard at `/admin`, a screen at `/admin/posts`, a record at
`/admin/posts/7`, its form at `/admin/posts/7/edit`. Its JSON requests go to `/admin/api/...`.

## Access

The access rule runs on every request to the panel. It decides who may enter at all; [permissions](../permissions.md)
decide what they may do inside.

<!-- go -->
A panel without `Access` refuses to start: registering it fails with `larakit: Panel.Access is required`. So a panel
is never open by accident. `auth.Check(r)` lets in everyone who is signed in. A rule can ask more, such as whether
the user belongs to the team with id 1:

```go fragment
Access: func(r *web.Request) bool {
	user := auth.User[models.User](r)
	return user != nil && user.TeamID != nil && *user.TeamID == 1
},
```
<!-- /go -->
<!-- rust -->
`Panel::new` takes it as its third argument, so a panel is never open by accident.
`larakit::user_id(request)` gives the id of the user signed in on the request, or `None` for a guest. A rule can ask
more, such as whether the id is on a list:

```rust fragment
const ADMINS: &[&str] = &["1", "2"];

Panel::new("Blog", "/admin", |request| {
    larakit::user_id(request).is_some_and(|id| ADMINS.contains(&id))
})
```

The rule is not async, so it can't load the user from the database. Keep finer rules for
[permissions](../permissions.md).
<!-- /rust -->

A visitor the rule refuses gets 403, unless the panel has a sign-in: then a guest goes to the sign-in page.

## Signing in

One setting says who signs people in: the panel's own sign-in page, with "Forgot your password?" and a profile page,
which `npx larakit install` sets up, or your application's own sign-in page. Without it, every visitor that the access
rule refuses gets a 403 page. [Signing in](sign-in.md) explains both, and every option.

## The user menu

<!-- go -->
`User` says who is using the panel. With it, the topbar has a menu with the person's name, a line below it and a
picture. Without it, or when it returns nil, there is no user menu.
<!-- /go -->
<!-- rust -->
`.user(...)` says who is using the panel. With it, the topbar has a menu with the person's name, a line below it and
a picture. Without it, or when it returns `None`, there is no user menu.
<!-- /rust -->
With the panel's own sign-in, the menu is there even without it, with the name and email of the user.

<!-- go -->
| Field of `Visitor` | What it is |
|---|---|
| `Name` | The person's name |
| `Detail` | A line below the name, such as an email address |
| `Avatar` | The address of a picture. Without one, the initials are shown |
<!-- /go -->
<!-- rust -->
| Field of `Visitor` | What it is |
|---|---|
| `name` | The person's name |
| `detail` | A line below the name, such as an email address |
| `avatar` | The address of a picture. Without one, the initials are shown |
<!-- /rust -->

The lines you add to the user menu are [links](#links). They come between "Profile" and "Log out", which the sign-in
adds.

## Links

Links are buttons in the topbar. Each has a label and an address: a path on this site such as `/admin/posts` or `/`,
or an address that starts with `https://`. A link without a label, with any other kind of address, or with an unknown
icon stops the application.

<!-- go -->
| Field of `Link` | What it does |
|---|---|
| `Label` | The text. Required |
| `Href` | Where it goes. Required |
| `Icon` | A [built-in icon](navigation.md#built-in-icons) or one of your own |
| `IconOnly` | Shows only the icon, with the label as a tooltip |
| `Post` | Sends a POST with the CSRF token instead of opening the address. `Href` must then be a path on this site |
| `Color`, `Variant`, `Size` | How the button looks. See [Topbar and render hooks](hooks.md#topbar-links) |
| `Badge`, `BadgeColor` | A small badge on the button |
| `Allow` | Who sees the link. The default is everyone in the panel |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Link::new(label, href)` | The text, and where it goes. Both required |
| `.icon(name)` | A [built-in icon](navigation.md#built-in-icons) or one of your own |
| `.icon_only()` | Shows only the icon, with the label as a tooltip |
| `.post()` | Sends a POST with the CSRF token instead of opening the address. The address must then be a path on this site |
| `.color(...)`, `.variant(...)`, `.size(...)` | How the button looks. See [Topbar and render hooks](hooks.md#topbar-links) |
| `.badge(text)`, `.badge_color(...)` | A small badge on the button |
| `.allow(...)` | Who sees the link. The default is everyone in the panel |
<!-- /rust -->

A rule on a link only hides it. The page it points to must check for itself.

## Logo

Without a logo, the panel shows its name at the top of the menu. A logo puts a picture there instead, and the dark
one is used in dark mode. Each is a path on your own site, starting with `/`, such as a file in your application's
`public` folder; another site's address stops the application. When the menu is narrowed to icons, the first letter
of the name shows instead.

The picture in the browser's tab is your application's: a `<link rel="icon">` in the root view that the panel's pages
are drawn in.

## Notifications

The bell in the topbar shows a count of unread notifications, and lists them when it is clicked. Your application keeps
them; Larakit asks for them and tells you which ones were read.

<!-- go -->
| Field | What it does |
|---|---|
| `List` | The visitor's notifications, newest first. At most 100 are shown. Required |
| `Read` | Marks the visitor's notifications as read: the ones in `ids`, or all of them when `all` is true. Required |
| `Poll` | Looks for new ones this often. Without it, only when a page of the panel opens |

A `Notification` has `ID`, `Title`, `Body`, `Icon`, `Color`, `Href`, `At` and `Read`. A notification without `At`
gets the current time.
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Notifications::new(list, read)` | `list` gives the visitor's notifications, newest first; at most 100 are shown. `read` marks the visitor's notifications as read: the ones in `ids`, or all of them when the third argument is true |
| `.poll(every)` | Looks for new ones this often. Without it, only when a page of the panel opens |

A `Notification` has `id`, `title`, `body`, `icon`, `color`, `href`, `at` and `read`. Set `at` yourself.
<!-- /rust -->

The color is one of `gray`, `primary`, `info`, `success`, `warning` or `danger`. The address is one as for a
[link](#links); a click opens it and marks the notification as read.

Both functions must only touch the visitor's own notifications. In the example above, the list is the comments that
wait for approval, so a notification goes away once its comment is approved, and there is nothing to mark. An
application that keeps notifications in a table marks them there.

The bell has a permission of its own, `notifications`. See [Permissions](../permissions.md#permissions-by-name).

## Content Security Policy

Larakit sends no Content Security Policy of its own. The panel's pages are drawn by your root view and your Vite
bundle, so only your application knows what they load. Give the panel a policy, and every answer of the panel
carries it:

```go fragment
CSP: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
```

```rust fragment
.csp("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
```

This one fits a built app; it blocks Vite's dev server. A policy that your own middleware sets wins over this one.
[Security](../security.md#content-security-policy) explains which policy fits, in development and in production, and
what else the panel sends.

## Checking a panel

When the application starts, it checks the panel: the path, the access rule, the sign-in, the theme and layout, every
screen, page, widget, link, icon and plugin. A panel that fails stops the application with a message that names the
problem. Call the same check in a test, so a mistake shows before you deploy:

```go fragment
// admin/admin_test.go
package admin

import "testing"

func TestPanel(t *testing.T) {
	if err := Panel().Check(); err != nil {
		t.Fatal(err)
	}
}
```

```rust fragment
// at the end of src/admin.rs
#[cfg(test)]
mod tests {
    #[test]
    fn panel_is_valid() {
        super::panel().check().unwrap();
    }
}
```

<!-- go -->
`larakit.Version()` gives the version of Larakit the application runs, such as for a line in the footer.
<!-- /go -->
<!-- rust -->
`larakit::version()` gives the version of Larakit the application runs, such as for a line in the footer.
<!-- /rust -->
