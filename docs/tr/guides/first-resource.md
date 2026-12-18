---
title: İlk kaynağınız
description: Blog yazıları için bir ekranı adım adım kurun; veritabanındaki tablodan bir forma, bir filtreye ve bir butona kadar.
---

# İlk kaynağınız

Bir kaynak (resource), bir model için bir ekrandır: kayıtlarının bir tablosu ve onları oluşturup değiştirmek için bir
form. Bu rehberde bir blogun yazıları için bir tane kuracaksınız. `posts` tablosunu ve `Post` modelini yapacak,
yazıları bir tabloda gösterecek, bir form, arama, sıralama, bir filtre ve bir "Publish" butonu ekleyeceksiniz. Son
bölümde dosyanın tamamı, kopyalanmaya hazır olarak durur.

Rehber, [Kurulum](../introduction/installation.md) sayfasının bittiği yerden başlar: `/admin` adresinde paneli olan
`blog` adında bir uygulama, çalışan `laravel dev` ve giriş yapmış olarak siz. `laravel dev` kendi terminalinde
çalışmaya devam etsin; bu rehberin komutlarını ikinci bir terminalde, uygulamanın dizininde çalıştırın.

<img alt="Arama, filtreler ve aksiyonlar içeren bir kayıt tablosu" src="../../images/table.png">

## 1. Yazılar tablosu

Bir yazının başlığı, gövdesi, durumu (`draft` ya da `published`), yayın tarihi ve uygulamanın kullanıcılarından biri
olan bir yazarı vardır. Önce onları tutan tabloyu yapın. Bir migration oluşturun:

```bash
laravel make:migration create_posts_table
```

<!-- go -->
Komut `database/migrations/` içinde, adı tarih ve saatle başlayan bir dosya yazar, örneğin
`database/migrations/2026_12_08_120000_create_posts_table.go`, ve onu `database/migrations/migrations.go` içinde
listeler. Yeni dosyayı açın ve tabloya sütunlarını verin:

```go
// database/migrations/2026_12_08_120000_create_posts_table.go
package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPostsTable(ctx context.Context) error {
	return schema.Create(ctx, "posts", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("title")
		table.Text("body")
		table.String("status").Default("draft")
		table.Timestamp("published_at").Nullable()
		table.Timestamps()
	})
}
```
<!-- /go -->
<!-- rust -->
Komut `database/migrations/` içinde, adı tarih ve saatle başlayan bir dosya yazar, örneğin
`database/migrations/2026_12_08_120000_create_posts_table.rs`. Uygulama o dizindeki her dosyayı kendisi bulur. Yeni
dosyayı açın ve tabloya sütunlarını verin:

```rust
// database/migrations/2026_12_08_120000_create_posts_table.rs
use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("posts", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("title");
            table.text("body");
            table.string("status").default("draft");
            table.timestamp("published_at").nullable();
            table.timestamps();
        })
        .await
}
```
<!-- /rust -->

`user_id`, `users` tablosunu gösterir; bir kullanıcıyı silmek yazılarını da siler. Son satır `created_at` ve
`updated_at` sütunlarını ekler. Ardından tabloyu oluşturun:

```bash
laravel migrate
```

**Görmeniz gereken:**

```text
Migrating `2026_12_08_120000_create_posts_table`...
1 migration ran.
```

## 2. Post modeli

Model, uygulamanızın sıradan bir modelidir. Larakit onda fazladan hiçbir şey istemez.

<!-- go -->
`models/post.go` dosyasını oluşturun:

```go fragment
// models/post.go
package models

import "time"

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

Her alan tablonun bir sütunudur. `model:"belongs_to"` etiketli `User` alanı, `UserID` ile bulunan yazardır. `User`,
uygulamayla gelen kullanıcı modelidir ve `models/user.go` içindedir.
<!-- /go -->
<!-- rust -->
`src/models/post.rs` dosyasını oluşturun:

```rust
// src/models/post.rs
use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::User;

