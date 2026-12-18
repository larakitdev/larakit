---
title: Alanlar
description: Bütün form alanı türleri ve bir alanın görünüşünü ve neyi kabul ettiğini değiştiren seçenekler.
---

# Alanlar

Bir alan, bir [formda](../overview.md) kaydın tek bir değerini düzenler. Bu sayfa bütün alan türlerini ve seçeneklerini
listeler. Alanların bölümler ve sekmeler içinde nasıl düzenlendiği ve bir formun nasıl kaydedildiği [formlar](../overview.md)
sayfasında.

## Alanlardan bir form

Bir mağazanın ürünlerinin bir adı, bir SKU'su, kuruş cinsinden bir fiyatı, bir stok sayısı, onları satışa açan bir
anahtarı ve bir fotoğrafı vardır. Her biri kendisine uyan alanı alır:

```go
// admin/products.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products, mağazanın ürünlerinin ekranıdır.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").Icon("package").
		Columns(
			larakit.Text("name", "Name"),
			larakit.Text("sku", "SKU"),
		).
		Form(fillProduct,
			larakit.TextInput("name").Required().MaxLength(100).Autofocus(),
			larakit.TextInput("sku").Label("SKU").Required().Mask("aaa-9999").Placeholder("ABC-1234").Copyable(),
			larakit.TextInput("price").Integer().Min(0).Suffix("cents").Helper("1999 is 19.99."),
			larakit.TextInput("stock").Integer().Min(0),
			larakit.Toggle("active").Label("For sale").OnColor("success").Default(true),
			larakit.FileUpload("photo").Image().SpanFull(),
		).
		FormColumns(2)
}

// fillProduct, doğrulanmış girdiyi ürüne kopyalar.
func fillProduct(in models.ProductInput, p *models.Product) {
	p.Name, p.Sku, p.Price, p.Stock = in.Name, in.Sku, in.Price, in.Stock
	p.Active, p.Photo = in.Active, in.Photo
}
```

```rust
// src/admin/products.rs
use larakit::{FileUpload, Resource, TextInput, Toggle, text};
use laravel::model::{create, update};

use crate::models::{Product, ProductInput};

/// Mağazanın ürünlerinin ekranı.
pub fn products() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("package")
        .columns([
            text("name", "Name", |p: &Product| p.name.clone()),
            text("sku", "SKU", |p: &Product| p.sku.clone()),
        ])
        .form(
            [
                TextInput::make(Product::name)
                    .required()
                    .max_length(100)
                    .autofocus(),
                TextInput::make(Product::sku)
                    .label("SKU")
                    .required()
                    .mask("aaa-9999")
                    .placeholder("ABC-1234")
                    .copyable(),
                TextInput::make(Product::price)
                    .integer()
                    .min(0)
                    .suffix("cents")
                    .helper("1999 is 19.99."),
                TextInput::make(Product::stock).integer().min(0),
                Toggle::make(Product::active)
                    .label("For sale")
                    .on_color("success")
                    .default_value(true),
                FileUpload::make(Product::photo).image().span_full(),
            ],
            create_product,
            update_product,
        )
        .form_columns(2)
}

/// Doğrulanmış girdiden yeni bir ürün oluşturur.
async fn create_product(input: ProductInput) -> laravel::Result<Product> {
    create!(Product {
        name: input.name,
        sku: input.sku,
        price: input.price,
        stock: input.stock,
        active: input.active,
        photo: input.photo,
    })
    .await
}

/// Düzenlenen ürünü değiştirir.
async fn update_product(mut product: Product, input: ProductInput) -> laravel::Result<Product> {
    update!(product {
        name: input.name,
        sku: input.sku,
        price: input.price,
        stock: input.stock,
        active: input.active,
        photo: input.photo,
    })
    .await?;
    Ok(product)
}
```

