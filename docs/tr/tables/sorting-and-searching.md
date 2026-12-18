---
title: Sıralama ve arama
description: Bir tabloyu sıralayın, içinde arayın ve bir adresten daraltılmış olarak açın.
---

# Sıralama ve arama

İnsanlar bir tabloyu sıralar ve içinde arar; tablonun adresi seçtiklerini tutar, böylece bir bağlantı onu aynı şekilde açabilir.

## Sıralama

Sıralanabilir bir sütunun başlığında bir buton bulunur. Bir tıklama tabloyu o sütuna göre sıralar, ikinci tıklama
sırayı tersine çevirir.

<!-- go -->
`Sortable`, sütunun anahtarına göre sıralar. `user.name` gibi bir anahtar, her adım bir `belongs_to` ilişkisi olduğu
sürece ilişkili değere göre sıralar.

```go fragment
larakit.TextColumn("title").Sortable()
larakit.TextColumn("user.name").Label("Author").Sortable()
```
<!-- /go -->
<!-- rust -->
`sortable` modelin sütununu alır, böylece derleyici sütunun var olduğunu denetler. İlişkili bir değer için
`sortable_by`, geçerli satır için o tek değeri seçen bir sorgu alır.

```rust fragment
TextColumn::make(Post::title).sortable()
TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("Author").sortable_by(|| {
    db::table("users")
        .select([User::name])
        .filter(User::id.eq(Post::user_id))
})
```
<!-- /rust -->

Tablo varsayılan sıralamayla açılır: sıralanabilir bir sütunun anahtarı, azalan sıra için başında `-` ile.
Varsayılan sıralama yoksa kayıtlar anahtarlarının sırasıyla gelir.

```go fragment
DefaultSort("-published_at")
```

```rust fragment
.default_sort("-published_at")
```

Aynı değere sahip kayıtlar sabit bir sırada kalır, böylece hiçbir kayıt iki sayfada birden görünmez.

## Arama

Bir sütun aranabilir olur olmaz tablonun üstünde bir arama kutusu belirir. Arama, aranabilir sütunlardan herhangi
birinde yazılan metni büyük-küçük harf ayırmadan içeren kayıtları bulur.

<!-- go -->
`Searchable` sütunun anahtarında arar; bu anahtar metin tutmalıdır. `user.name` gibi ilişkili değerler `belongs_to`
ilişkileri üzerinden çalışır.

```go fragment
larakit.TextColumn("title").Searchable()
larakit.TextColumn("user.name").Label("Author").Searchable()
```
<!-- /go -->
<!-- rust -->
`searchable` modelin bir metin sütununu alır. `searchable_by` ise kendi koşulunuzu alır; örneğin ilişkili bir satır
üzerindeki bir koşul. `larakit::contains`, bir metin sütununun metni büyük-küçük harf ayırmadan içermesi koşuludur.

```rust fragment
TextColumn::make(Post::title).searchable()
TextColumn::computed("user.name", |p: &Post| p.user.name.clone())
    .label("Author")
    .searchable_by(|text| Post::user.exists_where(contains(User::name, text)))
```

`exists_where`, `laravel::model::Relation` trait'inden, `db::table` ise `laravel::db` modülünden gelir.
<!-- /rust -->

Arama her satırı okur. Çok sayıda kayıtla aramayı nasıl hızlı tutacağınızı [Büyük tablolar](../advanced/large-tables.md)
açıklar. Her ekranın kayıtlarında aynı anda aramak için [genel aramaya](../resources/global-search.md) bakın.

## Adresler

Tablonun durumu adresindedir; bu sayede bir bağlantı tabloyu zaten daraltılmış olarak açabilir:

```text
/admin/posts?tab=published&search=release&sort=-published_at&filter.status=draft&page=2&perPage=50&group=status&groupDir=desc
```

| Parametre | Neyi seçer |
|---|---|
| `search` | Arama kutusundaki metni. |
| `sort` | Sıralanabilir bir sütunun anahtarını; azalan sıra için başında `-` ile. |
| `tab` | Bir sekmenin adını. |
| `page`, `perPage` | Sayfayı ve tablonun sunduğu boyutlardan sayfa boyutunu. |
| `group`, `groupDir` | Bir grubun anahtarını ve `asc` ya da `desc`. |
| `filter.<name>` | Bir filtrenin değerini. Her türün nasıl yazıldığını [Filtreler](filters/overview.md#adresler) gösterir. |

Bir [pano](../widgets/overview.md) üzerindeki bağlantı, adresi panelin yolundan sonrası olarak verir; örneğin
`posts?filter.status=draft`. Bilinmeyen bir sekme, filtre ya da değer reddedilir; sıralanamayan bir sütuna göre
sıralama ise yok sayılır.
