---
title: Using plugins
description: Add a plugin to a panel, use what it brings, update it and check it.
---

# Using plugins

A plugin brings to a panel what Larakit doesn't have: a column that shows a rating as stars, a field that picks a
color, a dashboard widget, a page of its own, a button in the topbar, a component in a render hook, its own drawing
of a layout part, a look, or requests of its own. Use one to share such things between applications. For one
application, your own [components](../styling/layout-parts.md) are enough.

## Add a plugin

<!-- go -->
A plugin is a Go module. Add it with the CLI, by its module path, a git URL or a folder on your computer:

```bash
npx larakit plugin add github.com/larakitdev/larakit/plugins/stars
```
<!-- /go -->
<!-- rust -->
A plugin is a crate. Add it with the CLI, by its name on crates.io, a git URL or a folder on your computer. Stars is
in a folder of Larakit's repository, so its git URL is the repository's followed by the folder:

```bash
npx larakit plugin add https://github.com/larakitdev/larakit/plugins/stars
```
<!-- /rust -->

This adds Larakit's example plugin, Stars, and:

<!-- go -->
1. fetches it with `go get`,
<!-- /go -->
<!-- rust -->
1. fetches it with `cargo add`,
<!-- /rust -->
2. copies its `ui` folder to `resources/js/larakit/plugins/stars`, with its `larakit.json` beside it,
3. imports it in `resources/js/app.tsx` and passes it to `larakit({ plugins })`,
4. adds it to the panel in <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->, or
   prints the line to add when the plugin needs arguments of yours,
5. keeps `resources/js/larakit/plugins` out of your linter and formatter, if the app has one,
6. runs the doctor.

When a step fails, every change is rolled back. `--force` replaces a folder at
`resources/js/larakit/plugins/stars` that isn't a copy of this plugin.

In `app.tsx`, the plugin's `ui` is imported and passed to `larakit()`:

```tsx
import stars from './larakit/plugins/stars';

larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });
```

Stars needs the average rating that its widget and page show, so `plugin add` prints the line for the panel and you
add it yourself:

<!-- go -->
```go fragment
// admin/admin.go: in the imports, "context" and "github.com/larakitdev/larakit/plugins/stars";
// in the panel:
Plugins: []*larakit.Plugin{
	stars.Plugin(func(ctx context.Context) (float64, error) { return 4.2, nil }),
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
// src/admin.rs, on the panel:
.plugin(larakit_stars::plugin(|| async { Ok(4.2) }))
```
<!-- /rust -->

A real application computes the average from its database there.

### Use what it brings

Some things join the panel by themselves: the plugin's widgets go on the dashboard, its pages into the menu, its
topbar buttons into the topbar, and the parts it draws replace Larakit's. Columns and fields you use in your own
screens, by the plugin's id and the component's name, `stars/stars`:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts is the list of posts, with their rating as stars.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{Resource, custom, text};
use serde_json::json;

use crate::models::Post;

/// The list of posts, with their rating as stars.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query).columns([
        text("title", "Title", |p: &Post| p.title.clone()),
        custom("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(json!({ "max": 5 })),
    ])
}
```

A field works the same way, in a form:

<!-- go -->
```go fragment
larakit.CustomField("stars/stars", "rating").Props(map[string]any{"max": 5}),
```
<!-- /go -->
<!-- rust -->
```rust fragment
CustomField::make("stars/stars", Post::rating).props(json!({ "max": 5 })),
```
<!-- /rust -->

The settings you pass reach the plugin's component as `props`: here, how many stars there are.

After a restart, and with the Vite dev server running, the posts list shows each rating as ★★★★☆, the dashboard has
an "Average rating" widget, the menu has a "Ratings" page at `/admin/stars/ratings`, the topbar has a star button
that opens it, and a table without rows shows a star above its text.

A plugin's components draw only in a panel that has the plugin. A plugin that runs on the server but isn't passed to
`larakit({ plugins })` shows a note on its page, and the browser's console says what to do.

### Update a plugin

```bash
npx larakit plugin update stars
```

This fetches the newest version (or the one `--version` names), copies its `ui` again where it changed, and prints
the old and new version. Without an id, it updates every plugin that has a `ui`. A copy you changed by hand is kept,
with a warning; `--force` copies the new version over it.

The copy in `resources/js/larakit/plugins` is part of your app: commit it. Change the plugin itself rather than the
copy, since an update replaces it.

### Check the plugins

```bash
npx larakit doctor
```

For each plugin with a `ui`, the doctor says one of these:

| The doctor says | What to do |
|---|---|
| The ui of the plugin is copied and imported. | Nothing |
| The plugin Stars has no copy of its ui at `resources/js/larakit/plugins/stars` | `npx larakit plugin update stars` |
| `…/stars/larakit.json` is not the plugin Stars's | `npx larakit plugin update stars --force` |
| The copy of the plugin Stars's ui at `…` is version 0.0.9, the plugin is 0.1.0 | `npx larakit plugin update stars` |
| No file in resources/js imports `./larakit/plugins/stars` | Import it in `app.tsx` and pass it to `larakit({ plugins })` |

The doctor compares the version in the copied `larakit.json` with the plugin's. It can't see a copy changed by hand,
or a `ui` changed without a new version.
