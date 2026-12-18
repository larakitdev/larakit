---
title: Aksiyonlar
description: Bir kayıtta, aynı anda birçok kayıtta ya da tablonun üstünde tek bir iş yapan, onay soran ya da küçük bir formu olan butonlar.
---

# Aksiyonlar

Aksiyon, sunucuda kodunuzu çalıştıran bir butondur; örneğin "Publish" ya da "Send invoice". Tablonun her satırında,
checkbox'larla seçilen kayıtlarda ya da tablonun üstünde olabilir. Önce bir soru sorabilir ya da küçük bir form
gösterebilir ve ne yaptığını kullanıcıya söyler. Düz düzenleme olmayan her iş için bir aksiyon kullanın.

## Aksiyonlu bir ekran

Bu yazılar ekranında her tür aksiyon var: her satırda Publish, Send back ve Archive; seçilen satırlarda Publish;
tablonun üstünde Refresh ve Delete:

```go
// admin/posts.go
package admin

import (
	"context"
	"fmt"
	"net/http"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// Reason, Send back aksiyonunun istediği şeydir.
type Reason struct {
	Text string `json:"text"`
}

func (in *Reason) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.Text, rule.Required, rule.Max(200)))
}

// Posts, blog yazılarının ekranıdır; onları yayımlamak, geri göndermek ve arşivlemek için butonları vardır.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Badge("status", "Status").Colors(map[string]string{
				"draft": "warning", "published": "success", "archived": "gray",
			}),
		).
		Actions(
			action.New("publish", "Publish", publish).Icon("send").Authorize(isDraft),
			larakit.Ask("send-back", "Send back", sendBack,
				larakit.Textarea("text").Label("Reason").Required().MaxLength(200),
			).Icon("x").Authorize(isPublished),
			action.New("archive", "Archive", archive).
				Confirm("Archive this post? Readers can't see it any more.").
				Danger().Icon("archive").InMenu(),
		).
		BulkActions(
			action.NewBulk("publish", "Publish", publishAll).Icon("send").Authorize(isDraft),
		).
		HeaderActions(
			larakit.HeaderAction("refresh", "Refresh feed", refreshFeed).Icon("refresh"),
		).
		Deletable().
		AllowDelete(isDraft)
}

func isDraft(_ context.Context, p *models.Post) bool     { return p.Status == "draft" }
func isPublished(_ context.Context, p *models.Post) bool { return p.Status == "published" }

// publish, bir yazıyı yayımlar.
func publish(ctx context.Context, p *models.Post) (string, error) {
	p.Status = "published"
	return "Published.", model.Save(ctx, p)
}

// sendBack, yayımlanmış bir yazıyı yazılan gerekçeyle yeniden taslak yapar.
func sendBack(ctx context.Context, p *models.Post, in Reason) (string, error) {
	p.Status = "draft"
	return "Sent back: " + in.Text, model.Save(ctx, p)
}

// archive, bir yazıyı gizler; zaten arşivlenmiş olanı reddeder.
func archive(ctx context.Context, p *models.Post) (string, error) {
	if p.Status == "archived" {
		return "", web.Errorf(http.StatusConflict, "This post is archived already.")
	}
	p.Status = "archived"
	return "Archived.", model.Save(ctx, p)
}

// publishAll, seçilen taslakları yayımlar.
func publishAll(ctx context.Context, posts []*models.Post) (string, error) {
	for _, p := range posts {
		p.Status = "published"
		if err := model.Save(ctx, p); err != nil {
			return "", err
		}
	}
	return fmt.Sprintf("%d published.", len(posts)), nil
}

// refreshFeed hiçbir yazıyla ilgili değildir: tablonun üstündeki butondan çalışır.
func refreshFeed(ctx context.Context) (string, error) {
	return "The feed is up to date.", nil
}
```

