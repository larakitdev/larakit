---
title: Data screens
description: A table of rows that don't come from a database model, such as files, the answer of another service or numbers you work out.
---

# Data screens

A data screen is a table of rows that your code loads itself, instead of a model's records: the files in a folder,
the answer of another service, a queue's jobs or numbers you work out. It has the table of a
[resource](../resources/overview.md), with search, sorting, pages, tabs, grouping, totals, actions and CSV export, but no form. Use one when the
rows don't live in a table of your database.

## A complete example

This screen lists the files in `storage/logs`, with their size and when they last changed.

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

// LogFile is one file in storage/logs.
type LogFile struct {
	Name     string
	Size     int64
	Modified time.Time
}

// Logs lists the application's log files, at /admin/logs.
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

// loadLogs reads the folder each time the table is shown.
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

/// One file in storage/logs.
pub struct LogFile {
    name: String,
    size: u64,
    modified: String,
}

/// The application's log files, at /admin/logs.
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

/// Reads the folder each time the table is shown.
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

Add it to the panel like a resource:

```go fragment
// admin/admin.go, in Panel()
Screens: []larakit.Screen{Logs()},
```

```rust fragment
// src/admin.rs
mod logs;

// In panel(), after Panel::new(...):
    .screen(logs::resource())
```

The menu gets **Log files** under **System**. At `/admin/logs` the table lists the newest file first, with a search
box, the tabs All and Over 1 MB with their counts, the total size in the footer and an Export CSV button.
Each row has a Delete button, which asks first and then shows "Deleted laravel.log." and loads the table again.
A data screen has no New button and no form, and a click on a row opens nothing.

## Loading the rows

<!-- go -->
The load function runs on every request of the table, its export and its actions. It gets the request's context, so
it can ask who is signed in or call another service with the request's deadline. An error it returns is shown as
the server's error.

Larakit then searches, sorts, counts and cuts the rows into pages in memory. That suits a few thousand rows. For
more, keep them in a database table and make a [resource](../resources/overview.md).

The column keys are the row's fields in snake case, as for a model: `Modified` is `modified`, or a field's `db` tag
names it. A dot follows a field that is a struct.

Rows that come as JSON, such as another service's answer, need no struct: a row may be a `map[string]any`, whose
column keys are its keys, and a dot follows a nested object:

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
The load function runs on every request of the table, its export and its actions. It is `|| async { ... }`, or
`|request: &Request| async { ... }` when it needs the request, such as who is signed in. An error it returns is shown
as the server's error.

Larakit then searches, sorts, counts and cuts the rows into pages in memory. That suits a few thousand rows. For
more, keep them in a database table and make a [resource](../resources/overview.md).

Each column reads its value with a function, as on a resource. `can_sort` and `can_search` mark the columns people
sort by and search, and the sort compares the values the functions read.

For rows that serialize to JSON, `json_column(key, label)` reads the key from the row without a function, and a dot
follows a nested object. `json_columns` sets every column that way:

```rust fragment
DataResource::new("jobs", "Jobs", load_jobs)
    .json_columns([("queue", "Queue"), ("status", "Status"), ("attempts", "Attempts")])
    .sortable(["queue", "attempts"])
    .searchable(["queue", "status"])
```
<!-- /rust -->

## The key of a row

<!-- go -->
Each row has a key, which tells the rows apart. A row with an `ID` field, or a map with an `id` key, uses it;
otherwise the key is the row's place in the list, from 1. Places change when rows come and go, so give rows a key of their own when they have one,
as the file name above.
<!-- /go -->
<!-- rust -->
Each row has a key, which tells the rows apart. A row with a column named `id` uses its value; otherwise the key is
the row's place in the list, from 1. Places change when rows come and go, so give rows a key of their own when they
have one, as the file name above.
<!-- /rust -->

## What a data screen has

