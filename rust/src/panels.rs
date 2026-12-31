//! The application's registered panels, for code that runs outside their routes.

use crate::Panel;
use crate::auth::AuthPages;

/// They belong to the application and not to the process, which may run several, as tests do.
#[derive(Default)]
pub(crate) struct Panels(Vec<Registered>);

#[derive(Clone)]
pub(crate) struct Registered {
    path: String,
    /// The panel's own sign-in pages, if it has them.
    pub(crate) pages: Option<AuthPages>,
}

impl Panels {
    pub(crate) fn add(&mut self, panel: &Panel) {
        self.0.push(Registered {
            path: panel.path.clone(),
            pages: panel.pages().cloned(),
        });
    }

    fn at(&self, path: &str) -> Result<Registered, String> {
        if let Some(found) = self.0.iter().find(|p| p.path == path) {
            return Ok(found.clone());
        }
        let paths: Vec<_> = self.0.iter().map(|p| p.path.as_str()).collect();
        Err(format!(
            "there is no panel at {path:?}, only at {}",
            paths.join(", ")
        ))
    }
}

/// The panel registered at `path`, or what to say when there is none.
pub(crate) async fn panel_at(path: &str) -> Result<Registered, String> {
    // The only way this fails is that no panel registered itself.
    let panels = laravel::resolve::<Panels>()
        .await
        .map_err(|_| format!("there is no panel at {path:?}: the application has none"))?;
    panels.at(path)
}
