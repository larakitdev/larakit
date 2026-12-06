---
title: Dosya yüklemeleri
description: Bir formda dosya ve resim yükleyin, ne kadar büyük olabileceklerine ve nerede saklanacaklarına karar verin ve onları tabloda gösterin.
---

# Dosya yüklemeleri

Dosya alanı forma bir bırakma alanı ekler. Kullanıcı üzerine bir dosya bırakır ya da bir dosya seçer; dosya, form
kaydedilmeden önce hemen saklanır. Kayıt dosyanın yolunu sütunlarından birinde metin olarak tutar. Bir ürünün
fotoğrafı, bir yazının kapağı ya da PDF olarak bir fatura için kullanın.

## Bir ürün fotoğrafı

Aşağıda, her birinin bir fotoğrafı olan ürünlerin bütün ekranı var. Tablo fotoğrafı gösterir, form da onu yükler:

```go
// admin/products.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products, mağazanın ürünlerinin ekranıdır; her ürünün bir fotoğrafı vardır.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").Icon("package").
		Columns(
			larakit.Image("photo", "Photo"),
			larakit.Text("name", "Name"),
			larakit.Text("sku", "SKU"),
		).
		Form(fillProduct,
			larakit.TextInput("name", "Name").Required(),
			larakit.TextInput("sku", "SKU").Required(),
			larakit.TextInput("price", "Price").Integer().Min(0).Suffix("cents"),
			larakit.TextInput("stock", "Stock").Integer().Min(0),
			larakit.Toggle("active", "For sale").Default(true),
			larakit.FileUpload("photo", "Photo").Image().MaxSize(2048).Directory("products/photos"),
		).
		Deletable()
}

// fillProduct, doğrulanmış girdiyi ürüne kopyalar.
func fillProduct(in models.ProductInput, p *models.Product) {
	p.Name, p.Sku, p.Price, p.Stock = in.Name, in.Sku, in.Price, in.Stock
	p.Active, p.Photo = in.Active, in.Photo
}
```

```rust
// src/admin/products.rs
use larakit::{Resource, file_upload, image, text, text_input, toggle};
use laravel::model::{create, update};

use crate::models::{Product, ProductInput};

/// Mağazanın ürünlerinin ekranı; her ürünün bir fotoğrafı vardır.
pub fn products() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("package")
        .columns([
            image("photo", "Photo", |p: &Product| p.photo.clone()),
            text("name", "Name", |p: &Product| p.name.clone()),
            text("sku", "SKU", |p: &Product| p.sku.clone()),
        ])
        .form(
            [
                text_input("name", "Name", |p: &Product| p.name.clone()).required(),
                text_input("sku", "SKU", |p: &Product| p.sku.clone()).required(),
                text_input("price", "Price", |p: &Product| p.price)
                    .integer()
                    .min(0)
                    .suffix("cents"),
                text_input("stock", "Stock", |p: &Product| p.stock)
                    .integer()
                    .min(0),
                toggle("active", "For sale", |p: &Product| p.active).default_value(true),
                file_upload("photo", "Photo", |p: &Product| p.photo.clone())
                    .image()
                    .max_size(2048)
                    .directory("products/photos"),
            ],
            create_product,
            update_product,
        )
        .deletable(Product::delete)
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

`/admin/products/create` adresini açın. Photo alanı bir bırakma alanıdır. Üzerine bir resim bırakın: hemen yüklenir
ve küçük bir önizleme olarak görünür. Resim olmayan ya da 2 MB'tan büyük bir dosya, alanın altında bir hatayla
reddedilir. Formu kaydedin; liste fotoğrafı ilk sütununda gösterir.

Dosya alanının değeri saklanan dosyanın yoludur; örneğin `products/photos/9f2c...e1.png`. Form onu diğer her metin
gibi gönderir; bu yüzden input onu metin olarak tutar, kurallarınız metin olarak kontrol eder ve kodunuz modele
kopyalar.
<!-- go -->
`ProductInput`'ta `rule.Max(255)` ile `Photo string` vardır ve `fill` onu `Photo`'ya kopyalar.
<!-- /go -->
<!-- rust -->
`ProductInput`'ta `#[validate(max_length(255))] pub photo: String` vardır; `create` ve `update` onu `photo`'ya
kopyalar.
<!-- /rust -->
Dosyası olmayan bir alan boş bir değer gönderir.

