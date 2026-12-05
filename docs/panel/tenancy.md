---
title: Multi-tenancy
description: Workspace switching, request-scoped tenants, and tenant-scoped queries, widgets, and roles.
---

# Multi-tenancy

Larakit supports multi-tenant admin panels out of the box. When tenancy is enabled, Larakit adds a workspace switcher to the navigation shell, sends the active tenant ID on every API request via the `X-Larakit-Tenant` header, validates that the visitor actually belongs to the requested tenant, and exposes the resolved tenant to your queries, widgets, pages, and roles.

## Enabling tenancy

<!-- go -->
Pass a resolver function to `Panel.Tenancy`:
<!-- /go -->

```go
panel := &larakit.Panel{
	Name:   "App",
	Path:   "/admin",
	Access: func(r *web.Request) bool { return auth.Check(r) },
	// ...
}

panel.Tenancy(func(ctx context.Context) ([]larakit.Tenant, error) {
	return loadTenantsForUser(ctx, auth.ID(ctx))
})
```

<!-- go -->
Each `larakit.Tenant` has `ID`, `Name`, and optional `Slug`, `Avatar`, and `Color`.

Read the active tenant anywhere inside resource queries, actions, widgets, or pages with:

- `larakit.CurrentTenant(ctx) (larakit.Tenant, bool)`
- `larakit.TenantID(ctx) string`
<!-- /go -->

```go
larakit.For[models.Post]("posts", "Posts").
	Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.WhereEq("tenant_id", larakit.TenantID(ctx))
	})
```

<!-- rust -->
Pass an async resolver closure (or `Tenancy::new` / `Tenancy::sync`) to `Panel::tenancy`:
<!-- /rust -->

```rust
Panel::new("App", "/admin", |request| larakit::user_id(request).is_some())
    .tenancy(|request| async move {
        let uid = larakit::user_id(&request).unwrap_or_default().to_owned();
        load_tenants_for_user(&uid).await
    })
```

<!-- rust -->
Each `Tenant` is built with `Tenant::new(id, name)` and optional `.slug(...)`, `.avatar(...)`, and `.color(...)`.

Read the active tenant from `&Request`:

- `larakit::tenant(request) -> Option<&Tenant>`
- `larakit::tenant_id(request) -> Option<&str>`

Use request-aware builders when scoping by tenant:
<!-- /rust -->

```rust
Resource::new("posts", "Posts", Post::query)
    .query(|request, q| {
        let tid = larakit::tenant_id(request).unwrap_or_default().to_owned();
        q.filter(Post::tenant_id.eq(tid))
    })
    .navigation_badge_with_request(|request| {
        let tid = larakit::tenant_id(request).unwrap_or_default().to_owned();
        async move { Post::query().filter(Post::tenant_id.eq(tid)).count().await }
    })
```

## How tenant resolution works

1. On every authenticated panel API request, Larakit calls your tenant resolver for the current visitor.
2. It reads `X-Larakit-Tenant`<!-- go --> (falling back to the `?tenant=` query parameter)<!-- /go -->.
3. If no tenant is specified and the visitor has at least one tenant, the **first** tenant in the list becomes active.
4. If the requested tenant ID is not in the visitor's allowed list, Larakit responds with `403 Forbidden` before any resource, widget, or page handler runs.

## Tenant-scoped roles

<!-- go -->
When both `Tenancy` and `Roles` are enabled, `SaveRole`, `DeleteRole`, `GiveRole`, `TakeRole`, `RolesOf`, and the
built-in [roles screen](../permissions.md#built-in-roles-screen) automatically scope roles and memberships to
`TenantID(ctx)`.
<!-- /go -->
<!-- rust -->
When both `.tenancy(...)` and `.roles(...)` are enabled, the built-in
[roles screen](../permissions.md#built-in-roles-screen) scopes roles to `tenant_id(request)` automatically, and you can
manage tenant-scoped roles programmatically with `save_role_for_tenant`, `delete_role_for_tenant`,
`give_role_for_tenant`, `take_role_for_tenant`, and `roles_of_for_tenant`.
<!-- /rust -->

## Customizing the switcher UI

The built-in workspace switcher is one of the 22 overridable UI parts (`tenantSwitcher`). Scaffold a local override with:

```bash
npx larakit ui publish tenantSwitcher
```

See [Plugins](../plugins.md#browser-code) and [The command line](../cli.md#ui) for details.
