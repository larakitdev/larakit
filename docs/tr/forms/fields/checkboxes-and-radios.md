---
title: Checkbox'lar, toggle'lar ve radio'lar
description: Evet ya da hayır, birkaç seçenekten biri ya da birkaçı.
---

# Checkbox'lar, toggle'lar ve radio'lar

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
larakit.Toggle("featured").OnColor("success").Helper("Shown first on the home page."),
```

```rust fragment
Toggle::make(Post::featured)
    .on_color("success")
    .helper("Shown first on the home page."),
```

## Radio, toggle butonları ve checkbox listesi

Bunlar bütün seçeneklerini aynı anda gösterir, bu yüzden kısa bir listeye uyarlar. Seçeneklerini bir select gibi
alırlar: metin olarak ya da etiketli ve açıklamalı seçimler olarak. Bkz. [select'ler ve
ilişkiler](../selects/overview.md#seimler).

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
| `AnyValue()` | Seçeneklerden biri olmayan bir değeri de kaydeder. O zaman değeri kurallarınız kontrol etmelidir. |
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
| `any_value()` | Seçeneklerden biri olmayan bir değeri de kaydeder. O zaman değeri kurallarınız kontrol etmelidir. |
<!-- /rust -->

Bir checkbox listesinin seçimleri gruplara ayrılmışsa liste her grubu kendi kutusunda gösterir; kutuda bütün grubu
işaretleyen bir checkbox ve gruptan kaçının işaretli olduğu bulunur. Bu durumda sütunlar grupları dağıtır.

```go fragment
larakit.ToggleButtons("status").Choices(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
).Grouped().Colors(map[string]string{"draft": "warning", "published": "success"}),
larakit.Radio("approved").Boolean("Yes", "No").Inline(),
larakit.CheckboxList("days").Choices(
	larakit.Choice{Value: "mon", Label: "Mon"},
	larakit.Choice{Value: "tue", Label: "Tue"},
	larakit.Choice{Value: "wed", Label: "Wed"},
	larakit.Choice{Value: "thu", Label: "Thu"},
	larakit.Choice{Value: "fri", Label: "Fri"},
).Columns(3).SelectAll(),
```

```rust fragment
ToggleButtons::make(Post::status)
    .choices([
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ])
    .grouped()
    .colors([("draft", "warning"), ("published", "success")]),
Radio::make(Comment::approved)
    .yes_no("Yes", "No")
    .inline(),
CheckboxList::make(Shift::days)
    .choices([
        Choice::new("mon", "Mon"),
        Choice::new("tue", "Tue"),
        Choice::new("wed", "Wed"),
        Choice::new("thu", "Thu"),
        Choice::new("fri", "Fri"),
    ])
    .columns(3)
    .select_all(),
```

Çoka çok bir ilişkinin kayıtlarını checkbox olarak göstermek için [çoka
çok](../selects/relations.md#oka-ok) bölümüne bakın.
