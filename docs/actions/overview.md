---
title: Actions
description: Buttons that do one thing to a record, to many records at once, or above the table, with a confirmation or a small form.
---

# Actions

An action is a button that runs your code on the server, such as "Publish" or "Send invoice". It can be on each row
of the table, on the records people choose with the checkboxes, or above the table. It can ask a question first, or
show a small form, and it tells people what it did. Use an action for anything that is not plain editing.

## A screen with actions

This posts screen has every kind of action: Publish, Send back and Archive on each row, Publish on the chosen rows,
Refresh above the table, and Delete:

```go
// admin/posts.go
package admin

import (
	"context"
	"fmt"
	"net/http"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// Reason is what the Send back action asks for.
type Reason struct {
	Text string `json:"text"`
}

func (in *Reason) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.Text, rule.Required, rule.Max(200)))
}

// Posts is the screen of blog posts, with buttons to publish, send back and archive them.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Badge("status", "Status").Colors(map[string]string{
				"draft": "warning", "published": "success", "archived": "gray",
			}),
		).
		Actions(
			action.New("publish", "Publish", publish).Icon("send").Authorize(isDraft),
			larakit.Ask("send-back", "Send back", sendBack,
				larakit.Textarea("text").Label("Reason").Required().MaxLength(200),
			).Icon("x").Authorize(isPublished),
			action.New("archive", "Archive", archive).
				Confirm("Archive this post? Readers can't see it any more.").
				Danger().Icon("archive").InMenu(),
		).
		BulkActions(
			action.NewBulk("publish", "Publish", publishAll).Icon("send").Authorize(isDraft),
		).
		HeaderActions(
			larakit.HeaderAction("refresh", "Refresh feed", refreshFeed).Icon("refresh"),
		).
		Deletable().
		AllowDelete(isDraft)
}

func isDraft(_ context.Context, p *models.Post) bool     { return p.Status == "draft" }
func isPublished(_ context.Context, p *models.Post) bool { return p.Status == "published" }

// publish publishes one post.
func publish(ctx context.Context, p *models.Post) (string, error) {
	p.Status = "published"
	return "Published.", model.Save(ctx, p)
}

// sendBack makes a published post a draft again, with the reason that was typed.
func sendBack(ctx context.Context, p *models.Post, in Reason) (string, error) {
	p.Status = "draft"
	return "Sent back: " + in.Text, model.Save(ctx, p)
}

// archive hides a post, and refuses one that is archived already.
func archive(ctx context.Context, p *models.Post) (string, error) {
	if p.Status == "archived" {
		return "", web.Errorf(http.StatusConflict, "This post is archived already.")
	}
	p.Status = "archived"
	return "Archived.", model.Save(ctx, p)
}

// publishAll publishes the chosen drafts.
func publishAll(ctx context.Context, posts []*models.Post) (string, error) {
	for _, p := range posts {
		p.Status = "published"
		if err := model.Save(ctx, p); err != nil {
			return "", err
		}
	}
	return fmt.Sprintf("%d published.", len(posts)), nil
}

// refreshFeed is about no post: it runs from the button above the table.
func refreshFeed(ctx context.Context) (string, error) {
	return "The feed is up to date.", nil
}
```

```rust
// src/admin/posts.rs
use larakit::action::{Action, Bulk};
use larakit::{Resource, Textarea, badge, text};
use laravel::http::Request;
use laravel::model::update;

use crate::models::Post;

/// What the Send back action asks for.
#[laravel::input]
#[validate(anyone)]
pub struct Reason {
    #[validate(required, max_length(200))]
    pub text: String,
}

/// The screen of blog posts, with buttons to publish, send back and archive them.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            badge("status", "Status", |p: &Post| p.status.clone()).colors([
                ("draft", "warning"),
                ("published", "success"),
                ("archived", "gray"),
            ]),
        ])
        .actions([
            Action::new("publish", "Publish", publish)
                .icon("send")
                .authorize(is_draft),
            Action::ask(
                "send-back",
                "Send back",
                [Textarea::keyed("text")
                    .label("Reason")
                    .required()
                    .max_length(200)],
                send_back,
            )
            .icon("x")
            .authorize(is_published),
            Action::new("archive", "Archive", archive)
                .confirm("Archive this post? Readers can't see it any more.")
                .danger()
                .icon("archive")
                .in_menu(),
        ])
        .bulk_actions([Bulk::new("publish", "Publish", publish_all)
            .icon("send")
            .authorize(is_draft)])
        .header_actions([Action::new("refresh", "Refresh feed", refresh_feed).icon("refresh")])
        .deletable(remove_post)
        .allow_delete(is_draft)
}

fn is_draft(_: &Request, post: &Post) -> bool {
    post.status == "draft"
}

fn is_published(_: &Request, post: &Post) -> bool {
    post.status == "published"
}

/// Publishes one post.
async fn publish(mut post: Post) -> laravel::Result<String> {
    update!(post {
        status: "published".to_string(),
    })
    .await?;
    Ok("Published.".to_string())
}

/// Makes a published post a draft again, with the reason that was typed.
async fn send_back(mut post: Post, input: Reason) -> laravel::Result<String> {
    update!(post {
        status: "draft".to_string(),
    })
    .await?;
    Ok(format!("Sent back: {}", input.text))
}

/// Hides a post, and refuses one that is archived already.
async fn archive(mut post: Post) -> laravel::Result<String> {
    if post.status == "archived" {
        return Err(laravel::abort_with(409, "This post is archived already."));
    }
    update!(post {
        status: "archived".to_string(),
    })
    .await?;
    Ok("Archived.".to_string())
}

/// Publishes the chosen drafts.
async fn publish_all(posts: Vec<Post>) -> laravel::Result<String> {
    let done = posts.len();
    for mut post in posts {
        update!(post {
            status: "published".to_string(),
        })
        .await?;
    }
    Ok(format!("{done} published."))
}

/// Is about no post: it runs from the button above the table.
async fn refresh_feed(_: ()) -> laravel::Result<String> {
    Ok("The feed is up to date.".to_string())
}

/// Deletes a post and its links to tags.
async fn remove_post(post: Post) -> laravel::Result<()> {
    post.tags().sync(Vec::<i64>::new()).await?;
    post.delete().await
}
```

