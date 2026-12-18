---
title: Bir sayfada form
description: Bir mağazanın ayarları gibi, formu ve Save butonu olan bir panel sayfası.
---

# Bir sayfada form

Bir sayfa, bir mağazanın ayarları gibi, Save butonu olan bir form barındırabilir. Bir fonksiyon formun başlangıç
değerlerini alanların adlarıyla verir. Bir diğeri, formlu bir aksiyonda olduğu gibi input'un kurallarıyla denetlenmiş
olarak yazılanı alır ve kaydettikten sonra gösterilecek mesajı döndürür.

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

// ShopSettings, ayarlar formunun gönderdiğidir.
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
	// Onları sakladığınız yerden okuyun, örneğin bir tablodan.
	return ShopSettings{Name: "Bean There", Open: true}, nil
}

func saveSettings(ctx context.Context, in ShopSettings) (string, error) {
	// in.Name ve in.Open'ı sakladığınız yerde tutun.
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

/// Ayarlar formunun gönderdiği.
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
    // Onları sakladığınız yerden okuyun, örneğin bir tablodan.
    Ok(json!({ "name": "Bean There", "open": true }))
}

async fn save_settings(input: ShopSettings) -> laravel::Result<String> {
    // input.name ve input.open'ı sakladığınız yerde tutun.
    let _ = (input.name, input.open);
    Ok("Settings saved.".to_string())
}
```

`/admin/settings` adresini açın; form "Bean There" değerini ve açık durumdaki "Open for orders" anahtarını gösterir.
Adı boşaltıp kaydederseniz form alanın zorunlu olduğunu söyler. Bir ad kaydedin, "Settings saved." mesajı görünür.

<!-- rust -->
`load`, JSON nesnesine dönüşen herhangi bir şey döndürür; örneğin `json!` ya da `Serialize` derive eden bir struct.
`.form_with_request(...)` aynısıdır, yalnızca request iki fonksiyona da geçirilir; örneğin aktif tenant'ı okumak için.
<!-- /rust -->

Bir sayfanın formundaki alan dosya yükleyemez, gizlenemez ve seçeneklerini sunucudan yükleyemez. Parola alanı boş
başlar. Bir alanı kimin göreceğine ve değiştireceğine dair kurallar bir ekranın formundaki gibi çalışır: birinin
göremeyeceği bir alan ona gönderilmez, değiştiremeyeceği bir alan ise load fonksiyonunun verdiği değeri korur. Bir
sayfada form, widget'lar ve butonlar bir arada olabilir; form önce gelir.

## Formu düzenleyin

Bir sayfanın formu, bir ekranın formuyla aynı grupları alır: [Formlar](../forms/layout.md) sayfasında
anlatılan bölümler, fieldset'ler, sekmeler ve grid'ler. Formun sütun sayısı, formun en üstünde o kadar alanı ya da
grubu yan yana koyar; varsayılan 1'dir. Yukarıdaki örnekte iki alanı bir bölüme, ikinci bir bölümün yanına koyun:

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
`form_columns`'u `form`'dan sonra çağırın.
<!-- /rust -->

Yeni bir alanın input'ta ve load fonksiyonunun verdiği değerlerde bir yere ihtiyacı vardır; burada bir `color`.
