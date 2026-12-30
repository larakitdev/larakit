---
title: İlişkiler
description: Belongs-to ve many-to-many ilişkileri için select'ler ve select'ten yeni bir seçenek oluşturma.
---

# İlişkiler

Bir select ilişkili kayıtları seçebilir ve insanların yenisini oluşturmasına izin verebilir.

## Belongs to

<!-- go -->
`SelectFrom`, başka bir modelin bir kaydını seçer; örneğin bir yazının yazarını. Tip parametresi diğer modeldir,
`"name"` kullanıcının okuduğu ve aradığı sütundur, son argüman da kayıtları daraltır; hepsi için `nil` verin. Değer
kaydın anahtarıdır.
<!-- /go -->
<!-- rust -->
`SelectFrom`, başka bir modelin bir kaydını seçer; örneğin bir yazının yazarını. Sütundan sonra başlanacak sorgu gelir,
örneğin `User::query`; ardından gelen kullanıcının okuduğu ve aradığı sütundur, örneğin `User::name`. Değer kaydın
anahtarıdır.
<!-- /rust -->

Select, sütuna göre sıralanmış 50 kaydı bir arada gösterir ve kullanıcı yazdıkça sunucuya yeniden sorar. Bir kaydın
formu açıldığında select, kaydın zaten sahip olduğu anahtarların etiketlerini ister; böylece `7` değil "Ada Lovelace"
gösterir.

Hangi kayıtların seçilebileceğine sorgu karar verir; yazılar ekranında kategori için `notArchived`'in yaptığı gibi.
Sorgu her istekte çalışır, bu yüzden kimin sorduğuna bağlı olabilir. Sunucu yalnızca bu sorgunun bir kaydını ya da
zaten kayıtlı olanı kabul eder.

<!-- go -->
Sütun, ilişkilerinden birinin değil, diğer modelin kendisinin bir metin sütunu olmalıdır. Larakit bunu panel
başlarken kontrol eder.
<!-- /go -->

## Çoka çok

<!-- go -->
`SelectMany`, çoka çok bir ilişkinin kayıtlarını seçer; örneğin bir yazının etiketlerini. Anahtarı ilişkinin adıdır,
yani `model:"belongs_to_many"` tag'i olan bir alan; değeri de bağlı kayıtların anahtarlarından oluşan listedir. Input
bu anahtarları tutar, `fill` de onları `larakit.Related` ile modellere çevirir. Ardından Larakit yazıyı, yazının
kendisiyle aynı transaction içinde, tam olarak bu etiketlere bağlar.
<!-- /go -->
<!-- rust -->
`SelectMany`, çoka çok bir ilişkinin kayıtlarını seçer; örneğin bir yazının etiketlerini. Değeri bağlı kayıtların
anahtarlarından oluşan listedir. Bir ilişki sütun olmadığı için yalnızca `computed` vardır ve closure'ı bu anahtarları
verir. Kaynağın sorgusu ilişkiyi `Post::query().with(Post::tags)` ile yüklemelidir. `create` ve `update`
fonksiyonlarınız yazıyı `sync` ile tam olarak seçilen etiketlere bağlar. İkisi de bir transaction içinde çalışır;
böylece yazı ve bağlantıları birlikte kaydedilir.
<!-- /rust -->

Kısa bir liste için kayıtları select yerine checkbox olarak gösterin:

```go fragment
larakit.SelectMany[models.Tag]("tags", "", "name", nil).AsCheckboxes(),
```

```rust fragment
SelectMany::computed("tags", Tag::query, Tag::name, |p: &Post| {
    p.tags.iter().map(|t| t.id).collect()
})
.as_checkboxes(),
```

Bir kayıt silindiğinde bağlantıları da gitmelidir.
<!-- go -->
Hazır [silme aksiyonu](../../actions/overview.md#silme), her `SelectMany` alanının bağlantılarını aynı transaction içinde
kendiliğinden kaldırır.
<!-- /go -->
<!-- rust -->
Bu yüzden yazılar ekranı `deletable`'a kendi fonksiyonunu, yazıyı silmeden önce etiketlerini boşaltan `remove_post`'u
verir. Bkz. [silme aksiyonu](../../actions/overview.md#silme).
<!-- /rust -->

## Yeni bir seçenek oluşturma

Sunucuya soran ve <!-- go -->`SelectFrom`, `SelectMany` ya da `SelectSearch`<!-- /go --><!-- rust -->`SelectFrom`, `SelectMany` ya da `SelectSearch`<!-- /rust --> ile yapılan bir select,
yazılar ekranındaki etiketlerde olduğu gibi, henüz olmayan bir seçeneğin eklenmesine izin verebilir. Select, yazılan
metinle birlikte "New" önerir. Bu, doldurulan formun üstünde, ilk alanı zaten doldurulmuş küçük bir form açar.
Kaydedildiğinde yeni seçenek seçilir ve formda başka hiçbir şey değişmez.

<!-- go -->
`Creating`, yeni seçeneği kaydeden fonksiyonu ve küçük formun alanlarını alır. Girdisi kendi kurallarıyla, burada
`models.TagInput` ile doğrulanır ve fonksiyon yeni seçeneği bir `Choice` olarak geri verir.
<!-- /go -->
<!-- rust -->
`creating`, küçük formun alanlarını ve yeni seçeneği kaydeden fonksiyonu alır. Girdisi kendi kurallarıyla, burada
`TagInput` ile doğrulanır ve fonksiyon yeni seçeneği bir `Choice` olarak geri verir. Henüz bir kayıt olmadığı için
alanlar `keyed` ile oluşturulur.
<!-- /rust -->

Seçeneklerin tablosundaki benzersiz bir indekste zaten bulunan bir değer, örneğin aynı ada sahip ikinci bir etiket,
bunun için bir kural yazılmamış olsa da kendi alanının altında "Bu değer zaten kullanılıyor." mesajıyla reddedilir.
Alanın anahtarı sütunun adı olmalıdır. Küçük formda o indeksin hiçbir alanı yoksa mesaj alanların üstünde çıkar.
`SelectFrom` ve `SelectMany` tabloyu modellerinden bilir. `SelectSearch` bilemez: seçenekleri herhangi bir yerden
gelebilir. Bu yüzden orada zaten kullanılan bir değer, küçük formun kuralları kontrol etmedikçe bir sunucu hatasıdır.

Varsayılan olarak formu doldurabilen herkes seçenek ekleyebilir. Kimin ekleyebileceğine, örneğin yalnızca
editörlerin, <!-- go -->`AllowCreating`<!-- /go --><!-- rust -->`allow_creating`<!-- /rust -->
karar verir. Onu select'in diğer seçeneklerinden sonra ekleyin:

```go fragment
.AllowCreating(isEditor)
```

```rust fragment
.allow_creating(is_editor)
```

<!-- go -->
Burada `isEditor` sizin bir fonksiyonunuzdur: `func(ctx context.Context) bool`.
<!-- /go -->
<!-- rust -->
Burada `is_editor` sizin bir fonksiyonunuzdur: `fn(&Request) -> bool`.
<!-- /rust -->

Küçük formun alanları her zaman gösterilir: gizlenemez, devre dışı bırakılamaz, bazı kişilerle sınırlanamaz ve
sunucuya soran bir select olamaz. Kendi listesi olan bir select seçenek ekleyemez. Bir repeater'ın satırındaki select
de seçenek ekleyebilir: bkz. [bir satırdaki select'ler](../fields/repeater.md#bir-satrdaki-selectler).
