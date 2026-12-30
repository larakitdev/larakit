---
title: Yükseltme rehberi
description: Bir projeyi npx larakit@latest upgrade ile yeni bir Larakit sürümüne taşıyın; 0.5.4'ten 0.5.5'e gibi bir yamadan 0.4'ten 0.5'e ve 0.5'ten 0.6'ya geçişlere kadar.
---

# Yükseltme rehberi

Bir projedeki Larakit birlikte hareket eden üç parçadan oluşur: <!-- go -->`github.com/larakitdev/larakit-go` Go modülü<!-- /go --><!-- rust -->`larakit` crate'i<!-- /rust -->,
`@larakit/core` ve `@larakit/react` npm paketleri ve [install](what-install-writes.md) komutunun projeye kopyaladığı
dosyalar, örneğin `resources/js/pages/larakit/` içindeki sayfalar. Tek bir komut hepsini yeni sürüme taşır ve yeni
sürüm gerektiriyorsa kodunuzu değiştirir.

## Tek komutla yükseltme

Çalışmanızı commit'ledikten sonra projenin dizininde şunu çalıştırın:

```bash
npx larakit@latest upgrade
```

Bir sürümden sonrakine, örneğin 0.5.4'ten 0.5.5'e geçmek için yapılacak olan bu kadardır. Ardından uygulamayı
`laravel dev` ile yeniden başlatın ve değişenleri commit'leyin.

- **Önce güncellenecek bir şey yok.** `@latest` her seferinde npm'deki en yeni Larakit komutunu indirir; proje bu
  komutun bir kopyasını tutmaz. Bun ile `bunx larakit@latest upgrade` aynı işi yapar.
- **`install` değil.** [install](../cli/install.md), henüz Larakit'i olmayan bir projeyi kurar. Larakit'i olan bir
  projede hiçbir sürümü değiştirmez: "Already there" der, build eder ve migration'ları çalıştırır.
- **Her zaman `@latest`.** Onsuz `npx` daha önceki bir çalıştırmadan sakladığı bir kopyayı çalıştırabilir; komut da
  projeyi yalnızca kendi sürümüne kadar taşır. Hangi sürümün çalıştığını `npx larakit --version` gösterir.

Yalnızca `larakit upgrade` yazmak için `larakit` komutunu kurduysanız önce komutu güncelleyin. `@latest` ona
dokunmaz; aynı komutu yeniden çalıştırana kadar kurduğunuz sürümde kalır:

```bash
npm install -g larakit
```

