---
title: Selects and relations
description: Choose from a list, search records of another model, link many-to-many records, and create a new option without leaving the form.
---

# Selects and relations

A select lets people choose one or several options in a form. Its options can be a short list in your code, the
records of another model, or anything your own code finds. People can search it as they type, and add an option that
is not there yet without leaving the form. Use one for a post's status, its author, its category or its tags.

## A form with selects

This posts screen has the four kinds of select that a blog needs: a status from a list, an author and a category from
other models, and tags that are linked many-to-many, with a way to add a new tag:

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts is the screen of blog posts, with selects for the status, author, category and tags.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").
		Columns(
			larakit.TextColumn("title"),
			larakit.TextColumn("user.name").Label("Author"),
			larakit.TextColumn("category.name").Label("Category"),
		).
		Form(fillPost,
			larakit.TextInput("title").Required(),
			larakit.Select("status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft", Description: "Only editors can see it", Icon: "edit"},
				larakit.Choice{Value: "published", Label: "Published", Description: "Everyone can read it", Icon: "check"},
			).Default("draft").Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.SelectFrom[models.Category]("category_id", "Category", "name", notArchived).
				Clearable().Placeholder("No category"),
			larakit.SelectMany[models.Tag]("tags", "", "name", nil).
				Creating(addTag, larakit.TextInput("name").Required()),
		).
		Deletable()
}

// notArchived leaves the Archive category out of the category select.
func notArchived(_ context.Context, q *model.Builder[models.Category]) *model.Builder[models.Category] {
	return q.Where("name", "!=", "Archive")
}

// addTag saves a tag typed in the tags select, and gives it back as the new option.
func addTag(ctx context.Context, in models.TagInput) (larakit.Choice, error) {
	t := models.Tag{Name: in.Name}
	err := model.Create(ctx, &t)
	return larakit.Choice{Value: t.ID, Label: t.Name}, err
}

// fillPost copies the validated input to the post.
func fillPost(in models.PostInput, p *models.Post) {
	p.Title, p.Status = in.Title, in.Status
	p.UserID, p.CategoryID = in.UserID, in.CategoryID
	p.Tags = larakit.Related[models.Tag](in.Tags)
}
```

```rust
// src/admin/posts.rs
use larakit::{Choice, Resource, Select, SelectFrom, SelectMany, TextColumn, TextInput};
use laravel::model::{create, update};

use crate::models::{Category, Post, PostInput, Tag, TagInput, User};

/// The screen of blog posts, with selects for the status, author, category and tags.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::tags))
        .icon("file")
        .columns([
            TextColumn::make(Post::title),
            TextColumn::make(Post::status),
        ])
        .form(
            [
                TextInput::make(Post::title).required(),
                Select::make(Post::status)
                    .choices([
                        Choice::new("draft", "Draft")
                            .description("Only editors can see it")
                            .icon("edit"),
                        Choice::new("published", "Published")
                            .description("Everyone can read it")
                            .icon("check"),
                    ])
                    .default_value("draft")
                    .required(),
                SelectFrom::make(Post::user_id, User::query, User::name)
                    .label("Author")
                    .required(),
                SelectFrom::make(
                    Post::category_id,
                    || Category::query().filter(Category::name.ne("Archive")),
                    Category::name,
                )
                .label("Category")
                .clearable()
                .placeholder("No category"),
                SelectMany::computed("tags", Tag::query, Tag::name, |p: &Post| {
                    p.tags.iter().map(|t| t.id).collect()
                })
                .creating(
                    [TextInput::keyed("name").required()],
                    |input: TagInput| async move {
                        let tag = create!(Tag { name: input.name }).await?;
                        Ok(Choice::new(tag.id, tag.name))
                    },
                ),
            ],
            create_post,
            update_post,
        )
        .deletable(remove_post)
}

