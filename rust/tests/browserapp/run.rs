//! The test application with its own sign-in and roles, for the tests that open the panel in a real browser
//! (browser/). It is the same panel as go/internal/browserapp. Its passwords are in this folder: run it only on your
//! own machine.
#[path = "../testapp/app.rs"]
#[allow(dead_code)]
mod app;

use laravel::http::Request;
use laravel::inertia;

mod members {
    use laravel::auth::{Authenticatable, RememberToken};
    use laravel::hash::PasswordHash;
    use laravel::model::model;
    use laravel::time::Timestamp;

    /// Someone who signs in to the panel.
    #[model]
    #[derive(Authenticatable)]
    pub struct Member {
        pub id: i64,
        pub name: String,
        pub email: String,
        #[serde(skip)]
        pub password: PasswordHash,
        #[serde(skip)]
        pub remember_token: Option<RememberToken>,
        pub created_at: Timestamp,
        pub updated_at: Timestamp,
    }
}

use members::Member;

laravel::db::migrations!(fn member_migrations = "tests/browserapp/migrations");

struct Pages;

impl inertia::Middleware for Pages {}

fn main() -> std::process::ExitCode {
    let roles =
        larakit::Roles::new(
            |request: Request| async move { Ok(larakit::user_id(&request).map(str::to_owned)) },
        )
        .super_admins(["1"]);
    let panel = app::panel_of(|request| larakit::user_id(request).is_some(), false)
        .auth(larakit::auth::<Member>())
        .screen(app::users())
        .roles(roles)
        .roles_screen();
    app::configure_with(panel)
        .with_migrations(member_migrations())
        .with_auth(|auth, _| {
            auth.session::<laravel::model::Users<Member>>();
        })
        .with_routing(|routing, _| {
            routing.health("/up");
        })
        .with_middleware(|middleware, _| {
            middleware.web(|web| {
                web.append(inertia::middleware(Pages));
            });
        })
        .run()
}
