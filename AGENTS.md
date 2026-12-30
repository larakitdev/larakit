# AGENTS.md — Larakit Repository Guide

## Repository Map

| Directory | Purpose |
|---|---|
| `protocol/` | Single source of truth for the JSON protocol (`panel.schema.json`, `plugin.schema.json`, `theme.json`, `locales.json`, `conformance/`). |
| `go/` | Go package (`github.com/larakitdev/larakit-go`). Serves the panel as Inertia pages and JSON; embeds only its locales. |
| `rust/` | Rust crate (`larakit`). Serves the panel as Inertia pages and JSON; embeds only its locales. |
| `ui/` | The `@larakit/core` and `@larakit/react` packages (`ui/packages/`), drawn in the app's own Inertia frontend, and the locales (`ui/locales/`). |
| `browser/` | The panel's tests in a real browser (Playwright and axe), against `go/internal/browserapp` and `rust/tests/browserapp`. |
| `cli/` | Standalone Node.js CLI (`npx larakit`). Zero imports outside `cli/`. |
| `skills/` | Complete AI Skills Suite (`skills/larakit*/SKILL.md`). |
| `docs/` | User-facing documentation for larakit.com (English; `docs/tr/` is the Turkish edition). Its Go and Rust examples are compiled: see "Docs" below. |
| `../demo/` | Demo Laravel Go & Rust application showcasing Larakit features. |

---

## Package Manager & Build Rules

- **Always use `bun`** (never `npm` or `npx` for running workspace scripts/tests inside `ui/` or `cli/`).
- **Locale Sync:** Whenever `ui/locales/` changes, run `bun run locales` in `ui/` (it copies them to `go/locales/`, `rust/locales/` and `cli/locales/`; `bun run build` fails while they differ), and keep `protocol/locales.json` in sync.
- **Protocol types:** Whenever a schema in `protocol/` changes, run `bun run types` in `ui/` to regenerate `ui/packages/core/src/protocol.gen.ts`.

---

## Verification Commands

Run these from the respective directories inside `larakit/`:

```bash
# UI (unit tests + production build)
cd ui && bun run test && bun run build

# CLI (must stay standalone, zero monorepo imports outside cli/)
cd cli && bun run test

# Go
cd go && go vet ./... && go test -count=1 ./...

# Rust (run single-threaded to avoid SQLite/test-db lock contention, then strict clippy)
cd rust && cargo test -- --test-threads=1 && cargo clippy --tests -- -D warnings

# The panel in a real browser, on the Go and the Rust application: flows, accessibility, layout.
# The first time: bun install && bunx playwright install chromium
# LARAKIT_APP=go|rust runs one application, LARAKIT_BROWSERS=firefox,webkit other browsers.
cd browser && bun run build && bun run test

# Docs (Go/Rust split, compiled examples, Turkish edition)
node docs/languages.mjs check
```

---

## Mandatory Maintenance Workflow (Keep Skills, Bundle & Docs in Sync)

Whenever you add, rename, or modify **any** Larakit feature, API, render hook, replaceable UI slot, CSS theme token, CLI command, or protocol field:

1. Update the protocol schemas in `protocol/` (`panel.schema.json`, `plugin.schema.json`, `theme.json`, `locales.json`).
2. Update the corresponding **`skills/*/SKILL.md`** file(s) with exact, verified Go and Rust symbols.
3. Sync the **`cli/skills`** bundle so `npx larakit skills list|install` ships the updated skills.
4. Update the corresponding page(s) in **`docs/`** and the same page in **`docs/tr/`** (see "Docs" below), and
   `node docs/languages.mjs check` must pass.

---

## Docs

larakit.com shows every page twice: once for Go and once for Rust. A Go reader never sees Rust and the other way round.

- **Language split.** Code fences tagged `go`/`rust` are split by themselves. Prose, tables and other blocks that only
  fit one language go between `<!-- go -->` … `<!-- /go -->` or `<!-- rust -->` … `<!-- /rust -->` (on lines of their
  own, or inline within a line). Shared text and shared blocks (`bash`, `text`) may not name either language or its
  API; `tsx`, `css` and `json` blocks are shared. The check fails on such leaks (words like Go, Rust, cargo, `go get`,
  `.rs`, `larakit::`, and API names only one language has). Every code block needs a language tag.
- **Complete examples.** A `go`/`rust` block is a whole file that compiles as it is: Go from `package` on with its
  imports, Rust with its `use` lines. The application's models are `"app/models"` / `crate::models::...`; the check
  points them at the stubs in `go/internal/doccheck/app/models` and `rust/tests/docs/models.rs` (add a model or field
  there when a page needs one, in both). A block that can't be complete is tagged ` ```go fragment ` /
  ` ```rust fragment ` and has at most 30 lines. After changing an example run `node docs/languages.mjs examples`:
  it copies every complete example to `go/internal/doccheck/<page>/bNN/` and `rust/tests/docs/<page>.rs` (generated,
  committed, never edited by hand), where `go vet`/`go test` and `cargo test`/`cargo clippy --tests` build them. A
  file that defines a panel (Go `func Panel() *larakit.Panel`, Rust `pub fn panel() -> Panel`) also runs its checks.
  Examples in `README.md`, `go/README.md` and `rust/README.md` are compiled the same way.
- **Commands.** `npx larakit <command>` in a shell block must be a command of the CLI's help.
- **Turkish.** `docs/tr/` has every English page at the same path, with the same headings, markers, links and code
  blocks (comments in code may be translated). The English page is the source: change it first, then the Turkish one.
- `node docs/languages.mjs go docs/x.md` (or `rust`) prints a page as that language's docs show it.
