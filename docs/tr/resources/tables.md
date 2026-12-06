---
title: Tablolar
description: Bir kaynağın tablosunda sıralama, arama, sayfalar, sekmeler, gruplama, yeniden sıralama, CSV dışa ve içe aktarma ile diğer ayarlar.
---

# Tablolar

Her kaynak kayıtlarını bir tabloda gösterir. Hiçbir ayar yapmasanız da tabloda 25 kayıtlık sayfalar, tıklanınca
kaydı açan satırlar, [toplu aksiyonlar](actions.md) için onay kutuları bulunur; telefonda da her kayıt bir karta
dönüşür. Bu sayfa neleri değiştirebileceğinizi anlatır: sıralama, arama, sayfalar, sekmeler, gruplama, yeniden
sıralama, CSV dosyaları ve tablonun görünümü. [Sütunların](columns.md) ve [filtrelerin](filters.md) kendi sayfaları
var.

<img alt="Demo mağazanın siparişler tablosu" src="../../images/table.png">

## Eksiksiz bir tablo

Bu yazılar tablosu sıralanır ve aranır, en yeni yazılarla başlar, yayımlanmış yazılar ve taslaklar için sekmeleri
vardır, satırlarını duruma göre gruplayabilir ve bir CSV dosyası olarak indirilebilir.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts, blogun yazılarının tablosudur.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author").Sortable().Searchable(),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("views", "Views").Number(0).End().Sortable(),
			larakit.Text("published_at", "Published").Date().Sortable(),
			larakit.Text("created_at", "Created").DateTime().Hidden(),
		).
		DefaultSort("-published_at").
		PerPage(25, 50, 100).
		Tabs(
			larakit.NewTab[models.Post]("all", "All").Default(),
			larakit.NewTab[models.Post]("published", "Published").Icon("check").Color("success").
				Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
					return q.WhereEq("status", "published")
				}),
			larakit.NewTab[models.Post]("drafts", "Drafts").Color("warning").
				Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
					return q.WhereEq("status", "draft")
				}),
		).
		Groups(larakit.GroupBy{Key: "status", Label: "Status", Collapsible: true}).
		Exportable().
		Striped().
		Empty("No posts yet", "Write the first one with New.")
}
```

```rust
// src/admin/posts.rs
use larakit::{GroupBy, Resource, Tab, badge, contains, text};
use laravel::db;
use laravel::model::Relation;

use crate::models::{Post, User};

