---
title: Yayına alma
description: Frontend'i production için build edin, sürümleri bir arada tutun, sunucuda render edin ve sıkıştırın.
---

# Yayına alma

Her yayında frontend'i build edin; gerektiğinde sunucu tarafında render'ı ve sıkıştırmayı açın.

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

Sayfa en baştan ziyaretçinin aydınlık ya da karanlık modundadır. Sunucu, seçimini çerezinden bilir (bkz.
[Karanlık mod](../styling/themes-and-layout.md#karanlk-mod)); sistemini izleyen bir ziyaretçi ise modunu tarayıcıdan
alır. `npx larakit theme publish`'in 0.6.0'dan önce yazdığı bir tema dosyasında yalnızca script'ler çalıştıktan sonraki
karanlık token'lar vardır, bu yüzden sayfaları aydınlık başlar: yeniden publish edin ya da yeni bir dosyanın
seçicilerini kopyalayın.

`larakit()` bileşenlerinizi hemen yüklemeye başlar; böylece sunucu render'ı Larakit'in varsayılanlarını değil,
sizinkileri çizer. Kendi SSR giriş dosyanız, ilk sayfadan önce `@larakit/react`'ten gelen `await larakitReady()` ile
onları bekleyebilir.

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
