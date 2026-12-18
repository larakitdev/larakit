---
title: Kayıt oluşturma
description: Bir kaynağın yeni ve var olan kayıtlar için formu ve Delete butonu.
---

# Kayıt oluşturma

## Oluşturma, güncelleme ve silme

Formu olan bir kaynakta kayıt oluşturulabilir ve değiştirilebilir: bir New butonu gelir ve bir satıra tıklamak
kaydın formunu açar. Formu olmayan bir kaynak salt okunurdur. Alanları ve yerleşimi [Formlar](../forms/overview.md) anlatır.

Delete butonu isteğe bağlıdır. Açıldığında her satıra bir Delete, tabloya da toplu bir Delete ekler. İkisi de
silmeden önce sorar.

```go fragment
larakit.For[models.Post]("posts", "Posts").Deletable()
```

```rust fragment
Resource::new("posts", "Posts", Post::query).deletable(Post::delete)
```

<!-- go -->
`Deletable`, kaydın [çoka çok alanlarındaki](../forms/selects/overview.md) bağlantılarını da aynı transaction içinde
siler.
<!-- /go -->
<!-- rust -->
`deletable`, tek bir kaydı silen fonksiyonu alır; örneğin `Post::delete` ya da kaydın
[çoka çok alanlarındaki](../forms/selects/overview.md) bağlantılarını da silen kendi fonksiyonunuz.
<!-- /rust -->

Delete butonunu kendinizinkiyle değiştirmek için `delete` adlı bir aksiyon ekleyin. Larakit o zaman kendisininkini
eklemez. Bkz. [Aksiyonlar](../actions/overview.md).

## Oluşturma ve düzenleme

İki formu da aynı alanlar oluşturur. Yeni bir kaydın formu her alanın varsayılan değeriyle başlar. Var olan bir
kaydın formu ise kaydın değerleriyle başlar.

<!-- go -->
`fill` ikisinde de çalışır. Oluştururken `m` yeni, boş bir modeldir ve Larakit onu `model.Create` ile kaydeder.
Düzenlerken `m` veritabanındaki kayıttır ve Larakit onu `model.Save` ile kaydeder. Bir şeyi yalnızca yeni kayıt için
yapmak istiyorsanız modelin anahtarının hâlâ sıfır olup olmadığına bakın. İkisi de bir veritabanı transaction'ı
içinde, [çoka çok alanların](../forms/selects/relations.md#oka-ok) bağlantılarıyla birlikte çalışır. `fill` `nil` ise
Larakit input'u `m`'ye ikisinde de aynı şekilde kendisi kopyalar: bkz. [Formlar](../forms/overview.md).
<!-- /go -->
<!-- rust -->
`create` ve `update` iki ayrı fonksiyondur, böylece her biri kendi formunun gerektirdiğini yapar. İkisi de bir
veritabanı transaction'ı içinde çalışır: biri başarısız olursa hiçbir şey kaydedilmez. `&Request`'e ihtiyaçları
olduğunda, örneğin kimin giriş yaptığını okumak için, `.form` yerine `.form_with_request` kullanın. Onun `create`
fonksiyonu `(&Request, In)`, `update` fonksiyonu ise `(&Request, M, In)` alır.
<!-- /rust -->

Ziyaretçinin bu formda değiştiremeyeceği bir alan istekten alınmaz. Bu, bu form için gizli ya da devre dışı olan
veya bir kuralın bu ziyaretçiye kapattığı bir alandır (bkz. [yalnızca bir forma ait
alanlar](../forms/conditional-fields.md#yalnzca-bir-forma-ait-alanlar) ve [bazı kişilere özel alanlar](../forms/conditional-fields.md#baz-kiilere-zel-alanlar)). Larakit onun
yerine sunucudaki değeri koyar: düzenlerken kaydın değerini, oluştururken alanın varsayılan değerini. Böylece kodunuz
input'un bütün alanlarını kopyalayabilir ve kimse kendi gönderdiği bir istekle devre dışı bir alanı değiştiremez.
"Durum Published iken devre dışı" gibi başka bir alana bağlı koşullar tarayıcıda çalışır ve burada sayılmaz.

Kimin kayıt oluşturabileceğine ve güncelleyebileceğine <!-- go -->`AllowCreate` ve `AllowUpdate`<!-- /go --><!-- rust -->`allow_create` ve `allow_update`<!-- /rust -->
ile panelin izinleri karar verir. Bkz. [izinler](../users/permissions.md).

## Yalnızca düzenleme

Bazı kayıtlar hep başka bir yerde oluşur, örneğin mağazadan gelen siparişler; ama formları onları yine de değiştirir. <!-- go -->`Creatable(false)`<!-- /go --><!-- rust -->`.creatable(false)`<!-- /rust --> formu düzenleme için tutar ve
oluşturmayı herkesten alır:

```go fragment
larakit.For[models.Order]("orders", "Orders").
	Form(fill, larakit.TextInput("status")).
	Creatable(false)
```

```rust fragment
Resource::new("orders", "Orders", Order::query)
    .form(fields, create, update)
    .creatable(false)
```

Tabloda New butonu olmaz, ekranın [Roller ekranında](../users/roles.md) `orders.create` izni olmaz ve oluşturma
adresleri, yani oluşturma sayfası ve yeni bir kaydın kaydedilmesi, 404 ile cevap verir. Düzenleme eskisi gibi çalışır.
Oluşturulamayan bir kaynakta <!-- go -->`AllowCreate`, `Pages` içinde bir oluşturma sayfası ya da `Importable`<!-- /go --><!-- rust -->`allow_create`, `.pages` içinde bir oluşturma sayfası ya da `.importable`<!-- /rust -->
olamaz: panel başlamaz ve nedenini söyler. Aynısı bir [ilişki yöneticisinin](relation-managers.md) kaynağı için de
geçerlidir. Varsayılan <!-- go -->`Creatable(true)`<!-- /go --><!-- rust -->`.creatable(true)`<!-- /rust -->'dur ve
hiçbir şeyi değiştirmez.

## Oluştur ve yenisini oluştur

Yeni kayıt formunda ikinci bir buton vardır: "Create & create another". Kaydı saklar, formu boşaltır ve imleci ilk
alana koyar; böylece art arda on kayıt ekleyen biri formu on kez açmak zorunda kalmaz. Hiçbir ayar gerektirmez.
