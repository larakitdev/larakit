---
title: İlk ekranınız
description: Blog yazıları için arama, sıralama, filtre, form, aksiyon ve panosu olan bir ekranı adım adım kurun.
---

# İlk ekranınız

Bir ekran, bir modelin kayıtlarını bir tabloda, onları oluşturup değiştirmek için bir formla birlikte gösterir. Bu
rehberde bir blogun yazıları için bir ekran kuracaksınız: arama ve sıralamalı bir tablo, duruma göre bir filtre,
girdisini doğrulayan bir form, bir "Publish" butonu ve küçük bir pano. Sayfanın sonunda kopyalamaya hazır dosyanın
tamamı var.

[Kurulum](installation.md) adımının <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust --> içine yazdığı panelden başlar
ve ekranı kendi dosyasına, <!-- go -->`admin/posts.go`<!-- /go --><!-- rust -->`src/admin/posts.rs`<!-- /rust --> içine koyar.
Çalışırken `laravel dev` açık kalsın: her kaydettiğinizde uygulama yeniden başlar ve tarayıcı değişikliği gösterir.

<img alt="Arama, filtreler ve aksiyonlar içeren bir kayıt tablosu" src="../../images/table.png">

## Modeller

Blogun yazı yazan kullanıcıları var. Bunlar uygulamanızın sıradan modelleridir; Larakit onlarda fazladan hiçbir şey
istemez. Bir yazının bir başlığı, bir gövdesi, bir durumu (`draft` ya da `published`), bir yayın tarihi ve bir yazarı
vardır:

<!-- go -->
`models/post.go` içinde:

```go fragment
type Post struct {
	ID          int64
	UserID      int64
	Title       string
	Body        string
	Status      string
	PublishedAt *time.Time
	CreatedAt   time.Time
	UpdatedAt   time.Time

	User *User `model:"belongs_to"`
}
```

`model:"belongs_to"` etiketli `User` alanı, bir sütunun yazarın adını göstermesini sağlar. `User`, yeni bir
uygulamanın `ID`, `Name` ve `Email` alanları olan kullanıcı modelidir. `posts` tablonuzda bunlara karşılık gelen
sütunlar olmalı.
<!-- /go -->
<!-- rust -->
```rust
// src/models/post.rs
use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::User;

#[model]
pub struct Post {
    pub id: i64,
    pub user_id: i64,
    pub title: String,
    pub body: String,
    pub status: String,
    pub published_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub user: BelongsTo<User>,
}
```

`#[belongs_to]` alanı, bir sütunun yazarın adını göstermesini sağlar. `User` modeli, yeni bir uygulamanın `id`,
`name` ve `email` alanları olan modelidir. `posts` tablonuzda bunlara karşılık gelen sütunlar olmalı.
<!-- /rust -->

## Hızlı yol

Komut satırı bir model için başlangıç resource'u yazabilir:

```bash
npx larakit make resource Post
```

<!-- go -->
`Post()` fonksiyonuyla, ID ve Name sütunları olan `post` adlı bir ekran içeren `admin/post.go` dosyasını yazar ve
`Post()` çağrısını `admin/admin.go` içindeki `Screens` listesine ekler. Sütunları modelde olanlarla değiştirin (bir
yazının `name` alanı değil, `title` alanı vardır): panel uygulama başlarken her sütunu denetler ve bulamadığı sütunun
adını veren bir mesajla uygulamayı durdurur.
<!-- /go -->
<!-- rust -->
`resource()` fonksiyonuyla, ID sütunu olan `post` adlı bir ekran içeren `src/admin/post.rs` dosyasını yazar ve
`src/admin.rs` içine eklenecek iki satırı yazdırır: en üste `mod post;`, panele de `.screen(post::resource())`.
<!-- /rust -->

Bu sayfanın geri kalanı ekranı elle, parça parça kurar; böylece her parçanın ne yaptığını görürsünüz.

## 1. Yazıların tablosu

Bir resource, tek bir modelin ekranıdır. Adresinde kullanılan bir adı (`posts`, `/admin/posts` adresindedir) ve menü
için bir etiketi vardır. Tablonun ne göstereceğini sütunlar söyler.

