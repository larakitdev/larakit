---
title: Girdiler
description: Her girdi türü, bir kaydın içindeki listeler ve değerlerin nasıl biçimlendirildiği.
---

# Girdiler

## Girdi türleri

<!-- go -->
| Girdi | Ne gösterir |
| --- | --- |
| `TextEntry(key)` | Değeri metin olarak; bir [biçimi](#biimler-ve-grnm) varsa o biçimde. |
| `BadgeEntry(key)` | Değeri her değer için bir renk ve bir etiketle badge olarak. |
| `BoolEntry(key)` | Doğru için bir tik, yanlış için bir çarpı. |
| `IconEntry(key)` | Değerin adını verdiği ikonu, örneğin `truck`. |
| `ImageEntry(key)` | Bir resim. Değer resmin adresidir. |
| `ColorEntry(key)` | Küçük bir renk örneği ve bir CSS rengi olan değer. |
| `KeyValueEntry(key)` | Bir map'in anahtar ve değerlerinden oluşan bir tablo. |
| `MarkdownEntry(key)` | Biçimlendirilmiş metin olarak çizilen Markdown. |
| `RichEntry(key)` | Bir [zengin metin editöründen](../forms/fields/overview.md) gelen, güvensiz her şeyden temizlenmiş HTML. |
| `CodeEntry(key)` | Eş aralıklı (monospace) bir blokta kod. |
| `RepeatableEntry(key, label, entries...)` | Bir yazının yorumları gibi bir liste; her öğe için girdileriyle. |

Bir girdinin etiketi anahtarından yapılır: `user.name` "User name" olur. `.Label(...)` onun yerine geçer. Anahtardan
yapılan bir etiket, uygulamanız ona bir metin verdiğinde ziyaretçinin dilinde gösterilir: bkz. [Anahtardan yapılan
etiketler](../configuration/localization.md#anahtardan-yaplan-etiketler). `RepeatableEntry`, girdilerinden önce bir
etiket alır. Etiket `""` ise anahtardan yapılır.
<!-- /go -->
<!-- rust -->
| Girdi | Ne gösterir |
| --- | --- |
| `TextEntry` | Değeri metin olarak; bir [biçimi](#biimler-ve-grnm) varsa o biçimde. |
| `BadgeEntry` | Değeri her değer için bir renk ve bir etiketle badge olarak. |
| `BoolEntry` | Doğru için bir tik, yanlış için bir çarpı. |
| `IconEntry` | Değerin adını verdiği ikonu, örneğin `truck`. |
| `ImageEntry` | Bir resim. Değer resmin adresidir. |
| `ColorEntry` | Küçük bir renk örneği ve bir CSS rengi olan değer. |
| `KeyValueEntry` | Bir JSON nesnesinin anahtar ve değerlerinden oluşan bir tablo. |
| `MarkdownEntry` | Biçimlendirilmiş metin olarak çizilen Markdown. |
| `RichEntry` | Bir [zengin metin editöründen](../forms/fields/overview.md) gelen, güvensiz her şeyden temizlenmiş HTML. |
| `CodeEntry` | Eş aralıklı (monospace) bir blokta kod. |
| `RepeatableEntry` | Bir yazının yorumları gibi bir liste; her öğe için girdileriyle. |

Bir girdi, bir [form alanı](../forms/fields/overview.md) gibi oluşturulur: `TextEntry::make(Post::title)` modelin bir
sütununu, `TextEntry::computed("user.name", read)` tek bir sütunun tutmadığı bir değeri gösterir;
`TextEntry::keyed("body")` ise bir `RepeatableEntry` içindeki girdiler içindir. `BoolEntry::make`, `bool` ya da
`Option<bool>` tipinde bir sütun alır.

Bir girdinin etiketi anahtarından yapılır: `user.name` "User name" olur. `.label(...)` onun yerine geçer. Anahtardan
yapılan bir etiket, uygulamanız ona bir metin verdiğinde ziyaretçinin dilinde gösterilir: bkz. [Anahtardan yapılan
etiketler](../configuration/localization.md#anahtardan-yaplan-etiketler).
<!-- /rust -->

## Bir kaydın içindeki listeler

Tekrarlanan (repeatable) bir girdi, her öğe için bir kart olmak üzere bir liste gösterir; her öğenin değerleri için
kendi girdileri vardır. Girdilerin anahtarları bir öğenin anahtarlarıdır.

<!-- go -->
Liste, modelin bir slice'ıdır (örneğin bir has-many ilişkisi) ya da bir liste tutan bir JSON sütunudur. Öğeleri,
anahtarları sütunları olan struct'lar ya da map'lerdir.
<!-- /go -->
<!-- rust -->
Liste, nesnelerden oluşan bir JSON dizisidir. `RepeatableEntry::make` böyle bir dizi tutan bir sütunu,
`RepeatableEntry::computed` ise onu oluşturan bir fonksiyonu alır; örneğin bir ilişkiden `serde_json::to_value` ile.
İçindeki girdiler `keyed` ile oluşturulur: öğenin kendi anahtarları altındaki değeri gösterilir.
<!-- /rust -->

## Biçimler ve görünüm

Bir girdi, bir [sütunun](../tables/columns/overview.md) biçimlerine ve görünüm seçeneklerine ve kendine ait birkaç seçeneğe sahiptir.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Date()`, `DateTime()`, `Time()`, `Since()` | Ziyaretçinin dilinde ve saat diliminde bir tarih, tarih ve saat, günün saati ya da "3 hours ago". |
| `Number(decimals)`, `Money(currency)`, `Cents()` | Bir [sütundaki](../tables/columns/text.md#biimler) gibi bir sayı ya da tutar. |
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
| `number(decimals)`, `money(currency)`, `cents()` | Bir [sütundaki](../tables/columns/text.md#biimler) gibi bir sayı ya da tutar. |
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
larakit.TextEntry("user.email").Label("Author's email").Copyable().
	AllowSee(func(ctx context.Context) bool {
		u := auth.User[models.User](ctx)
		return u != nil && u.ID == 1
	})
```

```rust fragment
TextEntry::computed("user.email", |p: &Post| p.user.email.clone())
    .label("Author's email")
    .copyable()
    .allow_see(|request| larakit::user_id(request) == Some("1"))
```
