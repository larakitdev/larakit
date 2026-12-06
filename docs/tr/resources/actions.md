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
				larakit.Textarea("text", "Reason").Required().MaxLength(200),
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
use larakit::{Resource, badge, nothing, text, textarea};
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
                [textarea("text", "Reason", nothing)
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
| Panelin bir [sayfasında](../panel/pages.md#butonlar) | `larakit.HeaderAction`, `larakit.HeaderAsk` | sayfanın `Actions`'ı |
| Üst çubukta ya da bir render hook'ta | `larakit.HeaderAction`, `larakit.HeaderAsk` | `Panel.TopbarAction`, `larakit.HookAction` |
<!-- /go -->
<!-- rust -->
| Nerede | Ne ile yapılır | Nereye verilir |
| --- | --- | --- |
| Her satırda, tek kayıt için | `Action::new`, `Action::ask` | `actions` |
| Seçilen kayıtlarda | `Bulk::new` | `bulk_actions` |
| Tablonun üstünde, kayıtsız | `()` üzerinde `Action::new`, `Action::ask` | `header_actions` |
| Panelin bir [sayfasında](../panel/pages.md#butonlar) | `()` üzerinde `Action::new`, `Action::ask` | sayfanın `actions`'ı |
| Üst çubukta ya da bir render hook'ta | `()` üzerinde `Action::new`, `Action::ask` | `Panel::topbar_action`, `HookItem::action` |
<!-- /rust -->

Bir [ilişki yöneticisinin](relation-managers.md) ve bir [kaydın sayfasının](../panel/pages.md#bir-kaydn-sayfalar)
aksiyonları bir ekranınkiler gibi çalışır. Üst çubuktaki ve hook'lardaki aksiyonlar için [üst çubuk ve render
hook'lar](../panel/hooks.md) sayfasına bakın.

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
olması gerekir. Bkz. [izinler](../permissions.md).

### Mesaj

Fonksiyonun geri verdiği şey, ekranın altında bir bildirimde gösterilir; örneğin "Published.". Hiçbir şey göstermemek
için boş bir metin döndürün. Ardından tablo yeniden yüklenir, böylece kaydı şimdiki haliyle gösterir.

Kendi mesajınızla reddetmek için, Archive'ın zaten arşivlenmiş bir yazı için yaptığı gibi, durum kodu ve metni olan
bir hata döndürün. Kullanıcı metni görür. Diğer her hata aksiyonu durdurur ve kullanıcı başarısız olduğunu görür.

## Görünüşü

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Confirm(question)` | Aksiyon çalışmadan önce bir soru sorar. Kullanıcı yine de hayır diyebilir. |
| `Danger()` | Bir şeyi yok eden bir aksiyonu işaretler. Butonu ve sorusu tehlike renginde, varsayılan olarak kırmızıdır. |
| `Icon(name)` | Butondaki resim. Verilmezse buton yalnızca etiketini gösterir. |
| `Color(color)` | 12 renkten biri: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` ya da `cyan`. |
| `Variant(v)` | Butonun stili: `solid`, `soft`, `outline`, `ghost` ya da `link`. `Solid()`, `Soft()`, `Outline()`, `Ghost()` ve `Link()` bunun kısa yollarıdır. |
| `Size(size)` | Butonun boyutu: `xs`, `sm`, `md` ya da `lg`. |
| `IconOnly()` | Yalnızca ikonu gösterir; etiket tooltip olur. Bir ikon gerektirir. |
| `InMenu()` | Bir satırın aksiyonunu satırın ⋮ menüsüne koyar. Yalnızca satır aksiyonları. |
| `Outside()` | Bir satırın aksiyonunu ⋮ menüsünün dışında, ayrı bir buton olarak tutar. Yalnızca satır aksiyonları. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `confirm(question)` | Aksiyon çalışmadan önce bir soru sorar. Kullanıcı yine de hayır diyebilir. |
| `danger()` | Bir şeyi yok eden bir aksiyonu işaretler. Butonu ve sorusu tehlike renginde, varsayılan olarak kırmızıdır. |
| `icon(name)` | Butondaki resim. Verilmezse buton yalnızca etiketini gösterir. |
| `color(color)` | 12 renkten biri: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` ya da `cyan`. |
| `variant(v)` | Butonun stili: `solid`, `soft`, `outline`, `ghost` ya da `link`. `solid()`, `soft()`, `outline()`, `ghost()` ve `link()` bunun kısa yollarıdır. |
| `size(size)` | Butonun boyutu: `xs`, `sm`, `md` ya da `lg`. |
| `icon_only()` | Yalnızca ikonu gösterir; etiket tooltip olur. Bir ikon gerektirir. |
| `in_menu()` | Bir satırın aksiyonunu satırın ⋮ menüsüne koyar. Yalnızca satır aksiyonları. |
| `outside()` | Bir satırın aksiyonunu ⋮ menüsünün dışında, ayrı bir buton olarak tutar. Yalnızca satır aksiyonları. |
<!-- /rust -->

Son ikisinden hiçbiri verilmezse tablo karar verir: birden fazla aksiyonu olan bir satır onları ⋮ menüsüne koyar.
Bir satırın View ve Edit butonlarının nasıl göründüğü ve bütün satır butonlarının ikon olup olmadığı
[tablolar](tables.md#view-ve-edit-butonlar) sayfasında.

İkon adları panelin ikon setindeki adlardır; örneğin `send`, `check`, `archive`, `trash`, `mail` ya da `download`.
Listenin tamamı <!-- go -->`larakit.Icons`<!-- /go --><!-- rust -->`larakit::ICONS`<!-- /rust -->'tadır ve panel
kendi ikonlarını ekleyebilir. Larakit tanımadığı bir ikonu panel başlarken reddeder.

### Soru ve form

Bir soru ya da form, ekranın ortasında, tablonun üzerinde bir dialog içinde açılır. Bu seçenekler onu değiştirir:

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `SlideOver()` | Dialog'u ekranın kenarında bir çekmece olarak açar. |
| `ModalEyebrow(text)` | Dialog başlığının üstünde küçük bir metin. |
| `ModalDescription(text)` | Dialog başlığının altında bir metin. |
| `ModalWidth(width)` | Dialog'un genişliği: `sm`, `md`, `lg`, `xl`, `2xl` ya da `full`. |
| `ModalSubmitLabel(text)` | Aksiyonu çalıştıran butonun etiketi. |
| `ModalCancelLabel(text)` | Dialog'u kapatan butonun etiketi. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `slide_over()` | Dialog'u ekranın kenarında bir çekmece olarak açar. |
| `modal_eyebrow(text)` | Dialog başlığının üstünde küçük bir metin. |
| `modal_description(text)` | Dialog başlığının altında bir metin. |
| `modal_width(width)` | Dialog'un genişliği: `sm`, `md`, `lg`, `xl`, `2xl` ya da `full`. |
| `modal_submit_label(text)` | Aksiyonu çalıştıran butonun etiketi. |
| `modal_cancel_label(text)` | Dialog'u kapatan butonun etiketi. |
<!-- /rust -->

Yazılar ekranının Send back aksiyonu, kendi sözleriyle bir çekmecede. Bu çağrılar `.Icon("x")`'ten sonra gelir:

```go fragment
	SlideOver().
	ModalEyebrow("Moderation").
	ModalDescription("Tell the author what needs to change.").
	ModalSubmitLabel("Send back").
	ModalCancelLabel("Keep it published")
```

```rust fragment
    .slide_over()
    .modal_eyebrow("Moderation")
    .modal_description("Tell the author what needs to change.")
    .modal_submit_label("Send back")
    .modal_cancel_label("Keep it published")
```

### Kendi bileşenleriniz

Bir aksiyonun butonu, <!-- go -->`Component(name)`, `Props(data)` ve `PartKey(key)`<!-- /go --><!-- rust -->`component(name)`, `props(data)` ve `part_key(key)`<!-- /rust --> ile uygulamanızın bir React bileşeni tarafından çizilebilir.
Panelin bütün butonlarını ya da bütün dialog'larını değiştirmek için `button` ya da `modal` layout parçalarını
değiştirin. İkisi de [layout parçaları](../panel/parts.md) sayfasında.

## Aksiyon içinde bir form

Bir aksiyon önce birkaç değer isteyebilir; örneğin bir yazıyı geri gönderme gerekçesi. Alanlar bir
[formdakilerle](fields.md) aynıdır ve girdileri kendi kurallarıyla doğrulanır. Hatalar, bir ekranın formunda olduğu
gibi alanların altında görünür ve girdi geçerli olana kadar hiçbir şey çalışmaz.

<!-- go -->
`larakit.Ask` aksiyonu oluşturur: ad, etiket, fonksiyon ve ardından alanlar. Fonksiyon kaydı ve doğrulanmış girdiyi,
burada bir `Reason`'ı alır. Kuralları, [Laravel Go](https://laravel.com/go)'daki her input'unki gibidir: bir
`Rules()` metodu.
<!-- /go -->
<!-- rust -->
`Action::ask` aksiyonu oluşturur: ad, etiket, alanlar ve ardından fonksiyon. Alanlar boş başladığı için `nothing`
okur. Fonksiyon kaydı ve doğrulanmış girdiyi alır; burada `#[validate]` kuralları olan bir `#[laravel::input]` struct'ı
olan `Reason`.
<!-- /rust -->

Formlu bir aksiyon da diğerleri gibi bir aksiyondur; kimin çalıştırabileceği, ikonu, sorusu ve görünüşü aynı şekilde
çalışır. Tablonun üstünde <!-- go -->`HeaderAsk`<!-- /go --><!-- rust -->`()` üzerinde `Action::ask`<!-- /rust -->,
hiçbir kayıtla ilgili olmayan, formlu bir aksiyon oluşturur.

Bir aksiyonun formundaki alanlar, aksiyonu çalıştırabilen herkes içindir. Bu yüzden gizlenemez, bazı kişilerle ya da
tek bir formla sınırlanamaz, sunucuya soran ya da seçenek ekleyen bir select olamaz. Kendi listesi olan bir select
çalışır.

### Aksiyon formunda dosyalar

Bir [dosya alanı](uploads.md), aksiyon formunda da bir ekranın formundaki gibi çalışır. Bu ürünler ekranında, bir
ürünün fotoğrafını değiştiren bir satır aksiyonu var:

```go
// admin/products.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"

	"app/models"
)

// NewPhoto, New photo aksiyonunun istediği şeydir: yüklenen dosyanın yolu.
type NewPhoto struct {
	File string `json:"file"`
}

func (in *NewPhoto) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.File, rule.Required, rule.Max(255)))
}

// Products, mağazanın ürünlerinin ekranıdır; bir ürüne yeni fotoğraf vermek için bir butonu vardır.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").Icon("package").
		Columns(
			larakit.Text("name", "Name"),
			larakit.Text("sku", "SKU"),
		).
		Actions(
			larakit.Ask("photo", "New photo", newPhoto,
				larakit.FileUpload("file", "Photo").Image().MaxSize(2048).Directory("products/photos"),
			).Icon("image"),
		)
}

// newPhoto, yüklenen dosyayı ürünün fotoğrafı olarak saklar.
func newPhoto(ctx context.Context, p *models.Product, in NewPhoto) (string, error) {
	p.Photo = in.File
	return "The photo is changed.", model.Save(ctx, p)
}
```

```rust
// src/admin/products.rs
use larakit::action::Action;
use larakit::{Resource, file_upload, nothing, text};
use laravel::model::update;

use crate::models::Product;

/// New photo aksiyonunun istediği şey: yüklenen dosyanın yolu.
#[laravel::input]
#[validate(anyone)]
pub struct NewPhoto {
    #[validate(required, max_length(255))]
    pub file: String,
}

/// Mağazanın ürünlerinin ekranı; bir ürüne yeni fotoğraf vermek için bir butonu vardır.
pub fn products() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("package")
        .columns([
            text("name", "Name", |p: &Product| p.name.clone()),
            text("sku", "SKU", |p: &Product| p.sku.clone()),
        ])
        .actions([Action::ask(
            "photo",
            "New photo",
            [file_upload("file", "Photo", nothing)
                .image()
                .max_size(2048)
                .directory("products/photos")],
            new_photo,
        )
        .icon("image")])
}

/// Yüklenen dosyayı ürünün fotoğrafı olarak saklar.
async fn new_photo(mut product: Product, input: NewPhoto) -> laravel::Result<String> {
    update!(product { photo: input.file }).await?;
    Ok("The photo is changed.".to_string())
}
```

Bir üründe New photo'ya basın ve forma bir resim bırakın. Dosya hemen, aksiyonun kendi adresine `/uploads/{field}`
eklenerek yüklenir (örneğin `/admin/api/products/7/actions/photo/uploads/file`) ve bir önizleme olarak görünür. Form
gönderildiğinde aksiyon, alanın değeri olarak saklanan yolu, <!-- go -->`Multiple()`<!-- /go --><!-- rust -->`multiple()`<!-- /rust --> ile de bir yol listesini alır. Alanın kendi dizini yoksa
dosyalar `actions/{name}` altına, örneğin `actions/photo` altına gider.

Yükleme, aksiyonu çalıştırmakla aynı şeyi sorar: aksiyonu o kayıtta çalıştıramayan bir ziyaretçi onun için dosya da
yükleyemez, bir rolü önizleyen biri de hiçbir şey yüklemez. Aksiyon yalnızca bu ziyaretçinin o kayıtta, o aksiyonun o
alanı için yüklediği dosyaları alır. Elle yazılmış ya da eski bir oturumdan kalma yol gibi başka her yol, alanın
altında bir hatadır: "Upload the file again." Boyut, tür ve [diğer kontroller](uploads.md#boyut-ve-tr) her dosya
alanınınkilerle aynıdır.

Dosyaya ne olacağına aksiyon karar verir. Saklamadığı bir dosya diskte kalır, buradaki eski fotoğraf da öyle; bu
önemliyse dosyaları aksiyon içinde taşıyın ya da silin. Bir ekranın formunda olduğu gibi, dosya alanı bir repeater
içinde olamaz.

### Neler dosya alamaz

Bir [toplu aksiyonun](#toplu-aksiyonlar) formu yoktur, bu yüzden dosya alamaz. Bir [özel
sayfanın](../panel/pages.md#bir-form) formunda da dosya alanı olamaz: dosyayı bunun yerine sayfadaki bir aksiyona
koyun.

## Toplu aksiyonlar

Toplu aksiyon, tablonun checkbox'larıyla seçilen kayıtlarda çalışır. Kullanıcı sayfadaki kayıtları ya da arama ve
filtrelerin bulduğu bütün kayıtları seçebilir. Yukarıdaki yazılar ekranında toplu bir Publish var.

<!-- go -->
`action.NewBulk` bir toplu aksiyon oluşturur; fonksiyonu seçilen kayıtları bir liste olarak alır. Bir satır
aksiyonunda olduğu gibi `Confirm`, `Danger`, `Icon`, `Color`, `Variant`, `Size`, `IconOnly`, `Authorize` ve sorusunun
seçenekleri vardır. Formu, `InMenu`'su ve `Outside`'ı yoktur.
<!-- /go -->
<!-- rust -->
`Bulk::new` bir toplu aksiyon oluşturur; fonksiyonu seçilen kayıtları bir liste olarak alır. Bir satır aksiyonunda
olduğu gibi `confirm`, `danger`, `icon`, `color`, `variant`, `size`, `icon_only`, `authorize` ve sorusunun seçenekleri
vardır. Formu, `in_menu`'su ve `outside`'ı yoktur.
<!-- /rust -->

Çalıştığında olanlar:

- Authorize fonksiyonu her kayıt için karar verir. Aksiyonun fonksiyonu yalnızca çalışabileceği kayıtları alır.
  Diğerleri atlanır ve panel kaç tane olduğunu söyler.
- Ziyaretçinin göremeyeceği kayıtlar, hiç yokmuş gibi dışarıda bırakılır.
- Her şey kayıtlar kilitli olarak tek bir veritabanı transaction'ı içinde olur; yani ya hepsi için olur ya da hiçbiri
  için.
- Kullanıcı tek tek en fazla 500 kayıt ya da filtrelerin bulduğu bütün kayıtları, en fazla 5000 tane, seçebilir.
  Daha fazlası için önce filtreler.

Toplu aksiyonun izni `{screen}.bulk.{name}`'dir. Ekranda aynı adda bir satır aksiyonu varsa, yukarıdaki Publish'te
olduğu gibi, ikisi satır aksiyonunun iznini (`{screen}.action.{name}`) paylaşır.

## Tablonun üstündeki aksiyonlar

Tablonun üstünde, New butonunun yanındaki bir aksiyon hiçbir kayıtla ilgili değildir; örneğin bir içe aktarma ya da
bir rapor.
<!-- go -->
`HeaderAction` böyle bir aksiyon, `HeaderAsk` de formlu bir aksiyon oluşturur. Fonksiyon hiçbir kayıt almaz.
<!-- /go -->
<!-- rust -->
`Action::new` böyle bir aksiyon, `Action::ask` de formlu bir aksiyon oluşturur; ikisi de kayıtsız modelin, yani `()`
üzerinde. Fonksiyon `()` alır.
<!-- /rust -->

İzinleri, bir satırın aksiyonlarında olduğu gibi `{screen}.action.{name}`'dir; bu yüzden adları onlarınkinden farklı
olmalıdır.

## Silme

Silme hazır bir aksiyondur. Her satıra bir Delete butonu, tabloya da toplu bir Delete verir. İkisi de önce "This can't
be undone." ile sorar, tehlike olarak işaretlenir ve `trash` ikonuna sahiptir. İzinleri `{screen}.action.delete`'tir.
Kaydın [yüklenmiş dosyaları](uploads.md#eski-dosyalar) varsa kayıt gittikten sonra onlar da silinir.

<!-- go -->
`Deletable` onu açar. Kaydı `model.Delete` ile siler ve kaydın her [çoka çok alandaki](selects-and-relations.md#oka-ok)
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

- [Formlar](forms.md): kayıt oluşturun ve düzenleyin.
- [Alanlar](fields.md): aksiyon formları için de bütün alan türleri.
- [İzinler](../permissions.md): hangi aksiyonu kimin çalıştırabileceği.
