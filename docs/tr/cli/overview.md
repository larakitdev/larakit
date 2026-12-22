---
title: Komut satırı
description: Her npx larakit komutu ve seçeneği.
---

# Komut satırı

`larakit` komutu bir projeye panel ekler, onu yeni bir Larakit sürümüne yükseltir, ekranların iskeletini oluşturur ve
plugin ekler, başlatır ve test eder. Onu projenin dizininde çalıştırırsınız. Node.js 20.11 ya da üstünü ister; proje
Vite build'i için buna zaten ihtiyaç duyar.

```bash
npx larakit install
```

larakit.com'da her komut npm, pnpm ya da bun için gösterilebilir.

`npx` ve `bunx` indirdikleri paketi saklar ve yeni bir sürüm çıktıktan sonra da o kopyayı yeniden çalıştırabilir. En
yenisini çalıştırmak için sonuna `@latest` ekleyin, örneğin `npx larakit@latest upgrade`. Yalnızca `larakit` yazmak
için komutu bir kez kurun ve her sürümden sonra aynı komutu yeniden çalıştırın:

```bash
npm install -g larakit
```

Hangi sürümün çalıştığını `larakit --version` gösterir. Projeden eski, kurulmuş bir `larakit` bunu, onu güncelleyen
komutla birlikte söyler.

```bash
npx larakit@latest --version
```

| Komut | Ne yapar |
|---|---|
| [`larakit install`](install.md) | Bu dizindeki projeye bir panel ekler |
| [`larakit upgrade`](upgrade.md) | Projeyi bu Larakit sürümüne taşır ve değişmesi gereken kodu değiştirir |
| [`larakit roles install`](roles.md#roles-install) | Rolleri ve izinleri veritabanında tutar |
| [`larakit roles remove`](roles.md#roles-remove) | Koddaki izinlere geri döner |
| [`larakit make resource`, `page`, `widget`](make.md#make) | Başlangıç için kendi klasöründe bir kaynak, ya da bir sayfa veya pano widget'ı yazar |
| [`larakit make user`](make.md#make-user) | Panele giriş yapacak birini ekler |
| [`larakit user reset`](tools.md#user-reset) | Panele giriş yapan birine yeni bir şifre verir |
| [`larakit discover`](discover.md) | Panelin klasörlerindeki kaynakları, sayfaları ve widget'ları panel için listeler |
| [`larakit doctor`](tools.md#doctor) | Panelin çalışmasını engelleyen şeyleri arar |
| [`larakit lang list`, `lang publish`](tools.md#lang) | 64 yerleşik dili listeler ya da değiştirmek için metinlerini projeye kopyalar |
| [`larakit theme list`, `theme publish`](tools.md#theme) | Tema preset'lerini ve CSS token'larını listeler ya da değiştirmek için token'lardan oluşan bir stylesheet yazar |
| [`larakit ui list`, `ui publish`](tools.md#ui) | Layout'un 24 parçasını listeler ya da değiştirmek için bir parçaya bileşen yazar |
| [`larakit hooks list`](tools.md#hooks) | 22 render hook'u listeler |
| [`larakit skills list`, `skills install`](tools.md#skills) | Paketle gelen 10 agent skill'ini listeler ya da bir AI kodlama agent'ı için kopyalar |
| [`larakit plugin add`](plugin.md#plugin-add) | Projeye bir plugin ekler |
| [`larakit plugin update`](plugin.md#plugin-update) | Plugin'leri ve kopyalarını günceller |
| [`larakit plugin new`](plugin.md#plugin-new) | Bir plugin başlatır |
| [`larakit plugin test`](plugin.md#plugin-test) | Bir plugin'i kontrol eder |
| [`larakit help`, `larakit version`](#help-ve-version) | Komutları, bir komutun seçeneklerini ya da sürümü yazdırır |

Dosya değiştiren komutlar neyi değiştirdiklerini gösterir. `install` ve `upgrade` sorularını sorar, sonra her adımı
çalışırken gösterir; bir adım başarısız olursa her dosyayı geri getirir. Cevap verilecek bir terminal yoksa, örneğin
bir script'te ya da CI'da, `--yes` verin. Değişiklikler git'te görünür; onları orada inceleyip geri alabilirsiniz.

Bir terminalde bazı komutlar eksik bıraktığınızı sorar: `make` ne yapılacağını ve adını, `plugin new` eklentinin
id'sini ve dillerini, `ui publish` parçaları, `theme publish` hazır temayı, `lang publish` dilleri, `skills install`
de nereye kurulacağını. Soruları atlamak için bunları komut satırında verin.

Bilmediği bir komut ya da seçenek, eksik ya da fazla bir sözcük tek satırla cevaplanır: ne yanlış ve hangi
`larakit help` sayfasına bakılacağı. Komut 2 koduyla çıkar. Terminal yoksa eksik bir sözcük de bu satırla
cevaplanır.

## help ve version

```bash
npx larakit help
npx larakit help install
npx larakit --version
```

`help`, `--help`, `-h` ya da hiç komut vermemek komutları her biri bir satırda listeler. `help <komut>` ya da bir
komuttan sonra `--help` o komutun seçeneklerini gösterir. Bilmediği bir komuta tek satırla, en yakın komutu söyleyerek
cevap verir; örneğin `doct` için `doctor`, `make resorce` için `make resource`. `version`, `--version` ya da `-v`
bu komutun kurduğu ve yükselttiği Larakit sürümünü, örneğin `0.6.3`, yazdırır.
