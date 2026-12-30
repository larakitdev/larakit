---
title: Kullanıcı menüsü, bağlantılar ve bildirimler
description: Kullanıcı menüsü, üst çubuktaki bağlantılar, logo ve bildirim zili.
---

# Kullanıcı menüsü, bağlantılar ve bildirimler

Panelin üst çubuğu, logonun yanında kullanıcı menüsünü, bağlantılarınızı ve bildirim zilini tutar.

## Kullanıcı menüsü

<!-- go -->
`User` paneli kimin kullandığını söyler. Bu ayarla üst çubukta kişinin adı, altında bir satır ve bir resim olan bir
menü bulunur. Bu ayar yoksa ya da nil döndürürse kullanıcı menüsü olmaz.
<!-- /go -->
<!-- rust -->
`.user(...)` paneli kimin kullandığını söyler. Bu ayarla üst çubukta kişinin adı, altında bir satır ve bir resim olan
bir menü bulunur. Bu ayar yoksa ya da `None` döndürürse kullanıcı menüsü olmaz.
<!-- /rust -->
Panelin kendi giriş sayfası kullanılıyorsa menü bu ayar olmadan da kullanıcının adı ve e-postasıyla gelir.

<!-- go -->
| `Visitor` alanı | Nedir |
|---|---|
| `Name` | Kişinin adı |
| `Detail` | Adın altında bir satır, örneğin bir e-posta adresi |
| `Avatar` | Bir resmin adresi. Yoksa baş harfler gösterilir |
<!-- /go -->
<!-- rust -->
| `Visitor` alanı | Nedir |
|---|---|
| `name` | Kişinin adı |
| `detail` | Adın altında bir satır, örneğin bir e-posta adresi |
| `avatar` | Bir resmin adresi. Yoksa baş harfler gösterilir |
<!-- /rust -->

