---
title: Düzen
description: Bölümler, sekmeler, grid'ler, uyarı kutuları ve sihirbazlar.
---

# Düzen

Grup olmadan alanlar tek bir kartta alt alta durur. Gruplar onları düzenler. İç içe geçebilirler; bir sekme bölümler,
bir bölüm de bir ızgara içerebilir.

<!-- go -->
| Fonksiyon | Ne oluşturur |
| --- | --- |
| `Section(heading, items...)` | Başlıklı bir kart. |
| `Fieldset(label, items...)` | Etiketli bir çerçeve. |
| `Tabs(tabs...)` | Her seferinde bir sekme gösterir. Yalnızca sekme içerir. |
| `Tab(label, items...)` | `Tabs` içindeki bir sekme. Hatası olan sekme kendiliğinden açılır. |
| `Grid(columns, items...)` | Alanları yan yana koyar. |
| `Callout(heading)` | İkonu, açıklaması ve rengi olan bir uyarı kutusu. |
| `Wizard(steps...)` | Next ve Back butonlarıyla her seferinde bir adım gösterir. Yalnızca adım içerir. |
| `Step(heading, items...)` | `Wizard` içindeki bir adım. |
<!-- /go -->
<!-- rust -->
| Fonksiyon | Ne oluşturur |
| --- | --- |
| `section(heading, items)` | Başlıklı bir kart. |
| `fieldset(label, items)` | Etiketli bir çerçeve. |
| `tabs(tabs)` | Her seferinde bir sekme gösterir. Yalnızca sekme içerir. |
| `tab(label, items)` | `tabs` içindeki bir sekme. Hatası olan sekme kendiliğinden açılır. |
| `grid(columns, items)` | Alanları yan yana koyar. |
| `callout(heading)` | İkonu, açıklaması ve rengi olan bir uyarı kutusu. |
| `wizard(steps)` | Next ve Back butonlarıyla her seferinde bir adım gösterir. Yalnızca adım içerir. |
| `step(heading, items)` | `wizard` içindeki bir adım. |

Bir grubun öğeleri bir listedir. `items![...]`, farklı türden alan ve gruplardan bir liste oluşturur.
`[TextInput::make(...), Textarea::make(...)]` gibi yalnızca alanlardan oluşan bir liste de çalışır.
<!-- /rust -->

