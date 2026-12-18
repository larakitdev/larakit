---
title: Roller
description: Rolleri açın, Roller ekranında bir Editor rolü oluşturun ve adım adım birine verin.
---

# Roller

Kurulduğu hâliyle panel giriş yapmış herkesi içeri alır ve içeride herkes her şeyi yapabilir. Roller bunu değiştirir.
Bir rol, bir ad ve "yazıları görebilir" ya da "bir yazıyı yayımlayabilir" gibi izinlerin bir listesidir. Rolleri
veritabanında tutar ve panelin Roller ekranında yönetirsiniz. Herkes yalnızca rollerinin izin verdiğini görür ve
yapar.

Bu rehberde rolleri açar, kendinizi süper yönetici yapar, yazı yazıp yayımlayabilen bir "Editor" rolü oluşturur ve
onu ikinci bir kişiye verirsiniz. Rehber [İlk kaynağınız](first-resource.md) sayfasının bittiği yerden başlar.
[Kendi sayfanız](custom-page.md) ve [Bir pano](dashboard.md) rehberlerini de izlediyseniz Roller ekranı onların
izinlerini de listeler. `laravel dev` çalışmaya devam etsin.

## 1. Rolleri açın

Şunu çalıştırın:

```bash
npx larakit roles install
```

İlk **süper yöneticinin** kullanıcı id'sini sorar. Süper yönetici, rolleri ne olursa olsun her şeyi yapabilir. Bunu
kendiniz yapın: yeni bir uygulamada `npx larakit install` komutunun oluşturduğu ilk yöneticinin id'si 1'dir ve
`npx larakit make user` eklediği her kişinin id'sini yazdırır. Ardından değiştireceği dosyayı gösterir ve
değiştirmeden önce sorar:

<!-- go -->
```text
User id of the first super admin, who may do everything: 1
larakit will change these files:
  change  admin/admin.go  (turn roles and the Roles screen on)
Go ahead? (Y/n) y
Done. The changes show in git, so you can undo them there.
```

Rol ayarını `admin/admin.go` içindeki iki `larakit:roles` satırının arasına yazdı ve Roller ekranını açtı. Ekranın
eklenebilmesi için panel `p` içinde tutulur:

```go fragment
// admin/admin.go, in Panel()
p := &larakit.Panel{
	// ... Name, Path, Access, Dashboard, Auth, Screens as before
	// larakit:roles
	// Roles keep who may do what in the database. Super admins may do everything, by their user id.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
	// larakit:roles end
}
// The Roles screen manages the roles and what each may do, from the menu.
return p.RolesScreen()
```
<!-- /go -->
<!-- rust -->
```text
User id of the first super admin, who may do everything: 1
larakit will change these files:
  change  src/admin.rs  (turn roles and the Roles screen on)
Go ahead? (Y/n) y
Done. The changes show in git, so you can undo them there.
```

Rol ayarını `src/admin.rs` içindeki iki `larakit:roles` satırının arasına yazdı ve Roller ekranını açtı:

```rust fragment
// src/admin.rs, at the end of the chain in panel()
// larakit:roles
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// The Roles screen manages the roles and what each may do, from the menu.
.roles_screen()
// larakit:roles end
```
<!-- /rust -->

## 2. Rol tablolarını oluşturun

Roller üç tabloda durur: `larakit_roles`, `larakit_role_permissions` ve `larakit_role_users`. Migration'larını panel
getirir; şimdi çalıştırın:

```bash
laravel migrate
```

<!-- go -->
**Görmeniz gereken:**

```text
Migrating `2026_12_04_000001_create_larakit_roles`...
Migrating `2026_12_05_000001_scope_larakit_roles_by_tenant`...
2 migrations ran.
```
<!-- /go -->
<!-- rust -->
**Görmeniz gereken:**

```text
Migrating `2026_12_04_000001_create_larakit_roles`...
1 migration ran.
```
<!-- /rust -->

