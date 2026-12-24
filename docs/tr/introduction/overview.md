---
title: Tanıtım
description: Larakit nedir, nasıl çalışır ve neye ihtiyaç duyar.
---

# Tanıtım

<!-- go -->
Larakit bir [Laravel Go](https://laravel.com/go) uygulamasına bir yönetim paneli kazandırır. Ekranlarını Go ile
tarif edersiniz: kayıtların bir tablosu, onları değiştiren bir form, üzerlerinde iş yapan butonlar ve bir pano.
Larakit bunları sayfalara çevirir, uygulamanızın kendi React frontend'i de çizer.
<!-- /go -->
<!-- rust -->
Larakit bir [Laravel Rust](https://laravel.com/rust) uygulamasına bir yönetim paneli kazandırır. Ekranlarını Rust
ile tarif edersiniz: kayıtların bir tablosu, onları değiştiren bir form, üzerlerinde iş yapan butonlar ve bir pano.
Larakit bunları sayfalara çevirir, uygulamanızın kendi React frontend'i de çizer.
<!-- /rust -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../images/dashboard-dark.png">
  <img alt="İstatistikler, bir çizgi grafik, çubuklar, sütunlar ve bir halka grafik içeren bir Larakit panosu" src="../../images/dashboard.png">
</picture>

Hiçbir şey kurmadan önce [canlı demoda](https://demo.larakit.com) deneyebilirsiniz.

> [!NOTE]
> Larakit beta aşamasında. 1.0'a kadar bir minor sürüm API'yi hâlâ değiştirebilir. Neyin değiştiğini
> [değişiklik günlüğü](../../CHANGELOG.md) anlatır.

## Nasıl çalışır

- **Ekranları kod tarif eder.** Bir ekran tek bir modeldir, örneğin `Post`. Panel dosyasında onun sütunlarını,
  filtrelerini, form alanlarını ve aksiyonlarını listelersiniz. Yazılacak şablon yoktur.
- **Sunucu Inertia sayfaları gönderir.** Her ekranın kendi adresi vardır, örneğin `/admin/posts` ya da
  `/admin/posts/7/edit`. Panel bu adrese bir [Inertia](https://inertiajs.com) sayfasıyla cevap verir: bir sayfa
  bileşeninin adı ve gösterilecek veri.
- **Onları frontend'iniz çizer.** Bileşenler `@larakit/core` ve `@larakit/react` npm paketlerindedir. Uygulamanızın
  Vite build'i onları React kodunun geri kalanıyla birlikte paketler; yani panel, uygulamanızın frontend'inin bir
  parçasıdır: Tailwind ayarlarınızı kullanır, kendi bileşenlerinizi kullanabilir ve diğer Inertia sayfalarınız gibi
  sunucuda render edilebilir (SSR). Bkz. [Frontend](../styling/frontend.md).
- **Kararı sunucu verir.** Her kural sunucuda, her istekte çalışır: kim girebilir, kim bir ekranı görebilir, hangi
  aksiyonları çalıştırabilir, bir form neyi kabul eder. Tarayıcı yalnızca sunucunun zaten reddedeceği şeyleri gizler.

Panel uygulamanıza diğer her <!-- go -->paket<!-- /go --><!-- rust -->service provider<!-- /rust --> gibi eklenir.
Route'larını `/admin` gibi kendi yolunun altına ekler; uygulamanızın veritabanını, modellerini, doğrulamasını,
oturumunu ve giriş sistemini kullanır.

## Kutudan neler çıkıyor

- **Tablolar:** arama, sıralama, filtreler, sayfalama, kullanıcıların gizleyebileceği sütunlar, toplu aksiyonlar,
  bir görüntüleme sayfası ve silme. Telefonda her kayıt bir karta dönüşür.
- **Formlar:** metin, sayı, aramalı select'ler, many-to-many, checkbox'lar, toggle'lar, tarihler, dosya ve resim
  yüklemeleri, bölümler, sekmeler ve grid'ler. Doğrulama kurallarınız sunucuda çalışır.
- **Aksiyonlar:** tek bir kayıt için, birçoğu için ya da tablonun üstünde; bir onay penceresiyle ya da kendilerine ait
  küçük bir formla.
- **Panolar:** istatistikler, grafikler, listeler ve bir tarih filtresi.
- **Bir üst çubuk:** global arama (⌘K ya da Ctrl+K), bir kullanıcı menüsü, bağlantılar ve bildirimler için bir zil.
- **Kendi giriş sayfaları:** şifre sıfırlama ve bir profil sayfasıyla; ya da uygulamanızın kendi giriş sistemi.
- **Temalar:** açık ve koyu mod, kendi renkleriniz ve CSS'iniz, yanda ya da üstte bir menü ve layout'un istediğiniz
  bir parçasını kendi bileşeninizle çizme imkânı.
- **İzinler:** kodda, adla ya da veritabanında tutulan roller olarak.
- **Plugin'ler:** sütun, alan, widget, sayfa ve tema ekleyen.
- **Güvenli varsayılanlar:** CSRF, frame içine alınmama, her cevapta güvenlik başlıkları; erişim kuralı olmayan bir
  panel başlamayı reddeder. Bkz. [Güvenlik](../advanced/security.md).

## Neye ihtiyaç duyar

<!-- go -->
| | Sürüm |
|---|---|
| Go | 1.27.4 ya da üstü (`net/http` içindeki bir çökmeyi düzeltir, GO-2026-6859) |
| Laravel Go | go.laravel.com v0.5 ve uygulamayı oluşturup çalıştıran `laravel` komutu |
| Node.js | 20.11 ya da üstü; `npx larakit` komutu ve uygulamanın Vite build'i için |
| Veritabanları | SQLite, PostgreSQL ve MySQL |
<!-- /go -->
<!-- rust -->
| | Sürüm |
|---|---|
| Rust | 1.99 ya da üstü |
| Laravel Rust | laravel-rust 0.5 ve uygulamayı oluşturup çalıştıran `laravel` komutu |
| Node.js | 20.11 ya da üstü; `npx larakit` komutu ve uygulamanın Vite build'i için |
| Veritabanları | SQLite, PostgreSQL ve MySQL |
<!-- /rust -->

Uygulamanın `laravel new` komutunun oluşturduğu React frontend'e ihtiyacı vardır: Inertia, React, Tailwind ve Vite.
Her Inertia uygulaması gibi, production'a çıkmadan önce frontend'ini `npm run build` ile build eder. Sunucu
server-side rendering'i açmadığınız sürece Node çalıştırmaz.

## Sırada ne var

Bunları sırayla okuyun. Her biri bir öncekinin bittiği yerden başlar:

1. [Kurulum](installation.md): bir uygulama oluşturun, panel ekleyin, çalıştırın ve giriş yapın.
2. [İlk kaynağınız](../guides/first-resource.md): formu, filtresi ve bir butonu olan bir blog yazıları tablosu.
3. [Kendi sayfanız](../guides/custom-page.md): kendi React bileşeninizin çizdiği, verisi sunucudan gelen bir sayfa.
4. [Bir pano](../guides/dashboard.md): ilk sayfada sayılar, bir grafik ve son yazılar.
5. [Roller](../guides/roles.md): Roller ekranında kimin neyi görüp değiştirebileceğine karar verin.

Bir proje, örneğin 0.4'ten 0.5'e, [Yükseltme rehberi](upgrading.md) ile yeni bir Larakit sürümüne geçer.
