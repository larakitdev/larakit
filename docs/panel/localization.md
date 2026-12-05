---
title: Localization
description: All 64 Filament languages, automatic RTL, per-request locale selection, Laravel-style vendor overrides, and custom languages.
---

# Localization

Larakit bundles every built-in language from Laravel Filament (**64 languages**, including full RTL layout support for `ar`, `ckb`, `fa`, `he`, and `ur`).

Every string in the chrome — navigation, dates, pagination, filters, bulk actions, forms, rich editor toolbar, file uploads, and `"Log out"` — as well as numbers, currencies, and relative dates (`Intl`), adapts automatically. Only the active language's translations are sent with the panel definition.

The server's own messages use the same files and the same language: validation errors such as "This is not a date.",
"Someone else changed this record.", the Roles screen's messages, the default Delete action and the built-in permission
names. Their keys start with `server.` and `roles.`, and they can be changed like any other key. Texts you give a screen
yourself, such as labels and action messages, are shown as you wrote them.

## Choosing a language

```go
&larakit.Panel{
    Name:   "Admin",
    Path:   "/admin",
    Access: access,
    Locale: "tr",
}
```

```rust
Panel::new("Admin", "/admin", access)
    .locale("tr")
```

To choose the language per visitor or session:

```go
&larakit.Panel{
    LocaleOf: func(r *web.Request) string {
        return userLocale(r)
    },
}
```

```rust
Panel::new("Admin", "/admin", access)
    .locale_by(|request| user_locale(request))
```

Region/hyphen variants such as `pt-br`, `zh-cn`, `tr-TR`, and `en-US` are normalized automatically. Unknown locale codes fail <!-- go -->`Panel.Check()`<!-- /go --><!-- rust -->`Panel::check()`<!-- /rust --> at startup.

## Laravel-style vendor overrides & custom languages

Just like PHP Laravel's `php artisan vendor:publish --tag=larakit-lang` workflow, you can publish any built-in language file to `lang/vendor/larakit/<locale>.json` and customize individual keys — or add brand-new languages:

```sh
# List all 64 bundled languages (* marks RTL)
npx larakit lang list

# Publish one or more languages into lang/vendor/larakit/
npx larakit lang publish tr ar

# Publish all 64 languages or choose a custom directory
npx larakit lang publish --all --dir resources/lang/larakit
```

Larakit automatically reads `lang/vendor/larakit` (then `lang/larakit`) when present — **partial files are merged on top of the built-in translations**, so overriding 3 keys only requires those 3 keys in your JSON file:

```json
{
  "nav.dashboard": "Genel Bakış",
  "table.new": "Yeni Kayıt"
}
```

### Adding a brand-new language

Drop a file such as `lang/vendor/larakit/eo.json` (and optionally set `"_dir": "rtl"` or `"ltr"`):

```json
{
  "_dir": "ltr",
  "nav.dashboard": "Panelo",
  "form.save": "Konservi"
}
```

Any keys you omit fall back cleanly to English, and <!-- go -->`Locale: "eo"`<!-- /go --><!-- rust -->`.locale("eo")`<!-- /rust --> passes startup validation.

### Programmatic overrides & embedded FS

Resolution order (last wins):

1. Built-in English (`en`)
2. Built-in selected locale (`tr`, `ar`, etc.)
<!-- go -->
3. `LangFS` (`<locale>.json` or `vendor/larakit/<locale>.json`, an `fs.FS`)
4. `LangDir` (disk directory, auto-reloads when file mtime changes; set `"-"` to disable)
5. `Translations` (a `map[string]map[string]string`)
6. `TranslationsOf` (per-request map)
<!-- /go -->
<!-- rust -->
3. `.lang_fs(...)` (`<locale>.json` or `vendor/larakit/<locale>.json`, an embedded folder)
4. `.lang_dir(dir)` (disk directory, auto-reloads when file mtime changes; call `.no_lang_dir()` to disable)
5. `.translations(locale, entries)`
6. `.translations_by(...)` (per-request map)
<!-- /rust -->

## Supported languages (64)

| Code | Code | Code | Code |
|---|---|---|---|
| `am` | `ar` (RTL) | `az` | `bg` |
| `bn` | `bs` | `ca` | `ckb` (RTL) |
| `cs` | `da` | `de` | `el` |
| `en` | `es` | `et` | `eu` |
| `fa` (RTL) | `fi` | `fil` | `fr` |
| `he` (RTL) | `hi` | `hr` | `hu` |
| `hy` | `id` | `it` | `ja` |
| `ka` | `km` | `ko` | `ku` |
| `lt` | `lus` | `lv` | `mk` |
| `mn` | `ms` | `my` | `nb` |
| `ne` | `nl` | `pl` | `pt` |
| `pt_BR` | `ro` | `ru` | `sk` |
| `sl` | `sq` | `sr_Cyrl` | `sr_Latn` |
| `sv` | `sw` | `tg` | `th` |
| `tr` | `uk` | `ur` (RTL) | `uz` |
| `vi` | `zh_CN` | `zh_HK` | `zh_TW` |
