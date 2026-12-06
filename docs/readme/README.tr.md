<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Laravel için yönetim panelleri.</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="Canlı demoyu dene" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="../tr/README.md"><img alt="Dokümantasyonu oku" src="../../docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="../../LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">

[English](../../README.md) · **Türkçe** · [Español](README.es.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

</p>

Larakit, bir [Laravel Go](https://laravel.com/go) ya da [Laravel Rust](https://laravel.com/rust) uygulamasına yönetim paneli ekler. Tabloları, formları, aksiyonları ve gösterge panellerini sunucu kodunuzda tanımlarsınız. Larakit bunları Inertia sayfaları olarak gönderir; uygulamanızın kendi React arayüzü de `@larakit/react` paketiyle, sunucuda da çizer.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="İstatistikler, çizgi grafik, çubuklar, sütunlar ve halka grafik içeren bir Larakit gösterge paneli" src="../../docs/images/dashboard.png">
</picture>

Larakit henüz 1.0 öncesinde; küçük bir sürüm de API'yi değiştirebilir. Neyin değiştiğini [değişiklik günlüğü](../../CHANGELOG.md) anlatır.

## Hızlı başlangıç

Yeni bir Laravel Go ya da Laravel Rust projesinde:

```bash
npx larakit install
```

Komut üç soru sorar (panelin adresi, roller, ilk yönetici), paneli ve sayfalarını arayüze ekler, uygulamayı derler ve ilk yöneticiyi oluşturur. Uygulamayı başlatıp `/admin` adresini açın.

Larakit 0.4'ten mi geliyorsunuz? `npx larakit upgrade` uygulamanızı 0.5'e taşır ve elle yapılacakları listeler.

## Daha fazlası

Kurulumdan ilk ekrana, formlardan rollere, temalardan eklentilere kadar her şey [Türkçe dokümantasyonda](../tr/README.md) anlatılıyor; [larakit.com/docs](https://larakit.com/docs) her sayfayı Go ve Rust için ayrı gösterir.

## Gereksinimler

| | Sürüm |
|---|---|
| Go | 1.27.4 veya üstü, go.laravel.com v0.2 |
| Rust | 1.99 veya üstü, laravel-rust 0.2 |
| Node.js | 20.11 veya üstü (Uygulamanın arayüzü ve `larakit` komutu için) |
| Veritabanları | SQLite, PostgreSQL, MySQL |

## Lisans

MIT. Bkz. [LICENSE](../../LICENSE). Laravel, Laravel Holdings Inc.'in ticari markasıdır. Larakit bağımsız bir projedir; Laravel tarafından yapılmamıştır ve Laravel ile bağlantılı değildir.