<!-- go -->
| Method | What it does |
| --- | --- |
| `Data[Row](name, label, load)` | Makes the screen. |
| `Columns(columns...)` | The [columns](../tables/columns/overview.md). `Sortable()` and `Searchable()` work in memory. |
| `Key(func(row *Row) string)` | [The key of a row](#the-key-of-a-row). |
| `DefaultSort(key)` | The sort the table opens with, `-` in front for descending. |
| `PerPage(sizes...)`, `DefaultPerPage(n)` | The sizes of a page, as on a [table](../tables/overview.md#pages). |
| `Tabs(tabs...)` | Tabs above the table. Each takes `Filter(func(ctx, row) bool)`, which keeps the rows it is true for. |
| `Groups(groups...)`, `DefaultGroup(key, dir)` | [Grouping rows](../tables/grouping.md#grouping-rows), by a key of the row. |
| `Actions(actions...)` | A button on each row. See [Actions](../actions/overview.md). |
| `HeaderActions(actions...)` | Buttons above the table, which act on no row. |
| `Exportable()` | The Export CSV button, with the search, tab and sort. |
| `Striped()`, `IconActions()`, `TextButtons()`, `Poll(every)`, `Empty(heading, text)` | Looks, as on a [table](../tables/overview.md#looks). |
| `GloballySearchable()` | Shows its rows in the panel's [global search](../resources/global-search.md). |
| `Icon(name)`, `Group(heading)` | Its place in the menu. |
| `AllowView(func(ctx) bool)` | Who may see the screen, besides the `logs.view` permission. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `DataResource::new(name, label, load)` | Makes the screen. |
| `columns(columns)`, `json_columns([(key, label)])` | The [columns](../tables/columns/overview.md). |
| `can_sort()`, `can_search()` on a column, or `sortable(keys)`, `searchable(keys)` on the screen | What people sort by and search, in memory. |
| `row_key(\|row\| String)` | [The key of a row](#the-key-of-a-row). |
| `default_sort(key)` | The sort the table opens with, `-` in front for descending. |
| `per_page(sizes)`, `default_per_page(n)` | The sizes of a page, as on a [table](../tables/overview.md#pages). |
| `tabs(tabs)` | Tabs above the table. Each takes `filter(\|row\| bool)`, which keeps the rows it is true for. |
| `groups(groups)`, `default_group(key, dir)` | [Grouping rows](../tables/grouping.md#grouping-rows), by a column's value. |
| `actions(actions)` | A button on each row, which gets the row. See [Actions](../actions/overview.md). |
| `header_actions(actions)` | Buttons above the table, which act on no row. |
| `exportable()` | The Export CSV button, with the search, tab and sort. |
| `striped()`, `icon_actions()`, `text_buttons()`, `poll(every)`, `empty(heading, text)` | Looks, as on a [table](../tables/overview.md#looks). |
| `globally_searchable()` | Shows its rows in the panel's [global search](../resources/global-search.md). |
| `icon(name)`, `group(heading)` | Its place in the menu. |
| `allow_view(\|request\| bool)` | Who may see the screen, besides the `logs.view` permission. |
<!-- /rust -->

An action of a row gets the row that the load function gives for the row's key, so it runs on what is there now. Its
permission is `logs.action.delete`, and a header action's is named the same way, so the two need different names.

A data screen has no form, filters or bulk actions. Summaries are counted from all the rows the table finds, with
its search and tab, and a count counts the rows that have a value.
<!-- go -->
A sum or an average needs a field that holds numbers, which the panel checks when it starts; the values of a map
may hold anything, and those that aren't numbers are left out.
<!-- /go -->
<!-- rust -->
A sum or an average adds the values that are numbers and leaves out the rest.
<!-- /rust -->

The table is drawn by the same components as a resource's, so the `table`, `cell`, `pagination`, `tabs`, `empty` and
`badge` parts and a column's own component work here too. [Layout parts](../styling/layout-parts.md) shows how.
