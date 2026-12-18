---
title: Resim sütunları
description: Her satırda bir resim, boyutu ve avatarlar için yuvarlak biçim.
---

# Resim sütunları

Bir resim 40 piksel yüksekliğindedir. Bir boyut (size) 1000 piksele kadar başka bir yükseklik belirler; yuvarlak
(round) bir resim ise bir dairedir ve avatarlara uyar.

```go fragment
larakit.ImageColumn("photo").Size(64).Round()
```

```rust fragment
ImageColumn::make(Product::photo).size(64).round()
```

Değer resmin adresidir. Bir formla yüklenen dosyalar için bkz. [Dosya yüklemeleri](../../forms/file-uploads.md).
