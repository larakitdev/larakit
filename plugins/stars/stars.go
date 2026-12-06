// Package stars is Larakit's example plugin: ratings as stars. It uses only Larakit's public API.
//
// Its browser part is the ui folder next to it, which the application copies to resources/js/larakit/plugins/stars
// and passes to larakit({ plugins: [stars()] }) in resources/js/app.tsx.
package stars

import (
	"context"
	_ "embed"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

//go:embed larakit.json
var manifest []byte

// Plugin shows ratings as stars: a column and a field type stars/stars, a dashboard widget stars/average, the page
// /{panel}/stars/ratings with a button in the topbar, and a table without rows says so with a star. average is what
// the widget and the page show.
func Plugin(average func(ctx context.Context) (float64, error)) *larakit.Plugin {
	data := func(ctx context.Context) (map[string]any, error) {
		n, err := average(ctx)
		return map[string]any{"average": n, "max": 5}, err
	}
	return &larakit.Plugin{
		Manifest: manifest,
		Dashboard: []*larakit.Widget{
			larakit.CustomWidget("stars/average", "stars-average", "Average rating", data),
		},
		Pages: []*larakit.Page{larakit.NewPage("ratings", "Ratings").Load(data).Icon("star")},
		Presets: map[string]larakit.Preset{
			"night": {
				Tokens: map[string]string{"primary": "#7c3aed", "radius": "1rem"},
				Dark:   map[string]string{"primary": "#a78bfa", "on-primary": "#1e1b4b", "bg": "#0b0a1a", "surface": "#17152b"},
			},
		},
		Routes: func(route *routing.Router, prefix string) {
			route.Get(prefix+"/about", func(*web.Request) *web.Response { return web.JSON(map[string]string{"name": "Stars"}) })
			route.Post(prefix+"/thanks", func(*web.Request) *web.Response { return web.JSON(map[string]string{"message": "Thank you"}) })
		},
	}
}