```rust
// src/admin/posts.rs
use larakit::action::{Action, Bulk};
use larakit::{Resource, Textarea, badge, text};
use laravel::http::Request;
use laravel::model::update;

use crate::models::Post;

/// Send back aksiyonunun istediği şey.
#[laravel::input]
#[validate(anyone)]
pub struct Reason {
    #[validate(required, max_length(200))]
    pub text: String,
}

/// Blog yazılarının ekranı; onları yayımlamak, geri göndermek ve arşivlemek için butonları vardır.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            badge("status", "Status", |p: &Post| p.status.clone()).colors([
                ("draft", "warning"),
                ("published", "success"),
                ("archived", "gray"),
            ]),
        ])
        .actions([
            Action::new("publish", "Publish", publish)
                .icon("send")
                .authorize(is_draft),
            Action::ask(
                "send-back",
                "Send back",
                [Textarea::keyed("text")
                    .label("Reason")
                    .required()
                    .max_length(200)],
                send_back,
            )
            .icon("x")
            .authorize(is_published),
            Action::new("archive", "Archive", archive)
                .confirm("Archive this post? Readers can't see it any more.")
                .danger()
                .icon("archive")
                .in_menu(),
        ])
        .bulk_actions([Bulk::new("publish", "Publish", publish_all)
            .icon("send")
            .authorize(is_draft)])
        .header_actions([Action::new("refresh", "Refresh feed", refresh_feed).icon("refresh")])
        .deletable(remove_post)
        .allow_delete(is_draft)
}

fn is_draft(_: &Request, post: &Post) -> bool {
    post.status == "draft"
}

fn is_published(_: &Request, post: &Post) -> bool {
    post.status == "published"
}

/// Bir yazıyı yayımlar.
async fn publish(mut post: Post) -> laravel::Result<String> {
    update!(post {
        status: "published".to_string(),
    })
    .await?;
    Ok("Published.".to_string())
}

/// Yayımlanmış bir yazıyı yazılan gerekçeyle yeniden taslak yapar.
async fn send_back(mut post: Post, input: Reason) -> laravel::Result<String> {
    update!(post {
        status: "draft".to_string(),
    })
    .await?;
    Ok(format!("Sent back: {}", input.text))
}

/// Bir yazıyı gizler; zaten arşivlenmiş olanı reddeder.
async fn archive(mut post: Post) -> laravel::Result<String> {
    if post.status == "archived" {
        return Err(laravel::abort_with(409, "This post is archived already."));
    }
    update!(post {
        status: "archived".to_string(),
    })
    .await?;
    Ok("Archived.".to_string())
}

/// Seçilen taslakları yayımlar.
async fn publish_all(posts: Vec<Post>) -> laravel::Result<String> {
    let done = posts.len();
    for mut post in posts {
        update!(post {
            status: "published".to_string(),
        })
        .await?;
    }
    Ok(format!("{done} published."))
}

/// Hiçbir yazıyla ilgili değildir: tablonun üstündeki butondan çalışır.
async fn refresh_feed(_: ()) -> laravel::Result<String> {
    Ok("The feed is up to date.".to_string())
}

/// Bir yazıyı ve onun etiket bağlantılarını siler.
async fn remove_post(post: Post) -> laravel::Result<()> {
    post.tags().sync(Vec::<i64>::new()).await?;
    post.delete().await
}
```

`/admin/posts` adresini açın. Taslak bir yazıda Publish butonu, yayımlanmış bir yazıda Send back butonu vardır; her
satırın ⋮ menüsünde de Archive ve Delete bulunur. Publish'e basın: yazı hemen yayımlanır, ekranın altında
"Published." görünür ve tablo yeni durumla yeniden yüklenir. Send back, gerekçe soran küçük bir form açar. Archive ve
Delete önce sorar. Birkaç taslağı işaretleyin; tablonun üstündeki çubuk hepsi için Publish ve Delete sunar. Refresh
feed, New butonunun yanındadır.

<!-- go -->
Aksiyonlar panellerden hiç haberi olmayan `github.com/larakitdev/larakit-go/action` paketindedir. Form ekleyen ya da
hiçbir kayıtla ilgili olmayan fonksiyonlar, yani `Ask`, `HeaderAction` ve `HeaderAsk`, `larakit` içindedir.
<!-- /go -->
<!-- rust -->
Aksiyonlar `larakit::action` modülündedir: tek kayıt ya da kayıtsız için `Action`, seçilen kayıtlar için `Bulk`.
<!-- /rust -->

## Aksiyon türleri

