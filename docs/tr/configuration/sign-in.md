---
title: Giriş yapmak
description: Larakit'in kendi giriş, şifre sıfırlama ve profil sayfaları ya da uygulamanızın kendi giriş sistemi.
---

# Giriş yapmak

Bir panelin kimin giriş yaptığını ve misafirlerin giriş yapmak için nereye gideceğini bilmesi gerekir. Buna tek bir
ayar karar verir: panelin kendi giriş sayfaları olabilir ya da misafirleri uygulamanızın giriş sayfasına
gönderebilir. Her iki durumda da uygulamanızın oturumunu kullanır; yani uygulamaya kim giriş yaptıysa panele de o
giriş yapmış olur.

## Panelin kendi giriş sistemi

`npx larakit install` yeni bir uygulama için bunu yazar. Panele bir giriş sayfası, "Forgot your password?" ve bir
profil sayfası gelir:

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access: func(r *web.Request) bool { return auth.Check(r) },
		// Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
		Auth: larakit.Auth[models.User](),
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
}
```

<!-- go -->
`models.User`, uygulamanızın session guard'ının giriş yaptırdığı modeldir: `bootstrap/app.go` içindeki
`m.Web.Append(auth.Session[models.User]{})` satırındaki model. Panele modelin söylenmesi gerekir: kişilere giriş
yaptırmayı, şifreleri kontrol etmeyi ve profilleri değiştirmeyi guard üzerinden yapar, guard da o tek türle çalışır.
Model, yeni bir Laravel Go uygulamasının `User`'ı gibi `auth.Authenticatable`'ı (`AuthIdentifier`, `AuthPassword`,
`AuthRememberToken`) uygular.
<!-- /go -->
<!-- rust -->
`User`, uygulamanızın session guard'ının giriş yaptırdığı modeldir: `src/app.rs` içindeki
`auth.session::<model::Users<User>>()` satırındaki model; `Authenticatable` derive eder. Panele modelin söylenmesi
gerekir: kişilere giriş yaptırmayı, şifreleri kontrol etmeyi ve profilleri değiştirmeyi guard üzerinden yapar, guard
da o tek türle çalışır.
<!-- /rust -->

### Kullanıcıların gördükleri

- Panelin herhangi bir sayfasını, örneğin `/admin/posts?filter.status=draft` adresini açan bir misafir
  `/admin/login` sayfasına gider. Sayfada panelin adı, logosu, renkleri ve dili vardır.
- E-posta ve şifreleriyle giriş yaparlar ve ilk açtıkları sayfaya geri dönerler. Doğrudan `/admin/login` adresini
  açmış bir misafir `/admin` adresine gider.
- "Remember me", tarayıcı kapandıktan sonra da oturumu açık tutar.
- Bir adresten (IPv6'da bir `/64` ağından) tek bir e-posta için bir dakika içinde beş yanlış şifre, bir sonraki denemeyi bekletir.
- Üst çubuktaki kullanıcı menüsü adlarını ve e-postalarını, "Profile" ve "Log out" ile birlikte gösterir. "Log out"
  çıkış yaptırır ve `/admin/login` sayfasına geri getirir.

Panelin giriş için adresleri şunlardır:

| Adres | Ne olduğu |
|---|---|
| `GET /admin/login` | Giriş sayfası |
| `GET /admin/forgot-password` | "Forgot your password?": bir e-posta ister |
| `GET /admin/reset-password/{token}` | Sıfırlama e-postasındaki bağlantının açtığı, yeni şifrenin seçildiği sayfa |
| `GET /admin/profile` | Giriş yapmış kişinin profil sayfası |
| `POST /admin/logout` | Çıkış yaptırır |

### Giriş yapacak kişileri eklemek

Panel, uygulamanızın kullanıcı tablosundaki kullanıcılara giriş yaptırır. Komut satırından bir kullanıcı eklemek
için:

```bash
npx larakit make user
```

Adı, e-postayı ve şifreyi (gizli olarak) sorar ve yeni kullanıcının id'sini yazdırır. E-posta kullanılmıyor olmalı,
şifre de en az 8 karakter olmalıdır. Şifre, uygulamanızın şifreleri hash'lediği şekilde hash'lenir. Hiçbir şey
sorulmaması için `--name`, `--email` ve `--password` verin; şifrenin shell geçmişinize düşmemesi için `--password`
yerine `LARAKIT_USER_PASSWORD` ayarlayın.

Komut, uygulamanızdaki panelin kendi komutunu çalıştırır; bunu kendiniz de, örneğin bir sunucuda, çalıştırabilirsiniz:

<!-- go -->
```bash
go run . larakit:user --name "Ada Lovelace" --email ada@example.com
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user --name "Ada Lovelace" --email ada@example.com
```
<!-- /rust -->

Birine, örneğin şifresini unutan bir yöneticiye, yeni bir şifre vermek için
[`npx larakit user reset`](../cli/tools.md#user-reset) çalıştırın. Kullanıcı tablosuna elle şifre yazmayın: tablo hash
tutar, bu yüzden düz bir şifre hiçbir zaman eşleşmez.

Uygulamanızın kendi sayfalarından kaydolan kişiler de, erişim kontrolü onları içeri aldığı sürece panele giriş
yapabilir. Roller açıksa ilk yöneticiyi `npx larakit make user --super-admin`
ile ekleyin; bkz. [İzinler](../users/permissions.md).

### Profil sayfası

Kullanıcı menüsündeki "Profile", `/admin/profile` sayfasını açar. Orada kişiler adlarını ve e-postalarını, mevcut
şifrelerini yazdıktan sonra da şifrelerini değiştirir. Yeni bir şifre en az 8 karakter olmalı ve iki kez yazılmalıdır.
Başka bir kullanıcının kullandığı bir e-posta reddedilir.

### Şifre sıfırlama

Giriş sayfasındaki "Forgot your password?" bir e-posta ister ve yeni şifre seçmek için bir bağlantı gönderir. Cevap,
e-postanın bir hesabı olsun ya da olmasın aynıdır; böylece kimse kimin hesabı olduğunu öğrenemez. Bağlantı bir saat
boyunca, bir kez çalışır ve `/admin/reset-password/{token}` sayfasını açar. Yeni şifre kaydedildikten sonra kişi
onunla giriş yapar.

E-posta uygulamanızın kuyruğuyla, mailer'ı üzerinden gider; bu yüzden uygulamanın ikisine de ihtiyacı vardır:

- `.env` içinde bir mailer, örneğin ayarlarıyla birlikte `MAIL_MAILER=smtp`. `log` ile e-posta log'a yazılır;
  geliştirme sırasında bu yeterlidir.
- Bir kuyruk worker'ı. `laravel dev` bir tane çalıştırır; production'da uygulamanızın kuyruk worker'ını çalıştırın.
  `database` kuyruğuyla `jobs` tablosunun var olması gerekir.

`npx larakit doctor` komutunun çalıştırdığı panelin `larakit:doctor` komutu, boş bir mailer ve eksik bir `jobs`
tablosu için uyarır.

<!-- go -->
Sıfırlama sayfasının route'unun adı `password.reset`'tir; Laravel Go sıfırlama bağlantılarını bu adla oluşturur.
Uygulamanızda bu adda bir route zaten varsa panelin şifre sıfırlamasını `NoPasswordReset()` ile kapatın.
<!-- /go -->

### Ayarlar

Her parça taşınabilir ya da çıkarılabilir:

```go fragment
Auth: larakit.Auth[models.User]().
	Path("/login").            // the sign-in page, in place of /admin/login
	NoPasswordReset().         // no "Forgot your password?"
	NoProfile().               // no "Profile" in the user menu
	Columns("name", "email"), // the columns of the name and the email
