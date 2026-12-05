---
title: Selects and relations
description: Choose from a list, search records of another model, link many-to-many records, and create a new option without leaving the form.
---

# Selects and relations

A select lets people choose one or several options. Its options can be a short list in your code, the records of
another model, or anything your own code finds. People can search it as they type, and add an option that is not
there yet without leaving the form.

## A short list

A select made with <!-- go -->`Select`<!-- /go --><!-- rust -->`select`<!-- /rust --> takes the options as texts. Each text is both the value and the label.

```go
larakit.Select("status", "Status", "draft", "published").Default("draft")
```

```rust
select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
    .default_value("draft")
```

## Choices

For labels that differ from the values, descriptions or groups, give the options as choices.

```go
larakit.Select("status", "Status").Choices(
	larakit.Choice{Value: "draft", Label: "Draft", Description: "Only you can see it", Icon: "edit"},
	larakit.Choice{Value: "published", Label: "Published", Description: "Everyone can read it", Icon: "check"},
	larakit.Choice{Value: "archived", Label: "Archived", Disabled: true},
).Default("draft")
```

```rust
select("status", "Status", &[], |p: &Post| p.status.clone())
    .choices([
        Choice::new("draft", "Draft").description("Only you can see it").icon("edit"),
        Choice::new("published", "Published").description("Everyone can read it").icon("check"),
        Choice::new("archived", "Archived").disabled(),
    ])
    .default_value("draft")
```

<!-- go -->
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
| Method | What it is |
| --- | --- |
| `Choice::new(value, label)` | The value is what the form sends: text, a whole number, true or false. The label is what people read. |
| `icon(name)` | An icon shown beside the option. |
| `group(text)` | The heading above the option. Options with the same group are together. |
| `description(text)` | Small text below the label. |
| `disabled()` | Shows the option, but nobody can choose it. |
<!-- /rust -->

