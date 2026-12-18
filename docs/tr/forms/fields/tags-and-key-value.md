---
title: Etiketler ve anahtar-değer çiftleri
description: Bir kelime listesi ve değerleriyle bir anahtar listesi.
---

# Etiketler ve anahtar-değer çiftleri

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
larakit.TagsInput("keywords").Separator(",").Suggestions("news", "guide").MaxItems(8),
```

```rust fragment
TagsInput::make(Article::keywords)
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
larakit.KeyValue("options").KeyLabel("Option").ValueLabel("Value").AddLabel("Add option"),
```

```rust fragment
KeyValue::make(Post::options)
    .key_label("Option")
    .value_label("Value")
    .add_label("Add option"),
```
