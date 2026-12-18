---
title: Localization
description: Show the panel in one of 64 languages, right to left where the language needs it, and change any of its texts.
---

# Localization

The panel speaks 64 languages. Everything Larakit writes itself follows the chosen language: the menu, buttons,
tables, filters, forms, dates, numbers and the server's own messages. Choose a language for the whole panel, or one
for each visitor, and change any text you don't like.

Here the panel is in Turkish:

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
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Locale: "tr",
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).locale("tr")
}
```

Open the panel and the menu says "Panel" for the dashboard, a table's button says "Yeni", and dates and
numbers are written the Turkish way. Only the texts of the chosen language are sent to the browser.

What you wrote yourself, such as the labels of your screens, columns and actions, is shown as you wrote it. A label
that Larakit made from a key, such as "Published at" for the column `published_at`, is shown in the visitor's language
when your application gives it one: see [Labels made from keys](#labels-made-from-keys).

## Right to left

Arabic (`ar`), Central Kurdish (`ckb`), Persian (`fa`), Hebrew (`he`) and Urdu (`ur`) are written from right to
left. With one of them, the whole panel is mirrored: the menu is on the right, and text, tables and forms run from
right to left. There is nothing to turn on.

## A language for each visitor

To choose the language on each request, such as from the visitor's browser or a setting of their account, give the
panel a function that returns a language code. Here it is the browser's first language:

```go
// admin/admin.go
package admin

import (
	"strings"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Locale: "en",
		LocaleOf: func(r *web.Request) string {
			first, _, _ := strings.Cut(r.Header.Get("Accept-Language"), ",")
			return first
		},
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .locale("en")
        .locale_by(|request| {
            let header = request.header("accept-language").unwrap_or_default();
            header.split(',').next().unwrap_or_default().to_owned()
        })
}
```

A browser that asks for `tr-TR,tr;q=0.9,en;q=0.8` gets Turkish, and one that asks for `de-DE` gets German.

- Codes are read loosely: `pt-br`, `pt_BR` and `PT-BR` are all Brazilian Portuguese, and a region Larakit doesn't
  have, such as `tr-TR` or `en-US`, falls back to the language, `tr` or `en`.
- An empty answer uses the panel's own language.
- A language Larakit doesn't know shows English.
- The panel's own language must be one Larakit knows, or one you [add](#a-language-of-your-own): an unknown one stops
  the application when it starts.

## Changing texts

Every text has a key, such as `nav.dashboard` for "Dashboard" or `table.new` for "New". To change some, publish the
language into your application:

```bash
npx larakit lang publish en
```

That copies Larakit's English texts to `lang/vendor/larakit/en.json`. Change what you want, and delete the rest: what
the file doesn't have, Larakit takes from its own. A file with only the texts you change is enough:

```json
{
  "nav.dashboard": "Overview",
  "table.new": "Add"
}
```

The panel reads `lang/vendor/larakit` by itself, when the folder is there. A file that changes is read again on the
next request, so you see the change with a reload, without starting the application again.

More of the command:

```bash
# Every language, with * for those written right to left
npx larakit lang list

# Several languages at once
npx larakit lang publish tr ar

# All 64, into another folder
npx larakit lang publish --all --dir resources/lang/larakit
```

<!-- go -->
A folder other than `lang/vendor/larakit` must be named with `LangDir`. `LangDir: "-"` turns the folder off.
<!-- /go -->
<!-- rust -->
A folder other than `lang/vendor/larakit` must be named with `.lang_dir(dir)`. `.no_lang_dir()` turns the folder off.
<!-- /rust -->

The keys starting with `server.` and `roles.` are the server's own messages, such as "This is not a date." or
"Someone else changed this record.", and the texts of the Roles screen. They change the same way.

### Texts in code

A few texts can also be changed in code, for one language, without a file:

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
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Translations: map[string]map[string]string{
			"en": {"nav.dashboard": "Overview", "table.new": "Add"},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .translations("en", [("nav.dashboard", "Overview"), ("table.new", "Add")])
}
```

### Labels made from keys