<!-- go -->
Panel dosyasının yanında `admin/posts.go` dosyasını oluşturun:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts is the screen of the blog's posts, at /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status"),
			larakit.Text("created_at", "Created").DateTime(),
		)
}
```

Bir sütunun anahtarı gösterilecek alanın adıdır; `user.name` ise `User` ilişkisini izler. Larakit ilişkiyi bütün
sayfa için tek seferde yükler; bu yüzden bir sayfa, kaç satırı olursa olsun aynı birkaç sorguyu çalıştırır.

Sonra ekranı panele, `admin/admin.go` içindeki `Panel()` fonksiyonuna ekleyin:

```go fragment
Screens: []larakit.Screen{Posts()},
```
<!-- /go -->
<!-- rust -->
`src/admin/posts.rs` dosyasını oluşturun:

```rust
// src/admin/posts.rs
use larakit::{Resource, badge, text};

use crate::models::Post;

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone()),
            text("created_at", "Created", |p: &Post| p.created_at.to_string()).date_time(),
        ])
}
```

Her sütun değerini bir closure ile okur; sorgu da yazarı `.with(Post::user)` ile bütün sayfa için tek seferde
yükler.

Sonra ekranı `src/admin.rs` içinde panele ekleyin: en üste `mod posts;`, `panel()` içindeki zincirin sonuna da
ekranı:

```rust fragment
mod posts;

// at the end of the chain in panel():
.screen(posts::resource())
```
<!-- /rust -->

`/admin` adresini açın. "Posts" menüde, `file` ikonuyla duruyor. Ona tıklamak `/admin/posts` adresini, bütün
yazılar arasında sayfa sayfa gezilen bir tabloyu açar.

## 2. Arama ve sıralama

Başlığı aranabilir ve sıralanabilir yapın, en yeniler önce gelecek şekilde sıralayın. Bir anahtarın önündeki `-`
azalan sıra demektir.

```go fragment
larakit.Text("title", "Title").Sortable().Searchable(),
larakit.Text("user.name", "Author"),
larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
larakit.Text("created_at", "Created").Since().Sortable(),
```

```rust fragment
text("title", "Title", |p: &Post| p.title.clone())
    .sortable(Post::title)
    .searchable(Post::title),
text("user.name", "Author", |p: &Post| p.user.name.clone()),
badge("status", "Status", |p: &Post| p.status.clone())
    .colors([("draft", "warning"), ("published", "success")]),
text("created_at", "Created", |p: &Post| p.created_at.to_string())
    .since()
    .sortable(Post::created_at),
```

Sonra resource üzerinde:

```go fragment
DefaultSort("-created_at").GloballySearchable()
```

```rust fragment
.default_sort("-created_at")
.globally_searchable()
```

Tablonun artık bir arama kutusu var ve sıralanabilir bir başlığa tıklamak tabloyu ona göre sıralar. Durum sarı ya da
yeşil bir badge, tarih de "3 hours ago" olarak görünür. Yazılar ayrıca panelin üstündeki, ⌘K ya da Ctrl+K ile açılan
arama kutusunda da çıkar. Her sütun türünü ve biçimini [Sütunlar](../resources/columns.md) listeler.

## 3. Bir filtre

Bir filtre tabloyu daraltır. Bu filtre yazıları durumlarına göre seçer:

```go fragment
Filters(
	larakit.SelectFilter[models.Post]("status", "Status",
		larakit.Choice{Value: "draft", Label: "Draft"},
		larakit.Choice{Value: "published", Label: "Published"}),
)
```

```rust fragment
.filters([select_filter(
    "status",
    "Status",
    Post::status,
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
)])
```

Tabloya bir filtre butonu gelir. Filtreyi bir adres de seçebilir: `/admin/posts?filter.status=draft` taslakları
açar, yani onlara bağlantı verebilirsiniz. Tarihler, evet/hayır ve kendi filtreleriniz [Filtreler](../resources/filters.md)
sayfasında.

## 4. Bir form

Bir form, yazı oluşturmayı ve değiştirmeyi sağlar. Önce formun gönderdiği girdiyi yazın. Bu, uygulamanızın her
zamanki doğrulanmış girdisidir:

<!-- go -->
```go
// models/post_input.go
package models

