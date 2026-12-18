---
title: Kayıtları görüntüleme
description: Her kayıt için, formunda ya da bir bilgi listesinde, salt okunur bir sayfa.
---

# Kayıtları görüntüleme

Görüntülenebilir (viewable) bir kaynak her satıra bir View butonu verir. Bu buton kaydı salt okunur gösterir: kendi
formunda ya da kaynağın bir [bilgi listesi](../infolists/overview.md) varsa onda. Kaydı değiştirebilenler oradan düzenlemeye
geçebilir. Görüntülenebilir bir kaynağın bir formu ya da bilgi listesi olmalıdır.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Form(fill, larakit.TextInput("title")).
	Viewable()
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .form(fields, create, update)
    .viewable()
```

Kaydın adresi o zaman `/admin/posts/7` olur ve bir satıra tıklamak kaydı orada açar. Kayıt, formların açıldığı yerde
açılır: bir dialog içinde, bir drawer içinde ya da kendi sayfasında. Bunu nasıl seçeceğinizi
[Temalar ve layout](../styling/themes-and-layout.md), bir satıra tıklamanın neyi açtığını da
[Kayıtları listeleme](listing-records.md#bir-kayd-amak) gösterir.

## Bir kaydın sayfaları

Bir kaydın kendi sayfaları olabilir; örneğin `/admin/orders/7/history` gibi adreslerde bir siparişin geçmişi. Bu
sayfalar o tek kayıt için bir başlık, butonlar ve widget'lar gösterir; her satırın ⋮ menüsü onlara bağlantı verir.
Nasıl yapılacağını [Bir kaynağın kendi sayfaları](pages.md#bir-kaydn-sayfalar) gösterir.
