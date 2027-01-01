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
| `OnSignIn(fn)` | Panele yapılan başarılı her girişten sonra `fn`'i çalıştırır; aşağıya bakın |
<!-- /go -->
<!-- rust -->
| Ayar | Ne yapar |
|---|---|
| `.path("/login")` | Giriş sayfasını taşır. Varsayılan, panelin yolu ve `/login` |
| `.no_password_reset()` | "Forgot your password?" ve sayfalarını çıkarır; örneğin uygulamanın kendininki varsa |
| `.no_profile()` | Profil sayfasını ve kullanıcı menüsündeki "Profile" öğesini çıkarır |
| `.columns(name, email)` | Kullanıcının adının ve e-postasının sütunları; varsayılan `name` ve `email` |
| `.on_sign_in(hook)` | Panele yapılan başarılı her girişten sonra `hook`'u çalıştırır; aşağıya bakın |
<!-- /rust -->

### Girişten sonra

Biri panelin giriş sayfasından şifresiyle her giriş yaptığında bir şey yapmak için, örneğin son girişinin zamanını
tutmak için, sayfalara bir kanca verin. Kanca, oturum kullanıcıyı tuttuktan sonra ve yalnızca giriş başarılı olduğunda çalışır:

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

Kanca, panelin kendi sayfasında şifreyle yapılan girişlerde ve uygulamanızın, aşağıdaki callback gibi, <!-- go -->`FinishSignIn`<!-- /go --><!-- rust -->`finish_sign_in`<!-- /rust -->
ile bitirdiği girişlerde çalışır. Uygulamanız framework'ün kendi login'ini çağırdığında çalışmaz.

### Başka bir giriş yolu