import (
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
)

type PostInput struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Status string `json:"status"`
	UserID int64  `json:"user_id"`
}

func (f *PostInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(120)),
		rule.Field(&f.Body, rule.Max(5000)),
		rule.Field(&f.Status, rule.Required, rule.In("draft", "published")),
		rule.Field(&f.UserID, rule.Required, rule.Exists("users", "id")),
	)
}
```
<!-- /go -->
<!-- rust -->
```rust
// src/models/post_input.rs
#[laravel::input]
#[validate(anyone)]
pub struct PostInput {
    #[validate(required, max_length(120))]
    pub title: String,
    #[serde(default)]
    #[validate(max_length(5000))]
    pub body: String,
    #[validate(required, one_of("draft", "published"))]
    pub status: String,
    #[validate(required, exists("users", "id"))]
    pub user_id: i64,
}
```
<!-- /rust -->

Sonra formun kendisi: alanları ve geçerli girdiyle ne yapılacağı.
<!-- go -->
Bir fonksiyon girdiyi modele kopyalar, Larakit de kaydeder.
<!-- /go -->
<!-- rust -->
Bir closure yazı oluşturur, bir diğeri günceller.
<!-- /rust -->

```go fragment
Form(func(in models.PostInput, p *models.Post) {
	p.Title, p.Body, p.Status, p.UserID = in.Title, in.Body, in.Status, in.UserID
},
	larakit.TextInput("title", "Title").Required(),
	larakit.Textarea("body", "Body").Rows(8),
	larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
	larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
)
```

```rust fragment
.form(
    items![
        text_input("title", "Title", |p: &Post| p.title.clone()).required(),
        textarea("body", "Body", |p: &Post| p.body.clone()).rows(8),
        select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
            .required(),
        select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
            .default_value("draft")
            .required(),
    ],
    |input: PostInput| async move {
        create!(Post {
            title: input.title,
            body: input.body,
            status: input.status,
            user_id: input.user_id,
        })
        .await
    },
    |mut post: Post, input: PostInput| async move {
        update!(post {
            title: input.title,
            body: input.body,
            status: input.status,
            user_id: input.user_id,
        })
        .await?;
        Ok(post)
    },
)
```

Tablonun artık formu `/admin/posts/create` adresinde açan bir "New" butonu var; bir satıra tıklamak da yazıyı
`/admin/posts/7/edit` adresinde düzenlemek için açar. Kurallar sunucuda çalışır: biri başarısız olursa form mesajı
alanının altında gösterir. Bir alanı zorunlu işaretlemek onu yalnızca tarayıcıda zorunlu gösterir; geçerli olan
girdinin kurallarıdır. "Author", siz yazdıkça kullanıcıları ada göre arayan bir select'tir.

<img alt="Bölümleri, bir toggle'ı ve bir dosya bırakma alanı olan bir düzenleme formu" src="../../images/form.png">

Form tablonun üstünde bir pencerede açılır. Bunun yerine bir çekmecede ya da kendi sayfasında da açılabilir; bkz.
[Temalar ve layout](../panel/themes-and-layout.md). Bölümleri, sekmeleri ve her alan türünü [Formlar](../resources/forms.md)
ve [Alanlar](../resources/fields.md) anlatır.

## 5. Bir aksiyon

Bir aksiyon tek bir kayıt için bir butondur. Bu aksiyon bir taslağı yayınlar. Yetkilendirmesi butonun hangi
yazılarda görüneceğine karar verir; butona basıldığında sunucu bunu yeniden kontrol eder.

```go fragment
Actions(
	action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
		now := time.Now()
		p.Status, p.PublishedAt = "published", &now
		return "Published.", model.Save(ctx, p)
	}).Icon("send").Confirm("Publish this post?").
		Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
)
```

```rust fragment
.actions([Action::new("publish", "Publish", |mut post: Post| async move {
    update!(post {
        status: "published".to_string(),
        published_at: Some(Timestamp::now()),
    })
    .await?;
    Ok("Published.".to_string())
})
.icon("send")
.confirm("Publish this post?")
.authorize(|_, post: &Post| post.status == "draft")])
```

Taslakların artık bir "Publish" butonu var. Önce "Publish this post?" diye sorar; aksiyonun döndürdüğü metin, aksiyon
çalıştıktan sonra bir mesaj olarak gösterilir. Birçok kayıt için aksiyonları, tablonun üstündeki aksiyonları ve
kendi formu olan aksiyonları [Aksiyonlar](../resources/actions.md) anlatır.

## 6. Bir pano

Widget'lar olunca panel bir panoyla açılır. İşte iki sayı ve en son yazılar. Bunları yazılar dosyasına ekleyin:

```go fragment
// PostCounts counts the drafts and the published posts.
func PostCounts() *larakit.Widget {
	return larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		published, err := model.Query[models.Post]().WhereEq("status", "published").Count(ctx)
		return []larakit.Stat{
			{Label: "Drafts", Value: drafts, Icon: "edit", Screen: "posts"},
			{Label: "Published", Value: published, Icon: "check", Screen: "posts"},
		}, err
	}).Wide()
}

