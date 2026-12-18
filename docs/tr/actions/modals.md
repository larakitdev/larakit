---
title: Modal'lar ve formlar
description: Bir aksiyonun çalışmadan önce nasıl sorduğu, nerede açıldığı ve dosyalarıyla kendi formu.
---

# Modal'lar ve formlar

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
[tablolar](../tables/overview.md#view-ve-edit-butonlar) sayfasında.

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
değiştirin. İkisi de [layout parçaları](../styling/layout-parts.md) sayfasında.

## Aksiyon içinde bir form

Bir aksiyon önce birkaç değer isteyebilir; örneğin bir yazıyı geri gönderme gerekçesi. Alanlar bir
[formdakilerle](../forms/fields/overview.md) aynıdır ve girdileri kendi kurallarıyla doğrulanır. Hatalar, bir ekranın formunda olduğu
gibi alanların altında görünür ve girdi geçerli olana kadar hiçbir şey çalışmaz.

<!-- go -->
`larakit.Ask` aksiyonu oluşturur: ad, etiket, fonksiyon ve ardından alanlar. Fonksiyon kaydı ve doğrulanmış girdiyi,
burada bir `Reason`'ı alır. Kuralları, [Laravel Go](https://laravel.com/go)'daki her input'unki gibidir: bir
`Rules()` metodu.
<!-- /go -->
<!-- rust -->
`Action::ask` aksiyonu oluşturur: ad, etiket, alanlar ve ardından fonksiyon. Formun modeli
olmadığı ve boş başladığı için alanlar `keyed` ile oluşturulur. Fonksiyon kaydı ve doğrulanmış girdiyi alır; burada `#[validate]` kuralları olan bir `#[laravel::input]` struct'ı
olan `Reason`.
<!-- /rust -->

Formlu bir aksiyon da diğerleri gibi bir aksiyondur; kimin çalıştırabileceği, ikonu, sorusu ve görünüşü aynı şekilde
çalışır. Tablonun üstünde <!-- go -->`HeaderAsk`<!-- /go --><!-- rust -->`()` üzerinde `Action::ask`<!-- /rust -->,
hiçbir kayıtla ilgili olmayan, formlu bir aksiyon oluşturur.

Bir aksiyonun formundaki alanlar, aksiyonu çalıştırabilen herkes içindir. Bu yüzden gizlenemez, bazı kişilerle ya da
tek bir formla sınırlanamaz, sunucuya soran ya da seçenek ekleyen bir select olamaz. Kendi listesi olan bir select
çalışır.

### Aksiyon formunda dosyalar

Bir [dosya alanı](../forms/file-uploads.md), aksiyon formunda da bir ekranın formundaki gibi çalışır. Bu ürünler ekranında, bir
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
				larakit.FileUpload("file").Label("Photo").Image().MaxSize(2048).Directory("products/photos"),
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
use larakit::{FileUpload, Resource, text};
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
            [FileUpload::keyed("file")
                .label("Photo")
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
altında bir hatadır: "Upload the file again." Boyut, tür ve [diğer kontroller](../forms/file-uploads.md#boyut-ve-tr) her dosya
alanınınkilerle aynıdır.

Dosyaya ne olacağına aksiyon karar verir. Saklamadığı bir dosya diskte kalır, buradaki eski fotoğraf da öyle; bu
önemliyse dosyaları aksiyon içinde taşıyın ya da silin. Bir ekranın formunda olduğu gibi, dosya alanı bir repeater
içinde olamaz.

### Neler dosya alamaz

Bir [toplu aksiyonun](bulk-actions.md) formu yoktur, bu yüzden dosya alamaz. Bir [özel
sayfanın](../configuration/page-forms.md) formunda da dosya alanı olamaz: dosyayı bunun yerine sayfadaki bir aksiyona
koyun.
