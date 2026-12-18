---
title: Navigation
description: How the menu is built, and how to group, order and give icons and badges to its entries, and links in the topbar.
---

# Navigation

The menu lists the dashboard, every screen and every page that the visitor may open. You decide its order, its
groups, its icons and the numbers next to its entries in code. A screen the visitor may not see is left out of the
menu, and its addresses find nothing.

Here is the panel of a blog. Posts, categories and comments sit under a "Blog" heading, users under "Team", and the
comments that wait for approval show as a number next to "Comments":

```go
// admin/admin.go
package admin

import (
	"context"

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
		Screens: []larakit.Screen{
			Posts(),
			Categories(),
			Comments(),
			Users(),
		},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Group("Blog").
		Columns(larakit.Text("title", "Title"))
}

func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Icon("folder").
		Group("Blog").
		Columns(larakit.Text("name", "Name"))
}

func Comments() *larakit.Resource[models.Comment] {
	return larakit.For[models.Comment]("comments", "Comments").
		Icon("message").
		Group("Blog").
		NavigationBadge(func(ctx context.Context) (int, error) {
			return model.Query[models.Comment]().WhereEq("approved", false).Count(ctx)
		}).
		Columns(larakit.Text("body", "Comment"))
}

func Users() *larakit.Resource[models.User] {
	return larakit.For[models.User]("users", "Users").
		Icon("users").
		Group("Team").
		Columns(larakit.Text("name", "Name"), larakit.Text("email", "Email"))
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, text};

use crate::models::{Category, Comment, Post, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .screen(posts())
        .screen(categories())
        .screen(comments())
        .screen(users())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .group("Blog")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
}

pub fn categories() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .icon("folder")
        .group("Blog")
        .columns([text("name", "Name", |c: &Category| c.name.clone())])
}

pub fn comments() -> Resource<Comment> {
    Resource::new("comments", "Comments", Comment::query)
        .icon("message")
        .group("Blog")
        .navigation_badge(|| async {
            Comment::query()
                .filter(Comment::approved.eq(false))
                .count()
                .await
        })
        .columns([text("body", "Comment", |c: &Comment| c.body.clone())])
}

pub fn users() -> Resource<User> {
    Resource::new("users", "Users", User::query)
        .icon("users")
        .group("Team")
        .columns([
            text("name", "Name", |u: &User| u.name.clone()),
            text("email", "Email", |u: &User| u.email.clone()),
        ])
}
```

Open `/admin` and the menu shows a "Blog" heading with Posts, Categories and Comments, each with its icon, and a
"Team" heading with Users. When three comments wait, "Comments" has a 3 next to it.

## Order

The menu follows this order:

1. "Dashboard", with the `home` icon, when the panel has [widgets](../widgets/overview.md). Without widgets there is no
   dashboard, and the panel opens on the first screen.
