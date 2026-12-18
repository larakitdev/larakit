---
title: Slider ve tek kullanımlık kod
description: Bir ray üzerinde bir sayı ya da aralık ve karakter başına bir kutuda bir kod.
---

# Slider ve tek kullanımlık kod

Slider bir ray üzerinde bir sayı seçer; aralık seçeneğiyle de iki sayı, yani bir aralık seçer. Tek kullanımlık kod,
`482913` gibi, her karakteri ayrı bir kutuda olan bir koddur.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Range()` | `[low, high]` listesi olarak iki sayı seçer. |
| `Min(v)`, `Max(v)`, `Step(v)` | Rayın uçları ve sayılar arasındaki adım. |
| `Marks()` | Ray boyunca işaretler gösterir. |
| `Tone(tone)` | Rayın rengi; 12 tondan biri. |
| `Length(n)` | Tek kullanımlık kodun kaç kutusu olduğu, 2 ile 12 arası. |
| `Numeric()` | Tek kullanımlık kodda yalnızca rakam kabul eder. |
| `SubmitOnCompletion()` | Tek kullanımlık kodun bütün kutuları dolar dolmaz formu gönderir. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `range()` | `[low, high]` listesi olarak iki sayı seçer. |
| `min(v)`, `max(v)`, `step(v)` | Rayın uçları ve sayılar arasındaki adım. |
| `marks()` | Ray boyunca işaretler gösterir. |
| `tone(tone)` | Rayın rengi; 12 tondan biri. |
| `length(n)` | Tek kullanımlık kodun kaç kutusu olduğu, 2 ile 12 arası. |
| `numeric()` | Tek kullanımlık kodda yalnızca rakam kabul eder. |
| `submit_on_completion()` | Tek kullanımlık kodun bütün kutuları dolar dolmaz formu gönderir. |
<!-- /rust -->

```go fragment
larakit.Slider("rating").Min(0).Max(5).Step(1).Marks().Tone("warning"),
larakit.OneTimeCode("code").Length(6).Numeric().SubmitOnCompletion(),
```

```rust fragment
Slider::make(Post::rating)
    .min(0)
    .max(5)
    .step(1)
    .marks()
    .tone("warning"),
OneTimeCode::keyed("code")
    .length(6)
    .numeric()
    .submit_on_completion(),
```
