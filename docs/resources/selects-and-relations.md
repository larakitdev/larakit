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
			larakit.Text("title", "Title"),
			larakit.Text("user.name", "Author"),
			larakit.Text("category.name", "Category"),
		).
		Form(fillPost,
			larakit.TextInput("title", "Title").Required(),
			larakit.Select("status", "Status").Choices(
				larakit.Choice{Value: "draft", Label: "Draft", Description: "Only editors can see it", Icon: "edit"},
				larakit.Choice{Value: "published", Label: "Published", Description: "Everyone can read it", Icon: "check"},
			).Default("draft").Required(),
			larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).Required(),
			larakit.SelectFrom[models.Category]("category_id", "Category", "name", notArchived).
				Clearable().Placeholder("No category"),
			larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil).
				Creating(addTag, larakit.TextInput("name", "Name").Required()),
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
use larakit::{Choice, Resource, nothing, select, select_from, select_many, text, text_input};
use laravel::model::{create, update};

use crate::models::{Category, Post, PostInput, Tag, TagInput, User};

/// The screen of blog posts, with selects for the status, author, category and tags.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::tags))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone()),
            text("status", "Status", |p: &Post| p.status.clone()),
        ])
        .form(
            [
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                select("status", "Status", &[], |p: &Post| p.status.clone())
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
                select_from("user_id", "Author", User::query, User::name, |p: &Post| {
                    p.user_id
                })
                .required(),
                select_from(
                    "category_id",
                    "Category",
                    || Category::query().filter(Category::name.ne("Archive")),
                    Category::name,
                    |p: &Post| p.category_id,
                )
                .clearable()
                .placeholder("No category"),
                select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
                    p.tags.iter().map(|t| t.id).collect()
                })
                .creating(
                    [text_input("name", "Name", nothing).required()],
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

The input checks every value, because the lists only help in the browser and anyone can send another value.
<!-- go -->
`PostInput` checks the status with `rule.In("draft", "published")`, the author and the category with
`rule.Exists("users", "id")` and `rule.Exists("categories", "id")`, and each tag with
`rule.Each(rule.Exists("tags", "id"))`.
<!-- /go -->
<!-- rust -->
`PostInput` checks the status with `one_of("draft", "published")`, the author and the category with
`exists("users", "id")` and `exists("categories", "id")`, and each tag with `each(exists("tags", "id"))`.
<!-- /rust -->
If only some records may be chosen, such as no Archive category, check that in your rules too.

## A short list

<!-- go -->
`Select` takes its options as texts after the label. Each text is both the value and the label.
<!-- /go -->
<!-- rust -->
`select` takes its options as a list of texts. Each text is both the value and the label.
<!-- /rust -->

```go fragment
larakit.Select("status", "Status", "draft", "published").Default("draft"),
```

```rust fragment
select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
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
list](fields.md#radio-toggle-buttons-and-checkbox-list).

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
<!-- /rust -->

A select with several values, at most two, from a list in groups:

```go fragment
larakit.Select("labels", "Labels").Choices(
	larakit.Choice{Value: "guide", Label: "Guide", Group: "Articles"},
	larakit.Choice{Value: "story", Label: "Story", Group: "Articles"},
	larakit.Choice{Value: "fix", Label: "Bug fix", Group: "Releases"},
).Multiple().MaxItems(2).Searchable(),
```

```rust fragment
select("labels", "Labels", &[], |p: &Post| p.labels.clone())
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

## Belongs to

<!-- go -->
`SelectFrom` chooses a record of another model, such as the author of a post. The type parameter is the other model,
`"name"` is the column people read and search, and the last argument narrows the records, with `nil` for all of them.
The value is the record's key.
<!-- /go -->
<!-- rust -->
`select_from` chooses a record of another model, such as the author of a post. The third argument is the query to
start from, such as `User::query`, and the fourth is the column people read and search, such as `User::name`. The
value is the record's key.
<!-- /rust -->

The select shows 50 records at a time, sorted by the column, and asks the server again as people type. When the form
of a record opens, the select asks for the labels of the keys the record already has, so it shows "Ada Lovelace" and
not `7`.

The query decides which records people can choose, as `notArchived` does for the category in the posts screen. It
runs for each request, so it can depend on who is asking.

<!-- go -->
The column must be a text column of the other model itself, not of one of its relationships. Larakit checks that when
the panel starts.
<!-- /go -->

## Many to many

<!-- go -->
`SelectMany` chooses records of a many-to-many relationship, such as the tags of a post. Its key is the name of the
relationship, a field with the `model:"belongs_to_many"` tag, and its value is the list of the linked records' keys.
The input holds those keys, and `fill` turns them into models with `larakit.Related`. Larakit then links the post to
exactly these tags, in the same transaction as the post itself.
<!-- /go -->
<!-- rust -->
`select_many` chooses records of a many-to-many relationship, such as the tags of a post. Its value is the list of
the linked records' keys. The read closure gives those keys, so the resource's query must load the relationship, with
`Post::query().with(Post::tags)`. Your `create` and `update` link the post to exactly the chosen tags with `sync`. Both
run in a transaction, so the post and its links are saved together.
<!-- /rust -->

For a short list, show the records as checkboxes in place of a select:

```go fragment
larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil).AsCheckboxes(),
```

```rust fragment
select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
    p.tags.iter().map(|t| t.id).collect()
})
.as_checkboxes(),
```

When a record is deleted, its links must go too.
<!-- go -->
The built-in [delete action](actions.md#delete) removes the links of every `SelectMany` field by itself, in the same
transaction.
<!-- /go -->
<!-- rust -->
That is why the posts screen gives `deletable` a function of its own, `remove_post`, which empties the tags before it
deletes the post. See the [delete action](actions.md#delete).
<!-- /rust -->

## Your own search

<!-- go -->
`SelectSearch` asks your code for the options while people type. `search` gets the text, which is empty at first, and
gives the options to show. `find` gets values and gives their options, so that a form can show the labels of the
values a record already has. `SelectFrom` is a `SelectSearch` that Larakit writes for you.
<!-- /go -->
<!-- rust -->
`select_search` asks your code for the options while people type. `search` gets the text, which is empty at first,
and gives the options to show. `find` gets values and gives their options, so that a form can show the labels of the
values a record already has. `select_from` is a `select_search` that Larakit writes for you.
<!-- /rust -->

The options can come from anywhere: a list in your code, another table, or a service. This customers screen searches
a list of countries:

```go
// admin/customers.go
package admin

import (
	"context"
	"slices"
	"strings"

	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// countries are the options of the country select. They could come from a table or a service too.
var countries = []larakit.Choice{
	{Value: "DE", Label: "Germany"},
	{Value: "FR", Label: "France"},
	{Value: "NL", Label: "Netherlands"},
	{Value: "TR", Label: "Türkiye"},
}

// Customers is the screen of the shop's customers.
func Customers() *larakit.Resource[models.Customer] {
	return larakit.For[models.Customer]("customers", "Customers").Icon("users").
		Columns(
			larakit.Text("name", "Name"),
			larakit.Text("country", "Country"),
		).
		Form(fillCustomer,
			larakit.TextInput("name", "Name").Required(),
			larakit.TextInput("email", "Email").Email().Required(),
			larakit.SelectSearch("country", "Country", searchCountries, findCountries).Clearable(),
		)
}

// searchCountries gives the countries whose name holds the text, or all of them for no text.
func searchCountries(_ context.Context, text string) ([]larakit.Choice, error) {
	return slices.DeleteFunc(slices.Clone(countries), func(c larakit.Choice) bool {
		return !strings.Contains(strings.ToLower(c.Label), strings.ToLower(text))
	}), nil
}

// findCountries gives the countries with these codes.
func findCountries(_ context.Context, codes []string) ([]larakit.Choice, error) {
	return slices.DeleteFunc(slices.Clone(countries), func(c larakit.Choice) bool {
		return !slices.Contains(codes, c.Value.(string))
	}), nil
}

// fillCustomer copies the validated input to the customer.
func fillCustomer(in models.CustomerInput, c *models.Customer) {
	c.Name, c.Email, c.Country = in.Name, in.Email, in.Country
}
```

```rust
// src/admin/customers.rs
use larakit::{Choice, Resource, select_search, text, text_input};
use laravel::model::{create, update};

use crate::models::{Customer, CustomerInput};

/// The options of the country select. They could come from a table or a service too.
const COUNTRIES: [(&str, &str); 4] = [
    ("DE", "Germany"),
    ("FR", "France"),
    ("NL", "Netherlands"),
    ("TR", "Türkiye"),
];

/// The screen of the shop's customers.
pub fn customers() -> Resource<Customer> {
    Resource::new("customers", "Customers", Customer::query)
        .icon("users")
        .columns([
            text("name", "Name", |c: &Customer| c.name.clone()),
            text("country", "Country", |c: &Customer| c.country.clone()),
        ])
        .form(
            [
                text_input("name", "Name", |c: &Customer| c.name.clone()).required(),
                text_input("email", "Email", |c: &Customer| c.email.clone())
                    .email()
                    .required(),
                select_search(
                    "country",
                    "Country",
                    search_countries,
                    find_countries,
                    |c: &Customer| c.country.clone(),
                )
                .clearable(),
            ],
            create_customer,
            update_customer,
        )
}

/// Gives the countries whose name holds the text, or all of them for no text.
async fn search_countries(text: String) -> laravel::Result<Vec<Choice>> {
    let text = text.to_lowercase();
    Ok(COUNTRIES
        .iter()
        .filter(|(_, name)| name.to_lowercase().contains(&text))
        .map(|(code, name)| Choice::new(*code, *name))
        .collect())
}

/// Gives the countries with these codes.
async fn find_countries(codes: Vec<String>) -> laravel::Result<Vec<Choice>> {
    Ok(COUNTRIES
        .iter()
        .filter(|(code, _)| codes.iter().any(|c| c == code))
        .map(|(code, name)| Choice::new(*code, *name))
        .collect())
}

/// Makes a new customer from the validated input.
async fn create_customer(input: CustomerInput) -> laravel::Result<Customer> {
    create!(Customer {
        name: input.name,
        email: input.email,
        country: input.country,
    })
    .await
}

/// Changes the customer being edited.
async fn update_customer(mut customer: Customer, input: CustomerInput) -> laravel::Result<Customer> {
    update!(customer {
        name: input.name,
        email: input.email,
        country: input.country,
    })
    .await?;
    Ok(customer)
}
```

Larakit shows the first 50 options that `search` gives, and asks again as the text changes. Both functions decide
what this visitor may see: they run on the server, for each request.

## Who gets the options

A select that asks the server gets its options from the panel's own address, such as
`/admin/api/posts/options/user_id?search=ada`. Only people who may fill in the form get them: those who may create
records of the screen and change the field there, or update them and change it there. Someone who may only look at a
record gets the labels of the values it already has, and nothing more. See [security](../security.md).

## Create a new option

A select that asks the server, made with <!-- go -->`SelectFrom`, `SelectMany` or `SelectSearch`<!-- /go --><!-- rust -->`select_from`, `select_many` or `select_search`<!-- /rust -->,
can let people add an option that is not there yet, as the tags of the posts screen do. The select offers "New" with
what they typed. It opens a small form above the form they are filling in, with its first field already filled in.
When it is saved, the new option is chosen, and nothing else in the form changes.

<!-- go -->
`Creating` takes the function that saves the new option and the fields of the small form. Its input is validated by
its own rules, here `models.TagInput`, and the function gives back the new option as a `Choice`.
<!-- /go -->
<!-- rust -->
`creating` takes the fields of the small form and the function that saves the new option. Its input is validated by
its own rules, here `TagInput`, and the function gives back the new option as a `Choice`. The fields read `nothing`,
because there is no record yet.
<!-- /rust -->

By default, everyone who may fill in the form may add an option. <!-- go -->`AllowCreating`<!-- /go --><!-- rust -->`allow_creating`<!-- /rust -->
decides who may, such as only editors. Add it after the select's other options:

```go fragment
.AllowCreating(isEditor)
```

```rust fragment
.allow_creating(is_editor)
```

<!-- go -->
Here `isEditor` is a function of yours: `func(ctx context.Context) bool`.
<!-- /go -->
<!-- rust -->
Here `is_editor` is a function of yours: `fn(&Request) -> bool`.
<!-- /rust -->

The fields of the small form are always shown: they can't be hidden, disabled or limited to some people, and they
can't be a select that asks the server. A select with a list of its own can't add options.

## Selects in other forms

A select with a list of its own works in every form: a screen's form, a [relation manager](relation-managers.md), an
[action's form](actions.md#a-form-in-an-action) and a [page's form](../panel/pages.md#a-form). A select that asks the
server, and one that adds options, work in the forms of a screen and of a relation manager only.
