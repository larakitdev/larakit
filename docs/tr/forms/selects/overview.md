---
title: Select'ler ve ilişkiler
description: Bir listeden seçin, başka bir modelin kayıtlarında arayın, çoka çok kayıtları bağlayın ve formdan ayrılmadan yeni bir seçenek oluşturun.
---

# Select'ler ve ilişkiler

Select, bir formda bir ya da birkaç seçenek seçtirir. Seçenekleri kodunuzdaki kısa bir liste, başka bir modelin
kayıtları ya da kendi kodunuzun bulduğu herhangi bir şey olabilir. Kullanıcı yazarken içinde arama yapabilir ve henüz
olmayan bir seçeneği formdan ayrılmadan ekleyebilir. Bir yazının durumu, yazarı, kategorisi ya da etiketleri için
select kullanın.

## Select'li bir form

Bu yazılar ekranında bir blogun ihtiyaç duyduğu dört tür select var: bir listeden durum, başka modellerden yazar ve
kategori, ve çoka çok bağlanan, yeni etiket eklenebilen etiketler:

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts, blog yazılarının ekranıdır; durum, yazar, kategori ve etiketler için select'leri vardır.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.TextColumn("title"),
			larakit.TextColumn("user.name").Label("Author"),
			larakit.TextColumn("category.name").Label("Category"),
		).
		Form(fillPost,
			larakit.TextInput("title").Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft", Description: "Only editors can see it", Icon: "edit"},
				larakit.Choice{Value: "published", Label: "Published", Description: "Everyone can read it", Icon: "check"},
			).Default("draft").Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.SelectFrom[models.Category]("category_id", "Category", "name", notArchived).
				Clearable().Placeholder("No category"),
			larakit.SelectMany[models.Tag]("tags", "", "name", nil).
				Creating(addTag, larakit.TextInput("name").Required()),
		).
		Deletable()
}

// notArchived, Archive kategorisini kategori select'inin dışında bırakır.
func notArchived(_ context.Context, q *model.Builder[models.Category]) *model.Builder[models.Category] {
	return q.Where("name", "!=", "Archive")
}

// addTag, etiketler select'inde yazılan bir etiketi kaydeder ve onu yeni seçenek olarak geri verir.
func addTag(ctx context.Context, in models.TagInput) (larakit.Choice, error) {
	t := models.Tag{Name: in.Name}
	err := model.Create(ctx, &t)
	return larakit.Choice{Value: t.ID, Label: t.Name}, err
}

// fillPost, doğrulanmış girdiyi yazıya kopyalar.
func fillPost(in models.PostInput, p *models.Post) {
	p.Title, p.Status = in.Title, in.Status
	p.UserID, p.CategoryID = in.UserID, in.CategoryID
	p.Tags = larakit.Related[models.Tag](in.Tags)
}
```

```rust
// src/admin/posts.rs
use larakit::{Choice, Resource, Select, SelectFrom, SelectMany, TextColumn, TextInput};
use laravel::model::{create, update};

use crate::models::{Category, Post, PostInput, Tag, TagInput, User};

/// Blog yazılarının ekranı; durum, yazar, kategori ve etiketler için select'leri vardır.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::tags))
        .icon("file")
        .columns([
            TextColumn::make(Post::title),
            TextColumn::make(Post::status),
        ])
        .form(
            [
                TextInput::make(Post::title).required(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft")
                            .description("Only editors can see it")
                            .icon("edit"),
                        Choice::new("published", "Published")
                            .description("Everyone can read it")
                            .icon("check"),
                    ])
                    .default_value("draft")
                    .required(),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
                SelectFrom::make(
                    Post::category_id,
                    || Category::query().filter(Category::name.ne("Archive")),
                    Category::name,
                )
                .label("Category")
                .clearable()
                .placeholder("No category"),
                SelectMany::computed("tags", Tag::query, Tag::name, |p: &Post| {
                    p.tags.iter().map(|t| t.id).collect()
                })
                .creating(
                    [TextInput::keyed("name").required()],
                    |input: TagInput| async move {
                        let tag = create!(Tag { name: input.name }).await?;
                        Ok(Choice::new(tag.id, tag.name))
                    },
                ),
            ],
            create_post,
            update_post,
        )
        .deletable(remove_post)
}

