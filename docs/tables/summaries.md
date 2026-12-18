---
title: Summaries
description: A sum, an average, the smallest or largest value, or a count in the table's footer.
---

# Summaries

A summary shows a sum, an average, the smallest or largest value, or a count in the table's footer. It counts every
record the table finds, with its search, tab and filters, not only the page in sight. A summary has the same formats
as a column.

```go fragment
larakit.TextColumn("total").Money("EUR").Cents().Summarize(
	larakit.Sum().Label("Revenue").Money("EUR").Cents(),
	larakit.Avg().Label("Average").Money("EUR").Cents(),
)
```

```rust fragment
TextColumn::make(Order::total).money("EUR").cents()
    .summarize([
        Summary::sum().label("Revenue").money("EUR").cents(),
        Summary::avg().label("Average").money("EUR").cents(),
    ])
```

<!-- go -->
| Summary | Shows |
| --- | --- |
| `Sum()` | The sum of the values. |
| `Avg()` | Their average. |
| `Min()`, `Max()` | The smallest and the largest value. |
| `Count()` | How many records have a value. |
| `.Label(text)`, `.HiddenLabel()` | The text before the result, or none. |
| `.Money(currency)`, `.Cents()`, `.Number(decimals)`, `.Prefix(text)`, `.Suffix(text)` | Its format, as on a column. |

A sum or average needs a column that holds numbers.
<!-- /go -->
<!-- rust -->
| Summary | Shows |
| --- | --- |
| `Summary::sum()` | The sum of the values. |
| `Summary::avg()` | Their average. |
| `Summary::min()`, `Summary::max()` | The smallest and the largest value. |
| `Summary::count()` | How many records have a value. |
| `.label(text)`, `.hidden_label()` | The text before the result, or none. |
| `.money(currency)`, `.cents()`, `.number(decimals)`, `.prefix(text)`, `.suffix(text)` | Its format, as on a column. |

The database counts a summary, so the column's key must be the model's column, such as `total`; the panel checks
this when it starts.
<!-- /rust -->
