---
title: Multi-tenancy
description: Kullanıcıların takımlar ya da çalışma alanları arasında geçiş yapmasını sağlayın, her birine yalnızca kendi kayıtlarını ve rollerini gösterin.
---

# Multi-tenancy

Tenancy'li bir panel aynı anda birden fazla takıma, mağazaya ya da çalışma alanına aittir. Her ziyaretçi bir anda
bunlardan birinde, yani tenant'ta (kiracıda) çalışır; menüde başka birini seçmek için bir seçici bulunur. Aynı panel
birbirinin kayıtlarını görmemesi gereken insan gruplarına hizmet ediyorsa buna ihtiyacınız vardır.

Larakit ziyaretçinin seçtiği tenant'ı tutar, ziyaretçinin ona ait olduğunu denetler ve kodunuza hangisi olduğunu
söyler. "Tenant'a ait olmak"ın ne anlama geldiğine, örneğin her tablodaki bir `team_id` sütununa, kodunuz karar verir.

İşte her müşterinin bir takıma ait olduğu bir mağaza. id'si 1 olan yönetici bütün takımlar arasında geçiş yapabilir;
diğer herkes kendi takımında çalışır:

```go
// admin/admin.go
package admin

import (
	"context"
	"strconv"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	p := &larakit.Panel{
		Name:    "Shop",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Customers()},
	}
	return p.Tenancy(teams)
}

// teams, ziyaretçinin aralarında geçiş yapabileceği tenant'lardır.
func teams(ctx context.Context) ([]larakit.Tenant, error) {
	q := model.Query[models.Team]().OrderBy("name")
	if auth.ID(ctx) != "1" {
		user := auth.User[models.User](ctx)
		if user.TeamID == nil {
			return nil, nil
		}
		q = q.WhereEq("id", *user.TeamID)
	}
	list, err := q.Get(ctx)
	if err != nil {
		return nil, err
	}
	tenants := make([]larakit.Tenant, 0, len(list))
	for _, team := range list {
		tenants = append(tenants, larakit.Tenant{ID: strconv.FormatInt(team.ID, 10), Name: team.Name})
	}
	return tenants, nil
}

// Customers yalnızca aktif takımın müşterilerini gösterir.
func Customers() *larakit.Resource[models.Customer] {
	return larakit.For[models.Customer]("customers", "Customers").
		Icon("users").
		Query(func(ctx context.Context, q *model.Builder[models.Customer]) *model.Builder[models.Customer] {
			return q.WhereEq("team_id", larakit.TenantID(ctx))
		}).
		Columns(larakit.TextColumn("name"), larakit.TextColumn("email")).
		Form(func(in models.CustomerInput, c *models.Customer) {
			c.Name, c.Email, c.Country = in.Name, in.Email, in.Country
		},
			larakit.TextInput("name").Required(),
			larakit.TextInput("email").Email().Required(),
			larakit.TextInput("country"),
		)
}
```

```rust
// src/admin.rs
use larakit::{Panel, Resource, Tenant, TextColumn, TextInput};
use laravel::http::Request;
use laravel::model::{create, update};

use crate::models::{Customer, CustomerInput, Team, User};

pub fn panel() -> Panel {
    Panel::new("Shop", "/admin", |request| larakit::user_id(request).is_some())
        .tenancy(teams)
        .screen(customers())
}

/// Ziyaretçinin aralarında geçiş yapabileceği tenant'lar.
async fn teams(request: Request) -> laravel::Result<Vec<Tenant>> {
    let mut query = Team::query().order_by(Team::name);
    if larakit::user_id(&request) != Some("1") {
        let user: Option<User> = request.user().await?;
        let Some(team) = user.and_then(|u| u.team_id) else {
            return Ok(Vec::new());
        };
        query = query.filter(Team::id.eq(team));
    }
    let teams = query.get().await?;
    Ok(teams
        .into_iter()
        .map(|team| Tenant::new(team.id.to_string(), team.name))
        .collect())
}

/// Aktif takımın id'si; takım yoksa hiçbir satırla eşleşmeyen 0.
fn team_of(request: &Request) -> i64 {
    larakit::tenant_id(request)
        .and_then(|id| id.parse().ok())
        .unwrap_or_default()
}

/// Yalnızca aktif takımın müşterileri.
pub fn customers() -> Resource<Customer> {
    Resource::new("customers", "Customers", Customer::query)
        .icon("users")
        .query(|request, q| q.filter(Customer::team_id.eq(team_of(request))))
        .columns([
            TextColumn::make(Customer::name),
            TextColumn::make(Customer::email),
        ])
        .form_with_request(
            [
                TextInput::make(Customer::name).required(),
                TextInput::make(Customer::email)
                    .email()
                    .required(),
                TextInput::make(Customer::country),
            ],
            |request, input: CustomerInput| {
                let team = team_of(request);
                async move {
                    create!(Customer {
                        team_id: Some(team),
                        name: input.name,
                        email: input.email,
                        country: input.country,
                    })
                    .await
                }
            },
            |_, mut customer, input: CustomerInput| async move {
                update!(customer {
                    name: input.name,
                    email: input.email,
                    country: input.country,
                })
                .await?;
                Ok(customer)
            },
        )
}
```