```

```rust fragment
.auth(
    larakit::auth::<User>()
        .path("/login")            // the sign-in page, in place of /admin/login
        .no_password_reset()       // no "Forgot your password?"
        .no_profile()              // no "Profile" in the user menu
        .columns("name", "email"), // the columns of the name and the email
)
```

<!-- go -->
| Ayar | Ne yapar |
|---|---|
| `Path("/login")` | Giriş sayfasını taşır. Varsayılan, panelin yolu ve `/login` |
| `NoPasswordReset()` | "Forgot your password?" ve sayfalarını çıkarır; örneğin uygulamanın kendininki varsa |
| `NoProfile()` | Profil sayfasını ve kullanıcı menüsündeki "Profile" öğesini çıkarır |
| `Columns(name, email)` | Kullanıcının adının ve e-postasının sütunları; varsayılan `name` ve `email` |
| `OnSignIn(fn)` | Başarılı her girişten sonra `fn`'i çalıştırır; aşağıya bakın |
<!-- /go -->
<!-- rust -->
| Ayar | Ne yapar |
|---|---|
| `.path("/login")` | Giriş sayfasını taşır. Varsayılan, panelin yolu ve `/login` |
| `.no_password_reset()` | "Forgot your password?" ve sayfalarını çıkarır; örneğin uygulamanın kendininki varsa |
| `.no_profile()` | Profil sayfasını ve kullanıcı menüsündeki "Profile" öğesini çıkarır |
| `.columns(name, email)` | Kullanıcının adının ve e-postasının sütunları; varsayılan `name` ve `email` |
| `.on_sign_in(hook)` | Başarılı her girişten sonra `hook`'u çalıştırır; aşağıya bakın |
<!-- /rust -->

### Girişten sonra

Biri panelin giriş sayfasından her giriş yaptığında bir şey yapmak için, örneğin son girişinin zamanını tutmak için,
sayfalara bir kanca verin. Kanca, oturum kullanıcıyı tuttuktan sonra ve yalnızca giriş başarılı olduğunda çalışır:

```go
// admin/admin.go
package admin

