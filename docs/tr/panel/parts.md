---
title: Layout parçaları
description: Panel layout'unun 24 parçası, her birinin aldığı props'lar ve bir parçanın kendi React bileşeninizle nasıl çizileceği.
---

# Layout parçaları

Panel 24 parçadan oluşur: marka, menü, üst çubuk, tablo, form, butonlar, diyaloglar vb. Bunlardan herhangi birini
kendi `.tsx` bileşeninizle çizebilir, Larakit'in çizimini sarmalayabilir ya da tamamen değiştirebilirsiniz.
[Temalar ve CSS](themes-and-layout.md) yetmediğinde bunu kullanın.

## Bir parçayı iki adımda değiştirin

Parçayı yayımlayın:

```bash
npx larakit ui publish brand
```

Bu komut `resources/js/larakit/components/parts/Brand.tsx` dosyasını yazar:

```tsx
import type { BrandProps } from '@larakit/react';

/** Menünün üstündeki logo ve ad, uygulama tarafından çizilir. props.Default, aynı props'larla Larakit'in kendi çizimidir. */
export default function Brand(props: BrandProps) {
    return <props.Default {...props} />;
}
```

ve parçayı paneldeki bu bileşene verir: <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust -->.
Siz değiştirene kadar bileşen Larakit'in kendi markasını (`props.Default`) çizer. Sonra onu değiştirin, örneğin bir
logo ve panelin adıyla:

```tsx
import type { BrandProps } from '@larakit/react';

export default function Brand(props: BrandProps) {
    return (
        <a href={props.href} title={props.rail ? props.name : undefined} className="flex items-center gap-2">
            <img src="/images/logo.svg" alt="" className="size-7" />
            {!props.rail && <span className="truncate font-semibold">{props.name}</span>}
        </a>
    );
}
```

Dev sunucusu çalışırken Vite onu yeniden yükler: menü logonuzu hemen gösterir. Yan menü yalnızca ikonlarına
daraltıldığında `rail` true olur ve sadece resim sığar.

`npx larakit ui list` parçaları listeler. `ui publish` birden fazla parça (`npx larakit ui publish table toast`) ya da
`--all` alır; `--dir` ile `resources/js/larakit/components` içinde başka bir klasör, `--force` ile de mevcut dosyanın
üzerine yazma seçilir.

## Bir parçayı bir bileşene verin

<!-- go -->
`ui publish`, parçayı panelin `Parts` alanına ekler. Her girdi bir parça ve bir bileşendir; bileşen
`resources/js/larakit/components` içindeki yoluyla, `.tsx` olmadan adlandırılır:
<!-- /go -->
<!-- rust -->
`ui publish`, panele `.part(name, component)` ekler. Bileşen `resources/js/larakit/components` içindeki yoluyla,
`.tsx` olmadan adlandırılır:
<!-- /rust -->

```go
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Admin",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Auth:   larakit.Auth[models.User](),
		// Bu parçaları uygulamanın kendi bileşenleri çizer: resources/js/larakit/components/<name>.tsx.
		Parts: map[string]string{
			"brand": "parts/Brand",
			"empty": "parts/Empty",
			"error": "parts/Error",
		},
	}
}
```

```rust
// src/admin.rs
use larakit::Panel;

use crate::models::User;

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        // Bu parçaları uygulamanın kendi bileşenleri çizer: resources/js/larakit/components/<name>.tsx.
        .part("brand", "parts/Brand")
        .part("empty", "parts/Empty")
        .part("error", "parts/Error")
}
```

Bilinmeyen bir parça, uygulamayı başlarken durdurur. `larakit:doctor` (ve `npx larakit doctor`) her bileşen dosyasının
yerinde olduğunu denetler.

### app.tsx içinde

Bir bileşen, bir parçaya `resources/js/app.tsx` içinde de verilebilir. Bu, parçayı uygulamanın her panelinde çizer ve
sunucuda hiçbir değişiklik gerektirmez:

```tsx
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';
import Empty from './larakit/components/parts/Empty';

larakit({
    components: import.meta.glob('./larakit/components/**/*.tsx'),
    parts: { empty: Empty },
});

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
});
```

