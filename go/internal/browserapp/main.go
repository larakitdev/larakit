// Command browserapp is the test application with its own sign-in and roles, for the tests that open the panel in a
// real browser (browser/). It is the same panel as rust/tests/browserapp. Its passwords are in this file: run it only
// on your own machine.
package main

import (
	"context"
	"embed"
	"io/fs"
	"strconv"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"github.com/larakitdev/larakit-go/internal/testapp/app"
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/schema"
	"go.laravel.com/web"
)

// Member is someone who signs in to the panel.
type Member struct {
	ID            int64
	Name          string
	Email         string
	Password      string  `json:"-"`
	RememberToken *string `json:"-"`
	CreatedAt     time.Time
	UpdatedAt     time.Time
}

func (m Member) AuthIdentifier() string { return strconv.FormatInt(m.ID, 10) }
func (m Member) AuthPassword() string   { return m.Password }
func (m Member) AuthRememberToken() string {
	if m.RememberToken == nil {
		return ""
	}
	return *m.RememberToken
}

// createMembers adds the members and Ada, who signs in with "password".
var createMembers = db.Migration{Name: "2026_12_30_000001_create_members", Run: func(ctx context.Context) error {
	if err := schema.Create(ctx, "members", func(t *schema.Blueprint) {
		t.ID()
		t.String("name")
		t.String("email").Unique()
		t.String("password")
		t.RememberToken()
		t.Timestamps()
	}); err != nil {
		return err
	}
	password, err := hash.Make(ctx, "password")
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	return db.Table("members").Insert(ctx, db.Values{
		"name": "Ada Lovelace", "email": "ada@example.com", "password": password, "created_at": now, "updated_at": now,
	})
}}

//go:embed views
var views embed.FS

func options() laravel.Options {
	o := app.Options()
	p := o.Packages[0].(*larakit.Panel)
	p.Access = func(r *web.Request) bool { return auth.Check(r) }
	p.User = nil
	p.Auth = larakit.Auth[Member]()
	p.Roles = &larakit.Roles{
		User: func(ctx context.Context) string {
			if m := auth.User[Member](ctx.(*web.Request)); m != nil {
				return m.AuthIdentifier()
			}
			return ""
		},
		SuperAdmins: []string{"1"},
	}
	p.Screens = append(p.Screens, app.Users())
	p.RolesScreen()

	before := o.Middleware
	o.Middleware = func(m *laravel.Middleware, cfg *config.Config) {
		before(m, cfg)
		m.Web.Append(auth.Session[Member]{})
		m.Web.Append(inertia.Middleware{})
	}
	o.Migrations = append(o.Migrations, createMembers)
	o.Routes.Health = "/up"
	sub, err := fs.Sub(views, "views")
	if err != nil {
		panic(err)
	}
	o.Views = sub
	return o
}

func main() { laravel.Run(options()) }
