---
title: Badge sütunları
description: Her değer için renk ve etiketiyle bir badge.
---

# Badge sütunları

Bir badge sütununun renkleri her değere bir ton verir: `gray`, `primary`, `info`, `success`, `warning`, `danger`,
`indigo`, `purple`, `rose`, `orange`, `teal` ya da `cyan`. Etiketleri ise her değer için gösterilecek metni
belirler. Rengi olmayan bir değer düz badge görünümünü korur, etiketi olmayan bir değer de kendisini gösterir.

```go fragment
larakit.TextColumn("status").Badge().
	Colors(map[string]string{"new": "info", "paid": "success", "cancelled": "danger"}).
	Labels(map[string]string{"new": "New", "paid": "Paid", "cancelled": "Cancelled"})
```

```rust fragment
TextColumn::make(Order::status)
    .badge()
    .colors([("new", "info"), ("paid", "success"), ("cancelled", "danger")])
    .labels([("new", "New"), ("paid", "Paid"), ("cancelled", "Cancelled")])
```

Formda ya da bir filtrede aynı anahtarla bir select varsa badge onun seçeneklerinin etiketlerini zaten gösterir; bu
yüzden çoğu zaman etikete gerek kalmaz. Renkler ve etiketler yalnızca badge'lerde vardır.
