---
title: Kendi sayfanız
description: Kendi React bileşeninizin çizdiği, verisi ve bir butonu sunucu kodunuzdan gelen bir panel sayfası ekleyin.
---

# Kendi sayfanız

Bazı sayfalar bir tablo ya da form değildir. Bunlar için sayfayı uygulamanızın bir React bileşeni çizer; sunucu
kodunuz da ona verisini ve çalıştırabileceği çağrıları verir. Menüyü, başlığı ve etrafındaki mesajları yine Larakit
çizer.

Bu rehberde bloga bir "Authors" sayfası eklersiniz: her yazar, kaç taslağı ve kaç yayımlanmış yazısı olduğuyla
birlikte, ve bir yazarın bütün taslaklarını yayımlayan bir buton. Rehber [İlk kaynağınız](first-resource.md)
sayfasının bittiği yerden başlar: `posts` tablosu, `Post` modeli ve Posts ekranı. `laravel dev` çalışmaya devam
etsin.

## 1. Sayfayı oluşturun

Şunu çalıştırın:

```bash
npx larakit make page Authors
```

<!-- go -->
**Görmeniz gereken:**

```text
┌   LARAKIT   Make  page Authors
│
✓  Created admin/pages/authors.go (go page "authors") and resources/js/larakit/components/pages/Authors.tsx.
✓  Next ─────────────────────────────────────────────────────╮
│  Listed it in admin/discovered.go.                         │
╰────────────────────────────────────────────────────────────╯
```

Komut iki dosya yazdı ve `pages.Authors()`'ı, sayfalarını panelin `Pages` alanında tuttuğu `admin/discovered.go`
içinde listeledi (bkz. [larakit discover](../cli/discover.md)):

- `admin/pages/authors.go`, sunucu kısmı: sayfanın adı, menüdeki yeri, yüklediği veri ve çalıştırabileceği çağrılar.
- `resources/js/larakit/components/pages/Authors.tsx`, sayfanın gövdesini çizen bileşen.
<!-- /go -->
<!-- rust -->
**Görmeniz gereken:**

```text
┌   LARAKIT   Make  page Authors
│
✓  Created src/admin/pages/authors.rs (rust page "authors") and resources/js/larakit/components/pages/Authors.tsx.
✓  Next ─────────────────────────────────────────────────────╮
│  Listed it in src/admin/discovered.rs.                     │
╰────────────────────────────────────────────────────────────╯
```

Komut iki dosya yazdı ve `.page(pages::authors::page())` satırını, panelin `.discovered()` ile eklediği
`src/admin/discovered.rs` içinde listeledi (bkz. [larakit discover](../cli/discover.md)):

- `src/admin/pages/authors.rs`, sunucu kısmı: sayfanın adı, menüdeki yeri, yüklediği veri ve çalıştırabileceği
  çağrılar.
- `resources/js/larakit/components/pages/Authors.tsx`, sayfanın gövdesini çizen bileşen.
<!-- /rust -->

Paneli açın. **Görmeniz gereken:** menüde "Authors". `/admin/authors` adresini açar: "Authors" başlığı, "Hello from
the server" yazısı, yüklendiği zaman ve bir "Say hello" butonu. Buton sunucuda bir çağrı çalıştırır ve mesajını,
"Hello from Authors!", sağ üstte gösterir.

Bu başlangıç sayfasıdır. Sonraki iki adım onu yazarlar sayfası yapar.

## 2. Sunucu kısmı

Sunucu dosyasını bununla değiştirin. Yükleme fonksiyonu her kullanıcıyı okur ve yazılarını sayar. Çağrısı, bileşenin
id'sini gönderdiği yazarın taslaklarını yayımlar.

