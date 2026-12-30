---
title: Plugin yapmak
description: Plugin nedir; nasıl yapılır, test edilir ve yayımlanır.
---

# Plugin yapmak

Bir plugin bir panele sunucu kodu ve bir `ui` klasörü getirir.

## Plugin nedir

Bir plugin tek bir dizindir; genellikle kendi git deposudur:

<!-- go -->
```text
larakit-stars/
├── larakit.json     the manifest: its id, version and the names of its components
├── go.mod
├── stars.go         the server part: widgets, pages, looks and routes
├── stars_test.go
└── ui/              the browser part, which applications copy
    ├── index.tsx
    └── stars.css
```
<!-- /go -->
<!-- rust -->
```text
larakit-stars/
├── larakit.json     the manifest: its id, version and the names of its components
├── Cargo.toml
├── src/lib.rs       the server part and its test: widgets, pages, looks and routes
└── ui/              the browser part, which applications copy
    ├── index.tsx
    └── stars.css
```
<!-- /rust -->

Bir plugin, sunucu tarafı iki kez yazılarak ve tek bir `ui` klasörüyle, iki sürümü de aynı dizinden sunabilir.
npm'e hiçbir şey gitmez: kopyalanan `ui`'ı uygulamanın Vite'ı, frontend'in geri kalanıyla birlikte, TypeScript, hot
reload ve sunucu tarafında render ile build eder.

Plugin sıradan bir koddur. Sunucuda uygulamanızın yapabildiği her şeyi, tarayıcıda da ziyaretçinin yapabildiği her
şeyi yapabilir. Yalnızca güvendiğiniz plugin'leri ekleyin. Manifest'teki `permissions` insanlara ne yaptığını söyler;
onu sınırlamaz.

## Bir plugin yapın

```bash
npx larakit plugin new acme-rating
```

Bu komut, her türden çalışan bir örnekle `larakit-acme-rating` dizinini oluşturur: bir `acme-rating/color` sütunu
ve alanı, bir widget, bir sayfa ve bir route. Id küçük harflerden, rakamlardan ve tirelerden oluşur ve bir harfle
başlar.

<!-- go -->
| Seçenek | Ne yapar |
|---|---|
| `--module github.com/you/larakit-acme-rating` | Modül yolu. Varsayılan `example.com/larakit-<id>`'dir |
| `--local path` | Yayımlanmış paketler yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |

| Dosya | Ne olduğu |
|---|---|
| `larakit.json` | Manifest |
| `ui/index.tsx`, `ui/acme-rating.css` | Tarayıcı tarafı |
| `package.json`, `tsconfig.json` | TypeScript ve `@larakit/react`; yalnızca `plugin test` `ui`'ın tiplerini kontrol edebilsin diye |
| `go.mod`, `plugin.go`, `plugin_test.go` | Sunucu tarafı. Paket adı `lk` ve tiresiz id'dir: `lkacmerating` |
| `README.md` | Plugin'in bir panele nasıl ekleneceği |

Ardından yeni dizinde:

```bash
go mod tidy
npm install
npx larakit plugin test
```
<!-- /go -->
<!-- rust -->
| Seçenek | Ne yapar |
|---|---|
| `--local path` | Yayımlanmış paketler yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |

| Dosya | Ne olduğu |
|---|---|
| `larakit.json` | Manifest |
| `ui/index.tsx`, `ui/acme-rating.css` | Tarayıcı tarafı |
| `package.json`, `tsconfig.json` | TypeScript ve `@larakit/react`; yalnızca `plugin test` `ui`'ın tiplerini kontrol edebilsin diye |
| `Cargo.toml`, `src/lib.rs` | Sunucu tarafı; testiyle birlikte `larakit_acme_rating` crate'i |
| `README.md` | Plugin'in bir panele nasıl ekleneceği |

Ardından yeni dizinde:

```bash
npm install
npx larakit plugin test
```
<!-- /rust -->

Yazarken bir uygulamada denemek için onu klasöründen ekleyin:

```bash
npx larakit plugin add ../larakit-acme-rating
```

`ui`'da bir değişiklikten sonra yeniden kopyalamak için uygulamada `npx larakit plugin update acme-rating` çalıştırın.

## Manifest

`larakit.json`, [`protocol/plugin.schema.json`](../../protocol/plugin.schema.json)'a uyarak plugin'i tanımlar.
Stars'ınki şöyledir:

```json
{
  "id": "stars",
  "name": "Stars",
  "version": "0.1.0",
  "protocol": 1,
  "languages": ["go", "rust"],
  "ui": "ui",
  "columns": ["stars"],
  "fields": ["stars"],
  "widgets": ["average"],
  "pages": ["ratings"],
  "bars": ["ratings"],
  "replaces": ["empty"],
  "permissions": ["Reads the ratings of posts"]
}
```

