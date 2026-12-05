# Security

Please don't report security problems in public issues.

Report them privately on GitHub instead: open
[a security advisory](https://github.com/larakitdev/larakit/security/advisories/new).
You'll hear back within a week. Once a fix is out, the advisory is published with credit to you,
unless you'd rather stay unnamed.

## What to report

Anything that lets someone do or see more in a panel than they were given. For example:

- reading or changing a record, a field or a file without the permission for it;
- giving yourself a role or a permission;
- running a script in someone else's browser;
- a request that brings the application down or makes it unusually slow.

A bug in a dependency belongs to that project. If it affects Larakit in a way its advisory doesn't cover, tell us
too.

## What helps

- The Larakit version, and whether you use Go or Rust.
- The panel's code, or the part of it that matters.
- The requests that show the problem, and what you expected instead.

## Supported versions

Larakit is in beta. Only the newest release gets security fixes.

## Dependencies

Every pull request, every push to `main` and a weekly run look for known vulnerabilities in what Larakit depends on:
`govulncheck` for Go, `cargo audit` for Rust and `npm audit` for the UI's bundle. The CLI has no dependencies. See
`.github/workflows/deps.yml`.

## What to know

- A panel's `Access` decides who may enter. Larakit refuses to start a panel without it.
- Permissions are checked on the server for every address. The UI only hides what the server refuses anyway.
- Plugins run with the application's full rights. Install only plugins you trust.