<!-- go -->
Yeni bir müşteri aktif takımı, isteğin context'iyle çalışan modelin `Creating` hook'unda alır. Bunu `app/models`
içindeki `Customer` modeline ekleyin:

```go fragment
func (c *Customer) Creating(ctx context.Context) error {
	if id, err := strconv.ParseInt(larakit.TenantID(ctx), 10, 64); err == nil {
		c.TeamID = &id
	}
	return nil
}
```
<!-- /go -->

Yönetici olarak giriş yapın: menüde, panelin adının altında bütün takımları içeren bir seçici bulunur. Birini seçin,
sayfa o takımın müşterileriyle yeniden çizilir. Yeni bir müşteri aktif takıma girer. Sayfayı yenileyin ya da paneli
yeni bir sekmede açın, takım yine aynıdır.

## Tenant'lar

Panele verdiğiniz fonksiyon, ziyaretçinin kullanabileceği tenant'ları listeler. Panele gelen her istekte çalışır; bu
yüzden onu tek bir hızlı sorguyla sınırlı tutun.

<!-- go -->
| `Tenant` alanı | Nedir |
|---|---|
| `ID` | Tenant'ın id'si; kodunuz onu `TenantID` ile geri okur |
| `Name` | Seçicideki adı |
| `Slug` | Varsa kısa bir ad |
| `Avatar` | Bir resmin adresi. Yoksa seçici ilk harfi gösterir |
| `Color` | O harf için bir renk |
<!-- /go -->
<!-- rust -->
| Metot | Nedir |
|---|---|
| `Tenant::new(id, name)` | Tenant'ın id'si (kodunuz onu `tenant_id` ile geri okur) ve seçicideki adı |
| `.slug(slug)` | Varsa kısa bir ad |
| `.avatar(url)` | Bir resmin adresi. Yoksa seçici ilk harfi gösterir |
| `.color(color)` | O harf için bir renk |

`.tenancy(...)` yukarıdaki gibi request alan async bir fonksiyon ya da bir `Tenancy` alır: `Tenancy::new(...)` aynısıdır,
`Tenancy::sync(|request| ...)` ise async olmayan bir fonksiyon alır.
<!-- /rust -->

Listesi boş olan bir ziyaretçinin tenant'ı yoktur. Sayfaları tenant olmadan çalışır; bu yüzden yukarıdaki gibi
sınırlanmış bir sorgu hiçbir şey göstermez.

## Hangi tenant aktif

Aktif tenant ziyaretçinin session'ında tutulur; böylece her sayfa, yenileme, yeni sekme ve sunucu tarafında render
aynı tenant'ı gösterir. Panele gelen her istekte Larakit şunu alır:

1. Ziyaretçinin en son seçtiği tenant, hâlâ listesindeyse.
2. Değilse listedeki ilk tenant. Ziyaretçiden alınmış bir tenant bu şekilde sessizce sona erer; ziyaretçi panelin
   dışında kalmaz.

Seçici, CSRF token'ıyla birlikte `{"tenant": "2"}` gövdesini `{path}/tenant` adresine, örneğin `/admin/tenant`'a,
POST ederek seçim yapar. Ziyaretçinin listesinde olmayan bir tenant 403 ile reddedilir ve hiçbir şey değişmez. Ardından
sayfa yeniden çizilir; widget'ları ve ilişki yöneticileri yeni tenant için yeniden yüklenir.

Bir tenant seçmek, bir [rol önizlemesini](../users/role-preview.md) sona erdirir; çünkü roller
bir tenant'a aittir: rol yeni tenant'ta olmayabilir.

## Sorgularınızı tenant'a göre sınırlamak

Larakit sorgularınıza kendiliğinden bir koşul eklemez. Bir tenant'a ait olan her şeyi aktif tenant'ın id'siyle
sınırlayın:

<!-- go -->
- `larakit.TenantID(ctx)` aktif tenant'ın id'sini, tenant yoksa `""` verir.
- `larakit.CurrentTenant(ctx)` `Tenant`'ın tamamını ve bir tenant olup olmadığını verir.

İkisi de Larakit'in kodunuza bir context verdiği her yerde çalışır: bir ekranın `Query`'si, aksiyonlar, widget'lar,
sayfalar, badge'ler ve panel kaydederken çalışan model hook'ları.
<!-- /go -->
<!-- rust -->
- `larakit::tenant_id(request)` aktif tenant'ın id'sini, tenant yoksa `None` verir.
- `larakit::tenant(request)` `Tenant`'ın tamamını verir.

