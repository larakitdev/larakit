# Releasing

Larakit ships three packages from this repository, all with the same version:

| Package | Where | Version lives in |
|---|---|---|
| `larakit` (Rust crate) | crates.io | `rust/Cargo.toml` |
| `larakit` (the command) | npm | `cli/package.json` |
| `github.com/larakitdev/larakit-go` | the Go proxy, from a tag of larakit-go | split repository tag |

The `go` and `rust` folders are copied to the read-only repositories
[larakit-go](https://github.com/larakitdev/larakit-go) and [larakit-rust](https://github.com/larakitdev/larakit-rust)
by `.github/workflows/split.yml`, on every push to `main` and every `v*` tag. The workflow needs a `SPLIT_TOKEN`
secret: a token that may write to both repositories.

## Versions

Versions have no `-beta` or other suffix: `0.1.0`, `0.1.1`, `0.2.0`. Until 1.0, every version counts as a preview, so
the suffix says nothing. A version that changes the API raises the minor number (`0.2.0`); one that only fixes raises
the last (`0.1.1`). Earlier versions were `0.1.0-beta.1` and `0.1.0-beta.2`, which come before `0.1.0`.

## Before

1. Every release version above is the same, `VERSION` in `cli/install.js` names the coordinated Go and Rust packages to install, and `CHANGELOG.md` has a section for it with today's date.
2. `bun run test && bun run build` in `ui` passes: the packages' tests and types, and the locale copies in `go`, `rust` and `cli` match `ui/locales`.
3. CI is green on `main`, on SQLite, PostgreSQL and MySQL. Run the real starter lifecycle against the checkout with `LARAKIT_INSTALL_MATRIX=all LARAKIT_INSTALL_LOCAL=1 bun run test install-lifecycle.test.js` from `cli/`.

## Publish

Do these in order: the command installs the crate, so the crate goes first.

1. Tag the commit. The Split workflow gives larakit-go and larakit-rust the same tag, which publishes the Go
   package:

   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   ```

2. Publish the crate from `rust`: `cargo publish --features laravel-rust/database-sqlite`. Laravel Rust builds only
   with a database driver, so the check before the upload needs one; applications turn on their own.
3. Wait for both registries to serve the exact backend versions. Check `cargo info larakit@<version>` and
   `GOPROXY=https://proxy.golang.org go mod download github.com/larakitdev/larakit-go@v<version>`.
   From `cli/`, run `LARAKIT_INSTALL_MATRIX=all bun run test install-lifecycle.test.js` against those packages.
4. Publish the command from `cli`: `bun publish`.
5. Make a GitHub release from the tag, with the changelog's section as its notes. Mark it as the latest release,
   not as a pre-release.

## After

In a new Laravel Go project and a new Laravel Rust project, run `bunx larakit install`, start the application and
open `/admin`. A published version can't be replaced: if something is wrong, publish the next one.
