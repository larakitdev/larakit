---
title: What install writes
description: The panel and frontend files that npx larakit install adds to a project.
---

# What install writes

`npx larakit install` adds these files to a new application, and changes these. They show in `git status`, so you
can see each change with `git diff` and undo it there.

<!-- go -->
| File | What changes |
|---|---|
| `admin/admin.go` | New: the panel. See [The panel](#the-panel) |
| `admin/discovered.go` | New: the list of the resources, pages and widgets in the panel's folders, empty for now. See [larakit discover](../cli/discover.md) |
| `bootstrap/app.go` | `admin.Panel()` in `Packages`, and the import of `app/admin` |
| `go.mod`, `go.sum` | The module `github.com/larakitdev/larakit-go` |
| `package.json`, its lock file | `@larakit/core` and `@larakit/react` |
| `resources/js/pages/larakit/` | New: eight one-line page files. See [The frontend](#the-frontend) |
| `resources/js/app.tsx` | The call to `larakit()` |
| `resources/css/app.css` | The panel's styles |
| `.env` | Only when there was none: a copy of `.env.example` with a fresh `APP_KEY` |
<!-- /go -->
<!-- rust -->
| File | What changes |
|---|---|
| `src/admin.rs` | New: the panel. See [The panel](#the-panel) |
| `src/admin/discovered.rs` | New: the list of the resources, pages and widgets in the panel's folders, empty for now. See [larakit discover](../cli/discover.md) |
| `src/admin/resources/mod.rs`, `src/admin/pages/mod.rs`, `src/admin/widgets/mod.rs` | New: the modules of the panel's folders, none yet |
| `src/lib.rs` | `pub mod admin;` |
| `src/app.rs` | `providers.add(crate::admin::panel())` in `with_providers` |
| `Cargo.toml`, `Cargo.lock` | The crate `larakit` |
| `package.json`, its lock file | `@larakit/core` and `@larakit/react` |
| `resources/js/pages/larakit/` | New: eight one-line page files. See [The frontend](#the-frontend) |
| `resources/js/app.tsx` | The call to `larakit()` |
| `resources/css/app.css` | The panel's styles |
| `.env` | Only when there was none: a copy of `.env.example` with a fresh `APP_KEY` |
<!-- /rust -->

The database gets the application's own tables from its migrations, and one row in `users` for the first admin.

## The panel

<!-- go -->
The panel is `admin/admin.go`. This is the file the command writes for a new application:
<!-- /go -->
<!-- rust -->
The panel is `src/admin.rs`. This is the file the command writes for a new application:
<!-- /rust -->

<!-- go -->
It starts with the package line and the imports:

```go fragment
// Package admin is the admin panel. Created by larakit install.
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)
```

Then the panel:

```go fragment
// Panel is the admin panel at /admin. The resources, pages and widgets in admin/resources, admin/pages and
// admin/widgets are in it by themselves: admin/discovered.go lists them, and larakit make writes it again.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: discoveredScreens(),
		Pages:   discoveredPages(),
		// The widgets of admin/widgets come after these.
		Dashboard: append([]*larakit.Widget{
			larakit.Stats("welcome", "Welcome to Larakit", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Version", Value: larakit.Version()}}, nil
			}),
			larakit.Stats("documentation", "Documentation", func(_ context.Context) ([]larakit.Stat, error) {
				return []larakit.Stat{{Label: "Getting started", Value: "Build your first screen", Icon: "book", Note: "Follow the guide to scaffold and register a resource."}}, nil
			}).Link("Read the docs", "https://larakit.com/docs"),
		}, discoveredWidgets()...),
		// Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
		Auth: larakit.Auth[models.User](),
		// larakit:roles
		// larakit:roles end
	}
}
```
<!-- /go -->
<!-- rust -->
It starts with the modules of the panel's folders and the `use` lines:

```rust fragment
//! The admin panel. Created by larakit install.
mod discovered;
mod pages;
mod resources;
mod widgets;

use larakit::{Panel, Stat, stats};

use crate::models::User;
use discovered::Discovered;
```

Then the panel:

```rust fragment
/// The admin panel at /admin. The resources, pages and widgets in src/admin/resources, src/admin/pages and
/// src/admin/widgets are in it by themselves: src/admin/discovered.rs lists them, and larakit make writes it again.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .dashboard([
            stats("welcome", "Welcome to Larakit", || async {
                Ok(vec![Stat::new("Version", larakit::version())])
            }),
            stats("documentation", "Documentation", || async {
                Ok(vec![Stat::new("Getting started", "Build your first screen")
                    .icon("book")
                    .note("Follow the guide to scaffold and register a resource.")])
            })
            .link("Read the docs", "https://larakit.com/docs"),
        ])
        // What is in src/admin/resources, pages and widgets, after the widgets above.
        .discovered()
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
        // larakit:roles
        // larakit:roles end
}
```
<!-- /rust -->

What each part does:

<!-- go -->
- `Access` decides who may enter: here, everyone who is signed in. It is required. A panel without it stops the
  application at start, so a panel is never open by accident.
- `Screens` and `Pages` are what `admin/discovered.go` lists: the resources of `admin/resources` and the pages of
  `admin/pages`. `npx larakit make` writes into those folders and writes the list again, so a new resource or page
  needs no line here. See [larakit discover](../cli/discover.md).
- `Dashboard` is the first page: two widgets with the Larakit version and a link to these docs, then the widgets of
  `admin/widgets`. Replace the two with your own; see [Dashboards](../widgets/overview.md).
- `Auth` gives the panel its own sign-in page at `/admin/login`, with password reset and a profile page. The command
  writes it when the project has the `User` model of a new application, with a name and an email. See
  [Signing in](../configuration/sign-in.md).
- The two `larakit:roles` lines mark where roles go. Keep them if you want `npx larakit roles install` and
  `roles remove` to work later. Everything else in the file is yours to change.
<!-- /go -->
<!-- rust -->
- The closure given to `Panel::new` decides who may enter: here, everyone who is signed in. It is required, so a
  panel is never open by accident.
- `.dashboard(...)` is the first page: two widgets with the Larakit version and a link to these docs. Replace them
  with your own; see [Dashboards](../widgets/overview.md).
- `.discovered()` adds what `src/admin/discovered.rs` lists: the resources of `src/admin/resources`, the pages of
  `src/admin/pages` and the widgets of `src/admin/widgets`, after the two widgets. `npx larakit make` writes into
  those folders and writes the list again, so a new resource, page or widget needs no line here. See
  [larakit discover](../cli/discover.md).
- `.auth(...)` gives the panel its own sign-in page at `/admin/login`, with password reset and a profile page. The
  command writes it when the project has the `User` model of a new application, with a name and an email. See
  [Signing in](../configuration/sign-in.md).
- The two `larakit:roles` lines mark where roles go. Keep them if you want `npx larakit roles install` and
  `roles remove` to work later. Everything else in the file is yours to change.
<!-- /rust -->

When the application starts, it checks the panel: its path, its theme and layout, every screen, column, icon and
widget. A panel that fails the check stops the application with a message that names the problem.

## The frontend

The panel's pages are drawn by your application's frontend, so the command adds these to it:

- `@larakit/core` and `@larakit/react` in the `dependencies` of `package.json`, at the same version as the panel.
  Inertia, React and Tailwind are added too, if the project doesn't have them.
- Eight small files in `resources/js/pages/larakit/`, one for each page component the server names. Each one only
  passes the page on to `@larakit/react`, such as `resources/js/pages/larakit/Dashboard.tsx`:

  ```tsx
  export { Dashboard as default } from '@larakit/react/pages';
  ```

  The others are `Page`, `Profile`, `Error`, `Resource/Index`, `Auth/Login`, `Auth/ForgotPassword` and
  `Auth/ResetPassword`.
- A call to `larakit()` in `resources/js/app.tsx`, before `createInertiaApp`. It tells the panel where your own
  components are, for the screens and parts of the layout you draw yourself:

  ```tsx
  import '../css/app.css';
  import { createInertiaApp } from '@inertiajs/react';
  import { larakit } from '@larakit/react';

  // The panel's own components: Vite finds them from here.
  larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

  void createInertiaApp({
      serverHead: true,
      progress: {
          color: '#F53003',
      },
  });
  ```

- The panel's styles in `resources/css/app.css`, after Tailwind. The `@source` line lets Tailwind find the classes
  `@larakit/react` uses, which it would skip in `node_modules`:

  ```css
  @import 'tailwindcss';
  @import '@larakit/react/theme.css';

  @source '../js';
  @source '../../node_modules/@larakit/react/src';
  ```

[The frontend](../styling/frontend.md) explains these files, your own components and server-side rendering.
