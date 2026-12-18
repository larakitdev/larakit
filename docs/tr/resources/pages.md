---
title: Bir kaynağın kendi sayfaları
description: Bir kaynağın liste, form ya da görüntüleme sayfasını kendi React bileşeninizle çizin ve her kayda kendi sayfalarını verin.
---

# Bir kaynağın kendi sayfaları

Bir kaynağın sayfalarını uygulamanızın bir bileşeni çizebilir, her kaydın da kendi sayfaları olabilir.

## Bir kaynağın sayfalarını kendiniz çizmek

Bir kaynağın kendine ait dört sayfası vardır: liste, kayıt oluşturan form, bir kaydı düzenleyen form ve görüntüleme
sayfası. Bunlardan herhangi birini uygulamanızın bir React bileşeni çizebilir. Bileşen Larakit'in sayfasını sarar ve
çevresine ihtiyacınız olanı ekler; örneğin bir siparişin formunun üstüne bir özet ya da onu gönderen bir buton.

Bileşeni ve sayfayı komut satırı yazar, sayfayı da kaynağa ekler:

```bash
npx larakit make page Edit --resource orders --type edit
```

<!-- go -->
Komut `resources/js/larakit/components/orders/Edit.tsx` dosyasını yazar, sayfayı
`admin/resources/orders/pages/edit.go` içine yazar ve `admin/resources/orders/resource.go` içindeki kaynağa,
`larakit.For[...](...)` çağrısının hemen ardına `Pages(pages.Edit())` ekler:

```go fragment
larakit.For[models.Order]("orders", "Orders").
	Pages(pages.Edit()).
	Form(fill, larakit.TextInput("number"), larakit.TextInput("status"))
```

Sayfa hangi sayfa olduğunu ve onu hangi bileşenin çizdiğini söyler:

```go
// admin/resources/orders/pages/edit.go
package pages

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Edit, bir siparişin düzenleme sayfasıdır. Onu resources/js/larakit/components/orders/Edit.tsx çizer.
func Edit() *larakit.ResourcePage[models.Order] {
	return larakit.EditPage[models.Order]("orders/Edit")
}
```

