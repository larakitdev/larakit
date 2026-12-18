---
title: Larakit dokümantasyonu
description: Laravel için, projenizin dilinde tarif edilen yönetim panelleri.
---

# Larakit dokümantasyonu

Larakit bir Laravel uygulamasına bir yönetim paneli kazandırır. Tabloları, formları, aksiyonları ve panoları kodda
tarif edersiniz; sunucu bunları Inertia sayfaları olarak gönderir, uygulamanızın kendi React frontend'i de
`@larakit/react` paketiyle çizer.

Ne kuracağınızı görmek için [canlı demoyu](https://demo.larakit.com) deneyin.

## Giriş

- [Tanıtım](introduction/overview.md): Larakit nedir, nasıl çalışır ve neye ihtiyaç duyar.
- [Kurulum](introduction/installation.md): bir uygulama oluşturun, tek komutla panel ekleyin, çalıştırın ve giriş yapın.
  - [Install'un yazdıkları](introduction/what-install-writes.md): komutun eklediği panel ve frontend dosyaları.
  - [Elle kurulum](introduction/manual-installation.md): komutun değiştiremediği bir proje için her adımı.
- [Yükseltme rehberi](introduction/upgrading.md): bir projeyi `npx larakit@latest upgrade` ile yeni bir sürüme taşıyın.

## Rehberler

- [İlk kaynağınız](guides/first-resource.md): yazılar tablosu ve modeli, ardından formu, araması, filtresi ve bir butonu olan bir ekran.
- [Kendi sayfanız](guides/custom-page.md): kendi React bileşeninizin çizdiği, verisi sunucudan gelen bir sayfa.
- [Bir pano](guides/dashboard.md): `npx larakit make widget` ile yazı sayıları, bir grafik ve son yazılar.
- [Roller](guides/roles.md): rolleri açın, Roller ekranında bir rol oluşturun ve birine verin.

## Kaynaklar

- [Genel bakış](resources/overview.md): bir model için bir ekran; adları, ikonu, kuralları ve her ayarı.
- [Kayıtları listeleme](resources/listing-records.md): ekranın eriştiği kayıtlar ve bir satırın neyi açtığı.
- [Kayıt oluşturma](resources/creating-records.md): yeni kayıtlar için form ve Delete butonu.
- [Kayıtları düzenleme](resources/editing-records.md): formların açıldığı yer, aynı kaydı düzenleyen iki kişi ve sona eren oturumlar.
- [Kayıtları görüntüleme](resources/viewing-records.md): her kayıt için salt okunur bir sayfa.
- [Bir kaynağın kendi sayfaları](resources/pages.md): sayfalarını kendi bileşeninizle çizin ve her kayıt için sayfalar.
- [İlişki yöneticileri](resources/relation-managers.md): bir kaydın ilişkili kayıtları, kaydın kendi sayfasında.
- [Genel arama](resources/global-search.md): panelin üstündeki arama kutusu.

## Tablolar

- [Genel bakış](tables/overview.md): sayfalar, sekmeler, gizlenebilen sütunlar, satır butonları, görünüm ve her ayar.
- [Sıralama ve arama](tables/sorting-and-searching.md): sıralama, arama ve tablonun adresi.
- [Sütunlar](tables/columns/overview.md): her sütun türü, anahtarı ve değeri, başlarken yapılan denetimler.
  - [Metin](tables/columns/text.md): biçimler, değerin çevresindeki metin, ikonlar ve hizalama.
  - [Badge](tables/columns/badge.md): her değer için bir renk ve bir etiket.
  - [Resim](tables/columns/image.md): resimler ve avatarlar.
  - [Düzenlenebilir](tables/columns/editable.md): tablodaki switch'ler, select'ler ve metin kutuları.
  - [Özel](tables/columns/custom.md): kendi hücreleriniz ve plugin'lerden gelen sütunlar.
- [Filtreler](tables/filters/overview.md): varsayılanlar, filtrelerin nerede göründüğü ve adresleri.
  - [Filtre türleri](tables/filters/kinds.md): select'ler, tarihler, evet/hayır, toggle'lar ve kendi filtreleriniz.
- [Özetler](tables/summaries.md): bir sütunun altında toplamlar, ortalamalar ve sayımlar.
- [Gruplama ve yeniden sıralama](tables/grouping.md): başlıkların altındaki satırlar ve insanların sürükleyerek sıraladığı satırlar.
- [İçe ve dışa aktarma](tables/import-export.md): bir tablodan dışarı ve içeri CSV dosyaları.

## Formlar

- [Genel bakış](forms/overview.md): bir form, girdisi ve sunucudaki kuralları.
- [Alanlar](forms/fields/overview.md): her alan türü ve her alanın seçenekleri.
  - [Metin girişi](forms/fields/text-input.md): metin, sayılar, e-postalar, renkler ve şifreler.
  - [Textarea ve editörler](forms/fields/textarea-and-editors.md): uzun metin, zengin metin, Markdown ve kod.
  - [Checkbox'lar ve radio'lar](forms/fields/checkboxes-and-radios.md): checkbox'lar, toggle'lar, radio'lar ve checkbox listeleri.
  - [Etiketler ve anahtar-değer çiftleri](forms/fields/tags-and-key-value.md): kelime listeleri ve değerleriyle anahtarlar.
  - [Repeater](forms/fields/repeater.md): kendi alanları olan bir öğe listesi.
  - [Slider ve tek kullanımlık kod](forms/fields/slider-and-code.md): bir ray üzerinde bir sayı ve kutularda bir kod.
  - [Tarihler ve saatler](forms/fields/dates.md): tarih, saat ve tarih-saat seçicileri.
  - [Gizli ve özel alanlar](forms/fields/hidden-and-custom.md): gizli değerler ve bir plugin'in alanları.
- [Select'ler ve ilişkiler](forms/selects/overview.md): seçimler, seçenekler ve onları kimin aldığı.
  - [İlişkiler](forms/selects/relations.md): belongs-to, many-to-many ve "yeni oluştur".
  - [Kendi aramanız](forms/selects/search.md): bir select'in seçenekleri, kendi arama kodunuzdan.
- [Dosya yüklemeleri](forms/file-uploads.md): dosyalar ve resimler, nerede tutuldukları ve ne kadar büyük olabilecekleri.
- [Düzen](forms/layout.md): bölümler, sekmeler, grid'ler, uyarı kutuları ve sihirbazlar.
- [Koşullu alanlar](forms/conditional-fields.md): diğer alanlara, formlara ve kişilere göre değişen alanlar.
- [Doğrulama](forms/validation.md): her alanın altında sunucunun hataları.

## Bilgi listeleri

- [Genel bakış](infolists/overview.md): salt okunur kayıt görünümleri ve bir bilgi listesinin her ayarı.
- [Girdiler](infolists/entries.md): her girdi türü ve değerlerin nasıl biçimlendirildiği.
- [Yerleşim](infolists/layout.md): bir bilgi listesinin grid'i, bölümleri ve sekmeleri.

## Aksiyonlar

- [Genel bakış](actions/overview.md): tek kayıt için butonlar, onları kimin çalıştırabileceği ve Delete.
- [Modal'lar ve formlar](actions/modals.md): sorular, modal'lar, slide-over'lar ve dosyalı formlar.
- [Toplu aksiyonlar](actions/bulk-actions.md): işaretlenen kayıtlar için aksiyonlar.
- [Başlık aksiyonları](actions/header-actions.md): tablonun üstündeki butonlar.

## Widget'lar

- [Genel bakış](widgets/overview.md): ilk pano, widget türleri ve seçenekleri.
- [İstatistikler](widgets/stats.md): bir sıra sayı.
- [Grafikler](widgets/charts.md): çubuklar, çizgiler ve dilimler.
- [Listeler](widgets/lists.md): panoda bir modelin kayıtları.
- [Filtreler](widgets/filters.md): widget filtreleri ve tarih filtresi.
- [Kendi widget'ınız](widgets/custom.md): kendi bileşeninizin çizdiği widget'lar ve panolar.

## Yapılandırma

- [Panel](configuration/panel.md): ad, adres, erişim, her ayar ve başlarken yapılan denetimler.
  - [Kullanıcı menüsü, bağlantılar ve bildirimler](configuration/user-menu.md): üst çubuğun kullanıcı menüsü, bağlantıları, logosu ve zili.
- [Giriş yapmak](configuration/sign-in.md): panelin kendi giriş, şifre sıfırlama ve profil sayfaları ya da uygulamanızın giriş sistemi.
- [Navigasyon](configuration/navigation.md): gruplar, ikonlar, badge'ler ve menünün sırası.
- [Sayfalar](configuration/pages.md): menüde widget ve butonlarıyla kendi sayfalarınız.
  - [Bir sayfada form](configuration/page-forms.md): ayarlar gibi formu olan bir sayfa.
  - [Kendi sayfalarınız](configuration/custom-pages.md): kendi React bileşeninizin çizdiği bir sayfa ve plugin sayfaları.
- [Yerelleştirme](configuration/localization.md): 64 dil, sağdan sola yazım ve kendi metinleriniz.
- [Multi-tenancy](configuration/tenancy.md): her birinin kendi kayıtları ve rolleri olan ekipler ya da çalışma alanları arasında geçiş.

## Kullanıcılar

- [İzinler](users/permissions.md): kim girebilir, koddaki kurallar ve ada göre izinler.
- [Roller](users/roles.md): veritabanındaki roller, Roles ekranı ve rol vermek.
- [Rol önizlemesi](users/role-preview.md): paneli bir rolün gördüğü gibi görün.

## Stil

- [Temalar ve layout](styling/themes-and-layout.md): renkler, fontlar, koyu mod, kendi CSS'iniz, menünün ve formların yeri.
- [Layout parçaları](styling/layout-parts.md): layout'un 24 parçası ve herhangi birini kendi bileşeninizle çizmek.
- [Üst çubuk ve render hook'lar](styling/render-hooks.md): üst çubuktaki bağlantılar ve aksiyonlar, 22 render hook.
- [Frontend](styling/frontend.md): uygulamanın paneli nasıl çizdiği, Larakit'in eklediği dosyalar ve Vite.

## İleri düzey

- [Veri ekranları](advanced/data-screens.md): bir modelden gelmeyen satırların tabloları.
- [Büyük tablolar](advanced/large-tables.md): bir milyon kayıtlık bir tabloyu hızlı tutun.
- [Güvenlik](advanced/security.md): Larakit'in sizin için yaptıkları ve size kalanlar.
- [Protokol](../protocol/README.md): sunucunun plugin'ler ve yeni diller için gönderdiği Inertia sayfaları ve JSON.

## Plugin'ler

- [Plugin kullanmak](plugins/using.md): bir plugin ekleyin, getirdiklerini kullanın, güncelleyin ve denetleyin.
- [Plugin yapmak](plugins/making.md): plugin nedir; manifest, testler ve yayımlama.
  - [Tarayıcı tarafı](plugins/browser-part.md): `ui` klasörü ve çizdikleri.
  - [Sunucu tarafı](plugins/server-part.md): sunucu kodundan widget'lar, sayfalar, görünümler ve route'lar.

## Komut satırı

- [Genel bakış](cli/overview.md): her `npx larakit` komutu bir bakışta.
- [install](cli/install.md): bir projeye panel ekleyin.
- [upgrade](cli/upgrade.md): bir projeyi yeni bir sürüme taşıyın.
- [roles](cli/roles.md): veritabanında roller ya da kodda izinler.
- [make](cli/make.md): başlangıç kaynakları, sayfaları, widget'ları ve kullanıcıları.
- [discover](cli/discover.md): panel klasörlerindeki kaynakları, sayfaları ve widget'ları kendisi bulur.
- [Proje araçları](cli/tools.md): doctor, lang, theme, ui, hooks ve skills.
- [plugin](cli/plugin.md): plugin'leri ekleyin, güncelleyin, başlatın ve denetleyin.

## Yayına alma

- [Yayına alma](deployment/overview.md): production build'leri, sürümler, sunucu tarafında render ve sıkıştırma.