/// Doğrulanmış girdiden yeni bir yazı oluşturur ve etiketlerini bağlar.
async fn create_post(input: PostInput) -> laravel::Result<Post> {
    let post = create!(Post {
        title: input.title,
        status: input.status,
        user_id: input.user_id,
        category_id: input.category_id,
    })
    .await?;
    post.tags().sync(input.tags).await?;
    Ok(post)
}

/// Düzenlenen yazıyı değiştirir ve tam olarak seçilen etiketleri bağlar.
async fn update_post(mut post: Post, input: PostInput) -> laravel::Result<Post> {
    update!(post {
        title: input.title,
        status: input.status,
        user_id: input.user_id,
        category_id: input.category_id,
    })
    .await?;
    post.tags().sync(input.tags).await?;
    Ok(post)
}

/// Bir yazıyı ve onun etiket bağlantılarını siler.
async fn remove_post(post: Post) -> laravel::Result<()> {
    post.tags().sync(Vec::<i64>::new()).await?;
    post.delete().await
}
```

`/admin/posts/create` adresini açın. Status, her birinin altında bir satır metin olan iki seçenekli bir listedir ve
Draft baştan seçilidir. Author ve Category, yazdıkça daralan bir kullanıcı ve kategori listesi açar. Category yeniden
boşaltılabilir ve Archive hiç sunulmaz. Tags birkaç etiket alır. "release" gibi var olmayan bir etiket yazın; liste
"New: release" önerir. Onu seçtiğinizde adı doldurulmuş küçük bir form açılır, Save'den sonra da yeni etiket seçili
olur.

Tarayıcı ne gönderirse göndersin sunucu yalnızca select'in sunduğunu kabul eder: bkz.
[Yalnızca seçenekler kabul edilir](#yalnzca-seenekler-kabul-edilir). `PostInput`, select'in bilemeyeceğini ekler;
örneğin hangi alanların zorunlu olduğunu.

## Kısa bir liste

<!-- go -->
`Choices` bir select'e seçeneklerini verir; her birinin kaydettiği bir değeri ve insanların okuduğu bir etiketi vardır.
Anahtardan sonraki metinler kullanımdan kalkan biçimdir ve ilk metin etikettir: `Select("status", "draft", "published")`
"draft" etiketini alır ve yalnızca "published" seçeneğini sunar.
<!-- /go -->
<!-- rust -->
`choices` bir select'e seçeneklerini verir; her birinin kaydettiği bir değeri ve kullanıcının okuduğu bir etiketi vardır.
<!-- /rust -->

```go fragment
larakit.Select("status").Choices(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
).Default("draft"),
```

```rust fragment
Select::make(Post::status)
    .choices([
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ])
    .default_value("draft"),
