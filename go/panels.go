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

// registeredPanels are the panels of the application that ctx carries, or none.
func registeredPanels(ctx context.Context) (all []*Panel) {
	// The framework has no question for whether a service is there, only this panic. Any other panic goes on, such
	// as that of a ctx without an application.
	defer func() {
		if problem := recover(); problem != nil {
			if text, ok := problem.(string); !ok || !strings.Contains(text, "has no services of type") {
				panic(problem)
			}
		}
	}()
	return laravel.ServicesOf[*panels](ctx).all
}

// panelAt is the panel registered at path.
func panelAt(ctx context.Context, path string) (*Panel, error) {
	var paths []string
	for _, p := range registeredPanels(ctx) {
		if p.Path == path {
			return p, nil
		}
		paths = append(paths, p.Path)
	}
	if len(paths) == 0 {
		return nil, fmt.Errorf("there is no panel at %q: the application has none", path)
	}
	return nil, fmt.Errorf("there is no panel at %q, only at %s", path, strings.Join(paths, ", "))
}
