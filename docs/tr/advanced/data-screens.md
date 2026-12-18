---
title: Veri ekranları
description: Bir veritabanı modelinden gelmeyen satırların tablosu; örneğin dosyalar, başka bir servisin yanıtı ya da hesapladığınız sayılar.
---

# Veri ekranları

Veri ekranı (data screen), satırlarını bir modelin kayıtları yerine kodunuzun kendisinin yüklediği bir tablodur: bir
klasördeki dosyalar, başka bir servisin yanıtı, bir kuyruğun işleri ya da hesapladığınız sayılar. Bir
[kaynağın](../resources/overview.md) tablosuna sahiptir; arama, sıralama, sayfalar, sekmeler, gruplama, toplamlar, aksiyonlar ve
CSV dışa aktarma dahil, ama formu yoktur. Satırlar veritabanınızın bir tablosunda durmuyorsa bir veri ekranı kullanın.

## Eksiksiz bir örnek

Bu ekran `storage/logs` içindeki dosyaları boyutları ve son değiştirilme zamanlarıyla listeler.

```go
// admin/logs.go
package admin

import (
	"context"
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/action"
)

const logDir = "storage/logs"

// LogFile, storage/logs içindeki bir dosyadır.
type LogFile struct {
	Name     string
	Size     int64
	Modified time.Time
}

// Logs, uygulamanın log dosyalarını listeler: /admin/logs.
func Logs() *larakit.DataScreen[LogFile] {
	return larakit.Data[LogFile]("logs", "Log files", loadLogs).
		Icon("file").
		Group("System").
		Key(func(f *LogFile) string { return f.Name }).
		Columns(
			larakit.TextColumn("name").Label("File").Sortable().Searchable().Copyable(),
			larakit.TextColumn("size").Number(0).Suffix(" bytes").End().Sortable().
				Summarize(larakit.Sum().Label("Total").Number(0).Suffix(" bytes")),
			larakit.TextColumn("modified").Label("Changed").Since().Sortable(),
		).
		DefaultSort("-modified").
		Tabs(
			larakit.NewTab[LogFile]("all", "All").Default(),
			larakit.NewTab[LogFile]("large", "Over 1 MB").Color("warning").
				Filter(func(_ context.Context, f LogFile) bool { return f.Size > 1<<20 }),
		).
		Actions(
			action.New("delete", "Delete", func(_ context.Context, f *LogFile) (string, error) {
				if err := os.Remove(filepath.Join(logDir, f.Name)); err != nil {
					return "", err
				}
				return "Deleted " + f.Name + ".", nil
			}).Confirm("Delete this log file?").Danger(),
		).
		Exportable()
}

// loadLogs, tablo her gösterildiğinde klasörü okur.
func loadLogs(context.Context) ([]LogFile, error) {
	entries, err := os.ReadDir(logDir)
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var files []LogFile
	for _, e := range entries {
		info, err := e.Info()
		if err != nil || info.IsDir() {
			continue
		}
		files = append(files, LogFile{Name: e.Name(), Size: info.Size(), Modified: info.ModTime()})
	}
	return files, nil
}
```

```rust
// src/admin/logs.rs
use larakit::action::Action;
use larakit::{DataResource, Summary, Tab, text};
use laravel::time::Timestamp;

/// storage/logs içindeki bir dosya.
pub struct LogFile {
    name: String,
    size: u64,
    modified: String,
}

/// Uygulamanın log dosyaları: /admin/logs.
pub fn resource() -> DataResource<LogFile> {
    DataResource::new("logs", "Log files", || async { Ok(load_logs()) })
        .icon("file")
        .group("System")
        .row_key(|f: &LogFile| f.name.clone())
        .columns([
            text("name", "File", |f: &LogFile| f.name.clone())
                .can_sort()
                .can_search()
                .copyable(),
            text("size", "Size", |f: &LogFile| f.size)
                .number(0)
                .suffix(" bytes")
                .end()
                .can_sort()
                .summarize([Summary::sum().label("Total").number(0).suffix(" bytes")]),
            text("modified", "Changed", |f: &LogFile| f.modified.clone())
                .since()
                .can_sort(),
        ])
        .default_sort("-modified")
        .tabs([
            Tab::new("all", "All").default(),
            Tab::new("large", "Over 1 MB")
                .color("warning")
                .filter(|f: &LogFile| f.size > 1 << 20),
        ])
        .actions([Action::new("delete", "Delete", |f: LogFile| async move {
            std::fs::remove_file(format!("storage/logs/{}", f.name))?;
            Ok(format!("Deleted {}.", f.name))
        })
        .confirm("Delete this log file?")
        .danger()])
        .exportable()
}

/// Tablo her gösterildiğinde klasörü okur.
fn load_logs() -> Vec<LogFile> {
    let Ok(dir) = std::fs::read_dir("storage/logs") else {
        return Vec::new();
    };
    dir.filter_map(Result::ok)
        .filter_map(|entry| {
            let meta = entry.metadata().ok().filter(|m| m.is_file())?;
            let modified = meta
                .modified()
                .ok()
                .and_then(|t| Timestamp::try_from(t).ok())
                .map(|t| t.to_string())
                .unwrap_or_default();
            Some(LogFile {
                name: entry.file_name().to_string_lossy().into_owned(),
                size: meta.len(),
                modified,
            })
        })
        .collect()
}
```