Open `/admin/posts`. A draft has a Publish button, a published post a Send back button, and every row has Archive
and Delete in its ⋮ menu. Press Publish: the post is published at once, "Published." shows at the bottom of the
screen, and the table loads again with the new status. Send back opens a small form that asks for a reason. Archive
and Delete ask first. Check a few drafts, and the bar above the table offers Publish and Delete for all of them.
Refresh feed is next to the New button.

<!-- go -->
Actions are in the package `github.com/larakitdev/larakit-go/action`, which knows nothing about panels. The functions
that add a form or that are about no record, `Ask`, `HeaderAction` and `HeaderAsk`, are in `larakit`.
<!-- /go -->
<!-- rust -->
Actions are in the module `larakit::action`: `Action` for one record or none, and `Bulk` for the chosen records.
<!-- /rust -->

## Kinds of actions

<!-- go -->
| Where | Made with | Given to |
| --- | --- | --- |
| On each row, for one record | `action.New`, `larakit.Ask` | `Actions` |
| On the chosen records | `action.NewBulk` | `BulkActions` |
| Above the table, for no record | `larakit.HeaderAction`, `larakit.HeaderAsk` | `HeaderActions` |
| On a [page of the panel](../configuration/pages.md#buttons) | `larakit.HeaderAction`, `larakit.HeaderAsk` | the page's `Actions` |
| In the topbar or a render hook | `larakit.HeaderAction`, `larakit.HeaderAsk` | `Panel.TopbarAction`, `larakit.HookAction` |
<!-- /go -->
<!-- rust -->
| Where | Made with | Given to |
| --- | --- | --- |
| On each row, for one record | `Action::new`, `Action::ask` | `actions` |
| On the chosen records | `Bulk::new` | `bulk_actions` |
| Above the table, for no record | `Action::new`, `Action::ask` on `()` | `header_actions` |
| On a [page of the panel](../configuration/pages.md#buttons) | `Action::new`, `Action::ask` on `()` | the page's `actions` |
| In the topbar or a render hook | `Action::new`, `Action::ask` on `()` | `Panel::topbar_action`, `HookItem::action` |
<!-- /rust -->

Actions of a [relation manager](../resources/relation-managers.md) and of a [record's page](../resources/pages.md#pages-of-a-record)
work as those of a screen. See [topbar and render hooks](../styling/render-hooks.md) for actions in the topbar and in hooks.

## An action for one record

An action has a name, a label and a function. The function gets the record and gives back a message for the user, or
an error.

The name is part of the action's address and of its permission, `posts.action.publish`, so it is short, in lower case
and has no spaces. Each action of a screen has a name of its own.

### Who may run it

<!-- go -->
`Authorize` decides for each record whether the action may run on it, as `isDraft` does for Publish. A row whose record
it refuses has no button for the action, and the server refuses a request for it too. Without `Authorize`, the action
may run on every record.
<!-- /go -->
<!-- rust -->
`authorize` decides for each record whether the action may run on it, as `is_draft` does for Publish. A row whose
record it refuses has no button for the action, and the server refuses a request for it too. Without `authorize`, the
action may run on every record.
<!-- /rust -->

On top of that, each action has a permission, `{screen}.action.{name}`, which a role must have when the panel uses
roles. See [permissions](../users/permissions.md).

### The message

What the function gives back is shown in a notice at the bottom of the screen, such as "Published.". Give back an
empty text to show nothing. The table then loads again, so it shows the record as it is now.

To refuse with a message of your own, give back an error with a status and a text, as Archive does for a post that is
archived already. The user sees the text. Any other error stops the action, and the user sees that it failed.

## Delete

Deleting is a built-in action. It gives every row a Delete button and the table a bulk Delete. Both ask first, with
"This can't be undone.", are marked as danger and have the `trash` icon. Their permission is `{screen}.action.delete`.
When the record has [uploaded files](../forms/file-uploads.md#old-files), they are deleted too, once the record is gone.

<!-- go -->
`Deletable` turns it on. It deletes the record with `model.Delete`, and removes the record's links of every
[many-to-many field](../forms/selects/relations.md#many-to-many) in the same transaction.
<!-- /go -->
<!-- rust -->
`deletable` turns it on. It takes the function that deletes one record, such as `Post::delete`, or a function of your
own, as `remove_post` above, which also removes the post's links to its tags. It runs in a transaction.
<!-- /rust -->

<!-- go -->
`AllowDelete` decides which records may go, as `isDraft` does above. The others have no Delete button, and a bulk
Delete skips them.
<!-- /go -->
<!-- rust -->
`allow_delete` decides which records may go, as `is_draft` does above. The others have no Delete button, and a bulk
Delete skips them.
<!-- /rust -->

To delete in your own way, add a row action or a bulk action named `delete`. Larakit then uses yours instead of its
own.

## Next

- [Forms](../forms/overview.md): create and edit records.
- [Fields](../forms/fields/overview.md): every kind of field, for an action's form too.
- [Permissions](../users/permissions.md): who may run which action.
