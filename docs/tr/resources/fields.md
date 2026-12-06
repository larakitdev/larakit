---
title: Alanlar
description: Bütün form alanı türleri ve bir alanın görünüşünü ve neyi kabul ettiğini değiştiren seçenekler.
---

# Alanlar

Bir alan, bir [formda](forms.md) kaydın tek bir değerini düzenler. Bu sayfa bütün alan türlerini ve seçeneklerini
listeler. Alanların bölümler ve sekmeler içinde nasıl düzenlendiği ve bir formun nasıl kaydedildiği [formlar](forms.md)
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
			larakit.TextInput("name", "Name").Required().MaxLength(100).Autofocus(),
			larakit.TextInput("sku", "SKU").Required().Mask("aaa-9999").Placeholder("ABC-1234").Copyable(),
			larakit.TextInput("price", "Price").Integer().Min(0).Suffix("cents").Helper("1999 is 19.99."),
			larakit.TextInput("stock", "Stock").Integer().Min(0),
			larakit.Toggle("active", "For sale").OnColor("success").Default(true),
			larakit.FileUpload("photo", "Photo").Image().SpanFull(),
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
use larakit::{Resource, file_upload, text, text_input, toggle};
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
                text_input("name", "Name", |p: &Product| p.name.clone())
                    .required()
                    .max_length(100)
                    .autofocus(),
                text_input("sku", "SKU", |p: &Product| p.sku.clone())
                    .required()
                    .mask("aaa-9999")
                    .placeholder("ABC-1234")
                    .copyable(),
                text_input("price", "Price", |p: &Product| p.price)
                    .integer()
                    .min(0)
                    .suffix("cents")
                    .helper("1999 is 19.99."),
                text_input("stock", "Stock", |p: &Product| p.stock)
                    .integer()
                    .min(0),
                toggle("active", "For sale", |p: &Product| p.active)
                    .on_color("success")
                    .default_value(true),
                file_upload("photo", "Photo", |p: &Product| p.photo.clone())
                    .image()
                    .span_full(),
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
Bir alan, `larakit` paketinin bir fonksiyonuyla, anahtarı ve etiketiyle oluşturulur ve zincirlenen metotlarla
değiştirilir.
<!-- /go -->
<!-- rust -->
Bir alan, `larakit`'in bir fonksiyonuyla oluşturulur; anahtarını, etiketini ve değeri modelden okuyan bir closure'ı
alır. Zincirlenen metotlarla değiştirilir.
<!-- /rust -->

## Alan türleri