## Seçenekler

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Image()` | JPEG, PNG, GIF ve WebP resimleri kabul eder ve önizleme olarak gösterir. |
| `Accept(kinds...)` | Yalnızca bu türdeki dosyaları kabul eder: `"pdf"`, `"application/pdf"` ya da `"image/*"`. |
| `MaxSize(kb)` | Kilobayt cinsinden en büyük dosya. Varsayılan 10240, yani 10 MB'tır. |
| `Directory(dir)` | Dosyaların gideceği dizin; örneğin `"covers"`. Varsayılan, ekranın adıdır; örneğin `products`. |
| `Disk(name)` | Dosyaların depolama diski; örneğin `"s3"`. Varsayılan, uygulamanızın varsayılan diskidir. |
| `Multiple()` | Birkaç dosya kabul eder. Değer bir yol listesidir. |
| `MaxItems(n)` | `Multiple` ile kaç dosya alınacağı. |
| `KeepFiles()` | Bir kayıt eski dosyaları bıraktığında onları diskte tutar. Bkz. [eski dosyalar](#eski-dosyalar). |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `image()` | JPEG, PNG, GIF ve WebP resimleri kabul eder ve önizleme olarak gösterir. |
| `accept(kinds)` | Yalnızca bu türdeki dosyaları kabul eder: `"pdf"`, `"application/pdf"` ya da `"image/*"`. |
| `max_size(kb)` | Kilobayt cinsinden en büyük dosya. Varsayılan 10240, yani 10 MB'tır. |
| `directory(dir)` | Dosyaların gideceği dizin; örneğin `"covers"`. Varsayılan, ekranın adıdır; örneğin `products`. |
| `disk(name)` | Dosyaların depolama diski; örneğin `"s3"`. Varsayılan, uygulamanızın varsayılan diskidir. |
| `multiple()` | Birkaç dosya kabul eder. Değer bir yol listesidir. |
| `max_items(n)` | `multiple()` ile kaç dosya alınacağı. |
| `keep_files()` | Bir kayıt eski dosyaları bıraktığında onları diskte tutar. Bkz. [eski dosyalar](#eski-dosyalar). |
<!-- /rust -->

Bir alanın yardım metni, span ya da koşul gibi diğer seçenekleri dosya alanında da çalışır. Bkz. [her alanın
seçenekleri](fields.md#her-alann-seenekleri).

### Birden fazla dosya

Birkaç dosya alan bir alanın değeri bir yol listesidir. Sütun, örneğin bir JSON sütunu gibi, listeyi tutar; input da
bir metin listesidir. Bu alan, fotoğraf alanının yerine, en fazla üç PDF dosyası ya da resim alır:

```go fragment
larakit.FileUpload("documents", "Documents").Accept("pdf", "image/*").Multiple().MaxItems(3),
```

```rust fragment
file_upload("documents", "Documents", |p: &Product| p.documents.clone())
    .accept(["pdf", "image/*"])
    .multiple()
    .max_items(3),