```

## Seçimler

Değerlerden farklı etiketler, açıklamalar, ikonlar ya da gruplar için seçenekleri, yazılar ekranındaki durumda olduğu
gibi seçimler (choice) olarak verin. Aynı gruptaki seçenekler grubun adı altında birlikte listelenir.

<!-- go -->
Bir `larakit.Choice` şu alanlara sahiptir:

| Alan | Ne olduğu |
| --- | --- |
| `Value` | Formun gönderdiği: metin, tam sayı, doğru ya da yanlış. |
| `Label` | Kullanıcının okuduğu. |
| `Icon` | Seçeneğin yanında gösterilen bir ikon. |
| `Group` | Seçeneğin üstündeki başlık. Aynı gruptaki seçenekler bir aradadır. |
| `Description` | Etiketin altında küçük bir metin. |
| `Disabled` | Seçeneği gösterir ama kimse seçemez. |
<!-- /go -->
<!-- rust -->
Bir `Choice`, `Choice::new(value, label)` ile oluşturulur ve şu metotlara sahiptir:

| Metot | Ne yapar |
| --- | --- |
| `Choice::new(value, label)` | Değer formun gönderdiğidir: metin, tam sayı, doğru ya da yanlış. Etiket kullanıcının okuduğudur. |
| `icon(name)` | Seçeneğin yanında gösterilen bir ikon. |
| `group(text)` | Seçeneğin üstündeki başlık. Aynı gruptaki seçenekler bir aradadır. |
| `description(text)` | Etiketin altında küçük bir metin. |
| `disabled()` | Seçeneği gösterir ama kimse seçemez. |
<!-- /rust -->

Her seçimin bir etiketi ve kendine ait bir değeri olmalıdır. Form değeri olduğu gibi gönderir; tam sayı sayı olarak,
`true` da boolean olarak gelir. Seçimler [radio, toggle butonları ve checkbox
listesi](../fields/checkboxes-and-radios.md#radio-toggle-butonlar-ve-checkbox-listesi) için de aynı şekilde çalışır.

## Seçenekler

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Choices(choices...)` | Seçenekleri sırasıyla belirler. |
| `Multiple()` | Birkaç seçenek seçilebilmesini sağlar. Değer bir listedir. |
| `MaxItems(n)` | En fazla kaç seçenek seçilebileceği. `Multiple` gerektirir. Kurallarınız yine de kontrol etmelidir. |
| `Searchable()` | Select'e bir arama kutusu koyar. Sunucuya soran bir select'te her zaman vardır. |
| `Clearable()` | Yeniden hiçbir şey seçmemeye izin verir. |
| `Native()` | Tarayıcının kendi select'ini kullanır; telefonda kısa bir listeye uyar. Arama yapamaz ve birkaç değer seçemez. |
| `Placeholder(text)` | Hiçbir şey seçili değilkenki metin. |
| `AsCheckboxes()` | Birkaç değerli bir select'in seçeneklerini checkbox olarak gösterir. |
| `Default(v)` | Yeni bir kaydın başlangıç değeri: `Multiple` ile bir liste. |
| `AnyValue()` | Seçeneklerden biri olmayan bir değeri de kaydeder. O zaman değeri kurallarınız kontrol etmelidir. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `choices(choices)` | Seçenekleri sırasıyla belirler. |
| `multiple()` | Birkaç seçenek seçilebilmesini sağlar. Değer bir listedir. |
| `max_items(n)` | En fazla kaç seçenek seçilebileceği. `multiple()` gerektirir. Kurallarınız yine de kontrol etmelidir. |
| `searchable()` | Select'e bir arama kutusu koyar. Sunucuya soran bir select'te her zaman vardır. |
| `clearable()` | Yeniden hiçbir şey seçmemeye izin verir. |
| `native()` | Tarayıcının kendi select'ini kullanır; telefonda kısa bir listeye uyar. Arama yapamaz ve birkaç değer seçemez. |
| `placeholder(text)` | Hiçbir şey seçili değilkenki metin. |
| `as_checkboxes()` | Birkaç değerli bir select'in seçeneklerini checkbox olarak gösterir. |
| `default_value(v)` | Yeni bir kaydın başlangıç değeri: `multiple()` ile bir liste. |
| `any_value()` | Seçeneklerden biri olmayan bir değeri de kaydeder. O zaman değeri kurallarınız kontrol etmelidir. |
<!-- /rust -->

Gruplara ayrılmış bir listeden en fazla iki değer seçilebilen bir select:

```go fragment
larakit.Select("labels").Choices(
	larakit.Choice{Value: "guide", Label: "Guide", Group: "Articles"},
	larakit.Choice{Value: "story", Label: "Story", Group: "Articles"},
	larakit.Choice{Value: "fix", Label: "Bug fix", Group: "Releases"},
).Multiple().MaxItems(2).Searchable(),
```

