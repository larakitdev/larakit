---
title: Formlar
description: Kayıtları, girdisi sunucuda doğrulanan ve bölümler, sekmeler ve ızgaralarla düzenlenen bir formla oluşturun ve düzenleyin.
---

# Formlar

Form, bir ekranın kayıtlarını oluşturur ve düzenler. Bir ekrana form verdiğinizde listesine bir New butonu, her
satırına da bir Edit butonu gelir. Sunucu, yazılanları sizin doğrulama kurallarınızla kontrol eder, hataları
alanların altında gösterir ve kaydı saklar.

<img alt="Demo mağazanın bölümleri, bir toggle'ı ve dosya bırakma alanı olan bir düzenleme formu" src="../../images/form.png">

Bütün alan türleri [alanlar](fields.md) sayfasında. Select'lerin [kendi sayfası](selects-and-relations.md) var,
[dosya yüklemelerinin](uploads.md) de öyle.

## Bir form

Bir formun iki parçası vardır: kullanıcıların gördüğü alanlar ve doğrulama kurallarınızı taşıyan bir input tipi.
Aşağıda blog yazılarının bütün ekranı var, üç bölümlü bir formla birlikte:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts, blog yazılarının ekranıdır; yazmak ve düzenlemek için bir formu vardır.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
		).
		Form(fillPost,
			larakit.Section("Post",
				larakit.TextInput("title", "Title").Required().MaxLength(120),
				larakit.TextInput("slug", "Slug").Helper("The end of the post's address."),
				larakit.Textarea("body", "Body").Rows(10),
			),
			larakit.Section("Publishing",
				larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
				larakit.DateTimePicker("published_at", "Published at").VisibleWhen("status", "published"),
				larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
				larakit.SelectFrom[models.Category]("category_id", "Category", "name", nil).Clearable(),
				larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil),
				larakit.Toggle("featured", "Featured"),
			).Columns(2),
			larakit.Section("Cover",
				larakit.FileUpload("cover", "Cover").Image().MaxSize(2048),
			).Collapsed(),
		)
}

// fillPost, doğrulanmış girdiyi yazıya kopyalar: yeni bir yazıya ya da düzenlenen yazıya.
func fillPost(in models.PostInput, p *models.Post) {
	p.Title, p.Slug, p.Body = in.Title, in.Slug, in.Body
	p.Status, p.PublishedAt = in.Status, in.PublishedAt
	p.UserID, p.CategoryID = in.UserID, in.CategoryID
	p.Featured, p.Cover = in.Featured, in.Cover
	p.Tags = larakit.Related[models.Tag](in.Tags)
}
```

```rust
// src/admin/posts.rs
use larakit::{
    Resource, badge, date_time_picker, file_upload, items, section, select, select_from,
    select_many, text, text_input, textarea, toggle,
};
use laravel::model::{create, update};

use crate::models::{Category, Post, PostInput, Tag, User};

/// Blog yazılarının ekranı; yazmak ve düzenlemek için bir formu vardır.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::tags))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
        ])
        .form(
            items![
                section(
                    "Post",
                    items![
                        text_input("title", "Title", |p: &Post| p.title.clone())
                            .required()
                            .max_length(120),
                        text_input("slug", "Slug", |p: &Post| p.slug.clone())
                            .helper("The end of the post's address."),
                        textarea("body", "Body", |p: &Post| p.body.clone()).rows(10),
                    ],
                ),
                section(
                    "Publishing",
                    items![
                        select("status", "Status", &["draft", "published"], |p: &Post| {
                            p.status.clone()
                        })
                        .default_value("draft")
                        .required(),
                        date_time_picker("published_at", "Published at", |p: &Post| {
                            p.published_at.as_ref().map(|t| t.to_string())
                        })
                        .visible_when("status", "published"),
                        select_from("user_id", "Author", User::query, User::name, |p: &Post| {
                            p.user_id
                        })
                        .required(),
                        select_from(
                            "category_id",
                            "Category",
                            Category::query,
                            Category::name,
                            |p: &Post| p.category_id,
                        )
                        .clearable(),
                        select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
                            p.tags.iter().map(|t| t.id).collect()
                        }),
                        toggle("featured", "Featured", |p: &Post| p.featured),
                    ],
                )
                .columns(2),
                section(
                    "Cover",
                    [file_upload("cover", "Cover", |p: &Post| p.cover.clone())
                        .image()
                        .max_size(2048)],
                )
                .collapsed(),
            ],
            create_post,
            update_post,
        )
}