Komutun yazdığı dosyada bir de `Load` vardır; sayfaya açıldığı zamanı gönderir. Ne yaptığını
[Sayfanın verisi](#sayfann-verisi) anlatır.

`ListPage`, `CreatePage`, `EditPage` ve `ViewPage` dört sayfayı kurar, `larakit.ResourcePages` de adlarını listeler:
`list`, `create`, `edit` ve `view`. `Pages` bunlardan herhangi birini alır, her sayfayı bir kez. `Pages`'i ikinci kez
çağırmak, tıpkı `Columns`'u ikinci kez çağırmak gibi, ilk çağrının sayfalarının yerine geçer. Bir sayfa kendi dosyası
olmadan yerinde de yazılabilir: `Pages(larakit.EditPage[models.Order]("orders/Edit"))`.
<!-- /go -->
<!-- rust -->
Komut `resources/js/larakit/components/orders/Edit.tsx` dosyasını yazar, sayfayı
`src/admin/resources/orders/pages/edit.rs` içine, `pages/mod.rs` içindeki `pub mod edit;` satırıyla birlikte yazar ve
`src/admin/resources/orders/mod.rs` içindeki kaynağa `mod pages;` satırını ve `Resource::new(...)` çağrısının hemen
ardına `.pages([pages::edit::page()])` ekler:

```rust fragment
Resource::new("orders", "Orders", Order::query)
    .pages([pages::edit::page()])
    .form(fields, create, update)
```

Sayfa hangi sayfa olduğunu ve onu hangi bileşenin çizdiğini söyler:

```rust
// src/admin/resources/orders/pages/edit.rs
use larakit::ResourcePage;

use crate::models::Order;

/// Bir siparişin düzenleme sayfası. Onu resources/js/larakit/components/orders/Edit.tsx çizer.
pub fn page() -> ResourcePage<Order> {
    ResourcePage::edit("orders/Edit")
}
```

Komutun yazdığı dosyada bir de `.load(...)` vardır; sayfaya açıldığı zamanı gönderir. Ne yaptığını
[Sayfanın verisi](#sayfann-verisi) anlatır.

`ResourcePage::list`, `create`, `edit` ve `view` dört sayfayı kurar, `larakit::RESOURCE_PAGES` de adlarını listeler:
`list`, `create`, `edit` ve `view`. `.pages([...])` bunlardan herhangi birini alır, her sayfayı bir kez. `.pages`'i
ikinci kez çağırmak, tıpkı `.columns`'u ikinci kez çağırmak gibi, ilk çağrının sayfalarının yerine geçer. Bir sayfa
kendi dosyası olmadan yerinde de yazılabilir: `.pages([ResourcePage::edit("orders/Edit")])`.
<!-- /rust -->

Bunlar kaynağın Larakit'te zaten olan kendi sayfalarıdır. Bir kaydın bunlara ek olarak sahip olduğu sayfalar, örneğin
geçmişi, [bir kaydın sayfalarıdır](#bir-kaydn-sayfalar); panelin kendi sayfaları ise [Sayfalar](../configuration/pages.md)'dır.

Bileşen Larakit'in kendi sayfasını `Default` olarak alır ve istediği yere çizer:

```tsx
// resources/js/larakit/components/orders/Edit.tsx
import type { ResourcePageProps } from '@larakit/react';

/** An order's edit page: a line above Larakit's form, and a Ship button below it. */
export default function Edit({ id, Default, run }: ResourcePageProps) {
    return (
        <div className="space-y-4">
            <p className="muted text-sm">Order {id}</p>
            <Default />
            <button type="button" className="btn" onClick={() => run('ship', id)}>
                Ship
            </button>
        </div>
    );
}
```

Bir siparişin düzenleme sayfasını, `/admin/orders/7/edit` adresini açın. Önce "Order 7", sonra başlığı ve Save
butonuyla Larakit'in formu, en altta da kaynağın `ship` aksiyonunu 7 numaralı siparişte çalıştıran Ship butonu
görünür. Form her zamanki gibi kaydeder, hatalarını gösterir ve kaynağın kurallarına uyar: adresler Larakit'indir,
yalnızca çizim sizindir. Düzenleme ya da görüntüleme sayfasındaki `Default`, kaydın
[ilişki yöneticilerini](relation-managers.md) de içerir.

Bileşeninizin çizdiği bir oluşturma, düzenleme ya da görüntüleme sayfası, panelin formları bir dialog ya da drawer
içinde açılsa bile her zaman kendi başına bir sayfadır. Listenin butonları yine kaydın adresine, örneğin
`/admin/orders/7/edit`'e gider ve o adres bileşeninizi bir sayfa olarak çizer. Sizin çizmediğiniz sayfalar dialog ya
da drawer olarak açılmaya devam eder.

### Bileşenin prop'ları

Bileşenin aldıklarının tipini `@larakit/react`'teki `ResourcePageProps` verir:

| Prop | Ne olduğu |
|---|---|
| `Default` | Larakit'in kendi sayfası: tablosu, araması ve filtreleriyle liste, ya da başlığıyla kaydın formu veya görüntüsü |
| `page` | Bunun hangi sayfa olduğu: `list`, `create`, `edit` ya da `view` |
| `id` | Düzenleme ve görüntüleme sayfalarında kaydın id'si, diğerlerinde `null` |
| `record` | Düzenleme ve görüntüleme sayfalarında kayıt; değerleri ve ziyaretçinin onunla neler yapabileceğiyle |
| `data` | Sayfanın yükleyicisinin gönderdiği, yükleyici yoksa `{}`: bkz. [Sayfanın verisi](#sayfann-verisi) |
| `screen` | Kaynağın tanımı: sütunları, alanları, aksiyonları ve geri kalanı |
| `table`, `query` | Listenin satırları ve toplamları; araması, sıralaması, filtreleri ve sayfası |
| `errors` | Başarısız bir kaydetmeden sonraki alan hataları |
| `run(action, id?)` | Kaynağın aksiyonlarından birini çalıştırır: `id` verilirse bir kaydın aksiyonunu, verilmezse bir başlık aksiyonunu. Aksiyonda varsa onay sorar ve formunu gösterir, mesajı gösterir ve sayfayı yeniden yükler |
| `reload()` | Sayfanın prop'larını, `data` ile birlikte, yeniden yükler |
| `href(to?)` | Kaynağın bir adresi: `href()` liste, `href('/7/edit')` bir kaydın formu |
| `path` | Panelin bulunduğu yer, örneğin `/admin` |

### Sayfanın verisi

Bir sayfa sunucudan kendine ait veri getirebilir, örneğin bir yazının kaç kelime olduğunu. Sayfanın yükleyicisi sayfa
her açıldığında çalışır, bileşen de onun cevabını `data` olarak alır:

```go
// admin/admin.go
package admin

import (
	"context"
	"strings"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Viewable().
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status")).
		Infolist(larakit.TextEntry("title"), larakit.MarkdownEntry("body")).
		Pages(
			larakit.ListPage[models.Post]("posts/List").
				Load(func(ctx context.Context, _ *models.Post) (map[string]any, error) {
					drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
					if err != nil {
						return nil, err
					}
					return map[string]any{"drafts": drafts}, nil
				}),
			larakit.ViewPage[models.Post]("posts/View").
				Load(func(ctx context.Context, post *models.Post) (map[string]any, error) {
					return map[string]any{"words": len(strings.Fields(post.Body))}, nil
				}),
		)
}
```

```rust
// src/admin.rs
use larakit::{MarkdownEntry, Panel, Resource, ResourcePage, TextEntry, text};
use serde_json::json;

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .viewable()
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
        .infolist([
            TextEntry::make(Post::title),
            MarkdownEntry::make(Post::body),
        ])
        .pages([
            ResourcePage::list("posts/List").load(|| async {
                let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
                Ok(json!({ "drafts": drafts }))
            }),
            ResourcePage::view("posts/View").load(|post: Post| async move {
                Ok(json!({ "words": post.body.split_whitespace().count() }))
            }),
        ])
}
```

<!-- go -->
Düzenleme ve görüntüleme sayfalarında `Load`, sayfanın gösterdiği kaydı alır. Kayıt sayfanın bulduğu gibi bulunur:
kaynağın `Query`'si, tenancy'si ve onu kimin görebileceği içinde. Bu yüzden 7 numaralı yazıyı göremeyen bir ziyaretçi
404 alır ve `Load` çalışmaz. Liste ve oluşturma sayfalarında kayıt yoktur, `record` nil'dir. `Load`'dan dönen bir
hata sayfayı başarısız kılar.
<!-- /go -->
<!-- rust -->
Düzenleme ve görüntüleme sayfalarında `.load(...)` sayfanın gösterdiği kaydı, tipi yazılmış olarak alır:
`|post: Post| async move { ... }`. Kayıt sayfanın bulduğu gibi bulunur: kaynağın sorgusu, tenancy'si ve onu kimin
görebileceği içinde. Bu yüzden 7 numaralı yazıyı göremeyen bir ziyaretçi 404 alır ve load çalışmaz. Liste ve
oluşturma sayfalarında kayıt yoktur ve load hiçbir şey almaz: `|| async { ... }`. Bir `Err` sayfayı başarısız kılar.

`.load_with_request(...)`, ziyaretçiyi ya da tenant'ı okumak için isteği ilk sırada verir: liste ve oluşturma
sayfalarında `|request: &Request| ...`, düzenleme ve görüntüleme sayfalarında `|request: &Request, post: Post| ...`.
İstekten gerekeni `async move` bloğundan önce okuyun:

```rust fragment
ResourcePage::view("posts/View").load_with_request(|request: &Request, post: Post| {
    let mine = larakit::user_id(request) == Some(post.user_id.to_string().as_str());
    async move { Ok(json!({ "mine": mine })) }
})
```
<!-- /rust -->

Bileşen `data`'nın tipini `ResourcePageProps`'un ikinci tipiyle verir; ilki kaydınkidir:

```tsx
// resources/js/larakit/components/posts/View.tsx
import type { FormRecord } from '@larakit/core';
import type { ResourcePageProps } from '@larakit/react';

/** Bir yazının görüntüleme sayfası: Larakit'in görünümünün üstünde kaç kelime olduğu. */
export default function View({ data, Default }: ResourcePageProps<FormRecord, { words: number }>) {
    return (
        <div className="space-y-4">
            <p className="muted text-sm">{data.words} words</p>
            <Default />
        </div>
    );
}
```

`/admin/posts/7` adresini açın. Önce 7 numaralı yazının kaç kelime olduğu, sonra Larakit'in yazıyı gösteren görünümü
görünür. Veri sayfayla birlikte gelir, bu yüzden sunucuda çizilen bir panel onu da çizer. `reload()` ve `run(...)`
sayfanın tamamını, `data` dahil, yeniden yükler. Yükleyicisini yalnızca gösterilen sayfa çalıştırır: bir yazı
açıldığında listeninki çalışmaz. Yükleyicisi olmayan bir sayfa `{}` alır.

### Larakit'in yapı taşları

Sayfayı `Default`'u sarmak yerine kendi düzeninizle kurmak için `@larakit/react`, Larakit'in onu çizdiği parçaları
dışa aktarır: `ResourceTable` liste, `RecordForm` bir kaydın formu ya da görüntüsü, `InfolistView` de bir
[bilgi listesidir](../infolists/overview.md). `PageHeader`, `Breadcrumb`, `Table`, `Filters`, `Form`, `Section` ve `ActionButton`
de oradadır. Böyle bir sayfada ilişkili kayıtların tablosu `ResourceTable` ile çizilebilir.

```tsx
// resources/js/larakit/components/orders/View.tsx
import { InfolistView, PageHeader, RecordForm, type ResourcePageProps } from '@larakit/react';

/** Bir siparişin görüntüleme sayfası: solda bilgi listesi, sağda salt okunur formu. */
export default function View({ id, screen, record, href }: ResourcePageProps) {
    if (id === null) return null;
    return (
        <div className="space-y-4">
            <PageHeader title={`Order ${id}`} />
            <div className="grid gap-4 lg:grid-cols-2">
                {screen.infolist && <InfolistView resource={screen} infolist={screen.infolist} data={record?.values ?? {}} />}
                <RecordForm resource={screen} layout="page" id={id} view close={() => { location.href = href(); }} />
            </div>
        </div>
    );
}
```

Sayfanın kendi `screen`'ini alırlar. `ResourceTable`, `resource={screen}` ile birlikte `form` olarak bir kaydın
nasıl açılacağını alır: `dialog` (varsayılan), `drawer` ya da `page`. `RecordForm`, yalnızca bazı alanları çizmek
için alan anahtarlarından oluşan bir `only` listesi alır, örneğin `only={['status', 'notes']}`. Öteki alanlar
değerlerini korur ve oldukları gibi kaydedilir.

### Uygulama başlarken denetlenenler

Panel adları uygulama başlarken denetler ve bir şey yanlışsa bir mesajla durur:

- Sayfa `list`, `create`, `edit` ve `view`'dan biridir.
- Bileşenin bir adı vardır ve bu ad `resources/js/larakit/components` içinde bir yoldur, örneğin `orders/Edit`.
- Her sayfa bir kez verilir. İki kez verilen bir sayfa uygulamayı `larakit: posts: page edit is given twice` ile durdurur.
<!-- go -->
- `view` sayfası için bir bileşen, görüntülenebilir bir kaynak ister: onu `Viewable` ile işaretleyin.
<!-- /go -->
<!-- rust -->
- `view` sayfası için bir bileşen, görüntülenebilir bir kaynak ister: onu `viewable` ile işaretleyin.
- Bir load düzenleme ve görüntüleme sayfalarında kaydı, liste ve oluşturma sayfalarında hiçbir şey almaz. Yanlış
  türde bir load uygulamayı durdurur, örneğin
  `larakit: posts: page list: the page has no record, so its load takes none: || async { ... }`.
<!-- /rust -->

Bileşenin dosyası yoksa sayfa onu adıyla anan kırmızı bir kutu gösterir, `npx larakit doctor` da hangi kaynağın hangi
sayfasını çizdiğini söyler.

### 0.6.0'dan önce

<!-- go -->
`Pages`'ten önce bir sayfanın bileşenini `PageComponent("edit", "orders/Edit")` adlandırırdı. Hâlâ çalışır, ama
0.6.0'dan beri kullanımdan kaldırılmıştır ve yükleyicisi yoktur. Yerine
`Pages(larakit.EditPage[models.Order]("orders/Edit"))` yazın.
<!-- /go -->
<!-- rust -->
`.pages`'ten önce bir sayfanın bileşenini `.page_component("edit", "orders/Edit")` adlandırırdı. Hâlâ çalışır, ama
0.6.0'dan beri kullanımdan kaldırılmıştır ve load'u yoktur. Yerine `.pages([ResourcePage::edit("orders/Edit")])`
yazın.
<!-- /rust -->

## Bir kaydın sayfaları

Bir ekran her kayda, panelin bir sayfasıyla aynı şekilde kurulan kendi sayfalarını verebilir: bir başlık, bir satır
metin, butonlar ve widget'lar. Burada her yazının bir "History" sayfası var:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title")).
		RecordPages(History())
}

// History, her yazının bir sayfasıdır.
func History() *larakit.Page {
	return larakit.NewPage("history", "History").
		Icon("clock").
		Widgets(larakit.Stats("about", "About", func(ctx context.Context) ([]larakit.Stat, error) {
			p := larakit.Record[models.Post](ctx)
			return []larakit.Stat{
				{Label: "Status", Value: p.Status},
				{Label: "Created", Value: p.CreatedAt.Format("2 Jan 2006")},
			}, nil
		})).
		Actions(larakit.HeaderAction("remind", "Remind the author", func(ctx context.Context) (string, error) {
			p := larakit.Record[models.Post](ctx)
			return "Reminded the author of " + p.Title + ".", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, stats, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
        .record_pages([history()])
}

/// Her yazının bir sayfası.
pub fn history() -> Page {
    Page::new("history", "History")
        .icon("clock")
        .widgets([stats("about", "About", || async {
            let post = larakit::record::<Post>()?;
            Ok(vec![
                Stat::new("Status", post.status),
                Stat::new("Created", post.created_at.strftime("%-d %b %Y").to_string()),
            ])
        })])
        .actions([Action::new("remind", "Remind the author", |_: ()| async {
            let post = larakit::record::<Post>()?;
            Ok(format!("Reminded the author of {}.", post.title))
        })])
}
```

Yazılar tablosunun her satırının ⋮ menüsünde "History" bulunur. 7 numaralı yazı için `/admin/posts/7/history`
adresini açar; yazının durumunu, tarihini ve bir "Remind the author" butonunu gösterir.

Widget'lar ve butonlar kaydı <!-- go -->`larakit.Record`<!-- /go --><!-- rust -->`larakit::record`<!-- /rust --> ile
okur. Kayıt, adresin işaret ettiği kayıttır ve ekranın okuduğu gibi okunur; bu yüzden kaydı göremeyen bir ziyaretçi
404 alır.
<!-- go -->
Bir kaydın sayfası dışında `Record` nil'dir. Bu, bir butondaki `Authorize` denetimini de kapsar; panel butonları
listelerken bu denetim kayıt olmadan çalışır.
<!-- /go -->
<!-- rust -->
Bir kaydın sayfası dışında `record` bir 404'tür. Bu, bir butondaki `authorize` denetimini de kapsar; panel butonları
listelerken bu denetim kayıt olmadan çalışır.
<!-- /rust -->

Bir kaydın sayfasının formu olmaz ve adı `edit` ya da `new` olamaz. Ziyaretçinin ekranı görebilmesi ve
`{screen}.page.{name}` iznine, burada `posts.page.history`'ye, sahip olması gerekir. Her butonun da bir izni vardır:
`posts.page.history.action.remind`.
