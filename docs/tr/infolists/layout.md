---
title: Yerleşim
description: Bir bilgi listesinin grid'i; bölümleri, fieldset'leri, sekmeleri ve uyarı kutuları.
---

# Yerleşim

Bilgi listesi bir ızgaradır (grid). Sütun sayısı kaynakta 1 ile 12 arasında belirlenir; her girdi ya da grup, span
değeri aksini söylemedikçe bunlardan birini kaplar. Girdiler bir formun alanları gibi gruplanır: aynı seçeneklerle
bölümler (section), fieldset'ler, grid'ler, sekmeler ve callout'lar içinde. Her grubu [Formlar](../forms/overview.md) anlatır.

<!-- go -->
| Grup | Ne çizer |
| --- | --- |
| `Section(heading, items...)` | Başlıklı bir kart. |
| `Fieldset(label, items...)` | Etiketli bir çerçeve. |
| `Grid(columns, items...)` | Çerçevesiz, yan yana öğeler. |
| `Tabs(Tab(label, items...), ...)` | Bir seferde biri gösterilen sekmeler. |
| `Callout(heading)` | Açıklaması, ikonu ve rengi olan bir bildirim. |

Bir grup `Columns(n)`, `Span(n)`, `SpanFull()`, `Description(text)`, `Icon(name)`, `Color(tone)`, `Badge(text)`,
`BadgeColor(tone)`, `Collapsible()`, `Collapsed()`, `Aside()`, `Compact()`, `VisibleWhen` ve `HiddenWhen` alır.
`Aside()` bir bölümü diğerlerinin yanında daha dar bir kart yapar.
<!-- /go -->
<!-- rust -->
| Grup | Ne çizer |
| --- | --- |
| `section(heading, items)` | Başlıklı bir kart. |
| `fieldset(label, items)` | Etiketli bir çerçeve. |
| `grid(columns, items)` | Çerçevesiz, yan yana öğeler. |
| `tabs([tab(label, items), ...])` | Bir seferde biri gösterilen sekmeler. |
| `callout(heading)` | Açıklaması, ikonu ve rengi olan bir bildirim. |

Bir grup `columns(n)`, `span(n)`, `span_full()`, `description(text)`, `icon(name)`, `color(tone)`, `badge(text)`,
`badge_color(tone)`, `collapsible()`, `collapsed()`, `aside()`, `compact()`, `visible_when` ve `hidden_when` alır.
`aside()` bir bölümü diğerlerinin yanında daha dar bir kart yapar.

Bir grup girdileri başka gruplarla karıştırıyorsa öğeleri, her birini bilgi listesinin bir öğesine çeviren
`infolist_items![...]` içine koyun:

```rust fragment
use larakit::{TextEntry, callout, infolist_items, section};

section(
    "Post",
    infolist_items![
        callout("Drafts are only seen in the panel")
            .icon("help")
            .color("warning")
            .visible_when("status", "draft"),
        TextEntry::make(Post::title),
    ],
)
```
<!-- /rust -->

Bir bölümü uygulamanızın bir bileşeni de çizebilir: [sütunda](../tables/columns/custom.md#kendi-hcreleriniz) olduğu gibi ona bir
bileşen ve props verin. Nasıl yapılacağını ve her bölümü, sekme satırını ve badge'i çizen `section`, `tabs` ve
`badge` parçalarını [Layout parçaları](../styling/layout-parts.md) gösterir.
