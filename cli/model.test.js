import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { make, normalizeName } from './make.js';
import { findModels, goModelResource, labelOf, pickModel, planResource, rustModelResource } from './model.js';

const work = mkdtempSync(join(tmpdir(), 'larakit-model-'));
after(() => rmSync(work, { recursive: true, force: true }));
let n = 0;
const app = (files) => {
  const dir = join(work, `app${n++}`);
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
  return dir;
};

const goModels = `package models

import (
\t"time"

\t"go.laravel.com/db"
)

// User is someone who signs in.
type User struct {
\tID            int64
\tName          string
\tPassword      string  \`json:"-"\`
\tRememberToken *string \`json:"-"\`
\tCreatedAt     time.Time

\tPosts []Post \`model:"has_many"\`
}

/* Post is a blog post.
   type Fake struct { Nope string } is in a comment. */
type Post struct {
\tID          int64
\tUserID      int64
\tCategoryID  *int64
\tTitle       string // a { brace in a comment
\tBody        string
\tFeatured    bool
\tViews       int64
\tRating      float64
\tOptions     *db.JSON[map[string]string]
\tPublishedAt *time.Time
\tSlug, Code  string \`db:"slug_code"\`
\tCreatedAt   time.Time
\tUpdatedAt   time.Time

\tUser     *User     \`model:"belongs_to"\`
\tCategory *Category \`model:"belongs_to"\`
\tTags     []Tag     \`model:"belongs_to_many"\`
\tComments []Comment \`model:"has_many"\`
}

type (
\t// Category groups posts.
\tCategory struct {
\t\tID   int64
\t\tName string
\t}

\tTag struct {
\t\tID    int64
\t\tLabel string
\t}

\tStatus string
)

type Comment struct {
\tID       int64
\tPostID   int64
\tAuthorID int64
\tBody     string

\tAuthor *User \`model:"belongs_to,foreign_key=author_id"\`
}

type unexported struct{ x int }
`;

const goInput = `package models

import (
\t"time"

\t"go.laravel.com/validation"
\t"go.laravel.com/validation/rule"
)

// PostInput is what the post form sends.
type PostInput struct {
\tTitle       string     \`json:"title"\`
\tBody        string     \`json:"body"\`
\tUserID      int64      \`json:"user_id"\`
\tCategoryID  *int64     \`json:"category_id"\`
\tTags        []int64    \`json:"tags"\`
\tPublishedAt *time.Time \`json:"published_at"\`
}

func (f *PostInput) Rules() validation.Rules {
\treturn validation.For(f,
\t\trule.Field(&f.Title, rule.Required, rule.Max(120)),
\t\trule.Field(&f.UserID, rule.Required, rule.Exists("users", "id")),
\t\trule.Field(&f.Body, rule.Max(5000)),
\t)
}

// CategoryInput copies by name.
type CategoryInput struct {
\tName string \`json:"name"\`
}
`;

const rustModels = `use laravel::db::Json;
use laravel::hash::PasswordHash;
use laravel::model::{BelongsTo, BelongsToMany, HasMany, model};
use laravel::time::Timestamp;
use std::collections::BTreeMap;

/// Someone who signs in.
#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub name: String,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub nickname: Option<String>,
    pub created_at: Timestamp,
}

/* #[model] pub struct Fake { pub nope: String } in a comment. */
#[model]
pub struct Post {
    pub id: i64,
    pub user_id: u64,
    pub category_id: Option<i64>,
    pub title: String, // a { brace
    #[default]
    pub body: String,
    #[default]
    pub featured: bool,
    #[default]
    pub views: i64,
    #[default]
    pub rating: f64,
    pub options: Option<Json<BTreeMap<String, String>>>,
    pub published_at: Option<Timestamp>,
    pub r#type: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub user: BelongsTo<User>,
    #[belongs_to]
    pub category: BelongsTo<Option<Category>>,
    #[belongs_to_many]
    pub tags: BelongsToMany<Tag>,
    #[has_many]
    pub comments: HasMany<Comment>,
}

#[model]
pub struct Category {
    pub id: i64,
    pub name: String,
}

#[model]
pub struct Tag {
    pub id: i64,
    pub label: String,
}

#[model]
pub struct Comment {
    pub id: i64,
    pub post_id: i64,
    pub author_id: u64,
    pub body: String,
    #[belongs_to(
        foreign_key = "author_id"
    )]
    pub author: BelongsTo<User>,
}

pub struct NotAModel {
    pub id: i64,
}
`;

