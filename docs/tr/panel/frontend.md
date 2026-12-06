---
title: Frontend
description: Panelin tarayıcıda nasıl çizildiği, Larakit'in uygulamanıza eklediği dosyalar, Vite ile geliştirme, sunucu tarafında render ve production için build.
---

# Frontend

Panelin ekranları sunucu kodunuzda tanımlanır, onları uygulamanızın kendi Vite + React frontend'i çizer. Bu sayfa iki
yarının nasıl buluştuğunu, Larakit'in frontend'inize hangi dosyaları eklediğini, geliştirmede ve production'da ne
yapmanız gerektiğini anlatır.

## Bir sayfa tarayıcıya nasıl ulaşır

1. Tarayıcı panelin bir adresini açar, örneğin `/admin/posts`.
2. Sunucu bir [Inertia](https://inertiajs.com) sayfasıyla cevap verir: bir sayfa bileşeninin adı, örneğin
   `larakit/Resource/Index`, ve onun props'ları (ekranın sütunları, satırları, filtreleri vb.).
3. Uygulamanızın Inertia frontend'i bu bileşeni `resources/js/pages/larakit/` içinde bulur ve npm paketleri
   `@larakit/core` ile `@larakit/react` yardımıyla çizer.

Sayfalar arasında gezinmek, bir tabloyu sıralamak ya da bir formu kaydetmek birer Inertia ziyaretidir: sayfa tam bir
yeniden yükleme olmadan değişir. Panel, uygulamanızın frontend bundle'ının bir parçasıdır ve diğer Inertia sayfaları
gibi uygulamanızın Vite'ı tarafından build edilir.

Yani panel içeren bir uygulama, her Inertia uygulaması gibi Node'a ve bir Vite build'ine ihtiyaç duyar. Yeni bir
Laravel uygulamasında ikisi de zaten vardır.

## Install neler ekler

`npx larakit install` sunucu tarafını ve aşağıdaki frontend dosyalarını ekler. Bir dosyayı güvenle değiştiremezse
hiçbir şeye dokunmadan durur ve elle yapılacakları listeler.

| Dosya | Ne değişir |
|---|---|
| `package.json` | Sunucu tarafıyla aynı sürümde `@larakit/core` ve `@larakit/react`. Inertia, React ve Tailwind yalnızca eksikse |
| `resources/js/pages/larakit/*` | Sunucunun adını verdiği sekiz ince sayfa |
| `resources/js/app.tsx` | `createInertiaApp`'ten önce `larakit({ components })` |
| `resources/css/app.css` | Larakit'in stilleri ve Tailwind için bir `@source` satırı |

### Sayfalar

Her sayfa, `@larakit/react` içindeki bir sayfayı yeniden dışa aktaran tek bir satırdır. Örneğin
`resources/js/pages/larakit/Resource/Index.tsx`:

```tsx
export { ResourceIndex as default } from '@larakit/react/pages';
```

| Dosya | Çizdiği |
|---|---|
| `larakit/Dashboard.tsx` | Pano |
| `larakit/Resource/Index.tsx` | Bir ekran: listesi, formları ve kayıt sayfaları |
| `larakit/Page.tsx` | [Kendi sayfanız](pages.md) ya da bir plugin'in sayfası |
| `larakit/Profile.tsx` | Profil sayfası |
| `larakit/Error.tsx` | Menünün içinde, yasak, bulunamayan ya da hata veren bir sayfa |
| `larakit/Auth/Login.tsx` | Giriş sayfası |
| `larakit/Auth/ForgotPassword.tsx` | Parola sıfırlama bağlantısını gönderen sayfa |
| `larakit/Auth/ResetPassword.tsx` | Yeni parolanın belirlendiği sayfa |

Bunları olduğu gibi bırakın. Panelin bir bölümünün görünüşünü değiştirmek için o parçayı değiştirin:
[Layout parçaları](parts.md) sayfasına bakın.

### app.tsx

Install, `resources/js/app.tsx` dosyasına bir import ve tek bir çağrı ekler. Yeni bir uygulamada dosya şöyle olur:

<!-- go -->
```tsx
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';

// Panelin ekranlarının Component("...") ile adını verdiği kendi bileşenleri: Vite onları buradan bulur.
larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
});
```
<!-- /go -->
<!-- rust -->
```tsx
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';

// Panelin ekranlarının .component("...") ile adını verdiği kendi bileşenleri: Vite onları buradan bulur.
larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
});
```
<!-- /rust -->

`larakit()` üç şey alır, hepsi isteğe bağlıdır:

| Anahtar | Nedir |
|---|---|
| `components` | `resources/js/larakit/components/` içindeki kendi bileşenleriniz. Bir ekran bunlardan birini oradaki yoluyla, `.tsx` olmadan anar: `orders/Status`, `resources/js/larakit/components/orders/Status.tsx` demektir. [Layout parçaları](parts.md#kendine-ait-bir-stun-alan-ya-da-blm) sayfasına bakın |
| `parts` | Her paneldeki [layout parçaları](parts.md#apptsx-iinde) için bileşenleriniz |
| `plugins` | Her [plugin](../plugins.md)'in `ui`'ı, örneğin `plugins: [stars()]`. `npx larakit plugin add` bunları ekler |

Glob `app.tsx` içinde (ya da uygulamanızın başka bir dosyasında) kalmalıdır: Vite dosyaları, glob'un yazıldığı
dosyaya göre bulur.

### app.css

Install, Larakit'in stillerini Tailwind'in arkasına koyar ve Tailwind'e `@larakit/react`'in kullandığı class'ları
okumasını söyler; Tailwind, söylenmedikçe `node_modules`'u atlar. Biri `@import 'tailwindcss'` satırından, diğeri son
`@source` satırından sonra olmak üzere iki satır ekler ve dosyanın geri kalanını olduğu gibi bırakır. Yeni bir
uygulamanın `resources/css/app.css` dosyası artık şöyle başlar:

```css
@import 'tailwindcss';
@import '@larakit/react/theme.css';

@source '../js';
@source '../../node_modules/@larakit/react/src';
```

Panel için kendi stilleriniz de burada, Larakit'inkilerden sonra import edilir:
[Temalar ve layout](themes-and-layout.md#kendi-cssiniz) sayfasına bakın.

## Geliştirme

Uygulamanızı her zamanki gibi, yanında Vite dev sunucusuyla çalıştırın. Yeni bir uygulamada:

```bash
npm run dev
```

Paneli `/admin` adresinde açın. Panelin kodunu Vite sunar; bu yüzden `resources/js/larakit/components/` içindeki bir
bileşende, kopyalanmış bir plugin `ui`'ında ya da CSS'inizde yaptığınız değişiklik hemen görünür (hot module
replacement): sayfa yeniden yüklenmez, formdaki veriler kaybolmaz. Sunucu kodundaki bir değişiklik ise, her zamanki
gibi sunucunun yeniden başlatılmasını gerektirir.

## Sunucu tarafında render

Panel, Inertia'nın sunucu tarafında render (SSR) özelliğiyle çalışır. Uygulamanızın diğer sayfalarında olduğu gibi
açın:

```bash
INERTIA_SSR=true
```

satırını `.env` dosyasına ekleyin ve SSR sunucusunu framework'ünüzün Inertia kurulumunun anlattığı şekilde
çalıştırın. Böylece panelin sayfaları, panonun widget'ları ve plugin sayfaları sunucunun gönderdiği HTML'in içinde
gelir ve tarayıcıda React onları devralır.

Kendi bileşenleriniz ve plugin'leriniz sunucuda ve tarayıcıda aynı şeyi çizmelidir. `window`, `document` ya da
`localStorage`'a yalnızca bir effect içinde dokunun, asla bir modül yüklenirken değil.

`larakit()` bileşenlerinizi hemen yüklemeye başlar; böylece sunucu render'ı Larakit'in varsayılanlarını değil,
sizinkileri çizer. Kendi SSR giriş dosyanız, ilk sayfadan önce `@larakit/react`'ten gelen `await larakitReady()` ile
onları bekleyebilir.

## Production için build

Frontend'i her deploy'un bir parçası olarak build edin:

```bash
npm run build
```

Bu komut bundle'ı, panel de içinde olmak üzere `public/build` dizinine yazar. Onu sunucuyla birlikte deploy edin ki
ikisi aynı sürümde olsun.

### Sürümler

`@larakit/core` ve `@larakit/react`, sunucu tarafıyla aynı sürümde olmalıdır. Sunucu kendi sürümünü <!-- go -->`larakit.Version()`<!-- /go --><!-- rust -->`larakit::version()`<!-- /rust --> ile
bildirir; `npx larakit install`'ın başlangıç panosu bunu gösterir.

`npx larakit doctor` bunları karşılaştırır. Farklıysalar her birinin hangi sürümünü bulduğunu söyler ve ikisini aynı
sürüme taşıyan `npx larakit@latest upgrade` komutunu çalıştırmanızı ister. Ayrıca sekiz sayfanın var olduğunu ve `app.tsx`'in `larakit(` çağırdığını denetler,
ardından uygulamanızın kendi doctor'ını çalıştırır.

```bash
npx larakit doctor
```

`npx larakit upgrade` sunucu tarafını ve npm paketlerini birlikte yeni bir sürüme taşır.

## Sıkıştırma

Sıkıştırma Larakit'in işi değildir: gönderdiğini sıkıştırmaz. Production'da gzip ya da brotli'yi uygulamanın önünde,
reverse proxy'de ya da framework'ün sıkıştırma middleware'i varsa framework'te açın. Bu; panelin sayfalarını, JSON'unu
ve `public/build` içindeki Vite bundle'ını kapsar.

nginx ile:

```nginx
gzip on;
gzip_types text/css application/javascript application/json image/svg+xml;
```

Caddy ile:

```text
encode zstd gzip
```