2. The screens, in the order of <!-- go -->`Screens`<!-- /go --><!-- rust -->the `.screen(...)` calls<!-- /rust -->.
3. The screens of [plugins](../plugins/using.md), in the order of the plugins.
4. The Roles screen, when the panel has [one](../users/roles.md#the-roles-screen).
5. The pages of the panel, in the order of <!-- go -->`Pages`<!-- /go --><!-- rust -->the `.page(...)` calls<!-- /rust -->. See [Pages](pages.md).
6. The pages of plugins.

To change the order, change the order of the screens and pages in code. There is no separate number for it. To put
the groups in another order, such as pages above screens, list them: see [The order of the groups](#the-order-of-the-groups).

## Groups

A screen's group puts it below a heading in the menu. Entries with the same heading are shown together, even when
other entries come between them in code.

Entries without a group come first, with the dashboard. Then come the groups, in the order in which their first entry
appears. A [page](pages.md) and the Roles screen take a group the same way, so they can sit under the same
heading as your screens.

### The order of the groups

To put the groups in another order, list their headings on the panel. A group of pages can then come before a group
of screens:

```go fragment
MenuGroups: []string{"Dashboards", "User management"},
```

```rust fragment
.menu_groups(["Dashboards", "User management"])
```

The listed groups come in that order, after the entries without a group. The groups the list leaves out come after
it, in the order of their first entry. Within a group, the entries keep their order from code. The panel doesn't
start when the list names a heading twice, or one that no screen or page has as its group, so a typo doesn't pass
unseen.

### Groups that fold away

With the `collapsible` layout, a click on a group's heading folds the group away. The browser remembers it for the
next visit. Add this to the panel:

```go fragment
Layout: larakit.Layout{Groups: "collapsible"},
```

```rust fragment
.layout(Layout {
    groups: "collapsible".into(),
    ..Default::default()
})
```

The default is `fixed`: every group stays open. The narrow menu and the menu on top always show every group.

## Icons

A screen's icon is its picture in the menu. Icons are also used by [actions](../actions/overview.md),
[links](#links), notifications, dashboard stats and pages. An icon name that is neither built in nor added by
you stops the application when it starts, so a typo never reaches the browser.

### Built-in icons

| | | | | |
|---|---|---|---|---|
| `archive` | `arrow-left` | `arrow-right` | `bell` | `book` |
| `briefcase` | `calendar` | `cart` | `chart` | `check` |
| `clock` | `code` | `copy` | `credit-card` | `database` |
| `download` | `edit` | `eye` | `file` | `filter` |
| `flag` | `folder` | `gear` | `globe` | `heart` |
| `help` | `home` | `image` | `inbox` | `key` |
| `link` | `list` | `lock` | `logout` | `mail` |
| `map-pin` | `message` | `moon` | `package` | `phone` |
| `plus` | `refresh` | `search` | `send` | `shield` |
| `star` | `sun` | `tag` | `trash` | `truck` |
| `upload` | `user` | `users` | `warning` | `x` |

The list is part of the protocol: <!-- go -->`larakit.Icons`<!-- /go --><!-- rust -->`larakit::ICONS`<!-- /rust -->.

### Icons of your own

Add an icon with a name and the path of an SVG line drawing, 24 by 24: the `d` of a `<path>`. Larakit draws it with
the same stroke as its own icons. Here the posts get a pen:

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
	return &larakit.Panel{
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Icons: map[string]string{
			"pen": "M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
		},
		Screens: []larakit.Screen{
			larakit.For[models.Post]("posts", "Posts").
				Icon("pen").
				Columns(larakit.Text("title", "Title")),
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .icon("pen", "M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z")
        .screen(
            Resource::new("posts", "Posts", Post::query)
                .icon("pen")
                .columns([text("title", "Title", |p: &Post| p.title.clone())]),
        )
}
```

The name is lowercase letters, digits and dashes. The path may hold only letters, digits, spaces, commas, dots and
dashes, so it can't carry anything but a drawing. Use the new name anywhere an icon goes.

## Badges

A screen can show a number next to its name in the menu, such as the comments that wait for approval in the first
example. The function counts and gives the number.

<!-- rust -->
When the count depends on who is signed in or on the active [tenant](tenancy.md), use
`.navigation_badge_with_request(...)`, which gets the request:

```rust
use larakit::Resource;

use crate::models::Order;

pub fn orders() -> Resource<Order> {
    Resource::new("orders", "Orders", Order::query)
        .icon("cart")
        .navigation_badge_with_request(|request| {
            let team = larakit::tenant_id(request)
                .and_then(|id| id.parse::<i64>().ok())
                .unwrap_or_default();
            async move {
                Order::query()
                    .filter(Order::team_id.eq(team))
                    .filter(Order::status.eq("paid"))
                    .count()
                    .await
            }
        })
}
```
<!-- /rust -->
<!-- go -->
The function gets the request's context, so it can count for the visitor who is signed in or for the active
[tenant](tenancy.md).
<!-- /go -->

The menu reads the numbers when the panel opens, on every new page, and after every change made in the panel. A 0
shows nothing, and a visitor who may not see the screen gets no number. The function runs for every screen with a
badge each time, so keep it to one count the database can answer from an index. See [Large tables](../advanced/large-tables.md).

A [badge column](../tables/columns/overview.md) is a different thing: it shows a value in the table as a colored label.

## Side or top

The menu is at the side by default. With the `top` layout it is a row at the top of the page, without group
headings:

```go fragment
Layout: larakit.Layout{Nav: "top"},
```

```rust fragment
.layout(Layout {
    nav: "top".into(),
    ..Default::default()
})
```

The side menu has a button that narrows it to icons, which the browser remembers. An entry without an icon shows its
first letter there, so give every screen an icon if people use the narrow menu. On a small screen the menu is behind a
button, and opens over the page.

[Themes and layout](../styling/themes-and-layout.md#layout) has the other layout settings, such as turning the topbar off.

## Links

Links are buttons in the topbar, next to the search and the bell. A link with an icon shows only the icon, with its
label as a tooltip. The user menu takes links too, above "Log out".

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
	return &larakit.Panel{
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Links: []larakit.Link{
			{Label: "Website", Href: "/", Icon: "globe"},
			{Label: "Drafts", Href: "/admin/posts?filter.status=draft", Icon: "edit"},
			{Label: "Help", Href: "https://example.com/help", Icon: "help",
				Allow: func(ctx context.Context) bool { return auth.ID(ctx) == "1" }},
		},
		UserMenu: []larakit.Link{
			{Label: "Write a post", Href: "/admin/posts/create", Icon: "plus"},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Link, Panel};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .links([
            Link::new("Website", "/").icon("globe"),
            Link::new("Drafts", "/admin/posts?filter.status=draft").icon("edit"),
            Link::new("Help", "https://example.com/help")
                .icon("help")
                .allow(|request| larakit::user_id(request) == Some("1")),
        ])
        .user_menu([Link::new("Write a post", "/admin/posts/create").icon("plus")])
}
```

<!-- go -->
| Field | What it does |
|---|---|
| `Label` | The text. Required |
| `Href` | A path on this site such as `/` or `/admin/posts`, or an address that starts with `https://` |
| `Icon` | A [built-in icon](#built-in-icons) or one of your own |
| `IconOnly` | Shows only the icon, with the label as its tooltip |
| `Color`, `Variant`, `Size` | Draws the link as a button of that look. See [Topbar and render hooks](../styling/render-hooks.md) |
| `Badge`, `BadgeColor` | A small label on the button, such as `New` |
| `Post` | Sends a POST with the CSRF token instead of opening the address. `Href` must then be a path on this site |
| `Allow` | Who sees the link. The default is everyone in the panel |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Link::new(label, href)` | The text, and a path on this site such as `/` or `/admin/posts`, or an address that starts with `https://` |
| `.icon(name)` | A [built-in icon](#built-in-icons) or one of your own |
| `.icon_only()` | Shows only the icon, with the label as its tooltip |
| `.color(tone)`, `.variant(style)`, `.size(size)` | Draws the link as a button of that look. See [Topbar and render hooks](../styling/render-hooks.md) |
| `.badge(text)`, `.badge_color(tone)` | A small label on the button, such as `New` |
| `.post()` | Sends a POST with the CSRF token instead of opening the address. The address must then be a path on this site |
| `.allow(check)` | Who sees the link. The default is everyone in the panel |
<!-- /rust -->

A link without a label, with any other kind of address, or with an unknown icon stops the application when it starts.

The check only hides the link. The page it points to must check for itself.

[Topbar and render hooks](../styling/render-hooks.md) has buttons that run an action on the server, and places in the menu and the
topbar where you can put entries of your own, such as `sidebar.nav.start` and `sidebar.nav.end`. To replace the whole
menu with a component of your own, see the `nav` part in [Layout parts](../styling/layout-parts.md).
