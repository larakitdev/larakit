---
title: Koşullu alanlar
description: Başka bir alanın değerine göre görünen, gizlenen, zorunlu ya da devre dışı olan alanlar; ya da yalnızca bazı formlar ve kişiler için olanlar.
---

# Koşullu alanlar

Bir alan, formun başka bir alanı belli bir değerdeyken görünebilir, gizlenebilir, zorunlu ya da devre dışı hale
gelebilir. Bu koşullar kullanıcı yazarken tarayıcıda çalışır.

```go fragment
larakit.Select("status").Choices(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
),
larakit.DateTimePicker("published_at").
	VisibleWhen("status", "published").
	RequiredWhen("status", "published"),
larakit.Textarea("body").DisabledWhen("status", "published"),
```

```rust fragment
Select::make(Post::status).choices([
    Choice::new("draft", "Draft"),
    Choice::new("published", "Published"),
]),
DateTimePicker::make(Post::published_at)
    .visible_when("status", "published")
    .required_when("status", "published"),
Textarea::make(Post::body).disabled_when("status", "published"),
```

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `VisibleWhen(field, values...)` | Alanı yalnızca diğer alan değerlerden birine sahipken gösterir. |
| `HiddenWhen(field, values...)` | Diğer alan değerlerden birine sahipken alanı gizler. |
| `RequiredWhen(field, values...)` | Diğer alan değerlerden birine sahipken alanı zorunlu olarak işaretler. |
| `DisabledWhen(field, values...)` | Diğer alan değerlerden birine sahipken alanın değiştirilmesini engeller. |

Herhangi biriyle eşleşmesi için birkaç değer verin: `VisibleWhen("status", "draft", "review")`. Değer verilmezse
koşul, diğer alanın herhangi bir değeri olup olmadığına bakar: `VisibleWhen("title")`.
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `visible_when(field, values)` | Alanı yalnızca diğer alan değerlerden birine sahipken gösterir. |
| `hidden_when(field, values)` | Diğer alan değerlerden birine sahipken alanı gizler. |
| `required_when(field, values)` | Diğer alan değerlerden birine sahipken alanı zorunlu olarak işaretler. |
| `disabled_when(field, values)` | Diğer alan değerlerden birine sahipken alanın değiştirilmesini engeller. |

Herhangi biriyle eşleşmesi için birkaç değer verin: `visible_when("status", ["draft", "review"])`. `FILLED` ile koşul,
diğer alanın herhangi bir değeri olup olmadığına bakar: `visible_when("title", FILLED)`.
<!-- /rust -->

Değerler, formun tuttuğu haliyle metindir: bir toggle ya da checkbox `"true"` veya `"false"` olur. Birkaç koşulu olan
bir alan için hepsinin doğru olması gerekir. Diğer alan aynı formun bir alanı olmalıdır, yoksa panel başlamayı
reddeder.

Bu koşullar formu dolduran kişiye yardım eder. Kural ya da izin değildirler: gizli bir alan yine de değerini
gönderir, tarayıcı dışından gelen bir istek de onları yok sayar. Aynı şeyi, [doğrulama
hatalarında](validation.md) olduğu gibi, kurallarınızda da kontrol edin.

## Yalnızca bir forma ait alanlar

Bu seçenekler başka bir alana değil, forma bağlıdır. Sunucu bunları uygular: gizli ya da devre dışı bir alan, istek
ne gönderirse göndersin değerini korur.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `HiddenOn(forms...)` | Alanı `larakit.Create`, `larakit.Edit` ya da ikisinin formundan çıkarır. |
| `VisibleOn(forms...)` | Alanı diğer bütün formlardan çıkarır. |
| `Hidden()` | Alanı iki formdan da çıkarır. |
| `DisabledOn(forms...)` | Alanı bu formlarda gösterir ama kimse değiştiremez. |
| `Disabled()` | Alanı iki formda da gösterir ama kimse değiştiremez. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `hidden_on(forms)` | Alanı `CREATE`, `EDIT` ya da ikisinin formundan çıkarır. |
| `visible_on(forms)` | Alanı diğer bütün formlardan çıkarır. |
| `hidden()` | Alanı iki formdan da çıkarır. |
| `disabled_on(forms)` | Alanı bu formlarda gösterir ama kimse değiştiremez. |
| `disabled()` | Alanı iki formda da gösterir ama kimse değiştiremez. |
<!-- /rust -->

Yazı oluşturulurken bir kez seçilen ve bir daha değişmeyen bir yazar:

```go fragment
larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).DisabledOn(larakit.Edit),
```

```rust fragment
SelectFrom::make(Post::user_id, User::query, User::name).label("Author").disabled_on(EDIT),
```

## Bazı kişilere özel alanlar

<!-- go -->
`AllowSee` ve `AllowChange` her istek için ayrı karar verir. `AllowSee`'nin reddettiği bir ziyaretçi alanı almaz,
değerini okuyamaz ve değiştiremez. `AllowChange`'in reddettiği bir ziyaretçi alanı devre dışı görür ve sunucu
değerini korur.

```go fragment
larakit.Toggle("featured").AllowChange(isEditor),
```

Burada `isEditor` sizin bir fonksiyonunuzdur: `func(ctx context.Context) bool`.
<!-- /go -->
<!-- rust -->
`allow_see` ve `allow_change` her istek için ayrı karar verir. `allow_see`'nin reddettiği bir ziyaretçi alanı almaz,
değerini okuyamaz ve değiştiremez. `allow_change`'in reddettiği bir ziyaretçi alanı devre dışı görür ve sunucu
değerini korur.

```rust fragment
Toggle::make(Post::featured).allow_change(is_editor),
```

Burada `is_editor` sizin bir fonksiyonunuzdur: `fn(&Request) -> bool`.
<!-- /rust -->
