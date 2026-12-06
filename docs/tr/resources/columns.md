---
title: Sütunlar
description: Bir kaynağın tablosundaki her sütun türü ve değerini biçimlendirmenin her yolu.
---

# Sütunlar

Bir sütun, bir kaynağın [tablosunda](tables.md) her kaydın tek bir değerini gösterir: metin, bir badge, bir tik ya da
çarpı, bir resim ya da bir renk. Sütun üzerindeki metotlar değeri para, tarih ya da "3 saat önce" olarak
biçimlendirir, çevresine bir ikon ya da metin koyar, tabloda düzenlenmesini sağlar ya da altına bir toplam ekler. Bir
tablonun ne göstereceğini her seçtiğinizde bu sayfaya ihtiyacınız olur.

## Eksiksiz bir örnek

Bu, bir blogun yazılar ekranıdır; her yaygın türden birer sütunu vardır.

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts, blogun yazılar ekranıdır: /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.Image("cover", "Cover").Size(48),
			larakit.Text("title", "Title").Sortable().Searchable().Limit(40).Description("slug"),
			larakit.Text("user.name", "Author").Sortable().Icon("user"),
			larakit.Text("category.name", "Category").Placeholder("None"),
			larakit.Badge("status", "Status").
				Colors(map[string]string{"draft": "warning", "published": "success"}).
				Labels(map[string]string{"draft": "Draft", "published": "Published"}),
			larakit.Bool("featured", "Featured").Center(),
			larakit.Text("views", "Views").Number(0).End().Sortable().Summarize(larakit.Sum().Label("Total")),
			larakit.Text("published_at", "Published").Date().Sortable(),
			larakit.Text("updated_at", "Updated").Since().Hidden(),
		).
		DefaultSort("-published_at")
}
```

```rust
// src/admin/posts.rs
use larakit::{Resource, Summary, badge, boolean, image, text};

use crate::models::Post;

