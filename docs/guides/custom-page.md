---
title: A page of your own
description: Add a panel page that your own React component draws, with data and a button from your server code.
---

# A page of your own

Some pages are not a table or a form. For those, a React component of your application draws the page, and your
server code gives it its data and the calls it may run. Larakit still draws the menu, the heading and the messages
around it.

In this guide you add an "Authors" page to the blog: each author with how many drafts and published posts they have,
and a button that publishes all of an author's drafts. It starts where [Your first resource](first-resource.md) ends:
the `posts` table, the `Post` model and the Posts screen. Keep `laravel dev` running.

## 1. Make the page

Run:

```bash
npx larakit make page Authors
```

<!-- go -->
**You should see:**

```text
┌   LARAKIT   Make  page Authors
│
✓  Created admin/pages/authors.go (go page "authors") and resources/js/larakit/components/pages/Authors.tsx.
✓  Next ─────────────────────────────────────────────────────╮
│  Listed it in admin/discovered.go.                         │
╰────────────────────────────────────────────────────────────╯
```

The command wrote two files, and listed `pages.Authors()` in `admin/discovered.go`, whose pages the panel has in
`Pages` (see [larakit discover](../cli/discover.md)):

- `admin/pages/authors.go`, the server part: the page's name, its menu entry, the data it loads and the calls it may run.
- `resources/js/larakit/components/pages/Authors.tsx`, the component that draws the page's body.
<!-- /go -->
<!-- rust -->
**You should see:**

```text
┌   LARAKIT   Make  page Authors
│
✓  Created src/admin/pages/authors.rs (rust page "authors") and resources/js/larakit/components/pages/Authors.tsx.
✓  Next ─────────────────────────────────────────────────────╮
│  Listed it in src/admin/discovered.rs.                     │
╰────────────────────────────────────────────────────────────╯
```

The command wrote two files, and listed `.page(pages::authors::page())` in `src/admin/discovered.rs`, which the
panel's `.discovered()` adds (see [larakit discover](../cli/discover.md)):

- `src/admin/pages/authors.rs`, the server part: the page's name, its menu entry, the data it loads and the calls it may
  run.
- `resources/js/larakit/components/pages/Authors.tsx`, the component that draws the page's body.
<!-- /rust -->

Open the panel. **You should see** "Authors" in the menu. It opens `/admin/authors`: the heading "Authors", the text
"Hello from the server", the time it loaded, and a "Say hello" button. The button runs a call on the server and shows
its message, "Hello from Authors!", at the top right.

That is the starting page. The next two steps make it the authors page.

## 2. The server part

Replace the server file with this one. Its load function reads every user and counts their posts. Its call publishes
the drafts of the author whose id the component sends.

<!-- go -->
```go
// admin/pages/authors.go
package pages

import (
	"context"
	"fmt"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"

	"app/models"
)

// PublishDrafts is what the component sends with run("publish", { user_id }).
type PublishDrafts struct {
	UserID int64 `json:"user_id"`
}

func (in *PublishDrafts) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.UserID, rule.Required))
}

// Authors lists the people who write posts, with how many drafts and published posts each has.
// resources/js/larakit/components/pages/Authors.tsx draws it.
func Authors() *larakit.Page {
	return larakit.NewPage("authors", "Authors").
		Icon("users").
		Description("Who writes the posts.").
		Component("pages/Authors").
		Load(func(ctx context.Context) (map[string]any, error) {
			users, err := model.Query[models.User]().OrderBy("name").Get(ctx)
			if err != nil {
				return nil, err
			}
			authors := make([]map[string]any, 0, len(users))
			for _, u := range users {
				drafts, err := model.Query[models.Post]().WhereEq("user_id", u.ID).WhereEq("status", "draft").Count(ctx)
				if err != nil {
					return nil, err
				}
				published, err := model.Query[models.Post]().WhereEq("user_id", u.ID).WhereEq("status", "published").Count(ctx)
				if err != nil {
					return nil, err
				}
				authors = append(authors, map[string]any{"id": u.ID, "name": u.Name, "drafts": drafts, "published": published})
			}
			return map[string]any{"authors": authors}, nil
		}).
		Calls(larakit.Call("publish", "Publish drafts", func(ctx context.Context, in PublishDrafts) (string, error) {
			drafts, err := model.Query[models.Post]().WhereEq("user_id", in.UserID).WhereEq("status", "draft").Get(ctx)
			if err != nil {
				return "", err
			}
			now := time.Now()
			for i := range drafts {
				drafts[i].Status, drafts[i].PublishedAt = "published", &now
				if err := model.Save(ctx, &drafts[i]); err != nil {
					return "", err
				}
			}
			return fmt.Sprintf("Drafts published: %d.", len(drafts)), nil
		}))
}
```

- `NewPage("authors", "Authors")` is the page's name, used in its address `/admin/authors`, and its label in the
  menu. `Icon` and `Description` set the menu icon and the line under the heading.
- `Component("pages/Authors")` names the component: its path in `resources/js/larakit/components`, without `.tsx`.
- `Load` runs each time the page opens. The map it answers is what the component gets as `data`.
- `Calls` lists what the component may run. `larakit.Call` decodes what the component sends into `PublishDrafts`,
  checks it with its rules, runs the function and shows the text it answers as a message.
