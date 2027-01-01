---
title: Roller
description: Rolleri veritabanında tutun, Roles ekranında yönetin; bir kişinin formunda ya da kodda verin.
---

# Roller

Panel, bir fonksiyon yerine rolleri veritabanında tutabilir. Bir rol bir ad, bir etiket ve izin adlarından oluşan bir
listedir. Bir ziyaretçi rollerinden birinin verdiği şeyi yapabilir; koddaki kurallar yine geçerlidir. Rolü olmayan bir
ziyaretçi boş bir panel görür.

`npx larakit install --roles` yeni bir panelde rolleri açar ve oluşturduğu ilk yöneticiyi süper yönetici yapar.
`npx larakit install`'ın roller olmadan kurduğu bir panelde onları şöyle açın:

```bash
npx larakit roles install --super 1
```

`--super`, her şeyi yapabilen süper yöneticilerin id'lerini virgülle ayırarak listeler.
Komut <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust --> dosyasına tek bir ayar ekler
ve rolleri menüden yöneten [Roller ekranını](#roller-ekran) açar:

```go fragment
p := &larakit.Panel{
	// ...
	// Roller kimin neyi yapabileceğini veritabanında tutar. Süper yöneticiler, kullanıcı id'lerine göre, her şeyi yapabilir.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
}
// Roller ekranı rolleri ve her birinin neler yapabileceğini menüden yönetir.
return p.RolesScreen()
```

```rust fragment
// Roller kimin neyi yapabileceğini veritabanında tutar. Süper yöneticiler, kullanıcı id'lerine göre, her şeyi yapabilir.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// Roller ekranı rolleri ve her birinin neler yapabileceğini menüden yönetir.
.roles_screen()
```

Sonra migration'ları çalıştırın:

<!-- go -->
```bash
go run . migrate
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- migrate
```
<!-- /rust -->

Migration'ı panelin kendisi getirir, yalnızca roller açıkken. Üç tablo oluşturur: `larakit_roles`,
`larakit_role_permissions` ve `larakit_role_users`. `npx larakit roles remove` rolleri yeniden kapatır, tabloları ve
satırlarını korur. [Komut satırı](../cli/overview.md) sayfasına bakın.

Kendi yazdığınız bir panelde rolleri kod yazmadan yönetmek için [Roller ekranını](#roller-ekran) ekleyin.

<!-- go -->
Bir panel `Roles` ya da `Can` alır, ikisini birden almaz; `Roles` da `User` gerektirir.

| `Roles` alanı | Ne yapar |
|---|---|
| `User` | Ziyaretçinin rolleriyle birlikte tutulan id'sini verir. `""` hiç kimsedir ve hiçbir şey almaz. `auth.ID` giriş yapmış kullanıcının id'sini kullanır |
| `SuperAdmins` | Her şeyi yapabilen kullanıcılar, id'ye göre |
| `Super` | Her şeyi kimin yapabileceğine kodda karar verir |
<!-- /go -->
<!-- rust -->
Bir panel `.roles(...)` ya da `.can(...)` alır, ikisini birden almaz.

| Metot | Ne yapar |
|---|---|
| `Roles::logged_in()` | Giriş yapmış kullanıcının id'sini kullanır |
| `Roles::new(\|request\| async { ... })` | Ziyaretçinin rolleriyle birlikte tutulan id'sini verir. `None` hiç kimsedir ve hiçbir şey almaz |
| `.super_admins(["1"])` | Her şeyi yapabilen kullanıcılar, id'ye göre |
| `.super_admin(\|request\| async { ... })` | Her şeyi kimin yapabileceğine kodda karar verir |
<!-- /rust -->

## Süper yöneticiler

Süper yöneticiler asla veritabanından değil, koddan gelir; böylece kimse Roller ekranında kendini süper yönetici
yapamaz. Her [tenant'ta](../configuration/tenancy.md) bütün izinlere sahiptirler ve koddaki kurallar onlara da uygulanır. Süper
yönetici yoksa biri kodda bir rol verene kadar kimse hiçbir şey yapamaz.

## Roller ekranı

Roller ekranı menüye "Roles" ekler. Rolleri, her birinin kaç izni ve kaç kişisi olduğuyla listeler ve bir rol
oluşturmak ya da değiştirmek için bir form açar: anahtarı, adı ve ekrana, sayfaya ya da widget'a göre gruplanmış,
bütün bir grubu işaretleyen kutularla birlikte izinleri. Roller orada tek tek ya da birkaçı birden silinebilir.
Silmeden önceki soru her rolün kaç kişide olduğunu söyler, çünkü bu kişiler rolü kaybeder. Birkaç sayfadaki rolleri
birlikte silmek için onları sayfa sayfa işaretleyin.

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	p := &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Auth:    larakit.Auth[models.User](),
		Roles:   &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
		Screens: []larakit.Screen{Posts()},
	}
	return p.RolesScreen(larakit.RolesScreenGroup("Team"))
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.TextColumn("title"))
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, Roles, RolesScreen, TextColumn};

