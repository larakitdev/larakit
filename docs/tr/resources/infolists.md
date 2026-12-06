---
title: Bilgi listeleri
description: Bir kayıt için biçimlendirilmiş girdiler, bölümler ve listelerle düzenlenmiş salt okunur bir sayfa.
---

# Bilgi listeleri

Bilgi listesi (infolist) tek bir kaydı salt okunur gösterir ve düzenlemek için değil okumak için yerleştirilir:
yazının başlığı bir başlık olarak, durumu bir badge olarak, gövdesi biçimlendirilmiş metin olarak, yorumları bir
liste olarak. Bilgi listesi yoksa [görüntülenebilir](overview.md#grntleme-sayfas) bir kaynak, her alanı kilitli
olarak formunu gösterir. Kayıt formundan daha iyi okunuyorsa ya da kaynağın hiç formu yoksa bir bilgi listesi ekleyin.

## Eksiksiz bir örnek

Bu yazılar ekranının formu yok. Bir yazıya tıklamak onu iki sütunda, salt okunur açar: solda yazı, sağda
ayrıntıları, altta da yorumları.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts, blogun yazılarını listeler. Bir yazıya tıklamak onu salt okunur gösterir.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.With("comments")
		}).
		Columns(
			larakit.Text("title", "Title").Searchable(),
			larakit.Badge("status", "Status"),
		).
		Infolist(
			larakit.Section("Post",
				larakit.TextEntry("title", "Title"),
				larakit.ImageEntry("cover", "Cover").Size(160),
				larakit.MarkdownEntry("body", "Body").SpanFull(),
			).Span(2),
			larakit.Section("Details",
				larakit.BadgeEntry("status", "Status").
					Colors(map[string]string{"draft": "warning", "published": "success"}),
				larakit.TextEntry("user.name", "Author").Icon("user"),
				larakit.TextEntry("category.name", "Category").Placeholder("None"),
				larakit.TextEntry("published_at", "Published").DateTime().Placeholder("Not yet"),
				larakit.TextEntry("views", "Views").Number(0),
				larakit.BoolEntry("featured", "Featured"),
			).Aside(),
			larakit.Section("Comments",
				larakit.RepeatableEntry("comments", "Comments",
					larakit.TextEntry("body", "Comment"),
					larakit.BoolEntry("approved", "Approved"),
				).Columns(2).SpanFull(),
			).SpanFull().Collapsible(),
		).
		InfolistColumns(3)
}
```

```rust
// src/admin/posts.rs
use larakit::{
    Resource, badge, badge_entry, bool_entry, image_entry, markdown_entry, nothing,
    repeatable_entry, section, text, text_entry,
};

use crate::models::Post;

