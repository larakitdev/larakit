---
title: Global search
description: The search box at the top of the panel, across every resource that takes part.
---

# Global search

The search box at the top of the panel, opened with ⌘K or Ctrl+K, finds records of every screen that takes part. A
resource takes part once it is marked globally searchable. The search looks in the columns you marked as
searchable: the first of them is the result's title, and the others are shown below it. It shows up to five records
of each screen, the newest first, and a click opens the record.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	GloballySearchable().
	Columns(
		larakit.TextColumn("title").Searchable(),
		larakit.TextColumn("body").Searchable().Hidden(),
	)
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .globally_searchable()
    .columns([
        TextColumn::make(Post::title).searchable(),
        TextColumn::make(Post::body).searchable().hidden(),
    ])
```

A globally searchable resource needs at least one searchable column. The search keeps to the screen's query and to
its rules, so people only find what they may see.
