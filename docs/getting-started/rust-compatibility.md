# Rust installation compatibility

Larakit 0.4.0's installer added the same dependency to every Rust app and reported success after writing
the panel. The crate depended on Laravel Rust 0.2 through both the facade and the HTTP crate. Cargo
can resolve 0.1 and 0.2 in the same application, where each version owns distinct request, route,
model and provider types. Type errors cascade when generated code passes those types across the
boundary. The extra framework family also expands the compile graph. Changing the application's
framework dependency to make Cargo unify the graph would require migrating the host application.
[Laravel Rust upgrade guide](https://github.com/laravel/rust-framework/blob/0.x/UPGRADE.md)
[Laravel Rust application releases](https://github.com/laravel/rust/releases)

Building Larakit against Laravel Rust 0.1.6 alone isolated a second issue. Laravel 0.1's
`migrations!` returns a value from a path. The 0.2 macro declares a named function.
The compatibility distribution adapts the package's own migration registration and preserves
the SQL schema, migration names and the application's own migration registration.

Compiling against each published patch found another compatibility boundary. Laravel Rust 0.1.0
and 0.1.1 lack `Expr::contains`, which Larakit uses for escaped, case-insensitive folded search.
Version 0.1.0 also lacks the decimal conversion methods used for table summaries. The legacy
manifest requires 0.1.2 and the installer rejects older versions before editing the app. Both
framework lines declare Rust 1.99 as their minimum.

| Laravel Rust | Distribution | Rust floor |
| --- | --- | --- |
| 0.1.2 through 0.1.6 | `larakit-laravel-01`, imported as `larakit` | 1.99 |
| 0.2.0 | `larakit` | 1.99 |

The Rust package, generated plugin template, and installer previously assumed the same framework
version. The plugin template remains an explicit Laravel Rust 0.2 template. The app installer
selects a package from the resolved framework version, delegates manifest edits to Cargo, checks
the framework package ID before and after, and runs a locked check for the selected app. This
uses the project's existing configuration and Cargo caches. Cargo may resolve additional
dependencies and compile them on the first check. The CLI keeps existing compatible dependencies
and can replace the plain registry entry written by the prior installer if its managed panel is
present and its resolved framework differs from the app's.

Local verification passed for each listed patch on Rust 1.99.0 and 1.100.1, including repair of a
previous 0.4.0 install and a workspace with an inherited framework dependency. The staged
compatibility crate also passed Cargo package verification.

CI checks real SQLite-enabled consumer projects on each listed patch with Rust 1.99 and stable.
It exercises role-enabled installation, verifies a single framework package, and checks that a
retry preserves the lockfile. The legacy Rust suite exercises role migrations and panel behavior.
CLI tests additionally cover rollback on compilation failure and unsupported framework releases.
Cargo check verifies the app's default build configuration. Installation does not run migrations
or exercise custom app feature combinations, database servers, custom registries or framework forks.
The compatibility crate is staged from the main source during release and must be published before
the updated CLI.