Bu adımı atlamayın. Tablolar olmadan Roller ekranı "no such table: larakit_roles" (sözler veritabanına göre değişir)
hatasıyla açılmaz ve süper yönetici dışında kimse hiçbir şey yapamaz.

Paneli yenileyin. **Görmeniz gereken:** süper yönetici olduğunuz için her şey eskisi gibi, ve menüde yeni bir giriş:
kalkan ikonlu "Roles". `/admin/roles` adresini açar ve "No roles yet." der.

## 3. Editor rolünü oluşturun

Roller ekranında "New" butonuna basın. Formun üç kısmı vardır:

- **Key**: rolün koddaki ve veritabanındaki adı. `editor` yazın.
- **Name**: insanların okuduğu ad. `Editor` yazın.
- **Permissions**: panelin her izni; her ekran, sayfa ve widget için bir kutuda. Bir kutunun kendi onay kutusu hepsini
  işaretler.

Her iznin bir adı vardır. Bir ekranın `posts.view`, `posts.create` ve `posts.update` izinleri ve her aksiyonu için
bir izni vardır, örneğin `posts.action.publish`. Bir sayfanın `page.authors`, bir widget'ın `widget.post-stats`
izni vardır. Roller ekranının kendi dört izni vardır: `roles.view`, `roles.create`, `roles.update` ve
`roles.action.delete`.

**Posts** kutusunu ve **Dashboard** kutusunu işaretleyin ve "Create" butonuna basın.

**Görmeniz gereken:** tabloda rol: key `editor`, name `Editor`, izin sayısı ve 0 kişi.

## 4. İkinci bir kişi

Editör olacak birini ekleyin:

```bash
npx larakit make user --name Eddie --email eddie@example.com
```

Bir şifre sorar ve id'sini yazdırır:

<!-- go -->
```text
eddie@example.com can sign in at /admin/login. Their id is 2.
To let them do everything, add "2" to Roles.SuperAdmins.
```
<!-- /go -->
<!-- rust -->
```text
eddie@example.com can sign in at /admin/login. Their id is 2.
To let them do everything, add "2" to the roles' super admins.
```
<!-- /rust -->

Eddie'nin henüz bir rolü yok. Rolü olmayan biri boş bir panel görür: "Dashboard" başlığı, menüde giriş yok ve hiç
widget yok.

## 5. Rol veren bir ekran

Bir rol, bir kişiye kendi formunda, roller alanıyla verilir. Bu alanı olan bir Users ekranı ekleyin. Ekran kişileri
listeler ve adlarını ve rollerini değiştirmenizi sağlar. Kişi oluşturmaz: bunu `npx larakit make user` yapar.

Form, yazı formu gibi bir girdi ister:

<!-- go -->
```go
// models/user_input.go
package models

import (
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
)

// UserInput is what the users screen's form sends.
type UserInput struct {
	Name string `json:"name"`
}

func (f *UserInput) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(120)))
}
```

Ardından ekran:

```go
// admin/users.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Users lists the people who sign in, and gives them roles.
func Users() *larakit.Resource[models.User] {
	return larakit.For[models.User]("users", "Users").Icon("user").
		Columns(
			larakit.Text("name", "Name").Searchable(),
			larakit.Text("email", "Email"),
		).
		// People are added with npx larakit make user, not here.
		AllowCreate(func(context.Context) bool { return false }).
		Form(func(in models.UserInput, u *models.User) { u.Name = in.Name },
			larakit.TextInput("name").Required(),
			larakit.RolesField(),
		)
}
```

`RolesField` rolleri kendisi kaydeder; bu yüzden girdide onlar için bir alan yoktur. Ekranı `admin/admin.go` içinde
`Screens` listesine ekleyin:

```go fragment
Screens: []larakit.Screen{Posts(), Users()},
```
<!-- /go -->
<!-- rust -->
```rust
// src/models/user_input.rs
/// What the users screen's form sends.
#[laravel::input]
#[validate(anyone)]
pub struct UserInput {
    #[validate(required, max_length(120))]
    pub name: String,
}
```