const rustInput = `/// What the post form sends.
#[laravel::input]
#[validate(anyone)]
pub struct PostInput {
    #[validate(required, max_length(120))]
    pub title: String,
    #[serde(default)]
    pub body: String,
    #[validate(exists("users", "id"))]
    pub user_id: u64,
    pub category_id: Option<i64>,
    #[serde(default)]
    pub tags: Vec<i64>,
    pub published_at: Option<Timestamp>,
    pub r#type: String,
}

/// Leaves out the user, which a new comment needs.
#[laravel::input]
pub struct CommentInput {
    pub body: String,
}
`;

const field = (model, name) => model.fields.find((f) => f.name === name);

test('Go models are read from models/: types, pointers, hidden fields, relations and columns', () => {
  const dir = app({ 'models/models.go': goModels, 'models/post_input.go': goInput, 'models/models_test.go': 'package models\n\ntype Fixture struct{ A int }\n' });
  const { models, inputs } = findModels(dir, 'go');
  assert.deepEqual(models.map((m) => m.name), ['User', 'Post', 'Category', 'Tag', 'Comment']);
  assert.deepEqual([...inputs.keys()], ['PostInput', 'CategoryInput']);
  const user = models[0];
  assert.equal(user.file, 'models/models.go');
  assert.deepEqual(user.fields.map((f) => [f.column, f.hidden]), [['id', false], ['name', false], ['password', true], ['remember_token', true], ['created_at', false], ['posts', false]]);
  assert.equal(field(user, 'Posts').relation.kind, 'has_many');
  const post = models[1];
  assert.deepEqual(post.fields.filter((f) => !f.relation).map((f) => `${f.column}:${f.kind}${f.nullable ? '?' : ''}`), [
    'id:number', 'user_id:number', 'category_id:number?', 'title:text', 'body:text', 'featured:bool', 'views:number',
    'rating:number', 'options:other?', 'published_at:time?', 'slug_code:text', 'slug_code:text', 'created_at:time', 'updated_at:time',
  ]);
  assert.equal(field(post, 'Views').integer, true);
  assert.equal(field(post, 'Rating').integer, false);
  assert.deepEqual(field(post, 'Category').relation, { kind: 'belongs_to', related: 'Category', foreignKey: 'category_id', nullable: true });
  assert.equal(field(post, 'Tags').relation.kind, 'belongs_to_many');
  assert.equal(field(models[4], 'Author').relation.foreignKey, 'author_id');
  const input = inputs.get('PostInput');
  assert.deepEqual(input.fields.map((f) => `${f.column}${f.required ? '!' : ''}`), ['title!', 'body', 'user_id!', 'category_id', 'tags', 'published_at']);
});

test('Rust models are #[model] structs of src/models.rs and src/models/', () => {
  const dir = app({ 'src/models.rs': rustModels, 'src/models/input/post.rs': rustInput });
  const { models, inputs } = findModels(dir, 'rust');
  assert.deepEqual(models.map((m) => m.name), ['User', 'Post', 'Category', 'Tag', 'Comment']);
  assert.deepEqual([...inputs.keys()], ['PostInput', 'CommentInput']);
  const [user, post] = models;
  assert.deepEqual(user.fields.map((f) => [f.column, f.hidden]), [['id', false], ['name', false], ['password', true], ['nickname', false], ['created_at', false]]);
  assert.deepEqual(post.fields.filter((f) => !f.relation).map((f) => `${f.column}:${f.kind}${f.nullable ? '?' : ''}${f.default ? '=' : ''}`), [
    'id:number', 'user_id:number', 'category_id:number?', 'title:text', 'body:text=', 'featured:bool=', 'views:number=',
    'rating:number=', 'options:other?', 'published_at:time?', 'type:text', 'created_at:time', 'updated_at:time',
  ]);
  assert.equal(field(post, 'r#type').column, 'type');
  assert.equal(field(post, 'options').type, 'Option<Json<BTreeMap<String, String>>>');
  assert.deepEqual(field(post, 'user').relation, { kind: 'belongs_to', related: 'User', foreignKey: 'user_id', nullable: false });
  assert.deepEqual(field(post, 'category').relation, { kind: 'belongs_to', related: 'Category', foreignKey: 'category_id', nullable: true });
  assert.equal(field(post, 'comments').relation.kind, 'has_many');
  assert.equal(field(models[4], 'author').relation.foreignKey, 'author_id');
  assert.deepEqual(inputs.get('PostInput').fields.map((f) => `${f.column}${f.required ? '!' : ''}`), ['title!', 'body', 'user_id', 'category_id', 'tags', 'published_at', 'type']);
});

