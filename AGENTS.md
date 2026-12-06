# AGENTS.md — Larakit Repository Guide

## Repository Map

| Directory | Purpose |
|---|---|
| `protocol/` | Single source of truth for the JSON protocol (`panel.schema.json`, `plugin.schema.json`, `theme.json`, `locales.json`, `conformance/`). |
| `go/` | Go package (`github.com/larakitdev/larakit-go`). Serves the panel as Inertia pages and JSON; embeds only its locales. |
| `rust/` | Rust crate (`larakit`). Serves the panel as Inertia pages and JSON; embeds only its locales. |
| `ui/` | The `@larakit/core` and `@larakit/react` packages (`ui/packages/`), drawn in the app's own Inertia frontend, and the locales (`ui/locales/`). |
| `cli/` | Standalone Node.js CLI (`npx larakit`). Zero imports outside `cli/`. |
| `skills/` | Complete AI Skills Suite (`skills/larakit*/SKILL.md`). |
| `docs/` | User-facing documentation. Note: `go/internal/readmecheck` and `rust/tests/readme.rs` validate doc snippets! |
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
```

---

## Mandatory Maintenance Workflow (Keep Skills, Bundle & Docs in Sync)

Whenever you add, rename, or modify **any** Larakit feature, API, render hook, replaceable UI slot, CSS theme token, CLI command, or protocol field:

1. Update the protocol schemas in `protocol/` (`panel.schema.json`, `plugin.schema.json`, `theme.json`, `locales.json`).
2. Update the corresponding **`skills/*/SKILL.md`** file(s) with exact, verified Go and Rust symbols.
3. Sync the **`cli/skills`** bundle so `npx larakit skills list|install` ships the updated skills.
4. Update the corresponding page(s) in **`docs/`** and verify all Go/Rust doc checks (`readmecheck`, `tests/readme.rs`) pass.
   larakit.com shows every page once for Go and once for Rust. Code fences tagged `go`/`rust` are split by
   themselves; prose, tables and untagged blocks that only fit one language go between `<!-- go -->` …
   `<!-- /go -->` or `<!-- rust -->` … `<!-- /rust -->` (see `docs/languages.mjs`), and
   `node docs/languages.mjs check` must pass.