<!-- go -->
| Nerede | Ne ile yapılır | Nereye verilir |
| --- | --- | --- |
| Her satırda, tek kayıt için | `action.New`, `larakit.Ask` | `Actions` |
| Seçilen kayıtlarda | `action.NewBulk` | `BulkActions` |
| Tablonun üstünde, kayıtsız | `larakit.HeaderAction`, `larakit.HeaderAsk` | `HeaderActions` |
| Panelin bir [sayfasında](../configuration/pages.md#butonlar) | `larakit.HeaderAction`, `larakit.HeaderAsk` | sayfanın `Actions`'ı |
| Üst çubukta ya da bir render hook'ta | `larakit.HeaderAction`, `larakit.HeaderAsk` | `Panel.TopbarAction`, `larakit.HookAction` |
<!-- /go -->
<!-- rust -->
| Nerede | Ne ile yapılır | Nereye verilir |
| --- | --- | --- |
| Her satırda, tek kayıt için | `Action::new`, `Action::ask` | `actions` |
| Seçilen kayıtlarda | `Bulk::new` | `bulk_actions` |
| Tablonun üstünde, kayıtsız | `()` üzerinde `Action::new`, `Action::ask` | `header_actions` |
| Panelin bir [sayfasında](../configuration/pages.md#butonlar) | `()` üzerinde `Action::new`, `Action::ask` | sayfanın `actions`'ı |
| Üst çubukta ya da bir render hook'ta | `()` üzerinde `Action::new`, `Action::ask` | `Panel::topbar_action`, `HookItem::action` |
<!-- /rust -->

Bir [ilişki yöneticisinin](../resources/relation-managers.md) ve bir [kaydın sayfasının](../resources/pages.md#bir-kaydn-sayfalar)
aksiyonları bir ekranınkiler gibi çalışır. Üst çubuktaki ve hook'lardaki aksiyonlar için [üst çubuk ve render
hook'lar](../styling/render-hooks.md) sayfasına bakın.

## Tek kayıt için bir aksiyon

Bir aksiyonun bir adı, bir etiketi ve bir fonksiyonu vardır. Fonksiyon kaydı alır ve kullanıcıya bir mesaj ya da bir
hata geri verir.

Ad, aksiyonun adresinin ve izninin (`posts.action.publish`) bir parçasıdır; bu yüzden kısadır, küçük harflidir ve
boşluk içermez. Bir ekranın her aksiyonunun kendine ait bir adı vardır.

### Kim çalıştırabilir

<!-- go -->
`Authorize`, aksiyonun her kayıtta çalışıp çalışamayacağına karar verir; Publish için `isDraft`'ın yaptığı gibi.
Kaydını reddettiği bir satırda o aksiyonun butonu olmaz, sunucu da ona gelen bir isteği reddeder. `Authorize`
verilmezse aksiyon her kayıtta çalışabilir.
<!-- /go -->
<!-- rust -->
`authorize`, aksiyonun her kayıtta çalışıp çalışamayacağına karar verir; Publish için `is_draft`'ın yaptığı gibi.
Kaydını reddettiği bir satırda o aksiyonun butonu olmaz, sunucu da ona gelen bir isteği reddeder. `authorize`
verilmezse aksiyon her kayıtta çalışabilir.
<!-- /rust -->

Bunun üstüne her aksiyonun bir izni vardır: `{screen}.action.{name}`. Panel rol kullanıyorsa bir rolün bu izne sahip
olması gerekir. Bkz. [izinler](../users/permissions.md).

### Mesaj

Fonksiyonun geri verdiği şey, ekranın altında bir bildirimde gösterilir; örneğin "Published.". Hiçbir şey göstermemek
için boş bir metin döndürün. Ardından tablo yeniden yüklenir, böylece kaydı şimdiki haliyle gösterir.

Kendi mesajınızla reddetmek için, Archive'ın zaten arşivlenmiş bir yazı için yaptığı gibi, durum kodu ve metni olan
bir hata döndürün. Kullanıcı metni görür. Diğer her hata aksiyonu durdurur ve kullanıcı başarısız olduğunu görür.

## Silme

Silme hazır bir aksiyondur. Her satıra bir Delete butonu, tabloya da toplu bir Delete verir. İkisi de önce "This can't
be undone." ile sorar, tehlike olarak işaretlenir ve `trash` ikonuna sahiptir. İzinleri `{screen}.action.delete`'tir.
Kaydın [yüklenmiş dosyaları](../forms/file-uploads.md#eski-dosyalar) varsa kayıt gittikten sonra onlar da silinir.

<!-- go -->
`Deletable` onu açar. Kaydı `model.Delete` ile siler ve kaydın her [çoka çok alandaki](../forms/selects/relations.md#oka-ok)
bağlantılarını aynı transaction içinde kaldırır.
<!-- /go -->
<!-- rust -->
`deletable` onu açar. Tek bir kaydı silen fonksiyonu alır; örneğin `Post::delete` ya da yukarıdaki `remove_post` gibi,
yazının etiket bağlantılarını da kaldıran kendi fonksiyonunuz. Bir transaction içinde çalışır.
<!-- /rust -->

<!-- go -->
`AllowDelete`, yukarıda `isDraft`'ın yaptığı gibi, hangi kayıtların silinebileceğine karar verir. Diğerlerinin Delete
butonu olmaz, toplu Delete de onları atlar.
<!-- /go -->
<!-- rust -->
`allow_delete`, yukarıda `is_draft`'ın yaptığı gibi, hangi kayıtların silinebileceğine karar verir. Diğerlerinin
Delete butonu olmaz, toplu Delete de onları atlar.
<!-- /rust -->

Kendi yönteminizle silmek için `delete` adında bir satır aksiyonu ya da toplu aksiyon ekleyin. Larakit o zaman
kendisininki yerine sizinkini kullanır.

## Sırada ne var

- [Formlar](../forms/overview.md): kayıt oluşturun ve düzenleyin.
- [Alanlar](../forms/fields/overview.md): aksiyon formları için de bütün alan türleri.
- [İzinler](../users/permissions.md): hangi aksiyonu kimin çalıştırabileceği.