Every choice needs a label and a value of its own. Choices work the same way for a [radio, toggle buttons and a
checkbox list](fields.md#radio-toggle-buttons-and-checkbox-list).

The form sends the value as it is, so a whole number arrives as a number and `true` as a boolean. Your rules must
still check it, such as with <!-- go -->`rule.In("draft", "published")`<!-- /go --><!-- rust -->`#[validate(one_of("draft", "published"))]`<!-- /rust -->. The list in the
form is not a rule.

## Options

<!-- go -->
| Method | What it does |
| --- | --- |
| `Multiple()` | Lets people choose several options. The value is a list. |
| `MaxItems(n)` | How many options people can choose. Needs `Multiple`. Your rules must still check it. |
| `Searchable()` | Puts a search box in the select. |
| `Clearable()` | Lets people choose nothing again. |
| `Native()` | Uses the browser's own select, which suits a short list on a phone. It can't search or choose several. |
| `Placeholder(text)` | The text when nothing is chosen. |
| `AsCheckboxes()` | Shows the options of a select with several values as checkboxes. |
| `Default(v)` | What a new record starts with: a list with `Multiple`. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `multiple()` | Lets people choose several options. The value is a list. |
| `max_items(n)` | How many options people can choose. Needs `Multiple`. Your rules must still check it. |
| `searchable()` | Puts a search box in the select. |
| `clearable()` | Lets people choose nothing again. |
| `native()` | Uses the browser's own select, which suits a short list on a phone. It can't search or choose several. |
| `placeholder(text)` | The text when nothing is chosen. |
| `as_checkboxes()` | Shows the options of a select with several values as checkboxes. |
| `default_value(v)` | What a new record starts with: a list with `Multiple`. |
<!-- /rust -->

```go
larakit.Select("category", "Category").Choices(
	larakit.Choice{Value: "guide", Label: "Guide", Group: "Articles"},
	larakit.Choice{Value: "story", Label: "Story", Group: "Articles"},
	larakit.Choice{Value: "fix", Label: "Bug fix", Group: "Releases"},
).Searchable().Clearable().Placeholder("No category"),
larakit.Select("labels", "Labels", "go", "rust", "php").Multiple().MaxItems(2),
```

```rust
select("category", "Category", &[], |p: &Post| p.category.clone())
    .choices([
        Choice::new("guide", "Guide").group("Articles"),
        Choice::new("story", "Story").group("Articles"),
        Choice::new("fix", "Bug fix").group("Releases"),
    ])
    .searchable()
    .clearable()
    .placeholder("No category"),
select("labels", "Labels", &["go", "rust", "php"], |p: &Post| p.labels.clone())
    .multiple()
    .max_items(2),
```

Larakit checks these when the panel starts and refuses a select that can't work, such as <!-- go -->`MaxItems`<!-- /go --><!-- rust -->`max_items`<!-- /rust --> without <!-- go -->`Multiple`<!-- /go --><!-- rust -->`multiple`<!-- /rust -->, or a
native select that searches.

## Belongs to

A select made with <!-- go -->`SelectFrom`<!-- /go --><!-- rust -->`select_from`<!-- /rust --> chooses a record of another model, such as the author of a post. The
value is the record's key, and the label is one of its text columns. People search that column as they type. The
select shows 50 records at a time, sorted by the column, and asks the server for more as they type.

```go
larakit.SelectFrom[models.User]("user_id", "Author", "name", nil)
```

```rust
select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
```

<!-- go -->
The type parameter is the other model, `"name"` is its column, and the last argument can narrow the records, with
`nil` for all of them.
<!-- /go -->
<!-- rust -->
The third argument is the query to start from, and the fourth is the column.
<!-- /rust -->

The query decides which records people can choose. Only topics that are not archived:

```go
larakit.SelectFrom[models.Topic]("topic_id", "Topic", "name",
	func(ctx context.Context, q *model.Builder[models.Topic]) *model.Builder[models.Topic] {
		return q.Where("name", "!=", "Archive")
	}).Clearable()
```

```rust
select_from(
    "topic_id",
    "Topic",
    || Topic::query().filter(Topic::name.ne("Archive")),
    Topic::name,
    |p: &Post| p.topic_id,
)
.clearable()
```

The query limits what the select offers, but someone could still send any key. Your rules must check it, such as
with <!-- go -->`rule.Exists("topics", "id")`<!-- /go --><!-- rust -->`#[validate(exists("topics", "id"))]`<!-- /rust -->. If only some topics are allowed, check that in your rules too.

<!-- go -->
The column must be a text column of the other model itself, not of one of its relationships.
<!-- /go -->

## Many to many

A select made with <!-- go -->`SelectMany`<!-- /go --><!-- rust -->`select_many`<!-- /rust --> chooses records of a many-to-many relationship, such as the tags of a
post. Larakit links the record to exactly the chosen records when it is saved.

<!-- go -->
The key is the name of the relationship, a field with the `model:"belongs_to_many"` tag. The input holds the keys,
and `fill` turns them into models with `larakit.Related`. Larakit then syncs the relationship in the same transaction
as the record.
<!-- /go -->

```go
type Post struct {
	// ...
	Tags []Tag `model:"belongs_to_many"`
}

type PostInput struct {
	// ...
	Tags []int64 `json:"tags"`
}

func (in *PostInput) Rules() validation.Rules {
	return validation.For(in,
		rule.Field(&in.Tags, rule.Max(5), rule.Each(rule.Exists("tags", "id"))),
	)
}

func fill(in PostInput, p *models.Post) {
	p.Tags = larakit.Related[models.Tag](in.Tags)
}

// In the form:
larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil).MaxItems(5)
```

<!-- rust -->
The read closure gives the keys of the linked records, so the resource's query must load the relationship with
`.with(...)`. Your `create` and `update` link the records with `sync`. Both run in a transaction.
<!-- /rust -->

```rust
Resource::new("posts", "Posts", || Post::query().with(Post::tags))
    .form(
        items![
            select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
                p.tags.iter().map(|t| t.id).collect()
            })
            .max_items(5),
        ],
        |input: PostInput| async move {
            let post = create!(Post { /* the other columns */ }).await?;
            post.tags().sync(input.tags.unwrap_or_default()).await?;
            Ok(post)
        },
        |post: Post, input: PostInput| async move {
            post.tags().sync(input.tags.unwrap_or_default()).await?;
            Ok(post)
        },
    )
```

<!-- rust -->
With `#[validate(max_items(5), each(exists("tags", "id")))] pub tags: Option<Vec<i64>>` in the input.
<!-- /rust -->

For a short list, show the records as checkboxes:

```go
larakit.SelectMany[models.Tag]("tags", "Tags", "name", nil).AsCheckboxes()
```

```rust
select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
    p.tags.iter().map(|t| t.id).collect()
})
.as_checkboxes()
```

When a record is deleted, its links must go too.
<!-- go -->
The built-in [delete action](actions.md#delete) removes the links of every `SelectMany` field by itself.
<!-- /go -->
<!-- rust -->
The function you give `deletable` removes them, as shown in the [delete action](actions.md#delete).
<!-- /rust -->

## Your own search

A select made with <!-- go -->`SelectSearch`<!-- /go --><!-- rust -->`select_search`<!-- /rust --> asks your code for the options while people type.
`search` gets the text, which is empty at first, and gives the options to show. `find` gets values and gives their
options, so that a form can show the labels of the values a record already has. Both decide what this visitor may see.

```go
larakit.SelectSearch("country", "Country",
	func(ctx context.Context, text string) ([]larakit.Choice, error) {
		return countries.Search(ctx, text)
	},
	func(ctx context.Context, values []string) ([]larakit.Choice, error) {
		return countries.Find(ctx, values)
	})
```

```rust
select_search(
    "country",
    "Country",
    |text: String| async move { countries::search(&text).await },
    |values: Vec<String>| async move { countries::find(&values).await },
    |p: &Post| p.country.clone(),
)
```

Here `countries` stands for your own code. Larakit shows the first 50 options that `search` gives, and asks again as
the text changes. <!-- go -->`SelectFrom`<!-- /go --><!-- rust -->`select_from`<!-- /rust --> is a <!-- go -->`SelectSearch`<!-- /go --><!-- rust -->`select_search`<!-- /rust --> that Larakit writes for you.

Only people who may fill in the form get these options: they may create records and change the field there, or update
them and change it there. Someone who may only look at a record gets the labels of the values it already has, and
nothing more. See [Security](../security.md).

## Create a new option

A select that gets its options from the server, <!-- go -->`SelectFrom`, `SelectMany` or `SelectSearch`<!-- /go --><!-- rust -->`select_from`, `select_many` or `select_search`<!-- /rust -->, can let people add an
option that is not there yet. The select offers a "New" option with what they typed. It opens a small form above the
form they are filling in, with its first field already filled in. When it is added, the new option is chosen, and
nothing else in the form changes.

The small form comes from <!-- go -->`Creating`<!-- /go --><!-- rust -->`creating`<!-- /rust -->, which takes its fields and a function that saves the new option. Its
input is validated by its own rules, and the function gives back the new option as a `Choice`.

```go
type TopicInput struct {
	Name string `json:"name"`
}

func (in *TopicInput) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.Name, rule.Required, rule.Max(40), rule.Unique("topics", "name")))
}

func addTopic(ctx context.Context, in TopicInput) (larakit.Choice, error) {
	t := models.Topic{Name: in.Name}
	err := model.Create(ctx, &t)
	return larakit.Choice{Value: t.ID, Label: t.Name}, err
}

// In the form:
larakit.SelectFrom[models.Topic]("topic_id", "Topic", "name", nil).
	Creating(addTopic, larakit.TextInput("name", "Name").Required())
```

```rust
#[laravel::input]
#[validate(anyone)]
pub struct TopicInput {
    #[validate(required, max_length(40), unique("topics", "name"))]
    pub name: String,
}

// In the form:
select_from("topic_id", "Topic", Topic::query, Topic::name, |p: &Post| p.topic_id)
    .creating(
        [text_input("name", "Name", nothing).required()],
        |input: TopicInput| async move {
            let topic = create!(Topic { name: input.name }).await?;
            Ok(Choice::new(topic.id, topic.name))
        },
    )
```

<!-- rust -->
The fields of the small form read `nothing`, because there is no record yet.
<!-- /rust -->

By default, everyone who may create or update records of the screen may add an option. Use <!-- go -->`AllowCreating`<!-- /go --><!-- rust -->`allow_creating`<!-- /rust --> to decide who may:

```go
.AllowCreating(func(ctx context.Context) bool { return isEditor(ctx) })
```

```rust
.allow_creating(|request| is_editor(request))
```

The fields of the small form are always shown: they can't be hidden, disabled or limited to some people, and they
can't be a select that asks the server. A select with a list of its own, made with <!-- go -->`Select`<!-- /go --><!-- rust -->`select`<!-- /rust -->, can't add options.