Bunu `mod user_input;` ve `pub use user_input::UserInput;` ile `src/models/mod.rs` dosyasına ekleyin. Ardından ekran:

```rust
// src/admin/users.rs
use larakit::{Resource, RolesField, TextInput, items, text};
use laravel::model::update;

use crate::models::{User, UserInput};

/// Lists the people who sign in, and gives them roles.
pub fn resource() -> Resource<User> {
    Resource::new("users", "Users", User::query)
        .icon("user")
        .columns([
            text("name", "Name", |u: &User| u.name.clone()).searchable(User::name),
            text("email", "Email", |u: &User| u.email.clone()),
        ])
        // People are added with npx larakit make user, not here.
        .allow_create(|_| false)
        .form(
            items![TextInput::make(User::name).required(), RolesField::make()],
            |_: UserInput| async { Err(laravel::abort(403)) },
            |mut user: User, input: UserInput| async move {
                update!(user { name: input.name }).await?;
                Ok(user)
            },
        )
}
```

`RolesField` rolleri kendisi kaydeder; bu yüzden girdide onlar için bir alan yoktur. Burada kimse kullanıcı
oluşturamaz; bu yüzden create closure'ı yalnızca reddeder. Ekranı `src/admin.rs` dosyasına ekleyin:

```rust fragment
// src/admin.rs
mod users;

// in panel(), after .screen(posts::resource()):
.screen(users::resource())
```
<!-- /rust -->

**Görmeniz gereken:** menüde sizi ve Eddie'yi gösteren "Users". Eddie'nin satırında "Edit" butonuna basın. Formda
Name ve "Roles" altında Editor için bir onay kutusu vardır. İşaretleyin: altındaki "What they can do", rolün verdiği
izinleri listeler. "Save changes" butonuna basın.

Roller ekranında Editor rolünde artık 1 kişi vardır.

## 6. Editör olarak giriş yapın

Diğer pencerede girişli kalmak için tarayıcınızın gizli bir penceresini açın ve `/admin/login` adresinde
`eddie@example.com` olarak giriş yapın.

**Görmeniz gereken:** menüde "Dashboard" ve "Posts", başka bir şey değil: Users, Roles ya da Authors yok. Eddie yazı
yazabilir, düzenleyebilir ve bir taslağı yayımlayabilir. İşaretlemediğiniz bir iznin butonu ya da widget'ı onun için
yoktur ve adresi "403 Forbidden" cevabını verir. `/admin/users` adresini deneyin.

Sunucu her izni her istekte kontrol eder. Bir butonu gizlemek yalnızca göz içindir: rolün izin vermediği bir istek,
kim gönderirse göndersin reddedilir.

## Süper yöneticiler

Süper yöneticiler veritabanından değil, her zaman koddan gelir; böylece kimse Roller ekranında kendini süper yönetici
yapamaz. Bir tane eklemek için id'sini rol ayarında `"1"` değerinin yanına yazın. Rolleri yeniden kapatmak için
`npx larakit roles remove` çalıştırın: ayarı ve Roller ekranını panel dosyasından çıkarır, tabloları ve satırlarını
tutar.

Yeni bir projede roller baştan olabilir: `npx larakit install --roles` rolleri açar ve ilk yöneticiyi süper yönetici
yapar.

## Sırada ne var

- [Roller](../users/roles.md): rollerin ve Roller ekranının her seçeneği, ve rolleri kodda, örneğin bir seeder'da
  vermek.
- [İzinler](../users/permissions.md): rollerle ya da rolsüz çalışan, "bir yazar yalnızca kendi yazılarını
  düzenleyebilir" gibi kodda kurallar.
- [Rol önizleme](../users/role-preview.md): başka biri olarak giriş yapmadan paneli bir rolün gördüğü gibi görün.