/// Makes a new post from the validated input, and links its tags.
async fn create_post(input: PostInput) -> laravel::Result<Post> {
    let post = create!(Post {
        title: input.title,
        status: input.status,
        user_id: input.user_id,
        category_id: input.category_id,
    })
    .await?;
    post.tags().sync(input.tags).await?;
    Ok(post)
}

/// Changes the post being edited, and links exactly the chosen tags.
async fn update_post(mut post: Post, input: PostInput) -> laravel::Result<Post> {
    update!(post {
        title: input.title,
        status: input.status,
        user_id: input.user_id,
        category_id: input.category_id,
    })
    .await?;
    post.tags().sync(input.tags).await?;
    Ok(post)
}

/// Deletes a post and its links to tags.
async fn remove_post(post: Post) -> laravel::Result<()> {
    post.tags().sync(Vec::<i64>::new()).await?;
    post.delete().await
}
```

Open `/admin/posts/create`. Status is a list of two options with a line of text under each, and Draft is already
chosen. Author and Category open a list of users and categories, which narrows as you type. Category can be emptied
again, and Archive is never offered. Tags takes several tags. Type a tag that doesn't exist, such as "release", and the
list offers "New: release": choose it, a small form opens with the name filled in, and after Save the new tag is chosen.

The server accepts only what the select offers, whatever the browser sends: see
[Only the choices are accepted](#only-the-choices-are-accepted). `PostInput` adds what the select can't know, such as
which fields are required.

## A short list

<!-- go -->
`Choices` gives a select its options, each with the value it saves and the label people read. Texts after the key are
the deprecated form, where the first text is the label: `Select("status", "draft", "published")` is labelled "draft" and
offers only "published".
<!-- /go -->
<!-- rust -->
`choices` gives a select its options, each with the value it saves and the label people read.
<!-- /rust -->

```go fragment
larakit.Select("status").Choices(
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
).Default("draft"),
```

```rust fragment
Select::make(Post::status)
    .choices([
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ])
    .default_value("draft"),
```

## Choices

For labels that differ from the values, descriptions, icons or groups, give the options as choices, as the status in
the posts screen does. Options with the same group are listed together, under the group's name.

<!-- go -->
A `larakit.Choice` has these fields:

| Field | What it is |
| --- | --- |
| `Value` | What the form sends: text, a whole number, true or false. |
| `Label` | What people read. |
| `Icon` | An icon shown beside the option. |
| `Group` | The heading above the option. Options with the same group are together. |
| `Description` | Small text below the label. |
| `Disabled` | Shows the option, but nobody can choose it. |
<!-- /go -->
<!-- rust -->
A `Choice` is made with `Choice::new(value, label)` and has these methods:

| Method | What it does |
| --- | --- |
| `Choice::new(value, label)` | The value is what the form sends: text, a whole number, true or false. The label is what people read. |
| `icon(name)` | An icon shown beside the option. |
| `group(text)` | The heading above the option. Options with the same group are together. |
| `description(text)` | Small text below the label. |
| `disabled()` | Shows the option, but nobody can choose it. |
<!-- /rust -->

Every choice needs a label and a value of its own. The form sends the value as it is, so a whole number arrives as
a number and `true` as a boolean. Choices work the same way for a [radio, toggle buttons and a checkbox
list](../fields/checkboxes-and-radios.md#radio-toggle-buttons-and-checkbox-list).

## Options

<!-- go -->
| Method | What it does |
| --- | --- |
| `Choices(choices...)` | Sets the options, in order. |
| `Multiple()` | Lets people choose several options. The value is a list. |
| `MaxItems(n)` | How many options people can choose. Needs `Multiple`. Your rules must still check it. |
| `Searchable()` | Puts a search box in the select. A select that asks the server always has one. |
| `Clearable()` | Lets people choose nothing again. |
| `Native()` | Uses the browser's own select, which suits a short list on a phone. It can't search or choose several. |
| `Placeholder(text)` | The text when nothing is chosen. |
| `AsCheckboxes()` | Shows the options of a select with several values as checkboxes. |
| `Default(v)` | What a new record starts with: a list with `Multiple`. |
| `AnyValue()` | Saves a value that is not one of the choices too. Your rules must then check it. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `choices(choices)` | Sets the options, in order. |
| `multiple()` | Lets people choose several options. The value is a list. |
| `max_items(n)` | How many options people can choose. Needs `multiple()`. Your rules must still check it. |
| `searchable()` | Puts a search box in the select. A select that asks the server always has one. |
| `clearable()` | Lets people choose nothing again. |
| `native()` | Uses the browser's own select, which suits a short list on a phone. It can't search or choose several. |
| `placeholder(text)` | The text when nothing is chosen. |
| `as_checkboxes()` | Shows the options of a select with several values as checkboxes. |
| `default_value(v)` | What a new record starts with: a list with `multiple()`. |
| `any_value()` | Saves a value that is not one of the choices too. Your rules must then check it. |
<!-- /rust -->

A select with several values, at most two, from a list in groups:

```go fragment
larakit.Select("labels").Choices(
	larakit.Choice{Value: "guide", Label: "Guide", Group: "Articles"},
	larakit.Choice{Value: "story", Label: "Story", Group: "Articles"},
	larakit.Choice{Value: "fix", Label: "Bug fix", Group: "Releases"},
).Multiple().MaxItems(2).Searchable(),
```

```rust fragment
Select::make(Post::labels)
    .choices([
        Choice::new("guide", "Guide").group("Articles"),
        Choice::new("story", "Story").group("Articles"),
        Choice::new("fix", "Bug fix").group("Releases"),
    ])
    .multiple()
    .max_items(2)
    .searchable(),
