---
title: Güvenlik
description: Larakit'in bir paneli güvende tutmak için yaptıkları ve hâlâ uygulamanızın işi olanlar.
---

# Güvenlik

Bir yönetim paneli uygulamanızdaki her şeyi değiştirebilir; bu yüzden Larakit varsayılan olarak güvenlidir. Aşağıdaki
korumaların hiçbirini sizin açmanız gerekmez. Bu sayfa her birinin ne yaptığını, değiştirebileceğiniz birkaçının nasıl
değiştirileceğini ve neyin uygulamanıza kaldığını anlatır; örneğin panelin Content Security Policy'si: panelin
sayfaları, root view'unuzun ve Vite bundle'ınızın çizdiği Inertia sayfalarıdır, bu yüzden politika sizindir.

Bir güvenlik sorununu bildirmek için lütfen herkese açık bir issue açmayın. Sorunu gizli olarak nasıl
bildireceğinizi [SECURITY.md](../../SECURITY.md) anlatır.

## Larakit'in yaptıkları

### Kimse yanlışlıkla içeri giremez

<!-- go -->
Bir panelin bir erişim kuralına ihtiyacı vardır. `Access` olmayan bir `Panel`, uygulamanın başlamasını
`larakit: Panel.Access is required` hatasıyla durdurur. `larakit install` giriş yapmış kişileri içeri alan bir kural
yazar.

