---
title: larakit make
description: Başlangıç için bir kaynak, sayfa ya da widget yazın ve giriş yapan birini ekleyin.
---

# larakit make

## make

```bash
npx larakit make resource <Name> [--model <Model>] [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> --resource <resource> --type list|create|edit|view [--lang go|rust] [--force] [--dry-run]
npx larakit make widget <Name> [--lang go|rust] [--force] [--dry-run] [--stats]
```

Başlangıç dosyalarını yazar. Ad `Post`, `BlogPost`, `blog-post` ya da `blog post` olabilir; adres ve başlık bundan
türetilir (`blog-post`, "Blog Post").

Bir sayfayı ve bir widget'ı kendi React bileşeniniz çizer; bu yüzden komut iki dosya yazar: sunucunun ve
bileşenin.

Her türün kendi klasörü vardır ve panel dosyasına hiçbir şey eklenmez: komut klasörlerde olanların listesini yeniden
yazar; panel bu listeyi bir kez adlandırır. Bkz. [larakit discover](discover.md).

<!-- go -->
Bir kaynak `admin/resources/` altında kendine ait bir klasör alır; bu klasör bir pakettir. Klasör ve paket kaynağın
adını taşır: alt çizgileri atılmış snake_case adı. Yani `BlogPost`, `blogpost` paketidir:

```text
admin/
├── admin.go
├── discovered.go
├── pages/
├── resources/
│   └── blogpost/
│       ├── form.go
│       ├── resource.go
│       └── table.go
└── widgets/
```

