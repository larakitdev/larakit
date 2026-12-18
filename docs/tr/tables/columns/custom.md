---
title: Özel sütunlar
description: Kendi React bileşeninizin çizdiği hücreler ve plugin'lerin getirdiği sütunlar.
---

# Özel sütunlar

Bir sütunu kendi uygulamanızın bir bileşeni ya da bir plugin'in getirdiği bir bileşen çizebilir.

## Kendi hücreleriniz

Bir sütunun hücrelerini uygulamanızın bir React bileşeni çizebilir. Bileşeni sütunda adlandırın ve ona `data` olarak
alacağı ayarlar verin:

```go fragment
larakit.TextColumn("title").Component("posts/Title").Props(map[string]any{"max": 40})
```

```rust fragment
TextColumn::make(Post::title).component("posts/Title")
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
[Layout parçaları](../../styling/layout-parts.md) gösterir. `npx larakit doctor`, bir sütunun andığı her bileşenin var olduğunu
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
[Plugin'ler](../../plugins/using.md) gösterir.
