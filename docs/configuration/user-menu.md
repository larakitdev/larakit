---
title: User menu, links and notifications
description: The user menu, links in the topbar, the logo and the notification bell.
---

# User menu, links and notifications

The topbar of the panel holds the user menu, your links and the notification bell, next to the logo.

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
| `Color`, `Variant`, `Size` | How the button looks. See [Topbar and render hooks](../styling/render-hooks.md#topbar-links) |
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
| `.color(...)`, `.variant(...)`, `.size(...)` | How the button looks. See [Topbar and render hooks](../styling/render-hooks.md#topbar-links) |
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
| `Unread` | Marks the ones in `ids` as unread again. Without it, the bell can't do that |
| `Delete` | Deletes the visitor's notifications for good: the ones in `ids`, or all of them when `all` is true. Without it, the bell has no buttons for that |
| `Act` | Runs a [button](#buttons-on-a-notification) of a notification |
| `Poll` | Looks for new ones this often. Without it, only when a page of the panel opens |

A `Notification` has `ID`, `Title`, `Body`, `Icon`, `Color`, `Href`, `At`, `Read` and
`Actions`, its [buttons](#buttons-on-a-notification). A notification without `At`
gets the current time.
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Notifications::new(list, read)` | `list` gives the visitor's notifications, newest first; at most 100 are shown. `read` marks the visitor's notifications as read: the ones in `ids`, or all of them when the third argument is true |
| `.unread(change)` | Marks the ones in `ids` as unread again. Without it, the bell can't do that |
| `.delete(delete)` | Deletes the visitor's notifications for good: the ones in `ids`, or all of them when the third argument is true. Without it, the bell has no buttons for that |
| `.act(run)` | Runs a [button](#buttons-on-a-notification) of a notification |
| `.poll(every)` | Looks for new ones this often. Without it, only when a page of the panel opens |

A `Notification` has `id`, `title`, `body`, `icon`, `color`, `href`, `at` and `read`. Set `at` yourself.
<!-- /rust -->

The color is one of `gray`, `primary`, `info`, `success`, `warning` or `danger`. The address is one as for a
[link](#links); a click opens it and marks the notification as read.

An unread notification has a bold title, a light tint and a dot. The dot is a button that marks it as read without
opening anything. The other buttons are there when your application can do what they say:

<!-- go -->
- With `Unread`, a notification that was read has an empty dot that marks it as unread.
- With `Delete`, every notification has a button that removes it, and the list has **Clear all**.
<!-- /go -->
<!-- rust -->
- With `.unread(...)`, a notification that was read has an empty dot that marks it as unread.
- With `.delete(...)`, every notification has a button that removes it, and the list has **Clear all**.
<!-- /rust -->

With a mouse, these two show when the pointer or the focus is on the notification. Nothing asks for confirmation, and
**Clear all** also means the notifications that aren't shown because there are more than 100.

All of these functions must only touch the visitor's own notifications: the ids come from the browser, so check whose
they are. In the [complete panel](panel.md#a-complete-panel), the list is the comments that
wait for approval, so a notification goes away once its comment is approved, and there is nothing to mark. An
application that keeps notifications in a table marks them there.

The bell has a permission of its own, `notifications`. See [Permissions](../users/permissions.md#permissions-by-name).

## Buttons on a notification

A notification can have up to three buttons under its text. A button is a link, such as "View order", or something
that your application does, such as "Mark as shipped".

<!-- go -->
```go fragment
larakit.Notification{
	ID:    "order-7",
	Title: "Order 7 is paid",
	Actions: []larakit.NotificationAction{
		{Label: "View order", Href: "/admin/orders/7", Icon: "eye"},
		{Label: "Mark as shipped", Name: "ship", Color: "success", Confirm: "Mark order 7 as shipped?"},
	},
}
```

| Field of `NotificationAction` | What it does |
|---|---|
| `Label` | The text of the button. Required |
| `Href` | Makes it a link. The address is one as for a [link](#links) |
| `Name` | Makes it a button that `Act` answers. A button has `Href` or `Name`, not both |
| `Icon`, `Color` | How it looks, as of a [link](#links) |
| `Confirm` | A question to answer before `Act` runs |
| `KeepUnread` | Leaves the notification unread. Without it, the button marks it as read |

`Act` is a field of `Notifications`. It gets the notification's id and the button's name:

```go fragment
Act: func(ctx context.Context, id, action string) error {
	if action == "ship" {
		return shipOrder(ctx, strings.TrimPrefix(id, "order-"))
	}
	return nil
},
```
<!-- /go -->
<!-- rust -->
`Notifications::with_actions(list, read)` takes the place of `Notifications::new`: its `list` gives each notification
together with its buttons.

```rust fragment
Notifications::with_actions(
    |_request| async {
        let paid = Notification {
            id: "order-7".into(),
            title: "Order 7 is paid".into(),
            ..Default::default()
        };
        let buttons = vec![
            NotificationAction::link("View order", "/admin/orders/7").icon("eye"),
            NotificationAction::new("ship", "Mark as shipped")
                .color("success")
                .confirm("Mark order 7 as shipped?"),
        ];
        Ok(vec![(paid, buttons)])
    },
    mark_read,
)
.act(|request, id, action| async move { act(&request, &id, &action).await })
```

| Method of `NotificationAction` | What it does |
|---|---|
| `link(label, href)` | A link. The address is one as for a [link](#links) |
| `new(name, label)` | A button that `.act(...)` answers |
| `.icon(name)`, `.color(tone)` | How it looks, as of a [link](#links) |
| `.confirm(question)` | A question to answer before `.act(...)` runs |
| `.keep_unread()` | Leaves the notification unread. Without it, the button marks it as read |

`.act(...)` gets the request, the notification's id and the button's name.
<!-- /rust -->

The browser sends only the id and the name, and Larakit runs a button only when the visitor's own list has that
notification with that button. **What the button does is still yours to allow:** everyone who sees the button can press
it, so check there whether this person may, and whether it can still be done. When it fails, the visitor sees the error
and the notification stays as it was.

A button that can't work, such as one with a name in a panel that has nothing to run it, or a fourth one, is left out,
and the log says so once.