/// Doğrulanmış girdiden yeni bir yazı oluşturur.
async fn create_post(input: PostInput) -> laravel::Result<Post> {
    let post = create!(Post {
        title: input.title,
        slug: input.slug,
        body: input.body,
        status: input.status,
        published_at: input.published_at,
        user_id: input.user_id,
        category_id: input.category_id,
        featured: input.featured,
        cover: input.cover,
    })
    .await?;
    post.tags().sync(input.tags).await?;
    Ok(post)
}

/// Düzenlenen yazıyı değiştirir.
async fn update_post(mut post: Post, input: PostInput) -> laravel::Result<Post> {
    update!(post {
        title: input.title,
        slug: input.slug,
        body: input.body,
        status: input.status,
        published_at: input.published_at,
        user_id: input.user_id,
        category_id: input.category_id,
        featured: input.featured,
        cover: input.cover,
    })
    .await?;
    post.tags().sync(input.tags).await?;
    Ok(post)
}
```

<!-- go -->
`PostInput`, `app/models` içindeki input struct'ıdır ve [Laravel Go](https://laravel.com/go)'nun her yerinde olduğu
gibi bir `Rules()` metodu vardır. `Form` bir `fill` fonksiyonu ve alanları alır. Larakit girdiyi doğrular, `fill`
onu modele kopyalar ve Larakit modeli kaydeder.
<!-- /go -->
<!-- rust -->
`PostInput`, `crate::models` içinde `#[validate]` kuralları olan bir `#[laravel::input]` struct'ıdır. `.form`
alanları, bir `create` fonksiyonunu ve bir `update` fonksiyonunu alır. Larakit girdiyi doğrular; ardından `create`
ondan kaydı oluşturur ya da `update` düzenlenen kaydı değiştirir. Her alan değerini modelden bir closure ile okur.
<!-- /rust -->

Tarayıcıda `/admin/posts` adresini açın. Listede bir New butonu, her satırda da bir Edit butonu vardır. New, bir
dialog içinde boş bir form açar; Draft baştan seçilidir. Edit aynı formu yazının değerleriyle açar. Kapak bölümü biri
açana kadar kapalı durur, tarih alanı da ancak durum Published olduğunda görünür.

