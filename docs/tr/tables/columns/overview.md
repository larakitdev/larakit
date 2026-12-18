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
[adresinde](../sorting-and-searching.md#adresler), örneğin `sort=-published_at` içinde, ve CSV dışa aktarımında adlandırır.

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
			larakit.Text("views", "Views").Number(0),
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
        TextColumn::make(Post::published_at)
            .label("Published")
            .since()
            .sortable(),
        TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author"),
    ])
}
```

<!-- go -->
`.Label()` anahtardan yapılan etiketin yerine geçer, `.Badge()` ise bir metin sütununu [badge](badge.md) olarak
gösterir. Anahtardan yapılan bir etiket, uygulamanız ona `labels.published_at` gibi bir metin verdiğinde ziyaretçinin
dilinde gösterilir: bkz. [Anahtardan yapılan etiketler](../../configuration/localization.md#anahtardan-yaplan-etiketler).
Bu sayfadaki her biçim ve yöntem bu sütunlarda da çalışır. Aşağıdaki sütunlarla aynı türdendirler, bu yüzden
tek bir liste ikisini de tutar; yukarıdaki views sütunu bunu gösterir. Panel denetimi, `bool` ya da `*bool` olmayan bir
alandaki `IconColumn` sütununu reddeder.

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

Bir `columns([...])` listesi tek bir türde sütun tutar. Bu sütunları aşağıdaki sütunların yanında kullanmak için,
örneğin bir kaynağı sütun sütun taşırken, her birini `.into()` ile bitirin:
<!-- /rust -->

```rust fragment
.columns([
    TextColumn::make(Post::title).sortable().searchable().into(),
    badge("status", "Status", |p: &Post| p.status.clone()),
])
```

## Sütun türleri

<!-- go -->
| Sütun | Ne gösterir |
| --- | --- |
| `Text(key, label)` | Değeri metin olarak. [Biçimler](text.md#biimler) onu paraya, sayıya ya da tarihe çevirir. |
| `Badge(key, label)` | Değeri her değer için bir renkle [badge](badge.md) olarak. |
| `Bool(key, label)` | Doğru için bir tik, yanlış için bir çarpı. `1`, `"1"` ve `"true"` doğru sayılır. |
| `Image(key, label)` | Bir [resim](image.md). Değer resmin adresidir. |
| `Color(key, label)` | Küçük bir renk örneği ve `#bef264` gibi bir CSS rengi olan değer. |
| `Custom(kind, key, label)` | Değeri bir plugin'in bileşeniyle. Bkz. [Plugin'lerden gelen sütunlar](custom.md#pluginlerden-gelen-stunlar). |
<!-- /go -->
<!-- rust -->
| Sütun | Ne gösterir |
| --- | --- |
| `text(key, label, read)` | Değeri metin olarak. [Biçimler](text.md#biimler) onu paraya, sayıya ya da tarihe çevirir. |
| `badge(key, label, read)` | Değeri her değer için bir renkle [badge](badge.md) olarak. |
| `boolean(key, label, read)` | Doğru için bir tik, yanlış için bir çarpı. `1`, `"1"` ve `"true"` doğru sayılır. |
| `image(key, label, read)` | Bir [resim](image.md). Değer resmin adresidir. |
| `color(key, label, read)` | Küçük bir renk örneği ve `#bef264` gibi bir CSS rengi olan değer. |
| `custom(kind, key, label, read)` | Değeri bir plugin'in bileşeniyle. Bkz. [Plugin'lerden gelen sütunlar](custom.md#pluginlerden-gelen-stunlar). |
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
| `Text`, `Badge`, `Bool`, `Image`, `Color`, `Custom` | [Sütun türleri](#stun-trleri) |
| `Sortable()`, `Searchable()` | [Tablolar](../sorting-and-searching.md#sralama) |
| `Toggleable()`, `Hidden()` | [Tablolar](../overview.md#gizlenebilen-stunlar) |
| `Money`, `Cents`, `Number`, `Date`, `DateTime`, `Time`, `Since` | [Biçimler](text.md#biimler) |
| `Prefix`, `Suffix`, `Description`, `Placeholder`, `Tooltip`, `Limit` | [Değerin çevresindeki metin](text.md#deerin-evresindeki-metin) |
| `Icon`, `IconAfter`, `IconColors`, `Center`, `End`, `NoWrap`, `Copyable` | [İkonlar ve hizalama](text.md#konlar-ve-hizalama) |
| `Colors`, `Labels` | [Badge'ler](badge.md) |
| `Size`, `Round` | [Resimler](image.md) |
| `EditableText`, `EditableNumber`, `EditableToggle`, `EditableSelect` | [Tabloda düzenleme](editable.md) |
| `TextInputColumn`, `ToggleColumn`, `SelectColumn` | Aynısı, tek çağrıyla: `Text(...).EditableText()` ve benzerleri |
| Kaynakta `UpdateCell`, `AllowEditCell` | [Tabloda düzenleme](editable.md) |
| `Sum`, `Avg`, `Min`, `Max`, `Count` ile `Summarize` | [Sütunun altındaki toplamlar](../summaries.md) |
| `Component`, `Props`, `PartKey` | [Kendi hücreleriniz](custom.md#kendi-hcreleriniz) |
<!-- /go -->
<!-- rust -->
| Metot | Bölüm |
| --- | --- |
| `TextColumn::make`, `IconColumn::make`, `ImageColumn::make`, `ColorColumn::make`, `TextColumn::computed`, `label`, `badge` | [Modelden yapılan sütunlar](#modelden-yaplan-stunlar) |
| `text`, `badge`, `boolean`, `image`, `color`, `custom` | [Sütun türleri](#stun-trleri) |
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
