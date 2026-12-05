---
title: Relation managers
description: Manage child records scoped to a parent record by reusing an existing Resource.
---

# Relation managers

A relation manager attaches a child [resource](overview.md) to a parent resource's view/edit screen. Opening a parent record displays its child records in a nested table—complete with sorting, searching, filters, inline editing, reordering, CSV export, forms, and actions—automatically scoped to that parent.

## Defining a relation manager

<!-- go -->
Use `larakit.HasMany[Parent, Child]` (or `larakit.Relation[Parent, Child]`) with a unique relation slug, display label, foreign key column on the child model, and the child `*larakit.Resource[Child]`:

```go
func Users() *larakit.Resource[models.User] {
	return larakit.For[models.User]("users", "Users").
		Columns(larakit.Text("name", "Name")).
		Viewable().
		Relations(
			larakit.HasMany[models.User, models.Post]("posts", "User Posts", "user_id", childPosts()).
				Icon("file"),
		)
}
```

Larakit automatically:

- Scopes all child queries (`index`, `show`, `update`, `delete`, `actions`, `bulk`, `reorder`, `export`) to rows where `foreignKey == parentKey`.
- Populates `foreignKey` on the child model when creating or updating via `PrepareSetParent` (with automatic support for integer and string keys).
- Enforces both the parent resource's visibility/record access and the child resource's permissions (`{child}.view`, `{child}.create`, `{child}.update`, `{child}.action.*`).

To refine the child query further or customize how the foreign key is assigned:

```go
larakit.HasMany[models.User, models.Post]("posts", "Published Posts", "user_id", childPosts()).
	Icon("file").
	Scope(func(ctx context.Context, q *model.Builder[models.Post], parent *models.User) *model.Builder[models.Post] {
		return q.WhereEq("status", "published")
	}).
	PrepareSetParent(func(parentID string, p *models.Post) {
		id, _ := strconv.ParseInt(parentID, 10, 64)
		p.UserID = id
	})
```
<!-- /go -->
<!-- rust -->
Use `larakit::has_many::<Parent, Child, _>` (or `larakit::relation_manager`) with a slug, label, foreign key column, child `Resource<Child>`, and a closure that attaches the parent key to incoming write requests:

```rust
Resource::new("users", "Users", User::query)
    .columns([text("name", "Name", |u: &User| u.name.clone())])
    .viewable()
    .relations([
        has_many::<User, Post, _>(
            "posts",
            "User Posts",
            "user_id",
            child_posts(),
            |req, user| {
                let uid = user.id;
                req.transform_input(move |input| {
                    input.insert("user_id".into(), json!(uid));
                });
            },
        )
        .icon("file"),
    ])
```

For custom parent scoping beyond a single foreign key equality check, use `relation_manager(name, label, child, scope_query, attach_parent)`. Inside child handlers, `larakit::parent_record::<Parent>()` returns the resolved parent model for the current relation manager request.
<!-- /rust -->
