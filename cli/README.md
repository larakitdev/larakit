<img src="https://raw.githubusercontent.com/larakitdev/larakit/main/docs/images/icon.svg" alt="" width="64">

# larakit

The command for [Larakit](https://github.com/larakitdev/larakit): admin panels for Laravel, with a polished React UI
built in.

![A Larakit dashboard](https://raw.githubusercontent.com/larakitdev/larakit/main/docs/images/dashboard.png)

In a Laravel Go or Laravel Rust project:

```bash
bunx larakit install
```

`npx larakit install` and `pnpm dlx larakit install` work too. You only need Node.js 20.11 or later on your own
machine; the project itself never needs Node.

## Commands

| Command | What it does |
|---|---|
| `larakit install` | Adds a panel to the Laravel Go or Rust project in this directory |
| `larakit roles install` | Keeps roles and permissions in the database |
| `larakit roles remove` | Goes back to permissions in code |
| `larakit plugin new <id>` | Starts a plugin for Go and Rust, with a column, a field, a widget and a page |
| `larakit plugin test` | Checks a plugin, also in a real browser |

Every command shows the files it will change and asks before changing them. `larakit --help` lists the options.

## What `install` does

- Finds out whether the project is Go or Rust.
- Asks for the panel's address, `/admin` by default, and whether to keep roles in the database.
- Writes the panel to `admin/admin.go` or `src/admin.rs`, and registers it with one line.
- Resolves the Larakit dependency and compiles the project with Go or Cargo.
- Offers to run Laravel's pending migrations after the build. Use `--yes` for unattended installation and add
  `--migrate` only when the job should change the configured database.

The new panel lets in people who are logged in. Its user menu shows who they are and has "Log out".
The [Larakit repository](https://github.com/larakitdev/larakit) shows how to add screens and widgets.

MIT license. Laravel is a trademark of Laravel Holdings Inc. Larakit is an independent project.
