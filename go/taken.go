package larakit

import (
	"context"
	"errors"
	"reflect"
	"slices"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/schema"
	"go.laravel.com/web"
)

// takenIndex is the unique index of the table that a write broke, or nil when the error is another one, or is of
// another table, such as one that a hook of the application writes to. PostgreSQL and MySQL name the index in the
// message, and SQLite its columns.
func takenIndex(ctx context.Context, table string, err error) *db.IndexInfo {
	if !db.IsUniqueViolation(err) {
		return nil
	}
	failed, _ := errors.AsType[*db.QueryError](err)
	said := failed.Err.Error()
	indexes, err := schema.Indexes(ctx, table)
	if err != nil {
		return nil
	}
	var found *db.IndexInfo
	end, size := -1, 0
	for i, index := range indexes {
		if !index.Unique && !index.Primary || len(index.Columns) == 0 {
			continue
		}
		for _, name := range []string{index.Name, table + "." + strings.Join(index.Columns, ", "+table+".")} {
			// MySQL's message has the value before the index, and a name may begin or end as another does.
			at := strings.LastIndex(said, name)
			if name == "" || at < 0 {
				continue
			}
			if at+len(name) > end || at+len(name) == end && len(name) > size {
				found, end, size = &indexes[i], at+len(name), len(name)
			}
		}
	}
	return found
}

// fail answers a write that went wrong. A value that a unique index has already is an error of its field, as when the
// input's rules find it: without such a rule, or when two people save the same value at once, only the database can
// tell. The error is of the form when the visitor sees no field of the index.
func (s *Resource[T]) fail(r *web.Request, form string, err error) *web.Response {
	index := takenIndex(r, tableOf(reflect.TypeFor[T]()), err)
	if index == nil {
		return web.Fail(err)
	}
	return taken(r, index, s.fields, func(f Field) bool { return f.seen(r, form) })
}

// fail answers a new option that could not be saved, as the fail of a record does. m is the model of the options: a
// select that has none can't tell a value that is taken from a mistake in another table, so its error stays as it is.
// So does an error that the application gave a status of its own.
func (c *creating) fail(r *web.Request, m reflect.Type, err error) *web.Response {
	if m == nil || web.StatusOf(err) < 500 {
		return web.Fail(err)
	}
	index := takenIndex(r, tableOf(m), err)
	if index == nil {
		return web.Fail(err)
	}
	return taken(r, index, c.Fields, func(Field) bool { return true })
}

// taken says that a value of the index is in use, under each of its fields that is shown, or else of the whole form.
func taken(r *web.Request, index *db.IndexInfo, fields []Field, shown func(Field) bool) *web.Response {
	said := say(r, "server.taken")
	wrong := map[string][]string{}
	for _, f := range fields {
		if slices.Contains(index.Columns, f.Key) && shown(f) {
			wrong[f.Key] = []string{said}
		}
	}
	if len(wrong) == 0 {
		wrong["form"] = []string{said}
	}
	return web.JSON(map[string]any{"message": said, "errors": wrong}).WithStatus(422)
}