[Bir form](overview.md#bir-form) bölümündeki yazı formu, iki sekmeye bölünmüş ve üstünde bir uyarı kutusuyla. Bu satırlar `posts` içindeki alanların
yerine geçer:

```go fragment
larakit.Callout("Check before publishing").
	Description("A published post is on the home page at once.").
	Icon("warning").Color("warning"),
larakit.Tabs(
	larakit.Tab("Post",
		larakit.TextInput("title").Required(),
		larakit.Textarea("body").Autosize(),
	).Icon("file"),
	larakit.Tab("Publishing",
		larakit.Select("status").Choices(
			larakit.Choice{Value: "draft", Label: "Draft"},
			larakit.Choice{Value: "published", Label: "Published"},
		).Default("draft"),
		larakit.DateTimePicker("published_at"),
	).Icon("calendar").Badge("Optional").BadgeColor("gray"),
),
```

```rust fragment
items![
    callout("Check before publishing")
        .description("A published post is on the home page at once.")
        .icon("warning")
        .color("warning"),
    tabs([
        tab("Post", items![
            TextInput::make(Post::title).required(),
            Textarea::make(Post::body).autosize(),
        ])
        .icon("file"),
        tab("Publishing", items![
            Select::make(Post::status)
                .choices([
                    Choice::new("draft", "Draft"),
                    Choice::new("published", "Published"),
                ])
                .default_value("draft"),
            DateTimePicker::make(Post::published_at),
        ])
        .icon("calendar")
        .badge("Optional")
        .badge_color("gray"),
    ]),
],
```

Adımlardan oluşan bir form; her adım, sonraki açılmadan önce kontrol edilir:

```go fragment
larakit.Wizard(
	larakit.Step("Details", larakit.TextInput("title").Required()).Icon("file"),
	larakit.Step("Schedule", larakit.DateTimePicker("published_at")),
).Skippable(),
```

```rust fragment
items![wizard([
    step("Details", [TextInput::make(Post::title).required()])
        .icon("file"),
    step("Schedule", [DateTimePicker::make(Post::published_at)]),
])
.skippable()],
```

Bu seçenekler bir grubu değiştirir:

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Columns(n)` | Kaç alanın yan yana duracağı, 1 ile 12 arası. |
| `Span(n)` | Grubun, çevresindeki formun kaç sütununu kaplayacağı. |
| `SpanFull()` | Grubu çevresindeki form kadar geniş yapar. |
| `Description(text)` | Başlığın altında küçük bir metin. Yalnızca bölümler, uyarı kutuları ve adımlar. |
| `Icon(name)` | Bir bölümün, sekmenin, uyarı kutusunun ya da adımın başlığında bir ikon. |
| `Color(tone)` | Bir `Callout`'un rengi; 12 tondan biri. |
| `Badge(text)` | Bir sekme ya da adım üzerinde kısa bir badge. |
| `BadgeColor(tone)` | Badge'in rengi. |
| `Skippable()` | Bir `Wizard`'ın herhangi bir adımına atlamaya izin verir. |
| `Collapsible()` | Bölümün kapatılabilmesini sağlar. Yalnızca bölümler. |
| `Collapsed()` | Bölümü başta kapalı tutar. Kullanıcılar açabilir. Yalnızca bölümler. |
| `Aside()` | Bölümün başlığını alanlarının üstüne değil yanına koyar. Yalnızca bölümler. |
| `Compact()` | Bölümü küçültür. Yalnızca bölümler. |
| `VisibleWhen(field, values...)` | Grubu yalnızca bir alan değerlerden birine sahipken gösterir. Bkz. [koşullu alanlar](conditional-fields.md). |
| `HiddenWhen(field, values...)` | Bir alan değerlerden birine sahipken grubu gizler. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `columns(n)` | Kaç alanın yan yana duracağı, 1 ile 12 arası. |
| `span(n)` | Grubun, çevresindeki formun kaç sütununu kaplayacağı. |
| `span_full()` | Grubu çevresindeki form kadar geniş yapar. |
| `description(text)` | Başlığın altında küçük bir metin. Yalnızca bölümler, uyarı kutuları ve adımlar. |
| `icon(name)` | Bir bölümün, sekmenin, uyarı kutusunun ya da adımın başlığında bir ikon. |
| `color(tone)` | Bir `callout`'un rengi; 12 tondan biri. |
| `badge(text)` | Bir sekme ya da adım üzerinde kısa bir badge. |
| `badge_color(tone)` | Badge'in rengi. |
| `skippable()` | Bir `wizard`'ın herhangi bir adımına atlamaya izin verir. |
| `collapsible()` | Bölümün kapatılabilmesini sağlar. Yalnızca bölümler. |
| `collapsed()` | Bölümü başta kapalı tutar. Kullanıcılar açabilir. Yalnızca bölümler. |
| `aside()` | Bölümün başlığını alanlarının üstüne değil yanına koyar. Yalnızca bölümler. |
| `compact()` | Bölümü küçültür. Yalnızca bölümler. |
| `visible_when(field, values)` | Grubu yalnızca bir alan değerlerden birine sahipken gösterir. Bkz. [koşullu alanlar](conditional-fields.md). |
| `hidden_when(field, values)` | Bir alan değerlerden birine sahipken grubu gizler. |
<!-- /rust -->

12 ton şunlardır: `gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`,
`teal` ve `cyan`. Bir alan da sütun kaplar; span seçenekleri grubunkilerle aynıdır.

Ekranın iki seçeneği bütün formu değiştirir:

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `FormColumns(n)` | En üst düzeyde kaç alanın ya da grubun yan yana duracağı, 1 ile 12 arası. |
| `FormWidth(width)` | Formun genişliği: `sm`, `md`, `lg`, `xl` ya da `full`. |

`FormWidth` verilmezse form `md` olur; birden fazla sütunu ya da bir aside bölümü varsa `lg` olur.
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `form_columns(n)` | En üst düzeyde kaç alanın ya da grubun yan yana duracağı, 1 ile 12 arası. |
| `form_width(width)` | Formun genişliği: `sm`, `md`, `lg`, `xl` ya da `full`. |

`form_width` verilmezse form `md` olur; birden fazla sütunu ya da bir aside bölümü varsa `lg` olur.
<!-- /rust -->

Telefonda her form tek sütundur.

Larakit düzeni panel başlarken kontrol eder. Sekmeler dışında bir sekme, bir fieldset üzerinde açıklama ya da 13
sütun, sorunu adıyla anan bir mesajla uygulamayı durdurur.
