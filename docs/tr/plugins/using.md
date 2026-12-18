---
title: Plugin kullanmak
description: Bir panele plugin ekleyin, getirdiklerini kullanın, onu güncelleyin ve denetleyin.
---

# Plugin kullanmak

Bir plugin, panele Larakit'te olmayan şeyleri getirir: puanı yıldız olarak gösteren bir sütun, renk seçen bir
alan, bir pano widget'ı, kendine ait bir sayfa, üst çubukta bir buton, bir render hook'ta bir bileşen, bir layout
parçasının kendi çizimi, bir görünüm ya da kendine ait istekler. Bu tür şeyleri uygulamalar arasında paylaşmak için
plugin kullanın. Tek bir uygulama için kendi [bileşenleriniz](../styling/layout-parts.md) yeterlidir.

## Bir plugin ekleyin

<!-- go -->
Bir plugin bir Go modülüdür. CLI ile, modül yolu, bir git URL'si ya da bilgisayarınızdaki bir klasörle ekleyin:

```bash
npx larakit plugin add github.com/larakitdev/larakit/plugins/stars
```
<!-- /go -->
<!-- rust -->
Bir plugin bir crate'tir. CLI ile, crates.io'daki adı, bir git URL'si ya da bilgisayarınızdaki bir klasörle ekleyin.
Stars, Larakit deposunun bir klasöründedir; bu yüzden git URL'si deponunki ve ardından klasördür:

```bash
npx larakit plugin add https://github.com/larakitdev/larakit/plugins/stars
```
<!-- /rust -->

Bu komut Larakit'in örnek plugin'i Stars'ı ekler ve:

<!-- go -->
1. onu `go get` ile indirir,
<!-- /go -->
<!-- rust -->
1. onu `cargo add` ile indirir,
<!-- /rust -->
2. `ui` klasörünü, yanında `larakit.json` ile birlikte `resources/js/larakit/plugins/stars` altına kopyalar,
3. onu `resources/js/app.tsx` içinde import eder ve `larakit({ plugins })`'a verir,
4. onu panele <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust --> içinde ekler ya da
   plugin sizden argüman bekliyorsa eklenecek satırı yazdırır,
5. uygulamada bir linter ve formatter varsa `resources/js/larakit/plugins`'i onların dışında tutar,
6. doctor'ı çalıştırır.

Bir adım başarısız olursa bütün değişiklikler geri alınır. `--force`, `resources/js/larakit/plugins/stars`'taki bu
plugin'in kopyası olmayan bir klasörün yerine geçer.

`app.tsx` içinde plugin'in `ui`'ı import edilir ve `larakit()`'e verilir:

```tsx
import stars from './larakit/plugins/stars';

larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });
```

Stars, widget'ının ve sayfasının gösterdiği ortalama puana ihtiyaç duyar; bu yüzden `plugin add` panel için satırı
yazdırır ve onu siz eklersiniz:

<!-- go -->
```go fragment
// admin/admin.go: import'lara "context" ve "github.com/larakitdev/larakit/plugins/stars";
// panelin içine:
Plugins: []*larakit.Plugin{
	stars.Plugin(func(ctx context.Context) (float64, error) { return 4.2, nil }),
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
// src/admin.rs, panelin üzerinde:
.plugin(larakit_stars::plugin(|| async { Ok(4.2) }))
```
<!-- /rust -->

Gerçek bir uygulama ortalamayı orada kendi veritabanından hesaplar.

### Getirdiklerini kullanın

Bazı şeyler panele kendiliğinden katılır: plugin'in widget'ları panoya, sayfaları menüye, üst çubuk butonları üst
çubuğa gider ve çizdiği parçalar Larakit'inkilerin yerine geçer. Sütunları ve alanları ise kendi ekranlarınızda,
plugin'in id'si ve bileşenin adıyla, `stars/stars` olarak kullanırsınız:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts, puanları yıldız olarak gösterilen yazıların listesidir.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Columns(
			larakit.Text("title", "Title"),
			larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5}),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{Resource, custom, text};
use serde_json::json;

use crate::models::Post;

/// Puanları yıldız olarak gösterilen yazıların listesi.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query).columns([
        text("title", "Title", |p: &Post| p.title.clone()),
        custom("stars/stars", "rating", "Rating", |p: &Post| p.rating).props(json!({ "max": 5 })),
    ])
}
```

Bir alan da bir formda aynı şekilde çalışır:

<!-- go -->
```go fragment
larakit.CustomField("stars/stars", "rating").Props(map[string]any{"max": 5}),
```
<!-- /go -->
<!-- rust -->
```rust fragment
CustomField::make("stars/stars", Post::rating).props(json!({ "max": 5 })),
```
<!-- /rust -->

Verdiğiniz ayarlar plugin'in bileşenine `props` olarak ulaşır: burada kaç yıldız olduğu.

Yeniden başlattıktan sonra, Vite dev server çalışırken, yazı listesi her puanı ★★★★☆ olarak gösterir; panoda bir
"Average rating" widget'ı, menüde `/admin/stars/ratings` adresinde bir "Ratings" sayfası, üst çubukta da onu açan
bir yıldız butonu olur. Satırı olmayan bir tablo ise metninin üstünde bir yıldız gösterir.

Bir plugin'in bileşenleri yalnızca o plugin'e sahip bir panelde çizilir. Sunucuda çalışan ama `larakit({ plugins })`'a
verilmemiş bir plugin, sayfasında bir not gösterir; tarayıcının konsolu da ne yapılacağını söyler.

### Bir plugin'i güncelleyin

```bash
npx larakit plugin update stars
```

Bu komut en yeni sürümü (ya da `--version`'ın belirttiğini) indirir, `ui`'ı değiştiği yerlerde yeniden kopyalar ve
eski ile yeni sürümü yazdırır. Id verilmezse `ui`'ı olan her plugin'i günceller. Elle değiştirdiğiniz bir kopya bir
uyarıyla korunur; `--force` yeni sürümü onun üzerine kopyalar.

`resources/js/larakit/plugins` içindeki kopya uygulamanızın bir parçasıdır: onu commit edin. Bir güncelleme kopyanın
yerine geçeceği için kopyayı değil plugin'in kendisini değiştirin.

### Plugin'leri kontrol edin

```bash
npx larakit doctor
```

`ui`'ı olan her plugin için doctor şunlardan birini söyler:

| Doctor'ın söylediği | Ne yapılmalı |
|---|---|
| The ui of the plugin is copied and imported. | Hiçbir şey |
| The plugin Stars has no copy of its ui at `resources/js/larakit/plugins/stars` | `npx larakit plugin update stars` |
| `…/stars/larakit.json` is not the plugin Stars's | `npx larakit plugin update stars --force` |
| The copy of the plugin Stars's ui at `…` is version 0.0.9, the plugin is 0.1.0 | `npx larakit plugin update stars` |
| No file in resources/js imports `./larakit/plugins/stars` | `app.tsx` içinde import edin ve `larakit({ plugins })`'a verin |

Doctor, kopyalanan `larakit.json`'daki sürümü plugin'inkiyle karşılaştırır. Elle değiştirilmiş bir kopyayı ya da
yeni bir sürüm olmadan değiştirilmiş bir `ui`'ı göremez.
