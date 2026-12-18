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
| `larakit doctor` | Checks the `@larakit/*` packages, the panel's pages, its settings, plugins and database |
| `larakit make <kind> <Name>` | Writes a resource, page or widget into its folder, where the panel finds it |
| `larakit discover` | Lists what is in the panel's folders in `admin/discovered.go` or `src/admin/discovered.rs` |
| `larakit plugin add <plugin>` | Adds a plugin: its Go module or Rust crate, and a copy of its `ui` folder |
| `larakit plugin update` | Updates plugins and their `ui` copies |
| `larakit plugin new <id>` | Starts a plugin for Go and Rust, with a column, a field, a widget and a page |
| `larakit plugin test` | Checks a plugin: its manifest, its `ui` folder and its code |

`larakit --help` lists the commands; `larakit help <command>` shows a command's options.

## What `install` does

- Asks three questions, each with a default: the panel's address (`/admin`), whether to keep roles in the database
  (No), and the first admin. Answering is the approval; `--yes` takes the defaults.
- Finds out the rest itself: Go or Rust, the package manager, the user model, `.env` and `APP_KEY`, and the address
  from `APP_URL`.
- Writes the panel to `admin/admin.go` or `src/admin.rs`, with the list of what is in its folders
  (`admin/discovered.go` or `src/admin/discovered.rs`), and registers it, adds `@larakit/core` and `@larakit/react`,
  the panel's pages and a line in `app.tsx` and `app.css`, and builds the project.
- Runs the migrations (in production only when you say yes) and creates the first admin, a super admin when roles are on.
- Rolls every change back when a step fails. When the database can't be reached, the panel stays installed: run the
  command again later and it does only what is missing. `--dry-run` shows the files and commands without changing
  anything.

Then run `laravel dev` and open the panel. Its user menu shows who is signed in and has "Log out".
The [Larakit repository](https://github.com/larakitdev/larakit) shows how to add screens and widgets.

MIT license. Laravel is a trademark of Laravel Holdings Inc. Larakit is an independent project.