<!-- go -->
| Fonksiyon | Neyi düzenler |
| --- | --- |
| `TextInput(key, label)` | Tek satır metin, sayı, e-posta adresi, parola, renk ve daha fazlası. Bkz. [metin girişi](#metin-girii). |
| `Textarea(key, label)` | Birkaç satırlık metin. |
| `RichEditor(key, label)` | HTML olarak kaydedilen biçimli metin. Bkz. [zengin metin editörü](#zengin-metin-editr). |
| `MarkdownEditor(key, label)` | Markdown metni. |
| `CodeEditor(key, label)` | Sözdizimi renklendirilmiş kaynak kod. |
| `Checkbox(key, label)` | Bir checkbox ile doğru ya da yanlış. |
| `Toggle(key, label)` | Bir anahtar ile doğru ya da yanlış. |
| `Select(key, label, options...)` | Bir listeden bir ya da birkaç değer. Bkz. [select'ler ve ilişkiler](selects-and-relations.md). |
| `Radio(key, label, options...)` | Hepsi göz önünde olan birkaç seçenekten biri. |
| `ToggleButtons(key, label, options...)` | Buton gibi görünen birkaç seçenekten biri. |
| `CheckboxList(key, label, options...)` | Birkaç seçenekten birkaçı. Değer bir listedir. |
| `TagsInput(key, label)` | Kısa metinlerden oluşan bir liste. |
| `KeyValue(key, label)` | İkisi de metin olan anahtar-değer çiftleri. |
| `Repeater(key, label, fields...)` | Her birinin kendi alanları olan öğelerden bir liste. |
| `Slider(key, label)` | Bir ray üzerinde bir sayı ya da iki sayılık bir aralık. |
| `OneTimeCode(key, label)` | Her kutuya bir karakter düşen bir kod. |
| `DatePicker(key, label)` | Takvimle bir gün. |
| `DateTimePicker(key, label)` | Bir gün ve saat. |
| `TimePicker(key, label)` | Günün bir saati. |
| `FileUpload(key, label)` | Bir dosya ya da resim. Bkz. [dosya yüklemeleri](uploads.md). |
| `HiddenField(key)` | Kimsenin görmediği bir değer. |
| `RolesField(label)` | Veritabanındaki rollerle bir kişinin rolleri. Bkz. [izinler](../permissions.md#bir-kiinin-formundaki-roller). |
| `CustomField(kind, key, label)` | Bir plugin bileşeniyle bir değer. |

Seçeneklerini veritabanından alan select'ler, yani `SelectFrom`, `SelectMany` ve `SelectSearch`,
[select'ler ve ilişkiler](selects-and-relations.md) sayfasında.
<!-- /go -->
<!-- rust -->
| Fonksiyon | Neyi düzenler |
| --- | --- |
| `text_input(key, label, read)` | Tek satır metin, sayı, e-posta adresi, parola, renk ve daha fazlası. Bkz. [metin girişi](#metin-girii). |
| `textarea(key, label, read)` | Birkaç satırlık metin. |
| `rich_editor(key, label, read)` | HTML olarak kaydedilen biçimli metin. Bkz. [zengin metin editörü](#zengin-metin-editr). |
| `markdown_editor(key, label, read)` | Markdown metni. |
| `code_editor(key, label, read)` | Sözdizimi renklendirilmiş kaynak kod. |
| `checkbox(key, label, read)` | Bir checkbox ile doğru ya da yanlış. |
| `toggle(key, label, read)` | Bir anahtar ile doğru ya da yanlış. |
| `select(key, label, options, read)` | Bir listeden bir ya da birkaç değer. Bkz. [select'ler ve ilişkiler](selects-and-relations.md). |
| `radio(key, label, options, read)` | Hepsi göz önünde olan birkaç seçenekten biri. |
| `toggle_buttons(key, label, options, read)` | Buton gibi görünen birkaç seçenekten biri. |
| `checkbox_list(key, label, options, read)` | Birkaç seçenekten birkaçı. Değer bir listedir. |
| `tags_input(key, label, read)` | Kısa metinlerden oluşan bir liste. |
| `key_value(key, label, read)` | İkisi de metin olan anahtar-değer çiftleri. |
| `repeater(key, label, fields, read)` | Her birinin kendi alanları olan öğelerden bir liste. |
| `slider(key, label, read)` | Bir ray üzerinde bir sayı ya da iki sayılık bir aralık. |
| `one_time_code(key, label, read)` | Her kutuya bir karakter düşen bir kod. |
| `date_picker(key, label, read)` | Takvimle bir gün. |
| `date_time_picker(key, label, read)` | Bir gün ve saat. |
| `time_picker(key, label, read)` | Günün bir saati. |
| `file_upload(key, label, read)` | Bir dosya ya da resim. Bkz. [dosya yüklemeleri](uploads.md). |
| `hidden_field(key, read)` | Kimsenin görmediği bir değer. |
| `roles_field(label)` | Veritabanındaki rollerle bir kişinin rolleri. Bkz. [izinler](../permissions.md#bir-kiinin-formundaki-roller). |
| `custom_field(kind, key, label, read)` | Bir plugin bileşeniyle bir değer. |

Seçeneklerini veritabanından alan select'ler, yani `select_from`, `select_many` ve `select_search`,
[select'ler ve ilişkiler](selects-and-relations.md) sayfasında.
<!-- /rust -->

## Metin girişi

Metin girişi tek satırlık bir metindir. Seçenekleri onu başka değerlere uydurur ve telefonda doğru klavyeyi açar. Ayrı
bir sayı ya da e-posta alanı yoktur: bunlar bir seçenek verilmiş metin girişleridir.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Email()` | Bir e-posta adresi. |
| `Tel()` | Bir telefon numarası. |
| `URL()` | Bir web adresi. |
| `Search()` | Bir arama metni. |
| `Numeric()` | Metin yerine sayı gönderir. |
| `Integer()` | Tam sayı gönderir. Adımı 1 olan `Numeric`'tir. |
| `Password()` | Yazılanı gizler. Bkz. [parolalar](#parolalar). |
| `Revealable()` | Parolayı gösteren bir buton ekler. `Password` gerektirir. |
| `Color()` | Renk seçiciyi açan bir renk örneğiyle bir renk. Bkz. [renkler](#renkler). |
| `Mask(pattern)` | Yazılana biçim verir: `9` bir rakam, `a` bir harf, `*` ikisinden biri, gerisi metindir. |
| `Copyable()` | Metni kopyalayan bir buton ekler. |
| `Datalist(texts...)` | Yazarken metin önerir. Kullanıcı yine de başka bir şey yazabilir. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `email()` | Bir e-posta adresi. |
| `tel()` | Bir telefon numarası. |
| `url()` | Bir web adresi. |
| `search()` | Bir arama metni. |
| `numeric()` | Metin yerine sayı gönderir. |
| `integer()` | Tam sayı gönderir. Adımı 1 olan `numeric`'tir. |
| `password()` | Yazılanı gizler. Bkz. [parolalar](#parolalar). |
| `revealable()` | Parolayı gösteren bir buton ekler. `password` gerektirir. |
| `color()` | Renk seçiciyi açan bir renk örneğiyle bir renk. Bkz. [renkler](#renkler). |
| `mask(pattern)` | Yazılana biçim verir: `9` bir rakam, `a` bir harf, `*` ikisinden biri, gerisi metindir. |
| `copyable()` | Metni kopyalayan bir buton ekler. |
| `datalist(&[texts])` | Yazarken metin önerir. Kullanıcı yine de başka bir şey yazabilir. |
<!-- /rust -->

Bir müşterinin e-posta adresi ve ülkesi, birkaç ülke önerisiyle:

```go fragment
larakit.TextInput("email", "Email").Email().Required(),
larakit.TextInput("country", "Country").MaxLength(2).Datalist("DE", "NL", "PT"),
```

```rust fragment
text_input("email", "Email", |c: &Customer| c.email.clone()).email().required(),
text_input("country", "Country", |c: &Customer| c.country.clone())
    .max_length(2)
    .datalist(&["DE", "NL", "PT"]),
```

Bu seçenekler yalnızca tarayıcıda yardım eder. E-posta klavyesi bir adresi geçerli yapmaz: onu
kurallarınız <!-- go -->`rule.Email`<!-- /go --><!-- rust -->`#[validate(email)]`<!-- /rust --> ile kontrol eder.

### Renkler

Renk, renk seçeneği verilmiş bir metin girişidir. Bir renk örneği tarayıcının renk seçicisini açar, yanındaki metin
de `#0e7a4d` gibi değeri gösterir; değer elle de yazılabilir. Değer metin olduğu için sütun bir string'dir. Mutlaka
bir renk olması gerekiyorsa kurallarınızla kontrol edin. Tabloda onu bir [renk sütunu](columns.md) gösterir.

```go fragment
larakit.TextInput("color", "Color").Color().Default("#0e7a4d"),
```

```rust fragment
text_input("color", "Color", |b: &Brand| b.color.clone())
    .color()
    .default_value("#0e7a4d"),
```

### Parolalar

Sunucu bir parola alanının değerini tarayıcıya asla göndermez. Alan her formda boştur; bu yüzden kodunuz boş bir
parolayı "değişmedi" olarak ele alır, yeni bir parolayı da saklamadan önce hash'ler.

```go fragment
larakit.TextInput("password", "Password").Password().Revealable(),
```

```rust fragment
text_input("password", "Password", |_: &User| "").password().revealable(),
```

Bir parola kopyalanabilir olamaz ve varsayılan değeri olamaz.
<!-- go -->
Larakit onu hiç okumadığı için anahtarının modelin bir sütunu olması gerekmez.
<!-- /go -->

## Textarea

Textarea birkaç satırlık metindir.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Rows(n)` | Textarea'nın satır cinsinden yüksekliği. |
| `Autosize()` | Textarea'nın metniyle birlikte büyümesini sağlar. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `rows(n)` | Textarea'nın satır cinsinden yüksekliği. |
| `autosize()` | Textarea'nın metniyle birlikte büyümesini sağlar. |
<!-- /rust -->

```go fragment
larakit.Textarea("body", "Body").Rows(10).Autosize(),
```

```rust fragment
textarea("body", "Body", |p: &Post| p.body.clone()).rows(10).autosize(),
```

## Zengin metin editörü

Zengin metin editörü biçimli metin yazar: kalın, italik, başlıklar, listeler, alıntılar, kod ve bağlantılar. Değeri
HTML'dir.

```go fragment
larakit.RichEditor("body", "Body").Toolbar("bold", "italic", "h2", "bulletList", "link").MinHeight(200),
```

```rust fragment
rich_editor("body", "Body", |p: &Post| p.body.clone())
    .toolbar(["bold", "italic", "h2", "bulletList", "link"])
    .min_height(200),
```

Sunucu HTML'i kurallarınız görmeden önce temizler; böylece kaydettiğiniz şey panelden gelmemiş olsa bile
gösterilmesi güvenlidir. Paragrafları, satır sonlarını, kalın, italik, altı çizili ve üstü çizili metni, başlıkları
(`h2` ile `h4` arası), listeleri, alıntıları, kodu, yatay çizgileri ve `http`, `https`, `mailto`, bir yol ya da bir
çapaya giden bağlantıları korur. Geri kalan her şey silinir: script'ler, stiller, frame'ler, resimler, `on...`
attribute'ları ve diğer bütün attribute'lar.

## Markdown ve kod editörleri

Markdown editörü, biçimlendirme butonlarıyla Markdown metni düzenler. Kod editörü kaynak kodu düzenler ve sözdizimini
renklendirir. İkisi de metin gönderir.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Toolbar(buttons...)` | Zengin metin editöründe hangi butonların olduğu; örneğin `"bold"`, `"h2"` ya da `"link"`. |
| `MinHeight(px)`, `MaxHeight(px)` | Zengin metin ya da Markdown editörünün piksel cinsinden en küçük ve en büyük yüksekliği. |
| `Language(lang)` | Kod editörünün dili; örneğin `"json"`. |
| `Wrap()` | Kod editöründe uzun satırları kaydırır. |
| `Rows(n)` | Kod editörünün satır cinsinden yüksekliği. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `toolbar(buttons)` | Zengin metin editöründe hangi butonların olduğu; örneğin `"bold"`, `"h2"` ya da `"link"`. |
| `min_height(px)`, `max_height(px)` | Zengin metin ya da Markdown editörünün piksel cinsinden en küçük ve en büyük yüksekliği. |
| `language(lang)` | Kod editörünün dili; örneğin `"json"`. |
| `wrap()` | Kod editöründe uzun satırları kaydırır. |
| `rows(n)` | Kod editörünün satır cinsinden yüksekliği. |
<!-- /rust -->

```go fragment
larakit.MarkdownEditor("body", "Body").MinHeight(180).MaxHeight(600),
larakit.CodeEditor("settings", "Settings").Language("json").Wrap().Rows(12),
```

```rust fragment
markdown_editor("body", "Body", |p: &Post| p.body.clone())
    .min_height(180)
    .max_height(600),
code_editor("settings", "Settings", |s: &Site| s.settings.clone())
    .language("json")
    .wrap()
    .rows(12),
```

## Checkbox ve toggle

İkisi de doğru ya da yanlış bir değer düzenler. Toggle bir anahtardır.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `LabelAbove()` | Etiketi checkbox'ın ya da toggle'ın yanına değil üstüne koyar. |
| `OnColor(tone)` | Açık bir toggle'ın rengi. |
| `OffColor(tone)` | Kapalı bir toggle'ın rengi. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `label_above()` | Etiketi checkbox'ın ya da toggle'ın yanına değil üstüne koyar. |
| `on_color(tone)` | Açık bir toggle'ın rengi. |
| `off_color(tone)` | Kapalı bir toggle'ın rengi. |
<!-- /rust -->

Renkler 12 tondur: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`,
`teal` ve `cyan`.

```go fragment
larakit.Toggle("featured", "Featured").OnColor("success").Helper("Shown first on the home page."),
```

```rust fragment
toggle("featured", "Featured", |p: &Post| p.featured)
    .on_color("success")
    .helper("Shown first on the home page."),
```

## Radio, toggle butonları ve checkbox listesi

Bunlar bütün seçeneklerini aynı anda gösterir, bu yüzden kısa bir listeye uyarlar. Seçeneklerini bir select gibi
alırlar: metin olarak ya da etiketli ve açıklamalı seçimler olarak. Bkz. [select'ler ve
ilişkiler](selects-and-relations.md#seimler).

Radio ve toggle butonlarının tek bir değeri vardır. Checkbox listesinin ise bir liste halinde birkaç değeri vardır.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Inline()` | Bir radio'nun seçeneklerini yan yana koyar. |
| `Boolean(yes, no)` | Radio ya da toggle butonlarında bu etiketlerle doğru ve yanlış sunar. |
| `Grouped()` | Toggle butonlarını tek bir çubukta birleştirir. |
| `FullWidth()` | Toggle butonlarını alan boyunca genişletir. |
| `Colors(map)` | Seçilen her toggle butonunun rengi; 12 tondan biri. |
| `Variant(v)`, `Solid()`, `Soft()`, `Outline()` | Seçilen bir toggle butonunun görünüşü. Varsayılan `soft`'tur. |
| `Size(size)` | Toggle butonlarının boyutu: `xs`, `sm`, `md` ya da `lg`. |
| `Columns(n)` | Seçenekleri sütunlara dağıtır. |
| `SelectAll()` | Checkbox listesine hepsini ya da hiçbirini seçen butonlar ekler. |
| `ConfirmChanges()` | Düzenleme formu değişen bir checkbox listesini kaydetmeden önce sorar ve neyin eklenip neyin çıkarıldığını listeler. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `inline()` | Bir radio'nun seçeneklerini yan yana koyar. |
| `yes_no(yes, no)` | Radio ya da toggle butonlarında bu etiketlerle doğru ve yanlış sunar. |
| `grouped()` | Toggle butonlarını tek bir çubukta birleştirir. |
| `full_width()` | Toggle butonlarını alan boyunca genişletir. |
| `colors([(value, tone)])` | Seçilen her toggle butonunun rengi; 12 tondan biri. |
| `variant(v)`, `solid()`, `soft()`, `outline()` | Seçilen bir toggle butonunun görünüşü. Varsayılan `soft`'tur. |
| `size(size)` | Toggle butonlarının boyutu: `xs`, `sm`, `md` ya da `lg`. |
| `columns(n)` | Seçenekleri sütunlara dağıtır. |
| `select_all()` | Checkbox listesine hepsini ya da hiçbirini seçen butonlar ekler. |
| `confirm_changes()` | Düzenleme formu değişen bir checkbox listesini kaydetmeden önce sorar ve neyin eklenip neyin çıkarıldığını listeler. |
<!-- /rust -->

Bir checkbox listesinin seçimleri gruplara ayrılmışsa liste her grubu kendi kutusunda gösterir; kutuda bütün grubu
işaretleyen bir checkbox ve gruptan kaçının işaretli olduğu bulunur. Bu durumda sütunlar grupları dağıtır.

```go fragment
larakit.ToggleButtons("status", "Status", "draft", "published").
	Grouped().Colors(map[string]string{"draft": "warning", "published": "success"}),
larakit.Radio("approved", "Approved").Boolean("Yes", "No").Inline(),
larakit.CheckboxList("days", "Days", "mon", "tue", "wed", "thu", "fri").Columns(3).SelectAll(),
```

```rust fragment
toggle_buttons("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
    .grouped()
    .colors([("draft", "warning"), ("published", "success")]),
radio("approved", "Approved", &[], |c: &Comment| c.approved)
    .yes_no("Yes", "No")
    .inline(),
checkbox_list("days", "Days", &["mon", "tue", "wed", "thu", "fri"], |s: &Shift| s.days.clone())
    .columns(3)
    .select_all(),
```

Çoka çok bir ilişkinin kayıtlarını checkbox olarak göstermek için [çoka
çok](selects-and-relations.md#oka-ok) bölümüne bakın.

## Etiket girişi

Etiket girişi kısa metinlerden oluşan bir listeyi düzenler. Kullanıcı bir metin yazar ve eklemek için Enter'a ya da
ayırıcıya basar.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Separator(s)` | Metni etiket olarak ekleyen ek bir karakter; örneğin `","`. |
| `Suggestions(tags...)` | Yazarken önerilecek etiketler. |
| `MinItems(n)`, `MaxItems(n)` | En az ve en çok etiket sayısı. |
| `Tone(tone)` | Etiketlerin rengi; 12 tondan biri. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `separator(s)` | Metni etiket olarak ekleyen ek bir karakter; örneğin `","`. |
| `suggestions(tags)` | Yazarken önerilecek etiketler. |
| `min_items(n)`, `max_items(n)` | En az ve en çok etiket sayısı. |
| `tone(tone)` | Etiketlerin rengi; 12 tondan biri. |
<!-- /rust -->

```go fragment
larakit.TagsInput("keywords", "Keywords").Separator(",").Suggestions("news", "guide").MaxItems(8),
```

```rust fragment
tags_input("keywords", "Keywords", |a: &Article| a.keywords.clone())
    .separator(",")
    .suggestions(["news", "guide"])
    .max_items(8),
```

Değer bir metin listesidir; bu yüzden sütun, örneğin bir JSON sütunu gibi, bir liste tutar.

## Anahtar-değer çiftleri

Anahtar-değer alanı, bir yazının seçenekleri gibi, ikisi de metin olan anahtar-değer çiftlerini düzenler. Değeri bir
nesnedir, bu yüzden sütun bir JSON sütunudur.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `KeyLabel(s)`, `ValueLabel(s)` | Anahtar ve değer sütunlarının başlıkları. |
| `KeyPlaceholder(s)`, `ValuePlaceholder(s)` | Boş bir anahtar ya da değerdeki metin. |
| `AddLabel(s)` | Çift ekleyen butonun etiketi. |
| `DisableEditingKeys()`, `DisableEditingValues()` | Anahtarların ya da değerlerin değiştirilmesini engeller. |
| `Reorderable()` | Çiftlerin sürüklenerek yeniden sıralanmasını sağlar. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `key_label(s)`, `value_label(s)` | Anahtar ve değer sütunlarının başlıkları. |
| `key_placeholder(s)`, `value_placeholder(s)` | Boş bir anahtar ya da değerdeki metin. |
| `add_label(s)` | Çift ekleyen butonun etiketi. |
| `disable_editing_keys()`, `disable_editing_values()` | Anahtarların ya da değerlerin değiştirilmesini engeller. |
| `reorderable()` | Çiftlerin sürüklenerek yeniden sıralanmasını sağlar. |
<!-- /rust -->

```go fragment
larakit.KeyValue("options", "Options").KeyLabel("Option").ValueLabel("Value").AddLabel("Add option"),
```

```rust fragment
key_value("options", "Options", |p: &Post| serde_json::to_value(&p.options).unwrap_or_default())
    .key_label("Option")
    .value_label("Value")
    .add_label("Add option"),
```

## Repeater

Repeater, her birinin kendi alanları olan öğelerden oluşan bir listeyi düzenler; örneğin bir siparişin satırları.
Öğeler alt alta kartlar ya da küçük bir tablonun satırları olarak görünür.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Table()` | Öğeleri kart yerine bir tablonun satırları olarak gösterir. |
| `ItemLabel(key)` | Bir alanın değerini her kartın başlığı olarak kullanır. |
| `Collapsible()`, `Collapsed()` | Kartların kapatılabilmesini sağlar ya da onları başta kapalı tutar. |
| `Cloneable()` | Bir öğenin kopyalanabilmesini sağlar. |
| `Reorderable()` | Öğelerin sürüklenerek yeniden sıralanmasını sağlar. |
| `AddLabel(s)` | Öğe ekleyen butonun etiketi. |
| `MinItems(n)`, `MaxItems(n)` | En az ve en çok öğe sayısı. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `table()` | Öğeleri kart yerine bir tablonun satırları olarak gösterir. |
| `item_label(key)` | Bir alanın değerini her kartın başlığı olarak kullanır. |
| `collapsible()`, `collapsed()` | Kartların kapatılabilmesini sağlar ya da onları başta kapalı tutar. |
| `cloneable()` | Bir öğenin kopyalanabilmesini sağlar. |
| `reorderable()` | Öğelerin sürüklenerek yeniden sıralanmasını sağlar. |
| `add_label(s)` | Öğe ekleyen butonun etiketi. |
| `min_items(n)`, `max_items(n)` | En az ve en çok öğe sayısı. |
<!-- /rust -->

```go fragment
larakit.Repeater("items", "Items",
	larakit.TextInput("sku", "SKU").Required(),
	larakit.TextInput("quantity", "Quantity").Integer().Min(1).Required(),
).Table().Reorderable().AddLabel("Add item").MinItems(1).MaxItems(50),
```

```rust fragment
repeater(
    "items",
    "Items",
    [
        text_input("sku", "SKU", nothing).required(),
        text_input("quantity", "Quantity", nothing).integer().min(1).required(),
    ],
    |o: &Invoice| serde_json::to_value(&o.items).unwrap_or_default(),
)
.table()
.reorderable()
.add_label("Add item")
.min_items(1)
.max_items(50),
```

Değer, her öğe için bir tane olmak üzere nesnelerden oluşan bir listedir; bu yüzden sütun bir JSON sütunudur ve
input bir liste tutar. Kurallarınız bir öğenin bir alanını reddettiğinde hata o öğenin o alanının altında görünür.
Bkz. [doğrulama hataları](forms.md#dorulama-hatalar).

Bir repeater başka bir repeater ya da dosya alanı içeremez.

## Slider ve tek kullanımlık kod

Slider bir ray üzerinde bir sayı seçer; aralık seçeneğiyle de iki sayı, yani bir aralık seçer. Tek kullanımlık kod,
`482913` gibi, her karakteri ayrı bir kutuda olan bir koddur.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Range()` | `[low, high]` listesi olarak iki sayı seçer. |
| `Min(v)`, `Max(v)`, `Step(v)` | Rayın uçları ve sayılar arasındaki adım. |
| `Marks()` | Ray boyunca işaretler gösterir. |
| `Tone(tone)` | Rayın rengi; 12 tondan biri. |
| `Length(n)` | Tek kullanımlık kodun kaç kutusu olduğu, 2 ile 12 arası. |
| `Numeric()` | Tek kullanımlık kodda yalnızca rakam kabul eder. |
| `SubmitOnCompletion()` | Tek kullanımlık kodun bütün kutuları dolar dolmaz formu gönderir. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `range()` | `[low, high]` listesi olarak iki sayı seçer. |
| `min(v)`, `max(v)`, `step(v)` | Rayın uçları ve sayılar arasındaki adım. |
| `marks()` | Ray boyunca işaretler gösterir. |
| `tone(tone)` | Rayın rengi; 12 tondan biri. |
| `length(n)` | Tek kullanımlık kodun kaç kutusu olduğu, 2 ile 12 arası. |
| `numeric()` | Tek kullanımlık kodda yalnızca rakam kabul eder. |
| `submit_on_completion()` | Tek kullanımlık kodun bütün kutuları dolar dolmaz formu gönderir. |
<!-- /rust -->

```go fragment
larakit.Slider("rating", "Rating").Min(0).Max(5).Step(1).Marks().Tone("warning"),
larakit.OneTimeCode("code", "Code").Length(6).Numeric().SubmitOnCompletion(),
```

```rust fragment
slider("rating", "Rating", |p: &Post| p.rating)
    .min(0)
    .max(5)
    .step(1)
    .marks()
    .tone("warning"),
one_time_code("code", "Code", nothing)
    .length(6)
    .numeric()
    .submit_on_completion(),
```

## Tarihler ve saatler

Seçiciler bir takvim ya da saat gösterir ve input'unuzun okuyabilmesi için sabit bir biçimde metin gönderir.

<!-- go -->
| Fonksiyon | Gönderdiği | Notlar |
| --- | --- | --- |
| `DatePicker` | `2026-01-31` | Sütun bir `time.Time`, bir `date.Date` ya da metindir. |
| `DateTimePicker` | `2026-01-31T12:00:00Z` | Ziyaretçinin saat diliminde gösterilir, UTC olarak gönderilir. |
| `TimePicker` | `12:00`, saniyeyle `12:00:30` | |

`Seconds()` bir saatin saniyelerinin de seçilebilmesini sağlar. `Min` ve `Max`, seçilebilecek günleri ya da saatleri
değerle aynı biçimde sınırlar. Larakit bir `time.Time`'ı doğru biçimde kendisi yazar.
<!-- /go -->
<!-- rust -->
| Fonksiyon | Gönderdiği | Notlar |
| --- | --- | --- |
| `date_picker` | `2026-01-31` | |
| `date_time_picker` | `2026-01-31T12:00:00Z` | Ziyaretçinin saat diliminde gösterilir, UTC olarak gönderilir. |
| `time_picker` | `12:00`, saniyeyle `12:00:30` | |

`seconds()` bir saatin saniyelerinin de seçilebilmesini sağlar. `min` ve `max`, seçilebilecek günleri ya da saatleri
değerle aynı biçimde sınırlar. Okuma closure'ı değeri aynı biçimde metin olarak verir; bir `Timestamp` için
`to_string()` bunu yapar.
<!-- /rust -->

```go fragment
larakit.DateTimePicker("published_at", "Published at").Hint("Your time"),
larakit.DatePicker("starts_on", "Starts on").Min("2026-01-01"),
```

```rust fragment
date_time_picker("published_at", "Published at", |p: &Post| {
    p.published_at.as_ref().map(|t| t.to_string())
})
.hint("Your time"),
date_picker("starts_on", "Starts on", |e: &Event| e.starts_on.to_string()).min("2026-01-01"),
```

## Gizli alan

Gizli alan, bir kaydın nereden geldiği gibi kimsenin görmediği bir değer gönderir. Ziyaretçi onu tarayıcının
araçlarıyla yine de değiştirebilir, bu yüzden kurallarınız onu diğer her değer gibi kontrol etmelidir. Kimsenin
değiştiremeyeceği bir değeri korumak için bunun yerine alanı o form için gizleyin ya da devre dışı bırakın (bkz.
[yalnızca bir forma ait alanlar](forms.md#yalnzca-bir-forma-ait-alanlar)): o zaman değeri sunucu korur.

```go fragment
larakit.HiddenField("source").Default("admin"),
```

```rust fragment
hidden_field("source", |l: &Lead| l.source.clone()).default_value("admin"),
```

## Özel alan

Özel alan, bir değeri bir plugin'in getirdiği bir bileşenle düzenler; örneğin bir sıra yıldız. `kind`, plugin'in adı
ve bileşenin adıdır: `plugin/name`. Bileşenin ayarları props'una gider.

```go fragment
larakit.CustomField("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
```

```rust fragment
custom_field("stars/stars", "rating", "Rating", |p: &Post| p.rating)
    .props(serde_json::json!({ "max": 5 })),
```

Kurulu hiçbir plugin'de o alan yoksa panel başlamayı reddeder. Bkz. [plugin'ler](../plugins.md).

Herhangi türden bir alanı bunun yerine uygulamanızın bir React bileşeniyle çizmek için ona kendi bileşenini verin.
Bkz. [layout parçaları](../panel/parts.md).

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
| `Component(name)` | Alanı uygulamanızın bir React bileşeniyle çizer. Bkz. [layout parçaları](../panel/parts.md). |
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
| `component(name)` | Alanı uygulamanızın bir React bileşeniyle çizer. Bkz. [layout parçaları](../panel/parts.md). |
| `props(json)` | Alanın bileşeni için veri ya da özel bir alanın ayarları. |
<!-- /rust -->

Bir alanı başka bir alana ya da forma göre gösteren, gizleyen, zorunlu ya da devre dışı yapan seçenekler
[formlar](forms.md#koullu-alanlar) sayfasında.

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
- `autosize` yalnızca `textarea`'da vardır. `rows` yalnızca `textarea` ve `code_editor`'da vardır.
<!-- /rust -->
- Span'ler ve sütunlar 1 ile 12 arasındadır.
- Bir renk 12 tondan biridir.
- Bir formun iki alanı aynı anahtara sahip olamaz.

Select'lerin ve seçeneklerinin kuralları [select'ler ve ilişkiler](selects-and-relations.md) sayfasında.
