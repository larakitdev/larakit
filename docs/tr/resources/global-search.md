---
title: Genel arama
description: Panelin üstündeki, katılan her kaynakta arayan arama kutusu.
---

# Genel arama

Panelin üstündeki, ⌘K ya da Ctrl+K ile açılan arama kutusu, katılan her ekranın kayıtlarını bulur. Bir kaynak,
genel aramaya açık (globally searchable) olarak işaretlendiğinde katılır. Arama, aranabilir olarak işaretlediğiniz
sütunlara bakar: ilki sonucun başlığıdır, diğerleri altında gösterilir. Her ekrandan en yenisi başta olmak üzere en
fazla beş kayıt gösterir; tıklamak kaydı açar.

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

Genel aramaya açık bir kaynağın en az bir aranabilir sütunu olmalıdır. Arama ekranın sorgusuna ve kurallarına
uyar, böylece kullanıcılar yalnızca görebildiklerini bulur.