Onu panele bir kaynak gibi ekleyin:

```go fragment
// admin/admin.go, Panel() içinde
Screens: []larakit.Screen{Logs()},
```

```rust fragment
// src/admin.rs
mod logs;

// panel() içinde, Panel::new(...) sonrasında:
    .screen(logs::resource())
```

Menüde **System** altında **Log files** belirir. `/admin/logs` adresinde tablo en yeni dosyayı başta listeler; bir
arama kutusu, sayılarıyla All ve Over 1 MB sekmeleri, alt kısımda toplam boyut ve bir Export CSV butonu vardır.
Her satırda bir Delete butonu bulunur; önce sorar, sonra "Deleted laravel.log." gösterir ve tabloyu yeniden yükler.
Bir veri ekranının New butonu ve formu yoktur; bir satıra tıklamak hiçbir şey açmaz.

## Satırları yükleme

<!-- go -->
Yükleme fonksiyonu tablonun, dışa aktarımının ve aksiyonlarının her isteğinde çalışır. İsteğin context'ini alır; bu
sayede kimin giriş yaptığını sorabilir ya da başka bir servisi isteğin deadline'ıyla çağırabilir. Döndürdüğü bir
hata, sunucunun hatası olarak gösterilir.

Larakit ardından satırlarda arar, onları sıralar, sayar ve bellekte sayfalara böler. Bu birkaç bin satıra uyar. Daha
fazlası için satırları bir veritabanı tablosunda tutun ve bir [kaynak](../resources/overview.md) yapın.

Sütun anahtarları, bir modelde olduğu gibi satırın snake case yazılmış alanlarıdır: `Modified`, `modified` olur ya
da onu bir alanın `db` tag'i adlandırır. Nokta, struct olan bir alanı izler.

Başka bir servisin yanıtı gibi JSON olarak gelen satırların bir struct'a ihtiyacı yoktur: bir satır `map[string]any`
olabilir; sütun anahtarları onun anahtarlarıdır ve nokta iç içe bir nesneyi izler:

```go fragment
larakit.Data[map[string]any]("jobs", "Jobs", loadJobs).
	Columns(
		larakit.TextColumn("queue").Sortable().Searchable(),
		larakit.TextColumn("status").Searchable(),
		larakit.TextColumn("worker.host").Label("Host"),
	)
```
<!-- /go -->
<!-- rust -->
Yükleme fonksiyonu tablonun, dışa aktarımının ve aksiyonlarının her isteğinde çalışır. `|| async { ... }` biçimindedir; isteğe,
örneğin kimin giriş yaptığına ihtiyaç duyduğunda ise `|request: &Request| async { ... }`. Döndürdüğü bir hata,
sunucunun hatası olarak gösterilir.

Larakit ardından satırlarda arar, onları sıralar, sayar ve bellekte sayfalara böler. Bu birkaç bin satıra uyar. Daha
fazlası için satırları bir veritabanı tablosunda tutun ve bir [kaynak](../resources/overview.md) yapın.

Her sütun, bir kaynakta olduğu gibi değerini bir fonksiyonla okur. `can_sort` ve `can_search`, kullanıcıların
sıralamada ve aramada kullandığı sütunları işaretler; sıralama da fonksiyonların okuduğu değerleri karşılaştırır.

JSON'a serileşen satırlar için `json_column(key, label)` anahtarı bir fonksiyon olmadan satırdan okur; nokta iç içe
bir nesneyi izler. `json_columns` her sütunu bu şekilde tanımlar:

```rust fragment
DataResource::new("jobs", "Jobs", load_jobs)
    .json_columns([("queue", "Queue"), ("status", "Status"), ("attempts", "Attempts")])
    .sortable(["queue", "attempts"])
    .searchable(["queue", "status"])
```
<!-- /rust -->

## Bir satırın anahtarı

<!-- go -->
Her satırın, satırları birbirinden ayıran bir anahtarı vardır. `ID` alanı olan bir satır ya da `id` anahtarı olan bir
map onu kullanır; yoksa anahtar, satırın listedeki 1'den başlayan sırasıdır. Satırlar eklenip çıktıkça sıralar değişir; bu yüzden satırların kendi
anahtarı varsa, yukarıdaki dosya adı gibi, onu verin.
<!-- /go -->
<!-- rust -->
Her satırın, satırları birbirinden ayıran bir anahtarı vardır. `id` adlı bir sütunu olan bir satır onun değerini
kullanır; yoksa anahtar, satırın listedeki 1'den başlayan sırasıdır. Satırlar eklenip çıktıkça sıralar değişir; bu
yüzden satırların kendi anahtarı varsa, yukarıdaki dosya adı gibi, onu verin.
<!-- /rust -->

