---
title: Sütunlar
description: Bir kaynağın tablosundaki her sütun türü ve değerini biçimlendirmenin her yolu.
---

# Sütunlar

Bir sütun, bir kaynağın [tablosunda](../overview.md) her kaydın tek bir değerini gösterir: metin, bir badge, bir tik ya da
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
			larakit.ImageColumn("cover").Size(48),
			larakit.TextColumn("title").Sortable().Searchable().Limit(40).Description("slug"),
			larakit.TextColumn("user.name").Label("Author").Sortable().Icon("user"),
			larakit.TextColumn("category.name").Label("Category").Placeholder("None"),
			larakit.TextColumn("status").Badge().
				Colors(map[string]string{"draft": "warning", "published": "success"}).
				Labels(map[string]string{"draft": "Draft", "published": "Published"}),
			larakit.IconColumn("featured").Center(),
			larakit.TextColumn("views").Number(0).End().Sortable().Summarize(larakit.Sum().Label("Total")),
			larakit.TextColumn("published_at").Label("Published").Date().Sortable(),
			larakit.TextColumn("updated_at").Label("Updated").Since().Hidden(),
		).
		DefaultSort("-published_at")
}
```

```rust
// src/admin/posts.rs
use larakit::{IconColumn, ImageColumn, Resource, Summary, TextColumn};

use crate::models::Post;