use crate::models::{Post, User};

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .roles(Roles::logged_in().super_admins(["1"]))
        .screen(posts())
        .roles_screen_with(RolesScreen::new().group("Team"))
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([TextColumn::make(Post::title)])
}
```

1 numaralı kullanıcı olarak giriş yapın: "Roles" menüde "Team" altında, `/admin/roles` adresindedir. Yazılar ekranının
izinleriyle bir "Editor" rolü oluşturun. Değiştirilmiş bir rolü kaydetmek önce neyin değiştiğini gösterir: rolün
kazandığı ve kaybettiği izinleri ve rolün kaç kişide olduğunu.

<!-- go -->
Seçeneksiz `RolesScreen()` ekranı varsayılanlarıyla ekler: `/admin/roles` adresi, "Roles" etiketi ve `shield` ikonu.

| Seçenek | Ne yapar |
|---|---|
| `RolesScreenSlug(slug)` | Adres; varsayılanı `roles` |
| `RolesScreenLabel(label)` | Menüdeki ad |
| `RolesScreenIcon(icon)` | Menüdeki ikon |
| `RolesScreenGroup(group)` | Menüdeki grup |
| `RolesScreenAllow(fn)` | İzinlerine ek olarak, onu kimin kullanabileceği |
<!-- /go -->
<!-- rust -->
`.roles_screen()` ekranı varsayılanlarıyla ekler: `/admin/roles` adresi, "Roles" etiketi ve `shield` ikonu.

| `RolesScreen` metodu | Ne yapar |
|---|---|
| `.slug(slug)` | Adres; varsayılanı `roles` |
| `.label(label)` | Menüdeki ad |
| `.icon(icon)` | Menüdeki ikon |
| `.group(group)` | Menüdeki grup |
| `.allow(fn)` | İzinlerine ek olarak, onu kimin kullanabileceği |
<!-- /rust -->

Ekranın, diğerleriyle birlikte listede yer alan dört izni vardır: `roles.view`, `roles.create`, `roles.update` ve
`roles.action.delete`. Süper yönetici bunlara her zaman sahiptir. [Multi-tenancy](../configuration/tenancy.md#tenant-bana-roller)
ile her tenant'ın kendi rolleri olur.

Ekran kendi kurallarını sunucuda korur; böylece kimse sahip olduğundan fazlasını alamaz:

- Ziyaretçinin sahip olmadığı bir izin, bir rolü kaydettiğinde dışarıda bırakılır. Bilinmeyen izinler reddedilir.
- Ziyaretçinin yapamadığı bir şeyi yapabilen bir rol yalnızca gösterilir. Ziyaretçi onu değiştiremez ya da silemez,
  toplu silme de ona dokunmaz.
- Bir rolü kaydetmek formun açıldığı sürümü gerektirir; böylece iki kişi asla birbirinin üzerine yazmaz.

## Bir kişinin formundaki roller

Bir kullanıcılar ekranı tek bir alanla rol de verebilir. Bunu formun alanlarına ekleyin:

```go fragment
larakit.RolesField(),
```

```rust fragment
larakit::RolesField::make(),
```

Alan rolleri checkbox olarak listeler ve onları kaydın id'si için tutar; bu id, roller ayarının verdiği id olmalıdır.
Formun input'unun bunun için bir alana ihtiyacı yoktur: panel rolleri kayıtla aynı transaction içinde kaydeder.

Alan Roller ekranını gerektirir ve onun kurallarını korur: alanı yalnızca rolleri güncelleyebilen biri görür,
ziyaretçinin yapamadığı bir şeyi yapabilen bir rol gösterilir ama işaretlenemez ya da işareti kaldırılamaz ve kimse
kendi rollerini değiştiremez. Alanı göndermeyen bir form rolleri olduğu gibi bırakır.

Rollerin altında, "What they can do" işaretli rollerin verdiği bütün izinleri, Roller ekranındaki gibi gruplanmış ve
her birini veren rollerle birlikte listeler. Liste, hiçbir şey kaydedilmeden önce, kutular işaretlendikçe güncellenir.
id'siyle süper yönetici olan biri, her şeyi yapabilen biri olarak gösterilir. Koddaki bir denetim başka biri hakkında
sorulamaz; bu yüzden onlar için liste rollerinin verdiği şeyi gösterir.

## Kodda rol vermek

Roller kodda da oluşturulup verilebilir; örneğin bir seeder'da:

```go
// database/seeders/roles.go
package seeders

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
)

