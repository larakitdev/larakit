package larakit_test

import (
	"errors"
	"fmt"
	"net/http"
	"testing"

	larakit "github.com/larakitdev/larakit-go"
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/routing"
	"go.laravel.com/web"
	"go.laravel.com/webtest"
)

// Customer signs in to the application, and not to the panel.
type Customer struct{ Member }

// callbackClient is the test panel with its own sign-in page, and the application's route GET /callback, which
// answers with finish.
func callbackClient(t *testing.T, onSignIn func(r *web.Request, user any) error, finish web.Handler, options ...laraveltest.Option) *laraveltest.Client {
	t.Helper()
	c := client(t, func(o *laravel.Options) {
		withInertia(o)
		withAuth(o, func(p *larakit.Panel) { p.Auth.(*larakit.AuthPages).OnSignIn(onSignIn) })
		o.Routes.Web = func(route *routing.Router, _ *config.Config) { route.Get("/callback", finish) }
	}, options...)
	seedMembers(t, c.Context())
	return c.WithoutRedirects()
}

// ada is who the application's callback found.
func ada(r *web.Request) (*Member, error) {
	member, err := model.Query[Member]().WhereEq("email", "ada@example.com").First(r.Context())
	return &member, err
}

// finishForAda is a callback that finishes Ada's sign-in to the panel.
func finishForAda(remember bool) web.Handler {
	return func(r *web.Request) *web.Response {
		member, err := ada(r)
		if err != nil {
			return web.Fail(err)
		}
		return larakit.FinishSignIn(r, "/admin", member, remember)
	}
}

// remembered is whether an answer leaves the browser a cookie that signs in again.
func remembered(answer *webtest.Response) bool {
	cookie := answer.Cookie("remember_web")
	return cookie != nil && cookie.MaxAge > 0
}

func TestFinishSignInRunsOnSignIn(t *testing.T) {
	var signedIn []string
	c := callbackClient(t, func(r *web.Request, user any) error {
		if !auth.Check(r) {
			t.Error("the session doesn't hold the user yet")
		}
		signedIn = append(signedIn, user.(*Member).Email)
		return nil
	}, finishForAda(false))
	answer := c.Get("/callback").AssertStatus(http.StatusFound)
	if to := pathOf(answer.Header.Get("Location")); to != "/admin" {
		t.Errorf("the callback goes to %q", to)
	}
	c.GetJSON("/admin/api/panel").AssertOK()
	if len(signedIn) != 1 || signedIn[0] != "ada@example.com" {
		t.Errorf("the hook ran for %v", signedIn)
	}
}

func TestFinishSignInFailsWithTheHook(t *testing.T) {
	c := callbackClient(t, func(*web.Request, any) error { return errors.New("no last login") }, finishForAda(true))
	failed := c.Get("/callback").AssertStatus(http.StatusInternalServerError)
	if remembered(failed) {
		t.Error("the browser still has a cookie that signs in")
	}
	c.GetJSON("/admin/api/panel").AssertUnauthorized()
}

// What breaks the hook, such as a database that takes no writes, may break signing out too.
func TestFinishSignInFailsWithTheHookWhileTheUsersCannotChange(t *testing.T) {
	c := callbackClient(t, func(*web.Request, any) error { return errors.New("no last login") }, finishForAda(true),
		laraveltest.Env(map[string]string{"DATABASE_URL": "sqlite::memory:"}))
	for _, query := range []string{
		"UPDATE members SET remember_token = 'kept'",
		"CREATE TRIGGER read_only BEFORE UPDATE ON members BEGIN SELECT RAISE(ABORT, 'read only'); END",
	} {
		if _, err := db.Exec(c.Context(), query); err != nil {
			t.Fatal(err)
		}
	}
	failed := c.Get("/callback").AssertStatus(http.StatusInternalServerError)
	if remembered(failed) {
		t.Error("the browser still has a cookie that signs in")
	}
	c.GetJSON("/admin/api/panel").AssertUnauthorized()
}