// LatestPosts lists the five newest posts.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	}, larakit.Text("title", "Title"), larakit.Badge("status", "Status")).
		Screen("posts").Link("View all", "posts")
}
```

```rust fragment
/// Counts the drafts and the published posts.
pub fn counts() -> Widget {
    stats("overview", "Overview", || async {
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        let published = Post::query().filter(Post::status.eq("published")).count().await?;
        Ok(vec![
            Stat::new("Drafts", drafts).icon("edit").screen("posts"),
            Stat::new("Published", published).icon("check").screen("posts"),
        ])
    })
    .wide()
}

/// Lists the five newest posts.
pub fn latest() -> Widget {
    let newest = || Post::query().order_by(Post::created_at.desc());
    let columns = [
        text("title", "Title", |p: &Post| p.title.clone()),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ];
    list("latest", "Latest posts", 5, newest, columns)
        .screen("posts")
        .link("View all", "posts")
}
```

Sonra bunları panoya, kurulumun oraya koyduğu iki widget'ın yerine koyun:

```go fragment
Dashboard: []*larakit.Widget{PostCounts(), LatestPosts()},
```

```rust fragment
.dashboard([posts::counts(), posts::latest()])
```

`/admin` artık kaç taslak ve kaç yayınlanmış yazı olduğunu ve en yeni beş yazıyı gösteriyor. Bir sayıya tıklamak
yazıları, bir yazıya tıklamak o yazıyı, "View all" de tabloyu açar. Sayma işi veritabanında yapılır; bu yüzden pano,
kaç yazı olursa olsun hızlı kalır. Grafikler ve tarih filtresi [Panolar](../dashboards.md) sayfasında.

## Ekranın tamamı

<!-- go -->
`admin/admin.go` içindeki panel ekranı ve widget'ları adlarıyla verir:

```go fragment
// admin/admin.go, in Panel()
Auth:      larakit.Auth[models.User](),
Screens:   []larakit.Screen{Posts()},
Dashboard: []*larakit.Widget{PostCounts(), LatestPosts()},
```

`admin/posts.go` dosyasının tamamı da şu, kopyalamaya hazır:

```go
// admin/posts.go
package admin

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
	"go.laravel.com/model"

	"app/models"
)

// Posts is the screen of the blog's posts, at /admin/posts.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").GloballySearchable().
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("created_at", "Created").Since().Sortable(),
		).
		DefaultSort("-created_at").
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"}),
		).
		Form(func(in models.PostInput, p *models.Post) {
			p.Title, p.Body, p.Status, p.UserID = in.Title, in.Body, in.Status, in.UserID
		},
			larakit.TextInput("title", "Title").Required(),
			larakit.Textarea("body", "Body").Rows(8),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
		).
		Actions(
			action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
				now := time.Now()
				p.Status, p.PublishedAt = "published", &now
				return "Published.", model.Save(ctx, p)
			}).Icon("send").Confirm("Publish this post?").
				Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
		)
}

// PostCounts counts the drafts and the published posts.
func PostCounts() *larakit.Widget {
	return larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		published, err := model.Query[models.Post]().WhereEq("status", "published").Count(ctx)
		return []larakit.Stat{
			{Label: "Drafts", Value: drafts, Icon: "edit", Screen: "posts"},
			{Label: "Published", Value: published, Icon: "check", Screen: "posts"},
		}, err
	}).Wide()
}

