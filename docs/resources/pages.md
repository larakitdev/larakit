---
title: A resource's own pages
description: Draw a resource's list, form or view page with your own React component, and give each record pages of its own.
---

# A resource's own pages

A resource's pages can be drawn by a component of your application, and each record can have pages of its own.

## Drawing a resource's pages yourself

A resource has four pages of its own: the list, the form that creates a record, the form that edits one, and the
view page. Any of them can be drawn by a React component of your application, which wraps Larakit's page and adds
what you need around it, such as a summary above an order's form or a button that ships it.

The command line writes the component and the page, and lists the page in the resource:

```bash
npx larakit make page Edit --resource orders --type edit
```

<!-- go -->
It writes `resources/js/larakit/components/orders/Edit.tsx`, writes the page in
`admin/resources/orders/pages/edit.go`, and adds `Pages(pages.Edit())` to the resource in
`admin/resources/orders/resource.go`, right after `larakit.For[...](...)`:

```go fragment
larakit.For[models.Order]("orders", "Orders").
	Pages(pages.Edit()).
	Form(fill, larakit.TextInput("number"), larakit.TextInput("status"))
```

The page says which page it is and which component draws it:

```go
// admin/resources/orders/pages/edit.go
package pages

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Edit is the edit page of an order. resources/js/larakit/components/orders/Edit.tsx draws it.
func Edit() *larakit.ResourcePage[models.Order] {
	return larakit.EditPage[models.Order]("orders/Edit")
}
```