`resource.go` dosyasında `func Resource() *larakit.Resource[models.BlogPost]` vardır: `-id` ile sıralanmış
`blog-post` ekranı. Tablosunun sütunları `table.go`, formu `form.go` içindedir; ikisi de uygulamanızın
`models.BlogPost` modelinin alanlarından yazılır (aşağıda [Tablo ve form](#tablo-ve-form) bölümüne bakın).

Bir sayfa `admin/pages/` içinde, `pages` paketinde tek bir dosyadır; bir widget da `admin/widgets/` içinde, `widgets`
paketinde tek bir dosya. İkisi de snake_case adı taşır, örneğin `admin/pages/blog_post.go`:

| Tür | Sunucu dosyasında ne var | Bileşen |
|---|---|---|
| `page` | `func BlogPost() *larakit.Page`: `/admin/blog-post` adresinde, `Component("pages/BlogPost")` ile, bir mesaj gönderen bir `Load` fonksiyonu ve bir "Say hello" çağrısı olan bir sayfa | `resources/js/larakit/components/pages/BlogPost.tsx` mesajı ve çağrıyı çalıştıran bir butonu gösterir |
| `widget` | `func BlogPost() *larakit.Widget`: `{"value": 0}` gönderen bir `ComponentWidget` | `resources/js/larakit/components/widgets/BlogPost.tsx` değeri gösterir |
| `widget --stats` | `func BlogPost() *larakit.Widget`: Larakit'in çizdiği, değiştirilecek tek sayılı bir istatistik widget'ı | Yok |

Ardından `admin/discovered.go` dosyasını yeniden yazar: `blogpost.Resource()` `discoveredScreens()` içinde, bir
sayfa `discoveredPages()` içinde, bir widget da `discoveredWidgets()` içinde listelenir. `larakit install`'un
oluşturduğu panel bu üçünü adlandırır, böylece yeni kaynak, sayfa ya da widget panelde olur. `install`'un listeden
önce oluşturduğu bir panel listeyi kullanmaya geçirilir; `install` ile oluşturulmamış bir panel dosyası için komut
eklenecek satırları yazdırır.

Paket olamayacak bir ad, yerine kullanılacak bir adla birlikte reddedilir. Bunlar bir Go anahtar kelimesi, Go'nun
önceden tanımladığı bir ad, panelin kodunun kullandığı bir ad (örneğin `models`, `pages` ya da `widgets`) ya da
`admin/admin.go`'nun zaten import ettiği bir pakettir:

```text
Func can't be a Go resource: its package would be named func, a Go keyword. Pick another name, such as larakit make resource FuncItem.
```
<!-- /go -->
<!-- rust -->
Bir kaynak `src/admin/resources/` altında kendine ait bir klasör alır; bu klasör kaynağın snake_case adını taşıyan
bir modüldür, örneğin `blog_post`:

```text
src/
├── admin.rs
└── admin/
    ├── discovered.rs
    ├── pages/
    │   └── mod.rs
    ├── resources/
    │   ├── mod.rs
    │   └── blog_post/
    │       ├── form.rs
    │       ├── mod.rs
    │       └── table.rs
    └── widgets/
        └── mod.rs
```

`blog_post/mod.rs` dosyasında `pub fn resource() -> Resource<BlogPost>` vardır: `blog-post` ekranı. Tablosunun
sütunları `table.rs`, formu `form.rs` içindedir; ikisi de uygulamanızın `crate::models::BlogPost` modelinin
alanlarından yazılır (aşağıda [Tablo ve form](#tablo-ve-form) bölümüne bakın).

Bir sayfa `src/admin/pages/` içinde, bir widget da `src/admin/widgets/` içinde tek bir dosyadır; snake_case adı
taşır, örneğin `src/admin/pages/blog_post.rs`:

| Tür | Sunucu dosyasında ne var | Bileşen |
|---|---|---|
| `page` | `pub fn page() -> Page`: `/admin/blog-post` adresinde, `.component("pages/BlogPost")` ile, bir mesaj gönderen bir `.load(...)` ve bir "Say hello" çağrısı olan bir sayfa | `resources/js/larakit/components/pages/BlogPost.tsx` mesajı ve çağrıyı çalıştıran bir butonu gösterir |
| `widget` | `pub fn widget() -> Widget`: `{"value": 0}` gönderen bir `component_widget` | `resources/js/larakit/components/widgets/BlogPost.tsx` değeri gösterir |
| `widget --stats` | `pub fn widget() -> Widget`: Larakit'in çizdiği, değiştirilecek tek sayılı bir istatistik widget'ı | Yok |

Ardından listeyi yeniden yazar: klasörün `mod.rs` dosyası, içindeki her modül için bir `pub mod blog_post;` satırıyla,
ve panele `.screen(resources::blog_post::resource())`, `.page(pages::blog_post::page())` ya da
`.widget(widgets::blog_post::widget())` ekleyen `src/admin/discovered.rs`. `larakit install`'un oluşturduğu panel onu
`.discovered()` ile çağırır, böylece yeni kaynak, sayfa ya da widget panelde olur. `install`'un listeden önce
oluşturduğu bir panel listeyi kullanmaya geçirilir; `install` ile oluşturulmamış bir panel dosyası için komut
eklenecek satırları yazdırır.

Modül olamayacak bir ad, yerine kullanılacak bir adla birlikte reddedilir. Bunlar bir Rust anahtar kelimesi ya da bir
kaynak için kodun kullandığı bir crate'in adıdır, örneğin `std` ya da `larakit`:

```text
Type can't be a Rust resource: its module would be named type, a Rust keyword. Pick another name, such as larakit make resource TypeItem.
```
<!-- /rust -->

Sayfanın bileşeni her [kendi sayfanızın](../configuration/pages.md) prop'larını alır: sunucunun load fonksiyonunun gönderdiği
`data` ve sayfanın çağrılarından birini çalıştıran `run`. Widget'ın bileşeni `data` ve `reload` alır; bkz.
[Panolar](../widgets/custom.md#kendi-bileeninizin-izdii-bir-widget). `laravel dev` çalışırken Vite ikisini de algılar;
sunucu yeniden başladıktan sonra sayfa menüde, widget da panoda görünür.

`--dry-run` hangi dosyaları yazacağını ve listeleyeceğini söyler, hiçbir şey yazmaz. Var olan bir dosya korunur:
`--force` ile yeniden yazdırmadığınız sürece komut durur. Fonksiyonuyla birlikte zaten var olan bir sunucu dosyası için
komutu yeniden çalıştırmak dosyayı korur ve yalnızca listeyi yeniden yazar.

### Tablo ve form

`make resource` modeli derlemeden, kaynak kodundan okur: `--model`'in adlandırdığı model, yoksa kaynağın adını ya da
tekil hâlini taşıyan model (`Posts`, `Post`'u bulur).
<!-- go -->
Modeller `models/` içindeki `models` paketinin struct'larıdır. Adı `Input` ile biten bir struct bir formun girdisidir.
<!-- /go -->
<!-- rust -->
Modeller `src/models.rs` ve `src/models/` içindeki `#[model]` struct'larıdır. Oradaki bir `#[laravel::input]` struct'ı
bir formun girdisidir.
<!-- /rust -->
Terminalde komut hangi modelin olduğunu sorar; o model ilk sıradadır. Terminal olmadan, bulamadığı bir model komutu
durdurur ve bulduğu modellerin adlarını söyler:

```text
There is no model Article in models/. The models found: Category, Post and User. Name one with --model, such as --model Category.
```

Tabloda modelin her alanı için, modeldeki sırayla bir sütun olur. Formda insanların doldurduğu her alan için bir alan
olur; yani id, `created_at`, `updated_at` ve gizli alanlar yoktur. Etiket alanın adından yapılır: `published_at`
"Published at" olur. Dosyalar etiketi yalnız kendi etiketleri farklıysa verir, örneğin `id` için "ID".

<!-- go -->
| Modelin alanı | `table.go` içindeki sütun | `form.go` içindeki alan |
|---|---|---|
| `string` | `larakit.TextColumn`, aranabilir | `larakit.TextInput`, ya da `body`, `description`, `content` ve `notes` için `larakit.Textarea` |
| `bool` | `larakit.IconColumn` | `larakit.Toggle` |
| bir sayı | `larakit.TextColumn`, sıralanabilir | `Integer()` ya da `Numeric()` ile `larakit.TextInput` |
| `time.Time` | `DateTime()` ile `larakit.TextColumn`, sıralanabilir | `larakit.DateTimePicker` |
| `*T` | `T` gibi | `T` gibi, zorunlu değil |
| `model:"belongs_to"` etiketli `User *User` ile `UserID` | `larakit.TextColumn("user.name").Label("User")`: ilişkili satırın adı | kullanıcıları adlarıyla arayan `larakit.SelectFrom[models.User]` |
| `json:"-"` etiketli | dışarıda kalır | dışarıda kalır |
| `model:"has_many"` gibi başka bir ilişki | dışarıda kalır | dışarıda kalır |
| `*db.JSON[...]` gibi başka bir tür | `larakit.TextColumn` | dışarıda kalır |

İlişkili satır `name`, `title`, `label` ya da `email` alanıyla, yoksa ilk metin alanıyla adlandırılır. Böyle bir alanı
olmayan ya da `models/` içinde olmayan ilişkili bir model için anahtar bir sayı olarak gelir.

`models` içinde modelin kendi girdisi varsa, `Post` için `PostInput`, form onu gönderir: modelde de olan alanları
formun alanlarıdır, `Rules`'un `rule.Required` ile işaretledikleri zorunludur. Yoksa `form.go`, formun her alanı için
modelin türünde bir alanı olan bir `Input` ve pointer olmayan metinleri, zamanları ve ilişkili satırları zorunlu kılan
bir `Rules` metodu yazar. Kuralların geri kalanını siz eklersiniz.

Girdinin her alanı modelin aynı adlı ve aynı türdeki alanına gidiyorsa formun `fill`'e ihtiyacı yoktur:
`Form[Input](nil, fields()...)` (bkz. [Formlar](../forms/overview.md)). Aksi hâlde `form.go` bunları kopyalayan bir
`fill` yazar ve yazının etiketleri gibi bir çoka-çok ilişkiyi, girdideki `Tags []int64` gibi bir alan için (bir
`larakit.SelectMany`), `larakit.Related` ile ayarlar. Panel formu başlarken denetler.

Bu, rehberdeki yazının, ait olduğu bir `User`'ı olan `Post`'un tablosudur:

```go fragment
func columns() []larakit.Column {
	return []larakit.Column{
		larakit.TextColumn("id").Label("ID").Sortable(),
		larakit.TextColumn("user.name").Label("User"),
		larakit.TextColumn("title").Searchable(),
		larakit.TextColumn("body").Searchable(),
		larakit.TextColumn("status").Searchable(),
		larakit.TextColumn("published_at").DateTime().Sortable(),
		larakit.TextColumn("created_at").DateTime().Sortable(),
		larakit.TextColumn("updated_at").DateTime().Sortable(),
	}
}
```

Ve rehberdeki `models.PostInput`'u `fill` olmadan gönderen formu; `resource.go` bunu
`Form[models.PostInput](nil, fields()...)` ile söyler:

```go fragment
func fields() []larakit.Item {
	return []larakit.Item{
		larakit.TextInput("title").Required(),
		larakit.Textarea("body").Required(),
		larakit.TextInput("status").Required(),
		larakit.SelectFrom[models.User]("user_id", "User", "name", nil).Required(),
	}
}
```

Yeni bir kaydın ihtiyaç duyduğu bir metni gizleyen model, örneğin kullanıcı modelinin `Password`'ü, form almaz: komut
bunu söyler ve form sizindir, çünkü bir parola hash'lenir.
<!-- /go -->
<!-- rust -->
| Modelin alanı | `table.rs` içindeki sütun | `form.rs` içindeki alan |
|---|---|---|
| `String` | `TextColumn::make`, aranabilir | `TextInput::make`, ya da `body`, `description`, `content` ve `notes` için `Textarea::make` |
| `bool` | `IconColumn::make` | `Toggle::make` |
| bir sayı | `TextColumn::make`, sıralanabilir | `.integer()` ya da `.numeric()` ile `TextInput::make` |
| `Timestamp` | `.date_time()` ile `TextColumn::make`, sıralanabilir | `DateTimePicker::make` |
| `Option<T>` | `T` gibi | `T` gibi, zorunlu değil |
| `#[belongs_to] user: BelongsTo<User>` ile `user_id` | `TextColumn::computed("user.name", ...)`: `.with(Post::user)` ile yüklenen ilişkili satırın adı | kullanıcıları adlarıyla arayan, `User`'ın `SelectFrom::make`'i |
| `#[serde(skip)]` | dışarıda kalır | dışarıda kalır |
| `HasMany<Comment>` gibi başka bir ilişki | dışarıda kalır | dışarıda kalır |
| `Option<Json<...>>` gibi başka bir tür | `TextColumn::make` | dışarıda kalır |

İlişkili satır `name`, `title`, `label` ya da `email` alanıyla, yoksa ilk `String` alanıyla adlandırılır. Böyle bir
alanı olmayan ya da `src/models` içinde olmayan ilişkili bir model için anahtar bir sayı olarak gelir.

`form.rs` içinde alanlar, `fields()`, ve girdiyi kaydeden fonksiyonlar vardır: `create!` ile `create_post` ve
`update!` ile `update_post`. Girdi, yeni bir yazının ihtiyaç duyduğu her sütun onda varsa modelin kendi girdisidir,
`Post` için `PostInput`; `#[validate]`'in `required` ile işaretledikleri zorunludur. Yoksa `form.rs`,
`#[laravel::input]` ile ve formun her alanı için bir alanla bir `Input` yazar: `Option` ya da `#[default]` olmayan
metinlerde, zamanlarda ve ilişkili satırlarda `#[validate(required)]`, bir `bool` ya da `#[default]` sütunda
`#[serde(default)]`. Kuralların geri kalanını siz eklersiniz. `PostInput` içinde bir `#[belongs_to_many]` için bir
`Vec`, örneğin yazının etiketleri, bir `SelectMany::computed` olur ve `create!` ile `update!`'ten sonra eşitlenir. Derleyici
sütunları, panel de başlarken formu denetler.

Bu, rehberdeki yazının, ait olduğu bir `User`'ı olan `Post`'un tablosudur:

```rust fragment
pub fn columns() -> Vec<Column<Post, Typed>> {
    vec![
        TextColumn::make(Post::id).label("ID").sortable(),
        TextColumn::computed("user.name", |p: &Post| p.user.name.clone()).label("User"),
        TextColumn::make(Post::title).searchable(),
        TextColumn::make(Post::body).searchable(),
        TextColumn::make(Post::status).searchable(),
        TextColumn::make(Post::published_at).date_time().sortable(),
        TextColumn::make(Post::created_at).date_time().sortable(),
        TextColumn::make(Post::updated_at).date_time().sortable(),
    ]
}
```

Ve rehberdeki `PostInput` için formunun alanları:

```rust fragment
pub fn fields() -> Vec<Field<Post>> {
    vec![
        TextInput::make(Post::title).required(),
        Textarea::make(Post::body).required(),
        TextInput::make(Post::status).required(),
        SelectFrom::make(Post::user_id, User::query, User::name)
            .label("User")
            .required(),
    ]
}
```

Yeni bir kaydın ihtiyaç duyduğu gizli bir sütunu olan model, örneğin kullanıcı modelinin `password`'ü, form almaz,
çünkü `create!` derlenemezdi: komut bunu söyler ve form sizindir.
<!-- /rust -->

Dosyalar bir başlangıçtır: sütunları ve alanları değiştirin, istemediklerinizi silin ve kuralları ekleyin. Komut
modeli değiştirmez ve var olan bir kaynağı değiştirmez: dosyaları yeniden yazmak için onu `--force` ile yeniden
çalıştırın.

### Tek dosyada yazılmış bir kaynak

0.6.0'dan önce `make resource` bir kaynağı tek dosyaya yazardı, örneğin
<!-- go -->
`admin/blog_post.go`.
<!-- /go -->
<!-- rust -->
`src/admin/blog_post.rs`.
<!-- /rust -->
Böyle bir kaynak olduğu yerde, panel dosyasında elle kayıtlı olarak çalışmaya devam eder: liste onu içermez. Onun
adıyla `make resource` yalnızca kaynağı panele kaydeder ve klasör yazmaz; `make page --resource` da sayfanın
bileşenini o dosyada adlandırır (aşağıya bakın). Daha önce tek dosyada yazılmış sayfalar ve widget'lar, örneğin
<!-- go -->
`admin/blog_post.go`,
<!-- /go -->
<!-- rust -->
`src/admin/blog_post.rs`,
<!-- /rust -->
aynı şekilde çalışmaya devam eder.

### Bir kaynağın kendi sayfası

```bash
npx larakit make page Edit --resource orders --type edit
```

`--resource` ve `--type` ile `make page`, bir kaynağın kendi sayfalarından birini (`list`, `create`, `edit` ya da
`view`) kendi bileşeninizle çizer. Larakit'in sayfasını saran bileşeni,
`resources/js/larakit/components/orders/Edit.tsx` dosyasını, ve sayfayı kaynağın klasörüne yazar:

<!-- go -->
```text
admin/resources/orders/
├── pages/
│   └── edit.go
├── resource.go
└── table.go
```

`pages/edit.go` dosyasında, sayfanın açıldığı zamanı gönderen bir `Load` ile
`func Edit() *larakit.ResourcePage[models.Order]` vardır. Komut kaynağa, `larakit.For[...](...)` çağrısının hemen
ardına, `pages` paketinin import'uyla birlikte `Pages(pages.Edit())` ekler. Sonradan yapılan bir sayfa aynı çağrıya
katılır: `Pages(pages.Edit(), pages.List())`. Dosya ve fonksiyon sayfanın türünün adını taşır; yani
`make page Index --resource orders --type list`, `func List()` ile `pages/list.go` dosyasını yazar.
<!-- /go -->
<!-- rust -->
```text
src/admin/resources/orders/
├── pages/
│   ├── edit.rs
│   └── mod.rs
├── mod.rs
└── table.rs
```

`pages/edit.rs` dosyasında, sayfanın açıldığı zamanı gönderen bir `.load(...)` ile
`pub fn page() -> ResourcePage<Order>` vardır; `pages/mod.rs` de onu `pub mod edit;` ile listeler. Komut kaynağın
`mod.rs` dosyasına `mod pages;` satırını, `Resource::new(...)` çağrısının hemen ardına da
`.pages([pages::edit::page()])` ekler. Sonradan yapılan bir sayfa aynı listeye katılır:
`.pages([pages::edit::page(), pages::list::page()])`. Dosya sayfanın türünün adını taşır; yani
`make page Index --resource orders --type list`, `pages/list.rs` dosyasını yazar.
<!-- /rust -->

Bileşenin neler aldığını ve yükleyicinin ne gönderdiğini
[Kaynaklar](../resources/pages.md#bir-kaynan-sayfalarn-kendiniz-izmek) gösterir.

Bir `view` sayfası görüntülenebilir bir kaynak ister, görüntülenebilir bir kaynak da bir form ya da bir
[bilgi listesi](../infolists/overview.md) ister. `make resource`'un yazdığı kaynak görüntülenebilir değildir; bu yüzden
`--type view` için komut neyin ekleneceğini söyler:
<!-- go -->
kaynağı `Viewable()` ile işaretleyin ve ona bir form ya da bilgi listesi verin.
<!-- /go -->
<!-- rust -->
kaynağı `.viewable()` ile işaretleyin ve ona bir form ya da bilgi listesi verin.
<!-- /rust -->

Tek dosyada yazılmış bir kaynak için komut yalnızca bileşeni yazar ve onu o dosyada adlandırır:
<!-- go -->
`admin/orders.go` içinde `larakit.For[...](...)` çağrısının hemen ardından `PageComponent("edit", "orders/Edit")`.
<!-- /go -->
<!-- rust -->
`src/admin/orders.rs` içinde `Resource::new(...)` çağrısının hemen ardından `.page_component("edit", "orders/Edit")`.
<!-- /rust -->

Önce `make resource` çalıştırın: kaynak olmadan komut durur, terminalde ise onu yapmayı önerir. Kaynağı dosyasında
bulamazsa eklenecek satırı yazdırır. Yeniden çalıştırmak kaynakta sayfanın zaten olduğunu söyler; sayfaya başka bir bileşen vermek için adı değiştiren
`--force` seçeneğini verin. Var olan bir `.tsx` dosyası, `--force` vermediğiniz sürece korunur. `--dry-run` hiçbir
şey yazmaz.

### Terminalde

Terminalde `make`, komut satırında eksik kalanı ok tuşları ve Enter ile sorar:

1. Ne yapılacağını ve adını. Komutun reddedeceği bir ad, örneğin bir anahtar kelime, kutunun altında söylenir ve
   yeniden sorulur.
2. Bir kaynak için: bulunan modellerden modelini; kaynağın adını taşıyan model ilk sıradadır.
3. Bir sayfa için: nereye gittiğini, menüde kendi sayfası mı, yoksa projedeki kaynaklardan birinin mi. Bir kaynağın
   sayfası için: hangisi olduğunu, `list`, `create`, `edit` ya da `view`, şimdi neyin çizdiğiyle.
4. Bir widget için: kendi bileşeninizin mi çizdiğini, yoksa Larakit'in çizdiği istatistikler mi olduğunu.
5. Var olan bir dosya için: üzerine yazılıp yazılmayacağını; Evet demedikçe Hayır. Başka bir bileşenin çizdiği bir
   sayfa için: onun yerine bununla çizilip çizilmeyeceğini.
6. Olmayan bir `--resource` için: var olan kaynaklardan birini ya da önce o kaynağı yapmayı, ve onun modelini.
7. İkisi birden olan bir projede hangi dili.

Verdiğiniz sorulmaz, `--force` sormadan üzerine yazar. `--dry-run` da sorar, sonra neyi yazacağını söyler. Ctrl+C ya
da Esc durdurur ve hiçbir şey değişmez. Burada `make page` üç soru sorar:

```bash
npx larakit make page
```

<!-- go -->
```text
┌   LARAKIT   Make  Generate Larakit panel code
│
✓  Name for the page
│  Edit
│
✓  Where does the page go?
│  orders
│
◆  Which of its pages?
╭──────────────────────────────────────────────────────────────────────╮
│   ○ list  the table, with its search and filters                     │
│   ○ create  the form that makes a record                             │
│ ❯ ● edit  a record's form                                            │
│   ○ view  needs Viewable(), with a form or an infolist               │
│ ↑/↓ move · Enter select                                              │
╰──────────────────────────────────────────────────────────────────────╯
```

Enter'dan sonra:

```text
✓  Which of its pages?
│  edit
│
✓  Created admin/resources/orders/pages/edit.go and resources/js/larakit/components/orders/Edit.tsx (the edit page of orders).
✓  Next ──────────────────────────────────────────────────────╮
│  Added pages.Edit() to admin/resources/orders/resource.go.  │
╰─────────────────────────────────────────────────────────────╯
```
<!-- /go -->
<!-- rust -->
```text
┌   LARAKIT   Make  Generate Larakit panel code
│
✓  Name for the page
│  Edit
│
✓  Where does the page go?
│  orders
│
◆  Which of its pages?
╭──────────────────────────────────────────────────────────────────────╮
│   ○ list  the table, with its search and filters                     │
│   ○ create  the form that makes a record                             │
│ ❯ ● edit  a record's form                                            │
│   ○ view  needs .viewable(), with a form or an infolist              │
│ ↑/↓ move · Enter select                                              │
╰──────────────────────────────────────────────────────────────────────╯
```

Enter'dan sonra:

```text
✓  Which of its pages?
│  edit
│
✓  Created src/admin/resources/orders/pages/edit.rs and resources/js/larakit/components/orders/Edit.tsx (the edit page of orders).
✓  Next ────────────────────────────────────────────────────────────╮
│  Added pages::edit::page() to src/admin/resources/orders/mod.rs.  │
╰───────────────────────────────────────────────────────────────────╯
```
<!-- /rust -->

Terminal olmadan, CI'da, bir boruda ya da bir ajanda hiçbir şey sorulmaz: adı ve seçenekleri verin. Komut, soracağı
yerde eksik olanı söyleyen bir iletiyle durur: bir ad, bir kaynağın modeli, bir kaynağın sayfası için `--type` ya da
var olan bir dosya için `--force`.

## make user

```bash
npx larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--super-admin] [--lang go|rust]
```

Kendi [giriş sayfası](../configuration/sign-in.md) olan bir panele giriş yapacak birini ekler. Siz vermediğiniz sürece adı,
e-postayı ve şifreyi (şifre gizli olarak) sorar. E-posta kullanılmıyor olmalı, şifre de en az 8 karakter olmalıdır.
Şifre, uygulamanızın şifreleri hash'lediği şekilde hash'lenir.

`--password` shell geçmişinizde kalır; bu yüzden onu vermeyin ve sorulduğunda şifreyi yazın ya da
`LARAKIT_USER_PASSWORD` ayarlayın. Komut şifreyi uygulamaya hiçbir zaman argüman olarak değil, bu değişkenle verir.

Uygulamanızda panelin kendi komutunu çalıştırır; bunu kendiniz de çalıştırabilirsiniz:

<!-- go -->
```bash
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user
```
<!-- /rust -->

`--super-admin` yeni kullanıcıyı panel dosyasındaki süper yöneticilere de ekler; [roller](../users/roles.md) açıkken
böylece her şeyi yapabilir. Ardından uygulamayı yeniden başlatın.

Komut yeni kullanıcının id'sini yazdırır. `--super-admin` verilmediyse ve roller açıksa, yeni eklenen biri bir rol
alana kadar panelde hiçbir şey görmez.
E-postayı başka bir hesap kullanıyorsa o hesaba yeni bir şifre vermeyi önerir; şifreyi siz verdiyseniz durur ve o
hesabın id'sini yazdırır. Bkz. [larakit user reset](tools.md#user-reset).
