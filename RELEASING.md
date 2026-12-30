# Releasing

Larakit ships five packages from this repository, all with the same version:

| Package | Where | Version lives in |
|---|---|---|
| `larakit` (Rust crate) | crates.io | `rust/Cargo.toml` |
| `github.com/larakitdev/larakit-go` | the Go proxy, from a tag of larakit-go | split repository tag |
| `@larakit/core` | npm | `ui/packages/core/package.json` |
| `@larakit/react` | npm | `ui/packages/react/package.json` (and its `@larakit/core` peer dependency) |
| `larakit` (the command) | npm | `cli/package.json` and `VERSION` in `cli/install.js` |

The npm packages are published as their TypeScript sources: the application's Vite build compiles them, so there
is nothing to bundle or pack first.

The `go` and `rust` folders are copied to the read-only repositories
[larakit-go](https://github.com/larakitdev/larakit-go) and [larakit-rust](https://github.com/larakitdev/larakit-rust)
by `.github/workflows/split.yml`, on every push to `main` and every `v*` tag. The workflow needs a `SPLIT_TOKEN`
secret: a token that may write to both repositories.

## Versions

Versions have no `-beta` or other suffix: `0.1.0`, `0.1.1`, `0.2.0`. Until 1.0, every version counts as a preview, so
the suffix says nothing. A version that changes the API raises the minor number (`0.2.0`); one that only fixes raises
the last (`0.1.1`). Earlier versions were `0.1.0-beta.1` and `0.1.0-beta.2`, which come before `0.1.0`.

## Before

1. Every release version above is the same, `VERSION` in `cli/install.js` names the coordinated packages to install,
   `plugins/stars` requires that version, and `CHANGELOG.md` has a section for it with today's date.
2. `bun run test && bun run build` in `ui` passes: the packages' tests and types, and the locale copies in `go`, `rust` and `cli` match `ui/locales`.
3. `node docs/languages.mjs check` passes, and the Go and Rust tests compile every example of the docs.
4. CI is green on `main`, on SQLite, PostgreSQL and MySQL. Run the real starter lifecycle against the checkout with `LARAKIT_INSTALL_MATRIX=all LARAKIT_INSTALL_LOCAL=1 bun run test install-lifecycle.test.js` from `cli/`.
5. The panel's tests in a real browser pass in Chromium, Firefox and WebKit, on the Go and the Rust application. A pull
   request runs them in Chromium only: start the CI workflow by hand on the release's branch, which runs all three. A
   failed job keeps screenshots and traces of what failed.

## Publish

Pushing the tag (step 1) publishes everything: the Split workflow the Go package, and
`.github/workflows/publish.yml` the crate, the frontend packages and, once those install into new Laravel projects, the
command. Only the GitHub release (step 6) is made by hand. The workflow needs two secrets: `NPM_TOKEN`, a granular npm
token that may write to `larakit` and `@larakit/*` and skips two-factor authentication, and `CARGO_REGISTRY_TOKEN`, a
crates.io token with `publish-update` for `larakit`.

Before the tag, run the Publish workflow by hand on `main`: it checks the secrets and the packages, and publishes
nothing. When a run fails halfway, run its failed jobs again: what is published already is skipped.

By hand, do these in order: the command installs the crate, the module and the npm packages, so they go first.

1. Tag the commit. The Split workflow gives larakit-go and larakit-rust the same tag, which publishes the Go
   package:

   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   ```

2. Publish the crate from `rust`: `cargo publish --features laravel-rust/database-sqlite`. Laravel Rust builds only
   with a database driver, so the check before the upload needs one; applications turn on their own.
3. Publish the frontend packages, `@larakit/core` first: `bun publish` in `ui/packages/core`, then in
   `ui/packages/react`.
4. Wait for every registry to serve the exact versions. Check `cargo info larakit@<version>`,
   `GOPROXY=https://proxy.golang.org go mod download github.com/larakitdev/larakit-go@v<version>` and
   `npm view @larakit/react@<version>`. From `cli/`, run `LARAKIT_INSTALL_MATRIX=all bun run test
   install-lifecycle.test.js` against those packages.
5. Publish the command from `cli`: `bun publish`.
6. Make a GitHub release from the tag, with the changelog's section as its notes. Mark it as the latest release,
   not as a pre-release.

## After

In a new Laravel Go project and a new Laravel Rust project, run `npx larakit install`, start the application and
open `/admin`. Upgrade a copy of an application on the previous version with `npx larakit upgrade` too. Tag
`plugins/stars/v<version>` when the example plugin changed, so applications can require it. A published version can't be replaced: if something is wrong, publish the next one.