Giriş sayfasında formdan fazlası, örneğin bir "Sign in with Google" butonu olabilir. Onu `auth.login.after` render
hook'una, [panelden](../styling/render-hooks.md#giri-sayfas) ya da bir
[plugin'den](../plugins/server-part.md#render-hooklardaki-eler) ekleyin. Buton uygulamanızın bir route'unu açar ve
kişiye girişi uygulamanız yaptırır. Framework'te bunun için <!-- go -->[social login](https://laravel.com/go/docs/social-login)<!-- /go --><!-- rust -->[social login](https://laravel.com/rust/docs/social-login)<!-- /rust -->
vardır.

Butonun arkasındaki iki route şunlardır. İlki kişileri Google'a gönderir, ikincisi ise Google'ın onları geri gönderdiği
callback'tir. Yalnızca zaten kullanıcı olan kişileri içeri alır:

```go
// handlers/google/google.go
package google

import (
	"database/sql"
	"errors"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth/social"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Redirect, kişileri Google'a gönderir.
func Redirect(r *web.Request) *web.Response {
	return social.Redirect(r, social.Google)
}

// Callback, Google'ın doğruladığı e-postaya sahip kullanıcıya giriş yaptırır.
func Callback(r *web.Request) *web.Response {
	profile, err := social.User(r, social.Google)
	if errors.Is(err, social.ErrDenied) {
		return refuse(r, "The sign-in with Google was cancelled.")
	}
	if err != nil {
		return web.Fail(err)
	}
	email := profile.VerifiedEmail()
	if email == "" {
		return refuse(r, "Google hasn't verified your email.")
	}
	user, err := model.Query[models.User]().WhereEq("email", email).First(r)
	if errors.Is(err, sql.ErrNoRows) {
		return refuse(r, "Only people of the shop may sign in.")
	}
	if err != nil {
		return web.Fail(err)
	}
	// Giriş yaptırır ve panelin ilk açtıkları sayfasına geri gönderir.
	return larakit.FinishSignIn(r, "/admin", &user, false)
}

// refuse, kişileri giriş sayfasına geri gönderir; sayfa onlara mesajı gösterir.
func refuse(r *web.Request, message string) *web.Response {
	inertia.Flash(r, "larakit", map[string]string{"type": "danger", "message": message})
	// Panelin giriş sayfası. Path sayfayı taşırsa burada da değiştirin.
	return web.Redirect("/admin/login")
}
```

```rust
// src/http/handlers/google.rs
use laravel::auth::social::{self, Provider};
use laravel::http::{IntoResponse, Redirect, Request, Response};
use laravel::inertia;
use serde_json::json;

use crate::models::User;

/// Kişileri Google'a gönderir.
pub async fn redirect() -> laravel::Result<Redirect> {
    social::redirect(Provider::GOOGLE)
}

/// Google'ın doğruladığı e-postaya sahip kullanıcıya giriş yaptırır.
pub async fn callback(request: Request) -> laravel::Result<Response> {
    let profile = match social::user(Provider::GOOGLE).await {
        Err(social::Error::Denied) => return refuse("The sign-in with Google was cancelled."),
        profile => profile?,
    };
    let Some(email) = profile.verified_email().map(str::to_lowercase) else {
        return refuse("Google hasn't verified your email.");
    };
    let Some(user) = User::first_where(User::email.eq(&email)).await? else {
        return refuse("Only people of the shop may sign in.");
    };
    // Giriş yaptırır ve panelin ilk açtıkları sayfasına geri gönderir.
    larakit::finish_sign_in(request, "/admin", user, false).await
}

/// Kişileri giriş sayfasına geri gönderir; sayfa onlara mesajı gösterir.
fn refuse(message: &str) -> laravel::Result<Response> {
    inertia::flash("larakit", json!({ "type": "danger", "message": message }))?;
    // Panelin giriş sayfası. `.path(...)` sayfayı taşırsa burada da değiştirin.
    Ok(Redirect::to("/admin/login").into_response())
}
```

Onlara uygulamanızın web route'ları arasında adreslerini verin:

<!-- go -->
```go fragment
route.Get("/auth/google/redirect", google.Redirect)
route.Get("/auth/google/callback", google.Callback)
```
<!-- /go -->
<!-- rust -->
```rust fragment
route.get("/auth/google/redirect", google::redirect);
route.get("/auth/google/callback", google::callback);
```
<!-- /rust -->

Callback <!-- go -->`larakit.FinishSignIn`<!-- /go --><!-- rust -->`larakit::finish_sign_in`<!-- /rust --> ile biter. Panelin yolunu,
kullanıcıyı ve "Remember me" gibi oturumun açık tutulup tutulmayacağını alır. Sonra panelin kendi sayfasının doğru bir
şifreden sonra yaptığını yapar: kişiye giriş yaptırır, [kancayı](#giriten-sonra) çalıştırır ve kişiyi ilk açtığı
sayfaya, yoksa panele gönderir. Kanca başarısız olursa kişinin oturumu yeniden kapatılır.

Şunlar hatadır ve kimseye giriş yaptırılmaz:

- O yolda bir panel yoktur. Yolu tam olarak paneldeki gibi, sonunda eğik çizgi olmadan yazın.
- [Uygulamanızın giriş sistemini](#uygulamanzn-kendi-giri-sistemi) kullandığı için panelin kendi giriş sayfaları yoktur.
- Kullanıcı, panelin girişine verilenden başka bir türdedir.

Framework'ün kendi login'ini çağıran bir callback yine giriş yaptırır, ama panel buna katılmaz. Kanca
çalışmaz; panele ileride girişten sonra ikinci bir adım gelirse o da çalışmaz. Böyle bir callback'i değiştirirken
kancanın yaptığı işten tekrarladıklarını çıkarın, yoksa o iş iki kez yapılır.

Gerisini framework'ün social login sayfası anlatır: `.env` içindeki client id'yi ve secret'ı, e-postası değişen bir
kullanıcının yeniden bulunabilmesi için sağlayıcının ona verdiği id'nin nasıl tutulacağını.

Örnek kişileri yalnızca e-postalarıyla bulur; yani kullanıcı tablosundaki e-postalara güvenir. Panelin profil sayfası
yeni bir e-postayı doğrulamadan kaydeder; bu yüzden biri oraya başka birinin adresini yazmış olabilir. Bir hesap,
sahibinin hiç doğrulamadığı bir adresle açıldıysa hesabı açan kişi şifresini elinde tutar ve adresin gerçek sahibi
sağlayıcı üzerinden giriş yaptığında hesabı onunla paylaşır. Bu yüzden kişileri önce sağlayıcının id'siyle arayın ve
e-postası hiç doğrulanmamış bir hesabın şifresini silin; framework'ün sayfası bunu gösterir.

<!-- go -->
Örnek e-postayı tam olarak sağlayıcının verdiği gibi arar, PostgreSQL ve SQLite da büyük harfleri küçüklerden ayırır; bu
yüzden orada büyük ve küçük harfleri farklı kaydedilmiş bir adres bulunmaz. Kullanıcılarınızın e-postalarını küçük harfle
kaydedin, sağlayıcınınkini de `strings.ToLower` ile küçük harfe çevirin: panelin profil sayfası e-postayı yazıldığı gibi
tutar.
<!-- /go -->

<!-- rust -->
Örnek e-postayı küçük harfle arar; bu yüzden kullanıcılarınızın e-postalarını da küçük harfle kaydedin: panelin profil
sayfası e-postayı yazıldığı gibi tutar, PostgreSQL ve SQLite da büyük harfleri küçüklerden ayırır.
<!-- /rust -->

Panele kimin girebileceğine yine erişim kontrolü karar verir. Callback'in giriş yaptırdığı ama kontrolün reddettiği biri
panelin 403 sayfasını görür.

### Giriş sayfasında bir mesaj

Giriş sayfası, uygulamanızın `larakit` anahtarıyla flash'ladığı bir mesajı gösterir; yukarıdaki callback birini
reddettiğinde bunu yapar. Bu, framework'ün kendi Inertia flash'ıdır ve iki değeri vardır:

| Anahtar | Ne tutar |
|---|---|
| `type` | Bir sorun için `danger` ya da `success` |
| `message` | Metin |

Mesaj formun ve `auth.login.before`'un içindekilerin üstündedir. Bir kez gösterilir: sayfa yeniden yüklendiğinde artık
yoktur. Metin olarak gösterilir; içindeki HTML, HTML olarak çizilmez.

### Şifresiz giriş

Öbür giriş yolu tek yol da olabilir. Panelin bunun için kendi ayarı yoktur: böyle bir yol getiren bir plugin, siz bunu o
plugin'in bir seçeneğiyle istediğinizde [şifreleri kapatır](../plugins/server-part.md#ifreleri-kapatmak).

| Parça | Şifreler kapalıyken |
|---|---|
| Giriş sayfası | Form, "Remember me" ve "Forgot your password?" yoktur. Mesaj ve iki render hook kalır |
| `POST /admin/api/auth/login` | Bulunamaz (404); yani orada doğru bir şifre bile kimseye giriş yaptırmaz |
| `POST /admin/api/auth/forgot`, `POST /admin/api/auth/reset` | Bulunamaz (404) |
| `/admin/forgot-password`, `/admin/reset-password/{token}` | Giriş sayfasına yönlendirir; böylece bir e-postadaki eski bir bağlantı yine bir yere çıkar |
| Profil sayfası | Ad ve e-posta kalır. Şifre bölümü yoktur ve `POST /admin/api/profile/password` bulunamaz (404) |
| Zaten giriş yapmış kişiler | Oturumları açık kalır |
| `larakit:user` komutu | Yine şifresi olan bir kullanıcı oluşturur, ama panel o şifreyi kabul etmez |
| Girişten sonraki kanca | Öbür giriş yolu <!-- go -->`FinishSignIn`<!-- /go --><!-- rust -->`finish_sign_in`<!-- /rust --> ile bittiğinde çalışır |

Panelde <!-- go -->`NoPasswordReset()`<!-- /go --><!-- rust -->`.no_password_reset()`<!-- /rust --> de varsa unutulan şifrenin iki adresi, önceki gibi uygulamanızın kalır.

Acil durum girişi yoktur. Sağlayıcı çalışmazken kimse panelin sayfasından giriş yapamaz; geri dönmenin yolu plugin'in
seçeneğini değiştirip deploy etmektir. Panel başlarken plugin'in bir buton ya da bileşen getirdiğini kontrol eder, butonun
çalıştığını değil. Bu yüzden şifreleri kapatmadan önce onunla bir kez giriş yapın.

Profil sayfasında kişiler e-postalarını yine değiştirebilir; bu yüzden kişileri yalnızca e-postayla bulan bir callback,
e-postasını değiştiren birini artık bulamaz ve o kişinin başvurabileceği bir şifre de yoktur: kişileri sağlayıcının
id'siyle bulun ya da profil sayfasını <!-- go -->`NoProfile()`<!-- /go --><!-- rust -->`.no_profile()`<!-- /rust --> ile kaldırın.

Bu yalnızca bu panelin kendi sayfalarını kapsar. Uygulamanızın başka bir giriş sayfasını ya da session'ı paylaşan ve hâlâ
şifre alan ikinci bir paneli kapatmak size düşer:
[Güvenlik](../advanced/security.md#hl-uygulamanzn-ii-olanlar) sayfasına bakın.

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
