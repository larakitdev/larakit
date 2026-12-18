---
title: Tarihler ve saatler
description: Tarih, saat ya da ikisi için seçiciler.
---

# Tarihler ve saatler

Seçiciler bir takvim ya da saat gösterir ve input'unuzun okuyabilmesi için sabit bir biçimde metin gönderir.

<!-- go -->
| Fonksiyon | Gönderdiği | Notlar |
| --- | --- | --- |
| `DatePicker` | `2026-01-31` | Sütun bir `time.Time`, bir `date.Date` ya da metindir. |
| `DateTimePicker` | `2026-01-31T12:00:00Z` | Ziyaretçinin saat diliminde gösterilir, UTC olarak gönderilir. |
| `TimePicker` | `12:00`, saniyeyle `12:00:30` | |

`Seconds()` bir saatin saniyelerinin de seçilebilmesini sağlar. `Min` ve `Max`, seçilebilecek günleri ya da saatleri
değerle aynı biçimde sınırlar. Larakit bir `time.Time`'ı doğru biçimde kendisi yazar.
<!-- /go -->
<!-- rust -->
| Fonksiyon | Gönderdiği | Notlar |
| --- | --- | --- |
| `DatePicker` | `2026-01-31` | |
| `DateTimePicker` | `2026-01-31T12:00:00Z` | Ziyaretçinin saat diliminde gösterilir, UTC olarak gönderilir. |
| `TimePicker` | `12:00`, saniyeyle `12:00:30` | |

`seconds()` bir saatin saniyelerinin de seçilebilmesini sağlar. `min` ve `max`, seçilebilecek günleri ya da saatleri
değerle aynı biçimde sınırlar. Larakit bir `Timestamp` sütununun değerini doğru biçimde kendisi yazar: bir `DatePicker`
ya da `TimePicker` için UTC'deki gününü ya da saatini. Bir `computed` seçicinin closure'ı yukarıdaki biçimde metin verir.
<!-- /rust -->

```go fragment
larakit.DateTimePicker("published_at").Hint("Your time"),
larakit.DatePicker("starts_on").Min("2026-01-01"),
```

```rust fragment
DateTimePicker::make(Post::published_at).hint("Your time"),
DatePicker::make(Event::starts_on).min("2026-01-01"),
```
