---
title: Multi-tenancy
description: Let people switch between teams or workspaces, and show each one only its own records and roles.
---

# Multi-tenancy

A panel with tenancy belongs to several teams, shops or workspaces at once. Each visitor works in one of them at a
time, the tenant, and the menu has a switcher to choose another. You need it when the same panel serves groups of
people that must not see each other's records.

Larakit keeps the tenant the visitor chose, checks that they belong to it, and tells your code which one it is. Your
code decides what "belongs to the tenant" means, such as a `team_id` column on each table.

Here is a shop where each customer belongs to a team. The admin with id 1 may switch between every team; everyone
else works in their own team:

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

// teams are the tenants the visitor may switch between.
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

// Customers shows the customers of the active team only.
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

/// The tenants the visitor may switch between.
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

/// The active team's id, or 0 when there is none, which matches no row.
fn team_of(request: &Request) -> i64 {
    larakit::tenant_id(request)
        .and_then(|id| id.parse().ok())
        .unwrap_or_default()
}

/// The customers of the active team only.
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
A new customer gets the active team in the model's `Creating` hook, which runs with the request's context. Add it
to the `Customer` model in `app/models`:

```go fragment
func (c *Customer) Creating(ctx context.Context) error {
	if id, err := strconv.ParseInt(larakit.TenantID(ctx), 10, 64); err == nil {
		c.TeamID = &id
	}
	return nil
}
```
<!-- /go -->

Sign in as the admin and the menu has a switcher under the panel's name, with every team. Choose one and the page
draws again with that team's customers. A new customer goes into the active team. Reload the page or open the panel
in a new tab, and it is still the same team.

## The tenants

The function you give the panel lists the tenants the visitor may use. It runs on every request to the panel, so keep
it to one quick query.

<!-- go -->
| Field of `Tenant` | What it is |
|---|---|
| `ID` | The tenant's id, as your code reads it back with `TenantID` |
| `Name` | Its name in the switcher |
| `Slug` | A short name, if you have one |
| `Avatar` | The address of a picture. Without one, the switcher shows the first letter |
| `Color` | A color for that letter |
<!-- /go -->
<!-- rust -->
| Method | What it is |
|---|---|
| `Tenant::new(id, name)` | The tenant's id, as your code reads it back with `tenant_id`, and its name in the switcher |
| `.slug(slug)` | A short name, if you have one |
| `.avatar(url)` | The address of a picture. Without one, the switcher shows the first letter |
| `.color(color)` | A color for that letter |

`.tenancy(...)` takes an async function of the request, as above, or a `Tenancy`: `Tenancy::new(...)` is the same,
and `Tenancy::sync(|request| ...)` takes a function that is not async.
<!-- /rust -->

A visitor whose list is empty has no tenant. Their pages run without one, so a query scoped as above shows nothing.

## Which tenant is active

The active tenant is kept in the visitor's session, so every page, a reload, a new tab and server-side rendering show
the same one. On each request to the panel, Larakit takes:

1. The tenant the visitor chose last, while it is still in their list.
2. Otherwise the first tenant in the list. A tenant that was taken away from the visitor ends quietly this way; they
   are not shut out of the panel.

The switcher chooses with a POST to `{path}/tenant`, such as `/admin/tenant`, with `{"tenant": "2"}` and the CSRF
token. A tenant that is not in the visitor's list is refused with 403 and nothing changes. Then the page is drawn
again, and its widgets and relation managers load again for the new tenant.

Choosing a tenant ends a [preview of a role](../users/role-preview.md), because roles belong to
a tenant: the role may not exist in the new one.

## Scoping your queries

Larakit doesn't add a condition to your queries by itself. Scope everything that belongs to a tenant with the active
tenant's id:

<!-- go -->
- `larakit.TenantID(ctx)` gives the active tenant's id, or `""` without one.
- `larakit.CurrentTenant(ctx)` gives the whole `Tenant`, and whether there is one.

Both work wherever Larakit gives your code a context: a screen's `Query`, actions, widgets, pages, badges and the
model hooks that run while the panel saves.
<!-- /go -->
<!-- rust -->
- `larakit::tenant_id(request)` gives the active tenant's id, or `None` without one.
- `larakit::tenant(request)` gives the whole `Tenant`.

Both need the request, so use the variants that get it: a screen's `.query(...)`, `.form_with_request(...)`,
`.navigation_badge_with_request(...)`, `.load_with_request(...)` on a page, and the `*_with_request` widgets.
<!-- /rust -->

A screen's query is the one to scope first: it limits the table, the forms, the actions and global search. A record of another tenant then answers 404, even when someone types its address.
Scope your [widgets](../widgets/overview.md) and [badges](navigation.md#badges) too, since they run queries of their own.

## Roles per tenant

With [roles in the database](../users/roles.md), each tenant has roles of its own. The Roles
screen lists, creates and changes the roles of the active tenant, and people's roles are kept per tenant: someone
can be an editor in one team and only look in another.

<!-- go -->
`SaveRole`, `DeleteRole`, `GiveRole`, `TakeRole`, `RolesOf`, `ListRoles` and `GetRole` work in the tenant of the context they
get. Inside the panel that is the active one. Outside it, such as in a seeder, give the context a tenant first:

```go
// seeders.go
package seeders

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
)

// Editors gives user 7 the editor role in team 2.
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
`save_role`, `delete_role`, `give_role`, `take_role` and `roles_of` work in the active tenant of the request they
run in. Outside the panel, such as in a seeder, name the tenant with the `_for_tenant` functions:

```rust
// src/seeders.rs
use larakit::Role;

/// Gives user 7 the editor role in team 2.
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

`list_roles_for_tenant(tenant)` and `get_role_for_tenant(tenant, name)` read them back.
<!-- /rust -->

A role that was saved without a tenant, such as one from before the panel had tenancy, gives nothing in such a panel.
That is also so for a visitor who has no tenant. Save those roles again in a tenant.

Super admins come from code, so they may do everything in every tenant.

## The switcher

The switcher is the `tenantSwitcher` part of the layout: under the panel's name, or above your own menu if you
replaced it. To draw it with a component of your own, publish a copy and change it:

```bash
npx larakit ui publish tenantSwitcher
```

That writes `resources/js/larakit/components/parts/TenantSwitcher.tsx` and gives the part to it in the panel. The
component gets the tenants, the active one and `choose`, which switches. Here is a plain select:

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

[Layout parts](../styling/layout-parts.md) explains the parts of the layout and what each one gets.