Ardından `larakit upgrade`, `npx larakit@latest upgrade` ile aynı işi yapar. Bkz.
[larakit komutu](installation.md#larakit-komutu).

## Başlamadan önce

- Çalışmanızı commit'leyin. Böylece yükseltmenin değişikliklerini git'te görmek ve geri almak kolay olur.
  Commit'lenmemiş değişiklikler varsa komut önce uyarır.
- Larakit, Laravel'in minor sürümüyle birlikte ilerler: Larakit 0.6.6, Laravel 0.5 ister. Yeni bir Larakit daha yeni bir
  Laravel istiyorsa önce Laravel'i yükseltin (agent'ınızdan Laravel'in upgrade skill'ini kullanmasını isteyin ya da
  Laravel'in yükseltme rehberini izleyin), sonra komutu çalıştırın. Başka bir Laravel sürümünde komut hiçbir şeyi
  değiştirmeden durur ve bunu söyler.
- Hiçbir şeyi değiştirmeden neyin değişeceğini görmek için şunu çalıştırın:

```bash
npx larakit@latest upgrade --dry-run
```

Dosyaları, çalıştıracağı komutları, kod değişikliklerini ve "Do this yourself" listesini gösterir.

## Komut ne yapar

Projenin hangi sürümde olduğunu <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust --> dosyasından okur. Yeni sürüm kodu değiştiriyorsa her
değişikliği dosya:satır biçiminde, eski ve yeni metinle gösterir ve "Continue?" diye sorar. Ardından şu adımları,
her birini yalnızca yapacak bir şey varsa çalıştırır:

1. **Packages updated**: <!-- go -->Go modülü<!-- /go --><!-- rust -->crate<!-- /rust -->, `@larakit/core` ve `@larakit/react` birlikte komutun sürümüne geçer.
2. **Code updated**: gördüğünüz kod değişiklikleri.
3. **Frontend ready**: [install](what-install-writes.md#frontend) komutunun frontend'e eklediklerinden eksik olanlar.
4. **Copies refreshed**: kopyalanmış sayfalar ve plugin'lerin `ui` klasörlerinin kopyaları yeniden yazılır.
   Değiştirdiğiniz bir kopya korunur; yenisi yanına `<name>.new` olarak konur.
5. **Built**: uygulama ve frontend build edilir.
6. **Doctor**: `npx larakit doctor` projeyi denetler.

0.5.4'ten 0.5.5'e yalnızca paketler değişir:

<!-- go -->
```text
┌   LARAKIT   Larakit 0.5.4 → 0.5.5 · Laravel Go
│
✓  Packages updated         larakit-go 0.5.5 · @larakit/* 0.5.5
│  Already there: the frontend.
✓  Built                    3.33s
✓  Doctor                   no problems
│
✓  Upgraded to 0.5.5 ────────────────────────────────────────╮
│  Everything is up to date on Larakit 0.5.5.                │
╰────────────────────────────────────────────────────────────╯
```
<!-- /go -->
<!-- rust -->
```text
┌   LARAKIT   Larakit 0.5.4 → 0.5.5 · Laravel Rust
│
✓  Packages updated         larakit 0.5.5 · @larakit/* 0.5.5
│  Already there: the frontend.
✓  Built                    10.87s
✓  Doctor                   no problems
│
✓  Upgraded to 0.5.5 ────────────────────────────────────────╮
│  Everything is up to date on Larakit 0.5.5.                │
╰────────────────────────────────────────────────────────────╯
```
<!-- /rust -->

Bir adım ya da build başarısız olursa her dosyayı geri getirir: "All changes were rolled back." Yükseltilmiş bir
projede yeniden çalıştırmak hiçbir şeyi değiştirmez. Size bıraktıklarını sonda "Do this yourself" başlığıyla, her
maddeyi dosyası ve satırıyla yazar.

| Seçenek | Ne yapar |
|---|---|
| `--dry-run` | Yapacağı her şeyi gösterir, hiçbir şeyi değiştirmez |
| `--yes`, `-y` | Hiçbir şey sormaz |
| `--from 0.4.5` | Okunamadığında projenin bulunduğu sürüm |
| `--no-build` | Build'i ve doctor'ı atlar, örneğin CI'da |
| `--local path` | Yayınlanmış paketlerin yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |
| `--lang go`, `--lang rust` | Projede ikisi de varsa projenin dili |

Her seçeneğin ayrıntısı [Komut satırı](../cli/upgrade.md) sayfasındadır.

## 0.6.5'ten 0.6.6'ya

Sunucu artık bir select'in, radio'nun, toggle butonlarının ya da checkbox listesinin seçeneklerinden biri olmayan bir
değeri, kayıtlardan seçen bir select'te de sorgusunun dışında bıraktığı bir kaydı reddeder. 0.6.5'e kadar, kurallarınız
reddetmedikçe kaydediliyordu. Bir kaydın zaten sahip olduğu değer yine kabul edilir.

Yalnızca listelerinin sunduğunu gönderen bir form için hiçbir şey değişmez. İki tür alana bakın:

- **Listesinin dışındaki değerleri kaydeden bir alan**, örneğin kendi bileşeninizin gönderdikleri. Ona <!-- go -->`AnyValue()`<!-- /go --><!-- rust -->`any_value()`<!-- /rust --> verin ve
  değeri kurallarınızda kontrol edin.
- **Kendi `find` fonksiyonunuzu kullanan bir select**, kaydedilebilecek olandan az seçenek veriyorsa. Kaydedilebilecek
  her değeri geri versin.

Bkz. [Select'ler ve ilişkiler](../forms/selects/overview.md#yalnzca-seenekler-kabul-edilir).

## 0.5'ten 0.6'ya

0.6'nın çoğu yeni şeyler: panel kaynaklarını, sayfalarını ve widget'larını klasörlerinde kendisi bulur, bir kaynağın
kendi sayfaları sizin bileşenleriniz olabilir, sütunlar bir kez adlandırılır ve anahtardan yapılan bir etiket
çevrilir. 0.5 için yazılmış kod çalışmaya devam eder. Aynı komut bir projeyi 0.5'ten 0.6'ya taşır.

### Komutun değiştirdikleri

- **Panelin klasörlerinin listesi.** Komut, panelin klasörlerinde olanların listesi olan <!-- go -->`admin/discovered.go`<!-- /go --><!-- rust -->`src/admin/discovered.rs`<!-- /rust -->
  dosyasını yazar; `install`'un oluşturduğu bir panelde listeyi kullanır ve listede olan satırları çıkarır. Başka bir
  panel dosyası için eklenecek satırları yazdırır. Bkz. [Komut satırı](../cli/discover.md).
- **Yayımladığınız bir tema dosyası.** 0.6'dan önce `npx larakit theme publish` ile yazılmış bir dosya, Inertia SSR
  ile çizilen bir sayfayı script'ler çalışana kadar açık renklerle çizer. Komut, dosyanın koyu renklerine, yani
  sizinkilere, 0.6'nın seçicilerini verir.
<!-- go -->
- **Diğer argümanlardan önceki boş etiket.** `Repeater`, `RepeatableEntry`, `SelectFrom`, `SelectMany` ve `SelectSearch`
  için `""` artık anahtardan yapılan bir etiket demektir. Komut, etiketsiz bırakan `.Label("")`'ı ekler.
- **`larakit.Column{...}`, `larakit.Field{...}` ya da `larakit.Entry{...}` içindeki `Label`.** Komut `Text` yazar.
<!-- /go -->

Kalanları dosya ve satırıyla "Do this yourself" altında listeler.

### Bunları kendiniz yapın

- **Komutun okuyamadığı bir tema dosyası.** 0.6'dan önce yayımlanmış bir temanın koyu bloğunun içinde kurallar varsa
  komut dosyayı listeler. Temayı yeniden yazın ve değişikliklerinizi aktarın:

```bash
npx larakit theme publish
```

- **Hiç kayıt oluşturmayan bir kaynak.** Oluşturmayı <!-- go -->`false` döndüren bir `AllowCreate`<!-- /go --><!-- rust -->`false` döndüren bir `allow_create`<!-- /rust --> ile kapatan bir
  kaynak çalışmaya devam eder. Bunun yerine <!-- go -->`Creatable(false)`<!-- /go --><!-- rust -->`.creatable(false)`<!-- /rust --> yazın: Roles ekranı artık
  `<ad>.create` göstermez, oluşturma sayfası ve yeni kaydın kaydedilmesi de daha önceki 403 yerine, bilinmeyen bir
  adres gibi 404 döner. Orada 403 bekleyen bir testi 404 bekleyecek şekilde değiştirin. Komut, kimin oluşturabileceğine
  her zaman `false` diyen her kontrolü listeler. Bkz.
  [Kayıt oluşturma](../resources/creating-records.md#yalnzca-dzenleme).
<!-- go -->
- **`Column.Label` alanı.** Bir sütunun etiketi artık `Column.Text` alanındadır; böylece `.Label(...)` onu
  ayarlayabilir. Bu alanı okuyan ya da ayarlayan kod `Text` kullanır. `Text`, `Badge` ve diğer fonksiyonlarla yapılan
  sütunlarda değişiklik gerekmez. Komut, sütun, alan ya da girdi kullanan bir dosyadaki `.Label` atamalarını listeler.
- **`Field.Label` ve `Entry.Label` alanları.** Bir form alanının ve bir bilgi listesi girdisinin etiketi de aynı
  nedenle artık `Text` alanındadır.
- **Bir slice'tan açılan seçenekler.** Komut bu çağrıların her birini listeler. `larakit.Select("tags", "Tags", tags...)` artık derlenmez; `Radio`,
  `ToggleButtons` ve `CheckboxList` için aynı çağrı da derlenmez. Seçenekleri, `larakit.Choice` değerleri alan `Choices`
  ile verin. Seçeneklerin tek tek yazıldığı çağrılar çalışmaya devam eder.

```go fragment
tags := []string{"go", "rust"}
var choices []larakit.Choice
for _, tag := range tags {
	choices = append(choices, larakit.Choice{Value: tag, Label: tag})
}
larakit.Select("tags").Label("Tags").Choices(choices...)
```

<!-- /go -->
<!-- rust -->
- **Anahtarında nokta olan hesaplanmış bir sütun.** `TextColumn::computed("user.name", ...)` ile anahtardan yapılan
  etiket artık "User.name" değil "User name". Başka bir etiket için `.label(...)` verin.
<!-- /rust -->
- **Daha önce yapılan sayfalar ve widget'lar.** `npx larakit make page` ve `make widget` artık panelin klasörlerine
  yazar ve panel onları orada bulur. Daha önce yapılanlar elle kayıtlı kalır ve çalışmaya devam eder; dilediğinizde
  klasörlere taşıyıp `npx larakit discover` çalıştırın.

### Kullanımdan kalkanlar

<!-- go -->
- `Resource.PageComponent(page, component)` çalışmaya devam eder. Bunun yerine `Pages(larakit.EditPage[T](component))`
  ve diğer sayfaları yazın; bunlar bir yükleyici de alır. Bkz. [Sayfalar](../resources/pages.md).
- Form alanlarının ve bilgi listesi girdilerinin etiket argümanı, örneğin `larakit.TextInput("title", "Headline")`,
  0.7.0'a kadar çalışır. `larakit.TextInput("title")` yazın; anahtardan yapılan etiket istediğiniz değilse
  `.Label("Headline")` ekleyin. `Select`, `Radio`, `ToggleButtons` ve `CheckboxList` etiketinden sonraki seçenekler de
  onunla birlikte kalkar: `.Choices(...)` yazın. Bkz. [Alanlar](../forms/fields/overview.md).
<!-- /go -->
<!-- rust -->
- `Resource::page_component(page, component)` çalışmaya devam eder. Bunun yerine
  `.pages([ResourcePage::edit(component)])` ve diğer sayfaları yazın; bunlar bir yükleyici de alır. Bkz.
  [Sayfalar](../resources/pages.md).
- Form alanlarını ve bilgi listesi girdilerini oluşturan fonksiyonlar, örneğin `text_input("title", "Headline", read)`
  ve `text_entry(...)`, 0.7.0'a kadar çalışır. Artık her birinin, alanı bir kez adlandıran bir tipi vardır. Eski ve yeni
  alanlar aynı formda bulunabilir. Bkz. [Alanlar](../forms/fields/overview.md) ve [Girdiler](../infolists/entries.md).

```rust fragment
// text_input("title", "Headline", |p: &Post| p.title.clone()) yerine:
TextInput::make(Post::title).label("Headline"),
// Etiketi değerin kendisi olan select("status", "Status", &["draft"], |p: &Post| p.status.clone()) yerine:
Select::make(Post::status).choices([Choice::new("draft", "draft")]),
// Modeli olmayan bir formda text_input("reason", "Reason", nothing) yerine:
TextInput::keyed("reason"),
// text_entry("user.name", "User name", |p: &Post| p.user.name.clone()) yerine:
TextEntry::computed("user.name", |p: &Post| p.user.name.clone()),
```

<!-- /rust -->

0.5'in sütunları da çalışmaya devam eder. Yeni kod bir sütunu bir kez adlandırır: <!-- go -->`larakit.TextColumn("title")`<!-- /go --><!-- rust -->`TextColumn::make(Post::title)`<!-- /rust -->.
Bkz. [Sütunlar](../tables/columns/overview.md).

## 0.4'ten 0.5'e

Larakit 0.5 paneli, paketin içinde gelen bir arayüz yerine uygulamanızın kendi Inertia ve React frontend'iyle çizer.
Aynı komut bir projeyi 0.4'ten 0.5'e taşır. Uygulamanın `laravel new` komutunun oluşturduğu React frontend'e
ihtiyacı vardır: bir `package.json`, Vite, Inertia ve React. Bkz. [Tanıtım](overview.md#neye-ihtiya-duyar). Aşağıdaki
tablolar, komutun size bıraktıkları için her değişikliği listeler.

### Komutun değiştirdikleri

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")` |
| `CSP: larakit.DefaultCSP` | Kaldırılır; artık gerekmeyen import'larla birlikte |
| `Favicon: "/favicon.svg"` | Uygulamanın root view'ında bir `<link rel="icon">` |
| `Theme{Stylesheets: ...}` | `resources/css/app.css` içinde bir `@import`. `public/` altındaki bir dosya `resources/css/` içine kopyalanır |
| `Plugin{Files: ...}` ve onun `//go:embed` satırı | Kaldırılır: plugin'in `ui` klasörünü Vite build eder |
| Bir plugin'in `larakit.json` dosyasındaki `script` ve `style` | `"ui": "ui"`, başlangıç için bir `ui/index.tsx` ile |
| `ui publish` ile yazılan `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, panele `Parts` ile verilen `.tsx` parçalar |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
| Gömülü arayüz | Yukarıdaki frontend adımı |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))` |
| `larakit::CSP` | Kaldırılır; artık gerekmeyen `use` satırlarıyla birlikte |
| `.favicon("/favicon.svg")` | Uygulamanın root view'ında bir `<link rel="icon">` |
| `.stylesheet(...)`, `Theme { stylesheets, .. }` | `resources/css/app.css` içinde bir `@import`. `public/` altındaki bir dosya `resources/css/` içine kopyalanır |
| `.files(...)` ve onun `include_dir!` çağrısı | Kaldırılır: plugin'in `ui` klasörünü Vite build eder |
| Bir plugin'in `larakit.json` dosyasındaki `script` ve `style` | `"ui": "ui"`, başlangıç için bir `ui/index.tsx` ile |
| `ui publish` ile yazılan `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, panele `.part(...)` ile verilen `.tsx` parçalar |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
| Gömülü arayüz | Yukarıdaki frontend adımı |
<!-- /rust -->

### Bunları kendiniz yapın

Komut kodu yalnızca emin olduğu yerde değiştirir. Şunlar size kalır ve dosyası ve satırıyla listelenir:

<!-- go -->
- **Uygulamanızın giriş sistemiyle çıkış.** `Logout` kaldırıldı. "Log out" artık uygulamanızın kendi route'una POST
  eder: çıkış yaptırıp yönlendiren bir POST route'u ekleyin, sonra
  `Auth: larakit.AppAuth("/login").Logout("/logout")` yazın. Bkz. [Giriş yapmak](../configuration/sign-in.md#uygulamanzn-kendi-giri-sistemi).
- **Hem `Login` hem `Auth` olan bir panel.** Birini bırakın.
<!-- /go -->
<!-- rust -->
- **Uygulamanızın giriş sistemiyle çıkış.** `.logout::<User>()` kaldırıldı. "Log out" artık uygulamanızın kendi
  route'una POST eder: çıkış yaptırıp yönlendiren bir POST route'u ekleyin, sonra
  `.auth(larakit::app_auth("/login").logout("/logout"))` yazın. Bkz. [Giriş yapmak](../configuration/sign-in.md#uygulamanzn-kendi-giri-sistemi).
- **Hem `.login(...)` hem `.auth(...)` olan bir panel.** Birini bırakın.
<!-- /rust -->
- **Bir plugin'in eski script'i.** Başlangıçtaki `ui/index.tsx` Larakit'in kendi parçalarını çizer. Eski
  `plugin.js` dosyasının yaptığını buraya taşıyın; bkz. [Plugin'ler](../plugins/using.md).
- **Değiştirilmiş bir `panel-ui/` klasörü.** Parçaları taşındı, ama içinde bir şeyi düzenlediğiniz için klasör
  yerinde duruyor. Yeni parçaları kontrol edin, sonra klasörü silin.
- **Projenin bir dosyası olmayan bir stylesheet**, örneğin başka bir sitedeki: onu `resources/css/app.css` içinde
  kendiniz `@import` edin.
- **Favicon için root view'ı olmayan bir uygulama:** `<link rel="icon">` etiketini uygulamanızın sunduğu HTML
  sayfasına ekleyin.
- **Komutun kodunuzda bulduğu artıklar:** `X-Larakit-As` ve `X-Larakit-Tenant` başlıkları, `/api/auth`, plugin
  sayfaları API'si, `/vendor/larakit` adresleri, `public/vendor/larakit*` dosyaları, `hooks publish` ve plugin
  tarayıcı testleri. Her birinin yerine neyin geldiğini aşağıdaki tablolar söyler.

Ardından `laravel dev` çalıştırın, paneli açın ve `npx larakit doctor` komutunu bir kez daha çalıştırın.

### Değişen her şey

0.4'ten 0.5'e her değişiklik; komutun değiştiremediği kod için, örneğin panel dosyasının dışındaki kod.

#### Panel

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")` |
| `Logout: auth.Logout` | Larakit'in giriş sistemiyle (`Auth: larakit.Auth[models.User]()`): hiçbir şey, "Log out" yerleşiktir. Uygulamanızınkiyle: `AppAuth("/login").Logout("/logout")` ve uygulamada bir POST `/logout` route'u |
| `CSP: larakit.DefaultCSP` | Kaldırıldı. Panel kendi CSP'sini göndermez; `CSP` ayarına kendi politikanızı verin ya da uygulamanızdan bir tane gönderin |
| `Favicon` | Kaldırıldı: root view'a `<link rel="icon" href="...">` ekleyin |
| `Theme.Stylesheets` | Kaldırıldı: dosyayı `resources/css/app.css` içinde `@import` edin |
| `Plugin.Files` | Kaldırıldı: bir plugin bir `ui` klasörüyle çizer |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))` |
| `.logout::<User>()` | Larakit'in giriş sistemiyle (`.auth(larakit::auth::<User>())`): hiçbir şey, "Log out" yerleşiktir. Uygulamanızınkiyle: `.auth(larakit::app_auth("/login").logout("/logout"))` ve uygulamada bir POST `/logout` route'u |
| `larakit::CSP` | Kaldırıldı. Panel kendi CSP'sini göndermez; `.csp(...)` metoduna kendi politikanızı verin ya da uygulamanızdan bir tane gönderin |
| `.favicon(...)` | Kaldırıldı: root view'a `<link rel="icon" href="...">` ekleyin |
| `Theme { stylesheets, .. }` | Kaldırıldı: dosyayı `resources/css/app.css` içinde `@import` edin |
| `Plugin::files(...)` | Kaldırıldı: bir plugin bir `ui` klasörüyle çizer |
<!-- /rust -->

#### Frontend

| 0.4 | 0.5 |
|---|---|
| Paketin içindeki, `{panel}/embedded` adresinde sunulan arayüz | Uygulamanın Vite'ının build ettiği `@larakit/core` ve `@larakit/react` npm paketleri. Bkz. [Frontend](../styling/frontend.md) |
| `/admin#/posts/7` gibi hash adresleri | `/admin/posts/7` gibi gerçek adresler. Eski bağlantılar hâlâ kastettikleri sayfaya çıkar |
| `public/vendor/larakit*` ve `/vendor/larakit-{id}/...` | Kaldırıldı: dosyaları silin |
| Tema ayarından gelen özel bir stylesheet | `resources/css/app.css` içinde bir `@import` |
| `panel-ui/` plugin'i yazan `ui publish` | `ui publish`, `.tsx` parçaları `resources/js/larakit/components/parts/` içine yazar. Bkz. [Layout parçaları](../styling/layout-parts.md) |
| `hooks publish` | Kaldırıldı: bir hook'u sunucudan ya da bir plugin'in `ui` klasöründen doldurun. Bkz. [Üst çubuk ve render hook'lar](../styling/render-hooks.md) |
| `public/css/panel.css` yazan `theme publish` | `theme publish`, `app.css` içinden import edilen `resources/css/larakit-theme.css` dosyasını yazar |

#### Plugin'ler

| 0.4 | 0.5 |
|---|---|
| `larakit.json` içinde `script` ve `style`, `assets/plugin.js` ile | `"ui": "ui"` ve `definePlugin` ile yazılmış bir `ui/index.tsx` |
| Bir plugin script'inde `api.hook(...)` | Plugin'in `ui` klasöründe `hooks` |
| Uygulama plugin'i paketten yükler | `npx larakit plugin add`, `ui` klasörünü `resources/js/larakit/plugins/<id>/` içine kopyalar ve `app.tsx` içinde `larakit({ plugins })` çağrısına verir |
| `npx larakit plugin test --skip ...,browser`, `larakit.test.json`, `larakit.browser.mjs` | `npx larakit plugin test --skip go,rust`, tarayıcı adımı olmadan |
| Bir plugin sayfasının `GET {panel}/api/plugins/{id}/pages/{page}` adresinden gelen verisi | `GET {panel}/{id}/{page}` Inertia sayfasının `props.data` değeri |

Plugin formatının tamamı [Plugin'ler](../plugins/using.md) sayfasındadır.

#### İstekler ve başlıklar

| 0.4 | 0.5 |
|---|---|
| Paneli bir rol olarak görmek için `X-Larakit-As: role` | `{role}` ile `POST {panel}/preview`, bitirmek için `DELETE {panel}/preview`. Seçim oturumda tutulur |
| `X-Larakit-Tenant: id` ya da `?tenant=id` | `{tenant}` ile `POST {panel}/tenant`, oturumda tutulur |
| `GET {panel}/api/auth` | Giriş sayfalarının `auth` prop'u |

#### Komut satırı

| 0.4 | 0.5 |
|---|---|
| `npx larakit install --super id` | Roller açıkken install'un oluşturduğu ilk yönetici süper yöneticidir. `npx larakit roles install --super id` hâlâ id alır |
| Install migration'dan önce soruyordu | Migration'lar, `APP_ENV=production` dışında, sormadan çalışır |
| — | `npx larakit upgrade`, `npx larakit plugin add` ve `npx larakit plugin update` yeni |

Her sürümün bütün değişikliklerini [değişiklik günlüğü](../../CHANGELOG.md) listeler.