/// Blogun yazılarının tablosu.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone())
                .sortable_by(|| {
                    db::table("users")
                        .select([User::name])
                        .filter(User::id.eq(Post::user_id))
                })
                .searchable_by(|text| Post::user.exists_where(contains(User::name, text))),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("views", "Views", |p: &Post| p.views)
                .number(0)
                .end()
                .sortable(Post::views),
            text("published_at", "Published", |p: &Post| {
                p.published_at.map(|t| t.to_string())
            })
            .date()
            .sortable(Post::published_at),
            text("created_at", "Created", |p: &Post| p.created_at.to_string())
                .date_time()
                .hidden(),
        ])
        .default_sort("-published_at")
        .per_page([25, 50, 100])
        .tabs([
            Tab::new("all", "All").default(),
            Tab::new("published", "Published")
                .icon("check")
                .color("success")
                .query(|q| q.filter(Post::status.eq("published"))),
            Tab::new("drafts", "Drafts")
                .color("warning")
                .query(|q| q.filter(Post::status.eq("draft"))),
        ])
        .groups([GroupBy::new("status", "Status").collapsible(true)])
        .exportable()
        .striped()
        .empty("No posts yet", "Write the first one with New.")
}
```

`/admin/posts` adresinde tablo en yeni yazıları başta, sayfa başına 25 yazı olarak gösterir. Üstünde her biri kendi
sayısıyla All, Published ve Drafts sekmeleri, bir arama kutusu ve gruplama, gizli Created sütunu ve Export CSV için
butonlar vardır. Title, Author, Views ve Published başlıkları tabloyu sıralar. Her seçim adrese yazılır, örneğin
`/admin/posts?tab=drafts&sort=title`; böylece tarayıcının geri butonu da paylaşılan bir bağlantı da aynı görünümü
açar.

## Sıralama

Sıralanabilir bir sütunun başlığında bir buton bulunur. Bir tıklama tabloyu o sütuna göre sıralar, ikinci tıklama
sırayı tersine çevirir.

<!-- go -->
`Sortable`, sütunun anahtarına göre sıralar. `user.name` gibi bir anahtar, her adım bir `belongs_to` ilişkisi olduğu
sürece ilişkili değere göre sıralar.

```go fragment
larakit.Text("title", "Title").Sortable()
larakit.Text("user.name", "Author").Sortable()
```
<!-- /go -->
<!-- rust -->
`sortable` modelin sütununu alır, böylece derleyici sütunun var olduğunu denetler. İlişkili bir değer için
`sortable_by`, geçerli satır için o tek değeri seçen bir sorgu alır.

```rust fragment
text("title", "Title", |p: &Post| p.title.clone()).sortable(Post::title)
text("user.name", "Author", |p: &Post| p.user.name.clone()).sortable_by(|| {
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
larakit.Text("title", "Title").Searchable()
larakit.Text("user.name", "Author").Searchable()
```
<!-- /go -->
<!-- rust -->
`searchable` modelin bir metin sütununu alır. `searchable_by` ise kendi koşulunuzu alır; örneğin ilişkili bir satır
üzerindeki bir koşul. `larakit::contains`, bir metin sütununun metni büyük-küçük harf ayırmadan içermesi koşuludur.

```rust fragment
text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title)
text("user.name", "Author", |p: &Post| p.user.name.clone())
    .searchable_by(|text| Post::user.exists_where(contains(User::name, text)))
```

`exists_where`, `laravel::model::Relation` trait'inden, `db::table` ise `laravel::db` modülünden gelir.
<!-- /rust -->

Arama her satırı okur. Çok sayıda kayıtla aramayı nasıl hızlı tutacağınızı [Büyük tablolar](../performance.md)
açıklar. Her ekranın kayıtlarında aynı anda aramak için [genel aramaya](overview.md#genel-arama) bakın.

## Sayfalar

Aksini söylemezseniz bir sayfada 25 kayıt bulunur. Bir boyut listesi kullanıcıların seçmesini sağlar; tablo
listedeki ilk boyutla başlar. Varsayılan bir boyut, listeden başka bir boyutla başlatır. Listesiz, tek başına
varsayılan boyut ise seçenek sunmadan boyutu belirler. Bir sayfada 1 ile 500 arası kayıt olur.

```go fragment
PerPage(10, 25, 50).DefaultPerPage(25)
```

```rust fragment
.per_page([10, 25, 50]).default_per_page(25)
```

Alt kısım sayfayı, kayıt sayısını ve seçilecek boyutu gösterir. Adresi `?page=2&perPage=50` biçimindedir.

## Sekmeler

Sekmeler tablonun üstünde durur. Her biri tabloyu kendi sorgusuyla daraltır ve seçili arama ve filtrelerle sayılmış
kayıt sayısını gösterir. Önce varsayılan sekme açılır; yoksa ilk sekme. Bir sekmenin rengi bir tondur: `gray`,
`primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal` ya da `cyan`.

```go fragment
larakit.NewTab[models.Post]("drafts", "Drafts").
	Icon("edit").
	Color("warning").
	Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.WhereEq("status", "draft")
	})
```

```rust fragment
Tab::new("drafts", "Drafts")
    .icon("edit")
    .color("warning")
    .query(|q| q.filter(Post::status.eq("draft")))