Kullanıcı menüsüne eklediğiniz satırlar birer [bağlantıdır](#balantlar). Giriş özelliğinin eklediği "Profile" ile
"Log out" arasında yer alırlar.

## Bağlantılar

Bağlantılar üst çubuktaki butonlardır. Her birinin bir etiketi ve bir adresi vardır: bu sitede `/admin/posts` ya da `/`
gibi bir yol veya `https://` ile başlayan bir adres. Etiketi olmayan, başka türde bir adresi olan ya da bilinmeyen bir
ikon kullanan bağlantı uygulamayı durdurur.

<!-- go -->
| `Link` alanı | Ne yapar |
|---|---|
| `Label` | Metin. Zorunlu |
| `Href` | Nereye gittiği. Zorunlu |
| `Icon` | Bir [yerleşik ikon](navigation.md#yerleik-ikonlar) ya da kendi ikonlarınızdan biri |
| `IconOnly` | Yalnızca ikonu gösterir, etiket tooltip olur |
| `Post` | Adresi açmak yerine CSRF token'ıyla bir POST gönderir. Bu durumda `Href` bu sitede bir yol olmalıdır |
| `Color`, `Variant`, `Size` | Butonun görünüşü. [Üst çubuk ve render hook'lar](../styling/render-hooks.md#st-ubuk-balantlar) sayfasına bakın |
| `Badge`, `BadgeColor` | Butonun üzerinde küçük bir badge |
| `Allow` | Bağlantıyı kimin gördüğü. Varsayılan olarak paneldeki herkes |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `Link::new(label, href)` | Metin ve nereye gittiği. İkisi de zorunlu |
| `.icon(name)` | Bir [yerleşik ikon](navigation.md#yerleik-ikonlar) ya da kendi ikonlarınızdan biri |
| `.icon_only()` | Yalnızca ikonu gösterir, etiket tooltip olur |
| `.post()` | Adresi açmak yerine CSRF token'ıyla bir POST gönderir. Bu durumda adres bu sitede bir yol olmalıdır |
| `.color(...)`, `.variant(...)`, `.size(...)` | Butonun görünüşü. [Üst çubuk ve render hook'lar](../styling/render-hooks.md#st-ubuk-balantlar) sayfasına bakın |
| `.badge(text)`, `.badge_color(...)` | Butonun üzerinde küçük bir badge |
| `.allow(...)` | Bağlantıyı kimin gördüğü. Varsayılan olarak paneldeki herkes |
<!-- /rust -->

Bir bağlantıdaki kural onu yalnızca gizler. Bağlantının gösterdiği sayfa kendi denetimini kendisi yapmalıdır.

## Logo

Logo yoksa panel menünün en üstünde adını gösterir. Logo oraya bunun yerine bir resim koyar; karanlık olanı karanlık
modda kullanılır. Her biri sizin sitenizde `/` ile başlayan bir yoldur, örneğin uygulamanızın `public` klasöründeki
bir dosya; başka bir sitenin adresi uygulamayı durdurur. Menü ikonlara daraltıldığında bunun yerine adın ilk harfi
görünür.

Tarayıcı sekmesindeki resim uygulamanızındır: panelin sayfalarının içinde çizildiği root view'daki bir
`<link rel="icon">`.

## Bildirimler

Üst çubuktaki zil okunmamış bildirimlerin sayısını gösterir ve tıklandığında onları listeler. Bildirimleri
uygulamanız tutar; Larakit onları ister ve hangilerinin okunduğunu size bildirir.

<!-- go -->
| Alan | Ne yapar |
|---|---|
| `List` | Ziyaretçinin bildirimleri, en yenisi önce. En fazla 100'ü gösterilir. Zorunlu |
| `Read` | Ziyaretçinin bildirimlerini okundu olarak işaretler: `ids` içindekileri ya da `all` true ise hepsini. Zorunlu |
| `Unread` | `ids` içindekileri yeniden okunmadı olarak işaretler. Verilmezse zil bunu yapamaz |
| `Delete` | Ziyaretçinin bildirimlerini kalıcı olarak siler: `ids` içindekileri ya da `all` true ise hepsini. Verilmezse zilde bunun düğmeleri olmaz |
| `Poll` | Yenilerini bu sıklıkla arar. Verilmezse yalnızca panelin bir sayfası açıldığında |

Bir `Notification`'da `ID`, `Title`, `Body`, `Icon`, `Color`, `Href`, `At` ve `Read` bulunur. `At` olmayan bir
bildirim şimdiki zamanı alır.
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `Notifications::new(list, read)` | `list` ziyaretçinin bildirimlerini en yenisi önce verir; en fazla 100'ü gösterilir. `read` ziyaretçinin bildirimlerini okundu olarak işaretler: `ids` içindekileri ya da üçüncü argüman true ise hepsini |
| `.unread(change)` | `ids` içindekileri yeniden okunmadı olarak işaretler. Verilmezse zil bunu yapamaz |
| `.delete(delete)` | Ziyaretçinin bildirimlerini kalıcı olarak siler: `ids` içindekileri ya da üçüncü argüman true ise hepsini. Verilmezse zilde bunun düğmeleri olmaz |
| `.poll(every)` | Yenilerini bu sıklıkla arar. Verilmezse yalnızca panelin bir sayfası açıldığında |

Bir `Notification`'da `id`, `title`, `body`, `icon`, `color`, `href`, `at` ve `read` bulunur. `at`'i kendiniz
ayarlayın.
<!-- /rust -->

Renk `gray`, `primary`, `info`, `success`, `warning` ya da `danger` değerlerinden biridir. Adres bir
[bağlantıdaki](#balantlar) gibidir; tıklamak onu açar ve bildirimi okundu olarak işaretler.

Okunmamış bir bildirimin başlığı kalındır, arka planı hafif renklidir ve bir noktası vardır. Nokta, hiçbir şey açmadan
bildirimi okundu olarak işaretleyen bir düğmedir. Öteki düğmeler, uygulamanız dediklerini yapabiliyorsa çıkar:

<!-- go -->
- `Unread` ile okunmuş bir bildirimin, onu okunmadı olarak işaretleyen boş bir noktası olur.
- `Delete` ile her bildirimin onu kaldıran bir düğmesi, listenin de **Tümünü temizle** düğmesi olur.
<!-- /go -->
<!-- rust -->
- `.unread(...)` ile okunmuş bir bildirimin, onu okunmadı olarak işaretleyen boş bir noktası olur.
- `.delete(...)` ile her bildirimin onu kaldıran bir düğmesi, listenin de **Tümünü temizle** düğmesi olur.
<!-- /rust -->

Fareyle kullanırken bildirimdeki bu iki düğme, imleç ya da odak bildirimin üzerindeyken görünür. Hiçbiri onay istemez;
**Tümünü temizle**, 100'den fazla oldukları için gösterilmeyen bildirimleri de kapsar.

Bu fonksiyonların hepsi yalnızca ziyaretçinin kendi bildirimlerine dokunmalıdır: id'ler tarayıcıdan gelir, kime ait
olduklarını denetleyin. [Eksiksiz panelde](panel.md#eksiksiz-bir-panel) liste onay bekleyen
yorumlardan oluşur; bu yüzden yorumu onaylanınca bildirim kaybolur ve işaretlenecek bir şey kalmaz. Bildirimleri bir
tabloda tutan bir uygulama onları orada işaretler.

Zilin kendine ait bir izni vardır: `notifications`. [İzinler](../users/permissions.md#ada-gre-izinler) sayfasına bakın.
