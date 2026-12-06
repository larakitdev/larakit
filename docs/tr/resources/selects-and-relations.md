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
			larakit.Text("title", "Title"),
			larakit.Text("user.name", "Author"),
			larakit.Text("category.name", "Category"),
		).
		Form(fillPost,
			larakit.TextInput("title", "Title").Required(),
			larakit.Select("status", "Status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft", Description: "Only editors can see it", Icon: "edit"},
				larakit.Choice{Value: "published", Label: "Published", Description: "Everyone can read it", Icon: "check"},
			).Default("draft").Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.SelectFrom[models.Category]("category_id", "Category", "name", notArchived).
				Clearable().Placeholder("No category"),
			larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil).
				Creating(addTag, larakit.TextInput("name", "Name").Required()),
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
use larakit::{Choice, Resource, nothing, select, select_from, select_many, text, text_input};
use laravel::model::{create, update};

use crate::models::{Category, Post, PostInput, Tag, TagInput, User};

/// Blog yazılarının ekranı; durum, yazar, kategori ve etiketler için select'leri vardır.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::tags))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
        .form(
            [
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                select("status", "Status", &[], |p: &Post| p.status.clone())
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
                select_from("user_id", "Author", User::query, User::name, |p: &Post| {
                    p.user_id
                })
                .required(),
                select_from(
                    "category_id",
                    "Category",
                    || Category::query().filter(Category::name.ne("Archive")),
                    Category::name,
                    |p: &Post| p.category_id,
                )
                .clearable()
                .placeholder("No category"),
                select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
                    p.tags.iter().map(|t| t.id).collect()
                })
                .creating(
                    [text_input("name", "Name", nothing).required()],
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

Input her değeri kontrol eder, çünkü listeler yalnızca tarayıcıda yardım eder ve herkes başka bir değer gönderebilir.
<!-- go -->
`PostInput` durumu `rule.In("draft", "published")` ile, yazarı ve kategoriyi `rule.Exists("users", "id")` ve
`rule.Exists("categories", "id")` ile, her etiketi de `rule.Each(rule.Exists("tags", "id"))` ile kontrol eder.
<!-- /go -->
<!-- rust -->
`PostInput` durumu `one_of("draft", "published")` ile, yazarı ve kategoriyi `exists("users", "id")` ve
`exists("categories", "id")` ile, her etiketi de `each(exists("tags", "id"))` ile kontrol eder.
<!-- /rust -->
Yalnızca bazı kayıtlar seçilebiliyorsa, örneğin Archive kategorisi seçilemiyorsa, bunu kurallarınızda da kontrol
edin.

## Kısa bir liste

<!-- go -->
`Select` seçeneklerini etiketten sonra metin olarak alır. Her metin hem değer hem etikettir.
<!-- /go -->
<!-- rust -->
`select` seçeneklerini bir metin listesi olarak alır. Her metin hem değer hem etikettir.
<!-- /rust -->

```go fragment
larakit.Select("status", "Status", "draft", "published").Default("draft"),
```

```rust fragment
select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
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
listesi](fields.md#radio-toggle-butonlar-ve-checkbox-listesi) için de aynı şekilde çalışır.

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
<!-- /rust -->

Gruplara ayrılmış bir listeden en fazla iki değer seçilebilen bir select:

```go fragment
larakit.Select("labels", "Labels").Choices(
	larakit.Choice{Value: "guide", Label: "Guide", Group: "Articles"},
	larakit.Choice{Value: "story", Label: "Story", Group: "Articles"},
	larakit.Choice{Value: "fix", Label: "Bug fix", Group: "Releases"},
).Multiple().MaxItems(2).Searchable(),
```

```rust fragment
select("labels", "Labels", &[], |p: &Post| p.labels.clone())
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

## Belongs to

<!-- go -->
`SelectFrom`, başka bir modelin bir kaydını seçer; örneğin bir yazının yazarını. Tip parametresi diğer modeldir,
`"name"` kullanıcının okuduğu ve aradığı sütundur, son argüman da kayıtları daraltır; hepsi için `nil` verin. Değer
kaydın anahtarıdır.
<!-- /go -->
<!-- rust -->
`select_from`, başka bir modelin bir kaydını seçer; örneğin bir yazının yazarını. Üçüncü argüman başlanacak sorgudur,
örneğin `User::query`; dördüncüsü kullanıcının okuduğu ve aradığı sütundur, örneğin `User::name`. Değer kaydın
anahtarıdır.
<!-- /rust -->

Select, sütuna göre sıralanmış 50 kaydı bir arada gösterir ve kullanıcı yazdıkça sunucuya yeniden sorar. Bir kaydın
formu açıldığında select, kaydın zaten sahip olduğu anahtarların etiketlerini ister; böylece `7` değil "Ada Lovelace"
gösterir.

Hangi kayıtların seçilebileceğine sorgu karar verir; yazılar ekranında kategori için `notArchived`'in yaptığı gibi.
Sorgu her istekte çalışır, bu yüzden kimin sorduğuna bağlı olabilir.

<!-- go -->
Sütun, ilişkilerinden birinin değil, diğer modelin kendisinin bir metin sütunu olmalıdır. Larakit bunu panel
başlarken kontrol eder.
<!-- /go -->

## Çoka çok

<!-- go -->
`SelectMany`, çoka çok bir ilişkinin kayıtlarını seçer; örneğin bir yazının etiketlerini. Anahtarı ilişkinin adıdır,
yani `model:"belongs_to_many"` tag'i olan bir alan; değeri de bağlı kayıtların anahtarlarından oluşan listedir. Input
bu anahtarları tutar, `fill` de onları `larakit.Related` ile modellere çevirir. Ardından Larakit yazıyı, yazının
kendisiyle aynı transaction içinde, tam olarak bu etiketlere bağlar.
<!-- /go -->
<!-- rust -->
`select_many`, çoka çok bir ilişkinin kayıtlarını seçer; örneğin bir yazının etiketlerini. Değeri bağlı kayıtların
anahtarlarından oluşan listedir. Okuma closure'ı bu anahtarları verir; bu yüzden kaynağın sorgusu ilişkiyi
`Post::query().with(Post::tags)` ile yüklemelidir. `create` ve `update` fonksiyonlarınız yazıyı `sync` ile tam olarak
seçilen etiketlere bağlar. İkisi de bir transaction içinde çalışır; böylece yazı ve bağlantıları birlikte kaydedilir.
<!-- /rust -->

Kısa bir liste için kayıtları select yerine checkbox olarak gösterin:

```go fragment
larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil).AsCheckboxes(),
```

```rust fragment
select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
    p.tags.iter().map(|t| t.id).collect()
})
.as_checkboxes(),
```

Bir kayıt silindiğinde bağlantıları da gitmelidir.
<!-- go -->
Hazır [silme aksiyonu](actions.md#silme), her `SelectMany` alanının bağlantılarını aynı transaction içinde
kendiliğinden kaldırır.
<!-- /go -->
<!-- rust -->
Bu yüzden yazılar ekranı `deletable`'a kendi fonksiyonunu, yazıyı silmeden önce etiketlerini boşaltan `remove_post`'u
verir. Bkz. [silme aksiyonu](actions.md#silme).
<!-- /rust -->

## Kendi aramanız

<!-- go -->
`SelectSearch`, kullanıcı yazarken seçenekleri kodunuza sorar. `search` metni alır (başta boştur) ve gösterilecek
seçenekleri verir. `find` değerleri alır ve onların seçeneklerini verir; böylece bir form, kaydın zaten sahip olduğu
değerlerin etiketlerini gösterebilir. `SelectFrom`, Larakit'in sizin için yazdığı bir `SelectSearch`'tür.
<!-- /go -->
<!-- rust -->
`select_search`, kullanıcı yazarken seçenekleri kodunuza sorar. `search` metni alır (başta boştur) ve gösterilecek
seçenekleri verir. `find` değerleri alır ve onların seçeneklerini verir; böylece bir form, kaydın zaten sahip olduğu
değerlerin etiketlerini gösterebilir. `select_from`, Larakit'in sizin için yazdığı bir `select_search`'tür.
<!-- /rust -->

Seçenekler her yerden gelebilir: kodunuzdaki bir liste, başka bir tablo ya da bir servis. Bu müşteriler ekranı bir
ülke listesinde arama yapar:

```go
// admin/customers.go
package admin

import (
	"context"
	"slices"
	"strings"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// countries, ülke select'inin seçenekleridir. Bir tablodan ya da bir servisten de gelebilirlerdi.
var countries = []larakit.Choice{
	{Value: "DE", Label: "Germany"},
	{Value: "FR", Label: "France"},
	{Value: "NL", Label: "Netherlands"},
	{Value: "TR", Label: "Türkiye"},
}

// Customers, mağazanın müşterilerinin ekranıdır.
func Customers() *larakit.Resource[models.Customer] {
	return larakit.For[models.Customer]("customers", "Customers").Icon("users").
		Columns(
			larakit.Text("name", "Name"),
			larakit.Text("country", "Country"),
		).
		Form(fillCustomer,
			larakit.TextInput("name", "Name").Required(),
			larakit.TextInput("email", "Email").Email().Required(),
			larakit.SelectSearch("country", "Country", searchCountries, findCountries).Clearable(),
		)
}

// searchCountries, adında metin geçen ülkeleri, metin yoksa hepsini verir.
func searchCountries(_ context.Context, text string) ([]larakit.Choice, error) {
	return slices.DeleteFunc(slices.Clone(countries), func(c larakit.Choice) bool {
		return !strings.Contains(strings.ToLower(c.Label), strings.ToLower(text))
	}), nil
}

// findCountries, bu kodlara sahip ülkeleri verir.
func findCountries(_ context.Context, codes []string) ([]larakit.Choice, error) {
	return slices.DeleteFunc(slices.Clone(countries), func(c larakit.Choice) bool {
		return !slices.Contains(codes, c.Value.(string))
	}), nil
}

// fillCustomer, doğrulanmış girdiyi müşteriye kopyalar.
func fillCustomer(in models.CustomerInput, c *models.Customer) {
	c.Name, c.Email, c.Country = in.Name, in.Email, in.Country
}
```

```rust
// src/admin/customers.rs
use larakit::{Choice, Resource, select_search, text, text_input};
use laravel::model::{create, update};

use crate::models::{Customer, CustomerInput};

/// Ülke select'inin seçenekleri. Bir tablodan ya da bir servisten de gelebilirlerdi.
const COUNTRIES: [(&str, &str); 4] = [
    ("DE", "Germany"),
    ("FR", "France"),
    ("NL", "Netherlands"),
    ("TR", "Türkiye"),
];

/// Mağazanın müşterilerinin ekranı.
pub fn customers() -> Resource<Customer> {
    Resource::new("customers", "Customers", Customer::query)
        .icon("users")
        .columns([
            text("name", "Name", |c: &Customer| c.name.clone()),
            text("country", "Country", |c: &Customer| c.country.clone()),
        ])
        .form(
            [
                text_input("name", "Name", |c: &Customer| c.name.clone()).required(),
                text_input("email", "Email", |c: &Customer| c.email.clone())
                    .email()
                    .required(),
                select_search(
                    "country",
                    "Country",
                    search_countries,
                    find_countries,
                    |c: &Customer| c.country.clone(),
                )
                .clearable(),
            ],
            create_customer,
            update_customer,
        )
}

/// Adında metin geçen ülkeleri, metin yoksa hepsini verir.
async fn search_countries(text: String) -> laravel::Result<Vec<Choice>> {
    let text = text.to_lowercase();
    Ok(COUNTRIES
        .iter()
        .filter(|(_, name)| name.to_lowercase().contains(&text))
        .map(|(code, name)| Choice::new(*code, *name))
        .collect())
}

/// Bu kodlara sahip ülkeleri verir.
async fn find_countries(codes: Vec<String>) -> laravel::Result<Vec<Choice>> {
    Ok(COUNTRIES
        .iter()
        .filter(|(code, _)| codes.iter().any(|c| c == code))
        .map(|(code, name)| Choice::new(*code, *name))
        .collect())
}

/// Doğrulanmış girdiden yeni bir müşteri oluşturur.
async fn create_customer(input: CustomerInput) -> laravel::Result<Customer> {
    create!(Customer {
        name: input.name,
        email: input.email,
        country: input.country,
    })
    .await
}

/// Düzenlenen müşteriyi değiştirir.
async fn update_customer(mut customer: Customer, input: CustomerInput) -> laravel::Result<Customer> {
    update!(customer {
        name: input.name,
        email: input.email,
        country: input.country,
    })
    .await?;
    Ok(customer)
}
```

Larakit, `search`'ün verdiği ilk 50 seçeneği gösterir ve metin değiştikçe yeniden sorar. Bu ziyaretçinin neyi
görebileceğine iki fonksiyon karar verir: her istekte sunucuda çalışırlar.

## Seçenekleri kim alır

Sunucuya soran bir select, seçeneklerini panelin kendi adresinden alır; örneğin
`/admin/api/posts/options/user_id?search=ada`. Bunları yalnızca formu doldurabilecek kişiler alır: ekranın
kayıtlarını oluşturup orada alanı değiştirebilenler ya da kayıtları güncelleyip orada alanı değiştirebilenler. Bir
kayda yalnızca bakabilen biri, kaydın zaten sahip olduğu değerlerin etiketlerini alır, fazlasını değil. Bkz.
[güvenlik](../security.md).

## Yeni bir seçenek oluşturma

Sunucuya soran ve <!-- go -->`SelectFrom`, `SelectMany` ya da `SelectSearch`<!-- /go --><!-- rust -->`select_from`, `select_many` ya da `select_search`<!-- /rust --> ile yapılan bir select,
yazılar ekranındaki etiketlerde olduğu gibi, henüz olmayan bir seçeneğin eklenmesine izin verebilir. Select, yazılan
metinle birlikte "New" önerir. Bu, doldurulan formun üstünde, ilk alanı zaten doldurulmuş küçük bir form açar.
Kaydedildiğinde yeni seçenek seçilir ve formda başka hiçbir şey değişmez.

<!-- go -->
`Creating`, yeni seçeneği kaydeden fonksiyonu ve küçük formun alanlarını alır. Girdisi kendi kurallarıyla, burada
`models.TagInput` ile doğrulanır ve fonksiyon yeni seçeneği bir `Choice` olarak geri verir.
<!-- /go -->
<!-- rust -->
`creating`, küçük formun alanlarını ve yeni seçeneği kaydeden fonksiyonu alır. Girdisi kendi kurallarıyla, burada
`TagInput` ile doğrulanır ve fonksiyon yeni seçeneği bir `Choice` olarak geri verir. Henüz bir kayıt olmadığı için
alanlar `nothing` okur.
<!-- /rust -->

Varsayılan olarak formu doldurabilen herkes seçenek ekleyebilir. Kimin ekleyebileceğine, örneğin yalnızca
editörlerin, <!-- go -->`AllowCreating`<!-- /go --><!-- rust -->`allow_creating`<!-- /rust -->
karar verir. Onu select'in diğer seçeneklerinden sonra ekleyin:

```go fragment
.AllowCreating(isEditor)
```

```rust fragment
.allow_creating(is_editor)
```

<!-- go -->
Burada `isEditor` sizin bir fonksiyonunuzdur: `func(ctx context.Context) bool`.
<!-- /go -->
<!-- rust -->
Burada `is_editor` sizin bir fonksiyonunuzdur: `fn(&Request) -> bool`.
<!-- /rust -->

Küçük formun alanları her zaman gösterilir: gizlenemez, devre dışı bırakılamaz, bazı kişilerle sınırlanamaz ve
sunucuya soran bir select olamaz. Kendi listesi olan bir select seçenek ekleyemez.

## Diğer formlardaki select'ler

Kendi listesi olan bir select her formda çalışır: bir ekranın formu, bir [ilişki yöneticisi](relation-managers.md),
bir [aksiyonun formu](actions.md#aksiyon-iinde-bir-form) ve bir [sayfanın formu](../panel/pages.md#bir-form).
Sunucuya soran ve seçenek ekleyen select'ler yalnızca bir ekranın ve bir ilişki yöneticisinin formlarında çalışır.
