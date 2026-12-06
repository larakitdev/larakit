---
title: Permissions
description: Decide who may enter the panel, and who may see and change what inside it, in code or with roles in the database.
---

# Permissions

Larakit asks three kinds of questions, and every one of them is answered on the server:

1. **Access**: may this visitor enter the panel at all?
2. **Rules in code**: may they see this screen, this record, this field, this widget, or run this action?
3. **Permissions by name**: is `posts.update` one of theirs? You answer with one function, <!-- go -->`Can`<!-- /go --><!-- rust -->`.can(...)`<!-- /rust -->,
   or keep roles in the database.

Inside the panel, the rules in code and the permissions by name must both agree. The UI hides buttons and menu entries
that the server would refuse, but hiding is never the check: every address of the panel asks again.

## Who may enter

<!-- go -->
`Access` is required: a panel without it stops the application from starting.
<!-- /go -->
<!-- rust -->
The access check is required: it is the third argument of `Panel::new`, so a panel can't be made without it.
<!-- /rust -->

```go
Access: func(r *web.Request) bool { return auth.Check(r) },
```

```rust
Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
```

A visitor that the access check refuses gets 403. With a sign-in, the panel's own (<!-- go -->`Auth: larakit.Auth[models.User]()`<!-- /go --><!-- rust -->`.auth(larakit::auth::<User>())`<!-- /rust -->)
or your application's (<!-- go -->`Auth: larakit.AppAuth("/login")`<!-- /go --><!-- rust -->`.auth(larakit::app_auth("/login"))`<!-- /rust -->), a guest is sent to the sign-in page instead, and the
panel's requests answer 401, so an open form keeps what was typed while they sign in again in another tab. Someone
signed in whom it refuses still gets 403. See [Signing in](panel/configuration.md#signing-in).

## Rules in code

Each rule is a function. Without it, everyone in the panel is allowed.

<!-- go -->
| Function | Decides | When it says no |
|---|---|---|
| `AllowView(func(ctx) bool)` | Who may see the screen at all | No menu entry, and every address of the screen answers 403 |
| `AllowViewRecord(func(ctx, m) bool)` | Who may see a record | The record is left out of the table, and opening it answers 404 |
| `AllowCreate(func(ctx) bool)` | Who may create | No "New" button, and creating answers 403 |
| `AllowUpdate(func(ctx, m) bool)` | Who may change a record | No Edit button for it, and saving answers 403 |
| `AllowDelete(func(ctx, m) bool)` | Which records may be deleted, with `Deletable` | The record has no Delete button and is skipped by the bulk Delete |
| `Authorize(func(ctx, m) bool)` on an action | Whether an action may run on a record | The button is hidden for that record. A bulk action skips it and counts it |
| `AllowSee(func(ctx) bool)` on a field | Who sees a field | The field is left out: its value is neither sent nor written |
| `AllowChange(func(ctx) bool)` on a field | Who may change a field | The field is disabled, and the server keeps its value, whatever is sent |
| `Allow(func(ctx) bool)` on a widget | Who sees a dashboard widget | It is left out, and its address answers 403 |
| `Allow(func(ctx) bool)` on a [custom page](panel/pages.md) | Who may open the page | It is not in the menu, and its addresses answer 403 |
<!-- /go -->
<!-- rust -->
| Method | Decides | When it says no |
|---|---|---|
| `.allow_view(\|request\| ...)` | Who may see the screen at all | No menu entry, and every address of the screen answers 403 |
| `.allow_view_record(\|request, m\| ...)` | Who may see a record | The record is left out of the table, and opening it answers 404 |
| `.allow_create(\|request\| ...)` | Who may create | No "New" button, and creating answers 403 |
| `.allow_update(\|request, m\| ...)` | Who may change a record | No Edit button for it, and saving answers 403 |
| `.allow_delete(\|request, m\| ...)` | Which records may be deleted, with `.deletable()` | The record has no Delete button and is skipped by the bulk Delete |
| `.authorize(\|request, m\| ...)` | Whether an action may run on a record | The button is hidden for that record. A bulk action skips it and counts it |
| `.allow_see(\|request\| ...)` | Who sees a field | The field is left out: its value is neither sent nor written |
| `.allow_change(\|request\| ...)` | Who may change a field | The field is disabled, and the server keeps its value, whatever is sent |
| `.allow(\|request\| ...)` | Who sees a dashboard widget | It is left out, and its address answers 403 |
| `.allow(\|request\| ...)` | Who may open the page | It is not in the menu, and its addresses answer 403 |
<!-- /rust -->

<!-- go -->
The functions get the request's `context.Context`, so `auth.ID(ctx)` and `auth.User[models.User](ctx)` work in them.
<!-- /go -->
<!-- rust -->
The functions get the `&Request`, and `larakit::user_id(request)` gives the id of the user who is logged in.
<!-- /rust -->

```go
isOwner := func(ctx context.Context) bool { return auth.ID(ctx) == "1" }

larakit.For[models.Post]("posts", "Posts").
	Form(func(in models.PostInput, p *models.Post) { p.Title, p.Status, p.Internal = in.Title, in.Status, in.Internal },
		larakit.TextInput("title", "Title").Required(),
		larakit.Select("status", "Status", "draft", "published").AllowChange(isOwner),
		larakit.TextInput("internal", "Internal note").AllowSee(isOwner),
	).
	AllowViewRecord(func(ctx context.Context, p *models.Post) bool {
		return p.Status == "published" || fmt.Sprint(p.UserID) == auth.ID(ctx)
	}).
	AllowCreate(isOwner).
	AllowUpdate(func(ctx context.Context, p *models.Post) bool { return fmt.Sprint(p.UserID) == auth.ID(ctx) }).
	Deletable().
	AllowDelete(func(ctx context.Context, p *models.Post) bool { return p.Status == "draft" }).
	Actions(
		action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
			p.Status = "published"
			return "Published.", model.Save(ctx, p)
		}).Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
	)
```

```rust
fn is_owner(request: &Request) -> bool {
    larakit::user_id(request) == Some("1")
}

Resource::new("posts", "Posts", Post::query)
    .form(
        items![
            text_input("title", "Title", |p: &Post| p.title.clone()).required(),
            select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
                .allow_change(is_owner),
            text_input("internal", "Internal note", |p: &Post| p.internal.clone())
                .allow_see(is_owner),
        ],
        create_post,
        update_post,
    )
    .allow_view_record(|request, post: &Post| {
        post.status == "published"
            || larakit::user_id(request) == Some(post.user_id.to_string().as_str())
    })
    .allow_create(is_owner)
    .allow_update(|request, post: &Post| {
        larakit::user_id(request) == Some(post.user_id.to_string().as_str())
    })
    .deletable(Post::delete)
    .allow_delete(|_, post: &Post| post.status == "draft")
    .actions([Action::new("publish", "Publish", |mut post: Post| async move {
        update!(post { status: "published".to_string() }).await?;
        Ok("Published.".to_string())
    })
    .authorize(|_, post: &Post| post.status == "draft")])
```

`create_post` and `update_post` are the form's async functions, as in [Forms](resources/forms.md).

### Records a visitor may not see

<!-- go -->
`AllowViewRecord` runs on each page of the table after it is loaded. The records it hides still count in the total
and the number of pages. To keep records out entirely, narrow the query instead. `Query` gets the request, so it can
narrow by visitor:
<!-- /go -->
<!-- rust -->
`.allow_view_record` runs on each page of the table after it is loaded. The records it hides still count in the total
and the number of pages. To keep records out entirely, narrow the query instead. `.query(...)` gets the request, so it
can narrow by visitor:
<!-- /rust -->

```go
Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
	if auth.ID(ctx) == "1" {
		return q
	}
	return q.Where("user_id", "=", auth.ID(ctx))
})
```

```rust
Resource::new("my-posts", "My posts", Post::query).query(|request, q| {
    let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
    q.filter(Post::user_id.eq(id.unwrap_or_default()))
})
```

<!-- go -->
`Query` limits what the screen can reach at all: the table, the forms, the actions and global search.
<!-- /go -->
<!-- rust -->
`.query(...)` limits what the screen can reach at all: the table, the forms, the actions and global search.
<!-- /rust -->

## Permissions by name

Every screen, action, widget and page also has a permission with a name. One function answers them all in one
place. It is asked before the rules in code, and both must agree. Without <!-- go -->`Can`<!-- /go --><!-- rust -->`.can(...)`<!-- /rust -->, every
permission is given.

| Name | Opens |
|---|---|
| `{screen}.view` | The screen in the menu and every address of it |
| `{screen}.create`, `{screen}.update` | The form, and adding an option to a select. Only screens with a form have them |
| `{screen}.action.{name}` | One action, and the bulk action of the same name. <!-- go -->`Deletable`<!-- /go --><!-- rust -->`.deletable()`<!-- /rust --> adds `{screen}.action.delete` |
| `{screen}.bulk.{name}` | A bulk action without an action of the same name |
| `widget.{name}` | A dashboard widget |
| `page.{page}` | A page of the panel, its widgets and its buttons, such as `page.reports` |
| `page.{page}.action.{name}` | One button of a page of the panel |
| `page.{page}.save` | Saving the form of a page of the panel |
| `{screen}.page.{page}` | A page of each record, such as `posts.page.history`, with `.action.{name}` for its buttons |
| `page.{plugin}/{page}` | A plugin's page, such as `page.stars/ratings` |
| `notifications` | The bell in the topbar |

```go
Can: func(ctx context.Context, permission string) bool {
	if auth.ID(ctx) == "1" {
		return true // the owner may do everything
	}
	return strings.HasSuffix(permission, ".view") || permission == "posts.update"
},
```

```rust
.can(|request, permission| {
    if larakit::user_id(request) == Some("1") {
        return true; // the owner may do everything
    }
    permission.ends_with(".view") || permission == "posts.update"
})
```

<!-- go -->
`Permissions()` on the panel lists every permission, in the order of the menu, each with a `Name`, a `Label` and a
`Group` such as the screen's label. The list comes from the code, so it always matches it. It is ready once the panel
is checked. Use it to build a screen or a seeder that hands out permissions.
<!-- /go -->
<!-- rust -->
`.permissions()` on the panel lists every permission, in the order of the menu, each with a name, a label and a group
such as the screen's label. The list comes from the code, so it always matches it. Use it to build a screen or a
seeder that hands out permissions.
<!-- /rust -->

## Roles in the database

Instead of <!-- go -->`Can`<!-- /go --><!-- rust -->`.can(...)`<!-- /rust -->, the panel can keep roles in the database. A role is a name, a label and a list of permission
names. A visitor may do what one of their roles gives, and the rules in code still apply. A visitor without a role
sees an empty panel.

Turn them on with the command line, in a panel made by `larakit install`:

```bash
npx larakit roles install --super 1
```

`--super` lists the ids of super admins, who may do everything. For a new panel, `larakit install --roles` makes the
first admin it creates the super admin. The command writes one line into <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->:

```go
Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
```

```rust
.roles(larakit::Roles::logged_in().super_admins(["1"]))
```

To change roles without code, add the [Roles screen](#the-roles-screen) too.

Then run the migrations (<!-- go -->`go run . migrate`<!-- /go --><!-- rust -->`cargo run -- migrate`<!-- /rust -->). The panel brings the migration itself, and only
when roles are on. It creates three tables: `larakit_roles`, `larakit_role_permissions` and `larakit_role_users`.
`npx larakit roles remove` turns roles off again and keeps the tables and their rows. See [The command line](cli.md).

A panel takes roles or <!-- go -->`Can`<!-- /go --><!-- rust -->`.can(...)`<!-- /rust -->, not both.<!-- go --> `Roles` also needs `User`.<!-- /go -->

<!-- go -->
| Field | What it does |
|---|---|
| `Roles.User` | Gives the visitor's id, as kept with their roles. `""` is nobody, who gets nothing |
| `auth.ID` as `User` | Uses the id of the user who is logged in |
| `Roles.SuperAdmins` | Users who may do everything, by id |
| `Roles.Super` | Decides in code who may do everything |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `Roles::new(\|request\| async { ... })` | Gives the visitor's id, as kept with their roles. `None` is nobody, who gets nothing |
| `Roles::logged_in()` | Uses the id of the user who is logged in |
| `.super_admins(["1"])` | Users who may do everything, by id |
| `.super_admin(\|request\| async { ... })` | Decides in code who may do everything |
<!-- /rust -->

Super admins come from code, never from the database. They have every permission, and the rules in code still apply
to them. Without a super admin, nobody can do anything until a role is given.

### The Roles screen

The Roles screen adds "Roles" to the menu: <!-- go -->`RolesScreen`<!-- /go --><!-- rust -->`.roles_screen_with(...)`<!-- /rust --> turns it on. It lists the
roles with how many permissions and people each has, and opens a form to create or change one: its key, its name and its permissions, grouped and searchable, with buttons that tick
all or none. Roles can be deleted there, one at a time or several at once.

```go
panel := &larakit.Panel{
	// ...
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
}
panel.RolesScreen(
	larakit.RolesScreenLabel("Roles"),
	larakit.RolesScreenGroup("Access"),
)
```

```rust
Panel::new("Admin", "/admin", access)
    .roles(larakit::Roles::logged_in().super_admins(["1"]))
    .roles_screen_with(RolesScreen::new().label("Roles").group("Access"))
```

<!-- rust -->
`.roles_screen()` adds it with its defaults: the address `#/roles`, the label "Roles" and the icon `shield`.
<!-- /rust -->

<!-- go -->
| Option | What it does |
|---|---|
| `RolesScreenSlug(slug)` | The address, `roles` by default |
| `RolesScreenLabel(label)` | The name in the menu |
| `RolesScreenIcon(icon)` | The icon in the menu |
| `RolesScreenGroup(group)` | The group in the menu |
| `RolesScreenAllow(fn)` | Who may use it, on top of its permissions |
<!-- /go -->
<!-- rust -->
| Method | What it does |
|---|---|
| `.slug(slug)` | The address, `roles` by default |
| `.label(label)` | The name in the menu |
| `.icon(icon)` | The icon in the menu |
| `.group(group)` | The group in the menu |
| `.allow(fn)` | Who may use it, on top of its permissions |
<!-- /rust -->

It has four permissions, which are in the list with the others: `roles.view`, `roles.create`, `roles.update` and
`roles.action.delete`. A super admin always has them. With [multi-tenancy](panel/tenancy.md), each tenant has roles
of its own.

The screen keeps its own rules, on the server, so nobody gets more than they have:

- A permission the visitor doesn't have is left out when they save a role. Unknown permissions are refused.
- A role that can do something the visitor can't is only shown. They can't change it or delete it, and a bulk delete
  leaves it alone.
- Saving a role needs the version the form was opened with (the `X-Larakit-Version` header), so two people never
  overwrite each other.

The permissions in the form are grouped by screen, page or widget, each group in its own box with a box that ticks the
whole group. Saving a changed role first shows what changes: the permissions it gets and loses, and how many people
have it.

#### Seeing the panel as a role

"See the panel as this role", in the menu of a role's row, opens the panel as someone with only that role would see
it: the menu, the screens, the buttons and the widgets. A bar on top says so and ends the preview. Nothing can be saved
during it, and the rules in code still apply. It is offered only for a role whose every permission the visitor has, so
nobody sees more than they may. The preview stays in the browser tab, so other tabs and other people see nothing of
it.

### Roles in a person's form

A users screen can give roles too, with one field:

```go
larakit.For[models.User]("users", "Users").
	Columns(larakit.Text("name", "Name")).
	Form(fill, larakit.TextInput("name", "Name"), larakit.RolesField("Roles"))
```

```rust
Resource::new("users", "Users", User::query)
    .columns([text("name", "Name", |u: &User| u.name.clone())])
    .form([text_input("name", "Name", |u: &User| u.name.clone()), larakit::roles_field("Roles")], create, update)
```

It lists the roles as checkboxes and keeps them for the record's id, which must be the id that <!-- go -->`User`<!-- /go --><!-- rust -->`Roles`<!-- /rust -->
gives. The form's input needs no field for it, and <!-- go -->`fill` leaves<!-- /go --><!-- rust -->`create` and `update` leave<!-- /rust -->
it alone: the panel saves the roles in the same transaction as the record.

It needs the Roles screen, and keeps its rules: only someone who may update roles sees the field, a role that can do
something the visitor can't is shown but can't be ticked or unticked, and nobody can change their own roles. A form
that doesn't send the field leaves the roles as they are.

Under the roles, "What they can do" lists every permission the ticked roles give, grouped like the Roles screen, with
the roles that give each. It follows the boxes as they are ticked, before anything is saved.

<!-- go -->
A super admin by id (`SuperAdmins`) is shown as one, who can do everything. A check in code (`Super`) can't be asked
about someone else, so for them the list shows what their roles give.
<!-- /go -->
<!-- rust -->
A super admin by id (`.super_admins(...)`) is shown as one, who can do everything. A check in code
(`.super_admin(...)`) can't be asked about someone else, so for them the list shows what their roles give.
<!-- /rust -->

### Giving roles in code

Roles can also be created and given in code, such as in a seeder.

<!-- go -->
| Function | What it does |
|---|---|
| `SaveRole(ctx, role)` | Creates a role, or replaces its label and permissions |
| `DeleteRole(ctx, name)` | Deletes a role. The people who had it lose what it gave |
| `GiveRole(ctx, user, role)` | Gives a role to a user |
| `TakeRole(ctx, user, role)` | Takes a role from a user |
| `RolesOf(ctx, user)` | The names of a user's roles, sorted by name |
<!-- /go -->
<!-- rust -->
| Function | What it does |
|---|---|
| `save_role(&role)` | Creates a role, or replaces its label and permissions |
| `delete_role(name)` | Deletes a role. The people who had it lose what it gave |
| `give_role(user, role)` | Gives a role to a user |
| `take_role(user, role)` | Takes a role from a user |
| `roles_of(user)` | The names of a user's roles, sorted by name |
<!-- /rust -->

```go
err := larakit.SaveRole(ctx, larakit.Role{Name: "editor", Label: "Editor",
	Permissions: []string{"posts.view", "posts.update", "posts.action.publish", "widget.overview"}})
if err != nil {
	return err
}
return larakit.GiveRole(ctx, "7", "editor")
```

```rust
larakit::save_role(&Role {
    name: "editor".into(),
    label: "Editor".into(),
    permissions: vec![
        "posts.view".into(),
        "posts.update".into(),
        "posts.action.publish".into(),
        "widget.overview".into(),
    ],
})
.await?;
larakit::give_role("7", "editor").await?;
```

A user is identified by the same text that <!-- go -->`User`<!-- /go --><!-- rust -->`Roles`<!-- /rust --> gives, such as `"7"`. The permissions of a visitor are read once
for each request, with one query. A role that is given or taken counts from their next request. If the permissions
can't be read, nothing is given.

<!-- go -->
When [multi-tenancy](panel/tenancy.md) is enabled, `SaveRole`, `DeleteRole`, `GiveRole`, `TakeRole`, and `RolesOf`
are scoped to `TenantID(ctx)` automatically.
<!-- /go -->
<!-- rust -->
When [multi-tenancy](panel/tenancy.md) is enabled, use `save_role_for_tenant`, `delete_role_for_tenant`,
`give_role_for_tenant`, `take_role_for_tenant`, and `roles_of_for_tenant`.
<!-- /rust -->

## Every check runs on the server

Each address of the panel checks for itself: the table, a record, the form, every action, the options of a select,
uploads, files, widgets and pages. A request that the UI would never send, such as saving a field that is disabled
or running an action whose button is hidden, gets the same answer as the UI would: 403, 404, or the old value kept.
The tests fail when a new address answers without asking <!-- go -->`Can`<!-- /go --><!-- rust -->`.can(...)`<!-- /rust -->.

A plugin's own routes are the exception: they check for themselves. See [Plugins](plugins.md#routes).
