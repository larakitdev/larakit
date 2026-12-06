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
  <a href="../../docs/README.md"><img alt="Dokümantasyonu oku" src="../../docs/images/docs-button.svg" height="52"></a>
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

Ekranlarınızı projenizin kendi dilinde tanımlayın: tablolar, formlar, aksiyonlar, bilgi görünümleri (infolist) ve
gösterge panelleri. Larakit bunları paketin içine gömülü modern bir React arayüzüyle sunar; böylece projenizde Node
veya derleme (build) adımı gerekmez. Her dil aynı JSON protokolünü konuşur; yani hepsi aynı arayüze, aynı temalara
ve aynı eklentilere sahip olur. Bugün [Laravel Go](https://laravel.com/go) ve [Laravel Rust](https://laravel.com/rust)
desteklenmektedir.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="İstatistikler, çizgi grafik, çubuklar, sütunlar ve halka grafik içeren bir Larakit gösterge paneli" src="../../docs/images/dashboard.png">
</picture>

Larakit henüz 1.0 öncesindedir; bu nedenle minör sürümlerde API değişiklikleri olabilir. Değişiklikler için
[değişiklik günlüğüne](../../CHANGELOG.md) göz atabilirsiniz.

## Hızlı Başlangıç

### 1. Larakit'i kurun

Bir Laravel Go veya Laravel Rust projesinin içinde şu komutu çalıştırın:

```bash
npx larakit install
```

Komut projenizin dilini algılar, `/admin` adresinde paneli kurar, isteğe bağlı olarak veritabanı tabanlı roller ve
kullanıcı menüsü ekler, değiştireceği tüm dosyaları gösterir ve yazmadan önce onay ister. Ayrıntılar için
[kurulum kılavuzuna](../../docs/getting-started/installation.md) bakın.

### 2. Kaynak, sayfa ve bileşen iskeleti oluşturun

```bash
npx larakit make resource Post
npx larakit make page Settings
npx larakit make widget Overview
```

Her komut `admin/` (Go) veya `src/admin/` (Rust) içinde panelinize kaydetmeye hazır bir başlangıç dosyası üretir.
Adım adım anlatım için [ilk ekranınız](../../docs/getting-started/first-screen.md) rehberini izleyin.

### 3. Sıfır JavaScript ile doğrudan yerelden genişletin

Çekirdek bileşenleri ezmeden ve tek satır JS yazmadan, Go veya Rust içinden doğrudan stilli üst çubuk bağlantıları
(`Link`), sunucu taraflı `TopbarActions` ve 22 yerleşim yuvasına bildirim/uyarı/aksiyon ekleyen `RenderHook` öğeleri
tanımlayın:

```go
panel := &larakit.Panel{
	Name:   "Admin",
	Path:   "/admin",
	Access: func(r *web.Request) bool { return auth.Check(r) },
	Links: []larakit.Link{
		{
			Label: "Docs", Href: "https://larakit.com", Icon: "book",
			Color: "indigo", Variant: "soft", Size: "sm",
			Badge: "v1", BadgeColor: "success",
		},
	},
	TopbarActions: []action.Action[larakit.None]{
		larakit.HeaderAction("sync", "Sync", func(ctx context.Context) (string, error) {
			return "Synced.", nil
		}).Icon("refresh").Color("primary").Soft().Size("sm"),
	},
}
panel.RenderHook("content.start",
	larakit.HookBanner("Maintenance").
		Description("Read-only mode starts at 02:00 UTC.").
		Icon("warning").Color("warning"),
)
```

```rust
let panel = Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .links([
        Link::new("Docs", "https://larakit.com")
            .icon("book").color("indigo").soft().size("sm")
            .badge("v1").badge_color("success"),
    ])
    .topbar_action(
        Action::new("sync", "Sync", |_: ()| async { Ok("Synced.".to_owned()) })
            .icon("refresh").color("primary").soft().size("sm"),
    )
    .render_hook(
        "content.start",
        HookItem::banner("Maintenance")
            .description("Read-only mode starts at 02:00 UTC.")
            .icon("warning").color("warning"),
    );
```

22 kanca noktası, izinler ve eklenti kancaları için [Üst Çubuk ve Render Kancaları](../../docs/panel/hooks.md)
sayfasına bakın.

## Neler var?

- **Düğme ve Aksiyon Sistemi:** 12 anlamsal renk × 5 varyant (`solid`, `soft`, `outline`, `ghost`, `link`), 4 boyut,
  `IconOnly`, `ToggleButtons`, satır/toplu/üst-alan/sayfa/üst-çubuk/kanca
  [aksiyonları](../../docs/resources/actions.md), `Confirm`, `Ask` formları, `SlideOver` çekmeceleri ve
  özelleştirilebilir modal genişlik ve etiketleri.
- **Formlar ve 20+ Alan Türü:** `RichEditor`, `MarkdownEditor`, `CodeEditor`, `TagsInput`, `KeyValue`, `Repeater`,
  `Slider`, `OneTimeCode`, `FileUpload` ve "yeni oluştur" destekli aranabilir ilişki seçicileri; `Section`, `Tabs`,
  `Grid`, `Fieldset`, `Callout` ve çok adımlı `Wizard` düzenleriyle — tamamı sunucuda doğrulanır. Bkz.
  [Formlar](../../docs/resources/forms.md) ve [Alanlar](../../docs/resources/fields.md).
- **Tablolar ve Veri Ekranları:** Arama, sıralama, canlı `tabCounts` destekli [tablo sekmeleri](../../docs/resources/tables.md),
  sütun özetleri (`sum`, `avg`, `min`, `max`, `count`), satır içi hücre düzenleme, satır gruplama, sürükle-bırak
  sıralama, CSV dışa/içe aktarım, ertelenmiş/üst/modal filtreler ve Go dilimleri veya Rust yapılarıyla beslenen
  modelsiz [Veri ekranları](../../docs/resources/data-screens.md).
- **Infolist ve İlişki Yöneticileri:** 11 girdi türüne sahip salt okunur kayıt görünümleri
  ([Infolist'ler](../../docs/resources/infolists.md)) ve tam alt-kayıt CRUD'lu iç içe `HasMany`
  [İlişki yöneticileri](../../docs/resources/relation-managers.md).
- **Gösterge Panelleri ve Grafikler:** İstatistikler, Liste bileşenleri, Çubuk, Çizgi, Sütun, Halka, Pasta ve Alan
  grafikleri (tekli ve çoklu seri), genel tarih filtresi ve `DeferFilters` ile bileşene özel filtreler. Bkz.
  [Gösterge Panelleri](../../docs/dashboards.md).
- **Çoklu Kiracılık ve RBAC:** Çalışma alanı değiştirici ve oturumda tutulan kiracı izolasyonuyla istek bazlı
  [çoklu kiracılık](../../docs/panel/tenancy.md), sunucu zorunlu `Can` geri çağırmaları veya veritabanı tabanlı
  `Roles` ve isteğe bağlı [Roller ekranı](../../docs/permissions.md#built-in-roles-screen) (`#/roles`).
- **Aşamalı Özelleştirme:**
  - **22 Render Kancası:** Sıfır JS'li sunucu `RenderHook` öğeleri (`HookButton`, `HookAction`, `HookBadge`,
    `HookBanner`, `HookText`) veya `npx larakit hooks publish` ile istemci `api.hook(...)` eklentileri.
  - **22 Arayüz Yuvası Geçersiz Kılma:** `npx larakit ui publish` ile Larakit'i çatallamadan yerel React sarmalayıcıları
    üretin.
  - **33 shadcn Tarzı CSS Token'ı ve 8 Hazır Tema:** `npx larakit theme publish` ile karanlık mod
    (`system`/`light`/`dark`) ve düzenlenebilir `@layer` CSS. Bkz.
    [Temalar ve düzen](../../docs/panel/themes-and-layout.md).
  - **64 Yerleşik Dil:** Otomatik RTL (`ar`, `ckb`, `fa`, `he`, `ur`) ve `npx larakit lang publish` ile Laravel tarzı
    JSON çeviri geçersiz kılmaları. Bkz. [Yerelleştirme](../../docs/panel/localization.md).
- **Varsayılan Olarak Güvenli:** CSRF koruması, katı Content Security Policy, iyimser düzenleme kilitlemesi ve
  `Access` kuralı olmadan başlamayı reddeden paneller. Bkz. [Güvenlik](../../docs/security.md).

## Yapay Zekâya Hazır Yetenekler (AI-Ready Skills)

Larakit, tüm Go, Rust, CLI ve protokol API'lerini **10 yerleşik ajan yeteneği (skill)** ile yapay zekâ araçları için
doğrudan keşfedilebilir tutar:

```bash
# Tüm yerleşik yetenekleri listele
npx larakit skills list

# .agents/skills içine kur (Codex / Antigravity, varsayılan)
npx larakit skills install

# Veya Claude Code (.claude/skills), Cursor (.cursor/skills) ya da hepsini hedefle
npx larakit skills install --target claude
npx larakit skills install --target cursor
npx larakit skills install --target all
```

| Yetenek (Skill) | Kapsamı |
|---|---|
| `larakit` | Go ve Rust panel API'leri için ana genel bakış ve yönlendirici |
| `larakit-buttons` | 12 renk × 5 varyant düğme sistemi, `ToggleButtons`, üst çubuk ve kanca yerleşimi |
| `larakit-hooks-and-overrides` | 22 render kancası, `Link`/`TopbarActions`, CSS token'ları, diller ve 22 arayüz yuvası geçersiz kılma |
| `larakit-resources-and-tables` | Kaynaklar, `DataScreen`, sütunlar, sekmeler, özetler, satır içi düzenleme, gruplama, CSV içe/dışa aktarım |
| `larakit-forms-and-fields` | 20+ form alanı, `Callout`, `Wizard`, koşullu görünürlük ve sunucu doğrulaması |
| `larakit-actions-and-modals` | Satır, toplu, üst-alan, sayfa, üst-çubuk ve kanca aksiyonları, `Ask` formları, `SlideOver` çekmeceleri |
| `larakit-infolists-and-relations` | Bağımsız `Infolist` görünümleri ve `HasMany` ilişki yöneticileri |
| `larakit-dashboards-and-widgets` | Gösterge panelleri, özel `Page` / `PageForm` / `RecordPage`, grafikler ve bileşen filtreleri |
| `larakit-auth-roles-and-tenancy` | `Access`, `User`/`Visitor`, `Can` vs `Roles`, `RolesScreen` ve çoklu kiracılık |
| `larakit-plugins-and-cli` | `npx larakit` CLI, `larakit.json` şeması, eklenti JS `api` ve tarayıcı testleri |

Ayrıntılar için [Komut satırı](../../docs/cli.md) ve [Eklentiler](../../docs/plugins.md) sayfalarına bakın.

## Gereksinimler

| | Sürüm |
|---|---|
| Go | 1.27.4 veya üzeri, go.laravel.com v0.2 ile |
| Rust | 1.99 veya üzeri, laravel-rust 0.2 ile |
| Veritabanları | SQLite, PostgreSQL ve MySQL |
| `larakit` komutu | Node.js 20.11 veya üzeri, yalnızca kendi bilgisayarınızda |

## Katkıda Bulunma

Larakit bu depoda geliştirilir: `go` ve `rust` paketleri, `ui` React arayüzünü, `cli` `larakit` komutunu, `skills`
yerleşik ajan yeteneklerini ve `protocol` her dilin geçmesi gereken testlerle birlikte JSON protokolünü içerir.
[larakit-go](https://github.com/larakitdev/larakit-go) ve [larakit-rust](https://github.com/larakitdev/larakit-rust)
salt okunur kopyalardır. Sorun bildirimleri ve pull request'ler memnuniyetle karşılanır; büyük bir değişiklik için
lütfen önce bir issue açın.

Güvenlik açıklarını lütfen [SECURITY.md](../../SECURITY.md) dosyasında açıklandığı şekilde gizli olarak bildirin.

## Lisans

MIT. Bkz. [LICENSE](../../LICENSE). Laravel, Laravel Holdings Inc. şirketinin ticari markasıdır. Larakit bağımsız
bir projedir; Laravel tarafından yapılmamıştır ve Laravel ile bağlantılı değildir.