// LatestPosts lists the five newest posts.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	}, larakit.Text("title", "Title"), larakit.Badge("status", "Status")).
		Screen("posts").Link("View all", "posts")
}
```
<!-- /go -->
<!-- rust -->
`src/admin.rs` içindeki panel ekranı ve widget'ları adlarıyla verir:

```rust fragment
// src/admin.rs
mod posts;

// in panel(), in place of the installer's .dashboard(...):
.dashboard([posts::counts(), posts::latest()])
.auth(larakit::auth::<User>())
.screen(posts::resource())
```

`src/admin/posts.rs` dosyasının tamamı da şu, kopyalamaya hazır:

```rust
// src/admin/posts.rs
use larakit::action::Action;
use larakit::{
    Choice, Resource, Stat, Widget, badge, items, list, select, select_filter, select_from, stats,
    text, text_input, textarea,
};
use laravel::model::{create, update};
use laravel::time::Timestamp;

use crate::models::{Post, PostInput, User};

/// The screen of the blog's posts, at /admin/posts.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .globally_searchable()
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("created_at", "Created", |p: &Post| p.created_at.to_string())
                .since()
                .sortable(Post::created_at),
        ])
        .default_sort("-created_at")
        .filters([select_filter(
            "status",
            "Status",
            Post::status,
            [
                Choice::new("draft", "Draft"),
                Choice::new("published", "Published"),
            ],
        )])
        .form(
            items![
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                textarea("body", "Body", |p: &Post| p.body.clone()).rows(8),
                select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
                    .required(),
                select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
                    .default_value("draft")
                    .required(),
            ],
            |input: PostInput| async move {
                create!(Post {
                    title: input.title,
                    body: input.body,
                    status: input.status,
                    user_id: input.user_id,
                })
                .await
            },
            |mut post: Post, input: PostInput| async move {
                update!(post {
                    title: input.title,
                    body: input.body,
                    status: input.status,
                    user_id: input.user_id,
                })
                .await?;
                Ok(post)
            },
        )
        .actions([Action::new("publish", "Publish", |mut post: Post| async move {
            update!(post {
                status: "published".to_string(),
                published_at: Some(Timestamp::now()),
            })
            .await?;
            Ok("Published.".to_string())
        })
        .icon("send")
        .confirm("Publish this post?")
        .authorize(|_, post: &Post| post.status == "draft")])
}

/// Counts the drafts and the published posts.
pub fn counts() -> Widget {
    stats("overview", "Overview", || async {
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        let published = Post::query().filter(Post::status.eq("published")).count().await?;
        Ok(vec![
            Stat::new("Drafts", drafts).icon("edit").screen("posts"),
            Stat::new("Published", published).icon("check").screen("posts"),
        ])
    })
    .wide()
}

/// Lists the five newest posts.
pub fn latest() -> Widget {
    let newest = || Post::query().order_by(Post::created_at.desc());
    let columns = [
        text("title", "Title", |p: &Post| p.title.clone()),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ];
    list("latest", "Latest posts", 5, newest, columns)
        .screen("posts")
        .link("View all", "posts")
}
```
<!-- /rust -->

## Buradan sonra

- [Kaynaklar](../resources/overview.md): bir ekranın neye izin verdiği ve onu kimin görebileceği.
- [Tablolar](../resources/tables.md), [Sütunlar](../resources/columns.md) ve [Filtreler](../resources/filters.md).
- [Formlar](../resources/forms.md), [Alanlar](../resources/fields.md),
  [Select'ler ve ilişkiler](../resources/selects-and-relations.md) ve [Dosya yüklemeleri](../resources/uploads.md);
  örneğin her yazı için bir kapak resmi.
- [Aksiyonlar](../resources/actions.md) ve [Panolar](../dashboards.md).
- Ekranlarınızın etrafındaki panel için [Yapılandırma](../panel/configuration.md), [Navigasyon](../panel/navigation.md)
  ve [Temalar ve layout](../panel/themes-and-layout.md).
- [İzinler](../permissions.md): kim neyi görebilir ve değiştirebilir.