| Anahtar | Ne olduğu |
|---|---|
| `id` | Küçük harfler, rakamlar ve tireler. Plugin'in getirdiklerinin adları onunla başlar: `stars/stars`, `stars/average`, `stars/night` |
| `name`, `version` | Zorunlu metin. Her sürümde `version`'ı artırın: doctor onu uygulamadaki kopyayla karşılaştırır |
| `protocol` | `1` |
| `languages` | `go`, `rust` ya da ikisi. Başka bir dildeki uygulama plugin'i reddeder |
| `ui` | `larakit.json`'ın yanında, tarayıcı tarafını içeren klasör; örneğin `ui`. Plugin'in çizdiği her şey için gerekir |
| `columns`, `fields`, `widgets`, `pages`, `bars` | Bileşenlerinin adları |
| `hooks` | React'inin içine çizdiği [render hook'lar](../styling/render-hooks.md#render-hooklar); örneğin `topbar.after-search`. `ui` gerektirmeyen [sunucu tarafı öğeleri](server-part.md#render-hooklardaki-eler) için değildir |
| `replaces` | Çizdiği [layout parçaları](../styling/layout-parts.md): `brand` ve `error` dışında her parça |
| `permissions` | İnsanlar için, plugin'in ne yaptığını anlatan metin |

Panel her plugin'i uygulama başlarken kontrol eder. Okuyamadığı bir manifest, `larakit.json`'ın altında bir klasör
olmayan bir `ui`, başka bir protokol, `ui`'ı olmayan bileşenler ya da `hooks`, bilinmeyen bir hook ya da parça veya
sunucu tarafında `pages`'in listelemediği bir sayfa, neyin yanlış olduğunu söyleyen bir mesajla uygulamayı durdurur.
Birkaç plugin aynı parçayı değiştirebilir.

## Bir plugin'i test edin

```bash
npx larakit plugin test
```

Plugin'in dizininde çalışır ya da bir dizin alır: `npx larakit plugin test ../larakit-stars`. Şunları kontrol eder:

- manifest'i,
- `ui`'ın yalnızca bir uygulamada olanları import ettiğini, bir default export'u olduğunu, manifest'in listelediklerini
  çizdiğini, CSS'inde başka bir siteden hiçbir şey yüklemediğini ve tip hatası olmadığını (plugin'de `npm install`'dan
  sonra),
<!-- go -->
- `go vet` ve `go test`'i ve bir testin `Check()`'i çağırdığını.
<!-- /go -->
<!-- rust -->
- `cargo test`'i ve bir testin `check()`'i çağırdığını.
<!-- /rust -->

`--skip go,rust` bir dili dışarıda bırakır. Test plugin'in kodunu çalıştırır, bu yüzden yalnızca güvendiğiniz kodu test edin.

`plugin new`'in yazdığı test:

<!-- go -->
```go fragment
func TestPanelAcceptsPlugin(t *testing.T) {
	if err := Plugin().Check(); err != nil {
		t.Fatal(err)
	}
}
```
<!-- /go -->
<!-- rust -->
```rust fragment
#[cfg(test)]
mod tests {
    #[test]
    fn panel_accepts_plugin() {
        assert_eq!(super::plugin().check(), Ok(()));
    }
}
```
<!-- /rust -->

`ui`'ın çizdiklerini herhangi bir React kodunu test ettiğiniz gibi, örneğin Vitest ile test edin.

## Bir plugin'i yayımlayın

Plugin'in dizinini bir git deposuna push edin. npm'e hiçbir şey gitmez.

<!-- go -->
Her sürümü, `larakit.json`'daki `version` ile aynı olan sürümüyle tag'leyin: `v0.1.0`. Modül daha büyük bir deponun
bir klasöründeyse tag o klasörle başlar: Stars, Larakit deposunun `plugins/stars` klasöründe durur, bu yüzden
tag'leri `plugins/stars/v0.1.0`'dır. Uygulamalar onu ardından modül yoluyla ekler:

```bash
npx larakit plugin add github.com/you/larakit-acme-rating --version v0.1.0
```
<!-- /go -->
<!-- rust -->
Her sürümü, `larakit.json`'daki `version` ile aynı olan sürümüyle tag'leyin. Uygulamalar onu git'ten ekler:

```bash
npx larakit plugin add https://github.com/you/larakit-acme-rating --version v0.1.0
```

Crate'i crates.io'da yayımlamak isteğe bağlıdır. Yayımlarsanız, uygulamalar `ui`'ı crate'ten kopyaladığı için
`ui/**` ve `larakit.json`'ı `Cargo.toml`'un `include`'unda tutun:

```toml
include = ["src/**", "ui/**", "larakit.json", "README.md"]
```
<!-- /rust -->

## Örnek plugin

<!-- go -->
[`plugins/stars`](../../plugins/stars) bu sayfanın gösterdiği plugin'dir: bir sütun, bir alan, bir pano widget'ı,
altında bir yolu olan bir sayfa, bir üst çubuk butonu, `empty` parçası, karanlık bir görünüm ve iki route. Modülü
`github.com/larakitdev/larakit/plugins/stars`'tır ve [demo](https://github.com/larakitdev/demo) yorumlarını onunla
puanlar.
<!-- /go -->
<!-- rust -->
[`plugins/stars`](../../plugins/stars) bu sayfanın gösterdiği plugin'dir: bir sütun, bir alan, bir pano widget'ı,
altında bir yolu olan bir sayfa, bir üst çubuk butonu, `empty` parçası, karanlık bir görünüm ve iki route. Crate'i
`larakit-stars`'tır.
<!-- /rust -->