```

Bir sekmenin adresi `?tab=drafts` biçimindedir. Varsayılan sekme adrese yazılmaz.

## Gizlenebilen sütunlar

Açılıp kapatılabilir (toggleable) bir sütunu, tablonun üstündeki Columns butonuyla herkes kendisi için gizleyebilir.
Gizli (hidden) bir sütun da aynısını yapar, ama gizli başlar. Tarayıcı her kişinin seçimini hatırlar.

```go fragment
larakit.Text("category.name", "Category").Toggleable()
larakit.Text("created_at", "Created").DateTime().Hidden()
```

```rust fragment
text("views", "Views", |p: &Post| p.views).toggleable()
text("created_at", "Created", |p: &Post| p.created_at.to_string())
    .date_time()
    .hidden()
```

Columns butonu yalnızca tabloda böyle bir sütun varsa görünür.

## Satırları gruplama

Gruplar, satırların bir sütuna göre, her değer için bir başlıkla gruplanmasını sağlar. Daraltılabilir (collapsible)
bir grup katlanabilir. Varsayılan bir grup, tabloyu `"asc"` ya da `"desc"` yönünde, zaten gruplanmış olarak açar.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	Groups(
		larakit.GroupBy{Key: "status", Label: "Status", Collapsible: true},
		larakit.GroupBy{Key: "user.name", Label: "Author"},
	).
	DefaultGroup("status", "asc")
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .groups([
        GroupBy::new("status", "Status").collapsible(true),
        GroupBy::new("user.name", "Author"),
    ])
    .default_group("status", "asc")
```

Satırlar önce gruba göre sıralanır, böylece bir grubun satırları bir arada kalır. Adres
`?group=status&groupDir=desc` biçimindedir.

## Satırları yeniden sıralama

Yeniden sıralanabilir (reorderable) bir tablonun bir Reorder butonu vardır. Bu açıkken kullanıcılar satırları
sürükleyerek yeni bir sıraya koyar; Larakit de modelin bir tamsayı sütununa tek bir transaction içinde 1, 2, 3 diye
yazar. Tablonun sırayı göstermesi için onu bu sütuna göre sıralayın.

<!-- go -->
```go
// admin/categories.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Categories, blogun kategorileridir; kullanıcıların sürükleyerek verdiği sırayla.
func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Icon("folder").
		Columns(
			larakit.Text("name", "Name").Searchable(),
			larakit.Text("slug", "Slug"),
			larakit.Text("sort", "Order").Sortable(),
		).
		DefaultSort("sort").
		PerPage(500).
		Reorderable("sort")
}
```
<!-- /go -->
<!-- rust -->
```rust
// src/admin/categories.rs
use larakit::{Resource, text};

use crate::models::Category;

/// Blogun kategorileri; kullanıcıların sürükleyerek verdiği sırayla.
pub fn resource() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .icon("folder")
        .columns([
            text("name", "Name", |c: &Category| c.name.clone()).searchable(Category::name),
            text("slug", "Slug", |c: &Category| c.slug.clone()),
            text("sort", "Order", |c: &Category| c.sort).sortable(Category::sort),
        ])
        .default_sort("sort")
        .per_page([500])
        .reorderable(Category::sort)
}
```

Sırayı kendiniz yazmak için `reorderable_with`, sütunu ve kayıtların anahtarlarını yeni sıralarıyla alan async bir
fonksiyonu alır.
<!-- /rust -->

Yeniden sıralama, gösterdiği sayfanın satırlarını 1'den başlayarak numaralar; bu yüzden örnekteki 500 kayıtlık
sayfa gibi, tüm kayıtları tek sayfada tutun. Ekranın `update` iznini ve yeri değişen her kayıt için değiştirme
kuralını gerektirir.

## CSV dışa aktarma ve içe aktarma

