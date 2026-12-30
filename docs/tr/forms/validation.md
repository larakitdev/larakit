---
title: Doğrulama
description: Sunucunun doğrulama hatalarının formun her alanına nasıl ulaştığı.
---

# Doğrulama

Sunucu her formu sizin kurallarınızla doğrular. Kurallar girdiyi reddederse, Laravel'in yaptığı gibi her alanın
hatalarıyla yanıt verir ve form her hatayı kendi alanının altında gösterir. Hiçbir şey kaydedilmez, yazılanlardan da
hiçbir şey kaybolmaz. Alan açık olmayan bir sekmede ya da adımdaysa o sekme kendiliğinden açılır. Formda alanı
olmayan bir değerin hatası, örneğin yalnızca kurallarınızın kontrol ettiği bir anahtarın hatası, alanların üstünde
gösterilir; böylece hiçbir hata kaybolmaz.

Bir liste içindeki alanın hatalarının anahtarı bir yoldur; örneğin bir [repeater](fields/repeater.md)'ın ikinci
satırındaki SKU için `items.1.sku`. Form böyle bir hatayı o satırın o alanının altında gösterir. Mesaj alanı yoluyla
değil etiketiyle anar: "The SKU field is required."

Kaydın tablosundaki benzersiz bir indekste zaten bulunan bir değer, örneğin aynı SKU'ya sahip ikinci bir ürün, kendi
alanının altında "Bu değer zaten kullanılıyor." mesajıyla reddedilir; bunun için bir kural yazılmamış olsa da, iki
kişi aynı değeri aynı anda kaydetse de. Alan anahtarıyla bulunur; anahtar sütunun adı olmalıdır. Form o indeksin
hiçbir alanını göstermiyorsa mesaj alanların üstünde çıkar. Birden çok sütunlu bir indeks, sütunlarının her birinin
alanını işaretler. Tabloda düzenlenen bir hücre ve CSV içe aktarmanın bir satırı da aynı mesajı verir;
[yeni bir seçeneğin](selects/relations.md#yeni-bir-seenek-oluturma) küçük formu da seçeneğin tablosu için aynısını yapar.

Bir select'in, radio'nun, toggle butonlarının ya da checkbox listesinin değeri, bunun için bir kural yazılmamış olsa da,
seçeneklerinden biri olmalıdır. Başka bir değer alanının altında "Bu seçeneklerden biri değil." mesajıyla reddedilir.
Bkz. [Select'ler ve ilişkiler](selects/overview.md#yalnzca-seenekler-kabul-edilir).

NUL karakterleri, kurallarınız görmeden önce formun ve aramanın metinlerinden çıkarılır; hiçbir metnin buna ihtiyacı
yoktur ve PostgreSQL onu reddeder.

<!-- go -->
`fill` başarısız olamaz, bu yüzden her kontrol `Rules` içine aittir. Bir kural girdinin başka bir değerine bağlı
olabilir; örneğin bir yazı yayımlandığında zorunlu hale gelen bir tarih:

```go fragment
rule.Field(&f.PublishedAt, rule.When(f.Status == "published", rule.Required)),
```
<!-- /go -->
<!-- rust -->
Bir kural girdinin başka bir değerine bağlı olabilir; örneğin bir yazı yayımlandığında zorunlu hale gelen bir tarih:

```rust fragment
#[validate(required_if(status, "published"))]
pub published_at: Option<Timestamp>,
```

`create` ve `update` de girdiyi, `laravel::validation::InvalidInput` ile oluşturulan kendi hatalarıyla
reddedebilir. Form bunu alanın altında gösterir:

```rust fragment
async fn create_post(input: PostInput) -> laravel::Result<Post> {
    if input.title.contains("TODO") {
        return Err(InvalidInput::new()
            .with("title", "Finish the title first.")
            .into());
    }
    // ...
}
```
<!-- /rust -->