// Each is found before anyone is signed in, and says what is wrong.
func TestFinishSignInRefusesAWrongCall(t *testing.T) {
	for name, wrong := range map[string]struct {
		call func(r *web.Request, member *Member) *web.Response
		says string
	}{
		"no panel there": {func(r *web.Request, member *Member) *web.Response {
			return larakit.FinishSignIn(r, "/nowhere", member, false)
		}, `larakit: FinishSignIn: there is no panel at "/nowhere", only at /admin`},
		"a trailing slash": {func(r *web.Request, member *Member) *web.Response {
			return larakit.FinishSignIn(r, "/admin/", member, false)
		}, `larakit: FinishSignIn: there is no panel at "/admin/", only at /admin`},
		"another user type": {func(r *web.Request, member *Member) *web.Response {
			return larakit.FinishSignIn(r, "/admin", &Customer{*member}, false)
		}, "larakit: FinishSignIn: the panel at /admin signs in larakit_test.Member, not larakit_test.Customer"},
		"nobody": {func(r *web.Request, _ *Member) *web.Response {
			return larakit.FinishSignIn[Member](r, "/admin", nil, false)
		}, "larakit: FinishSignIn: no user was given"},
	} {
		t.Run(name, func(t *testing.T) {
			c := callbackClient(t, func(*web.Request, any) error {
				t.Error("the hook ran")
				return nil
			}, func(r *web.Request) *web.Response {
				member, err := ada(r)
				if err != nil {
					return web.Fail(err)
				}
				return wrong.call(r, member)
			})
			c.Get("/callback").AssertStatus(http.StatusInternalServerError).
				AssertReportedWhere(func(err error) bool { return err.Error() == wrong.says })
			c.GetJSON("/admin/api/panel").AssertUnauthorized()
		})
	}
}

// An application may leave its panel out, such as on some servers, and keep the callback.
func TestFinishSignInWithoutAnyPanel(t *testing.T) {
	c := laraveltest.New(t, laravel.Options{Routes: laravel.Routes{Web: func(route *routing.Router, _ *config.Config) {
		route.Get("/callback", func(r *web.Request) *web.Response {
			return larakit.FinishSignIn(r, "/admin", &Member{}, false)
		})
	}}})
	c.Get("/callback").AssertStatus(http.StatusInternalServerError).AssertReportedWhere(func(err error) bool {
		return err.Error() == `larakit: FinishSignIn: there is no panel at "/admin": the application has none`
	})
}

func TestFinishSignInNeedsAPanelWithItsOwnSignIn(t *testing.T) {
	c := signInApp(t, "app")
	c.Get("/auth/example/callback").AssertStatus(http.StatusInternalServerError).AssertReportedWhere(func(err error) bool {
		return err.Error() == "larakit: FinishSignIn: the panel at /admin has no sign-in pages of its own, so sign in with the framework's login"
	})
}

func TestFinishSignInReplacesWhoIsSignedIn(t *testing.T) {
	var signedIn []string
	c := callbackClient(t, func(_ *web.Request, user any) error {
		signedIn = append(signedIn, user.(*Member).Name)
		return nil
	}, finishForAda(false))
	c.PostJSON("/admin/api/auth/login", map[string]any{"email": "bob@example.com", "password": "password"}).AssertOK()
	c.Get("/callback").AssertStatus(http.StatusFound)
	profile := c.GetJSON("/admin/api/profile").AssertOK().JSON[map[string]any]()
	if profile["email"] != "ada@example.com" {
		t.Errorf("the session holds %v", profile["email"])
	}
	if len(signedIn) != 2 || signedIn[1] != "Ada" {
		t.Errorf("the hook ran for %v", signedIn)
	}
}

func TestFinishSignInRemembers(t *testing.T) {
	for _, remember := range []bool{true, false} {
		// A test of its own, so its transaction is over before the next one adds the same members.
		t.Run(fmt.Sprintf("remember %v", remember), func(t *testing.T) {
			c := callbackClient(t, nil, finishForAda(remember))
			answer := c.Get("/callback").AssertStatus(http.StatusFound)
			if kept := remembered(answer); kept != remember {
				t.Errorf("the cookie is there: %v", kept)
			}
		})
	}
}