Dışa aktarılabilir (exportable) bir tablonun bir **Export CSV** butonu vardır. Bu buton tablonun sekmesi, araması,
filtreleri ve sıralamasıyla bulduğu her kaydı, her kayıt için bir satır ve her tablo sütunu için bir sütun olarak
indirir. Satırlar işaretliyken toplu aksiyon çubuğunda da yalnızca onlar için bir Export CSV bulunur. Dosya bir
byte-order mark ile başlar, böylece hesap tablosu programları aksanlı harfleri doğru okur. `=`, `+`, `-` ya da `@` ile
başlayan bir değerin önüne `'` eklenir, böylece hesap tablosu onu formül olarak çalıştırmaz.

İçe aktarılabilir (importable) bir tablonun bir **Import CSV** butonu vardır. Kullanıcılar en fazla 10 MB ve 5.000
satırlık bir dosya seçer. Dosyanın ilk satırı sütunları anahtarlarıyla ya da etiketleriyle adlandırır. Fonksiyonunuz
her satırı anahtardan metne bir map olarak alır ve kaydeder; döndürdüğü bir hata satırın numarasının yanında
gösterilir, diğer satırlar yine de içe aktarılır.

```go
// admin/categories.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Categories, CSV dosyası olarak indirilip yüklenebilir.
func Categories() *larakit.Resource[models.Category] {
	return larakit.For[models.Category]("categories", "Categories").
		Columns(
			larakit.Text("name", "Name").Sortable().Searchable(),
			larakit.Text("slug", "Slug"),
		).
		Exportable().
		Importable([]larakit.ImportColumn{
			{Key: "name", Label: "Name", Required: true},
			{Key: "slug", Label: "Slug", Required: true},
		}, func(ctx context.Context, row map[string]string) error {
			return model.Create(ctx, &models.Category{Name: row["name"], Slug: row["slug"]})
		})
}
```

```rust
// src/admin/categories.rs
use larakit::{ImportColumn, Resource, text};
use laravel::model::create;

use crate::models::Category;

/// Kategoriler CSV dosyası olarak indirilip yüklenebilir.
pub fn resource() -> Resource<Category> {
    Resource::new("categories", "Categories", Category::query)
        .columns([
            text("name", "Name", |c: &Category| c.name.clone())
                .sortable(Category::name)
                .searchable(Category::name),
            text("slug", "Slug", |c: &Category| c.slug.clone()),
        ])
        .exportable()
        .importable(
            [
                ImportColumn::new("name", "Name").required(),
                ImportColumn::new("slug", "Slug").required(),
            ],
            |row| async move {
                create!(Category {
                    name: row.get("name").cloned().unwrap_or_default(),
                    slug: row.get("slug").cloned().unwrap_or_default(),
                    sort: 0,
                })
                .await?;
                Ok(())
            },
        )
}
```