#[model]
pub struct Post {
    pub id: u64,
    pub user_id: u64,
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

Her alan tablonun bir sütunudur. `#[belongs_to]` alanı, `user_id` ile bulunan yazardır. `User`, uygulamayla gelen
kullanıcı modelidir ve `src/models/user.rs` içindedir. Onun id'si bir `u64` olduğu için `user_id` de öyledir.

Ardından modeli, kullanıcı modelinin yanına, `src/models/mod.rs` dosyasına ekleyin:

```rust fragment
// src/models/mod.rs
mod post;
mod user;

pub use post::Post;
pub use user::{User, UserFactory};
```
<!-- /rust -->

**Görmeniz gereken:** `laravel dev` terminalinde uygulamanın hatasız yeniden build edilmesi. Panelde henüz bir şey
değişmez.

## 3. Yazılar tablosu ekranı

Bir kaynağın adresinde kullanılan bir adı (`posts`, `/admin/posts` adresindedir) ve menü için bir etiketi vardır.
Sütunları, tablonun ne göstereceğini söyler.

<!-- go -->
Panel dosyasının yanına `admin/posts.go` dosyasını oluşturun:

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

Bir sütunun anahtarı gösterilecek alanı adlandırır; `user.name`, `User` ilişkisini izler. Larakit bir sayfanın
bütün yazarlarını tek seferde yükler; böylece bir sayfa, kaç satırı olursa olsun aynı birkaç sorguyu çalıştırır.

Ardından ekranı panele ekleyin. `admin/admin.go` içinde `Screens` satırını değiştirin: panelde `admin/resources`
içindeki kaynaklar zaten var (bkz. [larakit discover](../cli/discover.md)) ve `Posts()` onların önüne gelir:

```go fragment
// admin/admin.go, in Panel()
Screens: append([]larakit.Screen{Posts()}, discoveredScreens()...),
```
<!-- /go -->
<!-- rust -->
`src/admin/posts.rs` dosyasını oluşturun. Bu, `src/admin.rs` panel dosyasının `posts` modülüdür:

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

Her sütun değerini bir closure ile okur. Sorgu yazarları `.with(Post::user)` ile bir sayfanın tamamı için tek seferde
yükler; böylece bir sayfa, kaç satırı olursa olsun aynı birkaç sorguyu çalıştırır.

Ardından ekranı panele ekleyin. `src/admin.rs` içinde modülü `use` satırlarının altında tanımlayın ve ekranı
`.auth(...)` satırından sonra ekleyin:

```rust fragment
// src/admin.rs
mod posts;

// in panel(), after .auth(larakit::auth::<User>()):
.screen(posts::resource())
```
<!-- /rust -->

**Görmeniz gereken:** menüde sayfa ikonuyla "Posts". `/admin/posts` adresini açar: Title, Author, Status ve Created
başlıklı bir tablo ve henüz yazı olmadığı için "Nothing found.". Bir sonraki adım, yazı yazmak için bir form ekler.

Bir değişiklikten sonra uygulama başlamazsa `laravel dev` terminali nedenini gösterir. Panel başlarken her sütunu
kontrol eder: modelde olmayan bir anahtar, sütunu adlandıran bir mesajla uygulamayı durdurur.

## 4. Bir form

Form, insanların yazı oluşturmasını ve değiştirmesini sağlar. İki parçası vardır: gönderdiği girdi ve onu kontrol
eden kurallar, ve gösterdiği alanlar. Önce girdi. Bu, uygulamanızın her zamanki doğrulanmış girdisidir:

<!-- go -->
```go
// models/post_input.go
package models

import (
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
)

// PostInput is what the post form sends.
type PostInput struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Status string `json:"status"`
	UserID int64  `json:"user_id"`
}

func (f *PostInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(120)),
		rule.Field(&f.Body, rule.Required, rule.Max(5000)),
		rule.Field(&f.Status, rule.Required, rule.In("draft", "published")),
		rule.Field(&f.UserID, rule.Required, rule.Exists("users", "id")),
	)
}
```

Ardından formu kaynağa ekleyin. `admin/posts.go` dosyasının şimdiki hâlinin tamamı şudur:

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
		).
		Form(func(in models.PostInput, p *models.Post) {
			p.Title, p.Body, p.Status, p.UserID = in.Title, in.Body, in.Status, in.UserID
		},
			larakit.TextInput("title").Required(),
			larakit.Textarea("body").Rows(8).Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Default("draft").Required(),
		)
}
```

`Form`, kontrol edilmiş girdiyi yazıya kopyalayan bir fonksiyon ve alanları alır. Yazıyı Larakit kaydeder.
<!-- /go -->
<!-- rust -->
```rust
// src/models/post_input.rs
/// What the post form sends.
#[laravel::input]
#[validate(anyone)]
pub struct PostInput {
    #[validate(required, max_length(120))]
    pub title: String,
    #[validate(required, max_length(5000))]
    pub body: String,
    #[validate(required, one_of(["draft", "published"]))]
    pub status: String,
    #[validate(required, exists("users", "id"))]
    pub user_id: u64,
}
```

Bunu da `src/models/mod.rs` dosyasına ekleyin:

```rust fragment
// src/models/mod.rs
mod post;
mod post_input;
mod user;