`Access` panelin her adresinde, Larakit'in başka her şeyinden önce ilk olarak çalışır. Reddettiği bir ziyaretçi 403
alır; `Auth` varsa misafir giriş sayfasına gönderilir ve panelin istekleri 401 ile cevap verir.
[İzinler](../users/permissions.md#kim-girebilir) sayfasına bakın.
<!-- /go -->
<!-- rust -->
Bir panelin bir erişim kuralına ihtiyacı vardır. Kural `Panel::new`'un bir argümanıdır; bu yüzden kuralsız bir panel
oluşturulamaz. `larakit install` giriş yapmış kişileri içeri alan bir kural yazar.

Erişim kuralı panelin her adresinde, Larakit'in başka her şeyinden önce ilk olarak çalışır. Reddettiği bir ziyaretçi
403 alır; `.auth(...)` varsa misafir giriş sayfasına gönderilir ve panelin istekleri 401 ile cevap verir.
[İzinler](../users/permissions.md#kim-girebilir) sayfasına bakın.
<!-- /rust -->

### Her denetim sunucuda çalışır

Her adres kendi denetimini yapar: ekran, kayıt, aksiyon, alan, widget, sayfa. Arayüz ziyaretçinin yapamayacaklarını
gizler, ama bir butonu gizlemek asla denetimin kendisi değildir. Panelin yeni bir adresi iznini sormadan cevap verirse
testler başarısız olur. [İzinler](../users/permissions.md) sayfasına bakın.

Bir formun neyi yazabileceğine de sunucu karar verir:

- Formun tanımlamadığı bir alan, istek ne gönderirse göndersin asla yazılmaz. Formun alanı olmayan anahtarlar input
  struct'ınız onları görmeden atılır; bu yüzden formdan fazla alanı olan bir struct da güvenlidir. Bir
  [repeater'ın](../forms/fields/repeater.md#satrlar-kim-grr-ve-deitirir) öğeleri bunun istisnasıdır: bütün olarak
  okunup kaydedilirler, bu yüzden onları kimin görebileceği ya da değiştirebileceği kuralı repeater'ındır.
- Ziyaretçi için gizli ya da devre dışı olan bir alan değerini korur: yeni bir kayıt varsayılanı alır, eski bir kayıt
  sahip olduğunu korur.
- Bir select yalnızca seçeneklerinden birini ya da kaydın zaten sahip olduğu değeri kaydeder. Kayıtlardan seçen bir
  select için bunlar sorgusunun kayıtlarıdır; böylece kimse sorgunun kendisinden sakladığı bir kaydı bağlayamaz. Bkz.
  [Select'ler ve ilişkiler](../forms/selects/overview.md#yalnzca-seenekler-kabul-edilir).
- Bir parola alanı asla tarayıcıya gönderilmez.
- "Başka bir alan şunu söylediğinde bu alanı göster" gibi koşullar yalnızca tarayıcıda işe yarar. Formun kuralları yine
  her şeyi doğrular.
- Aynısı bir sayfanın formu için de geçerlidir: ziyaretçinin göremeyeceği bir alan ona gönderilmez, değiştiremeyeceği
  bir alan ise load fonksiyonunuzun verdiği değeri korur. Bir aksiyonun formu aksiyonu çalıştırabilen herkes içindir;
  bu yüzden alanlarında <!-- go -->`AllowSee`, `AllowChange`, `HiddenOn` ya da `DisabledOn`<!-- /go --><!-- rust -->`allow_see`, `allow_change`, `hidden_on` ya da `disabled_on`<!-- /rust --> olamaz; bunlarla panel başlamayı reddeder.
- Sunucuya soran bir select'in seçenekleri yalnızca formu dolduranlar içindir. Yalnızca bakabilen biri, gördüğü bir
  kaydın zaten sahip olduğu değerlerin etiketlerini alır; böylece kimse bir "Author" alanı üzerinden kullanıcılarınızı
  listeleyemez. Bir tablo filtresinin seçenekleri, filtrenin kendisi gibi, tabloyu gören herkes içindir.
- Bir ekranın kayıtlarını listeleyen bir widget (<!-- go -->`Screen("orders")`<!-- /go --><!-- rust -->`.screen("orders")`<!-- /rust -->) yalnızca o ekranı görebilen ziyaretçilere gösterilir.

### Sahte istekler

Kaydetme, silme, bir aksiyon çalıştırma ya da yükleme gibi bir şeyi değiştiren her istek, session'ın CSRF token'ını
taşımalıdır. Panelin route'ları uygulamanızın `web` middleware'inde çalışır ve bu middleware token'ı denetler
(<!-- go -->`middleware.ValidateCSRFToken`<!-- /go --><!-- rust -->`PreventRequestForgery`<!-- /rust -->). Arayüz token'ı
`XSRF-TOKEN` cookie'sinden okuyup `X-XSRF-TOKEN` header'ında gönderir. Token'ın süresi dolmuşsa arayüz bir kez yenisini
ister ve yeniden dener. "Log out" bir POST'tur; böylece başka bir site insanları bir bağlantıyla çıkış yaptıramaz.

Panelin yolunu CSRF middleware'inin istisnalarının dışında tutun.

### Header'lar

Larakit, cevapta zaten yoksa, panelin her cevabına şu header'ları ekler:

| Header | Değer | Ne yapar |
|---|---|---|
| `X-Content-Type-Options` | `nosniff` | Tarayıcı bir dosyanın bildirilen türüne güvenir, tahmin yürütmez |
| `X-Frame-Options` | `DENY` | Başka hiçbir site paneli bir frame içinde gösteremez; böylece kimse bir tıklamayı kandıramaz |
| `Referrer-Policy` | `same-origin` | Panelin adresleri başka sitelere gönderilmez |
| `X-Robots-Tag` | `noindex` | Arama motorları, panele bir bağlantı sızsa bile paneli dışarıda bırakır |
| `Cache-Control` | `/api/` altında `no-store` | Bir yöneticinin gördüğü şey tarayıcının önbelleğinde tutulmaz; örneğin ortak bir bilgisayarda |
| `Content-Security-Policy` | yalnızca panele verdiğiniz | [Aşağıya](#content-security-policy) bakın |

"Panelin her cevabı", panelin yolundaki ya da altındaki ve nereye koyarsanız koyun panelin kendi giriş sayfasındaki her
cevap demektir: sayfalar, JSON istekleri, giriş ve parola sayfaları, yönlendirmeler, `larakit/Error` ve uygulamanızın ya
da framework'ün orada çizdiği bir hata sayfası, örneğin süresi dolmuş bir formun 419'u. Panelin dışında uygulamanız
karar verir; framework yine de her şeye `X-Frame-Options: SAMEORIGIN` ve `nosniff` ekler. Cevapta zaten bulunan bir
header kazanır; böylece kendi middleware'inizin ayarladığı bir politika da, yüklenmiş bir dosyanın `sandbox`
politikası da yerinde kalır.

[`protocol/conformance/headers.json`](../../protocol/conformance/headers.json) bu cevapları listeler ve Larakit'in testleri
onu çalıştırır.

### Content Security Policy

Siz vermedikçe Larakit bir Content Security Policy göndermez. Panelin sayfalarını root view'unuz; Vite bundle'ınız
(geliştirme sırasında Vite'ın dev sunucusu), fontlarınız ve sunucu tarafında render ile HTML içindeki sayfa verisiyle
birlikte çizer. Bunların hepsini yalnızca uygulamanız bilir; bu yüzden Larakit'in seçtiği bir politika bazı
uygulamalar için yanlış olurdu ve onları yalnızca panelin adresinde, kimsenin sebebini aramayacağı bir yerde bozardı.

Politika olmadan da React, birinin bir kayda kaydettiği metnin script olarak çalışmasını engeller: çizdiği her metni
escape eder ve panel, ikisi de temizlenen iki istisna dışında, asla bir string'den HTML oluşturmaz. Bir
[zengin metin editörünün](../forms/fields/textarea-and-editors.md#zengin-metin-editr) görünümü tarayıcıda ve sunucuda temizlenir
(bkz. [Zengin metin](#zengin-metin)); bir Markdown alanının önizlemesi de her şeyi escape eder ve yalnızca güvenli
adreslere bağlantı oluşturur.

Politika, bunlardan birinde bir açık çıktığı gün için ikinci savunma hattıdır. Production'da bir politika
öneriyoruz; panelin orada bir politikası yoksa `larakit:doctor` uyarır (bkz. [aşağısı](#doctorn-grebildikleri)). İki
yolu vardır.

#### Panelde sabit bir politika

Panele <!-- go -->`CSP`<!-- /go --><!-- rust -->`.csp(...)`<!-- /rust --> ile bir politika verin, panelin her cevabı onu taşır. `vite build` ile
build edilmiş, Inertia ve sunucu tarafında render kullanan bir uygulamaya şu politika uyar:

```text
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:;
font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self';
frame-ancestors 'none'
```

```go fragment
CSP: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
```

```rust fragment
.csp("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
```

Neden çalışır:

- `script-src 'self'`: build edilmiş script'ler kendi sitenizden gelir. Sunucu tarafında render'ın HTML'e koyduğu sayfa
  verisi, tarayıcının asla çalıştırmadığı bir `<script type="application/json">`'dur; bu yüzden bir şeye ihtiyaç
  duymaz.
- `style-src 'self' 'unsafe-inline'`: Inertia'nın ilerleme çubuğu bir `<style>` etiketi ekler ve bir bileşenin `style`
  prop'u, sunucu tarafında render'ın gönderdiği HTML'de bir `style` attribute'una dönüşür.
- `img-src ... https:`: avatarlar gibi resimler herhangi bir `https:` adresinden gelebilir. Siteleri biliyorsanız
  bunun yerine onları belirtin.
- `connect-src 'self'`: Inertia'nın ziyaretleri ve panelin JSON istekleri kendi sitenize gider.
- `frame-ancestors 'none'`, yeni tarayıcılar için `X-Frame-Options: DENY`'ın söylediğini söyler.

Root view'unuz fontları `https://fonts.bunny.net` gibi başka bir siteden yüklüyorsa onu `style-src` ve `font-src`'ye
ekleyin. Build edilmiş dosyalarınız bir CDN'den (`ASSET_URL`) geliyorsa onu `script-src` ve `style-src`'ye ekleyin.

Bu politika build edilmiş bir uygulama içindir. Geliştirme sırasında script'ler ve stil dosyaları başka bir adresteki
Vite dev sunucusundan gelir, React Refresh sayfanın içine bir script ekler ve hot reload bir WebSocket açar; politika
bunları engeller. Geliştirmede panelin politikasını kullanmayın ya da ikisinde de çalışan bir sonraki yolu kullanın.

#### Middleware'inizde nonce'lu bir politika

Nonce, her istekte değişen rastgele bir değerdir. Yalnızca onu taşıyan script'lere izin veren bir politika `'self'`'ten
daha sıkıdır ve Vite'ın dev sunucusuyla da çalışır, çünkü `vite`'ın ve React Refresh yardımcısının yazdığı etiketler
nonce'u taşır. Framework'ün Vite rehberinin gösterdiği gibi bir nonce üreten bir middleware yazın ve onu global
middleware'inize ekleyin. Larakit, middleware'inizin ayarladığı politikayı korur; panelin kendi politikasını boş
bırakın.

```go
package security

import (
	"crypto/rand"

	"go.laravel.com/vite"
	"go.laravel.com/web"
)

// ContentSecurityPolicy, her sayfanın yalnızca isteğin nonce'unu taşıyan script'leri çalıştırmasına izin verir.
type ContentSecurityPolicy struct{}

func (ContentSecurityPolicy) Handle(r *web.Request, next web.Next) *web.Response {
	nonce := rand.Text()
	res := next(r.WithContext(vite.WithCSPNonce(r.Context(), nonce)))
	return res.WithHeader("Content-Security-Policy", "script-src 'nonce-"+nonce+"' 'strict-dynamic'; "+
		"object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
}
```

<!-- go -->
Sonra onu `bootstrap/app.go` içindeki global middleware'e ekleyin:
<!-- /go -->

```go fragment
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
	m.Global.Append(security.ContentSecurityPolicy{})
},
```

```rust
use laravel::http::{Next, Request, Response, middleware};
use laravel::view;

/// Her sayfanın yalnızca isteğin nonce'unu taşıyan script'leri çalıştırmasına izin verir.
#[middleware]
pub async fn content_security_policy(request: Request, next: Next) -> Response {
    let nonce = laravel::str::random(32);
    view::use_csp_nonce(&nonce);
    next.run(request).await.with_header(
        "content-security-policy",
        format!(
            "script-src 'nonce-{nonce}' 'strict-dynamic'; object-src 'none'; base-uri 'none'; \
             form-action 'self'; frame-ancestors 'none'"
        ),
    )
}
```

<!-- rust -->
Sonra onu `src/app.rs` içindeki global middleware'e ekleyin:
<!-- /rust -->

```rust fragment
.with_middleware(|middleware, _| {
    middleware.append(content_security_policy);
})
```

Bu politika script'leri sınırlar; kaydedilmiş metnin çalışmasını engelleyen de budur. Stilleri, resimleri ve istekleri
açık bırakır; böylece Vite'ın dev sunucusu stil dosyasını sunmaya, hot reload da WebSocket'ini kullanmaya devam eder.
Onların da kapalı olmasını istiyorsanız production için `style-src` ve diğerlerini ekleyin.

Root view'unuzda yazdığınız bir script, örneğin sayfa çizilmeden önce karanlık temayı uygulayan bir script, nonce'a
da ihtiyaç duyar: <!-- go -->`<script nonce="{{cspNonce}}">`<!-- /go --><!-- rust -->`<script nonce="{{ csp_nonce() }}">`<!-- /rust -->.

#### Doctor'ın görebildikleri

<!-- go -->
Production'da panelin `CSP`'si boşsa `larakit:doctor` uyarır.
<!-- /go -->
<!-- rust -->
Production'da panelin `.csp(...)`'si yoksa `larakit:doctor` uyarır.
<!-- /rust -->
Bir komut, middleware'inizin ya da bir proxy'nin eklediği header'ları göremez; bu yüzden yukarıdaki gibi kendi
politikanız varsa uyarı kalır ve onu görmezden gelmek size kalmıştır. Bu bir sorun değil bir uyarıdır: komut yine 0
ile çıkar.

### Çalıştırılamayan yüklemeler

[Dosya yüklemeleri](../forms/file-uploads.md) özenle denetlenir ve saklanır:

- Sunucu boyutu (siz <!-- go -->`MaxSize`<!-- /go --><!-- rust -->`max_size`<!-- /rust --> ayarlamadıkça 10 MB) ve adından değil
  byte'larından tespit edilen dosya türünü denetler.
- Dosyalar rastgele adlarla, ekranın dizininde ya da sizin belirlediğiniz dizinde saklanır.
- Yalnızca kayıt oluşturabilen ya da güncelleyebilen ziyaretçiler yükleme yapabilir.
- Session her ziyaretçinin yüklediği son 50 dosyayı hatırlar. Bir form yalnızca bunlara ve kaydın zaten sahip olduğu
  dosyalara işaret edebilir; böylece kimse yolunu tahmin ederek başkasının dosyasını ekleyemez.
- Bir dosya yalnızca kendi alanının dizininden gönderilir; o da yalnızca ziyaretçinin
  (ekranın <!-- go -->`Query`<!-- /go --><!-- rust -->`.query(...)`<!-- /rust -->'si ve kayıt kuralıyla) görebildiği bir kayda, gördüğü bir alanda
  aitse ya da dosyayı kendisi yüklediyse. Bir yolu bilmek yetmez.
- HTML, SVG, XML ve JavaScript gibi tarayıcının çalıştırdığı dosya türleri, alan o türü tam
  olarak <!-- go -->`Accept`<!-- /go --><!-- rust -->`.accept(...)`<!-- /rust --> içinde belirtmedikçe reddedilir. `image/*` asla bir SVG'yi içeri almaz.
- Resimler (PNG, JPEG, GIF, WebP) gösterilir; diğer her dosya indirilir. İkisi de
  `Content-Security-Policy: sandbox` ve `nosniff` ile gönderilir; böylece yüklenmiş bir HTML sayfası ya da script
  sitenizde çalışamaz.

### Zengin metin

Bir [zengin metin editörünün](../forms/fields/textarea-and-editors.md#zengin-metin-editr) HTML'i doğrulanmadan önce sunucuda, panelin
izin verdiği aynı etiket listesiyle temizlenir. Script'ler, stiller, frame'ler, event attribute'ları ve `javascript:`
bağlantıları, istek panelden gelmemiş olsa bile modellerinize asla ulaşmaz.

### Bir rolü önizlemek

Rolleri yöneten biri, bir rolü kimseye vermeden önce [paneli o rol olarak görebilir](../users/role-preview.md).
Önizleme, sahip olunandan fazlasını elde etmek için kullanılamaz:

- Yalnızca Roller ekranını gören birine ve yalnızca bütün izinlerine sahip olduğu bir rol için sunulur.
- Sürdüğü sürece, bir şeyi değiştirecek her istek, onu ne gönderirse göndersin reddedilir: formlar, aksiyonlar,
  silmeler, yüklemeler, içe aktarmalar, zilin "mark as read"i, bir plugin'in route'ları. Yalnızca okumak çalışır.
- Sunucuda, session'da tutulur. Tarayıcının gönderdiği hiçbir şey bir önizleme başlatamaz ya da onu canlı tutamaz;
  önizleme CSRF token'ıyla `{path}/preview` adresine gönderilen bir POST ve bir DELETE ile başlar ve biter.
- Rol silindiğinde ya da artık tamamen ziyaretçinin değilse kendiliğinden sona erer; böylece eskimiş bir önizleme
  ziyaretçiyi asla panelin dışında bırakmaz.

### Aynı kaydı düzenleyen iki kişi

Her form açtığı kaydın sürümünü hatırlar. Kaydedildiğinde sunucu bu sürümü, kilitli bir satır üzerinde tek bir
transaction içinde kaydın şimdiki haliyle karşılaştırır. Arada başka biri kaydı değiştirmişse hiçbir şey yazılmaz:
cevap güncel değerlerle birlikte 409'dur ve form, öbür kişinin işinin üzerine yazmak yerine bunu söyler. Sürümsüz bir
kaydetme 428 ile reddedilir.

### Plugin'ler

Bir plugin, sunucuda ve tarayıcıda uygulamanızın bütün yetkileriyle çalışır. Manifest'indeki `permissions` insanlara
plugin'in ne yaptığını söyler; onu sınırlamaz. Yalnızca güvendiğiniz plugin'leri kurun. Bir plugin'in kendi
route'larına yalnızca <!-- go -->`Access` kuralının<!-- /go --><!-- rust -->erişim kuralının<!-- /rust --> içeri aldığı kişiler ulaşabilir, ama izinleri kendileri denetlerler. [Plugin'ler](../plugins/server-part.md#routelar) sayfasına bakın.

### Roller

[Rollerin kurallarına](../users/roles.md#roller-ekran) ek olarak id'ler, bir veritabanının karşılaştırabileceği gibi
karşılaştırılır: `"7 "` ile `"7"` aynı kişidir; böylece kimse bir boşlukla ya da farklı bir büyük/küçük harf
kullanımıyla "kendi rollerinizi değiştiremezsiniz" kuralını aşamaz. Ekranlar `page` ya da `widget` olarak
adlandırılamaz; bunların izinleri sayfaların ve widget'ların izinleriyle aynı adları paylaşırdı.

### Neleri denedik

[`protocol/conformance/attacks.json`](../../protocol/conformance/attacks.json), birinin kendisine verilenden fazlasını
elde etmek için deneyebileceklerini tutar ve testler onu çalıştırır: rolsüz her adres, yalnızca bakabilen bir rolün
yazmaya çalışması, kişilerin kendilerine rol ya da daha güçlü bir rol vermesi, kendi rolünü ya da kendisinden güçlü bir
rolü büyütmesi, bir kuralın gizlediği kayıtlar, kaydı olmayan dosyalar ve fazla uzun aramalar. İçeri girmenin yeni bir
yolu orada yeni bir vaka olur.

Bazı şeyler bilinir ve olduğu gibi bırakılmıştır:

- **Sayılar.** Bir kayıt kuralı (<!-- go -->`AllowViewRecord`<!-- /go --><!-- rust -->`allow_view_record`<!-- /rust -->) gösterilen her kayıt için çalışır;
  bu yüzden bir tablonun kayıt sayısı ve sayfaları ile bir aramanın bulduğu sonuçlar, kuralın gizlediği kayıtları yine
  sayar. Bazı ziyaretçilerin hiç bilmemesi gereken kayıtlar için <!-- go -->`Query`<!-- /go --><!-- rust -->`.query(...)`<!-- /rust --> kullanın.
- **Bir rol önizlemesi** o rolün izinlerini verir, ama koddaki kurallarınız ziyaretçinin gerçekte kim olduğunu görmeye
  devam eder. [Bir rolü önizlemek](#bir-rol-nizlemek) bölümüne bakın.

## Hâlâ uygulamanızın işi olanlar

Larakit paneli korur. Geri kalanına çevresindeki uygulama karar verir:

- **Content Security Policy.** Siz vermedikçe panel bir politika göndermez.
  [Content Security Policy](#content-security-policy) bölümüne bakın.
- **HTTPS.** Uygulamayı yalnızca HTTPS üzerinden sunun ve session cookie'sini yalnızca HTTPS üzerinden gönderilecek
  şekilde ayarlayın. Bu olmadan aynı ağdaki biri session'ı okuyup yönetici gibi davranabilir.
- **Giriş.** Panelin kendi girişiyle (<!-- go -->`larakit.Auth[models.User]()`<!-- /go --><!-- rust -->`larakit::auth::<User>()`<!-- /rust -->) panel,
  kullanıcıların girişini uygulamanızın session guard'ıyla yapar. Bir adresten bir e-posta için dakikada beş yanlış
  parolaya ve bir adresten dakikada beş sıfırlama e-postasına izin verir. Bir IPv6 `/64` ağı tek adres sayılır. Sayfaları panelle aynı güvenlik header'larını
  gönderir. Uygulamanızın girişiyle (<!-- go -->`larakit.AppAuth("/login")`<!-- /go --><!-- rust -->`larakit::app_auth("/login")`<!-- /rust -->)
  girişi uygulamanız yapar: orada birinin ne sıklıkla parola deneyebileceğini sınırlayın. Her iki durumda da yöneticiler
  için ikinci bir doğrulama adımı düşünün.
- **Parolalar kapalıyken diğer giriş yolları.** [Parolaları kapatan](../configuration/sign-in.md#ifresiz-giri) bir plugin
  bunu yalnızca bu panelin kendi sayfaları için yapar. Panel uygulamanızın session'ını kullanır; bu yüzden uygulamanızın
  başka bir giriş sayfasında ya da session'ı paylaşan ve hâlâ parola alan ikinci bir panelde parolayla giriş yapan biri
  burada da giriş yapmış olur. Onları kendiniz kapatın. Bir kaynağın parola alanı, örneğin kullanıcılarınızınki, yine
  parola kaydeder. Yalnızca bu panelin girişi onu kabul etmez.
- **Giriş yaptıran callback'ler.** Onları <!-- go -->`larakit.FinishSignIn`<!-- /go --><!-- rust -->`larakit::finish_sign_in`<!-- /rust --> ile bitirin;
  böylece [girişten sonraki kanca](../configuration/sign-in.md#giriten-sonra) çalışır. Framework'ün kendi login'ini
  çağıran bir callback kancayı atlar; girişten sonra ikinci bir adım gelirse onu da atlar.
- **Parolalar kapatılmadan önceki oturumlar.** Zaten giriş yapmış kişilerin oturumları açık kalır; parolayla alınmış bir
  session ya da "Remember me" cookie'si de geçerliliğini korur. Parolaları bir sızıntıdan sonra kapatıyorsanız o
  oturumları kendiniz sonlandırın.
- **Güvenilen proxy'ler.** Bir load balancer'ın ya da proxy'nin arkasında, uygulamaya hangi proxy'lere güveneceğini
  söyleyin; böylece ziyaretçinin gerçek adresini ve isteğin HTTPS üzerinden gelip gelmediğini bilir.
- **Kimin yönetici olduğu.** <!-- go -->`Access`, `Can`<!-- /go --><!-- rust -->Erişim kuralı, `.can(...)`<!-- /rust --> ve roller sizin
  kodunuzdur. Onları diğer her kod gibi test edin; örneğin yönetici olmayan bir ziyaretçinin 403 aldığını.
- **Eski dosyalar.** Değiştirilen ya da kaydı silinen bir dosya diskte kalır. Gerektiğinde onu kendiniz silin.
- **Değişiklik kaydı.** Larakit kimin neyi değiştirdiğini kaydetmez. İhtiyacınız varsa bunu form fonksiyonlarınıza ve
  aksiyonlarınıza ekleyin.
