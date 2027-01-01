package larakit

import (
	"errors"
	"fmt"
	"reflect"

	"go.laravel.com/auth"
	"go.laravel.com/web"
)

// FinishSignIn ends a sign-in that the application did itself, such as the callback of a sign-in with Google, once
// it has found the user. It signs them in, runs [AuthPages.OnSignIn], and sends them to the page of the panel they
// first opened, or else to the panel:
//
//	return larakit.FinishSignIn(r, "/admin", &user, false)
//
// path is the panel's, and remember keeps the user signed in, as with auth.Login. When OnSignIn fails, the user is
// signed back out and the error is the response. It is also an error, with nobody signed in, when no panel is at
// path, when that panel has no sign-in pages of its own ([Auth]), and when the user isn't of their type.
//
// It doesn't check who may enter: [Panel.Access] does, on the next request. A callback that ends with the
// framework's own login works too, but doesn't run OnSignIn.
func FinishSignIn[U auth.Authenticatable](r *web.Request, path string, user *U, remember bool) *web.Response {
	a, err := pagesFor[U](r, path)
	if err == nil && user == nil {
		err = errors.New("no user was given")
	}
	if err != nil {
		return web.Fail(fmt.Errorf("larakit: FinishSignIn: %w", err))
	}
	if err := a.finish(r, user, remember); err != nil {
		return web.Fail(err)
	}
	return web.Redirect(intended(r, path))
}

// pagesFor are the sign-in pages of the panel at path, which sign in users of type U.
func pagesFor[U auth.Authenticatable](r *web.Request, path string) (*AuthPages, error) {
	p, err := panelAt(r.Context(), path)
	if err != nil {
		return nil, err
	}
	a := p.pages()
	if a == nil {
		return nil, fmt.Errorf("the panel at %s has no sign-in pages of its own, so sign in with the framework's login", path)
	}
	if given := reflect.TypeFor[U](); given != a.userType {
		return nil, fmt.Errorf("the panel at %s signs in %s, not %s", path, a.userType, given)
	}
	return a, nil
}

// finish signs user in and runs the hook, whose error signs them back out. Every sign-in to the panel ends here.
func (a *AuthPages) finish(r *web.Request, user any, remember bool) error {
	if err := a.signIn(r, user, remember); err != nil {
		return err
	}
	if a.onSignIn == nil {
		return nil
	}
	if err := a.onSignIn(r, user); err != nil {
		// Not auth.Logout, which first writes to the user: when that fails, it leaves them signed in.
		return errors.Join(err, auth.LogoutCurrentDevice(r))
	}
	return nil
}