Burada verilen bir bileşeni `app.tsx` import eder; bu yüzden tarayıcının yüklediği ilk bundle'ın parçasıdır.

## Bir parçanın bileşeni ne alır

Her parçanın bileşeni, Larakit'in kendi çiziminin props'larını ve bunlara ek olarak üç prop alır:

| Prop | Nedir |
|---|---|
| `Default` | Larakit'in parçayı çizimi (ya da sizinkinin altındaki katman, bkz. [Bir parçayı kim çizer](#bir-paray-kim-izer)). `<props.Default {...props} />` onu aynı props'larla çizer |
| `data` | `cell`, `field` ve `section` için: öğenin sunucudan gelen kendi props'ları. Diğer parçalarda boştur |
| `partKey` | Parçanın sayfadaki anahtarı; aynı zamanda `data-key` attribute'u |

Her parçanın `@larakit/react` içinde kendi adını taşıyan bir props tipi vardır: `BrandProps`, `TableProps` vb.
`LayoutPartProps` her parça adını kendi tipine eşler.

### Bütün parçalar

| Parça | Ne çizer | Props tipi | Props |
|---|---|---|---|
| `brand` | Menünün üstünde panelin adı ya da logosu | `BrandProps` | `name`, `logo?`, `href`, `rail?` |
| `nav` | Ekranların ve sayfaların menüsü | `NavProps` | `items`: `{name, label, href, current, icon?, group?}[]` |
| `topbar` | Sayfanın üstündeki çubuk | `TopbarProps` | `title`, `user?`: `{name, email?}` |
| `tenantSwitcher` | Panelde [tenancy](tenancy.md) varken markanın altındaki tenant seçimi | `TenantSwitcherProps` | `tenants`, `active?`, `choose(tenant)`, `rail?` |
| `header` | Bir ekranın başlığı ve butonları | `HeaderProps` | `title`, `actions` |
| `breadcrumb` | Başlığının üstünde, sayfanın nerede olduğu. Son öğe sayfanın kendisidir | `BreadcrumbProps` | `items`: `{label, href?}[]` |
| `table` | Bir ekranın listesindeki tablo | `TableProps` | `columns`, `rows`, `sort?`, `sortBy(column)`, `Cell`, `Actions` |
| `cell` | Bir tablonun her hücresi | `CellProps` | `value`, `row`, `column`; `data` sütunun props'larıdır |
| `badge` | Durum ya da sayı gibi her küçük renkli etiket | `BadgeProps` | `color?`, `children` |
| `empty` | Satırı olmayan bir tablonun gösterdiği | `EmptyProps` | `text` |
| `pagination` | Tablonun altındaki sayfa bağlantıları | `PaginationProps` | `page`, `lastPage`, `total`, `from`, `to`, `go(page)` |
| `filters` | Tablonun üstündeki filtreler | `FiltersProps` | `filters`, `values`, `set(filter, value)`, `Filter` |
| `form` | Bir kaydın formu, her alan kendi layout'unda | `FormProps` | `fields`, `mode`, `values`, `errors`, `children`, `Field` |
| `field` | Bir formun her alanı: input'un çevresindeki etiket, yardım metni ve hata | `FieldProps` | `field`, `id`, `path`, `error?`, `required?`, `disabled?`, `children` (input); `data` alanın props'larıdır |
| `button` | Larakit'in çizdiği her buton | `ButtonProps` | Bir `<button>`'ın attribute'ları; `tone?`: `primary`, `plain` ya da `danger`; butonun `color?`, `variant?`, `size?`, `icon?` ve `iconOnly?` değerleri; ve hangi buton olduğunu söyleyen `data-lk`, örneğin `save` ya da `new` |
| `section` | Bir formun kart olarak çizilen bölümü, fieldset'i ya da adımı | `SectionProps` | `heading?`, `description?`, `place`, `children`; `data` grubun props'larıdır |
| `tabs` | Bir sekme satırı: listenin sekmeleri ve formun sekmeleri | `TabsProps` | `tabs`: `{name, label, badge?, color?, wrong?}[]`, `active`, `select(name)`, `children?` |
| `modal` | Her diyalog: bir kaydın formu, bir aksiyonun sorusu | `ModalProps` | `title`, `width`, `close()`, `footer?`, `children` |
| `dashboard` | Panonun widget'ları | `DashboardProps` | `widgets`, `Widget` |
| `widget` | Tek bir widget, gösterdiğinin çevresinde | `WidgetProps` | `widget`, `children` |
| `stat` | Bir istatistik widget'ının tek bir sayısı | `StatProps` | `stat`, `href?` |
| `toast` | Bir kayıttan ya da aksiyondan sonraki mesaj | `ToastProps` | `type`: `success` ya da `danger`, `message`, `close()` |
| `loading` | Bir parça sunucuyu beklerken görünen | `LoadingProps` | `kind`: `page`, `table`, `form` ya da `widget` |
| `error` | Menünün içinde, yasak (403), bulunamayan (404) ya da hata veren (500) bir sayfanın gövdesi | `ErrorProps` | `status`, `title`, `message`, `home`, `retry?` |