<!-- go -->
```go
// admin/pages/authors.go
package pages

import (
	"context"
	"fmt"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"

	"app/models"
)

// PublishDrafts is what the component sends with run("publish", { user_id }).
type PublishDrafts struct {
	UserID int64 `json:"user_id"`
}

func (in *PublishDrafts) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.UserID, rule.Required))
}

// Authors lists the people who write posts, with how many drafts and published posts each has.
// resources/js/larakit/components/pages/Authors.tsx draws it.
func Authors() *larakit.Page {
	return larakit.NewPage("authors", "Authors").
		Icon("users").
		Description("Who writes the posts.").
		Component("pages/Authors").
		Load(func(ctx context.Context) (map[string]any, error) {
			users, err := model.Query[models.User]().OrderBy("name").Get(ctx)
			if err != nil {
				return nil, err
			}
			authors := make([]map[string]any, 0, len(users))
			for _, u := range users {
				drafts, err := model.Query[models.Post]().WhereEq("user_id", u.ID).WhereEq("status", "draft").Count(ctx)
				if err != nil {
					return nil, err
				}
				published, err := model.Query[models.Post]().WhereEq("user_id", u.ID).WhereEq("status", "published").Count(ctx)
				if err != nil {
					return nil, err
				}
				authors = append(authors, map[string]any{"id": u.ID, "name": u.Name, "drafts": drafts, "published": published})
			}
			return map[string]any{"authors": authors}, nil
		}).
		Calls(larakit.Call("publish", "Publish drafts", func(ctx context.Context, in PublishDrafts) (string, error) {
			drafts, err := model.Query[models.Post]().WhereEq("user_id", in.UserID).WhereEq("status", "draft").Get(ctx)
			if err != nil {
				return "", err
			}
			now := time.Now()
			for i := range drafts {
				drafts[i].Status, drafts[i].PublishedAt = "published", &now
				if err := model.Save(ctx, &drafts[i]); err != nil {
					return "", err
				}
			}
			return fmt.Sprintf("Drafts published: %d.", len(drafts)), nil
		}))
}
```

- `NewPage("authors", "Authors")` sayfanın, `/admin/authors` adresinde kullanılan adı ve menüdeki etiketidir. `Icon`
  ve `Description` menü ikonunu ve başlığın altındaki satırı ayarlar.
- `Component("pages/Authors")` bileşeni adlandırır: `.tsx` olmadan, `resources/js/larakit/components` içindeki yolu.
- `Load`, sayfa her açıldığında çalışır. Döndürdüğü map, bileşenin `data` olarak aldığı şeydir.
- `Calls`, bileşenin çalıştırabileceklerini listeler. `larakit.Call`, bileşenin gönderdiğini `PublishDrafts` içine
  çözer, kurallarıyla kontrol eder, fonksiyonu çalıştırır ve döndürdüğü metni bir mesaj olarak gösterir.
<!-- /go -->
<!-- rust -->
```rust
// src/admin/pages/authors.rs
use larakit::Page;
use larakit::action::Action;
use laravel::model::update;
use laravel::time::Timestamp;
use serde_json::json;

use crate::models::{Post, User};

/// What the component sends with run("publish", { user_id }).
#[laravel::input]
#[validate(anyone)]
pub struct PublishDrafts {
    #[validate(required)]
    pub user_id: u64,
}

/// Lists the people who write posts, with how many drafts and published posts each has.
/// resources/js/larakit/components/pages/Authors.tsx draws it.
pub fn page() -> Page {
    Page::new("authors", "Authors")
        .icon("users")
        .description("Who writes the posts.")
        .component("pages/Authors")
        .load(|| async {
            let mut authors = Vec::new();
            for user in User::query().order_by(User::name.asc()).get().await? {
                let posts = || Post::query().filter(Post::user_id.eq(user.id));
                let drafts = posts().filter(Post::status.eq("draft")).count().await?;
                let published = posts().filter(Post::status.eq("published")).count().await?;
                authors.push(json!({
                    "id": user.id,
                    "name": user.name,
                    "drafts": drafts,
                    "published": published,
                }));
            }
            Ok(json!({ "authors": authors }))
        })
        .calls([Action::call("publish", "Publish drafts", |input: PublishDrafts| async move {
            let drafts = Post::query()
                .filter(Post::user_id.eq(input.user_id))
                .filter(Post::status.eq("draft"))
                .get()
                .await?;
            let count = drafts.len();
            for mut post in drafts {
                update!(post {
                    status: "published".to_string(),
                    published_at: Some(Timestamp::now()),
                })
                .await?;
            }
            Ok(format!("Drafts published: {count}."))
        })])
}
```

- `Page::new("authors", "Authors")` sayfanın, `/admin/authors` adresinde kullanılan adı ve menüdeki etiketidir.
  `.icon(...)` ve `.description(...)` menü ikonunu ve başlığın altındaki satırı ayarlar.
