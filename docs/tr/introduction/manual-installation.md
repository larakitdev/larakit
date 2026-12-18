---
title: Elle kurulum
description: Install komutunun attığı her adım; komutun değiştiremediği bir proje için.
---

# Elle kurulum

Komutun attığı adımlar bunlardır. Komut projenizi değiştiremediğinde, örneğin kendine ait bir bootstrap'i olan bir
projede, bunları izleyin.

**1. Paketi ekleyin.**

<!-- go -->
```bash
go get github.com/larakitdev/larakit-go@v0.6.1
```
<!-- /go -->
<!-- rust -->
```bash
cargo add larakit@=0.6.1
```
<!-- /rust -->

**2. npm paketlerini ekleyin**, aynı sürümde:

```bash
npm install @larakit/core@^0.6.1 @larakit/react@^0.6.1
```

<!-- go -->
**3. Paneli yazın**, `admin/admin.go` içine. En kısa panel budur: bir ad, bir yol ve kimin girebileceği. `Access`
zorunludur.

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
		Auth:   larakit.Auth[models.User](),
	}
}
```

**4. Kaydedin.** Bir panel bir Laravel paketidir: onu `bootstrap/app.go` içinde `Packages` listesine ekleyin ve
`admin` paketini import edin (modülünüzün adıyla; yeni bir uygulamada bu ad `app`'tir).

```go fragment
// bootstrap/app.go
import (
	// ...
	"app/admin"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{admin.Panel()},
		// ...
	}
}
```
<!-- /go -->
<!-- rust -->
**3. Paneli yazın**, `src/admin.rs` içine. En kısa panel budur: bir ad, bir yol ve kimin girebileceği; üçünü de
`Panel::new` ister.

```rust
// src/admin.rs
use larakit::Panel;

use crate::models::User;

/// The admin panel at /admin.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
}
```

**4. Kaydedin.** Bir panel bir service provider'dır: onu `src/app.rs` içinde `with_providers` altında ekleyin ve
modülü `src/lib.rs` içinde `pub mod admin;` ile tanımlayın.

```rust fragment
// src/app.rs
pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_providers(|providers| {
            providers.add(crate::admin::panel());
        })
        // ...
}
```
<!-- /rust -->

Panelin sayfaları Inertia sayfalarıdır; bu yüzden uygulamanın web middleware'i, yeni bir uygulamada olduğu gibi,
Inertia'nın middleware'ine ihtiyaç duyar.

**5. Sayfaları ekleyin.** `resources/js/pages/larakit/` içinde, her biri tek satırlık sekiz dosya oluşturun:

| Dosya | İçerik |
|---|---|
| `Dashboard.tsx` | `export { Dashboard as default } from '@larakit/react/pages';` |
| `Page.tsx` | `export { Page as default } from '@larakit/react/pages';` |
| `Profile.tsx` | `export { Profile as default } from '@larakit/react/pages';` |
| `Error.tsx` | `export { Error as default } from '@larakit/react/pages';` |
| `Resource/Index.tsx` | `export { ResourceIndex as default } from '@larakit/react/pages';` |
| `Auth/Login.tsx` | `export { Login as default } from '@larakit/react/pages';` |
| `Auth/ForgotPassword.tsx` | `export { ForgotPassword as default } from '@larakit/react/pages';` |
| `Auth/ResetPassword.tsx` | `export { ResetPassword as default } from '@larakit/react/pages';` |

**6. `larakit()` fonksiyonunu çağırın**, `resources/js/app.tsx` içinde `createInertiaApp` öncesinde; ve
[Frontend](what-install-writes.md#frontend) bölümünde olduğu gibi **stilleri** `resources/css/app.css` dosyasına **ekleyin**.

**7. Build edin ve migrate edin.** `npm install` ve `npm run build` çalıştırın. Ardından
[Kurulum](installation.md#2-veritabann-sein) sayfasındaki veritabanı çalışırken uygulamanızın migration'larını
çalıştırın ve giriş yapacak ilk kişiyi ekleyin:

<!-- go -->
```bash
go run . migrate
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- migrate
cargo run -- larakit:user
```
<!-- /rust -->

İkinci komut, giriş yapacak birinin adını, e-postasını ve şifresini sorar. Sonra `laravel dev` çalıştırın,
`http://127.0.0.1:8000/admin` adresini açın ve [Kurulum](installation.md#4-uygulamay-altrn) sayfasındaki
gibi giriş yapın.
