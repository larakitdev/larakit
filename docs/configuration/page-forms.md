---
title: A form on a page
description: A page of the panel with a form and a Save button, such as the settings of a shop.
---

# A form on a page

A page can hold a form with a Save button, such as the settings of a shop. One function gives the values the form
starts with, by the names of the fields. Another gets what was typed, checked by the rules of the input, as an
action with a form does, and returns the message shown after saving.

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

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Shop",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Pages:  []*larakit.Page{Settings()},
	}
}

// ShopSettings is what the settings form sends.
type ShopSettings struct {
	Name string `json:"name"`
	Open bool   `json:"open"`
}

func (s *ShopSettings) Rules() validation.Rules {
	return validation.For(s, rule.Field(&s.Name, rule.Required, rule.Max(50)))
}

func Settings() *larakit.Page {
	return larakit.NewPage("settings", "Settings").
		Icon("gear").
		Form(larakit.NewPageForm(loadSettings, saveSettings,
			larakit.TextInput("name").Label("Shop name").Required(),
			larakit.Toggle("open").Label("Open for orders"),
		))
}

func loadSettings(ctx context.Context) (ShopSettings, error) {
	// Read them from where you keep them, such as a table.
	return ShopSettings{Name: "Bean There", Open: true}, nil
}

func saveSettings(ctx context.Context, in ShopSettings) (string, error) {
	// Keep in.Name and in.Open where you keep them.
	return "Settings saved.", nil
}
```

```rust
// src/admin.rs
use larakit::{Page, Panel, TextInput, Toggle};
use serde_json::{Value, json};

pub fn panel() -> Panel {
    Panel::new("Shop", "/admin", |request| larakit::user_id(request).is_some()).page(settings())
}

/// What the settings form sends.
#[laravel::input]
#[validate(anyone)]
pub struct ShopSettings {
    #[validate(required, max_length(50))]
    pub name: String,
    #[serde(default)]
    pub open: bool,
}

pub fn settings() -> Page {
    Page::new("settings", "Settings").icon("gear").form(
        [
            TextInput::keyed("name").label("Shop name").required(),
            Toggle::keyed("open").label("Open for orders"),
        ],
        load_settings,
        save_settings,
    )
}

async fn load_settings() -> laravel::Result<Value> {
    // Read them from where you keep them, such as a table.
    Ok(json!({ "name": "Bean There", "open": true }))
}

async fn save_settings(input: ShopSettings) -> laravel::Result<String> {
    // Keep input.name and input.open where you keep them.
    let _ = (input.name, input.open);
    Ok("Settings saved.".to_string())
}
```

Open `/admin/settings` and the form shows "Bean There", with "Open for orders" switched on. Empty the name and save,
and the form says the field is required. Save a name, and "Settings saved." appears.

<!-- rust -->
`load` returns anything that turns into a JSON object, such as `json!` or a struct that derives `Serialize`.
`.form_with_request(...)` is the same, with the request passed to both functions, such as to read the active tenant.
<!-- /rust -->

A field of a page's form can't upload files, be hidden or load its options from the server. A password field starts
empty. The rules for who sees and changes a field work as in a screen's form: a field someone may not see isn't sent
to them, and one they may not change keeps the value the load function gives. A page can have a form, widgets and
buttons together; the form comes first.

## Arrange the form

A page's form takes the same groups as a screen's form: sections, fieldsets, tabs and grids, which
[Forms](../forms/layout.md) explains. The form's columns put that many fields or groups side by side at the
top of the form; the default is 1. In the example above, put the two fields in a section, next to a second one:

```go fragment
Form(larakit.NewPageForm(loadSettings, saveSettings,
	larakit.Section("Shop",
		larakit.TextInput("name").Label("Shop name").Required(),
		larakit.Toggle("open").Label("Open for orders"),
	),
	larakit.Section("Look",
		larakit.TextInput("color").Label("Brand color").Color(),
	),
).Columns(2))
```

```rust fragment
Page::new("settings", "Settings")
    .icon("gear")
    .form(
        items![
            section(
                "Shop",
                items![
                    TextInput::keyed("name").label("Shop name").required(),
                    Toggle::keyed("open").label("Open for orders"),
                ],
            ),
            section("Look", [TextInput::keyed("color").label("Brand color").color()]),
        ],
        load_settings,
        save_settings,
    )
    .form_columns(2)
```

<!-- rust -->
Call `form_columns` after `form`.
<!-- /rust -->

A new field needs a place in the input and in what the load function gives, here a `color`.
