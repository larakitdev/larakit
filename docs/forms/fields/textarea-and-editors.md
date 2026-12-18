---
title: Textarea and editors
description: Several lines of text, rich text, Markdown and code.
---

# Textarea and editors

## Textarea

A textarea is text with several lines.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Rows(n)` | How tall the textarea is, in lines. |
| `Autosize()` | Lets the textarea grow with its text. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `rows(n)` | How tall the textarea is, in lines. |
| `autosize()` | Lets the textarea grow with its text. |
<!-- /rust -->

```go fragment
larakit.Textarea("body").Rows(10).Autosize(),
```

```rust fragment
Textarea::make(Post::body).rows(10).autosize(),
```

## Rich editor

A rich editor writes formatted text: bold, italic, headings, lists, quotes, code and links. Its value is HTML.

```go fragment
larakit.RichEditor("body").Toolbar("bold", "italic", "h2", "bulletList", "link").MinHeight(200),
```

```rust fragment
RichEditor::make(Post::body)
    .toolbar(["bold", "italic", "h2", "bulletList", "link"])
    .min_height(200),
```

The server cleans the HTML before your rules see it, so what you save is safe to show, even when it didn't come from
the panel. It keeps paragraphs, line breaks, bold, italic, underline, strikethrough, headings (`h2` to `h4`), lists,
quotes, code, rules and links to `http`, `https`, `mailto`, a path or an anchor. Everything else is removed: scripts,
styles, frames, pictures, `on...` attributes and every other attribute.

## Markdown and code editors

A Markdown editor edits Markdown text, with buttons for formatting. A code editor edits source code and colors its
syntax. Both send text.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Toolbar(buttons...)` | Which buttons a rich editor has, such as `"bold"`, `"h2"` or `"link"`. |
| `MinHeight(px)`, `MaxHeight(px)` | The smallest and largest height of a rich or Markdown editor, in pixels. |
| `Language(lang)` | The language of a code editor, such as `"json"`. |
| `Wrap()` | Wraps long lines in a code editor. |
| `Rows(n)` | How tall a code editor is, in lines. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `toolbar(buttons)` | Which buttons a rich editor has, such as `"bold"`, `"h2"` or `"link"`. |
| `min_height(px)`, `max_height(px)` | The smallest and largest height of a rich or Markdown editor, in pixels. |
| `language(lang)` | The language of a code editor, such as `"json"`. |
| `wrap()` | Wraps long lines in a code editor. |
| `rows(n)` | How tall a code editor is, in lines. |
<!-- /rust -->

```go fragment
larakit.MarkdownEditor("body").MinHeight(180).MaxHeight(600),
larakit.CodeEditor("settings").Language("json").Wrap().Rows(12),
```

```rust fragment
MarkdownEditor::make(Post::body)
    .min_height(180)
    .max_height(600),
CodeEditor::make(Site::settings)
    .language("json")
    .wrap()
    .rows(12),
```