Zorunlu bir sütunu olmayan bir dosya, hiçbir satırı okunmadan reddedilir. Dışa aktarma, ekranın `view` iznini
gerektirir ve ekranın [sorgusuna](overview.md#ekrann-eritii-kaytlar) uyar. İçe aktarma `create` iznini ve oluşturma
kuralını gerektirir.

## Bir kaydı açmak

Bir satıra tıklamak kaydı açar: kaynak görüntülenebilirse [görüntüleme sayfasını](overview.md#grntleme-sayfas),
değilse kişi kaydı değiştirebiliyorsa formunu. Bir butona, bir bağlantıya ya da kopyalanabilir bir değere tıklamak
bunun yerine kendi işini yapar; metin seçmek de öyle.

Kayıt kendi adresinde açılır, örneğin `/admin/posts/7/edit`. Nerede açılacağı (bir dialog içinde, bir drawer içinde
ya da kendi sayfasında) panelin bir ayarıdır. Bkz. [Temalar ve layout](../panel/themes-and-layout.md).

## View ve Edit butonları

Kişi kaydı değiştirebiliyorsa her satırda bir Edit butonu, kaynak görüntülenebilirse bir View butonu bulunur.
Görünümlerini değiştirebilirsiniz. Boş bıraktığınız alanlar butonun mevcut değerini korur.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	ViewButton(larakit.Button{InMenu: true}).
	EditButton(larakit.Button{Label: "Change", Icon: "edit", Color: "primary"})
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .view_button(Button {
        in_menu: true,
        ..Button::default()
    })
    .edit_button(Button {
        label: "Change",
        icon: "edit",
        color: "primary",
        ..Button::default()
    })
```

<!-- go -->
| Alan | Ne yapar |
|---|---|
| `Label` | Metin. |
| `Icon` | İkon, örneğin `eye` ya da `edit`. |
| `Color` | İkonun ve metnin rengi; yukarıdaki tonlardan biri. |
| `Variant` | Stil: `solid`, `soft`, `outline`, `ghost` ya da `link`. |
| `Size` | `xs`, `sm`, `md` ya da `lg`. |
| `IconOnly` | Yalnızca ikonu gösterir; etiket tooltip olur. |
| `NoIcon` | Yalnızca etiketi gösterir. |
| `InMenu` | Butonu satırın ⋮ menüsüne koyar. |

Bir buton hem `IconOnly` hem `NoIcon` olamaz.
<!-- /go -->
<!-- rust -->
| Alan | Ne yapar |
|---|---|
| `label` | Metin. |
| `icon` | İkon, örneğin `eye` ya da `edit`. |
| `color` | İkonun ve metnin rengi; yukarıdaki tonlardan biri. |
| `variant` | Stil: `solid`, `soft`, `outline`, `ghost` ya da `link`. |
| `size` | `xs`, `sm`, `md` ya da `lg`. |
| `icon_only` | Yalnızca ikonu gösterir; etiket tooltip olur. |
| `no_icon` | Yalnızca etiketi gösterir. |
| `in_menu` | Butonu satırın ⋮ menüsüne koyar. |

Bir buton hem `icon_only` hem `no_icon` olamaz.
<!-- /rust -->

Bir kayıt için kendi butonlarınız [aksiyonlardır](actions.md); onlar da aynı şekilde yerleştirilip renklendirilebilir.

## Toplu aksiyonlar

Her satırın bir onay kutusu vardır. Bazıları işaretlenince bir çubuk toplu aksiyonları gösterir. Bütün bir sayfa
işaretlendiğinde bir bağlantı, arama ve filtrelerin bulduğu her kaydı, her sayfada seçer. Silinebilir bir kaynağın
toplu bir Delete aksiyonu vardır. Kendinizinkini nasıl ekleyeceğinizi [Aksiyonlar](actions.md) gösterir.

## Görünüm

<!-- go -->
| Metot | Ne yapar |
|---|---|
| `Striped()` | Her ikinci satıra bir arka plan verir. |
| `Poll(30 * time.Second)` | Tarayıcı sekmesi görünürken tabloyu belirli aralıklarla yeniden yükler. En kısa aralık bir saniyedir. |
| `Empty(heading, description)` | Boş bir tablonun ne diyeceği. Varsayılanı "Nothing found." |
| `TextButtons()` | Tablonun üstündeki, aksi halde ikon olan Filters ve Columns gibi butonları yazıyla gösterir. |
| `IconActions()` | Bir satırın butonlarını yalnızca ikon olarak gösterir. İkonu olmayan bir buton metnini korur. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `striped()` | Her ikinci satıra bir arka plan verir. |
| `poll(Duration::from_secs(30))` | Tarayıcı sekmesi görünürken tabloyu belirli aralıklarla yeniden yükler. En kısa aralık bir saniyedir. |
| `empty(heading, description)` | Boş bir tablonun ne diyeceği. Varsayılanı "Nothing found." |
| `text_buttons()` | Tablonun üstündeki, aksi halde ikon olan Filters ve Columns gibi butonları yazıyla gösterir. |
| `icon_actions()` | Bir satırın butonlarını yalnızca ikon olarak gösterir. İkonu olmayan bir buton metnini korur. |
<!-- /rust -->

## Telefonlar

Dar bir ekranda her kayıt, her satırında bir etiket ve bir değer olan bir karta dönüşür. Bunun için hiçbir şey
ayarlamanız gerekmez.

## Tabloyu kendiniz çizmek

Larakit tabloyu kendi React bileşenleriyle çizer; bir uygulama bunları kendi bileşenleriyle değiştirebilir: tüm
`table`, her `cell`, `filters`, `pagination`, `tabs`, `empty` durumu ve her `badge`. Bir sütunun hücrelerinin de
kendi bileşeni olabilir. Nasıl yapılacağını [Layout parçaları](../panel/parts.md), bir sütunun kendi bileşenini de
[Sütunlar](columns.md#kendi-hcreleriniz) anlatır.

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
| `filter.<name>` | Bir filtrenin değerini. Her türün nasıl yazıldığını [Filtreler](filters.md#adresler) gösterir. |

Bir [pano](../dashboards.md) üzerindeki bağlantı, adresi panelin yolundan sonrası olarak verir; örneğin
`posts?filter.status=draft`. Bilinmeyen bir sekme, filtre ya da değer reddedilir; sıralanamayan bir sütuna göre
sıralama ise yok sayılır.

## Bir tablodaki her şey

<!-- go -->
| Kaynaktaki metot | Bölüm |
|---|---|
| `DefaultSort(key)` | [Sıralama](#sralama) |
| `PerPage(sizes...)`, `DefaultPerPage(n)` | [Sayfalar](#sayfalar) |
| `NewTab[T](name, label)` ve onun `Icon`, `Color`, `Default`, `Query` metotlarıyla `Tabs(tabs...)` | [Sekmeler](#sekmeler) |
| `Groups(groups...)`, `DefaultGroup(key, dir)` | [Satırları gruplama](#satrlar-gruplama) |
| `Reorderable(column)` | [Satırları yeniden sıralama](#satrlar-yeniden-sralama) |
| `Exportable()`, `Importable(columns, fn)` | [CSV dışa aktarma ve içe aktarma](#csv-da-aktarma-ve-ie-aktarma) |
| `ViewButton(b)`, `EditButton(b)` | [View ve Edit butonları](#view-ve-edit-butonlar) |
| `Striped()`, `Poll(d)`, `Empty(heading, text)`, `TextButtons()`, `IconActions()` | [Görünüm](#grnm) |
| Bir sütunda `Sortable()`, `Searchable()`, `Toggleable()`, `Hidden()` | [Sütunlar](columns.md) |
<!-- /go -->
<!-- rust -->
| Kaynaktaki metot | Bölüm |
|---|---|
| `default_sort(key)` | [Sıralama](#sralama) |
| `per_page(sizes)`, `default_per_page(n)` | [Sayfalar](#sayfalar) |
| `Tab::new(name, label)` ve onun `icon`, `color`, `default`, `query` metotlarıyla `tabs(tabs)` | [Sekmeler](#sekmeler) |
| `groups(groups)`, `default_group(key, dir)` | [Satırları gruplama](#satrlar-gruplama) |
| `reorderable(column)`, `reorderable_with(column, save)` | [Satırları yeniden sıralama](#satrlar-yeniden-sralama) |
| `exportable()`, `importable(columns, save)` | [CSV dışa aktarma ve içe aktarma](#csv-da-aktarma-ve-ie-aktarma) |
| `view_button(b)`, `edit_button(b)` | [View ve Edit butonları](#view-ve-edit-butonlar) |
| `striped()`, `poll(d)`, `empty(heading, text)`, `text_buttons()`, `icon_actions()` | [Görünüm](#grnm) |
| Bir sütunda `sortable`, `sortable_by`, `searchable`, `searchable_by`, `toggleable`, `hidden` | [Sütunlar](columns.md) |
<!-- /rust -->