## Bir veri ekranında neler var

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Data[Row](name, label, load)` | Ekranı oluşturur. |
| `Columns(columns...)` | [Sütunlar](../tables/columns/overview.md). `Sortable()` ve `Searchable()` bellekte çalışır. |
| `Key(func(row *Row) string)` | [Bir satırın anahtarı](#bir-satrn-anahtar). |
| `DefaultSort(key)` | Tablonun açıldığı sıralama; azalan sıra için başında `-` ile. |
| `PerPage(sizes...)`, `DefaultPerPage(n)` | Bir [tablodaki](../tables/overview.md#sayfalar) gibi sayfa boyutları. |
| `Tabs(tabs...)` | Tablonun üstündeki sekmeler. Her biri, doğru döndüğü satırları tutan `Filter(func(ctx, row) bool)` alır. |
| `Groups(groups...)`, `DefaultGroup(key, dir)` | Satırın bir anahtarına göre [satırları gruplama](../tables/grouping.md#satrlar-gruplama). |
| `Actions(actions...)` | Her satırda bir buton. Bkz. [Aksiyonlar](../actions/overview.md). |
| `HeaderActions(actions...)` | Tablonun üstünde, hiçbir satır üzerinde çalışmayan butonlar. |
| `Exportable()` | Arama, sekme ve sıralamayla birlikte Export CSV butonu. |
| `Striped()`, `IconActions()`, `TextButtons()`, `Poll(every)`, `Empty(heading, text)` | Bir [tablodaki](../tables/overview.md#grnm) gibi görünüm. |
| `GloballySearchable()` | Satırlarını panelin [genel aramasında](../resources/global-search.md) gösterir. |
| `Icon(name)`, `Group(heading)` | Menüdeki yeri. |
| `AllowView(func(ctx) bool)` | `logs.view` izninin yanı sıra ekranı kimin görebileceği. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `DataResource::new(name, label, load)` | Ekranı oluşturur. |
| `columns(columns)`, `json_columns([(key, label)])` | [Sütunlar](../tables/columns/overview.md). |
| Bir sütunda `can_sort()`, `can_search()` ya da ekranda `sortable(keys)`, `searchable(keys)` | Kullanıcıların bellekte neye göre sıraladığı ve nerede aradığı. |
| `row_key(\|row\| String)` | [Bir satırın anahtarı](#bir-satrn-anahtar). |
| `default_sort(key)` | Tablonun açıldığı sıralama; azalan sıra için başında `-` ile. |
| `per_page(sizes)`, `default_per_page(n)` | Bir [tablodaki](../tables/overview.md#sayfalar) gibi sayfa boyutları. |
| `tabs(tabs)` | Tablonun üstündeki sekmeler. Her biri, doğru döndüğü satırları tutan `filter(\|row\| bool)` alır. |
| `groups(groups)`, `default_group(key, dir)` | Bir sütunun değerine göre [satırları gruplama](../tables/grouping.md#satrlar-gruplama). |
| `actions(actions)` | Her satırda, satırı alan bir buton. Bkz. [Aksiyonlar](../actions/overview.md). |
| `header_actions(actions)` | Tablonun üstünde, hiçbir satır üzerinde çalışmayan butonlar. |
| `exportable()` | Arama, sekme ve sıralamayla birlikte Export CSV butonu. |
| `striped()`, `icon_actions()`, `text_buttons()`, `poll(every)`, `empty(heading, text)` | Bir [tablodaki](../tables/overview.md#grnm) gibi görünüm. |
| `globally_searchable()` | Satırlarını panelin [genel aramasında](../resources/global-search.md) gösterir. |
| `icon(name)`, `group(heading)` | Menüdeki yeri. |
| `allow_view(\|request\| bool)` | `logs.view` izninin yanı sıra ekranı kimin görebileceği. |
<!-- /rust -->

Bir satırın aksiyonu, yükleme fonksiyonunun satırın anahtarı için verdiği satırı alır; yani şu anda orada olan
üzerinde çalışır. İzni `logs.action.delete`'tir; bir üst aksiyonun izni de aynı şekilde adlandırılır, bu yüzden
ikisinin adları farklı olmalıdır.

Bir veri ekranının formu, filtreleri ve toplu aksiyonları yoktur. Özetler, tablonun arama ve sekmeyle bulduğu tüm
satırlardan hesaplanır; sayım, değeri olan satırları sayar.
<!-- go -->
Toplam ya da ortalama, sayı tutan bir alan ister ve panel bunu açılırken denetler; bir map'in değerleri her şeyi
tutabilir ve sayı olmayanlar dışarıda bırakılır.
<!-- /go -->
<!-- rust -->
Toplam ya da ortalama, sayı olan değerleri toplar ve gerisini dışarıda bırakır.
<!-- /rust -->

Tablo bir kaynağın tablosuyla aynı bileşenlerle çizilir; bu yüzden `table`, `cell`, `pagination`, `tabs`, `empty` ve
`badge` parçaları ve bir sütunun kendi bileşeni burada da çalışır. Nasıl yapılacağını
[Layout parçaları](../styling/layout-parts.md) gösterir.
