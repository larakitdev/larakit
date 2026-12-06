//! Larakit's example plugin: ratings as stars. It uses only Larakit's public API.
//!
//! Its browser part is the npm package `@larakit/plugin-stars`, which the application passes to
//! `larakit({ plugins: [stars()] })` in `resources/js/app.tsx`.
use std::future::Future;
use std::sync::Arc;

use larakit::{Page, Plugin, Preset, Tokens, custom_widget};
use laravel::http::Json;
use serde_json::json;

fn tokens(pairs: &[(&str, &str)]) -> Tokens {
    pairs
        .iter()
        .map(|(k, v)| (k.to_string(), v.to_string()))
        .collect()
}

/// Shows ratings as stars: a column and a field type `stars/stars`, a dashboard widget `stars/average`, the page
/// `/{panel}/stars/ratings` with a button in the topbar, and a table without rows says so with a star. `average` is
/// what the widget and the page show.
pub fn plugin<F>(average: impl Fn() -> F + Send + Sync + 'static) -> Plugin
where
    F: Future<Output = laravel::Result<f64>> + Send + 'static,
{
    let average = Arc::new(average);
    let data = move || {
        let average = average();
        async move { Ok(json!({ "average": average.await?, "max": 5 })) }
    };
    Plugin::new(include_str!("../larakit.json"))
        .widget(custom_widget(
            "stars/average",
            "stars-average",
            "Average rating",
            data.clone(),
        ))
        .page(Page::new("ratings", "Ratings").load(data).icon("star"))
        .preset(
            "night",
            Preset {
                tokens: tokens(&[("primary", "#7c3aed"), ("radius", "1rem")]),
                dark: tokens(&[
                    ("primary", "#a78bfa"),
                    ("on-primary", "#1e1b4b"),
                    ("bg", "#0b0a1a"),
                    ("surface", "#17152b"),
                ]),
                ..Preset::default()
            },
        )
        .routes(|route, prefix| {
            route.get(&format!("{prefix}/about"), || async {
                Json(json!({ "name": "Stars" }))
            });
            route.post(&format!("{prefix}/thanks"), || async {
                Json(json!({ "message": "Thank you" }))
            });
        })
}

#[cfg(test)]
mod tests {
    #[test]
    fn the_plugin_checks() {
        assert_eq!(super::plugin(|| async { Ok(4.0) }).check(), Ok(()));
    }

    /// `larakit.json` here is a copy of `../larakit.json`, which the Go module copies too.
    #[test]
    fn the_manifest_is_the_repositorys_own() {
        let Ok(shared) =
            std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../larakit.json"))
        else {
            return; // The shared larakit.json is in the Larakit repository.
        };
        assert_eq!(
            shared,
            include_str!("../larakit.json"),
            "copy ../larakit.json again"
        );
    }
}