- `.component("pages/Authors")` bileşeni adlandırır: `.tsx` olmadan, `resources/js/larakit/components` içindeki yolu.
- `.load(...)`, sayfa her açıldığında çalışır. Döndürdüğü JSON, bileşenin `data` olarak aldığı şeydir.
- `.calls([...])`, bileşenin çalıştırabileceklerini listeler. `Action::call`, bileşenin gönderdiğini `PublishDrafts`
  içine çözer, kurallarıyla kontrol eder, closure'ı çalıştırır ve döndürdüğü metni bir mesaj olarak gösterir.
<!-- /rust -->

Henüz görülecek yeni bir şey yok: bileşen hâlâ, sunucunun artık göndermediği başlangıç verisini okuyor. Bir sonraki
adım onu değiştirir.

## 3. Bileşen

`resources/js/larakit/components/pages/Authors.tsx` dosyasını bununla değiştirin:

```tsx
// resources/js/larakit/components/pages/Authors.tsx
import { useState } from 'react';
import type { PageProps } from '@larakit/react';

/** What the page's load function answers. */
type Data = { authors: { id: number; name: string; drafts: number; published: number }[] };

/** The authors, each with their posts. Larakit draws the menu and the heading, this draws the rest. */
export default function Authors({ data, run }: PageProps<Data>) {
    const [busy, setBusy] = useState<number | null>(null);
    const publish = async (id: number) => {
        setBusy(id);
        // Runs the "publish" call on the server, shows its message and loads the data again.
        await run('publish', { user_id: id });
        setBusy(null);
    };
    return (
        <ul className="surface divide-y rounded-(--lk-radius) border">
            {data.authors.map((author) => (
                <li key={author.id} className="flex items-center justify-between gap-4 p-4">
                    <span className="font-medium">{author.name}</span>
                    <span className="muted ml-auto text-sm">
                        {author.published} published, {author.drafts} drafts
                    </span>
                    <button
                        type="button"
                        className="btn"
                        disabled={author.drafts === 0 || busy === author.id}
                        onClick={() => publish(author.id)}
                    >
                        Publish drafts
                    </button>
                </li>
            ))}
        </ul>
    );
}
```

Bileşen Larakit'ten iki şey alır. `data`, yükleme fonksiyonunun döndürdüğüdür. `run(name, input)` sunucuda bir
çağrı çalıştırır, döndürdüğü mesajı gösterir ve sayfanın verisini yeniden yükler; böylece sayılar hemen değişir.
`surface`, `muted` ve `btn` sınıfları Larakit'in temasından gelir; böylece sayfa, açık ve koyu modda panelin geri
kalanı gibi görünür.

**Görmeniz gereken:** `/admin/authors` adresinde "Authors" başlığı ve altında "Who writes the posts.", ve her
kullanıcı için bir satır: adı, "1 published, 2 drafts" ve bir "Publish drafts" butonu. Menü ikonu artık iki
kişidir. Posts ekranında bir taslak yazın, geri gelin ve kendi satırınızda "Publish drafts" butonuna basın. Sağ üstte
"Drafts published: 1." mesajı çıkar ve satır "0 drafts" olur. Taslağı olmayan bir yazarda buton soluk ve pasiftir.

`laravel dev` çalışırken Vite, bileşeni kaydettiğiniz anda sayfayı günceller. Bileşenin dosyası yoksa sayfa onu
adlandıran kırmızı bir kutu gösterir; `npx larakit doctor` da bunu söyler.

## Ne nerede çalışır

- Sayfanın ne göstereceğine ve ne olabileceğine sunucu karar verir. `run` yalnızca sunucu dosyasının listelediği
  çağrıları çalıştırabilir ve sunucu her birinin girdisini kurallarıyla kontrol eder.
- Sayfayı kimin açabileceği ve her çağrıyı kimin çalıştırabileceği, diğerleri gibi birer izindir:
  `page.authors` ve `page.authors.action.publish`. [Roller](roles.md) rehberi bunları bir role verir.
- Veri sayfayla birlikte gelir; böylece sunucuda render edilen bir panel bileşeninizi orada da çizer.

[Kendi sayfalarınız](../configuration/custom-pages.md), kendi sayfanızın yapabileceği her şeyi anlatır: başlığın
yanındaki butonlar, girdi istemeyen çağrılar ve plugin sayfaları.

## Sırada ne var

- [Bir pano](dashboard.md): ilk sayfada yazı sayıları, bir grafik ve son yazılar.
- [Roller](roles.md): bir editörün bu sayfayı görmeden yazı yazmasını sağlayın.