İkisi de request'e ihtiyaç duyar; bu yüzden onu alan varyantları kullanın: bir ekranın `.query(...)`'si,
`.form_with_request(...)`, `.navigation_badge_with_request(...)`, bir sayfadaki `.load_with_request(...)` ve
`*_with_request` widget'ları.
<!-- /rust -->

İlk sınırlamanız gereken, ekranın sorgusudur: tabloyu, formları, aksiyonları ve genel aramayı o sınırlar. Böylece başka
bir tenant'ın kaydı, biri adresini elle yazsa bile 404 ile cevap verir.
[Widget'larınızı](../widgets/overview.md) ve [badge'lerinizi](navigation.md#badgeler) de sınırlayın; onlar kendi
sorgularını çalıştırır.

## Tenant başına roller

[Veritabanındaki rollerle](../users/roles.md) her tenant'ın kendi rolleri olur. Roller ekranı
aktif tenant'ın rollerini listeler, oluşturur ve değiştirir; kişilerin rolleri de tenant başına tutulur: biri bir
takımda editör, diğerinde yalnızca izleyici olabilir.

<!-- go -->
`SaveRole`, `DeleteRole`, `GiveRole`, `TakeRole`, `RolesOf`, `ListRoles` ve `GetRole` aldıkları context'in tenant'ında çalışır.
Panelin içinde bu, aktif tenant'tır. Dışında, örneğin bir seeder'da, önce context'e bir tenant verin:

```go
// seeders.go
package seeders

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
)

// Editors, 7 numaralı kullanıcıya 2 numaralı takımda editor rolünü verir.
func Editors(ctx context.Context) error {
	ctx = larakit.WithTenant(ctx, larakit.Tenant{ID: "2"})
	err := larakit.SaveRole(ctx, larakit.Role{
		Name:        "editor",
		Label:       "Editor",
		Permissions: []string{"customers.view", "customers.update"},
	})
	if err != nil {
		return err
	}
	return larakit.GiveRole(ctx, "7", "editor")
}
```
<!-- /go -->
<!-- rust -->
`save_role`, `delete_role`, `give_role`, `take_role` ve `roles_of` içinde çalıştıkları isteğin aktif tenant'ında
çalışır. Panelin dışında, örneğin bir seeder'da, tenant'ı `_for_tenant` fonksiyonlarıyla belirtin:

```rust
// src/seeders.rs
use larakit::Role;

/// 7 numaralı kullanıcıya 2 numaralı takımda editor rolünü verir.
pub async fn editors() -> laravel::Result<()> {
    larakit::save_role_for_tenant(
        Some("2"),
        &Role {
            name: "editor".into(),
            label: "Editor".into(),
            permissions: vec!["customers.view".into(), "customers.update".into()],
        },
    )
    .await?;
    larakit::give_role_for_tenant(Some("2"), "7", "editor").await
}
```

`list_roles_for_tenant(tenant)` ve `get_role_for_tenant(tenant, name)` onları geri okur.
<!-- /rust -->

Tenant olmadan kaydedilmiş bir rol, örneğin panelde tenancy yokken oluşturulmuş bir rol, böyle bir panelde hiçbir şey
vermez. Bu, tenant'ı olmayan bir ziyaretçi için de geçerlidir. O rolleri bir tenant'ta yeniden kaydedin.

Süper yöneticiler koddan gelir; bu yüzden her tenant'ta her şeyi yapabilirler.

## Seçici

Seçici, layout'un `tenantSwitcher` parçasıdır: panelin adının altında ya da menüyü değiştirdiyseniz kendi menünüzün
üstünde durur. Onu kendi bileşeninizle çizmek için bir kopyasını yayımlayın ve değiştirin:

```bash
npx larakit ui publish tenantSwitcher
```

Bu komut `resources/js/larakit/components/parts/TenantSwitcher.tsx` dosyasını yazar ve paneldeki parçayı ona verir.
Bileşen tenant'ları, aktif olanı ve geçiş yapan `choose`'u alır. İşte sade bir select:

```tsx
import type { TenantSwitcherProps } from '@larakit/react';

export default function TenantSwitcher({ tenants, active, choose }: TenantSwitcherProps) {
  return (
    <select
      value={active?.id}
      onChange={(event) => {
        const tenant = tenants.find((t) => t.id === event.target.value);
        if (tenant) choose(tenant);
      }}
    >
      {tenants.map((tenant) => (
        <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
      ))}
    </select>
  );
}
```

Layout'un parçalarını ve her birinin ne aldığını [Layout parçaları](../styling/layout-parts.md) sayfası anlatır.
