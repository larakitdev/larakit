---
title: Slider and one-time code
description: A number or a range on a track, and a code in one box per character.
---

# Slider and one-time code

A slider picks a number on a track, or two numbers, a range, with the range option. A one-time code is a code such as
`482913`, in one box per character.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Range()` | Picks two numbers, as a list `[low, high]`. |
| `Min(v)`, `Max(v)`, `Step(v)` | The ends of the track, and the step between numbers. |
| `Marks()` | Shows marks along the track. |
| `Tone(tone)` | The color of the track, one of the 12 tones. |
| `Length(n)` | How many boxes a one-time code has, from 2 to 12. |
| `Numeric()` | Takes only digits in a one-time code. |
| `SubmitOnCompletion()` | Sends the form as soon as every box of a one-time code is filled. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `range()` | Picks two numbers, as a list `[low, high]`. |
| `min(v)`, `max(v)`, `step(v)` | The ends of the track, and the step between numbers. |
| `marks()` | Shows marks along the track. |
| `tone(tone)` | The color of the track, one of the 12 tones. |
| `length(n)` | How many boxes a one-time code has, from 2 to 12. |
| `numeric()` | Takes only digits in a one-time code. |
| `submit_on_completion()` | Sends the form as soon as every box of a one-time code is filled. |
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