<!-- /go -->
<!-- rust -->
```rust
// src/admin/pages/authors.rs
use larakit::Page;
use larakit::action::Action;
use laravel::model::update;
use laravel::time::Timestamp;
use serde_json::json;

use crate::models::{Post, User};

/// What the component sends with run("publish", { user_id }).
#[laravel::input]
#[validate(anyone)]
pub struct PublishDrafts {
    #[validate(required)]
    pub user_id: u64,
}

/// Lists the people who write posts, with how many drafts and published posts each has.
/// resources/js/larakit/components/pages/Authors.tsx draws it.
pub fn page() -> Page {
    Page::new("authors", "Authors")
        .icon("users")
        .description("Who writes the posts.")
        .component("pages/Authors")
        .load(|| async {
            let mut authors = Vec::new();
            for user in User::query().order_by(User::name.asc()).get().await? {
                let posts = || Post::query().filter(Post::user_id.eq(user.id));
                let drafts = posts().filter(Post::status.eq("draft")).count().await?;
                let published = posts().filter(Post::status.eq("published")).count().await?;
                authors.push(json!({
                    "id": user.id,
                    "name": user.name,
                    "drafts": drafts,
                    "published": published,
                }));
            }
            Ok(json!({ "authors": authors }))
        })
        .calls([Action::call("publish", "Publish drafts", |input: PublishDrafts| async move {
            let drafts = Post::query()
                .filter(Post::user_id.eq(input.user_id))
                .filter(Post::status.eq("draft"))
                .get()
                .await?;
            let count = drafts.len();
            for mut post in drafts {
                update!(post {
                    status: "published".to_string(),
                    published_at: Some(Timestamp::now()),
                })
                .await?;
            }
            Ok(format!("Drafts published: {count}."))
        })])
}
```

- `Page::new("authors", "Authors")` is the page's name, used in its address `/admin/authors`, and its label in the
  menu. `.icon(...)` and `.description(...)` set the menu icon and the line under the heading.
- `.component("pages/Authors")` names the component: its path in `resources/js/larakit/components`, without `.tsx`.
- `.load(...)` runs each time the page opens. The JSON it answers is what the component gets as `data`.
- `.calls([...])` lists what the component may run. `Action::call` decodes what the component sends into
  `PublishDrafts`, checks it with its rules, runs the closure and shows the text it answers as a message.
<!-- /rust -->

There is nothing new to see yet: the component still reads the starting data, which the server no longer sends. The
next step changes it.

## 3. The component

Replace `resources/js/larakit/components/pages/Authors.tsx` with:

```tsx
// resources/js/larakit/components/pages/Authors.tsx
import { useState } from 'react';
import type { PageProps } from '@larakit/react';

/** What the page's load function answers. */
type Data = { authors: { id: number; name: string; drafts: number; published: number }[] };

/** The authors, each with their posts. Larakit draws the menu and the heading, this draws the rest. */
export default function Authors({ data, run }: PageProps<Data>) {
    const [busy, setBusy] = useState<number | null>(null);
    const publish = async (id: number) => {
        setBusy(id);
        // Runs the "publish" call on the server, shows its message and loads the data again.
        await run('publish', { user_id: id });
        setBusy(null);
    };
    return (
        <ul className="surface divide-y rounded-(--lk-radius) border">
            {data.authors.map((author) => (
                <li key={author.id} className="flex items-center justify-between gap-4 p-4">
                    <span className="font-medium">{author.name}</span>
                    <span className="muted ml-auto text-sm">
                        {author.published} published, {author.drafts} drafts
                    </span>
                    <button
                        type="button"
                        className="btn"
                        disabled={author.drafts === 0 || busy === author.id}
                        onClick={() => publish(author.id)}
                    >
                        Publish drafts
                    </button>
                </li>
            ))}
        </ul>
    );
}
```

The component gets two things from Larakit. `data` is what the load function answered. `run(name, input)` runs a
call on the server, shows the message it answers, and loads the page's data again, so the numbers change at once.
The classes `surface`, `muted` and `btn` come from Larakit's theme, so the page looks like the rest of the panel in
light and dark mode.

**You should see**, at `/admin/authors`, the heading "Authors" with "Who writes the posts." under it, and a row for
each user: their name, "1 published, 2 drafts", and a "Publish drafts" button. The menu icon is now two people. Write
a draft on the Posts screen, come back and press "Publish drafts" on your row. The message "Drafts published: 1."
shows at the top right, and the row changes to "0 drafts". The button is greyed out for an author without drafts.

While `laravel dev` runs, Vite updates the page as soon as you save the component. When the component's file is
missing, the page shows a red box that names it, and `npx larakit doctor` says so too.

## What runs where

- The server decides what the page shows and what may happen. `run` can only run the calls the server file lists,
  and the server checks the input of each one with its rules.
- Who may open the page, and run each call, are permissions like any other: `page.authors` and
  `page.authors.action.publish`. The [Roles](roles.md) guide gives them to a role.
- The data comes with the page, so a panel that renders on the server draws your component there too.

[Pages of your own](../configuration/custom-pages.md) has everything a page of your own can do: buttons next to the
heading, calls that need no input, and pages from plugins.

## Next

- [A dashboard](dashboard.md): the number of posts, a chart and the latest posts on the first page.
- [Roles](roles.md): let an editor write posts without seeing this page.
