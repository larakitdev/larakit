---
title: The server part
description: How a plugin's server code brings its widgets, pages, looks and routes.
---

# The server part

The server part reads `larakit.json` and brings the widgets, pages, looks and routes. This is the one of Stars,
without its look; the whole file is <!-- go -->[`plugins/stars/stars.go`](../../plugins/stars/stars.go):<!-- /go --><!-- rust -->[`plugins/stars/src/lib.rs`](../../plugins/stars/src/lib.rs):<!-- /rust -->

```go fragment
//go:embed larakit.json
var manifest []byte

// Plugin shows ratings as stars. average is what the widget and the page show.
func Plugin(average func(ctx context.Context) (float64, error)) *larakit.Plugin {
	data := func(ctx context.Context) (map[string]any, error) {
		n, err := average(ctx)
		return map[string]any{"average": n, "max": 5}, err
	}
	return &larakit.Plugin{
		Manifest: manifest,
		Dashboard: []*larakit.Widget{
			larakit.CustomWidget("stars/average", "stars-average", "Average rating", data),
		},
		Pages: []*larakit.Page{larakit.NewPage("ratings", "Ratings").Load(data).Icon("star")},
		Routes: func(route *routing.Router, prefix string) {
			route.Get(prefix+"/about", func(*web.Request) *web.Response { return web.JSON(map[string]string{"name": "Stars"}) })
			route.Post(prefix+"/thanks", func(*web.Request) *web.Response { return web.JSON(map[string]string{"message": "Thank you"}) })
		},
	}
}
```

```rust fragment
/// Shows ratings as stars. `average` is what the widget and the page show.
pub fn plugin<F>(average: impl Fn() -> F + Send + Sync + 'static) -> Plugin
where
    F: Future<Output = laravel::Result<f64>> + Send + 'static,
{
    let average = Arc::new(average);
    let data = move || {
        let average = average();
        async move { Ok(json!({ "average": average.await?, "max": 5 })) }
    };
    Plugin::new(include_str!("../larakit.json"))
        .widget(custom_widget("stars/average", "stars-average", "Average rating", data.clone()))
        .page(Page::new("ratings", "Ratings").load(data).icon("star"))
        .routes(|route, prefix| {
            route.get(&format!("{prefix}/about"), || async {
                Json(json!({ "name": "Stars" }))
            });
            route.post(&format!("{prefix}/thanks"), || async {
                Json(json!({ "message": "Thank you" }))
            });
        })
}
```

<!-- go -->
`//go:embed` reads `larakit.json` next to the code, so the manifest is in one place. `Plugin` is a struct: name the
fields you set.