Formun iki sütunu vardır ve fotoğraf ikisine de yayılır. İmleç ad alanında başlar. SKU üç harf, bir tire ve dört
rakam alır ve onu kopyalayan bir butonu vardır. Fiyat ve stok tam sayı alır; telefonda rakam klavyesi açılır. Yeni
bir ürün satışta olarak başlar.

<!-- go -->
Bir alan, `larakit` paketinin bir fonksiyonuyla, anahtarıyla oluşturulur ve zincirlenen metotlarla değiştirilir.
Etiketi anahtardan yapılır: `published_at` "Published at" olur. `.Label(...)`, yukarıdaki SKU'da olduğu gibi, onun
yerine geçer. Anahtardan yapılan bir etiket, uygulamanız ona `labels.published_at` gibi bir metin verdiğinde
ziyaretçinin dilinde gösterilir: bkz. [Anahtardan yapılan etiketler](../../configuration/localization.md#anahtardan-yaplan-etiketler).
`.Label(...)` ile yazılan bir etiket yazıldığı gibi gösterilir.
<!-- /go -->
<!-- rust -->
Bir alanın `larakit` içinde bir tipi vardır; modelin bir sütunundan oluşturulur ve zincirlenen metotlarla değiştirilir.
Anahtarı sütunun adıdır ve derleyici sütunun formun modeline ait olduğunu kontrol eder. Bir alanı üç fonksiyon
oluşturur:

| Fonksiyon | Ne zaman kullanılır |
| --- | --- |
| `TextInput::make(Product::name)` | Alan modelin bir sütununu düzenler. |
| `TextInput::keyed("name")` | Formun modeli yoktur: bir sayfanın formu, bir aksiyonun formu, bir repeater'ın satırları ya da yeni bir seçeneğin formu. |
| `TextInput::computed("name", read)` | Değeri tek bir sütun tutmaz. `read`, modeli alan ve değeri veren bir closure'dır. |

Etiket anahtardan yapılır: `published_at` "Published at" olur. `.label(...)`, yukarıdaki SKU'da olduğu gibi, onun
yerine geçer. Anahtardan yapılan bir etiket, uygulamanız ona `labels.published_at` gibi bir metin verdiğinde
ziyaretçinin dilinde gösterilir: bkz. [Anahtardan yapılan etiketler](../../configuration/localization.md#anahtardan-yaplan-etiketler).
`.label(...)` ile yazılan bir etiket yazıldığı gibi gösterilir.
<!-- /rust -->

## Alan türleri

<!-- go -->
| Fonksiyon | Neyi düzenler |
| --- | --- |
| `TextInput(key)` | Tek satır metin, sayı, e-posta adresi, parola, renk ve daha fazlası. Bkz. [metin girişi](text-input.md). |
| `Textarea(key)` | Birkaç satırlık metin. |
| `RichEditor(key)` | HTML olarak kaydedilen biçimli metin. Bkz. [zengin metin editörü](textarea-and-editors.md#zengin-metin-editr). |
| `MarkdownEditor(key)` | Markdown metni. |
| `CodeEditor(key)` | Sözdizimi renklendirilmiş kaynak kod. |
| `Checkbox(key)` | Bir checkbox ile doğru ya da yanlış. |
| `Toggle(key)` | Bir anahtar ile doğru ya da yanlış. |
| `Select(key)` | Bir listeden bir ya da birkaç değer. Bkz. [select'ler ve ilişkiler](../selects/overview.md). |
| `Radio(key)` | Hepsi göz önünde olan birkaç seçenekten biri. |
| `ToggleButtons(key)` | Buton gibi görünen birkaç seçenekten biri. |
| `CheckboxList(key)` | Birkaç seçenekten birkaçı. Değer bir listedir. |
| `TagsInput(key)` | Kısa metinlerden oluşan bir liste. |
| `KeyValue(key)` | İkisi de metin olan anahtar-değer çiftleri. |
| `Repeater(key, label, fields...)` | Her birinin kendi alanları olan öğelerden bir liste. |
| `Slider(key)` | Bir ray üzerinde bir sayı ya da iki sayılık bir aralık. |
| `OneTimeCode(key)` | Her kutuya bir karakter düşen bir kod. |
| `DatePicker(key)` | Takvimle bir gün. |
| `DateTimePicker(key)` | Bir gün ve saat. |
| `TimePicker(key)` | Günün bir saati. |
| `FileUpload(key)` | Bir dosya ya da resim. Bkz. [dosya yüklemeleri](../file-uploads.md). |
| `HiddenField(key)` | Kimsenin görmediği bir değer. |
| `RolesField()` | Veritabanındaki rollerle bir kişinin rolleri. Bkz. [izinler](../../users/roles.md#bir-kiinin-formundaki-roller). |
| `CustomField(kind, key)` | Bir plugin bileşeniyle bir değer. |

`Select`, `Radio`, `ToggleButtons` ve `CheckboxList` seçeneklerini [`Choices`](../selects/overview.md#seimler) ile alır.

Seçeneklerini veritabanından alan select'ler, yani `SelectFrom`, `SelectMany` ve `SelectSearch`,
[select'ler ve ilişkiler](../selects/overview.md) sayfasında. Bunlar ve
`Repeater`, diğer argümanlarından önce bir etiket alır. Etiket `""` ise anahtardan yapılır.
<!-- /go -->
<!-- rust -->
| Tip | Neyi düzenler |
| --- | --- |
| `TextInput` | Tek satır metin, sayı, e-posta adresi, parola, renk ve daha fazlası. Bkz. [metin girişi](text-input.md). |
| `Textarea` | Birkaç satırlık metin. |
| `RichEditor` | HTML olarak kaydedilen biçimli metin. Bkz. [zengin metin editörü](textarea-and-editors.md#zengin-metin-editr). |
| `MarkdownEditor` | Markdown metni. |
| `CodeEditor` | Sözdizimi renklendirilmiş kaynak kod. |
| `Checkbox` | Bir checkbox ile doğru ya da yanlış. |
| `Toggle` | Bir anahtar ile doğru ya da yanlış. |
| `Select` | Bir listeden bir ya da birkaç değer. Bkz. [select'ler ve ilişkiler](../selects/overview.md). |
| `Radio` | Hepsi göz önünde olan birkaç seçenekten biri. |
| `ToggleButtons` | Buton gibi görünen birkaç seçenekten biri. |
| `CheckboxList` | Birkaç seçenekten birkaçı. Değer bir listedir. |
| `TagsInput` | Kısa metinlerden oluşan bir liste. |
| `KeyValue` | İkisi de metin olan anahtar-değer çiftleri. |
| `Repeater` | Her birinin kendi alanları olan öğelerden bir liste. |
| `Slider` | Bir ray üzerinde bir sayı ya da iki sayılık bir aralık. |
| `OneTimeCode` | Her kutuya bir karakter düşen bir kod. |
| `DatePicker` | Takvimle bir gün. |
| `DateTimePicker` | Bir gün ve saat. |
| `TimePicker` | Günün bir saati. |
| `FileUpload` | Bir dosya ya da resim. Bkz. [dosya yüklemeleri](../file-uploads.md). |
| `HiddenField` | Kimsenin görmediği bir değer. |
| `RolesField` | Veritabanındaki rollerle bir kişinin rolleri. Bkz. [izinler](../../users/roles.md#bir-kiinin-formundaki-roller). |
| `CustomField` | Bir plugin bileşeniyle bir değer. |

`Select`, `Radio`, `ToggleButtons` ve `CheckboxList` seçeneklerini [`choices`](../selects/overview.md#seimler) ile alır.
`Checkbox` ve `Toggle`, `bool` ya da `Option<bool>` tipinde bir sütun alır; `None` kapalı demektir. Bazı tipler daha
fazlasını alır:

- `Repeater` alanlarını sütundan sonra alır: `Repeater::make(Invoice::items, [TextInput::keyed("sku")])`.
- `CustomField` önce plugin'in bileşenini alır: `CustomField::make("stars/stars", Post::rating)`.
- `RolesField::make()` hiçbir şey almaz. Anahtarı `roles`'tur.

Seçeneklerini veritabanından alan select'ler, yani `SelectFrom`, `SelectMany` ve `SelectSearch`,
[select'ler ve ilişkiler](../selects/overview.md) sayfasında.
<!-- /rust -->

## Her alanın seçenekleri

Tablo aksini söylemedikçe bu seçenekler her alan türünde çalışır.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Required()` | Alanı zorunlu olarak işaretler. Kurallarınız yine de kontrol etmelidir. |
| `Default(v)` | Yeni bir kaydın başlangıç değeri: birkaç değerli bir alan için bir liste, checkbox için doğru ya da yanlış. |
| `Placeholder(text)` | Alan boşken gösterilen metin. Bir select için hiçbir şey seçili değilkenki metindir. |
| `Helper(text)` | Alanın altında küçük bir metin. |
| `Hint(text)` | Etiket satırının sonunda küçük bir metin. |
| `Prefix(text)` | Yazılanın önündeki metin; örneğin `https://`. Değerin parçası değildir. |
| `Suffix(text)` | Yazılanın arkasındaki metin; örneğin `EUR`. Değerin parçası değildir. |
| `Min(v)`, `Max(v)` | Tarayıcıda bir sayıyı, tarihi ya da saati sınırlar. |
| `Step(v)` | Bir sayının adımı; örneğin `0.01`. |
| `MinLength(n)`, `MaxLength(n)` | Tarayıcıda bir metnin uzunluğunu sınırlar. |
| `ReadOnly()` | Metni gösterir ama yazmaya izin vermez. Bir izin değildir. |
| `Disabled()` | Alanı gösterir ama kimse değiştiremez. Değerini sunucu korur. |
| `Autofocus()` | Form açılınca imleci bu alana koyar. |
| `Autocomplete(kind)` | Tarayıcının otomatik tamamlaması; örneğin `email`, `name` ya da `off`. |
| `Autocapitalize(kind)` | Telefon klavyesinin büyük harf davranışı; örneğin `words`. |
| `InputMode(mode)` | Telefonun klavyesi; örneğin `decimal` ya da `numeric`. |
| `HiddenLabel()` | Etiketi gizler, ama ekran okuyuculardan gizlemez. |
| `InlineLabel()` | Etiketi alanın üstüne değil önüne koyar. |
| `Span(n)` | Alanın formun kaç sütununu kapladığı. |
| `SpanFull()` | Alanı form kadar geniş yapar. |
| `AllowSee(f)` | Alanı kimin göreceğine her istek için karar verir. Diğerleri değerini okuyamaz ve değiştiremez. |
| `AllowChange(f)` | Alanı kimin değiştirebileceğine her istek için karar verir. Diğerleri için alan devre dışıdır. |
| `Component(name)` | Alanı uygulamanızın bir React bileşeniyle çizer. Bkz. [layout parçaları](../../styling/layout-parts.md). |
| `Props(map)` | Alanın bileşeni için veri ya da özel bir alanın ayarları. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `required()` | Alanı zorunlu olarak işaretler. Kurallarınız yine de kontrol etmelidir. |
| `default_value(v)` | Yeni bir kaydın başlangıç değeri: birkaç değerli bir alan için bir liste, checkbox için doğru ya da yanlış. |
| `placeholder(text)` | Alan boşken gösterilen metin. Bir select için hiçbir şey seçili değilkenki metindir. |
| `helper(text)` | Alanın altında küçük bir metin. |
| `hint(text)` | Etiket satırının sonunda küçük bir metin. |
| `prefix(text)` | Yazılanın önündeki metin; örneğin `https://`. Değerin parçası değildir. |
| `suffix(text)` | Yazılanın arkasındaki metin; örneğin `EUR`. Değerin parçası değildir. |
| `min(v)`, `max(v)` | Tarayıcıda bir sayıyı, tarihi ya da saati sınırlar. |
| `step(v)` | Bir sayının adımı; örneğin `0.01`. |
| `min_length(n)`, `max_length(n)` | Tarayıcıda bir metnin uzunluğunu sınırlar. |
| `read_only()` | Metni gösterir ama yazmaya izin vermez. Bir izin değildir. |
| `disabled()` | Alanı gösterir ama kimse değiştiremez. Değerini sunucu korur. |
| `autofocus()` | Form açılınca imleci bu alana koyar. |
| `autocomplete(kind)` | Tarayıcının otomatik tamamlaması; örneğin `email`, `name` ya da `off`. |
| `autocapitalize(kind)` | Telefon klavyesinin büyük harf davranışı; örneğin `words`. |
| `input_mode(mode)` | Telefonun klavyesi; örneğin `decimal` ya da `numeric`. |
| `hidden_label()` | Etiketi gizler, ama ekran okuyuculardan gizlemez. |
| `inline_label()` | Etiketi alanın üstüne değil önüne koyar. |
| `span(n)` | Alanın formun kaç sütununu kapladığı. |
| `span_full()` | Alanı form kadar geniş yapar. |
| `allow_see(f)` | Alanı kimin göreceğine her istek için karar verir. Diğerleri değerini okuyamaz ve değiştiremez. |
| `allow_change(f)` | Alanı kimin değiştirebileceğine her istek için karar verir. Diğerleri için alan devre dışıdır. |
| `component(name)` | Alanı uygulamanızın bir React bileşeniyle çizer. Bkz. [layout parçaları](../../styling/layout-parts.md). |
| `props(json)` | Alanın bileşeni için veri ya da özel bir alanın ayarları. |
<!-- /rust -->

Bir alanı başka bir alana ya da forma göre gösteren, gizleyen, zorunlu ya da devre dışı yapan seçenekler
[formlar](../conditional-fields.md) sayfasında.

Zorunluluk işareti, en fazla uzunluk ya da en küçük değer gibi tarayıcı seçenekleri formu doldurana yardım eder. Herkes
bunlar olmadan istek gönderebilir; bu yüzden önemli olan her kontrolü kurallarınıza da koyun.

## Hangi seçenek hangi alana uyar

Larakit alanları panel başlarken kontrol eder ve bir alanın kullanamayacağı bir seçeneği, alanı adıyla anan bir
mesajla reddeder. Kurallar şunlardır:

<!-- go -->
- Yalnızca bir metin girişinin tipi (`Email`, `Numeric`, `Password`, `Color` ve diğerleri), maskesi ya da kopyalama
  butonu olabilir.
- `Revealable`, `Password` gerektirir. Bir parola kopyalanabilir olamaz ve varsayılan değeri olamaz.
- `Autosize` yalnızca `Textarea`'da vardır. `Rows` yalnızca `Textarea` ve `CodeEditor`'da vardır.
<!-- /go -->
<!-- rust -->
- Yalnızca bir metin girişinin tipi (`email`, `numeric`, `password`, `color` ve diğerleri), maskesi ya da kopyalama
  butonu olabilir.
- `revealable`, `password` gerektirir. Bir parola kopyalanabilir olamaz ve varsayılan değeri olamaz.
- `autosize` yalnızca `Textarea`'da vardır. `rows` yalnızca `Textarea` ve `CodeEditor`'da vardır.
<!-- /rust -->
- Span'ler ve sütunlar 1 ile 12 arasındadır.
- Bir renk 12 tondan biridir.
- Bir formun iki alanı aynı anahtara sahip olamaz.

Select'lerin ve seçeneklerinin kuralları [select'ler ve ilişkiler](../selects/overview.md) sayfasında.
