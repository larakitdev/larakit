---
title: Larakit dokümantasyonu
description: Laravel için, projenizin dilinde tarif edilen yönetim panelleri.
---

# Larakit dokümantasyonu

Larakit bir Laravel uygulamasına bir yönetim paneli kazandırır. Tabloları, formları, aksiyonları ve panoları kodda
tarif edersiniz; sunucu bunları Inertia sayfaları olarak gönderir, uygulamanızın kendi React frontend'i de
`@larakit/react` paketiyle çizer.

Ne kuracağınızı görmek için [canlı demoyu](https://demo.larakit.com) deneyin.

## Başlarken

- [Tanıtım](getting-started/introduction.md): Larakit nedir, nasıl çalışır ve neye ihtiyaç duyar.
- [Kurulum](getting-started/installation.md): bir projeye tek komutla ya da elle bir panel ekleyin.
- [İlk ekranınız](getting-started/first-screen.md): arama, filtre, form, aksiyon ve panosu olan bir yazılar tablosu.
- [0.4'ten yükseltme](getting-started/upgrading.md): bir projeyi `npx larakit@latest upgrade` ile 0.5'e taşıyın.

## Panel

- [Yapılandırma](panel/configuration.md): ad, adres, erişim, logo, kullanıcı menüsü, bağlantılar ve bildirimler.
- [Giriş yapmak](panel/sign-in.md): panelin kendi giriş, şifre sıfırlama ve profil sayfaları ya da uygulamanızın giriş sistemi.
- [Navigasyon](panel/navigation.md): gruplar, ikonlar, badge'ler ve menünün sırası.
- [Frontend](panel/frontend.md): uygulamanın paneli nasıl çizdiği, Larakit'in eklediği dosyalar, Vite, SSR ve build'ler.
- [Layout parçaları](panel/parts.md): layout'un 24 parçası ve herhangi birini kendi bileşeninizle çizmek.
- [Üst çubuk ve render hook'lar](panel/hooks.md): üst çubuktaki bağlantılar ve aksiyonlar, 22 render hook.
- [Temalar ve layout](panel/themes-and-layout.md): renkler, fontlar, koyu mod, kendi CSS'iniz, menünün ve formların yeri.
- [Yerelleştirme](panel/localization.md): 64 dil, sağdan sola yazım ve kendi metinleriniz.
- [Multi-tenancy](panel/tenancy.md): her birinin kendi kayıtları ve rolleri olan ekipler ya da çalışma alanları arasında geçiş.
- [Sayfalar](panel/pages.md): menüde kendi sayfalarınız ve her kayıt için sayfalar.

## Kaynaklar

- [Kaynaklar](resources/overview.md): bir model için bir ekran ve neye izin verdiği.
- [Tablolar](resources/tables.md): sıralama, arama, sekmeler, gruplama, yeniden sıralama, CSV dışa ve içe aktarma, boş durumlar.
- [Sütunlar](resources/columns.md): her sütun türü, ikonlar, tabloda düzenleme, toplamlar ve biçimlendirme.
- [Filtreler](resources/filters.md): select'ler, tarihler, evet/hayır, ertelenmiş filtreler, düzenler ve kendi filtreleriniz.
- [Formlar](resources/forms.md): bölümler, sekmeler, grid'ler, uyarı kutuları, sihirbazlar ve sunucuda çalışan kurallar.
- [Alanlar](resources/fields.md): her alan türü ve seçenekleri.
- [Select'ler ve ilişkiler](resources/selects-and-relations.md): seçenekler, arama, many-to-many ve "yeni oluştur".
- [Dosya yüklemeleri](resources/uploads.md): dosyalar ve resimler, nerede tutuldukları ve ne kadar büyük olabilecekleri.
- [Aksiyonlar](resources/actions.md): tek kayıt, birçok kayıt ya da tablonun üstü için butonlar; modal'lar ve slide-over'lar.
- [Bilgi listeleri](resources/infolists.md): biçimlendirilmiş girdiler ve düzenlerle salt okunur kayıt görünümleri.
- [İlişki yöneticileri](resources/relation-managers.md): bir kaydın ilişkili kayıtları, kaydın kendi sayfasında.
- [Veri ekranları](resources/data-screens.md): bir modelden gelmeyen satırların tabloları.

## Daha fazlası

- [Panolar](dashboards.md): istatistikler, grafikler, listeler, widget filtreleri, tarih filtresi ve kendi widget'larınız.
- [İzinler](permissions.md): kim neyi görebilir ve değiştirebilir; kodda ya da veritabanındaki rollerle.
- [Plugin'ler](plugins.md): bir plugin ekleyin ya da sunucu kodu ve bir `ui` klasörüyle bir tane yapın.
- [Büyük tablolar](performance.md): bir milyon kayıtlık bir tabloyu hızlı tutun.
- [Güvenlik](security.md): Larakit'in sizin için yaptıkları ve size kalanlar.
- [Komut satırı](cli.md): her `npx larakit` komutu.
- [Protokol](../protocol/README.md): sunucunun plugin'ler ve yeni diller için gönderdiği Inertia sayfaları ve JSON.