/// Blogun yazılar ekranı: /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || {
        Post::query().with(Post::user).with(Post::category)
    })
    .icon("file")
    .columns([
        ImageColumn::make(Post::cover).size(48),
        TextColumn::make(Post::title)
            .sortable()
            .searchable()
            .limit(40)
            .description(|p: &Post| p.slug.clone()),
        TextColumn::computed("user.name", |p: &Post| p.user.name.clone())
            .label("Author")
            .icon("user"),
        TextColumn::computed("category.name", |p: &Post| {
            p.category.as_ref().map(|c| c.name.clone())
        })
        .label("Category")
        .placeholder("None"),
        TextColumn::make(Post::status)
            .badge()
            .colors([("draft", "warning"), ("published", "success")])
            .labels([("draft", "Draft"), ("published", "Published")]),
        IconColumn::make(Post::featured).center(),
        TextColumn::make(Post::views)
            .number(0)
            .end()
            .sortable()
            .summarize([Summary::sum().label("Total")]),
        TextColumn::make(Post::published_at).label("Published").date().sortable(),
        TextColumn::make(Post::updated_at).label("Updated").since().hidden(),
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
[adresinde](../sorting-and-searching.md#adresler), örneğin `sort=-published_at` içinde, ve CSV dışa aktarımında adlandırır.

<!-- go -->
Anahtar, modelin snake case yazılmış bir sütunudur: `published_at`, `PublishedAt` alanıdır ya da `db` tag'i bunu
söyleyen alan. Nokta bir ilişkiyi izler; böylece `user.name`, yazının `User` kaydının `Name` alanıdır. Larakit panel
başlarken her anahtarı denetler ve sütunların andığı ilişkileri yükler.
<!-- /go -->
<!-- rust -->
`TextColumn::make` modelin bir sütununu alır ve değer kayıttan okunur. Tek bir sütunun tutmadığı bir değer, örneğin
yazarın adı, `TextColumn::computed(key, read)` olur: anahtar sizin seçtiğiniz bir addır, closure da JSON'a dönüşen her
şeyi döndürebilir: metin, bir sayı, bir `bool` ya da `None` değerinin değer yok anlamına geldiği bir `Option`.
Kaynağın sorgusu, closure'ların okuduğu ilişkileri yükler; yukarıda `.with(Post::user)` bunu yapar.
<!-- /rust -->

## Modelden yapılan sütunlar

<!-- go -->
`TextColumn`, `IconColumn`, `ImageColumn` ve `ColorColumn` yalnızca anahtarı alır; böylece her sütun bir kez
adlandırılır. Etiket anahtardan yapılır: `published_at` "Published at", `user.name` ise "User name" olarak görünür.
<!-- /go -->
<!-- rust -->
`TextColumn::make`, `IconColumn::make`, `ImageColumn::make` ve `ColorColumn::make`, modelin bir sütunundan bir tablo
sütunu yapar; böylece her sütun bir kez adlandırılır. Anahtar sütunun adıdır, etiket bu addan yapılır (`published_at`
"Published at" olarak görünür) ve değer kayıttan okunur. `sortable()` ve `searchable()` argüman almaz, çünkü sütun neye
göre sıralayıp arayacağını zaten bilir.
<!-- /rust -->

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts, blogun yazılarının ekranıdır, /admin/posts adresinde.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Columns(
			larakit.ImageColumn("cover").Size(48),
			larakit.TextColumn("title").Sortable().Searchable(),
			larakit.TextColumn("status").Badge().
				Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.IconColumn("featured").Center(),
			larakit.TextColumn("published_at").Label("Published").Since().Sortable(),
			larakit.TextColumn("user.name").Label("Author"),
			larakit.TextColumn("views").Number(0),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{IconColumn, ImageColumn, Resource, TextColumn};

use crate::models::Post;

/// Blogun yazılarının ekranı, /admin/posts adresinde.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user)).columns([
        ImageColumn::make(Post::cover).size(48),
        TextColumn::make(Post::title).sortable().searchable(),
        TextColumn::make(Post::status)
            .badge()
            .colors([("draft", "warning"), ("published", "success")]),
        IconColumn::make(Post::featured).center(),
        TextColumn::make(Post::published_at).label("Published").since().sortable(),
        TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author"),
    ])
}
```

<!-- go -->
`.Label()` anahtardan yapılan etiketin yerine geçer, `.Badge()` ise bir metin sütununu [badge](badge.md) olarak
gösterir. Anahtardan yapılan bir etiket, uygulamanız ona `labels.published_at` gibi bir metin verdiğinde ziyaretçinin
dilinde gösterilir: bkz. [Anahtardan yapılan etiketler](../../configuration/localization.md#anahtardan-yaplan-etiketler).
Bu sayfadaki her biçim ve yöntem bu sütunlarda da çalışır. `Text(key, label)` ve diğerleriyle yapılan sütunlarla
([Sütun türleri](#stun-trleri)) aynı türdendirler, bu yüzden tek bir liste ikisini de tutar. Panel denetimi, `bool` ya
da `*bool` olmayan bir alandaki `IconColumn` sütununu reddeder.

Etiket sütunun `Text` alanındadır. 0.6.0 öncesinde bu alanın adı `Label` idi.
<!-- /go -->

<!-- rust -->
`.label()` addan yapılan etiketin yerine geçer, `.badge()` ise bir metin sütununu [badge](badge.md) olarak gösterir.
Addan yapılan bir etiket, uygulamanız ona `labels.published_at` gibi bir metin verdiğinde ziyaretçinin dilinde
gösterilir: bkz. [Anahtardan yapılan etiketler](../../configuration/localization.md#anahtardan-yaplan-etiketler). Bu
sayfadaki her biçim ve yöntem bu sütunlarda da çalışır. Derleyici her sütunun kaynağın modeline ait olduğunu ve bir
`IconColumn` sütununun bir `bool` ya da `Option<bool>` gösterdiğini denetler.

Tek bir sütunun tutmadığı bir değer, örneğin yazarın adı, bir `TextColumn::computed` sütunudur: bir anahtar ve bir
closure alır, yalnızca `sortable_by` ve `searchable_by` ile sıralanır ve aranır. Yalnızca `String` ya da
`Option<String>` türündeki bir sütunda arama yapılabilir.

Bir `columns([...])` listesi tek bir türde sütun tutar. Bu sütunları `text(key, label, read)` ve diğerleriyle yapılan
sütunların ([Sütun türleri](#stun-trleri)) yanında kullanmak için, örneğin bir kaynağı sütun sütun taşırken, her
birini `.into()` ile bitirin:
<!-- /rust -->

```rust fragment
.columns([
    TextColumn::make(Post::title).sortable().searchable().into(),
    TextColumn::make(Post::status).badge(),
])
```

## Sütun türleri

<!-- go -->
| Sütun | Ne gösterir |
| --- | --- |
| `TextColumn(key)` | Değeri metin olarak. [Biçimler](text.md#biimler) onu paraya, sayıya ya da tarihe çevirir. |
| `TextColumn(key).Badge()` | Değeri her değer için bir renkle [badge](badge.md) olarak. |
| `IconColumn(key)` | Bir `bool` ya da `*bool` alanı için doğruysa bir tik, yanlışsa bir çarpı. |
| `ImageColumn(key)` | Bir [resim](image.md). Değer resmin adresidir. |
| `ColorColumn(key)` | Küçük bir renk örneği ve `#bef264` gibi bir CSS rengi olan değer. |
| `Custom(kind, key, label)` | Değeri bir plugin'in bileşeniyle. Bkz. [Plugin'lerden gelen sütunlar](custom.md#pluginlerden-gelen-stunlar). |

`Text(key, label)`, `Badge`, `Bool`, `Image` ve `Color` aynı sütunları etiketi açıkça yazarak yapar. Çalışmaya devam
ederler. `Bool` her değeri alır: `1`, `"1"` ve `"true"` doğru sayılır.
<!-- /go -->
<!-- rust -->
| Sütun | Ne gösterir |
| --- | --- |
| `TextColumn::make(column)` | Değeri metin olarak. [Biçimler](text.md#biimler) onu paraya, sayıya ya da tarihe çevirir. |
| `TextColumn::computed(key, read)` | Tek bir sütunun tutmadığı bir değeri metin olarak. |
| `TextColumn::make(column).badge()` | Değeri her değer için bir renkle [badge](badge.md) olarak. |
| `IconColumn::make(column)` | Bir `bool` ya da `Option<bool>` için doğruysa bir tik, yanlışsa bir çarpı. |
| `ImageColumn::make(column)` | Bir [resim](image.md). Değer resmin adresidir. |
| `ColorColumn::make(column)` | Küçük bir renk örneği ve `#bef264` gibi bir CSS rengi olan değer. |
| `custom(kind, key, label, read)` | Değeri bir plugin'in bileşeniyle. Bkz. [Plugin'lerden gelen sütunlar](custom.md#pluginlerden-gelen-stunlar). |

`text(key, label, read)`, `badge`, `boolean`, `image` ve `color` bir anahtar, bir etiket ve bir closure'dan sütun
yapar. Çalışmaya devam ederler; satırları bir model olmayan bir [veri ekranı](../../advanced/data-screens.md) bunları
kullanır, yukarıdaki `.into()` de bunlar içindir.
<!-- /rust -->

## Panel başlarken yapılan denetimler

Panel, başlarken sütunları bir kez denetler ve biri yanlışsa bir mesajla durur:

<!-- go -->
- modelde olmayan bir anahtar,
- alanı uymayan düzenlenebilir bir sütun ya da `UpdateCell` olmadan ilişkili bir sütun,
- sayı tutmayan bir sütunun toplamı ya da ortalaması,
- `bool` olmayan bir alandaki `IconColumn` ya da metin olmayan bir sütundaki `.Badge()`,
<!-- /go -->
- üç büyük harf olmayan bir para birimi ya da 20'den fazla ondalık,
- 1000 pikselden büyük bir boyut,
- metin ya da badge olmayan bir sütunda bir biçim,
- badge olmayan bir sütunda renkler ya da etiketler, ya da var olmayan bir renk,
- resim olmayan bir sütunda yuvarlak resim ya da boyut,
- seçeneği olmayan bir select,
<!-- rust -->
- modelden yapılmış ve metin tutmayan bir sütunda arama yapan bir sütun, `sortable()` ya da `searchable()` çağıran
  hesaplanmış bir sütun, ya da metin olmayan bir sütunda badge,
<!-- /rust -->
- dosya adı olamayacak bir bileşen adı ya da hiçbir plugin'de olmayan bir plugin sütunu.

## Bir sütundaki her şey

<!-- go -->
| Metot | Bölüm |
| --- | --- |
| `TextColumn`, `IconColumn`, `ImageColumn`, `ColorColumn`, `Label`, `Badge` | [Modelden yapılan sütunlar](#modelden-yaplan-stunlar) |
| `Custom`, ve etiketi açıkça yazılan `Text`, `Badge`, `Bool`, `Image`, `Color` | [Sütun türleri](#stun-trleri) |
| `Sortable()`, `Searchable()` | [Tablolar](../sorting-and-searching.md#sralama) |
| `Toggleable()`, `Hidden()` | [Tablolar](../overview.md#gizlenebilen-stunlar) |
| `Money`, `Cents`, `Number`, `Date`, `DateTime`, `Time`, `Since` | [Biçimler](text.md#biimler) |
| `Prefix`, `Suffix`, `Description`, `Placeholder`, `Tooltip`, `Limit` | [Değerin çevresindeki metin](text.md#deerin-evresindeki-metin) |
| `Icon`, `IconAfter`, `IconColors`, `Center`, `End`, `NoWrap`, `Copyable` | [İkonlar ve hizalama](text.md#konlar-ve-hizalama) |
| `Colors`, `Labels` | [Badge'ler](badge.md) |
| `Size`, `Round` | [Resimler](image.md) |
| `EditableText`, `EditableNumber`, `EditableToggle`, `EditableSelect` | [Tabloda düzenleme](editable.md) |
| `TextInputColumn`, `ToggleColumn`, `SelectColumn` | Aynısı, tek çağrıyla: `TextColumn(...).EditableText()` ve benzerleri |
| Kaynakta `UpdateCell`, `AllowEditCell` | [Tabloda düzenleme](editable.md) |
| `Sum`, `Avg`, `Min`, `Max`, `Count` ile `Summarize` | [Sütunun altındaki toplamlar](../summaries.md) |
| `Component`, `Props`, `PartKey` | [Kendi hücreleriniz](custom.md#kendi-hcreleriniz) |
<!-- /go -->
<!-- rust -->
| Metot | Bölüm |
| --- | --- |
| `TextColumn::make`, `IconColumn::make`, `ImageColumn::make`, `ColorColumn::make`, `TextColumn::computed`, `label`, `badge` | [Modelden yapılan sütunlar](#modelden-yaplan-stunlar) |
| `custom`, ve closure alan `text`, `badge`, `boolean`, `image`, `color` | [Sütun türleri](#stun-trleri) |
| `sortable`, `sortable_by`, `searchable`, `searchable_by` | [Tablolar](../sorting-and-searching.md#sralama) |
| `toggleable`, `hidden` | [Tablolar](../overview.md#gizlenebilen-stunlar) |
| `money`, `cents`, `number`, `date`, `date_time`, `time`, `since` | [Biçimler](text.md#biimler) |
| `prefix`, `suffix`, `description`, `placeholder`, `tooltip`, `limit` | [Değerin çevresindeki metin](text.md#deerin-evresindeki-metin) |
| `icon`, `icon_after`, `icon_colors`, `center`, `end`, `no_wrap`, `copyable` | [İkonlar ve hizalama](text.md#konlar-ve-hizalama) |
| `colors`, `labels` | [Badge'ler](badge.md) |
| `size`, `round` | [Resimler](image.md) |
| `editable_text`, `editable_number`, `editable_toggle`, `editable_select`, `allow_edit` | [Tabloda düzenleme](editable.md) |
| `Summary::sum`, `avg`, `min`, `max`, `count` ile `summarize` | [Sütunun altındaki toplamlar](../summaries.md) |
| `component`, `props`, `part_key` | [Kendi hücreleriniz](custom.md#kendi-hcreleriniz) |
| `can_sort`, `can_search` | [Veri ekranları](../../advanced/data-screens.md) |
<!-- /rust -->