/// Blogun yazılar ekranı: /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || {
        Post::query().with(Post::user).with(Post::category)
    })
    .icon("file")
    .columns([
        image("cover", "Cover", |p: &Post| p.cover.clone()).size(48),
        text("title", "Title", |p: &Post| p.title.clone())
            .sortable(Post::title)
            .searchable(Post::title)
            .limit(40)
            .description(|p: &Post| p.slug.clone()),
        text("user.name", "Author", |p: &Post| p.user.name.clone()).icon("user"),
        text("category.name", "Category", |p: &Post| {
            p.category.as_ref().map(|c| c.name.clone())
        })
        .placeholder("None"),
        badge("status", "Status", |p: &Post| p.status.clone())
            .colors([("draft", "warning"), ("published", "success")])
            .labels([("draft", "Draft"), ("published", "Published")]),
        boolean("featured", "Featured", |p: &Post| p.featured).center(),
        text("views", "Views", |p: &Post| p.views)
            .number(0)
            .end()
            .sortable(Post::views)
            .summarize([Summary::sum().label("Total")]),
        text("published_at", "Published", |p: &Post| {
            p.published_at.map(|t| t.to_string())
        })
        .date()
        .sortable(Post::published_at),
        text("updated_at", "Updated", |p: &Post| p.updated_at.to_string())
            .since()
            .hidden(),
    ])
    .default_sort("-published_at")
}
```

`/admin/posts` adresinde her satır küçük bir kapak resmiyle başlar. Başlık 40 harften sonra kesilir, altında küçük
yazıyla slug durur. Yazarın yanında bir kişi ikonu vardır, kategorisi olmayan bir yazı "None" gösterir, durum da sarı
bir "Draft" ya da yeşil bir "Published" badge'idir. Öne çıkan yazılarda bir tik bulunur, görüntülenme sayıları sağa
hizalıdır ve toplamları tablonun alt kısmındadır; tarih de "Mar 4" gibi okunur. Updated sütunu ("3 hours ago"),
biri onu Columns butonuyla açana kadar gizlidir.

## Anahtarlar ve değerler

Her sütunun bir anahtarı ve bir etiketi vardır. Etiket sütunun başlığıdır. Anahtar ise sütunu tablonun
[adresinde](tables.md#adresler), örneğin `sort=-published_at` içinde, ve CSV dışa aktarımında adlandırır.

<!-- go -->
Anahtar, modelin snake case yazılmış bir sütunudur: `published_at`, `PublishedAt` alanıdır ya da `db` tag'i bunu
söyleyen alan. Nokta bir ilişkiyi izler; böylece `user.name`, yazının `User` kaydının `Name` alanıdır. Larakit panel
başlarken her anahtarı denetler ve sütunların andığı ilişkileri yükler.
<!-- /go -->
<!-- rust -->
Anahtar sizin seçtiğiniz bir addır; etiketten sonraki fonksiyon da değeri okur. Fonksiyon JSON'a dönüşen her şeyi
döndürebilir: metin, bir sayı, bir `bool` ya da `None` değerinin değer yok anlamına geldiği bir `Option`. Kaynağın
sorgusu, fonksiyonların okuduğu ilişkileri yükler; yukarıda `.with(Post::user)` bunu yapar.
<!-- /rust -->

## Sütun türleri

<!-- go -->
| Sütun | Ne gösterir |
| --- | --- |
| `Text(key, label)` | Değeri metin olarak. [Biçimler](#biimler) onu paraya, sayıya ya da tarihe çevirir. |
| `Badge(key, label)` | Değeri her değer için bir renkle [badge](#badgeler) olarak. |
| `Bool(key, label)` | Doğru için bir tik, yanlış için bir çarpı. `1`, `"1"` ve `"true"` doğru sayılır. |
| `Image(key, label)` | Bir [resim](#resimler). Değer resmin adresidir. |
| `Color(key, label)` | Küçük bir renk örneği ve `#bef264` gibi bir CSS rengi olan değer. |
| `Custom(kind, key, label)` | Değeri bir plugin'in bileşeniyle. Bkz. [Plugin'lerden gelen sütunlar](#pluginlerden-gelen-stunlar). |
<!-- /go -->
<!-- rust -->
| Sütun | Ne gösterir |
| --- | --- |
| `text(key, label, read)` | Değeri metin olarak. [Biçimler](#biimler) onu paraya, sayıya ya da tarihe çevirir. |
| `badge(key, label, read)` | Değeri her değer için bir renkle [badge](#badgeler) olarak. |
| `boolean(key, label, read)` | Doğru için bir tik, yanlış için bir çarpı. `1`, `"1"` ve `"true"` doğru sayılır. |
| `image(key, label, read)` | Bir [resim](#resimler). Değer resmin adresidir. |
| `color(key, label, read)` | Küçük bir renk örneği ve `#bef264` gibi bir CSS rengi olan değer. |
| `custom(kind, key, label, read)` | Değeri bir plugin'in bileşeniyle. Bkz. [Plugin'lerden gelen sütunlar](#pluginlerden-gelen-stunlar). |
<!-- /rust -->

## Biçimler

Bir biçim, metin ya da badge sütununun değerini ziyaretçinin dilinde gösterir. Diğer sütun türlerinin biçimi yoktur.

<!-- go -->
| Metot | Ne gösterir |
| --- | --- |
| `Money("EUR")` | Bir para birimindeki tutarı, örneğin €19.99. Para birimi üç büyük harftir. |
| `Money("EUR").Cents()` | Aynısını, kuruş (cent) olarak tutulan bir tutar için: `1999`, €19.99 olur. |
| `Number(2)` | 0 ile 20 arası bu kadar ondalıklı bir sayıyı, örneğin 1,234.50. |
| `Date()` | Tarihi, örneğin Mar 4. Başka bir yılın tarihi yılı da gösterir. |
| `DateTime()` | Tarihi ve günün saatini. |
| `Time()` | Günün saatini. |
| `Since()` | Ne kadar önce olduğunu, örneğin "3 hours ago". |
<!-- /go -->
<!-- rust -->
| Metot | Ne gösterir |
| --- | --- |
| `money("EUR")` | Bir para birimindeki tutarı, örneğin €19.99. Para birimi üç büyük harftir. |
| `money("EUR").cents()` | Aynısını, kuruş (cent) olarak tutulan bir tutar için: `1999`, €19.99 olur. |
| `number(2)` | 0 ile 20 arası bu kadar ondalıklı bir sayıyı, örneğin 1,234.50. |
| `date()` | Tarihi, örneğin Mar 4. Başka bir yılın tarihi yılı da gösterir. |
| `date_time()` | Tarihi ve günün saatini. |
| `time()` | Günün saatini. |
| `since()` | Ne kadar önce olduğunu, örneğin "3 hours ago". |
<!-- /rust -->

Toplamlar kesin olsun diye birçok uygulama parayı tam sayı olarak, kuruş cinsinden tutar. Mağazanın siparişleri de
öyle:

```go fragment
larakit.Text("total", "Total").Money("EUR").Cents().End()
```

```rust fragment
text("total", "Total", |o: &Order| o.total).money("EUR").cents().end()
```

Cents ile tarayıcı değeri para biriminin en küçük birimine böler: EUR için 100'e, JPY için 1'e, KWD için 1000'e.
Cents olmadan değer olduğu gibi gösterilir; yani `19.99`, €19.99 olur.

Saatler ziyaretçinin saat diliminde gösterilir. `2026-03-04` gibi saatsiz bir tarih her yerde aynı gündür.

## Değerin çevresindeki metin

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Prefix(text)` | Değerden önce gelen metin, örneğin `#`. |
| `Suffix(text)` | Değerden sonra gelen metin, örneğin ` views`. |
| `Description(key)` | Modelin başka bir sütunu (`user.email` gibi ilişkili de olabilir); değerin altında küçük yazıyla. |
| `Placeholder(text)` | Değer yokken gösterilen metin. |
| `Tooltip(text)` | Fare değerin üzerindeyken gösterilen metin. |
| `Limit(n)` | Metni `n` harften sonra keser. Metnin tamamı tooltip'tedir. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `prefix(text)` | Değerden önce gelen metin, örneğin `#`. |
| `suffix(text)` | Değerden sonra gelen metin, örneğin ` views`. |
| `description(read)` | Fonksiyonun okuduğu başka bir değer; değerin altında küçük yazıyla. |
| `placeholder(text)` | Değer yokken gösterilen metin. |
| `tooltip(text)` | Fare değerin üzerindeyken gösterilen metin. |
| `limit(n)` | Metni `n` harften sonra keser. Metnin tamamı tooltip'tedir. |
<!-- /rust -->

```go fragment
larakit.Text("id", "ID").Prefix("#").Copyable()
larakit.Text("status", "Status").Tooltip("Drafts are only seen in the panel")
```

```rust fragment
text("id", "ID", |p: &Post| p.id).prefix("#").copyable()
text("status", "Status", |p: &Post| p.status.clone()).tooltip("Drafts are only seen in the panel")
```

## İkonlar ve hizalama

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Icon(name)` | Değerden önce bir ikon gösterir. |
| `IconAfter()` | İkonu değerden sonraya koyar. |
| `IconColors(map)` | İkonu hücrenin değerine göre renklendirir, örneğin `{"published": "success"}`. |
| `Center()` | Değeri sütunun ortasına koyar. |
| `End()` | Değeri sütunun sonuna koyar; sayılara uyar. |
| `NoWrap()` | Değeri tek satırda tutar. |
| `Copyable()` | Biri değere tıkladığında onu kopyalar. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `icon(name)` | Değerden önce bir ikon gösterir. |
| `icon_after()` | İkonu değerden sonraya koyar. |
| `icon_colors([(value, tone)])` | İkonu hücrenin değerine göre renklendirir, örneğin `[("published", "success")]`. |
| `center()` | Değeri sütunun ortasına koyar. |
| `end()` | Değeri sütunun sonuna koyar; sayılara uyar. |
| `no_wrap()` | Değeri tek satırda tutar. |
| `copyable()` | Biri değere tıkladığında onu kopyalar. |
<!-- /rust -->

Kopyalanabilir bir değere tıklamak onu kopyalar ve kaydı açmaz. İkonları [Navigasyon](../panel/navigation.md)
listeler; kullanıcıların gizleyebildiği sütunları da [Tablolar](tables.md#gizlenebilen-stunlar) anlatır.

## Badge'ler

Bir badge sütununun renkleri her değere bir ton verir: `gray`, `primary`, `info`, `success`, `warning`, `danger`,
`indigo`, `purple`, `rose`, `orange`, `teal` ya da `cyan`. Etiketleri ise her değer için gösterilecek metni
belirler. Rengi olmayan bir değer düz badge görünümünü korur, etiketi olmayan bir değer de kendisini gösterir.

```go fragment
larakit.Badge("status", "Status").
	Colors(map[string]string{"new": "info", "paid": "success", "cancelled": "danger"}).
	Labels(map[string]string{"new": "New", "paid": "Paid", "cancelled": "Cancelled"})
```

```rust fragment
badge("status", "Status", |o: &Order| o.status.clone())
    .colors([("new", "info"), ("paid", "success"), ("cancelled", "danger")])
    .labels([("new", "New"), ("paid", "Paid"), ("cancelled", "Cancelled")])
```

Formda ya da bir filtrede aynı anahtarla bir select varsa badge onun seçeneklerinin etiketlerini zaten gösterir; bu
yüzden çoğu zaman etikete gerek kalmaz. Renkler ve etiketler yalnızca badge'lerde vardır.

## Resimler

Bir resim 40 piksel yüksekliğindedir. Bir boyut (size) 1000 piksele kadar başka bir yükseklik belirler; yuvarlak
(round) bir resim ise bir dairedir ve avatarlara uyar.

```go fragment
larakit.Image("photo", "Photo").Size(64).Round()
```

```rust fragment
image("photo", "Photo", |p: &Product| p.photo.clone()).size(64).round()
```

Değer resmin adresidir. Bir formla yüklenen dosyalar için bkz. [Dosya yüklemeleri](uploads.md).

## Tabloda düzenleme

Bir sütun, form açılmadan doğrudan tabloda düzenlenebilir: hücrede bir switch, bir select, bir metin kutusu ya da
bir sayı kutusu. Değişiklik yapılır yapılmaz kaydedilir. Bir mağazanın bu ürünler ekranı, bir ürünün adını
değiştirmeyi, stokunu güncellemeyi ve ürünü açıp kapatmayı sağlar:

```go
// admin/products.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products, mağazanın ürünleridir. Ad, stok ve aktiflik tabloda değiştirilebilir.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").
		Icon("tag").
		Columns(
			larakit.Text("name", "Name").Sortable().Searchable().EditableText(),
			larakit.Text("sku", "SKU").Copyable(),
			larakit.Text("price", "Price").Money("EUR").Cents().End(),
			larakit.Text("stock", "Stock").End().EditableNumber(),
			larakit.Bool("active", "Active").EditableToggle(),
		).
		// Yalnızca stokta olan ürünler açılabilir.
		AllowEditCell("active", func(_ context.Context, p *models.Product) bool { return p.Stock > 0 })
}
```

```rust
// src/admin/products.rs
use larakit::{Resource, boolean, text};
use laravel::model::update;

use crate::models::Product;

/// Mağazanın ürünleri. Ad, stok ve aktiflik tabloda değiştirilebilir.
pub fn resource() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("tag")
        .columns([
            text("name", "Name", |p: &Product| p.name.clone())
                .sortable(Product::name)
                .searchable(Product::name)
                .editable_text(|mut product: Product, name: String| async move {
                    update!(product { name: name }).await?;
                    Ok(product)
                }),
            text("sku", "SKU", |p: &Product| p.sku.clone()).copyable(),
            text("price", "Price", |p: &Product| p.price)
                .money("EUR")
                .cents()
                .end(),
            text("stock", "Stock", |p: &Product| p.stock)
                .end()
                .editable_number(|mut product: Product, stock: f64| async move {
                    update!(product { stock: stock as i64 }).await?;
                    Ok(product)
                }),
            boolean("active", "Active", |p: &Product| p.active)
                .editable_toggle(|mut product: Product, active: bool| async move {
                    update!(product { active: active }).await?;
                    Ok(product)
                })
                // Yalnızca stokta olan ürünler açılabilir.
                .allow_edit(|_, p: &Product| p.stock > 0),
        ])
}
```

<!-- go -->
Larakit değeri modelin alanına yazar ve kaydı, satırı kilitleyen bir transaction içinde kaydeder. Alanın türü uymalı:
toggle için bir `bool`, metin için bir `string`, sayı kutusu için bir sayı. `category.name` gibi ilişkili bir sütun ya
da kaydedilmeden önce işlenmesi gereken bir değer, `UpdateCell` ile kendi fonksiyonunuzu alır:

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Columns(larakit.Text("category.name", "Category").EditableText()).
	UpdateCell("category.name", func(ctx context.Context, p *models.Post, value any) error {
		name, _ := value.(string)
		c, err := model.Query[models.Category]().WhereEq("name", name).First(ctx)
		if err != nil {
			return err
		}
		p.CategoryID = &c.ID
		return nil
	})
```

Larakit kaydı fonksiyonunuzdan sonra kaydeder.
<!-- /go -->
<!-- rust -->
Her `editable_*` metodu yeni değeri kaydeden ve kaydedilen kaydı döndüren fonksiyonu alır. Bu fonksiyon satırı
kilitleyen bir transaction içinde, Larakit değerin doğru türde olduğunu denetledikten sonra çalışır: toggle için
doğru ya da yanlış, metin kutusu için metin, sayı kutusu için bir sayı, select için seçeneklerden biri.
<!-- /rust -->

Bir hücreyi düzenlemek ekranın `update` iznini, kaydı değiştirme kuralını ve varsa hücrenin kendi kuralını
gerektirir. Bir select yalnızca kendi seçeneklerini sunar; başka her değer reddedilir:

```go fragment
larakit.Badge("status", "Status").EditableSelect(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
)
```

```rust fragment
badge("status", "Status", |p: &Post| p.status.clone()).editable_select(
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
    |mut post: Post, value: serde_json::Value| async move {
        let status = value.as_str().unwrap_or("draft").to_string();
        update!(post { status: status }).await?;
        Ok(post)
    },
)
```

## Sütunun altındaki toplamlar

Bir özet (summary), tablonun alt kısmında bir toplam, bir ortalama, en küçük ya da en büyük değeri veya bir sayım
gösterir. Yalnızca görünen sayfayı değil, tablonun arama, sekme ve filtreleriyle bulduğu her kaydı sayar. Bir özetin
biçimleri bir sütununkilerle aynıdır.

```go fragment
larakit.Text("total", "Total").Money("EUR").Cents().Summarize(
	larakit.Sum().Label("Revenue").Money("EUR").Cents(),
	larakit.Avg().Label("Average").Money("EUR").Cents(),
)
```

```rust fragment
text("total", "Total", |o: &Order| o.total)
    .money("EUR")
    .cents()
    .summarize([
        Summary::sum().label("Revenue").money("EUR").cents(),
        Summary::avg().label("Average").money("EUR").cents(),
    ])
```

<!-- go -->
| Özet | Ne gösterir |
| --- | --- |
| `Sum()` | Değerlerin toplamını. |
| `Avg()` | Ortalamalarını. |
| `Min()`, `Max()` | En küçük ve en büyük değeri. |
| `Count()` | Kaç kaydın değeri olduğunu. |
| `.Label(text)`, `.HiddenLabel()` | Sonuçtan önceki metni ya da metin olmamasını. |
| `.Money(currency)`, `.Cents()`, `.Number(decimals)`, `.Prefix(text)`, `.Suffix(text)` | Biçimini, bir sütundaki gibi. |

Toplam ya da ortalama, sayı tutan bir sütun gerektirir.
<!-- /go -->
<!-- rust -->
| Özet | Ne gösterir |
| --- | --- |
| `Summary::sum()` | Değerlerin toplamını. |
| `Summary::avg()` | Ortalamalarını. |
| `Summary::min()`, `Summary::max()` | En küçük ve en büyük değeri. |
| `Summary::count()` | Kaç kaydın değeri olduğunu. |
| `.label(text)`, `.hidden_label()` | Sonuçtan önceki metni ya da metin olmamasını. |
| `.money(currency)`, `.cents()`, `.number(decimals)`, `.prefix(text)`, `.suffix(text)` | Biçimini, bir sütundaki gibi. |

Özeti veritabanı hesaplar; bu yüzden sütunun anahtarı `total` gibi modelin bir sütunu olmalıdır; panel bunu
başlarken denetler.
<!-- /rust -->

## Kendi hücreleriniz

Bir sütunun hücrelerini uygulamanızın bir React bileşeni çizebilir. Bileşeni sütunda adlandırın ve ona `data` olarak
alacağı ayarlar verin:

```go fragment
larakit.Text("title", "Title").Component("posts/Title").Props(map[string]any{"max": 40})
```

```rust fragment
text("title", "Title", |p: &Post| p.title.clone())
    .component("posts/Title")
    .props(serde_json::json!({ "max": 40 }))
```

Bileşen `resources/js/larakit/components/posts/Title.tsx` dosyasında durur. Hücrenin `value` değerini, `row`
satırını ve `column` sütununu, ayrıca Larakit'in kendi çizimini `Default` olarak alır:

```tsx
import type { ColumnCellProps } from '@larakit/react';

type Props = ColumnCellProps<{ max: number }, string>;

/** `max` harfe kısaltılmış bir başlık; üzerine gelince başlığın tamamı görünür. */
export default function Title({ value, data }: Props) {
    const title = value ?? '';
    const short = title.length > data.max ? title.slice(0, data.max) + '…' : title;
    return <span title={title}>{short}</span>;
}
```

Her tablonun her hücresini kendi yolunuzla çizmek için bunun yerine `cell` parçasını değiştirin. İkisini de ve bir
tablonun diğer parçalarını (`table`, `filters`, `pagination`, `tabs`, `empty` ve `badge`)
[Layout parçaları](../panel/parts.md) gösterir. `npx larakit doctor`, bir sütunun andığı her bileşenin var olduğunu
denetler.

## Plugin'lerden gelen sütunlar

Bir plugin kendi sütun türünü getirebilir; örneğin bir puan için yıldızlar. Onu `plugin/name` biçiminde adlandırın
ve değerin yanında ayarlar verin:

```go fragment
larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5})
```

```rust fragment
custom("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(serde_json::json!({ "max": 5 }))
```

Kurulu hiçbir plugin'de o sütun yoksa panel başlamayı reddeder. Nasıl plugin yapılacağını
[Plugin'ler](../plugins.md) gösterir.

## Panel başlarken yapılan denetimler

Panel, başlarken sütunları bir kez denetler ve biri yanlışsa bir mesajla durur:

<!-- go -->
- modelde olmayan bir anahtar,
- alanı uymayan düzenlenebilir bir sütun ya da `UpdateCell` olmadan ilişkili bir sütun,
- sayı tutmayan bir sütunun toplamı ya da ortalaması,
<!-- /go -->
- üç büyük harf olmayan bir para birimi ya da 20'den fazla ondalık,
- 1000 pikselden büyük bir boyut,
- metin ya da badge olmayan bir sütunda bir biçim,
- badge olmayan bir sütunda renkler ya da etiketler, ya da var olmayan bir renk,
- resim olmayan bir sütunda yuvarlak resim ya da boyut,
- seçeneği olmayan bir select,
- dosya adı olamayacak bir bileşen adı ya da hiçbir plugin'de olmayan bir plugin sütunu.

## Bir sütundaki her şey

<!-- go -->
| Metot | Bölüm |
| --- | --- |
| `Text`, `Badge`, `Bool`, `Image`, `Color`, `Custom` | [Sütun türleri](#stun-trleri) |
| `Sortable()`, `Searchable()` | [Tablolar](tables.md#sralama) |
| `Toggleable()`, `Hidden()` | [Tablolar](tables.md#gizlenebilen-stunlar) |
| `Money`, `Cents`, `Number`, `Date`, `DateTime`, `Time`, `Since` | [Biçimler](#biimler) |
| `Prefix`, `Suffix`, `Description`, `Placeholder`, `Tooltip`, `Limit` | [Değerin çevresindeki metin](#deerin-evresindeki-metin) |
| `Icon`, `IconAfter`, `IconColors`, `Center`, `End`, `NoWrap`, `Copyable` | [İkonlar ve hizalama](#konlar-ve-hizalama) |
| `Colors`, `Labels` | [Badge'ler](#badgeler) |
| `Size`, `Round` | [Resimler](#resimler) |
| `EditableText`, `EditableNumber`, `EditableToggle`, `EditableSelect` | [Tabloda düzenleme](#tabloda-dzenleme) |
| `TextInputColumn`, `ToggleColumn`, `SelectColumn` | Aynısı, tek çağrıyla: `Text(...).EditableText()` ve benzerleri |
| Kaynakta `UpdateCell`, `AllowEditCell` | [Tabloda düzenleme](#tabloda-dzenleme) |
| `Sum`, `Avg`, `Min`, `Max`, `Count` ile `Summarize` | [Sütunun altındaki toplamlar](#stunun-altndaki-toplamlar) |
| `Component`, `Props`, `PartKey` | [Kendi hücreleriniz](#kendi-hcreleriniz) |
<!-- /go -->
<!-- rust -->
| Metot | Bölüm |
| --- | --- |
| `text`, `badge`, `boolean`, `image`, `color`, `custom` | [Sütun türleri](#stun-trleri) |
| `sortable`, `sortable_by`, `searchable`, `searchable_by` | [Tablolar](tables.md#sralama) |
| `toggleable`, `hidden` | [Tablolar](tables.md#gizlenebilen-stunlar) |
| `money`, `cents`, `number`, `date`, `date_time`, `time`, `since` | [Biçimler](#biimler) |
| `prefix`, `suffix`, `description`, `placeholder`, `tooltip`, `limit` | [Değerin çevresindeki metin](#deerin-evresindeki-metin) |
| `icon`, `icon_after`, `icon_colors`, `center`, `end`, `no_wrap`, `copyable` | [İkonlar ve hizalama](#konlar-ve-hizalama) |
| `colors`, `labels` | [Badge'ler](#badgeler) |
| `size`, `round` | [Resimler](#resimler) |
| `editable_text`, `editable_number`, `editable_toggle`, `editable_select`, `allow_edit` | [Tabloda düzenleme](#tabloda-dzenleme) |
| `Summary::sum`, `avg`, `min`, `max`, `count` ile `summarize` | [Sütunun altındaki toplamlar](#stunun-altndaki-toplamlar) |
| `component`, `props`, `part_key` | [Kendi hücreleriniz](#kendi-hcreleriniz) |
| `can_sort`, `can_search` | [Veri ekranları](data-screens.md) |
<!-- /rust -->