test('the model is the one --model names, else the one with the resource\'s name or its singular', () => {
  const models = ['Post', 'Category', 'Box'].map((name) => ({ name }));
  assert.equal(pickModel(models, 'Post').name, 'Post');
  assert.equal(pickModel(models, 'Posts').name, 'Post');
  assert.equal(pickModel(models, 'Categories').name, 'Category');
  assert.equal(pickModel(models, 'Boxes').name, 'Box');
  assert.equal(pickModel(models, 'Article'), undefined);
  assert.equal(pickModel(models, 'Article', 'category').name, 'Category');
  assert.equal(pickModel(models, 'Post', 'Nope'), undefined);
  assert.equal(labelOf('created_at'), 'Created at');
  assert.equal(labelOf('user_id'), 'User ID');
});

const goFiles = (dir, name, model) => {
  const { models, inputs } = findModels(dir, 'go');
  const names = normalizeName(name);
  return goModelResource(names, 'example.com/shop', names.snake.replaceAll('_', ''), planResource(models.find((m) => m.name === (model ?? names.pascal)), models, inputs, 'go'));
};
const rustFiles = (dir, name, model) => {
  const { models, inputs } = findModels(dir, 'rust');
  const names = normalizeName(name);
  const plan = planResource(models.find((m) => m.name === (model ?? names.pascal)), models, inputs, 'rust');
  return { ...rustModelResource(names, plan), note: plan.note };
};

test('Go: the table has a column per field, and a new Input is copied to the model with no fill', () => {
  const dir = app({ 'models/models.go': goModels });
  const files = goFiles(dir, 'Post');
  assert.deepEqual(Object.keys(files), ['resource.go', 'table.go', 'form.go']);
  assert.match(files['resource.go'], /\t\tColumns\(columns\(\)\.\.\.\)\.\n\t\tForm\[Input\]\(nil, fields\(\)\.\.\.\)\.\n\t\tDefaultSort\("-id"\)\n\}/);
  assert.match(files['table.go'], /return \[\]larakit\.Column\{\n\t\tlarakit\.TextColumn\("id"\)\.Label\("ID"\)\.Sortable\(\),\n\t\tlarakit\.TextColumn\("user\.name"\)\.Label\("User"\),\n\t\tlarakit\.TextColumn\("category\.name"\)\.Label\("Category"\),\n\t\tlarakit\.TextColumn\("title"\)\.Searchable\(\),\n\t\tlarakit\.TextColumn\("body"\)\.Searchable\(\),\n\t\tlarakit\.IconColumn\("featured"\),\n\t\tlarakit\.TextColumn\("views"\)\.Sortable\(\),\n\t\tlarakit\.TextColumn\("rating"\)\.Sortable\(\),\n\t\tlarakit\.TextColumn\("options"\),\n\t\tlarakit\.TextColumn\("published_at"\)\.DateTime\(\)\.Sortable\(\),/);
  // No has-many, no belongs-to-many.
  assert.doesNotMatch(files['table.go'], /comments|tags/);
  const form = files['form.go'];
  assert.match(form, /import \(\n\t"time"\n\n\tlarakit "github\.com\/larakitdev\/larakit-go"\n\t"go\.laravel\.com\/validation"\n\t"go\.laravel\.com\/validation\/rule"\n\n\t"example\.com\/shop\/models"\n\)/);
  assert.match(form, /type Input struct \{\n\tUserID      int64      `json:"user_id"`\n\tCategoryID  \*int64     `json:"category_id"`\n\tTitle       string     `json:"title"`\n\tBody        string     `json:"body"`\n\tFeatured    bool       `json:"featured"`\n\tViews       int64      `json:"views"`\n\tRating      float64    `json:"rating"`\n\tPublishedAt \*time\.Time `json:"published_at"`\n\tSlug        string     `json:"slug_code"`\n\tCode        string     `json:"slug_code"`\n\}/);
  assert.match(form, /rule\.Field\(&f\.UserID, rule\.Required\),\n\t\trule\.Field\(&f\.Title, rule\.Required\),\n\t\trule\.Field\(&f\.Body, rule\.Required\),/);
  assert.match(form, /larakit\.SelectFrom\[models\.User\]\("user_id", "User", "name", nil\)\.Required\(\),\n\t\tlarakit\.SelectFrom\[models\.Category\]\("category_id", "Category", "name", nil\)\.Clearable\(\),\n\t\tlarakit\.TextInput\("title", "Title"\)\.Required\(\),\n\t\tlarakit\.Textarea\("body", "Body"\)\.Required\(\),\n\t\tlarakit\.Toggle\("featured", "Featured"\),\n\t\tlarakit\.TextInput\("views", "Views"\)\.Integer\(\),\n\t\tlarakit\.TextInput\("rating", "Rating"\)\.Numeric\(\),\n\t\tlarakit\.DateTimePicker\("published_at", "Published at"\),/);
  // Not the id, the timestamps, nor what the form can't fill.
  assert.doesNotMatch(form, /"id"|created_at|updated_at|options/);
  assert.doesNotMatch(form, /func fill/);
});