Birkaç not:

- `table` çizilmiş bir tablo değil satırları alır; böylece bileşeniniz onları istediği gibi çizebilir. `Cell` bir
  hücreyi Larakit'in çizdiği gibi çizer (`cell` parçası ve bir sütunun kendi bileşeni dahil), `Actions` da bir
  satırın butonlarını.
- `tabs` yalnızca formun sekmelerinde `children` alır: açık sekmenin alanları. Bir listenin sekmeleri altlarındaki
  tabloyu filtreler ve `badge` sekmenin sayısıdır. `wrong`, içinde hata olan form sekmesini işaretler.
- `field`, input'un çevresindeki çerçevedir. Bir alanın kendi bileşeni yalnızca içerideki input'u değiştirir.
- `section` yalnızca kart gruplarını çizer. Grid'ler, callout'lar ve wizard'lar Larakit'te kalır, sekmeler `tabs`
  üzerinden geçer.
- Bir 403, 404 gibi görünür; böylece kimse açamayacağı hangi sayfaların var olduğunu öğrenemez. `retry` yalnızca
  sayfa hata verdiğinde gelir.
- `brand` ve `error` yalnızca uygulamanıza aittir: bir plugin bunları değiştiremez.

## Örnekler

### Larakit'in çizimini sarmalayın

Çoğu parça, Larakit'in çiziminin çevresine biraz şey eklemekle yetinir. Metnin üstünde bir resimle boş bir tablo:

```tsx
import type { EmptyProps } from '@larakit/react';

export default function Empty(props: EmptyProps) {
    return (
        <div className="grid justify-items-center gap-2 py-6">
            <img src="/images/empty.svg" alt="" className="size-16 opacity-60" />
            <props.Default {...props} />
        </div>
    );
}
```

### Kendiniz çizin

Kart olarak çizilmiş, her satır için bir kart olan bir tablo. `Cell` ve `Actions`, her hücreyi ve satırın
butonlarını ekranın tanımladığı gibi korur:

```tsx
import type { TableProps } from '@larakit/react';

export default function Table({ columns, rows, Cell, Actions }: TableProps) {
    return (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((row) => (
                <article key={row.id} className="surface border p-4">
                    {columns.map((column) => (
                        <div key={column.key}>
                            <span className="muted text-xs">{column.label}</span>
                            <Cell column={column} row={row} />
                        </div>
                    ))}
                    <Actions row={row} />
                </article>
            ))}
        </div>
    );
}
```

### Hata sayfası

`error` parçası, hata veren bir sayfanın gövdesini çizer; menü çevresinde kalır:

```tsx
import type { ErrorProps } from '@larakit/react';

export default function Error({ status, title, message, home, retry }: ErrorProps) {
    return (
        <div className="mx-auto max-w-md py-16 text-center">
            <p className="text-5xl font-bold">{status}</p>
            <h1 className="mt-2 text-xl font-semibold">{title}</h1>
            <p className="muted mt-2">{message}</p>
            <p className="mt-6 flex justify-center gap-3">
                {retry && <button type="button" className="btn" onClick={retry}>Try again</button>}
                <a className="btn" href={home}>Back to the dashboard</a>
            </p>
        </div>
    );
}
```

