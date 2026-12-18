---
title: Formlar
description: Kayıtları, girdisi sunucuda doğrulanan ve bölümler, sekmeler ve ızgaralarla düzenlenen bir formla oluşturun ve düzenleyin.
---

# Formlar

Form, bir ekranın kayıtlarını oluşturur ve düzenler. Bir ekrana form verdiğinizde listesine bir New butonu, her
satırına da bir Edit butonu gelir. Sunucu, yazılanları sizin doğrulama kurallarınızla kontrol eder, hataları
alanların altında gösterir ve kaydı saklar.

<img alt="Demo mağazanın bölümleri, bir toggle'ı ve dosya bırakma alanı olan bir düzenleme formu" src="../../images/form.png">

Bütün alan türleri [alanlar](fields/overview.md) sayfasında. Select'lerin [kendi sayfası](selects/overview.md) var,
[dosya yüklemelerinin](file-uploads.md) de öyle.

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
				larakit.TextInput("title").Required().MaxLength(120),
				larakit.TextInput("slug").Helper("The end of the post's address."),
				larakit.Textarea("body").Rows(10),
			),
			larakit.Section("Publishing",
				larakit.Select("status").Choices(
					larakit.Choice{Value: "draft", Label: "Draft"},
					larakit.Choice{Value: "published", Label: "Published"},
				).Default("draft").Required(),
				larakit.DateTimePicker("published_at").VisibleWhen("status", "published"),
				larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
				larakit.SelectFrom[models.Category]("category_id", "Category", "name", nil).Clearable(),
				larakit.SelectMany[models.Tag]("tags", "", "name", nil),
				larakit.Toggle("featured"),
			).Columns(2),
			larakit.Section("Cover",
				larakit.FileUpload("cover").Image().MaxSize(2048),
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
    Choice, DateTimePicker, FileUpload, Resource, Select, SelectFrom, SelectMany, TextInput,
    Textarea, Toggle, badge, items, section, text,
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
                        TextInput::make(Post::title).required().max_length(120),
                        TextInput::make(Post::slug).helper("The end of the post's address."),
                        Textarea::make(Post::body).rows(10),
                    ],
                ),
                section(
                    "Publishing",
                    items![
                        Select::make(Post::status)
                            .choices([
                                Choice::new("draft", "Draft"),
                                Choice::new("published", "Published")
                            ])
                            .default_value("draft")
                            .required(),
                        DateTimePicker::make(Post::published_at)
                            .visible_when("status", "published"),
                        SelectFrom::make(Post::user_id, User::query, User::name)
                            .label("Author")
                            .required(),
                        SelectFrom::make(Post::category_id, Category::query, Category::name)
                            .label("Category")
                            .clearable(),
                        SelectMany::computed("tags", Tag::query, Tag::name, |p: &Post| {
                            p.tags.iter().map(|t| t.id).collect()
                        }),
                        Toggle::make(Post::featured),
                    ],
                )
                .columns(2),
                section(
                    "Cover",
                    [FileUpload::make(Post::cover).image().max_size(2048)],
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
ondan kaydı oluşturur ya da `update` düzenlenen kaydı değiştirir. Her alan, değerini gösterdiği bir
model sütunundan oluşturulur.
<!-- /rust -->

Tarayıcıda `/admin/posts` adresini açın. Listede bir New butonu, her satırda da bir Edit butonu vardır. New, bir
dialog içinde boş bir form açar; Draft baştan seçilidir. Edit aynı formu yazının değerleriyle açar. Kapak bölümü biri
açana kadar kapalı durur, tarih alanı da ancak durum Published olduğunda görünür.

Bir alanın anahtarı, formun gönderdiği JSON'daki değerin adıdır; bu yüzden input'taki bir alanla eşleşir.
<!-- go -->
Aynı zamanda modelin bir sütunu da olmalıdır, çünkü Larakit alanın değerini oradan okur: `"user_id"`, `UserID`'yi
okur. İstisnalar hiç okunmayan [parola](fields/text-input.md#parolalar) alanı ve anahtarı bir ilişki olan
[çoka çok select](selects/relations.md#oka-ok)'tir.
<!-- /go -->
<!-- rust -->
`make` bir sütun alır ve anahtar sütunun adıdır. [Çoka çok select](selects/relations.md#oka-ok) gibi sütun olmayan bir
değer için `computed` bir anahtar ve değeri okuyan bir closure alır.
<!-- /rust -->

Input'ta formun bir alanını karşılayan alan yoksa panel açılmaz, çünkü o alana yazılan hiçbir zaman kaydedilmezdi.
Hata alanın adını söyler.
<!-- go -->
Input'taki bir alan `json` etiketindeki anahtarı, etiketi yoksa Go'daki adını karşılar: `Title string`, `"title"`'ı
değil `"Title"`'ı karşılar.
<!-- /go -->
<!-- rust -->
Input'taki bir alan kendi adını ya da `#[serde(rename)]`'in verdiği adı karşılar.
<!-- /rust -->
Kimsenin değiştiremediği bir alanın, örneğin iki formda da kilitli olanın, input'ta karşılığı olması gerekmez.

<!-- go -->
Input'un her alanı modelde aynı adlı alana gidiyorsa `fill` `nil` olabilir. Larakit o zaman doğrulamadan sonra, iki
formda da, input'un her alanını modelde sütunu alanın `json` adı olan alana kopyalar (`"slug"`, `Slug`'a gider);
`json` etiketi yoksa Go adından çıkan sütuna. İki alanın tipi aynıdır ya da biri ötekinin pointer'ıdır: `nil` bir
pointer sıfır değeri kopyalar.
<!-- /go -->

```go
// admin/categories.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Categories kategorilerin ekranıdır. Formu fill istemez: CategoryInput'un Name ve Slug alanları kategorinin Name ve
// Slug alanlarına gider.
func Categories() *larakit.Resource[models.Category] {
	categories := larakit.For[models.Category]("categories", "Categories").Columns(larakit.Text("name", "Name"))
	return categories.Form[models.CategoryInput](nil,
		larakit.TextInput("name").Required(),
		larakit.TextInput("slug").Required(),
	)
}
```

<!-- go -->
Input'un bir alanının modelde aynı ad ve tipte bir karşılığı yoksa ya da alan bir ilişki veya parola içinse panel
açılmaz; hata `fill` yazmanızı söyler. Bir kopyadan fazlası gerektiğinde, yukarıdaki `fillPost` gibi onu yazın:
`larakit.Related` ile kurulan bir [çoka çok select](selects/relations.md#oka-ok), hash'lenecek bir parola ya da
başka değerlerden üretilen bir değer.

Panel açılırken `fill`'i hiçbir şey denetlemez, bu yüzden onun atladığı bir alan hiç kaydedilmez. `larakit:doctor`
onu input'un her alanı dolu olarak bir kez çağırır ve modeldeki aynı adlı alanı boş kalan her input alanı için uyarır:
`larakit: posts: fill never copies PostInput.Slug to Post.Slug`. Bu bir uyarıdır, çünkü bir alan bilerek dışarıda
bırakılmış olabilir. Orada panik yapan bir `fill` de bildirilir. Bu yüzden `fill`'in yan etkisi olmamalıdır: yalnızca
kopyalar ve hata veremez.
<!-- /go -->

Bir alanın "zorunlu", en fazla uzunluk ya da en küçük değer gibi seçenekleri yalnızca tarayıcıda işe yarar. Alanı
işaretler ve form gönderilmeden önce bariz hataları yakalarlar, ama herkes tarayıcı olmadan da istek gönderebilir.
Neyin geçerli olduğuna sizin kurallarınız karar verir.

Formu olmayan bir ekran salt okunurdur: New ve Edit butonları yoktur.

## Kendi bileşenleriniz

Bir alan ya da grup, <!-- go -->`Component(name)`<!-- /go --><!-- rust -->`component(name)`<!-- /rust --> ile uygulamanızın bir React bileşeni tarafından çizilebilir
ve sizin verilerinizi props olarak alabilir. Bütün formların görünüşünü değiştirmek için `form`, `field`, `section`, `tabs`, `modal` ya da `button` layout parçalarını değiştirin.
İkisi de [layout parçaları](../styling/layout-parts.md) sayfasında.

## Sırada ne var

- [Alanlar](fields/overview.md): bütün alan türleri ve seçenekleri.
- [Select'ler ve ilişkiler](selects/overview.md): seçenekler, arama, belongs-to ve çoka çok.
- [Dosya yüklemeleri](file-uploads.md): dosyalar ve resimler.
- [Aksiyonlar](../actions/overview.md): tek bir iş yapan, kendine ait küçük bir formu olan butonlar.
