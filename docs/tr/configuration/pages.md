---
title: Sayfalar
description: Panelin menüsüne widget, buton, form ya da kendi React bileşeninizle kendi sayfalarını ekleyin.
---

# Sayfalar

Sayfa, menüde kayıtlardan oluşan bir ekran olmayan bir öğedir: bir rapor, bir mağazanın ayarları, bir dizi araç.
Göstermek istediğiniz şey bir kayıt listesi değilse bir sayfa kullanın.

- **Panelin bir sayfası** bir başlığa, bir satır metne, butonlara, [widget'lara](../widgets/overview.md) ve bir forma sahip
  olabilir. Onu bir ekran gibi kodda tanımlarsınız, Larakit çizer.
- **Kendi sayfanız** panelin bir sayfası gibi başlığa ve butonlara sahiptir; geri kalanını, sunucu kodunuzun
  yüklediği verilerle uygulamanızın bir React bileşeni çizer.
- **Bir plugin'in sayfası** bir [plugin](../plugins/using.md) ile gelir.
- **Bir kaydın sayfası**, örneğin geçmişi, bir ekranın her kaydının altında durur.

## Panelin bir sayfası

İşte blogun sayılarını, hemen bir şey yapan bir butonu ve önce bir e-posta adresi soran bir başka butonu içeren bir
sayfa:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
		Pages:   []*larakit.Page{Reports()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Group("Blog").
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status"))
}

// Report, "Send report" butonunun sorduğudur.
type Report struct {
	Email string `json:"email"`
}

func (r *Report) Rules() validation.Rules {
	return validation.For(r, rule.Field(&r.Email, rule.Required, rule.Email))
}

func Reports() *larakit.Page {
	count := func(ctx context.Context, status string) (int, error) {
		return model.Query[models.Post]().WhereEq("status", status).Count(ctx)
	}
	return larakit.NewPage("reports", "Reports").
		Icon("chart").
		Group("Blog").
		Description("How the blog is doing.").
		Widgets(
			larakit.Stats("totals", "Totals", func(ctx context.Context) ([]larakit.Stat, error) {
				drafts, err := count(ctx, "draft")
				if err != nil {
					return nil, err
				}
				published, err := count(ctx, "published")
				return []larakit.Stat{
					{Label: "Drafts", Value: drafts, Href: "posts?filter.status=draft"},
					{Label: "Published", Value: published},
				}, err
			}).Wide(),
		).
		Actions(
			larakit.HeaderAction("refresh", "Refresh feed", func(ctx context.Context) (string, error) {
				return "The feed is up to date.", nil
			}).Icon("refresh"),
			larakit.HeaderAsk("send", "Send report", func(ctx context.Context, in Report) (string, error) {
				return "Sent to " + in.Email + ".", nil
			}, larakit.TextInput("email").Email().Required()).Icon("mail"),
		)
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, TextInput, stats, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .screen(posts())
        .page(reports())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .group("Blog")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
}

/// "Send report" butonunun sorduğu.
#[laravel::input]
#[validate(anyone)]
pub struct Report {
    #[validate(required, email)]
    pub email: String,
}

pub fn reports() -> Page {
    Page::new("reports", "Reports")
        .icon("chart")
        .group("Blog")
        .description("How the blog is doing.")
        .widgets([stats("totals", "Totals", || async {
            let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
            let published = Post::query()
                .filter(Post::status.eq("published"))
                .count()
                .await?;
            Ok(vec![
                Stat::new("Drafts", drafts).href("posts?filter.status=draft"),
                Stat::new("Published", published),
            ])
        })
        .wide()])
        .actions([
            Action::new("refresh", "Refresh feed", |_: ()| async move {
                Ok("The feed is up to date.".to_string())
            })
            .icon("refresh"),
            Action::ask(
                "send",
                "Send report",
                [TextInput::keyed("email").email().required()],
                |_: (), input: Report| async move { Ok(format!("Sent to {}.", input.email)) },
            )
            .icon("mail"),
        ])
}
```

`/admin/reports` adresini ya da menüde "Blog" altındaki "Reports"u açın. Sayfada "Reports" başlığı, "How the blog is
doing." satırı, iki sayı ve başlığın yanında "Refresh feed" ile "Send report" butonları bulunur. "Drafts"a tıklamak
yazıları taslaklara filtrelenmiş olarak açar. "Send report" e-posta adresini soran bir diyalog açar.

Sayfa panelin yolu ve kendi adıyla oluşan adreste, burada `/admin/reports`'ta durur. Adı ekranlarla aynı listeyi
paylaşır; bu yüzden bir ekran ve bir sayfa aynı adı taşıyamaz, ayrıca `panel`, `dashboard`, `plugins`,
`notifications`, `page` ve `widget` adları alınmıştır.

<!-- go -->
| Metot | Ne yapar |
|---|---|
| `NewPage(name, label)` | Sayfa; etiketi menüde ve başlık olarak görünür |
| `.Description(text)` | Başlığın altında bir satır metin |
| `.Widgets(...)` | [Panodaki](../widgets/overview.md) gibi widget'lar. Her ad sayfada bir kez kullanılır |
| `.Actions(...)` | Başlığın yanındaki butonlar. [Butonlar](#butonlar) bölümüne bakın |
| `.Form(...)` | Ayarlar gibi, Save butonu olan bir form. [Bir form](page-forms.md) bölümüne bakın |
| `.Component(name)` | Sayfayı bileşeniniz çizer. [Kendi sayfanız](custom-pages.md#kendi-sayfanz) bölümüne bakın |
| `.Load(f)` | Bileşeninizin aldığı veriler |
| `.Calls(...)` | Bileşeninizin butonlar dışında sunucuda çalıştırdıkları |
| `.Icon(name)` | Menüdeki ikonu. [Navigasyon](navigation.md#konlar) sayfasına bakın |
| `.Group(heading)` | Onu menüde bir başlığın altına koyar |
| `.Allow(check)` | Kimin açabileceği. Varsayılan olarak paneldeki herkes |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `Page::new(name, label)` | Sayfa; etiketi menüde ve başlık olarak görünür |
| `.description(text)` | Başlığın altında bir satır metin |
| `.widgets([...])` | [Panodaki](../widgets/overview.md) gibi widget'lar. Her ad sayfada bir kez kullanılır |
| `.actions([...])` | Başlığın yanındaki butonlar. [Butonlar](#butonlar) bölümüne bakın |
| `.form([...], load, save)` | Ayarlar gibi, Save butonu olan bir form. [Bir form](page-forms.md) bölümüne bakın |
| `.component(name)` | Sayfayı bileşeniniz çizer. [Kendi sayfanız](custom-pages.md#kendi-sayfanz) bölümüne bakın |
| `.load(f)` | Bileşeninizin aldığı veriler |
| `.calls([...])` | Bileşeninizin butonlar dışında sunucuda çalıştırdıkları |
| `.icon(name)` | Menüdeki ikonu. [Navigasyon](navigation.md#konlar) sayfasına bakın |
| `.group(heading)` | Onu menüde bir başlığın altına koyar |
| `.allow(check)` | Kimin açabileceği. Varsayılan olarak paneldeki herkes |
<!-- /rust -->

### Widget'lar

Bir sayfa panonun aldığı her widget'ı alır: istatistikler, grafikler, listeler ve kendi widget'larınız; genişlik,
bağlantı, polling ve kimin gördüğüne dair ayarlarıyla birlikte. Her widget kendi başına yüklenir. Panonun tarih
filtresi sayfada yoktur; bu yüzden oradaki bir widget'ın okuduğu tarih aralığı son 7 gündür.

### Butonlar

<!-- go -->
Butonlar [bir tablonun üstündekilerle](../actions/overview.md#aksiyon-trleri) aynıdır: `HeaderAction` hemen çalışır,
`HeaderAsk` ise önce formunu bir diyalogda açar. `Confirm`, `Danger`, `Color`, `IconOnly` ve `Authorize` orada
çalıştıkları gibi çalışır.
<!-- /go -->
<!-- rust -->
Butonlar [bir tablonun üstündekilerle](../actions/overview.md#aksiyon-trleri) aynıdır: `()` üzerindeki `Action::new`
hemen çalışır, `Action::ask` ise önce formunu bir diyalogda açar. `confirm`, `danger`, `color`, `icon_only` ve
`authorize` orada çalıştıkları gibi çalışır.
<!-- /rust -->
Fonksiyonun döndürdüğü mesaj ziyaretçiye gösterilir ve buton gösterdiklerini değiştirmiş olabileceği için sayfanın
widget'ları yeniden yüklenir.

### Kim açabilir

Ziyaretçinin açamayacağı bir sayfa menüde gösterilmez; adresi, widget'ları ve butonları 403 ile cevap verir. Buna iki
şey karar verir ve ikisinin de onay vermesi gerekir:

- Sayfanın kendi kuralı, <!-- go -->`.Allow(...)`<!-- /go --><!-- rust -->`.allow(...)`<!-- /rust -->.
- Panel ada göre izinler ya da roller kullanıyorsa `page.{name}` izni, burada `page.reports`. Her butonun da bir izni
  vardır: `page.reports.action.send`. Bir formun kaydedebilmesi için `page.{name}.save` gerekir; bu izin yoksa form
  salt okunur gösterilir. [İzinler](../users/permissions.md#ada-gre-izinler) sayfasına bakın.