### Bir toast

```tsx
import type { ToastProps } from '@larakit/react';

export default function Toast({ type, message, close }: ToastProps) {
    return (
        <div role="status" className={type === 'danger' ? 'tone-danger border p-3' : 'tone-success border p-3'}>
            {message}
            <button type="button" className="ml-3 underline" onClick={close}>Close</button>
        </div>
    );
}
```

## Kendine ait bir sütun, alan ya da bölüm

Tek bir sütunun, alanın, form grubunun ya da aksiyonun kendi bileşeni olabilir; bu bileşen o öğe için parçanın bütün
katmanlarının yerine geçer. Bileşeni <!-- go -->`Component(...)`<!-- /go --><!-- rust -->`.component(...)`<!-- /rust -->
ile verin, ayarlarını da <!-- go -->`Props(...)`<!-- /go --><!-- rust -->`.props(...)`<!-- /rust --> ile gönderin;
bileşen bunları `data` olarak alır:

```go
// admin/posts.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Posts, yazılar ekranıdır. Başlık sütununu resources/js/larakit/components/posts/Title.tsx çizer.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Columns(
			larakit.Text("title", "Title").Component("posts/Title").Props(map[string]any{"max": 40}),
			larakit.Text("status", "Status"),
		)
}
```

```rust
// src/admin/posts.rs
use larakit::{Resource, text};
use serde_json::json;

use crate::models::Post;

/// Yazılar ekranı. Başlık sütununu resources/js/larakit/components/posts/Title.tsx çizer.
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query).columns([
        text("title", "Title", |p: &Post| p.title.clone())
            .component("posts/Title")
            .props(json!({ "max": 40 })),
        text("status", "Status", |p: &Post| p.status.clone()),
    ])
}
```

`resources/js/larakit/components/posts/Title.tsx`:

```tsx
import type { ColumnCellProps } from '@larakit/react';

type Props = ColumnCellProps<{ max: number }, string>;

/** `max` karaktere kısaltılmış bir başlık; üzerine gelince başlığın tamamı. */
export default function Title({ value, data }: Props) {
    const title = value ?? '';
    const short = title.length > data.max ? title.slice(0, data.max) + '…' : title;
    return <span title={title}>{short}</span>;
}
```

| Öğe | Props tipi | Bileşenin çizdiği |
|---|---|---|
| Sütun | `ColumnCellProps` | Hücre: `value`, `row`, `column` |
| Alan | `FieldInputProps` | Yalnızca input: `value`, `set(value)`, `field`, `id`, `invalid`, … Etiketi, yardım metnini ve hatayı Larakit çizer |
| Form grubu | `SectionProps` | Grup: `heading?`, `description?`, `place`, `children` |
| Aksiyon | `ActionButtonProps` | Bir satır aksiyonunun butonu: `action`, `row`, `run()` |

Kendi bileşeni olmasa da bir sütun, alan ve grup props'larını yine gönderir: `cell`, `field` ve `section` parçaları
bunları `data` olarak alır.

## Bir parçayı kim çizer

Bir parçanın birden fazla katmanı olabilir. Üstten başlayarak:

1. bir öğenin kendi bileşeni (bir sütunun, alanın, grubun ya da aksiyonun); o öğe için diğerlerinin hepsinin yerine
   geçer,
2. panelin <!-- go -->`Parts`<!-- /go --><!-- rust -->`.part(...)`<!-- /rust --> ayarı,
3. `app.tsx` içindeki `larakit({ parts })`,
4. parçayı değiştiren [plugin'ler](../plugins.md#bir-paray-deitirin); `larakit({ plugins })` içinde sonra gelen,
   önce gelenin üstündedir.

Her katmanın `Default`'u kendi altındaki katmanı, en alttaki Larakit'inkine kadar çizer; böylece her katman
diğerlerini sarmalayabilir. Bir plugin'in bileşeni hata verirse altındaki katman çizilir.