```

Here `labels` is a list column of your model. Larakit checks a select when the panel starts and refuses one that
can't work, such as a largest number of items on a select with one value, or a native select that searches. The message
names the field.

## Only the choices are accepted

Anyone can send a form by hand, with a value that the list never offered. The server refuses it with "This is not one
of the options." under the field, in the visitor's language, and saves nothing:

- A select with a list of its own takes the values of its list, and not a disabled one. So do a radio, toggle buttons
  and a checkbox list.
- A select that asks the server takes the records of its query. A query that shows only the visitor's own customers
  also keeps them from choosing another one's by its key.
- Each value of a select with several must be one of them, and so must the selects in a repeater's rows, in the form of
  an action or a page, and in the form of a new option.

A value that the record already has is always accepted. An old post whose status is no longer in the list, or whose
author has left the query, can still be edited and saved. Choosing nothing is accepted too, unless your rules say the
field is required.

When a field may hold values that are not in its list, such as those another program writes, say so
with <!-- go -->`AnyValue()`<!-- /go --><!-- rust -->`any_value()`<!-- /rust -->. Your rules must then check the value:

```go fragment
larakit.Select("source").Choices(
	larakit.Choice{Value: "web", Label: "Website"},
	larakit.Choice{Value: "phone", Label: "Phone"},
).AnyValue(),
```

```rust fragment
Select::make(Order::source)
    .choices([
        Choice::new("web", "Website"),
        Choice::new("phone", "Phone"),
    ])
    .any_value(),
```

## Who gets the options

A select that asks the server gets its options from the panel's own address, such as
`/admin/api/posts/options/user_id?search=ada`. Only people who may fill in the form get them: those who may create
records of the screen and change the field there, or update them and change it there. Someone who may only look at a
record gets the labels of the values it already has, and nothing more. See [security](../../advanced/security.md).

## Selects in other forms

A select with a list of its own works in every form: a screen's form, a [relation manager](../../resources/relation-managers.md), an
[action's form](../../actions/modals.md#a-form-in-an-action) and a [page's form](../../configuration/page-forms.md). A select that asks the
server, and one that adds options, work in the forms of a screen and of a relation manager only, and in the rows of a
[repeater](../fields/repeater.md#selects-in-a-row) there.