// Editors, editor rolünü oluşturur ve 7 numaralı kullanıcıya verir.
func Editors(ctx context.Context) error {
	err := larakit.SaveRole(ctx, larakit.Role{
		Name:        "editor",
		Label:       "Editor",
		Permissions: []string{"posts.view", "posts.update", "posts.action.publish"},
	})
	if err != nil {
		return err
	}
	return larakit.GiveRole(ctx, "7", "editor")
}
```

```rust
// src/seeders.rs
use larakit::Role;

/// Editor rolünü oluşturur ve 7 numaralı kullanıcıya verir.
pub async fn editors() -> laravel::Result<()> {
    larakit::save_role(&Role {
        name: "editor".into(),
        label: "Editor".into(),
        permissions: vec![
            "posts.view".into(),
            "posts.update".into(),
            "posts.action.publish".into(),
        ],
    })
    .await?;
    larakit::give_role("7", "editor").await
}
```

<!-- go -->
| Fonksiyon | Ne yapar |
|---|---|
| `SaveRole(ctx, role)` | Bir rol oluşturur ya da etiketini ve izinlerini değiştirir |
| `DeleteRole(ctx, name)` | Bir rolü siler. Ona sahip olanlar rolün verdiklerini kaybeder |
| `GiveRole(ctx, user, role)` | Bir kullanıcıya rol verir |
| `TakeRole(ctx, user, role)` | Bir kullanıcıdan rol alır |
| `RolesOf(ctx, user)` | Bir kullanıcının rollerinin adları, ada göre sıralı |
| `ListRoles(ctx)` | İzinleriyle birlikte bütün roller |
| `GetRole(ctx, name)` | İzinleriyle birlikte tek bir rol, ya da nil |

[Multi-tenancy](../configuration/tenancy.md#tenant-bana-roller) ile bunlar context'in tenant'ında çalışır. Panelin dışında önce
`WithTenant` ile context'e bir tenant verin.
<!-- /go -->
<!-- rust -->
| Fonksiyon | Ne yapar |
|---|---|
| `save_role(&role)` | Bir rol oluşturur ya da etiketini ve izinlerini değiştirir |
| `delete_role(name)` | Bir rolü siler. Ona sahip olanlar rolün verdiklerini kaybeder |
| `give_role(user, role)` | Bir kullanıcıya rol verir |
| `take_role(user, role)` | Bir kullanıcıdan rol alır |
| `roles_of(user)` | Bir kullanıcının rollerinin adları, ada göre sıralı |
| `list_roles()` | İzinleriyle birlikte bütün roller |
| `get_role(name)` | İzinleriyle birlikte tek bir rol, ya da `None` |

[Multi-tenancy](../configuration/tenancy.md#tenant-bana-roller) ile bunlar içinde çalıştıkları isteğin aktif tenant'ında çalışır.
Panelin dışında tenant'ı `give_role_for_tenant` gibi `_for_tenant` fonksiyonlarıyla belirtin.
<!-- /rust -->

Kullanıcı, roller ayarının verdiği metnin aynısıdır, örneğin `"7"`. Bir ziyaretçinin izinleri her istekte bir kez,
tek bir sorguyla okunur; bu yüzden verilen ya da alınan bir rol bir sonraki istekten itibaren geçerli olur. İzinler
okunamazsa hiçbir şey verilmez.
