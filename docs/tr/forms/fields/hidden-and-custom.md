---
title: Gizli ve özel alanlar
description: Formun göstermeden gönderdiği bir değer ve bir plugin'in bileşeninin çizdiği bir alan.
---

# Gizli ve özel alanlar

## Gizli alan

Gizli alan, bir kaydın nereden geldiği gibi kimsenin görmediği bir değer gönderir. Ziyaretçi onu tarayıcının
araçlarıyla yine de değiştirebilir, bu yüzden kurallarınız onu diğer her değer gibi kontrol etmelidir. Kimsenin
değiştiremeyeceği bir değeri korumak için bunun yerine alanı o form için gizleyin ya da devre dışı bırakın (bkz.
[yalnızca bir forma ait alanlar](../conditional-fields.md#yalnzca-bir-forma-ait-alanlar)): o zaman değeri sunucu korur.

```go fragment
larakit.HiddenField("source").Default("admin"),
```

```rust fragment
HiddenField::make(Lead::source).default_value("admin"),
```

## Özel alan

Özel alan, bir değeri bir plugin'in getirdiği bir bileşenle düzenler; örneğin bir sıra yıldız. `kind`, plugin'in adı
ve bileşenin adıdır: `plugin/name`. Bileşenin ayarları props'una gider.

```go fragment
larakit.CustomField("stars/stars", "rating").Props(map[string]any{"max": 5}),
```

```rust fragment
CustomField::make("stars/stars", Post::rating)
    .props(serde_json::json!({ "max": 5 })),
```

Kurulu hiçbir plugin'de o alan yoksa panel başlamayı reddeder. Bkz. [plugin'ler](../../plugins/using.md).

Herhangi türden bir alanı bunun yerine uygulamanızın bir React bileşeniyle çizmek için ona kendi bileşenini verin.
Bkz. [layout parçaları](../../styling/layout-parts.md).
