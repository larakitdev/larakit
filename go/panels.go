package larakit

import (
	"context"
	"fmt"
	"strings"

	laravel "go.laravel.com"
)

// panels are the application's registered panels, for code that runs outside their routes. They belong to the
// application and not to the process, which may run several, as tests do.
type panels struct{ all []*Panel }

// panelAt is the panel registered at path. It panics when the application has no panel at all.
func panelAt(ctx context.Context, path string) (*Panel, error) {
	var paths []string
	for _, p := range laravel.ServicesOf[*panels](ctx).all {
		if p.Path == path {
			return p, nil
		}
		paths = append(paths, p.Path)
	}
	return nil, fmt.Errorf("there is no panel at %q, only at %s", path, strings.Join(paths, ", "))
}