| Field | What it holds |
|---|---|
| `Manifest` | The text of `larakit.json` |
| `Screens` | Screens, after the panel's own |
| `Dashboard` | Widgets, after the panel's own |
| `Pages` | Pages, in the menu after the screens |
| `Hooks` | Items in the [render hooks](#items-in-the-render-hooks), after the panel's own |
| `NoPassword` | [Turns passwords off](#turning-passwords-off) for the panel |
| `Presets` | Looks, chosen as `id/name` |
| `Routes` | Requests of the plugin's own, below `prefix` |
| `Boot` | Anything else for the application, such as migrations or jobs |

`Check()` runs the panel's own checks on the plugin, with each of its looks: call it in a test.
<!-- /go -->
<!-- rust -->
`include_str!` reads `larakit.json` from the crate, so the manifest is in one place. `Plugin::new` takes it, and the
rest are methods:

| Method | What it adds |
|---|---|
| `.screen(resource)` | A screen, after the panel's own |
| `.widget(widget)` | A widget, after the panel's own |
| `.page(page)` | A page, in the menu after the screens |
| `.render_hook(hook, item)` | An item in a [render hook](#items-in-the-render-hooks), after the panel's own |
| `.no_password()` | [Turns passwords off](#turning-passwords-off) for the panel |
| `.preset(name, preset)` | A look, chosen as `id/name` |
| `.routes(\|route, prefix\| ...)` | Requests of the plugin's own, below `prefix` |
| `.boot(\|app\| ...)` | Anything else for the application, such as migrations or jobs |

`.check()` runs the panel's own checks on the plugin, with each of its looks: call it in a test.
<!-- /rust -->

## Pages

A plugin's page has a name from `pages` in `larakit.json`, a label, and a load function, whose answer the browser
component gets as `data`. It lives at `{panel}/{plugin}/{page}`, such as `/admin/stars/ratings`, and the server draws
it too when server-side rendering is on.

What follows the page's address is the component's `path`: on `/admin/stars/ratings/about` it is `about`, still
encoded. `href('about')` makes such a link, `href()` links to the page itself, and `reload()` loads `data` again.

The page also takes an icon for the menu, a group heading, and a check of who may open it. Its permission is
`page.{plugin}/{page}`, such as `page.stars/ratings`; see [Permissions](../users/permissions.md).

<!-- go -->
```go fragment
larakit.NewPage("ratings", "Ratings").Load(data).
	Icon("star").
	Group("Content").
	Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" })
```
<!-- /go -->
<!-- rust -->
```rust fragment
Page::new("ratings", "Ratings")
    .load(data)
    .icon("star")
    .group("Content")
    .allow(|request| larakit::user_id(request) == Some("1"))
```
<!-- /rust -->

A plugin's page is drawn by its `ui` alone: widgets, forms and components of the panel's own pages are not for it.
For a page of one application, see [Pages](../configuration/pages.md).

## Items in the render hooks

A plugin can put buttons, actions, badges, banners and text in any
[render hook](../styling/render-hooks.md#render-hooks), with the same ready-made items as a panel. Larakit draws them,
so such a plugin needs no `ui` folder. This one adds a button to the panel's sign-in page:

```go
// googlesignin.go
package googlesignin

import larakit "github.com/larakitdev/larakit-go"

const manifest = `{
	"id": "google-sign-in",
	"name": "Google sign-in",
	"version": "0.1.0",
	"protocol": 1,
	"languages": ["go", "rust"]
}`

// Options are what the panel chooses.
type Options struct {
	// Icon is the name of one of the panel's icons. Empty draws the button without one.
	Icon string
}

// Plugin adds "Sign in with Google" below the sign-in form.
func Plugin(options Options) *larakit.Plugin {
	return &larakit.Plugin{
		Manifest: []byte(manifest),
		Hooks: []larakit.RenderHook{
			{Name: "auth.login.after", Items: []larakit.HookItem{
				larakit.HookText("or"),
				larakit.HookButton("Sign in with Google", "/auth/google/redirect").Icon(options.Icon).Outline(),
			}},
		},
	}
}
```

```rust
// src/lib.rs
use larakit::{HookItem, Plugin};

const MANIFEST: &str = r#"{
    "id": "google-sign-in",
    "name": "Google sign-in",
    "version": "0.1.0",
    "protocol": 1,
    "languages": ["go", "rust"]
}"#;

/// What the panel chooses.
#[derive(Default)]
pub struct Options {
    /// The name of one of the panel's icons. Empty draws the button without one.
    pub icon: &'static str,
}

/// Adds "Sign in with Google" below the sign-in form.
pub fn plugin(options: Options) -> Plugin {
    Plugin::new(MANIFEST)
        .render_hook("auth.login.after", HookItem::text("or"))
        .render_hook(
            "auth.login.after",
            HookItem::button("Sign in with Google", "/auth/google/redirect")
                .icon(options.icon)
                .outline(),
        )
}
```

The manifest stands in the code here to keep the example in one file. In a plugin of your own, read `larakit.json` as
Stars does.

An icon that the panel doesn't have stops the application when it starts. So take the icon's name as an option that is
empty by default, as above, and let the panel add [its own icon](../configuration/navigation.md#icons-of-your-own) and
name it:

<!-- go -->
```go fragment
Icons:   map[string]string{"google": "M21 12h-9 M21 12a9 9 0 1 1-2.6-6.4"},
Plugins: []*larakit.Plugin{googlesignin.Plugin(googlesignin.Options{Icon: "google"})},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.icon("google", "M21 12h-9 M21 12a9 9 0 1 1-2.6-6.4")
.plugin(google_sign_in::plugin(google_sign_in::Options { icon: "google" }))
```
<!-- /rust -->

- In each hook the panel's own items come first, then the plugins' items in the order of the panel's plugins, then the
  components that plugins draw with React.
- The panel checks the items as it checks its own. An action has the permission `hook.action.{name}`, and its name must
  differ from every other action in the hooks of the panel and its plugins.
- The items need no entry in `larakit.json`. Its `hooks` lists only the hooks that the plugin's
  [React](browser-part.md) draws.
- The two hooks of the sign-in page take every item except an action. See
  [The sign-in page](../styling/render-hooks.md#the-sign-in-page).
- A guest can't reach the plugin's own [routes](#routes). The address of a button on the sign-in page is a route of the
  application, or one that the plugin adds with <!-- go -->`Boot`<!-- /go --><!-- rust -->`.boot(...)`<!-- /rust -->.

## Turning passwords off

A plugin that adds a way to sign in can also make it the only one. With <!-- go -->`NoPassword: true`<!-- /go --><!-- rust -->`.no_password()`<!-- /rust -->
the panel's sign-in page has no form, and the panel signs nobody in with a password.
[Without passwords](../configuration/sign-in.md#without-passwords) says what each part of the panel then does.

Do this only when the application asked for it with an option of your plugin, so that nobody loses the password form by
installing a button. This is the plugin above with such an option:

```go
// googlesignin.go
package googlesignin

import larakit "github.com/larakitdev/larakit-go"

const manifest = `{
	"id": "google-sign-in",
	"name": "Google sign-in",
	"version": "0.2.0",
	"protocol": 1,
	"languages": ["go", "rust"]
}`

// Options are what the panel chooses.
type Options struct {
	// Icon is the name of one of the panel's icons. Empty draws the button without one.
	Icon string
	// NoPassword turns passwords off for the panel, so that Google is the only way in.
	NoPassword bool
}

// Plugin adds "Sign in with Google" to the sign-in page.
func Plugin(options Options) *larakit.Plugin {
	button := larakit.HookButton("Sign in with Google", "/auth/google/redirect").Icon(options.Icon).Outline()
	items := []larakit.HookItem{larakit.HookText("or"), button}
	if options.NoPassword {
		// Without the form, the button stands alone.
		items = []larakit.HookItem{button}
	}
	return &larakit.Plugin{
		Manifest:   []byte(manifest),
		Hooks:      []larakit.RenderHook{{Name: "auth.login.after", Items: items}},
		NoPassword: options.NoPassword,
	}
}
```

```rust
// src/lib.rs
use larakit::{HookItem, Plugin};

const MANIFEST: &str = r#"{
    "id": "google-sign-in",
    "name": "Google sign-in",
    "version": "0.2.0",
    "protocol": 1,
    "languages": ["go", "rust"]
}"#;

/// What the panel chooses.
#[derive(Default)]
pub struct Options {
    /// The name of one of the panel's icons. Empty draws the button without one.
    pub icon: &'static str,
    /// Turns passwords off for the panel, so that Google is the only way in.
    pub no_password: bool,
}

/// Adds "Sign in with Google" to the sign-in page.
pub fn plugin(options: Options) -> Plugin {
    let plugin = Plugin::new(MANIFEST);
    let plugin = if options.no_password {
        // Without the form, the button stands alone.
        plugin.no_password()
    } else {
        plugin.render_hook("auth.login.after", HookItem::text("or"))
    };
    plugin.render_hook(
        "auth.login.after",
        HookItem::button("Sign in with Google", "/auth/google/redirect")
            .icon(options.icon)
            .outline(),
    )
}
```

The panel then asks for it:

<!-- go -->
```go fragment
Plugins: []*larakit.Plugin{googlesignin.Plugin(googlesignin.Options{NoPassword: true})},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.plugin(google_sign_in::plugin(google_sign_in::Options {
    no_password: true,
    ..Default::default()
}))
```
<!-- /rust -->

With passwords off, the application refuses to start in two cases:

- **The plugin brings no way in.** It must itself put a button at `auth.login.before` or `auth.login.after`, or list one
  of the two in `hooks` of its `larakit.json`, for a component of its `ui`. A badge, a banner or text doesn't count. Nor
  does a button of the panel or of another plugin.
- **There is nothing to turn off.** The panel must have its own sign-in pages (<!-- go -->`larakit.Auth`<!-- /go --><!-- rust -->`larakit::auth`<!-- /rust -->).
  With your application's sign-in (<!-- go -->`larakit.AppAuth`<!-- /go --><!-- rust -->`larakit::app_auth`<!-- /rust -->), or with none, the panel
  takes no passwords itself.

In the plugin's test, <!-- go -->`Check()`<!-- /go --><!-- rust -->`.check()`<!-- /rust --> makes the first check. It skips the second, since it tries the plugin in a panel without sign-in.

<!-- go -->
`NoPassword` is read once, when the panel is checked. The application also refuses to start when a `Boot` changes it, so
set it when you make the plugin.
<!-- /go -->

These checks don't see whether someone can really sign in. Three things pass them:

- A button that <!-- go -->`Allow`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust --> hides for a request.
- A button that points at one of the plugin's own [routes](#routes), under `{panel}/api/plugins/{id}/`. A guest can't
  reach those, so the button answers 401. The sign-in must start at a route of the application, such as one that the
  plugin adds with <!-- go -->`Boot`<!-- /go --><!-- rust -->`.boot(...)`<!-- /rust -->.
- A component that the application doesn't register in `app.tsx`.

Any of them can leave a sign-in card with no way in.

## Looks

A look has tokens for both modes, and for light and dark mode alone, as a [theme](../styling/themes-and-layout.md#tokens)
has. Stars brings `night`:

<!-- go -->
```go fragment
Presets: map[string]larakit.Preset{
	"night": {
		Tokens: map[string]string{"primary": "#7c3aed", "radius": "1rem"},
		Dark:   map[string]string{"primary": "#a78bfa", "on-primary": "#1e1b4b", "bg": "#0b0a1a", "surface": "#17152b"},
	},
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.preset(
    "night",
    Preset {
        tokens: tokens(&[("primary", "#7c3aed"), ("radius", "1rem")]),
        dark: tokens(&[("primary", "#a78bfa"), ("on-primary", "#1e1b4b"), ("bg", "#0b0a1a")]),
        ..Preset::default()
    },
)
```

`tokens` there is a small function of the plugin that makes a `Tokens` map from pairs.
<!-- /rust -->

A panel chooses it by the plugin's id and its name:

<!-- go -->
```go fragment
Theme: larakit.Theme{Preset: "stars/night"},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.theme(Theme { preset: "stars/night".into(), ..Theme::default() })
```
<!-- /rust -->

## Routes

The plugin's own requests live below `prefix`, which is `{panel}/api/plugins/{id}`, such as
`/admin/api/plugins/stars`. Only people the panel lets in can reach them, and a request that changes something needs
the CSRF token, as every request of the panel does. `pluginApi` sends it.

While someone previews the panel as a role, the routes answer only `GET`. No permission of the panel covers a route,
so a route that needs one checks it itself:

<!-- go -->
```go fragment
Routes: func(route *routing.Router, prefix string) {
	route.Post(prefix+"/thanks", func(r *web.Request) *web.Response {
		if auth.ID(r) != "1" {
			return web.Abort(403)
		}
		return web.JSON(map[string]string{"message": "Thank you"})
	})
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.routes(|route, prefix| {
    route.post(&format!("{prefix}/thanks"), |request: Request| async move {
        if larakit::user_id(&request) != Some("1") {
            return Err(laravel::abort(403));
        }
        Ok(Json(json!({ "message": "Thank you" })))
    });
})
```
<!-- /rust -->