/// Blogun yazıları. Bir yazıya tıklamak onu salt okunur gösterir.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || {
        Post::query()
            .with(Post::user)
            .with(Post::category)
            .with(Post::comments)
    })
    .icon("file")
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ])
    .infolist([
        section(
            "Post",
            [
                text_entry("title", "Title", |p: &Post| p.title.clone()),
                image_entry("cover", "Cover", |p: &Post| p.cover.clone()).size(160),
                markdown_entry("body", "Body", |p: &Post| p.body.clone()).span_full(),
            ],
        )
        .span(2),
        section(
            "Details",
            [
                badge_entry("status", "Status", |p: &Post| p.status.clone())
                    .colors([("draft", "warning"), ("published", "success")]),
                text_entry("user.name", "Author", |p: &Post| p.user.name.clone()).icon("user"),
                text_entry("category.name", "Category", |p: &Post| {
                    p.category.as_ref().map(|c| c.name.clone())
                })
                .placeholder("None"),
                text_entry("published_at", "Published", |p: &Post| {
                    p.published_at.map(|t| t.to_string())
                })
                .date_time()
                .placeholder("Not yet"),
                text_entry("views", "Views", |p: &Post| p.views).number(0),
                bool_entry("featured", "Featured", |p: &Post| p.featured),
            ],
        )
        .aside(),
        section(
            "Comments",
            [repeatable_entry(
                "comments",
                "Comments",
                [
                    text_entry("body", "Comment", nothing),
                    bool_entry("approved", "Approved", nothing),
                ],
                |p: &Post| serde_json::to_value(&*p.comments).unwrap_or_default(),
            )
            .columns(2)
            .span_full()],
        )
        .span_full()
        .collapsible(),
    ])
    .infolist_columns(3)
}
```

Bilgi listesi kaynağı kendiliğinden görüntülenebilir yapar; böylece her satır bir View butonu alır ve bir satıra
tıklamak `/admin/posts/7` adresini açar. Kayıt, formların açıldığı yerde açılır: bir dialog içinde, bir drawer içinde
ya da kendi sayfasında (bkz. [Temalar ve layout](../panel/themes-and-layout.md#formlar-nerede-alr)). Orada yazının
başlığı, kapağı ve gövdesi genişliğin üçte ikisini doldurur; yanlarındaki daha dar bir kart da durumunu, yazarını,
kategorisini, tarihini, görüntülenme sayısını ve öne çıkıp çıkmadığını listeler. Altta katlanabilen bir kart her
yorumu bir tik ya da çarpıyla listeler. Kaynağın bir formu da varsa yazıyı değiştirebilenler bir Edit butonu görür.

## Anahtarlar ve değerler

Her girdinin (entry) bir anahtarı ve bir etiketi vardır. Etiket değerin üstünde gösterilir.

<!-- go -->
Anahtar, [sütunlarda](columns.md#anahtarlar-ve-deerler) olduğu gibi modelin bir sütunudur: `published_at`,
`PublishedAt` alanıdır; `user.name` ise yazının `User` ilişkisini izler ve Larakit bu ilişkiyi kendiliğinden yükler.
Yorumların listesi gibi, bir anahtarın noktayla anmadığı bir ilişkiyi kaynağın
[sorgusu](overview.md#ekrann-eritii-kaytlar) `With` ile yükler.
<!-- /go -->
<!-- rust -->
Anahtar, bilgi listesinde benzersiz olan, sizin seçtiğiniz bir addır; etiketten sonraki fonksiyon da değeri okur.
Kaynağın sorgusu, fonksiyonların okuduğu ilişkileri yükler; yukarıda `.with(Post::comments)` bunu yapar.
<!-- /rust -->

## Girdi türleri

<!-- go -->
| Girdi | Ne gösterir |
| --- | --- |
| `TextEntry(key, label)` | Değeri metin olarak; bir [biçimi](#biimler-ve-grnm) varsa o biçimde. |
| `BadgeEntry(key, label)` | Değeri her değer için bir renk ve bir etiketle badge olarak. |
| `BoolEntry(key, label)` | Doğru için bir tik, yanlış için bir çarpı. |
| `IconEntry(key, label)` | Değerin adını verdiği ikonu, örneğin `truck`. |
| `ImageEntry(key, label)` | Bir resim. Değer resmin adresidir. |
| `ColorEntry(key, label)` | Küçük bir renk örneği ve bir CSS rengi olan değer. |
| `KeyValueEntry(key, label)` | Bir map'in anahtar ve değerlerinden oluşan bir tablo. |
| `MarkdownEntry(key, label)` | Biçimlendirilmiş metin olarak çizilen Markdown. |
| `RichEntry(key, label)` | Bir [zengin metin editöründen](fields.md) gelen, güvensiz her şeyden temizlenmiş HTML. |
| `CodeEntry(key, label)` | Eş aralıklı (monospace) bir blokta kod. |
| `RepeatableEntry(key, label, entries...)` | Bir yazının yorumları gibi bir liste; her öğe için girdileriyle. |
<!-- /go -->
<!-- rust -->
| Girdi | Ne gösterir |
| --- | --- |
| `text_entry(key, label, read)` | Değeri metin olarak; bir [biçimi](#biimler-ve-grnm) varsa o biçimde. |
| `badge_entry(key, label, read)` | Değeri her değer için bir renk ve bir etiketle badge olarak. |
| `bool_entry(key, label, read)` | Doğru için bir tik, yanlış için bir çarpı. |
| `icon_entry(key, label, read)` | Değerin adını verdiği ikonu, örneğin `truck`. |
| `image_entry(key, label, read)` | Bir resim. Değer resmin adresidir. |
| `color_entry(key, label, read)` | Küçük bir renk örneği ve bir CSS rengi olan değer. |
| `key_value_entry(key, label, read)` | Bir JSON nesnesinin anahtar ve değerlerinden oluşan bir tablo. |
| `markdown_entry(key, label, read)` | Biçimlendirilmiş metin olarak çizilen Markdown. |
| `rich_entry(key, label, read)` | Bir [zengin metin editöründen](fields.md) gelen, güvensiz her şeyden temizlenmiş HTML. |
| `code_entry(key, label, read)` | Eş aralıklı (monospace) bir blokta kod. |
| `repeatable_entry(key, label, entries, read)` | Bir yazının yorumları gibi bir liste; her öğe için girdileriyle. |
<!-- /rust -->

## Bir kaydın içindeki listeler

Tekrarlanan (repeatable) bir girdi, her öğe için bir kart olmak üzere bir liste gösterir; her öğenin değerleri için
kendi girdileri vardır. Girdilerin anahtarları bir öğenin anahtarlarıdır.

<!-- go -->
Liste, modelin bir slice'ıdır (örneğin bir has-many ilişkisi) ya da bir liste tutan bir JSON sütunudur. Öğeleri,
anahtarları sütunları olan struct'lar ya da map'lerdir.
<!-- /go -->
<!-- rust -->
Fonksiyon listeyi nesnelerden oluşan bir JSON dizisi olarak okur; burada `serde_json::to_value` ile. İçindeki
girdiler kendileri hiçbir şey okumaz, bu yüzden fonksiyon olarak `nothing` alır: öğenin kendi anahtarları altındaki
değeri gösterilir.
<!-- /rust -->

## Biçimler ve görünüm

Bir girdi, bir [sütunun](columns.md) biçimlerine ve görünüm seçeneklerine ve kendine ait birkaç seçeneğe sahiptir.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Date()`, `DateTime()`, `Time()`, `Since()` | Ziyaretçinin dilinde ve saat diliminde bir tarih, tarih ve saat, günün saati ya da "3 hours ago". |
| `Number(decimals)`, `Money(currency)`, `Cents()` | Bir [sütundaki](columns.md#biimler) gibi bir sayı ya da tutar. |
| `Prefix(text)`, `Suffix(text)` | Değerden önce ya da sonra gelen metin. |
| `Limit(n)` | Metni `n` harften sonra keser. Metnin tamamı tooltip'tedir. |
| `Placeholder(text)` | Değer yokken gösterilen metin. |
| `Tooltip(text)` | Fare değerin üzerindeyken gösterilen metin. |
| `Copyable()` | Biri değere tıkladığında onu kopyalar. |
| `Bulleted()` | Bir metnin ya da badge'in değer listesini madde işaretleriyle gösterir. |
| `Colors(map)`, `Labels(map)` | Bir badge, ikon ya da doğru-yanlış girdisinin her değeri için bir renk ve bir metin. |
| `Icon(name)`, `IconColor(tone)` | Değerden önce bir ikon ve rengi. |
| `Tone(tone)` | Bir badge ya da ikon girdisinin rengi. |
| `TrueIcon(name)`, `FalseIcon(name)` | Bir doğru-yanlış ya da ikon girdisinde, doğru ve yanlış için başka ikonlar. |
| `Size(pixels)`, `Round()` | Bir resmin yüksekliği ve yuvarlak bir resim. |
| `Columns(n)` | Bir liste öğesinin girdilerinden kaçının yan yana durduğu. |
| `Span(n)`, `SpanFull()` | Girdinin bilgi listesinin sütunlarından kaçını ya da hepsini kapladığı. |
| `VisibleWhen(key, values...)`, `HiddenWhen(key, values...)` | Girdiyi başka bir girdinin değerine göre gösterir ya da gizler. |
| `AllowSee(func(ctx) bool)` | Girdiyi kimin görebileceği. Diğerleri için girdi dışarıda kalır ve değeri gönderilmez. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `date()`, `date_time()`, `time()`, `since()` | Ziyaretçinin dilinde ve saat diliminde bir tarih, tarih ve saat, günün saati ya da "3 hours ago". |
| `number(decimals)`, `money(currency)`, `cents()` | Bir [sütundaki](columns.md#biimler) gibi bir sayı ya da tutar. |
| `prefix(text)`, `suffix(text)` | Değerden önce ya da sonra gelen metin. |
| `limit(n)` | Metni `n` harften sonra keser. Metnin tamamı tooltip'tedir. |
| `placeholder(text)` | Değer yokken gösterilen metin. |
| `tooltip(text)` | Fare değerin üzerindeyken gösterilen metin. |
| `copyable()` | Biri değere tıkladığında onu kopyalar. |
| `bulleted()` | Bir metnin ya da badge'in değer listesini madde işaretleriyle gösterir. |
| `colors([(value, tone)])`, `labels([(value, text)])` | Bir badge, ikon ya da doğru-yanlış girdisinin her değeri için bir renk ve bir metin. |
| `icon(name)`, `icon_color(tone)` | Değerden önce bir ikon ve rengi. |
| `tone(tone)` | Bir badge ya da ikon girdisinin rengi. |
| `true_icon(name)`, `false_icon(name)` | Bir doğru-yanlış ya da ikon girdisinde, doğru ve yanlış için başka ikonlar. |
| `size(pixels)`, `round()` | Bir resmin yüksekliği ve yuvarlak bir resim. |
| `columns(n)` | Bir liste öğesinin girdilerinden kaçının yan yana durduğu. |
| `span(n)`, `span_full()` | Girdinin bilgi listesinin sütunlarından kaçını ya da hepsini kapladığı. |
| `visible_when(key, values)`, `hidden_when(key, values)` | Girdiyi başka bir girdinin değerine göre gösterir ya da gizler. |
| `allow_see(\|request\| bool)` | Girdiyi kimin görebileceği. Diğerleri için girdi dışarıda kalır ve değeri gönderilmez. |
<!-- /rust -->

Bir ton şunlardan biridir: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`,
`orange`, `teal` ya da `cyan`. Bir girdi bazı kişilerden saklanabilir. Bu girdi yalnızca sitenin sahibi olan 1
numaralı kullanıcıya gösterilir:

```go fragment
larakit.TextEntry("user.email", "Author's email").Copyable().
	AllowSee(func(ctx context.Context) bool {
		u := auth.User[models.User](ctx)
		return u != nil && u.ID == 1
	})
```

```rust fragment
text_entry("user.email", "Author's email", |p: &Post| p.user.email.clone())
    .copyable()
    .allow_see(|request| larakit::user_id(request) == Some("1"))
```

## Yerleşim

Bilgi listesi bir ızgaradır (grid). Sütun sayısı kaynakta 1 ile 12 arasında belirlenir; her girdi ya da grup, span
değeri aksini söylemedikçe bunlardan birini kaplar. Girdiler bir formun alanları gibi gruplanır: aynı seçeneklerle
bölümler (section), fieldset'ler, grid'ler, sekmeler ve callout'lar içinde. Her grubu [Formlar](forms.md) anlatır.

<!-- go -->
| Grup | Ne çizer |
| --- | --- |
| `Section(heading, items...)` | Başlıklı bir kart. |
| `Fieldset(label, items...)` | Etiketli bir çerçeve. |
| `Grid(columns, items...)` | Çerçevesiz, yan yana öğeler. |
| `Tabs(Tab(label, items...), ...)` | Bir seferde biri gösterilen sekmeler. |
| `Callout(heading)` | Açıklaması, ikonu ve rengi olan bir bildirim. |

Bir grup `Columns(n)`, `Span(n)`, `SpanFull()`, `Description(text)`, `Icon(name)`, `Color(tone)`, `Badge(text)`,
`BadgeColor(tone)`, `Collapsible()`, `Collapsed()`, `Aside()`, `Compact()`, `VisibleWhen` ve `HiddenWhen` alır.
`Aside()` bir bölümü diğerlerinin yanında daha dar bir kart yapar.
<!-- /go -->
<!-- rust -->
| Grup | Ne çizer |
| --- | --- |
| `section(heading, items)` | Başlıklı bir kart. |
| `fieldset(label, items)` | Etiketli bir çerçeve. |
| `grid(columns, items)` | Çerçevesiz, yan yana öğeler. |
| `tabs([tab(label, items), ...])` | Bir seferde biri gösterilen sekmeler. |
| `callout(heading)` | Açıklaması, ikonu ve rengi olan bir bildirim. |

Bir grup `columns(n)`, `span(n)`, `span_full()`, `description(text)`, `icon(name)`, `color(tone)`, `badge(text)`,
`badge_color(tone)`, `collapsible()`, `collapsed()`, `aside()`, `compact()`, `visible_when` ve `hidden_when` alır.
`aside()` bir bölümü diğerlerinin yanında daha dar bir kart yapar.

Bir grup girdileri başka gruplarla karıştırıyorsa öğeleri, her birini bilgi listesinin bir öğesine çeviren
`infolist_items![...]` içine koyun:

```rust fragment
use larakit::{callout, infolist_items, section, text_entry};

section(
    "Post",
    infolist_items![
        callout("Drafts are only seen in the panel")
            .icon("help")
            .color("warning")
            .visible_when("status", "draft"),
        text_entry("title", "Title", |p: &Post| p.title.clone()),
    ],
)
```
<!-- /rust -->

Bir bölümü uygulamanızın bir bileşeni de çizebilir: [sütunda](columns.md#kendi-hcreleriniz) olduğu gibi ona bir
bileşen ve props verin. Nasıl yapılacağını ve her bölümü, sekme satırını ve badge'i çizen `section`, `tabs` ve
`badge` parçalarını [Layout parçaları](../panel/parts.md) gösterir.

<!-- go -->
## Birden çok kaynak için bir bilgi listesi

`NewInfolist`, `WithInfolist` ile birden fazla kaynağa verebileceğiniz bir bilgi listesi oluşturur:

```go fragment
var postDetails = larakit.NewInfolist(
	larakit.TextEntry("title", "Title"),
	larakit.TextEntry("user.name", "Author"),
).Columns(2)

larakit.For[models.Post]("posts", "Posts").WithInfolist(postDetails)
```
<!-- /go -->

## Panel başlarken yapılan denetimler

Panel, başlarken bilgi listesini bir kez denetler ve bir şey yanlışsa bir mesajla durur: aynı anahtara sahip iki
girdi, metin ya da badge olmayan bir girdide bir biçim, bunlara sahip olmayan bir girdide bir boyut, renkler,
etiketler, bir ton, madde işaretleri ya da doğru ve yanlış ikonları, var olmayan bir renk, 12'den fazla sütun, girdisi
olmayan ya da bir listenin içindeki bir liste, ya da hiçbir girdiyi anmayan bir koşul (bir listede, listenin hiçbir
girdisini).
<!-- go -->
Modelde olmayan bir anahtar da reddedilir.
<!-- /go -->

## Bir bilgi listesindeki her şey

<!-- go -->
| Kaynaktaki metot | Ne yapar |
| --- | --- |
| `Infolist(items...)` | Bilgi listesini belirler ve kaynağı görüntülenebilir yapar. |
| `InfolistColumns(n)` | Bilgi listesinin 1 ile 12 arasında kaç sütunu olduğu. |
| `WithInfolist(spec)` | `NewInfolist` ile yapılmış bir bilgi listesini belirler. |
<!-- /go -->
<!-- rust -->
| Kaynaktaki metot | Ne yapar |
| --- | --- |
| `infolist(items)` | Bilgi listesini belirler ve kaynağı görüntülenebilir yapar. |
| `infolist_columns(n)` | Bilgi listesinin 1 ile 12 arasında kaç sütunu olduğu. |
<!-- /rust -->