pub use post::Post;
pub use post_input::PostInput;
pub use user::{User, UserFactory};
```

Ardından formu kaynağa ekleyin. `src/admin/posts.rs` dosyasının şimdiki hâlinin tamamı şudur:

```rust
// src/admin/posts.rs
use larakit::{Choice, Resource, Select, SelectFrom, TextInput, Textarea, badge, items, text};
use laravel::model::{create, update};

use crate::models::{Post, PostInput, User};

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
        .form(
            items![
                TextInput::make(Post::title).required(),
                Textarea::make(Post::body).rows(8).required(),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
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
}
```

`.form(...)`, alanları, kontrol edilmiş girdiden bir yazı oluşturan bir closure'ı ve bir yazıyı güncelleyen bir
closure'ı alır.
<!-- /rust -->

**Görmeniz gereken:** tablonun üstünde bir "New" butonu. `/admin/posts/create` adresinde Title, Body, Author ve
Draft ile başlayan Status alanlarıyla "Create post" formunu açar. "Author", siz yazarken kullanıcıları ada göre
arayan bir seçim kutusudur. Bir yazı yazın, yazar olarak kendinizi seçin ve "Create" butonuna basın. Pencere kapanır
ve yazı tabloda görünür. Her satırda, aynı formu `/admin/posts/1/edit` gibi bir adreste açan bir "Edit" butonu
vardır.

Başlık boşken "Create" butonuna basın: form açık kalır ve başlığın altında bir mesaj çıkar. Kurallar sunucuda
çalışır. Bir alanı zorunlu işaretlemek tarayıcıda yalnızca bir yıldız gösterir; asıl önemli olan girdinin
kurallarıdır.

<img alt="Bölümleri, bir toggle'ı ve bir dosya bırakma alanı olan bir düzenleme formu" src="../../images/form.png">

Form tablonun üstünde bir pencerede açılır. Bunun yerine bir çekmecede ya da kendi sayfasında da açılabilir; bkz.
[Temalar ve yerleşim](../styling/themes-and-layout.md). [Formlar](../forms/overview.md) ve [Alanlar](../forms/fields/overview.md)
bölümleri, sekmeleri ve her alan türünü anlatır.

## 5. Arama, sıralama ve bir filtre

Aranacak bir şey olsun diye iki üç yazı daha yazın. Ardından başlığı aranabilir ve sıralanabilir yapın, durumu
renklendirin ve tarihi "ne kadar önce" olarak gösterin. Sütunları şunlarla değiştirin:

```go fragment
Columns(
	larakit.Text("title", "Title").Sortable().Searchable(),
	larakit.Text("user.name", "Author"),
	larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
	larakit.Text("created_at", "Created").Since().Sortable(),
).
```

```rust fragment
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
```

Ardından sütunlardan sonra en yeniyi başa alan sıralamayı ve yazıları duruma göre seçen bir filtreyi ekleyin. Bir
anahtarın önündeki `-`, en yeni önce demektir:

```go fragment
DefaultSort("-created_at").
Filters(
	larakit.SelectFilter[models.Post]("status", "Status",
		larakit.Choice{Value: "draft", Label: "Draft"},
		larakit.Choice{Value: "published", Label: "Published"}),
).
```

```rust fragment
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
```

<!-- go -->
Son olarak, yazıların panelin üstündeki arama kutusunda da çıkması için `Icon("file")` sonrasına
`GloballySearchable()` ekleyin. Bunlar yeni bir import istemez.
<!-- /go -->
<!-- rust -->
Son olarak, yazıların panelin üstündeki arama kutusunda da çıkması için `.icon("file")` sonrasına
`.globally_searchable()` ekleyin. `select_filter` ve `Choice` yenidir: onları `use larakit::{...}` satırına ekleyin.
<!-- /rust -->

**Görmeniz gereken:** tablonun üstünde bir arama kutusu. Title ya da Created başlığına tıklamak o sütuna göre
sıralar, ikinci tıklama sırayı tersine çevirir. Durum sarı ya da yeşil bir rozettir ve tarih "5 minutes ago" diye
okunur. Arama kutusunun sağındaki filtre butonu taslakları ya da yayımlanmış yazıları seçer ve adres de onu izler:
`/admin/posts?filter.status=draft` taslakları açar, böylece onlara bağlantı verebilirsiniz. ⌘K ya da Ctrl+K,
yazıları başlığa göre bulan panel aramasını açar.

[Sütunlar](../tables/columns/overview.md) her sütun türünü ve biçimini listeler; [Filtreler](../tables/filters/overview.md)
tarih, evet/hayır ve kendi filtrelerinizi anlatır.

## 6. Yayımlayan bir buton

Bir aksiyon, her satırdaki bir butondur. Bu buton bir taslağı yayımlar. Yetkilendirmesi butonun hangi yazılarda
görüneceğine karar verir ve butona basıldığında sunucu bunu yeniden kontrol eder. Onu formdan sonra ekleyin:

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

<!-- go -->
Dört import ister: `context`, `time`, `github.com/larakitdev/larakit-go/action` ve `go.laravel.com/model`. Aşağıdaki
tam dosyada hepsi var.
<!-- /go -->
<!-- rust -->
İki import ister: `use larakit::action::Action;` ve `use laravel::time::Timestamp;`. Aşağıdaki tam dosyada ikisi de
var.
<!-- /rust -->

**Görmeniz gereken:** her taslakta "Edit" butonunun yanında bir "Publish" butonu. Önce "Publish this post?" diye
sorar. Çalıştıktan sonra sağ üstte "Published." mesajı çıkar, rozet yeşile döner ve buton o satırdan kalkar.

[Aksiyonlar](../actions/overview.md) birden çok kayıt için aksiyonları, tablonun üstündeki aksiyonları ve kendi formu
olan aksiyonları anlatır.

## Dosyanın tamamı

<!-- go -->
Bu, kopyalanmaya hazır `admin/posts.go` dosyasının tamamıdır. Yukarıdaki bir adım build olmazsa dosyanızı bununla
karşılaştırın.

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
			larakit.TextInput("title").Required(),
			larakit.Textarea("body").Rows(8).Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft"},
				larakit.Choice{Value: "published", Label: "Published"},
			).Default("draft").Required(),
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
```

Bu rehberin dosyaları `database/migrations/…_create_posts_table.go`, `models/post.go`, `models/post_input.go`,
`admin/posts.go` ve `admin/admin.go` içindeki `Screens` satırıdır.
<!-- /go -->
<!-- rust -->
Bu, kopyalanmaya hazır `src/admin/posts.rs` dosyasının tamamıdır. Yukarıdaki bir adım build olmazsa dosyanızı bununla
karşılaştırın.

```rust
// src/admin/posts.rs
use larakit::action::Action;
use larakit::{
    Choice, Resource, Select, SelectFrom, TextInput, Textarea, badge, items, select_filter, text,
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
                TextInput::make(Post::title).required(),
                Textarea::make(Post::body).rows(8).required(),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft"),
                        Choice::new("published", "Published"),
                    ])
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
```

Bu rehberin dosyaları `database/migrations/…_create_posts_table.rs`, `src/models/post.rs`,
`src/models/post_input.rs`, `src/models/mod.rs`, `src/admin/posts.rs` ve `src/admin.rs` içindeki iki satırdır.
<!-- /rust -->

## Bir dahaki sefere, kısa yol

Bir sonraki modeliniz için modeli ve migration'ını 1. ve 2. adımlardaki gibi yazın, sonra kaynağı modelin
alanlarından komut satırına yazdırın:

```bash
npx larakit make resource Category
```

`Category` modelini kaynak kodundan okur ve her alanı için bir sütunu olan bir tablo, insanların doldurduğu her alan
için bir alanı olan bir form yazar: metin, evet ya da hayır, sayılar, tarihler ve bir belongs-to için ilişkili satırın
seçimi.

<!-- go -->
Kaynağı kendine ait bir klasöre, `category` paketine yazar: `admin/resources/category/resource.go` dosyasında
`category` adında bir ekran olan `Resource()` fonksiyonu, `table.go` dosyasında sütunları, `form.go` dosyasında da
alanları vardır. Form, varsa yukarıdaki `PostInput` gibi `models.CategoryInput`'u, yoksa `form.go`'nun zorunlu alanlar
için bir `Rules` metoduyla yazdığı bir `Input`'u gönderir. Modelin aynı adlı alanına giden bir girdi alanı `fill`
istemez. `admin/admin.go` değişmez: komut `category.Resource()`'u, `discoveredScreens()` fonksiyonunu panelin
`Screens` alanında tuttuğu `admin/discovered.go` içinde listeler.
<!-- /go -->
<!-- rust -->
Kaynağı kendine ait bir klasöre, `resources::category` modülüne yazar: `src/admin/resources/category/mod.rs`
dosyasında `category` adında bir ekran olan `resource()` fonksiyonu, `table.rs` dosyasında sütunları, `form.rs`
dosyasında da alanları ve bir kategoriyi oluşturan ve güncelleyen fonksiyonlar vardır. Form, varsa yukarıdaki
`PostInput` gibi `crate::models`'in `CategoryInput`'unu, yoksa `form.rs`'nin yazdığı bir `Input`'u gönderir.
`src/admin.rs` değişmez: komut onu `src/admin/resources/mod.rs` içinde `pub mod category;` ile, panelin
`.discovered()` ile eklediği `src/admin/discovered.rs` içinde de `.screen(resources::category::resource())` ile
listeler.
<!-- /rust -->

Dosyalar bir başlangıçtır: istemediğiniz sütunları ve alanları silin, verinizin ihtiyaç duyduğu kuralları ekleyin. Bu
rehberin yazısı için `npx larakit make resource Post`, 4. adımın alanlarını, durum için bir metin girişi ve yazar için
"User" ile yazar ve `PostInput`'u gönderir.

Bu rehber yazıları tek dosyada, elle kaydederek tuttu; bu da aynı şekilde çalışır. Kaynak büyüdükçe klasör, tabloya,
forma ve kaynağın kendi sayfalarına kendi dosyalarını verir; panel de onu kendine ait bir satır olmadan bulur. Klasöre
elle ya da bir AI agent'ının yazdığı bir kaynak `npx larakit discover` ile listeye girer. Bkz. [make](../cli/make.md).

## Sırada ne var

- [Kendi sayfanız](custom-page.md): kendi React bileşeninizin çizdiği bir yazarlar sayfası.
- [Bir pano](dashboard.md): ilk sayfada yazı sayıları, bir grafik ve son yazılar.
- [Roller](roles.md): bir editörün geri kalanı görmeden yazı yazmasını sağlayın.
- Bir ekranın yapabildiği her şey için [Kaynaklar](../resources/overview.md), [Tablolar](../tables/overview.md),
  [Formlar](../forms/overview.md) ve [Aksiyonlar](../actions/overview.md); örneğin
  [Dosya yükleme](../forms/file-uploads.md) ile her yazı için bir kapak resmi.
