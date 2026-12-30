---
title: Rol önizlemesi
description: Paneli yalnızca tek bir role sahip birinin göreceği gibi görün.
---

# Rol önizlemesi

Bir rolün satırındaki ⋮ menüsünde bulunan "See the panel as this role", paneli yalnızca o role sahip birinin göreceği
gibi gösterir: menüyü, ekranları, butonları ve widget'ları. Üstteki bir çubuk bunu "End preview" ile birlikte belirtir.

- **Hiçbir şey kaydedilmez.** Bir şeyi değiştirecek her istek "This is a preview; nothing is saved." mesajıyla
  reddedilir: bir formu kaydetmek, bir aksiyon, bir silme, bir yükleme, bildirimleri okundu işaretlemek ya da silmek. Arama ve
  dışa aktarma gibi yalnızca okuyan işlemler çalışır.
- **Asla sahip olduğunuzdan fazlası değil.** Önizleme yalnızca Roller ekranını gören birine ve yalnızca bütün
  izinlerine sahip olduğu bir rol için sunulur. Koddaki kurallar ziyaretçinin gerçekte kim olduğunu görmeye devam eder.
- **Session'da tutulur.** Önizleme sona erene kadar yenileme, yeni sekme ve bağlantılar paneli o rolün gözünden
  gösterir. Başkaları bundan hiçbir şey görmez.
- **Kendiliğinden sona erer:** rol silindiğinde, rolün sahip olduğu bir izni kaybettiğinizde ya da başka bir
  [tenant](../configuration/tenancy.md) seçtiğinizde. Önizleme sırasında çıkış yapmak çalışır.

Buton önizlemeyi CSRF token'ıyla birlikte `{"role": "editor"}` gövdesini `{path}/preview` adresine, örneğin
`/admin/preview`'a, POST ederek başlatır; "End preview" de aynı adrese bir DELETE gönderir. Önizleme yalnızca paneli
kapsar: uygulamanızın panel dışındaki kendi route'ları etkilenmez.