```rust fragment
Select::make(Post::labels)
    .choices([
        Choice::new("guide", "Guide").group("Articles"),
        Choice::new("story", "Story").group("Articles"),
        Choice::new("fix", "Bug fix").group("Releases"),
    ])
    .multiple()
    .max_items(2)
    .searchable(),
```

Burada `labels`, modelinizin bir liste sütunudur. Larakit bir select'i panel başlarken kontrol eder ve çalışamayacak
olanı reddeder; örneğin tek değerli bir select'te en fazla öğe sayısı ya da arama yapan native bir select. Mesaj alanı
adıyla anar.

## Yalnızca seçenekler kabul edilir

Herkes bir formu elle, listenin hiç sunmadığı bir değerle gönderebilir. Sunucu bunu alanın altında, ziyaretçinin
dilinde "Bu seçeneklerden biri değil." mesajıyla reddeder ve hiçbir şey kaydetmez:

- Kendi listesi olan bir select, listesindeki değerleri kabul eder; devre dışı olanı etmez. Radio, toggle butonları ve
  checkbox listesi de böyledir.
- Sunucuya soran bir select, sorgusunun kayıtlarını kabul eder. Yalnızca ziyaretçinin kendi müşterilerini gösteren bir
  sorgu, başkasının müşterisini anahtarıyla seçmesini de engeller.
- Birkaç değerli bir select'in her değeri bunlardan biri olmalıdır. Bir repeater'ın satırlarındaki, bir aksiyonun ya da
  sayfanın formundaki ve yeni seçenek formundaki select'ler için de aynısı geçerlidir.

Kaydın zaten sahip olduğu bir değer her zaman kabul edilir. Durumu artık listede olmayan ya da yazarı sorgudan çıkmış
eski bir yazı yine düzenlenip kaydedilebilir. Kurallarınız alanın zorunlu olduğunu söylemedikçe hiçbir şey seçmemek de
kabul edilir.

Bir alan listesinde olmayan değerler de tutabiliyorsa, örneğin başka bir programın yazdıklarını,
bunu <!-- go -->`AnyValue()`<!-- /go --><!-- rust -->`any_value()`<!-- /rust --> ile belirtin. O zaman değeri kurallarınız kontrol etmelidir:

```go fragment
larakit.Select("source").Choices(
	larakit.Choice{Value: "web", Label: "Website"},
	larakit.Choice{Value: "phone", Label: "Phone"},
).AnyValue(),
```

```rust fragment
Select::make(Order::source)
    .choices([
        Choice::new("web", "Website"),
        Choice::new("phone", "Phone"),
    ])
    .any_value(),
```

## Seçenekleri kim alır

Sunucuya soran bir select, seçeneklerini panelin kendi adresinden alır; örneğin
`/admin/api/posts/options/user_id?search=ada`. Bunları yalnızca formu doldurabilecek kişiler alır: ekranın
kayıtlarını oluşturup orada alanı değiştirebilenler ya da kayıtları güncelleyip orada alanı değiştirebilenler. Bir
kayda yalnızca bakabilen biri, kaydın zaten sahip olduğu değerlerin etiketlerini alır, fazlasını değil. Bkz.
[güvenlik](../../advanced/security.md).

## Diğer formlardaki select'ler

Kendi listesi olan bir select her formda çalışır: bir ekranın formu, bir [ilişki yöneticisi](../../resources/relation-managers.md),
bir [aksiyonun formu](../../actions/modals.md#aksiyon-iinde-bir-form) ve bir [sayfanın formu](../../configuration/page-forms.md).
Sunucuya soran ve seçenek ekleyen select'ler yalnızca bir ekranın ve bir ilişki yöneticisinin formlarında ve oradaki bir
[repeater](../fields/repeater.md#bir-satrdaki-selectler)'ın satırlarında çalışır.