test('Go: the model\'s own Input is used, copied with no fill or with a fill written for it', () => {
  const dir = app({ 'models/models.go': goModels, 'models/post_input.go': goInput });
  const post = goFiles(dir, 'Post');
  assert.match(post['resource.go'], /\t\tForm\(fill, fields\(\)\.\.\.\)\./);
  const form = post['form.go'];
  assert.doesNotMatch(form, /type Input|validation/);
  assert.match(form, /fields are the fields of the Post form, which sends models\.PostInput\./);
  assert.match(form, /larakit\.TextInput\("title", "Title"\)\.Required\(\),\n\t\tlarakit\.Textarea\("body", "Body"\),\n\t\tlarakit\.SelectFrom\[models\.User\]\("user_id", "User", "name", nil\)\.Required\(\),\n\t\tlarakit\.SelectFrom\[models\.Category\]\("category_id", "Category", "name", nil\)\.Clearable\(\),\n\t\tlarakit\.SelectMany\[models\.Tag\]\("tags", "Tags", "label", nil\),\n\t\tlarakit\.DateTimePicker\("published_at", "Published at"\),/);
  assert.match(form, /func fill\(in models\.PostInput, p \*models\.Post\) \{\n\tp\.Title = in\.Title\n\tp\.Body = in\.Body\n\tp\.UserID = in\.UserID\n\tp\.CategoryID = in\.CategoryID\n\tp\.PublishedAt = in\.PublishedAt\n\tp\.Tags = larakit\.Related\[models\.Tag\]\(in\.Tags\)\n\}/);

  const category = goFiles(dir, 'Category');
  assert.match(category['resource.go'], /Form\[models\.CategoryInput\]\(nil, fields\(\)\.\.\.\)/);
  assert.equal(category['form.go'], 'package category\n\nimport larakit "github.com/larakitdev/larakit-go"\n\n// fields are the fields of the Category form, which sends models.CategoryInput.\nfunc fields() []larakit.Item {\n\treturn []larakit.Item{\n\t\tlarakit.TextInput("name", "Name"),\n\t}\n}\n');

  // A belongs-to with its own foreign key.
  const comment = goFiles(dir, 'Comment');
  assert.match(comment['table.go'], /larakit\.TextColumn\("author\.name"\)\.Label\("Author"\),/);
  assert.match(comment['form.go'], /larakit\.SelectFrom\[models\.User\]\("author_id", "Author", "name", nil\)\.Required\(\)/);
});

test('Go: a model that hides text a new record needs gets no form', () => {
  const dir = app({ 'models/models.go': goModels });
  const { models, inputs } = findModels(dir, 'go');
  const plan = planResource(models[0], models, inputs, 'go');
  assert.equal(plan.note, 'No form: a new User needs password, which the model hides. Write the form yourself.');
  const files = goFiles(dir, 'User');
  assert.deepEqual(Object.keys(files), ['resource.go', 'table.go']);
  assert.doesNotMatch(files['resource.go'], /Form/);
  assert.doesNotMatch(files['table.go'], /password|remember_token|posts/);
});