Bir alanın anahtarı, formun gönderdiği JSON'daki değerin adıdır; bu yüzden input'taki bir alanla eşleşir.
<!-- go -->
Aynı zamanda modelin bir sütunu da olmalıdır, çünkü Larakit alanın değerini oradan okur: `"user_id"`, `UserID`'yi
okur. İstisnalar hiç okunmayan [parola](fields.md#parolalar) alanı ve anahtarı bir ilişki olan
[çoka çok select](selects-and-relations.md#oka-ok)'tir.
<!-- /go -->
<!-- rust -->
Değeri closure okuduğu için anahtarın bir sütun olması gerekmez.
<!-- /rust -->

Bir alanın "zorunlu", en fazla uzunluk ya da en küçük değer gibi seçenekleri yalnızca tarayıcıda işe yarar. Alanı
işaretler ve form gönderilmeden önce bariz hataları yakalarlar, ama herkes tarayıcı olmadan da istek gönderebilir.
Neyin geçerli olduğuna sizin kurallarınız karar verir.

Formu olmayan bir ekran salt okunurdur: New ve Edit butonları yoktur.

## Oluşturma ve düzenleme

İki formu da aynı alanlar oluşturur. Yeni bir kaydın formu her alanın varsayılan değeriyle başlar. Var olan bir
kaydın formu ise kaydın değerleriyle başlar.

<!-- go -->
`fill` ikisinde de çalışır. Oluştururken `m` yeni, boş bir modeldir ve Larakit onu `model.Create` ile kaydeder.
Düzenlerken `m` veritabanındaki kayıttır ve Larakit onu `model.Save` ile kaydeder. Bir şeyi yalnızca yeni kayıt için
yapmak istiyorsanız modelin anahtarının hâlâ sıfır olup olmadığına bakın. İkisi de bir veritabanı transaction'ı
içinde, [çoka çok alanların](selects-and-relations.md#oka-ok) bağlantılarıyla birlikte çalışır.
<!-- /go -->
<!-- rust -->
`create` ve `update` iki ayrı fonksiyondur, böylece her biri kendi formunun gerektirdiğini yapar. İkisi de bir
veritabanı transaction'ı içinde çalışır: biri başarısız olursa hiçbir şey kaydedilmez. `&Request`'e ihtiyaçları
olduğunda, örneğin kimin giriş yaptığını okumak için, `.form` yerine `.form_with_request` kullanın. Onun `create`
fonksiyonu `(&Request, In)`, `update` fonksiyonu ise `(&Request, M, In)` alır.
<!-- /rust -->

Ziyaretçinin bu formda değiştiremeyeceği bir alan istekten alınmaz. Bu, bu form için gizli ya da devre dışı olan
veya bir kuralın bu ziyaretçiye kapattığı bir alandır (bkz. [yalnızca bir forma ait
alanlar](#yalnzca-bir-forma-ait-alanlar) ve [bazı kişilere özel alanlar](#baz-kiilere-zel-alanlar)). Larakit onun
yerine sunucudaki değeri koyar: düzenlerken kaydın değerini, oluştururken alanın varsayılan değerini. Böylece kodunuz
input'un bütün alanlarını kopyalayabilir ve kimse kendi gönderdiği bir istekle devre dışı bir alanı değiştiremez.
"Durum Published iken devre dışı" gibi başka bir alana bağlı koşullar tarayıcıda çalışır ve burada sayılmaz.

Kimin kayıt oluşturabileceğine ve güncelleyebileceğine <!-- go -->`AllowCreate` ve `AllowUpdate`<!-- /go --><!-- rust -->`allow_create` ve `allow_update`<!-- /rust -->
ile panelin izinleri karar verir. Bkz. [izinler](../permissions.md).

## Formların açıldığı yer

Her formun kendine ait bir adresi vardır. Yazılar ekranı için:

| Adres | Ne gösterir |
| --- | --- |
| `/admin/posts/create` | Yeni bir yazının formu. |
| `/admin/posts/7/edit` | 7 numaralı yazının formu. |
| `/admin/posts/7` | 7 numaralı yazının görünümü; ekranın görünümü yoksa formu. |

New ve Edit butonları bu adreslere gider. Bu sayede tarayıcının Geri butonu formu kapatır, bir adres paylaşılabilir
ya da yeni bir sekmede açılabilir. Formun nerede çizileceği bütün panelin bir ayarıdır:

| Ayar | Form nerede açılır |
| --- | --- |
| `dialog` | Sayfanın ortasında, listenin üzerinde bir dialog içinde. Varsayılan budur. |
| `drawer` | Sayfanın kenarında, listenin üzerinde bir çekmece içinde. |
| `page` | Listenin yerine, kendine ait bir sayfada. |

<!-- go -->
Bunu panelde, `admin/admin.go` içinde `Layout` ile ayarlayın:

```go fragment
Layout: larakit.Layout{Form: "drawer"},
```
<!-- /go -->
<!-- rust -->
Bunu panelde, `src/admin.rs` içinde `.layout` ile ayarlayın:

```rust fragment
.layout(Layout {
    form: "drawer".into(),
    ..Layout::default()
})
```
<!-- /rust -->

Diğer layout ayarları için [temalar ve layout](../panel/themes-and-layout.md#formlar-nerede-alr) sayfasına bakın. Bir
[ilişki yöneticisinin](relation-managers.md) formları, kaydın sayfasına ait oldukları için her zaman bir dialog içinde
açılır.

Biri içinde değişiklik olan bir formu kapatırsa panel, değişiklikleri atmadan önce sorar. Form kendine ait bir
sayfaysa tarayıcı da sekme kapanmadan ya da başka bir site yüklenmeden önce sorar.

Kaydettikten sonra panel listeye döner; arama, sıralama, filtreler ve sayfa olduğu gibi kalır. Ekranın altında
"Saved." ya da "Created." görünür.

## Doğrulama hataları

Sunucu her formu sizin kurallarınızla doğrular. Kurallar girdiyi reddederse, Laravel'in yaptığı gibi her alanın
hatalarıyla yanıt verir ve form her hatayı kendi alanının altında gösterir. Hiçbir şey kaydedilmez, yazılanlardan da
hiçbir şey kaybolmaz. Alan açık olmayan bir sekmede ya da adımdaysa o sekme kendiliğinden açılır. Formda alanı
olmayan bir değerin hatası, örneğin yalnızca kurallarınızın kontrol ettiği bir anahtarın hatası, alanların üstünde
gösterilir; böylece hiçbir hata kaybolmaz.

Bir liste içindeki alanın hatalarının anahtarı bir yoldur; örneğin bir [repeater](fields.md#repeater)'ın ikinci
satırındaki SKU için `items.1.sku`. Form böyle bir hatayı o satırın o alanının altında gösterir. Mesaj alanı yoluyla
değil etiketiyle anar: "The SKU field is required."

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

## Düzen

Grup olmadan alanlar tek bir kartta alt alta durur. Gruplar onları düzenler. İç içe geçebilirler; bir sekme bölümler,
bir bölüm de bir ızgara içerebilir.

<!-- go -->
| Fonksiyon | Ne oluşturur |
| --- | --- |
| `Section(heading, items...)` | Başlıklı bir kart. |
| `Fieldset(label, items...)` | Etiketli bir çerçeve. |
| `Tabs(tabs...)` | Her seferinde bir sekme gösterir. Yalnızca sekme içerir. |
| `Tab(label, items...)` | `Tabs` içindeki bir sekme. Hatası olan sekme kendiliğinden açılır. |
| `Grid(columns, items...)` | Alanları yan yana koyar. |
| `Callout(heading)` | İkonu, açıklaması ve rengi olan bir uyarı kutusu. |
| `Wizard(steps...)` | Next ve Back butonlarıyla her seferinde bir adım gösterir. Yalnızca adım içerir. |
| `Step(heading, items...)` | `Wizard` içindeki bir adım. |
<!-- /go -->
<!-- rust -->
| Fonksiyon | Ne oluşturur |
| --- | --- |
| `section(heading, items)` | Başlıklı bir kart. |
| `fieldset(label, items)` | Etiketli bir çerçeve. |
| `tabs(tabs)` | Her seferinde bir sekme gösterir. Yalnızca sekme içerir. |
| `tab(label, items)` | `tabs` içindeki bir sekme. Hatası olan sekme kendiliğinden açılır. |
| `grid(columns, items)` | Alanları yan yana koyar. |
| `callout(heading)` | İkonu, açıklaması ve rengi olan bir uyarı kutusu. |
| `wizard(steps)` | Next ve Back butonlarıyla her seferinde bir adım gösterir. Yalnızca adım içerir. |
| `step(heading, items)` | `wizard` içindeki bir adım. |

Bir grubun öğeleri bir listedir. `items![...]`, farklı türden alan ve gruplardan bir liste oluşturur.
`[text_input(...), textarea(...)]` gibi yalnızca alanlardan oluşan bir liste de çalışır.
<!-- /rust -->

Yukarıdaki yazı formu, iki sekmeye bölünmüş ve üstünde bir uyarı kutusuyla. Bu satırlar `posts` içindeki alanların
yerine geçer:

```go fragment
larakit.Callout("Check before publishing").
	Description("A published post is on the home page at once.").
	Icon("warning").Color("warning"),
larakit.Tabs(
	larakit.Tab("Post",
		larakit.TextInput("title", "Title").Required(),
		larakit.Textarea("body", "Body").Autosize(),
	).Icon("file"),
	larakit.Tab("Publishing",
		larakit.Select("status", "Status", "draft", "published").Default("draft"),
		larakit.DateTimePicker("published_at", "Published at"),
	).Icon("calendar").Badge("Optional").BadgeColor("gray"),
),
```

```rust fragment
items![
    callout("Check before publishing")
        .description("A published post is on the home page at once.")
        .icon("warning")
        .color("warning"),
    tabs([
        tab("Post", items![
            text_input("title", "Title", |p: &Post| p.title.clone()).required(),
            textarea("body", "Body", |p: &Post| p.body.clone()).autosize(),
        ])
        .icon("file"),
        tab("Publishing", items![
            select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
                .default_value("draft"),
            date_time_picker("published_at", "Published at", |p: &Post| {
                p.published_at.as_ref().map(|t| t.to_string())
            }),
        ])
        .icon("calendar")
        .badge("Optional")
        .badge_color("gray"),
    ]),
],
```

Adımlardan oluşan bir form; her adım, sonraki açılmadan önce kontrol edilir:

```go fragment
larakit.Wizard(
	larakit.Step("Details", larakit.TextInput("title", "Title").Required()).Icon("file"),
	larakit.Step("Schedule", larakit.DateTimePicker("published_at", "Published at")),
).Skippable(),
```

```rust fragment
items![wizard([
    step("Details", [text_input("title", "Title", |p: &Post| p.title.clone()).required()])
        .icon("file"),
    step("Schedule", [date_time_picker("published_at", "Published at", |p: &Post| {
        p.published_at.as_ref().map(|t| t.to_string())
    })]),
])
.skippable()],
```

Bu seçenekler bir grubu değiştirir:

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Columns(n)` | Kaç alanın yan yana duracağı, 1 ile 12 arası. |
| `Span(n)` | Grubun, çevresindeki formun kaç sütununu kaplayacağı. |
| `SpanFull()` | Grubu çevresindeki form kadar geniş yapar. |
| `Description(text)` | Başlığın altında küçük bir metin. Yalnızca bölümler, uyarı kutuları ve adımlar. |
| `Icon(name)` | Bir bölümün, sekmenin, uyarı kutusunun ya da adımın başlığında bir ikon. |
| `Color(tone)` | Bir `Callout`'un rengi; 12 tondan biri. |
| `Badge(text)` | Bir sekme ya da adım üzerinde kısa bir badge. |
| `BadgeColor(tone)` | Badge'in rengi. |
| `Skippable()` | Bir `Wizard`'ın herhangi bir adımına atlamaya izin verir. |
| `Collapsible()` | Bölümün kapatılabilmesini sağlar. Yalnızca bölümler. |
| `Collapsed()` | Bölümü başta kapalı tutar. Kullanıcılar açabilir. Yalnızca bölümler. |
| `Aside()` | Bölümün başlığını alanlarının üstüne değil yanına koyar. Yalnızca bölümler. |
| `Compact()` | Bölümü küçültür. Yalnızca bölümler. |
| `VisibleWhen(field, values...)` | Grubu yalnızca bir alan değerlerden birine sahipken gösterir. Bkz. [koşullu alanlar](#koullu-alanlar). |
| `HiddenWhen(field, values...)` | Bir alan değerlerden birine sahipken grubu gizler. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `columns(n)` | Kaç alanın yan yana duracağı, 1 ile 12 arası. |
| `span(n)` | Grubun, çevresindeki formun kaç sütununu kaplayacağı. |
| `span_full()` | Grubu çevresindeki form kadar geniş yapar. |
| `description(text)` | Başlığın altında küçük bir metin. Yalnızca bölümler, uyarı kutuları ve adımlar. |
| `icon(name)` | Bir bölümün, sekmenin, uyarı kutusunun ya da adımın başlığında bir ikon. |
| `color(tone)` | Bir `callout`'un rengi; 12 tondan biri. |
| `badge(text)` | Bir sekme ya da adım üzerinde kısa bir badge. |
| `badge_color(tone)` | Badge'in rengi. |
| `skippable()` | Bir `wizard`'ın herhangi bir adımına atlamaya izin verir. |
| `collapsible()` | Bölümün kapatılabilmesini sağlar. Yalnızca bölümler. |
| `collapsed()` | Bölümü başta kapalı tutar. Kullanıcılar açabilir. Yalnızca bölümler. |
| `aside()` | Bölümün başlığını alanlarının üstüne değil yanına koyar. Yalnızca bölümler. |
| `compact()` | Bölümü küçültür. Yalnızca bölümler. |
| `visible_when(field, values)` | Grubu yalnızca bir alan değerlerden birine sahipken gösterir. Bkz. [koşullu alanlar](#koullu-alanlar). |
| `hidden_when(field, values)` | Bir alan değerlerden birine sahipken grubu gizler. |
<!-- /rust -->

12 ton şunlardır: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`,
`teal` ve `cyan`. Bir alan da sütun kaplar; span seçenekleri grubunkilerle aynıdır.

Ekranın iki seçeneği bütün formu değiştirir:

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `FormColumns(n)` | En üst düzeyde kaç alanın ya da grubun yan yana duracağı, 1 ile 12 arası. |
| `FormWidth(width)` | Formun genişliği: `sm`, `md`, `lg`, `xl` ya da `full`. |

`FormWidth` verilmezse form `md` olur; birden fazla sütunu ya da bir aside bölümü varsa `lg` olur.
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `form_columns(n)` | En üst düzeyde kaç alanın ya da grubun yan yana duracağı, 1 ile 12 arası. |
| `form_width(width)` | Formun genişliği: `sm`, `md`, `lg`, `xl` ya da `full`. |

`form_width` verilmezse form `md` olur; birden fazla sütunu ya da bir aside bölümü varsa `lg` olur.
<!-- /rust -->

Telefonda her form tek sütundur.

Larakit düzeni panel başlarken kontrol eder. Sekmeler dışında bir sekme, bir fieldset üzerinde açıklama ya da 13
sütun, sorunu adıyla anan bir mesajla uygulamayı durdurur.

## Koşullu alanlar

Bir alan, formun başka bir alanı belli bir değerdeyken görünebilir, gizlenebilir, zorunlu ya da devre dışı hale
gelebilir. Bu koşullar kullanıcı yazarken tarayıcıda çalışır.

```go fragment
larakit.Select("status", "Status", "draft", "published"),
larakit.DateTimePicker("published_at", "Published at").
	VisibleWhen("status", "published").
	RequiredWhen("status", "published"),
larakit.Textarea("body", "Body").DisabledWhen("status", "published"),
```

```rust fragment
select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone()),
date_time_picker("published_at", "Published at", |p: &Post| {
    p.published_at.as_ref().map(|t| t.to_string())
})
.visible_when("status", "published")
.required_when("status", "published"),
textarea("body", "Body", |p: &Post| p.body.clone()).disabled_when("status", "published"),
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
hatalarında](#dorulama-hatalar) olduğu gibi, kurallarınızda da kontrol edin.

### Yalnızca bir forma ait alanlar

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
select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id).disabled_on(EDIT),
```

### Bazı kişilere özel alanlar

<!-- go -->
`AllowSee` ve `AllowChange` her istek için ayrı karar verir. `AllowSee`'nin reddettiği bir ziyaretçi alanı almaz,
değerini okuyamaz ve değiştiremez. `AllowChange`'in reddettiği bir ziyaretçi alanı devre dışı görür ve sunucu
değerini korur.

```go fragment
larakit.Toggle("featured", "Featured").AllowChange(isEditor),
```

Burada `isEditor` sizin bir fonksiyonunuzdur: `func(ctx context.Context) bool`.
<!-- /go -->
<!-- rust -->
`allow_see` ve `allow_change` her istek için ayrı karar verir. `allow_see`'nin reddettiği bir ziyaretçi alanı almaz,
değerini okuyamaz ve değiştiremez. `allow_change`'in reddettiği bir ziyaretçi alanı devre dışı görür ve sunucu
değerini korur.

```rust fragment
toggle("featured", "Featured", |p: &Post| p.featured).allow_change(is_editor),
```

Burada `is_editor` sizin bir fonksiyonunuzdur: `fn(&Request) -> bool`.
<!-- /rust -->

## Oluştur ve yenisini oluştur

Yeni kayıt formunda ikinci bir buton vardır: "Create & create another". Kaydı saklar, formu boşaltır ve imleci ilk
alana koyar; böylece art arda on kayıt ekleyen biri formu on kez açmak zorunda kalmaz. Hiçbir ayar gerektirmez.

## İki kişi aynı kaydı düzenlediğinde

İki kişi aynı kaydı açıp ikisi de Save'e basabilir. Larakit, ikisinin de fark etmeden diğerinin yaptığının üzerine
yazmamasını sağlar.

Form, gösterdiği kaydın sürümünü hatırlar. Kaydedilirken sunucu bu sürümü, satırı kilitleyen bir transaction içinde
veritabanındaki kayıtla karşılaştırır. Arada başka biri kaydettiyse hiçbir şey yazılmaz. Bunun yerine form:

- bu kişinin değiştirmediği her alan için diğer kişinin değerlerini alır,
- bu kişinin değiştirdiği alanlarda onun değerlerini korur,
- ikisinin de değiştirdiği her alanı, diğer kişinin kaydettiği değer ve bir "Use theirs" butonuyla işaretler.

Ardından kaydı başka birinin değiştirdiğini söyler ve kişi formu kontrol edip yeniden Save'e basana kadar hiçbir şey
kaydedilmez. Bu her ekranda çalışır. Bir sürüm sütunu eklemeniz ya da kod yazmanız gerekmez.

## Biri yazarken oturum sona erdiğinde

Bir form açıkken oturum sona erebilir; örneğin süresi dolduğunda ya da biri başka bir sekmede çıkış yaptığında. Form
gönderildiğinde panel emeği çöpe atmaz ve sayfadan ayrılmaz. Kişinin oturumunun kapandığını söyleyen bir mesaj
gösterir ve yazdığı her şeyi korur. Panelin bir giriş sayfası varsa mesajda ona giden ve yeni bir sekmede açılan bir
bağlantı bulunur. Kişi orada giriş yapar, geri döner ve butona yeniden basar. Bkz. [giriş yapmak](../panel/sign-in.md).

Uzun süre açık kalmış bir formun CSRF token'ı eskimiş olabilir. Panel yenisini alır ve formu kendiliğinden bir kez
daha gönderir; böylece form yine kaydedilir.

## Kendi bileşenleriniz

Bir alan ya da grup, <!-- go -->`Component(name)`<!-- /go --><!-- rust -->`component(name)`<!-- /rust --> ile uygulamanızın bir React bileşeni tarafından çizilebilir
ve sizin verilerinizi props olarak alabilir. Bütün formların görünüşünü değiştirmek için `form`, `field`, `section`, `tabs`, `modal` ya da `button` layout parçalarını değiştirin.
İkisi de [layout parçaları](../panel/parts.md) sayfasında.

## Sırada ne var

- [Alanlar](fields.md): bütün alan türleri ve seçenekleri.
- [Select'ler ve ilişkiler](selects-and-relations.md): seçenekler, arama, belongs-to ve çoka çok.
- [Dosya yüklemeleri](uploads.md): dosyalar ve resimler.
- [Aksiyonlar](actions.md): tek bir iş yapan, kendine ait küçük bir formu olan butonlar.