import (
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		// Keeps the time of each user's last sign-in.
		Auth: larakit.Auth[models.User]().OnSignIn(func(r *web.Request, user any) error {
			return model.Update(r.Context(), user.(*models.User), db.Values{"last_login_at": time.Now()})
		}),
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;
use laravel::db::Values;
use laravel::time::Timestamp;

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some()).auth(
        // Keeps the time of each user's last sign-in.
        larakit::auth::<User>().on_sign_in(|_, user: User| async move {
            User::query()
                .filter(User::id.eq(user.id))
                .update_values(Values::new().set("last_login_at", Timestamp::now()))
                .await?;
            Ok(())
        }),
    )
}
```

<!-- go -->
`user`, `larakit.Auth`'a verilen tür olan bir `*models.User`'dır. `AuthPages` generic olmadığı için `any` olarak gelir.
<!-- /go -->
<!-- rust -->
Kanca kullanıcının türünü belirtir; bu, `larakit::auth`'a verilen tür olmalıdır. Panelin kontrolü başka bir türü reddeder.
<!-- /rust -->

Kancadan dönen bir hata, kişinin oturumunu yeniden kapatır ve girişi bir hatayla yanıtlar; böylece başarısız bir
kanca, başarısız bir giriş olur.

## Uygulamanızın kendi giriş sistemi

Uygulamanızın kendi giriş sayfası varsa panelin misafirlerini oraya gönderin. Adresini ve çıkış yaptıran route'u
verin:

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access: func(r *web.Request) bool { return auth.Check(r) },
		// Guests sign in at the application's /login. "Log out" posts to its /logout.
		Auth: larakit.AppAuth("/login").Logout("/logout"),
		// Who is signed in, for the user menu.
		User: func(r *web.Request) *larakit.Visitor {
			user := auth.User[models.User](r)
			if user == nil {
				return nil
			}
			return &larakit.Visitor{Name: user.Name, Detail: user.Email}
		},
	}
}
```