```

Burada `documents`, modelinizin bir liste sütunudur. Sunucu, <!-- go -->`Multiple`<!-- /go --><!-- rust -->`multiple()`<!-- /rust --> verilmemiş bir alanda bir listeyi ve izin verilenden fazla dosyayı, alanın altında bir hatayla reddeder.

## Boyut ve tür

Sunucu her dosyayı yüklendiğinde, saklamadan önce kontrol eder:

- Alanın en büyük boyutundan büyük bir dosya "The file may be at most 2048 KB." ile reddedilir.
- Alanın kabul etmediği türde bir dosya reddedilir. Tür, dosyanın adından değil içeriğinden anlaşılır; bu yüzden adı
  değiştirilmiş bir dosya yine reddedilir. Düz metin bir dosya `txt` (`text/plain`), ya da `json`, `csv` veya `tsv`
  sayılır.
- HTML, SVG, XML ve JavaScript gibi tarayıcının çalıştırdığı türler, alan tam olarak o türü, örneğin
  `"image/svg+xml"`'i belirtmedikçe reddedilir. `"image/*"` bir SVG'yi asla içeri almaz.

Tarayıcı da boyutu ve türü kontrol eder, bu yüzden hataların çoğu bir şey gönderilmeden yakalanır. Framework'ünüz ya
da uygulamanın önündeki bir proxy de isteğin boyutunu sınırlayabilir. Bu sınırdan büyük bir dosya panele hiç ulaşmaz;
bu yüzden o sınırı herhangi bir alanın izin verdiği en büyük dosyanın üstünde tutun.

## Dosyalar nerede saklanır

Her dosya rastgele bir adla, alanın dizininde, alanın diskinde saklanır. Yukarıdaki ürünler ekranında yüklenen bir
fotoğraf `products/photos/9f2c...e1.png` gibi bir yolda tutulur ve kaydın tuttuğu da bu yoldur.

Diskler Larakit'in değil, uygulamanızın depolama yapılandırmasının bir parçasıdır. Varsayılan disk
`storage/app/private` olan `local`'dir; `FILESYSTEM_DISK` ortam değişkeni başka birini seçer.
<!-- go -->
[Laravel Go'nun dosya sistemi belgeleri](https://laravel.com/go/docs/filesystem) diskleri, S3'ü ve Laravel Cloud
Object Storage'ı anlatır.
<!-- /go -->
<!-- rust -->
[Laravel Rust'ın dosya sistemi belgeleri](https://laravel.com/rust/docs/filesystem) diskleri, S3'ü ve Laravel Cloud
Object Storage'ı anlatır.
<!-- /rust -->

Dosyaları panelin kendisi sunar, bu yüzden herkese açık bir diskte olmaları gerekmez. Varsayılan özel disk onlar için
iyi bir yerdir.

Yerel bir `storage/` dizini tek bir sunucuya aittir ve birçok hosting onu her deploy'da siler. Production'da
yüklemeleri S3 uyumlu bir diskte ya da Laravel Cloud Object Storage'da tutun. Bunu tek bir alan için <!-- go -->`Disk("s3")`<!-- /go --><!-- rust -->`disk("s3")`<!-- /rust --> ile ya da bütün uygulama için varsayılan disk olarak seçin.

### Eski dosyalar

Biri bir alandan dosyayı kaldırdığında, değiştirdiğinde ya da kaydı sildiğinde Larakit, değişiklik kaydedilince eski
dosyayı siler. Değişiklik başarısız olursa dosya kalır. Yalnızca alanın kendi dizinindeki dosyalar silinir; başka bir
yeri gösteren bir yol olduğu gibi bırakılır. Eski dosyaları tutmak için, örneğin başka kayıtlar da onları
paylaşıyorsa, <!-- go -->`KeepFiles()`<!-- /go --><!-- rust -->`keep_files()`<!-- /rust --> ekleyin.

Yüklenip de bir formla hiç kaydedilmeyen bir dosya, örneğin biri formu kapattığında, diskte kalır. Önemliyse
bunları kendi kodunuzla temizleyin; örneğin kimsenin göstermediği eski dosyaları silen zamanlanmış bir görevle.

## Kim yükleyebilir ve indirebilir

Yükleme ve indirme, formla aynı kontrollerle panelin kendi adreslerinden geçer:

| Adres | Ne yapar |
| --- | --- |
| `POST /admin/api/products/uploads/photo` | Photo alanı için bir dosya saklar. |
| `GET /admin/api/products/files/photo?path=...` | Photo alanının saklanmış bir dosyasını gönderir. |

- **Yükleme**, ekranın kayıtlarını oluşturma ya da güncelleme iznini ve bu ziyaretçinin o formda görebileceği ve
  değiştirebileceği bir alanı gerektirir. Diğer herkes 403 ya da 404 yanıtı alır.
- **İndirme**, ziyaretçinin ekranın sorgusu, tenant ve kayıt kuralları üzerinden görebildiği bir kaydın, gördüğü bir
  alandaki dosyası için çalışır. Bu oturumda kendi yüklediği bir dosya için de çalışır. Bir yolu bilmek yetmez.
- **Kaydetme**, formun gönderdiği her yolu kontrol eder: her biri bu ziyaretçinin kendi oturumunda yüklediği bir dosya
  ya da kaydın zaten sahip olduğu bir dosya olmalıdır. Kimse yolunu göndererek başkasının dosyasını ekleyemez.
  Kontrolden geçmeyen bir yol, alanın altında "Upload the file again." gösterir.

Oturum, her ziyaretçinin yüklediği son 50 dosyayı hatırlar. Panel yalnızca alanın kendi dizinindeki dosyaları
gönderir; böylece kimse bir yolu değiştirerek diskteki başka dosyaları okuyamaz. Resimler (PNG, JPEG, GIF ve WebP)
tarayıcıda gösterilir. Diğer her dosya indirilir ve ikisi de yüklenen bir sayfanın ya da script'in panelin sitesinde
çalışmasını engelleyen header'larla gönderilir. Geri kalanı için [güvenlik](../security.md#altrlamayan-yklemeler)
sayfasına bakın.

Formun kendisi, içindeki yollarla birlikte JSON olarak kaydedilir. Multipart yükleme olarak gönderilen bir form
reddedilir.

## Tabloda ve görünümde resimler

Bir dosya alanıyla aynı anahtara sahip bir resim sütunu, yukarıdaki ürünler ekranında `photo`'nun yaptığı gibi,
yüklenen resmi gösterir. Panel yolu dosya için kendi adresine çevirir, bu yüzden bu özel bir diskte de çalışır. Bir
resim sütununun boyutu gibi seçenekleri için [sütunlar](columns.md#resimler) sayfasına bakın.

Bir kaydın görünüm sayfası resimleri gösterir ve diğer dosyalara bağlantı verir. Bkz. [bilgi
listeleri](infolists.md).

## Dosya alanları nerede çalışır

| Form | Dosyalar |
| --- | --- |
| Kayıt oluşturmak ve düzenlemek için bir ekranın formu | Evet |
| Bir [ilişki yöneticisinin](relation-managers.md) formu | Evet |
| Bir satırda, tablonun üstünde, bir sayfada ya da üst çubukta bir [aksiyonun](actions.md#aksiyon-formunda-dosyalar) formu | Evet |
| Bir [repeater](fields.md#repeater) içindeki bir alan | Hayır |
| Panelin bir [sayfasının](../panel/pages.md#bir-form) formu | Hayır |
| Bir [toplu aksiyon](actions.md#toplu-aksiyonlar) | Hayır, toplu aksiyonun formu yoktur |

Bir dosya alanı çalışamayacağı bir yerdeyse panel başlamayı reddeder ve mesaj alanı adıyla anar.
