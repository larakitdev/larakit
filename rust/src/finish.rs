//! The end of a sign-in that the application did itself.

use laravel::auth::Authenticatable;
use laravel::http::{IntoResponse, Redirect, Request, Response};

use crate::auth::{AuthPages, intended};
use crate::panels::panel_at;

/// Ends a sign-in that the application did itself, such as the callback of a sign-in with Google,
/// once it has found the user. It signs them in, runs [`AuthPages::on_sign_in`], and sends them to
/// the page of the panel they first opened, or else to the panel:
///
/// ```ignore
/// larakit::finish_sign_in(request, "/admin", user, false).await
/// ```
///
/// `path` is the panel's, and `remember` keeps the user signed in, as with the framework's login.
/// It doesn't check who may enter: the panel's access check does, on the next request. A callback
/// that ends with the framework's own login works too, but doesn't run `on_sign_in`.
///
/// # Errors
///
/// When `on_sign_in` fails, the user is signed back out and its error is given. It is also an error,
/// with nobody signed in, when no panel is at `path`, when that panel has no sign-in pages of its
/// own ([`auth`](crate::auth())), and when the user isn't of their type.
pub async fn finish_sign_in<U: Authenticatable>(
    request: Request,
    path: &str,
    user: U,
    remember: bool,
) -> laravel::Result<Response> {
    let pages = pages_for::<U>(path)
        .await?
        .map_err(|wrong| laravel::Error::msg(format!("larakit: finish_sign_in: {wrong}")))?;
    let session = request.session().ok().cloned();
    pages.finish(request, Box::new(user), remember).await?;
    Ok(Redirect::to(intended(session, path)).into_response())
}

/// The sign-in pages of the panel at `path`, which sign in users of type `U`, or what is wrong.
async fn pages_for<U: Authenticatable>(path: &str) -> laravel::Result<Result<AuthPages, String>> {
    Ok(panel_at(path).await?.and_then(|panel| {
        let pages = panel.pages.ok_or_else(|| {
            format!("the panel at {path} has no sign-in pages of its own, so sign in with the framework's login")
        })?;
        pages
            .check_user::<U>()
            .map_err(|types| format!("the panel at {path} signs in {types}"))?;
        Ok(pages)
    }))
}