test('Rust: typed columns, the related row\'s name, and a new #[laravel::input] for create! and update!', () => {
  const dir = app({ 'src/models.rs': rustModels });
  const files = rustFiles(dir, 'Post');
  assert.match(files['mod.rs'], /^mod form;\nmod table;\n/);
  assert.match(files['mod.rs'], /Resource::new\("post", "Post", \|\| Post::query\(\)\.with\(Post::user\)\.with\(Post::category\)\)/);
  assert.match(files['mod.rs'], /\.form\(form::fields\(\), form::create_post, form::update_post\)/);
  const table = files['table.rs'];
  assert.match(table, /^use larakit::\{Column, IconColumn, TextColumn, Typed\};/);
  assert.match(table, /vec!\[\n {8}TextColumn::make\(Post::id\)\.label\("ID"\)\.sortable\(\),\n {8}TextColumn::computed\("user\.name", \|p: &Post\| p\.user\.name\.clone\(\)\)\.label\("User"\),\n {8}TextColumn::computed\("category\.name", \|p: &Post\| p\.category\.as_ref\(\)\.map\(\|r\| r\.name\.clone\(\)\)\)\.label\("Category"\),\n {8}TextColumn::make\(Post::title\)\.searchable\(\),\n {8}TextColumn::make\(Post::body\)\.searchable\(\),\n {8}IconColumn::make\(Post::featured\),\n {8}TextColumn::make\(Post::views\)\.sortable\(\),\n {8}TextColumn::make\(Post::rating\)\.sortable\(\),\n {8}TextColumn::make\(Post::options\),\n {8}TextColumn::make\(Post::published_at\)\.date_time\(\)\.sortable\(\),\n {8}TextColumn::make\(Post::r#type\)\.searchable\(\),/);
  assert.doesNotMatch(table, /tags|comments/);
  const form = files['form.rs'];
  assert.match(form, /^use larakit::\{Field, date_time_picker, select_from, text_input, textarea, toggle\};\nuse laravel::model::\{create, update\};\nuse laravel::time::Timestamp;\n\nuse crate::models::\{Category, Post, User\};/);
  assert.match(form, /#\[laravel::input\]\n#\[validate\(anyone\)\]\npub struct Input \{\n {4}#\[validate\(required\)\]\n {4}pub user_id: u64,\n {4}pub category_id: Option<i64>,\n {4}#\[validate\(required\)\]\n {4}pub title: String,\n {4}#\[serde\(default\)\]\n {4}pub body: String,\n {4}#\[serde\(default\)\]\n {4}pub featured: bool,\n {4}#\[serde\(default\)\]\n {4}pub views: i64,\n {4}#\[serde\(default\)\]\n {4}pub rating: f64,\n {4}pub published_at: Option<Timestamp>,\n {4}#\[validate\(required\)\]\n {4}pub r#type: String,\n\}/);
  assert.match(form, /select_from\("user_id", "User", User::query, User::name, \|p: &Post\| p\.user_id\)\.required\(\),\n {8}select_from\("category_id", "Category", Category::query, Category::name, \|p: &Post\| p\.category_id\)\.clearable\(\),\n {8}text_input\("title", "Title", \|p: &Post\| p\.title\.clone\(\)\)\.required\(\),\n {8}textarea\("body", "Body", \|p: &Post\| p\.body\.clone\(\)\),\n {8}toggle\("featured", "Featured", \|p: &Post\| p\.featured\),\n {8}text_input\("views", "Views", \|p: &Post\| p\.views\)\.integer\(\),\n {8}text_input\("rating", "Rating", \|p: &Post\| p\.rating\)\.numeric\(\),\n {8}date_time_picker\("published_at", "Published at", \|p: &Post\| p\.published_at\.as_ref\(\)\.map\(\|t\| t\.to_string\(\)\)\),\n {8}text_input\("type", "Type", \|p: &Post\| p\.r#type\.clone\(\)\)\.required\(\),/);
  assert.match(form, /pub async fn create_post\(input: Input\) -> laravel::Result<Post> \{\n {4}create!\(Post \{\n {8}user_id: input\.user_id,[\s\S]* {8}r#type: input\.r#type,\n {4}\}\)\n {4}\.await\n\}/);
  assert.match(form, /pub async fn update_post\(mut post: Post, input: Input\) -> laravel::Result<Post> \{\n {4}update!\(post \{[\s\S]*\}\)\n {4}\.await\?;\n {4}Ok\(post\)\n\}/);
});

test('Rust: the model\'s own input is used when it has what a create needs, with its many-to-many synced', () => {
  const dir = app({ 'src/models.rs': rustModels, 'src/models/inputs.rs': rustInput });
  const files = rustFiles(dir, 'Post');
  assert.match(files['mod.rs'], /\.with\(Post::tags\)/);
  const form = files['form.rs'];
  assert.doesNotMatch(form, /pub struct Input|Timestamp/);
  assert.match(form, /use crate::models::\{Category, Post, PostInput, Tag, User\};/);
  assert.match(form, /select_many\("tags", "Tags", Tag::query, Tag::label, \|p: &Post\| p\.tags\.iter\(\)\.map\(\|r\| r\.id\)\.collect\(\)\),/);
  // Required as the input's rules say.
  assert.match(form, /text_input\("title", "Title", \|p: &Post\| p\.title\.clone\(\)\)\.required\(\),\n {8}textarea\("body", "Body", \|p: &Post\| p\.body\.clone\(\)\),\n {8}select_from\("user_id", "User", User::query, User::name, \|p: &Post\| p\.user_id\),/);
  assert.match(form, /pub async fn create_post\(input: PostInput\) -> laravel::Result<Post> \{\n {4}let post = create!\(Post \{\n[\s\S]*\}\)\n {4}\.await\?;\n {4}post\.tags\(\)\.sync\(input\.tags\)\.await\?;\n {4}Ok\(post\)\n\}/);
  assert.match(form, /\.await\?;\n {4}post\.tags\(\)\.sync\(input\.tags\)\.await\?;\n {4}Ok\(post\)\n\}\n$/);

  // CommentInput lacks the author a create needs: a new input is written instead.
  const comment = rustFiles(dir, 'Comment');
  assert.match(comment['form.rs'], /pub struct Input \{\n {4}pub post_id: i64,\n {4}#\[validate\(required\)\]\n {4}pub author_id: u64,/);
  assert.match(comment['form.rs'], /select_from\("author_id", "Author", User::query, User::name, \|c: &Comment\| c\.author_id\)\.required\(\)/);
  // A key with no belongs-to is a number.
  assert.match(comment['form.rs'], /text_input\("post_id", "Post ID", \|c: &Comment\| c\.post_id\)\.integer\(\),/);
});

test('Rust: a model with a hidden column a create needs gets no form', () => {
  const dir = app({ 'src/models.rs': rustModels });
  const files = rustFiles(dir, 'User');
  assert.equal(files.note, 'No form: a new User needs password, which the model hides. Write the form yourself.');
  assert.equal(files['form.rs'], undefined);
  assert.match(files['mod.rs'], /^mod table;\n/);
  assert.doesNotMatch(files['mod.rs'], /\.form\(/);
  assert.doesNotMatch(files['table.rs'], /password/);
  assert.match(files['table.rs'], /TextColumn::make\(User::nickname\)\.searchable\(\),/);
});

test('a resource made again with --force from a model with no form loses the form it had', () => {
  const dir = app({ 'go.mod': 'module github.com/acme/shop\n\ngo 1.24\n\nrequire go.laravel.com v0.3.0\n', 'models/models.go': goModels });
  make(dir, 'resource', 'Post', { lang: 'go' });
  const form = join(dir, 'admin/resources/post/form.go');
  assert.ok(existsSync(form));
  const dry = make(dir, 'resource', 'Post', { lang: 'go', force: true, model: 'User', dryRun: true });
  assert.match(dry, /Would remove admin\/resources\/post\/form\.go, which it has no form for\./);
  assert.ok(existsSync(form));
  const out = make(dir, 'resource', 'Post', { lang: 'go', force: true, model: 'User' });
  assert.match(out, /Removed admin\/resources\/post\/form\.go, which it has no form for\./);
  assert.ok(!existsSync(form));
});
