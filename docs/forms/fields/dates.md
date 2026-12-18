---
title: Dates and times
description: Pickers for a date, a time or both.
---

# Dates and times

The pickers show a calendar or a clock and send text in a fixed form, so your input can read it.

<!-- go -->
| Function | Sends | Notes |
| --- | --- | --- |
| `DatePicker` | `2026-01-31` | The column is a `time.Time`, a `date.Date` or text. |
| `DateTimePicker` | `2026-01-31T12:00:00Z` | Shown in the visitor's time zone, sent in UTC. |
| `TimePicker` | `12:00`, or `12:00:30` with seconds | |

`Seconds()` lets people choose the seconds of a time. `Min` and `Max` limit the days or times people can choose, in
the same form as the value. Larakit writes a `time.Time` in the right form by itself.
<!-- /go -->
<!-- rust -->
| Function | Sends | Notes |
| --- | --- | --- |
| `DatePicker` | `2026-01-31` | |
| `DateTimePicker` | `2026-01-31T12:00:00Z` | Shown in the visitor's time zone, sent in UTC. |
| `TimePicker` | `12:00`, or `12:00:30` with seconds | |

`seconds()` lets people choose the seconds of a time. `min` and `max` limit the days or times people can choose, in
the same form as the value. Larakit writes the value of a `Timestamp` column in the right form by itself: its day or
time in UTC for a `DatePicker` or a `TimePicker`. The closure of a `computed` picker gives text in the form above.
<!-- /rust -->

```go fragment
larakit.DateTimePicker("published_at").Hint("Your time"),
larakit.DatePicker("starts_on").Min("2026-01-01"),
```

```rust fragment
DateTimePicker::make(Post::published_at).hint("Your time"),
DatePicker::make(Event::starts_on).min("2026-01-01"),
```
