---
title: Installing by hand
description: Every step the install command takes, for a project it can't change.
---

# Installing by hand

These are the steps the command takes. Follow them when it can't change your project, such as a project with a
bootstrap of its own.

**1. Add the package.**

<!-- go -->
```bash
go get github.com/larakitdev/larakit-go@v0.6.1
```
<!-- /go -->
<!-- rust -->
```bash
cargo add larakit@=0.6.1
```
<!-- /rust -->

**2. Add the npm packages**, at the same version:

```bash
npm install @larakit/core@^0.6.1 @larakit/react@^0.6.1
```

<!-- go -->
**3. Write the panel** in `admin/admin.go`. This is the shortest panel: a name, a path and who may enter. `Access` is
required.

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
	}
}
```

**4. Register it.** A panel is a Laravel package: add it to `Packages` in `bootstrap/app.go`, and import the `admin`
package (by your module's name, which is `app` in a new application).

```go fragment
// bootstrap/app.go
import (
	// ...
	"app/admin"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{admin.Panel()},
		// ...
	}
}
```
<!-- /go -->
<!-- rust -->
**3. Write the panel** in `src/admin.rs`. This is the shortest panel: a name, a path and who may enter, which
`Panel::new` requires.

```rust
// src/admin.rs
use larakit::Panel;

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
}
```

**4. Register it.** A panel is a service provider: add it in `with_providers` in `src/app.rs`, and declare the
module with `pub mod admin;` in `src/lib.rs`.

```rust fragment
// src/app.rs
pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_providers(|providers| {
            providers.add(crate::admin::panel());
        })
        // ...
}
```
<!-- /rust -->

The panel's pages are Inertia pages, so the application's web middleware needs Inertia's middleware, as a new
application has.

**5. Add the pages.** Create the eight files in `resources/js/pages/larakit/`, each with one line:

| File | Content |
|---|---|
| `Dashboard.tsx` | `export { Dashboard as default } from '@larakit/react/pages';` |
| `Page.tsx` | `export { Page as default } from '@larakit/react/pages';` |
| `Profile.tsx` | `export { Profile as default } from '@larakit/react/pages';` |
| `Error.tsx` | `export { Error as default } from '@larakit/react/pages';` |
| `Resource/Index.tsx` | `export { ResourceIndex as default } from '@larakit/react/pages';` |
| `Auth/Login.tsx` | `export { Login as default } from '@larakit/react/pages';` |
| `Auth/ForgotPassword.tsx` | `export { ForgotPassword as default } from '@larakit/react/pages';` |
| `Auth/ResetPassword.tsx` | `export { ResetPassword as default } from '@larakit/react/pages';` |

**6. Call `larakit()`** in `resources/js/app.tsx`, before `createInertiaApp`, and **add the styles** to
`resources/css/app.css`, as in [The frontend](what-install-writes.md#the-frontend).

**7. Build and migrate.** Run `npm install` and `npm run build`. Then, with the database of
[Installation](installation.md#2-choose-a-database) running, run your application's migrations and add the first
person who signs in:

<!-- go -->
```bash
go run . migrate
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- migrate
cargo run -- larakit:user
```
<!-- /rust -->

The second command asks for the name, email and password of someone who signs in. Then run `laravel dev`, open
`http://127.0.0.1:8000/admin` and sign in, as in [Installation](installation.md#4-run-the-application).
