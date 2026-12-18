---
title: Metin sütunları
description: Para, sayı ve tarih biçimleri, değerin çevresindeki metin, ikonlar ve hizalama.
---

# Metin sütunları

Bir metin sütunu değeri metin olarak gösterir. Bu metotlar onu biçimlendirir, çevresine metin ya da ikon koyar.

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
larakit.TextColumn("total").Money("EUR").Cents().End()
```

```rust fragment
TextColumn::make(Order::total).money("EUR").cents().end()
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
larakit.TextColumn("id").Label("ID").Prefix("#").Copyable()
larakit.TextColumn("status").Tooltip("Drafts are only seen in the panel")
```

```rust fragment
TextColumn::make(Post::id).label("ID").prefix("#").copyable()
TextColumn::make(Post::status).tooltip("Drafts are only seen in the panel")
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

Kopyalanabilir bir değere tıklamak onu kopyalar ve kaydı açmaz. İkonları [Navigasyon](../../configuration/navigation.md)
listeler; kullanıcıların gizleyebildiği sütunları da [Tablolar](../overview.md#gizlenebilen-stunlar) anlatır.