A [column made from a key](../tables/columns/overview.md#columns-made-from-the-model) without a label of its own has
its label made in English: `published_at` is "Published at" and `user.name` is "User name". For each visitor the
panel looks for the text `labels.` followed by the key as it is written, such as `labels.published_at` or
`labels.user.name`, and shows it when there is one; without one, the English label is shown. The label is used in the
table, in the header row of a CSV export and in the heads of a dashboard list.
The label of a [form field](../forms/fields/overview.md) or an [infolist entry](../infolists/entries.md) made from its key
works the same way, also inside a repeater, in the form of an action and in the validation errors of a repeater's rows.

Larakit's own files have no `labels.` texts: they belong to your application, in your own file such as
`lang/vendor/larakit/tr.json`

```json
{
  "labels.published_at": "Yayın tarihi",
  "labels.user.name": "Yazar"
}
```

or in code:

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
		Name:   "Blog",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Translations: map[string]map[string]string{
			"tr": {"labels.published_at": "Yayın tarihi", "labels.user.name": "Yazar"},
		},
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).translations(
        "tr",
        [
            ("labels.published_at", "Yayın tarihi"),
            ("labels.user.name", "Yazar"),
        ],
    )
}
```

A label you write yourself, with <!-- go -->`.Label("Published")`<!-- /go --><!-- rust -->`.label("Published")`<!-- /rust -->, is shown as you wrote it in every language, and its `labels.` text is not used.

## A language of your own

A language that Larakit doesn't have is a file of your own in the same folder, such as `lang/vendor/larakit/eo.json`
for Esperanto. Keys it leaves out are shown in English. `"_dir"` says which way it is written, `"ltr"` (the default)
or `"rtl"`:

```json
{
  "_dir": "ltr",
  "nav.dashboard": "Panelo",
  "form.save": "Konservi"
}
```

Then the panel can use it: <!-- go -->`Locale: "eo"`<!-- /go --><!-- rust -->`.locale("eo")`<!-- /rust -->, or `eo` from the function of each visitor.

## Where the texts come from

When the same key is in several places, the last one wins:

<!-- go -->
1. Larakit's English.
2. Larakit's texts of the chosen language.
3. `LangFS`: files built into the application, an `fs.FS` with `<locale>.json` or `vendor/larakit/<locale>.json`.
4. `LangDir`: the folder on disk, `lang/vendor/larakit` unless you name another.
5. `Translations`: texts in code, by language.
6. `TranslationsOf`: a function that gives texts for each request, such as from your database.
<!-- /go -->
<!-- rust -->
1. Larakit's English.
2. Larakit's texts of the chosen language.
3. `.lang_fs(...)`: files built into the application with `<locale>.json` or `vendor/larakit/<locale>.json`.
4. `.lang_dir(dir)`: the folder on disk, `lang/vendor/larakit` unless you name another.
5. `.translations(locale, entries)`: texts in code, by language.
6. `.translations_by(...)`: a function that gives texts for each request, such as from your database.
<!-- /rust -->

## The 64 languages

| Code | Code | Code | Code |
|---|---|---|---|
| `am` | `ar` (right to left) | `az` | `bg` |
| `bn` | `bs` | `ca` | `ckb` (right to left) |
| `cs` | `da` | `de` | `el` |
| `en` | `es` | `et` | `eu` |
| `fa` (right to left) | `fi` | `fil` | `fr` |
| `he` (right to left) | `hi` | `hr` | `hu` |
| `hy` | `id` | `it` | `ja` |
| `ka` | `km` | `ko` | `ku` |
| `lt` | `lus` | `lv` | `mk` |
| `mn` | `ms` | `my` | `nb` |
| `ne` | `nl` | `pl` | `pt` |
| `pt_BR` | `ro` | `ru` | `sk` |
| `sl` | `sq` | `sr_Cyrl` | `sr_Latn` |
| `sv` | `sw` | `tg` | `th` |
| `tr` | `uk` | `ur` (right to left) | `uz` |
| `vi` | `zh_CN` | `zh_HK` | `zh_TW` |

The list is <!-- go -->`larakit.Locales`<!-- /go --><!-- rust -->`larakit::LOCALES`<!-- /rust -->.
