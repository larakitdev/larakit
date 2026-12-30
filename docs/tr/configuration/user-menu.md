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
| `Act` | Bir bildirimin [düğmesini](#bildirimdeki-dmeler) çalıştırır |
| `Poll` | Yenilerini bu sıklıkla arar. Verilmezse yalnızca panelin bir sayfası açıldığında |

Bir `Notification`'da `ID`, `Title`, `Body`, `Icon`, `Color`, `Href`, `At`, `Read` ve
[düğmeleri](#bildirimdeki-dmeler) olan `Actions` bulunur. `At` olmayan bir
bildirim şimdiki zamanı alır.
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
|---|---|
| `Notifications::new(list, read)` | `list` ziyaretçinin bildirimlerini en yenisi önce verir; en fazla 100'ü gösterilir. `read` ziyaretçinin bildirimlerini okundu olarak işaretler: `ids` içindekileri ya da üçüncü argüman true ise hepsini |
| `.unread(change)` | `ids` içindekileri yeniden okunmadı olarak işaretler. Verilmezse zil bunu yapamaz |
| `.delete(delete)` | Ziyaretçinin bildirimlerini kalıcı olarak siler: `ids` içindekileri ya da üçüncü argüman true ise hepsini. Verilmezse zilde bunun düğmeleri olmaz |
| `.act(run)` | Bir bildirimin [düğmesini](#bildirimdeki-dmeler) çalıştırır |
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

## Bildirimdeki düğmeler

Bir bildirimin metninin altında en fazla üç düğme olabilir. Düğme, "Siparişi gör" gibi bir bağlantı ya da "Kargolandı
olarak işaretle" gibi uygulamanızın yaptığı bir iştir.

<!-- go -->
```go fragment
larakit.Notification{
	ID:    "order-7",
	Title: "Order 7 is paid",
	Actions: []larakit.NotificationAction{
		{Label: "View order", Href: "/admin/orders/7", Icon: "eye"},
		{Label: "Mark as shipped", Name: "ship", Color: "success", Confirm: "Mark order 7 as shipped?"},
	},
}
```

| `NotificationAction` alanı | Ne yapar |
|---|---|
| `Label` | Düğmenin metni. Zorunlu |
| `Href` | Onu bağlantı yapar. Adres bir [bağlantıdaki](#balantlar) gibidir |
| `Name` | Onu `Act`'in yanıtladığı bir düğme yapar. Bir düğmede `Href` ya da `Name` olur, ikisi birden olmaz |
| `Icon`, `Color` | Görünüşü, bir [bağlantıdaki](#balantlar) gibi |
| `Confirm` | `Act` çalışmadan önce yanıtlanacak bir soru |
| `KeepUnread` | Bildirimi okunmamış bırakır. Verilmezse düğme onu okundu olarak işaretler |

`Act`, `Notifications`'ın bir alanıdır. Bildirimin id'sini ve düğmenin adını alır:

```go fragment
Act: func(ctx context.Context, id, action string) error {
	if action == "ship" {
		return shipOrder(ctx, strings.TrimPrefix(id, "order-"))
	}
	return nil
},
```
<!-- /go -->
<!-- rust -->
`Notifications::with_actions(list, read)`, `Notifications::new`'ün yerini alır: `list`'i her bildirimi düğmeleriyle
birlikte verir.

```rust fragment
Notifications::with_actions(
    |_request| async {
        let paid = Notification {
            id: "order-7".into(),
            title: "Order 7 is paid".into(),
            ..Default::default()
        };
        let buttons = vec![
            NotificationAction::link("View order", "/admin/orders/7").icon("eye"),
            NotificationAction::new("ship", "Mark as shipped")
                .color("success")
                .confirm("Mark order 7 as shipped?"),
        ];
        Ok(vec![(paid, buttons)])
    },
    mark_read,
)
.act(|request, id, action| async move { act(&request, &id, &action).await })
```

| `NotificationAction` metodu | Ne yapar |
|---|---|
| `link(label, href)` | Bir bağlantı. Adres bir [bağlantıdaki](#balantlar) gibidir |
| `new(name, label)` | `.act(...)`'in yanıtladığı bir düğme |
| `.icon(name)`, `.color(tone)` | Görünüşü, bir [bağlantıdaki](#balantlar) gibi |
| `.confirm(question)` | `.act(...)` çalışmadan önce yanıtlanacak bir soru |
| `.keep_unread()` | Bildirimi okunmamış bırakır. Verilmezse düğme onu okundu olarak işaretler |

`.act(...)` isteği, bildirimin id'sini ve düğmenin adını alır.
<!-- /rust -->

Tarayıcı yalnızca id'yi ve adı gönderir; Larakit bir düğmeyi ancak ziyaretçinin kendi listesinde o düğmeyle o bildirim
varsa çalıştırır. **Düğmenin yaptığı işe izin vermek yine size düşer:** düğmeyi gören herkes ona basabilir; bu yüzden
kişinin bunu yapıp yapamayacağını ve işin hâlâ yapılabilir olup olmadığını orada denetleyin. İş başarısız olursa
ziyaretçi hatayı görür ve bildirim olduğu gibi kalır.

Çalışamayacak bir düğme, örneğin onu çalıştıracak bir şeyi olmayan bir panelde adı olan bir düğme ya da dördüncüsü,
listeye alınmaz ve log bunu bir kez yazar.
