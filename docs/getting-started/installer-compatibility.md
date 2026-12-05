---
title: Installer compatibility
description: Supported Laravel starters, dependency resolution and installation recovery.
---

# Installer compatibility

| Project | Supported framework | Minimum toolchain declared by Larakit |
|---|---|---|
| Laravel Go | `go.laravel.com` 0.2.x | Go 1.27.3 |
| Laravel Rust | `laravel-rust` 0.2.x | Rust and Cargo 1.99 |

The lifecycle suite installs the packed CLI with Bun into both official **v0.2.0** starters. It applies application
and Larakit role migrations to SQLite, checks that a repeat finds zero pending migrations, and verifies that declining
migrations leaves the database untouched. It also verifies that Laravel rejects an unconfirmed production migration. The CI matrix runs these tests against published dependencies and against
the repository checkout, on the minimum toolchains and their current releases. Backend CI separately exercises
SQLite, PostgreSQL and MySQL.

The official Go **v0.1.1** and Rust **v0.1.3** starters are checked for a clean rejection. Within the currently
supported 0.2 line, v0.2.0 is the framework release exercised by the suite. Older framework lines need an application
upgrade. Go selects one version of each module for a build and can otherwise raise the app to an incompatible version
through a new package requirement. Cargo can resolve both Rust framework lines in one graph, but provider, request
and migration types from different framework copies cannot be used interchangeably. Laravel Rust 0.2 also changed
migration declarations to a module-level function. The installer leaves application migration sources and framework
upgrades to the project's own upgrade process.

- [Laravel Go upgrade guide](https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md)
- [Laravel Rust upgrade guide](https://github.com/laravel/rust-framework/blob/0.x/UPGRADE.md)
- [Laravel Rust starter v0.2.0 release](https://github.com/laravel/rust/releases/tag/v0.2.0)

## What changed

| Finding | Resolution |
|---|---|
| The installer requested Rust Larakit 0.3.0, which the registry did not serve, while Go let a later manual `go mod tidy` select a release. | First installs select the coordinated Go and Rust 0.4.0 packages. Existing requirements are preserved, with an explicitly listed repair for the unpublished Rust dependency left by the prior installer. The release procedure checks availability and tests both packages before the CLI is published. |
| Go can have a framework module and a driver import with missing driver checksums. The default read-only build mode then fails. | The installer adds the Larakit dependency through Go tooling and lets non-vendored, single-module builds resolve needed graph entries. It respects an explicit Go module mode and workspace rules. |
| A package build could succeed independently of the generated application's provider registration and migrations. | The installer compiles the application itself. The packed CLI tests build real starters, simulate a broken build and a failed migration, and verify recovery before retrying. |
| The published Rust build script asked Cargo to watch integration test fixtures absent from the crate archive. Cargo marked the missing directory dirty on subsequent builds. | The build script watches the fixtures only when they are present. Role migrations remain tracked. This change takes effect for local checkouts and newly published crate versions. |
| Incomplete installs could leave generated panel files, or repeat installs could skip dependency and migration work. | Pre-migration errors restore installer-written files and the dependency manifests, lockfiles and sums. After migration begins, existing files remain in place so the database error can be corrected and the native migrator can resume. |

## Custom projects

- The installer recognizes the official starter bootstraps and common variations. A custom provider function, module
  layout, or Go entry point may need manual registration. Use [the manual setup](installation.md#by-hand) when the CLI
  cannot identify a safe edit.
- Go vendoring remains project-managed. Add the Larakit requirement and refresh the vendor tree before invoking the
  installer in a vendored project. For an alternate Go module file, run install from the primary module configuration.
- In a Cargo package with multiple binaries, set `default-run` before automatic migrations, or run the Laravel
  executable's `migrate` command yourself. Rust uses `cargo run` for migrations so the project's Cargo runner and
  runtime configuration apply.
- Database servers, credentials, frontend bundles, and existing environment files remain project-managed. The
  installer can write a new starter `.env` and uses the database already configured by the application.
- The installer preserves Laravel's production confirmation. It never invokes `--force`, `migrate:fresh`, or seeders.
- If an interrupted process leaves `.larakit-install.lock`, check that the installer is no longer active before
  removing the lock and retrying. Earlier work by build scripts or migrations is outside installer rollback.
