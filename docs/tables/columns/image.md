---
title: Image columns
description: A picture in each row, its size, and a round shape for avatars.
---

# Image columns

A picture is 40 pixels high. A size sets another height, up to 1000 pixels, and a round picture is a circle, which
suits avatars.

```go fragment
larakit.ImageColumn("photo").Size(64).Round()
```

```rust fragment
ImageColumn::make(Product::photo).size(64).round()
```

The value is the picture's address. For files uploaded with a form, see [File uploads](../../forms/file-uploads.md).