The file the command writes also has a `Load`, which sends the page the time it was opened:
[Data for the page](#data-for-the-page) says what it does.

`ListPage`, `CreatePage`, `EditPage` and `ViewPage` make the four pages, and `larakit.ResourcePages` lists their
names: `list`, `create`, `edit` and `view`. `Pages` takes any of them, each page once. A second call to `Pages`
replaces the pages of the first, as a second call to `Columns` does. A page can also be written in place, without a
file of its own: `Pages(larakit.EditPage[models.Order]("orders/Edit"))`.
<!-- /go -->
<!-- rust -->
It writes `resources/js/larakit/components/orders/Edit.tsx`, writes the page in
`src/admin/resources/orders/pages/edit.rs` with `pub mod edit;` in `pages/mod.rs`, and adds `mod pages;` and
`.pages([pages::edit::page()])` to the resource in `src/admin/resources/orders/mod.rs`, right after
`Resource::new(...)`:

```rust fragment
Resource::new("orders", "Orders", Order::query)
    .pages([pages::edit::page()])
    .form(fields, create, update)
```

The page says which page it is and which component draws it:

```rust
// src/admin/resources/orders/pages/edit.rs
use larakit::ResourcePage;

use crate::models::Order;

/// The edit page of an order. resources/js/larakit/components/orders/Edit.tsx draws it.
pub fn page() -> ResourcePage<Order> {
    ResourcePage::edit("orders/Edit")
}
```

The file the command writes also has a `.load(...)`, which sends the page the time it was opened:
[Data for the page](#data-for-the-page) says what it does.

`ResourcePage::list`, `create`, `edit` and `view` make the four pages, and `larakit::RESOURCE_PAGES` lists their
names: `list`, `create`, `edit` and `view`. `.pages([...])` takes any of them, each page once. A second call to
`.pages` replaces the pages of the first, as a second call to `.columns` does. A page can also be written in place,
without a file of its own: `.pages([ResourcePage::edit("orders/Edit")])`.
<!-- /rust -->

These are the resource's own pages, which Larakit has anyway. Pages that a record has in addition, such as its
history, are [pages of a record](#pages-of-a-record), and pages of the panel itself are [Pages](../configuration/pages.md).

The component gets Larakit's own page as `Default` and draws it where it likes:

```tsx
// resources/js/larakit/components/orders/Edit.tsx
import type { ResourcePageProps } from '@larakit/react';

/** An order's edit page: a line above Larakit's form, and a Ship button below it. */
export default function Edit({ id, Default, run }: ResourcePageProps) {
    return (
        <div className="space-y-4">
            <p className="muted text-sm">Order {id}</p>
            <Default />
            <button type="button" className="btn" onClick={() => run('ship', id)}>
                Ship
            </button>
        </div>
    );
}
```

Open an order's edit page, `/admin/orders/7/edit`. It shows "Order 7", then Larakit's form with its heading and Save
button, then the Ship button, which runs the resource's `ship` action on order 7. The form saves, shows its errors and
keeps to the resource's rules as always: the addresses are Larakit's, and only the drawing is yours. `Default` on an
edit or view page includes the record's [relation managers](relation-managers.md).

A create, edit or view page drawn by your component is always a page of its own, also when the panel's forms open in
a dialog or a drawer. The list's buttons still go to the record's address, such as `/admin/orders/7/edit`, and that
address draws your component as a page. The pages you don't draw keep opening as dialogs or drawers.

### The component's props

`ResourcePageProps` from `@larakit/react` types what the component gets:

| Prop | What it is |
|---|---|
| `Default` | Larakit's own page: the list with its table, search and filters, or the record's form or view with its heading |
| `page` | Which page this is: `list`, `create`, `edit` or `view` |
| `id` | The record's id on the edit and view pages, `null` on the others |
| `record` | The record on the edit and view pages, with its values and what the visitor may do with it |
| `data` | What the page's loader sent, `{}` when it has none: see [Data for the page](#data-for-the-page) |
| `screen` | The resource's definition: its columns, fields, actions and the rest |
| `table`, `query` | The list's rows and totals, and its search, sort, filters and page |
| `errors` | The field errors after a save that failed |
| `run(action, id?)` | Runs one of the resource's actions: a record's action when `id` is given, a header action otherwise. It asks to confirm and shows the action's form when the action has them, shows the message and loads the page again |
| `reload()` | Loads the page's props again, `data` with them |
| `href(to?)` | An address of the resource: `href()` is the list, `href('/7/edit')` a record's form |
| `path` | Where the panel lives, such as `/admin` |

### Data for the page

A page can bring data of its own from the server, such as how many words a post has. The page's loader runs each
time the page opens, and the component gets its answer as `data`:

```go
// admin/admin.go
package admin

import (
	"context"
	"strings"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Viewable().
		Columns(larakit.Text("title", "Title"), larakit.Text("status", "Status")).
		Infolist(larakit.TextEntry("title"), larakit.MarkdownEntry("body")).
		Pages(
			larakit.ListPage[models.Post]("posts/List").
				Load(func(ctx context.Context, _ *models.Post) (map[string]any, error) {
					drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
					if err != nil {
						return nil, err
					}
					return map[string]any{"drafts": drafts}, nil
				}),
			larakit.ViewPage[models.Post]("posts/View").
				Load(func(ctx context.Context, post *models.Post) (map[string]any, error) {
					return map[string]any{"words": len(strings.Fields(post.Body))}, nil
				}),
		)
}
```

```rust
// src/admin.rs
use larakit::{MarkdownEntry, Panel, Resource, ResourcePage, TextEntry, text};
use serde_json::json;

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .viewable()
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
        .infolist([
            TextEntry::make(Post::title),
            MarkdownEntry::make(Post::body),
        ])
        .pages([
            ResourcePage::list("posts/List").load(|| async {
                let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
                Ok(json!({ "drafts": drafts }))
            }),
            ResourcePage::view("posts/View").load(|post: Post| async move {
                Ok(json!({ "words": post.body.split_whitespace().count() }))
            }),
        ])
}
```

<!-- go -->
On the edit and view pages, `Load` gets the record the page shows. It is found as the page finds it: within the
resource's `Query`, its tenancy and who may see it, so a visitor who can't see post 7 gets a 404 and `Load` doesn't
run. On the list and create pages there is no record, and `record` is nil. An error from `Load` fails the page.
<!-- /go -->
<!-- rust -->
On the edit and view pages, `.load(...)` takes the record the page shows, `|post: Post| async move { ... }`, with its
type written out. It is found as the page finds it: within the resource's query, its tenancy and who may see it, so a
visitor who can't see post 7 gets a 404 and the load doesn't run. On the list and create pages there is no record,
and the load takes nothing: `|| async { ... }`. An `Err` fails the page.

`.load_with_request(...)` passes the request first, to read the visitor or the tenant:
`|request: &Request| ...` on the list and create pages, `|request: &Request, post: Post| ...` on the edit and view
pages. Read what you need from the request before the `async move` block:

```rust fragment
ResourcePage::view("posts/View").load_with_request(|request: &Request, post: Post| {
    let mine = larakit::user_id(request) == Some(post.user_id.to_string().as_str());
    async move { Ok(json!({ "mine": mine })) }
})
```
<!-- /rust -->

The component types `data` with the second type of `ResourcePageProps`; the first is the record's:

```tsx
// resources/js/larakit/components/posts/View.tsx
import type { FormRecord } from '@larakit/core';
import type { ResourcePageProps } from '@larakit/react';

/** A post's view page: how many words it has, above Larakit's view. */
export default function View({ data, Default }: ResourcePageProps<FormRecord, { words: number }>) {
    return (
        <div className="space-y-4">
            <p className="muted text-sm">{data.words} words</p>
            <Default />
        </div>
    );
}
```

Open `/admin/posts/7`. It shows how many words post 7 has, then Larakit's view of the post. The data comes with the
page, so a panel drawn on the server draws it too. `reload()` and `run(...)` load the whole page again, `data`
included. Only the page being shown runs its loader: the list's doesn't run when a post opens. A page without a
loader gets `{}`.

### Larakit's building blocks

To lay the page out your own way instead of wrapping `Default`, `@larakit/react` exports the parts Larakit draws it
with: `ResourceTable` is the list, `RecordForm` the form or view of a record, and `InfolistView` an
[infolist](../infolists/overview.md). `PageHeader`, `Breadcrumb`, `Table`, `Filters`, `Form`, `Section` and `ActionButton` are
there too. A table of related records on such a page can be drawn with `ResourceTable`.

```tsx
// resources/js/larakit/components/orders/View.tsx
import { InfolistView, PageHeader, RecordForm, type ResourcePageProps } from '@larakit/react';

/** An order's view page: its infolist on the left, its form, read-only, on the right. */
export default function View({ id, screen, record, href }: ResourcePageProps) {
    if (id === null) return null;
    return (
        <div className="space-y-4">
            <PageHeader title={`Order ${id}`} />
            <div className="grid gap-4 lg:grid-cols-2">
                {screen.infolist && <InfolistView resource={screen} infolist={screen.infolist} data={record?.values ?? {}} />}
                <RecordForm resource={screen} layout="page" id={id} view close={() => { location.href = href(); }} />
            </div>
        </div>
    );
}
```

They take the page's own `screen`. `ResourceTable` takes `resource={screen}` and, as `form`, how a record opens:
`dialog` (the default), `drawer` or `page`. `RecordForm` takes `only`, a list of field keys, to draw just those
fields, such as `only={['status', 'notes']}`. The other fields keep their values and are saved as they were.

### Checked when the app starts

The panel checks the names when the app starts and stops with a message when something is wrong:

- The page is one of `list`, `create`, `edit` and `view`.
- The component has a name, and the name is a path in `resources/js/larakit/components`, such as `orders/Edit`.
- Each page is given once. A page given twice stops the app with `larakit: posts: page edit is given twice`.
<!-- go -->
- A component for the `view` page needs a viewable resource: mark it with `Viewable`.
<!-- /go -->
<!-- rust -->
- A component for the `view` page needs a viewable resource: mark it with `viewable`.
- A load takes the record on the edit and view pages, and nothing on the list and create pages. A load of the
  wrong kind stops the app, such as
  `larakit: posts: page list: the page has no record, so its load takes none: || async { ... }`.
<!-- /rust -->

When the component's file is missing, the page shows a red box that names it, and `npx larakit doctor` says which
page of which resource it draws.

### Before 0.6.0

<!-- go -->
`PageComponent("edit", "orders/Edit")` named a page's component before `Pages`. It still works, but it is deprecated
since 0.6.0 and has no loader. Write `Pages(larakit.EditPage[models.Order]("orders/Edit"))` instead.
<!-- /go -->
<!-- rust -->
`.page_component("edit", "orders/Edit")` named a page's component before `.pages`. It still works, but it is
deprecated since 0.6.0 and has no load. Write `.pages([ResourcePage::edit("orders/Edit")])` instead.
<!-- /rust -->

## Pages of a record

A screen can give each record pages of its own, built the same way as a page of the panel: a heading, a line of text,
buttons and widgets. Here each post has a "History" page:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title")).
		RecordPages(History())
}

// History is a page of each post.
func History() *larakit.Page {
	return larakit.NewPage("history", "History").
		Icon("clock").
		Widgets(larakit.Stats("about", "About", func(ctx context.Context) ([]larakit.Stat, error) {
			p := larakit.Record[models.Post](ctx)
			return []larakit.Stat{
				{Label: "Status", Value: p.Status},
				{Label: "Created", Value: p.CreatedAt.Format("2 Jan 2006")},
			}, nil
		})).
		Actions(larakit.HeaderAction("remind", "Remind the author", func(ctx context.Context) (string, error) {
			p := larakit.Record[models.Post](ctx)
			return "Reminded the author of " + p.Title + ".", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, stats, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
        .record_pages([history()])
}

/// A page of each post.
pub fn history() -> Page {
    Page::new("history", "History")
        .icon("clock")
        .widgets([stats("about", "About", || async {
            let post = larakit::record::<Post>()?;
            Ok(vec![
                Stat::new("Status", post.status),
                Stat::new("Created", post.created_at.strftime("%-d %b %Y").to_string()),
            ])
        })])
        .actions([Action::new("remind", "Remind the author", |_: ()| async {
            let post = larakit::record::<Post>()?;
            Ok(format!("Reminded the author of {}.", post.title))
        })])
}
```

Each row of the posts table has "History" in its ⋮ menu. It opens `/admin/posts/7/history` for post 7, with the
post's status and date, and a "Remind the author" button.

The widgets and buttons read the record with <!-- go -->`larakit.Record`<!-- /go --><!-- rust -->`larakit::record`<!-- /rust -->. The
record is the one the address names, read as the screen reads it, so a visitor who can't see the record gets a 404.
<!-- go -->
Outside a page of a record, `Record` is nil. That includes the `Authorize` check on a button, which runs without a
record when the panel lists the buttons.
<!-- /go -->
<!-- rust -->
Outside a page of a record, `record` is a 404. That includes the `authorize` check on a button, which runs without a
record when the panel lists the buttons.
<!-- /rust -->

A page of a record has no form, and its name can't be `edit` or `new`. The visitor needs to see the screen, and the
permission `{screen}.page.{name}`, here `posts.page.history`. Each button has one too:
`posts.page.history.action.remind`.
