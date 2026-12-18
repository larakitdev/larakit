---
title: Özetler
description: Tablonun alt satırında bir toplam, bir ortalama, en küçük ya da en büyük değer veya bir sayım.
---

# Özetler

Bir özet (summary), tablonun alt kısmında bir toplam, bir ortalama, en küçük ya da en büyük değeri veya bir sayım
gösterir. Yalnızca görünen sayfayı değil, tablonun arama, sekme ve filtreleriyle bulduğu her kaydı sayar. Bir özetin
biçimleri bir sütununkilerle aynıdır.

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
| Özet | Ne gösterir |
| --- | --- |
| `Sum()` | Değerlerin toplamını. |
| `Avg()` | Ortalamalarını. |
| `Min()`, `Max()` | En küçük ve en büyük değeri. |
| `Count()` | Kaç kaydın değeri olduğunu. |
| `.Label(text)`, `.HiddenLabel()` | Sonuçtan önceki metni ya da metin olmamasını. |
| `.Money(currency)`, `.Cents()`, `.Number(decimals)`, `.Prefix(text)`, `.Suffix(text)` | Biçimini, bir sütundaki gibi. |

Toplam ya da ortalama, sayı tutan bir sütun gerektirir.
<!-- /go -->
<!-- rust -->
| Özet | Ne gösterir |
| --- | --- |
| `Summary::sum()` | Değerlerin toplamını. |
| `Summary::avg()` | Ortalamalarını. |
| `Summary::min()`, `Summary::max()` | En küçük ve en büyük değeri. |
| `Summary::count()` | Kaç kaydın değeri olduğunu. |
| `.label(text)`, `.hidden_label()` | Sonuçtan önceki metni ya da metin olmamasını. |
| `.money(currency)`, `.cents()`, `.number(decimals)`, `.prefix(text)`, `.suffix(text)` | Biçimini, bir sütundaki gibi. |

Özeti veritabanı hesaplar; bu yüzden sütunun anahtarı `total` gibi modelin bir sütunu olmalıdır; panel bunu
başlarken denetler.
<!-- /rust -->