```rust
// src/admin.rs
use larakit::{Panel, Visitor};

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        // Guests sign in at the application's /login. "Log out" posts to its /logout.
        .auth(larakit::app_auth("/login").logout("/logout"))
        // Who is signed in, for the user menu.
        .user(|request| async move {
            let user: Option<User> = request.user().await?;
            Ok(user.map(|u| Visitor {
                name: u.name,
                detail: u.email,
                ..Default::default()
            }))
        })
}
```

Sonra:

- Panelin bir sayfasını açan misafir `/login` sayfasına gider. Oturum, açtıkları sayfayı intended URL olarak tutar;
  böylece <!-- go -->`auth.RedirectIntended("/admin")`<!-- /go --><!-- rust -->`Redirect::intended(...)`<!-- /rust --> ile biten bir giriş onları
  o sayfaya geri getirir.
- Panelin kendi giriş, şifre sıfırlama ya da profil sayfası olmaz: `/admin/login`, `/admin/profile` ve diğerleri
  yoktur. `/admin/login` adresine giden eski bir bağlantı sizin `/login` sayfanıza çıkar.
- Kullanıcı menüsündeki "Log out", CSRF token'ıyla birlikte sizin `/logout` route'unuza bir POST gönderir ve tarayıcı
  verdiği yönlendirmeyi izler. Uygulamanızın bu route'a ihtiyacı vardır. Logout ayarı olmadan menüde "Log out"
  olmaz.
- Panel kimin giriş yaptığını kendi başına bilemez; bu yüzden kullanıcı menüsü için yukarıda gösterilen kullanıcı
  ayarına ihtiyaç duyar. Bu ayar olmadan kullanıcı menüsü, dolayısıyla "Log out" da olmaz. Kullanıcı menüsü hakkında
  daha fazlası [Yapılandırma](panel.md) sayfasında.

Giriş adresi başka bir sitedeki bir URL de olabilir, örneğin `https://accounts.example.com/login`. Panelin kendi
yolu olamaz.

## Kim girebilir

Kimin girebileceğine erişim kontrolü karar verir. Giriş ayarı yalnızca kontrol birini reddettiğinde o kişinin nereye
gideceğine karar verir:

| Ziyaretçi | Giriş ayarıyla | Giriş ayarı olmadan |
|---|---|---|
| Bir sayfayı açan misafir | Giriş sayfasına gider | 403 sayfası |
| Giriş yapmış, erişim kontrolü reddediyor | 403 sayfası | 403 sayfası |
| Giriş yapmış, erişim kontrolü içeri alıyor | Panel | Panel |

Kontrolün reddettiği, giriş yapmış biri yeniden giriş sayfasını değil, panelin 403 sayfasını görür: bir kez daha
giriş yapmak cevabı değiştirmezdi.

<!-- go -->
Yalnızca bazı kullanıcıları içeri almak için onlarla ilgili bir şeyi, örneğin kullanıcının bir sütununu kontrol edin:

```go fragment
Access: func(r *web.Request) bool {
	user := auth.User[models.User](r)
	return user != nil && user.TeamID != nil
},
```

Rol ve panelin içinde kimin ne yapabileceğine dair kurallar için bkz. [İzinler](../users/permissions.md).
<!-- /go -->
<!-- rust -->
Yalnızca bazı kullanıcıları içeri almak için id'lerini kontrol edin:

```rust fragment
Panel::new("Admin", "/admin", |request| {
    matches!(larakit::user_id(request), Some("1" | "2"))
})
```

Erişim kontrolü senkrondur. Veritabanının bildiği bir şeye, örneğin bir role göre karar vermek için rolleri ya da
koddaki kuralları kullanın; bkz. [İzinler](../users/permissions.md).
<!-- /rust -->

### Bir oturum sona erdiğinde

Panelin bir sayfası açıkken birinin oturumu kapanırsa, örneğin oturumun süresi dolduğunda, panelin bir sonraki
isteği 401 döner. Sayfa açık bir formu olduğu gibi tutar ve kişiden başka bir sekmede yeniden giriş yapmasını ister;
böylece yazdığı hiçbir şey kaybolmaz. Panelin bir bağlantısına tıklamak giriş sayfasını baştan yükler.
