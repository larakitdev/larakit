---
title: Project tools
description: doctor, and the commands that list or copy languages, themes, layout parts, render hooks and agent skills.
---

# Project tools

## doctor

```bash
npx larakit doctor [--lang go|rust]
```

Looks for what stops the panel from working, or leaves it more open than you meant. First what only the command
line sees:

- `@larakit/core` or `@larakit/react` is missing, or not the version of <!-- go -->`larakit-go`<!-- /go --><!-- rust -->the `larakit` crate<!-- /rust -->. They must be the same: the message ends with `npx larakit@latest upgrade`, which moves both.
- A page of the panel is missing from `resources/js/pages/larakit/`, or `resources/js/app.tsx` doesn't call `larakit(...)`.
- The list of the panel's folders doesn't match them, the panel doesn't use it, or registers by hand what it lists
  too. These are warnings; `npx larakit discover` fixes most of them. See [larakit discover](discover.md#checks).

Then the panel's own checks:

- A component that a screen or page names isn't in `resources/js/larakit/components/`.
- A plugin's copy of its `ui` folder is missing or older than the plugin. The message ends with
  `npx larakit plugin update <id>`, which copies it again.
- `APP_KEY` is empty, or `APP_DEBUG` is on in production.
- The database can't be reached, or a table is missing: the users', the roles', or the `jobs` table that the password
  reset emails wait in on a database queue. `migrate` makes the roles' tables; the others come from your
  application's own migrations. The `jobs` table's migration runs <!-- go -->`queue.CreateTables`<!-- /go --><!-- rust -->`queue::tables!`<!-- /rust -->.
- Nobody can sign in yet. `larakit make user` adds someone.
- Someone's password in the users' table isn't hashed, so they can't sign in. This is a warning;
  [`larakit user reset`](#user-reset) gives them a new one.
- In production, the session cookie may travel without HTTPS, `APP_URL` starts with `http://`, or `MAIL_MAILER` is
  `log`, so the reset emails reach nobody.
- With [passwords off](../configuration/sign-in.md#without-passwords), the command checks neither what the reset emails
  need nor whether passwords are hashed. It can't tell whom the plugin signs in, so it only says how many people the
  users' table has, also when that is nobody.
- The panel has no <!-- go -->`Can` or `Roles`<!-- /go --><!-- rust -->`.can(...)` or `.roles(...)`<!-- /rust -->, so
  everyone who may enter may do everything.
- In production, the panel has no Content-Security-Policy of its own. The command can't see a policy that your
  middleware or a proxy adds; if you send one there, this warning is yours to ignore. See
  [Security](../advanced/security.md#content-security-policy).
<!-- go -->
- A form's `fill` never copies a field of the input to the model's field of the same name. This is a warning, as
  the field may be left out on purpose. See [Forms](../forms/overview.md).
<!-- /go -->

Each check prints a line. A problem makes the command exit with code 1, so it can stop a deploy; a warning doesn't.
The panel's checks are its own command, which you can also run yourself:

<!-- go -->
```bash
go run . larakit:doctor
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:doctor
```
<!-- /rust -->

## user reset

```bash
npx larakit user reset [--email ada@example.com] [--password ...] [--super-admin] [--lang go|rust]
```

Gives someone who signs in to a panel with its own [sign-in page](../configuration/sign-in.md) a new password, such as
when the first admin forgot theirs. It asks for the email and the new password, hidden, unless you pass them; press
Enter for a random password, shown once. The password needs at least 8 characters and is hashed the way your
application hashes passwords. Where they were signed in with the old one, they no longer are. A panel with
[passwords off](../configuration/sign-in.md#without-passwords) doesn't accept the new password.

`--super-admin` also adds them to the super admins in the panel file, so that with [roles](../users/roles.md) on they
may do everything. Restart the application after it.

`--password` stays in your shell's history: type the password when asked, or set `LARAKIT_USER_PASSWORD`. Without a
terminal, in CI, a pipe or an agent, pass both the email and the password.

It runs the panel's own command in your application, which you can also run yourself, such as on a server:

<!-- go -->
```bash
go run . larakit:user --reset --email ada@example.com
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user --reset --email ada@example.com
```
<!-- /rust -->

A password written to the users' table by hand doesn't work, because the table keeps a hash and not the password
itself. `larakit doctor` finds such passwords.

## lang

```bash
npx larakit lang list
npx larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]
```

`lang list` prints the 64 built-in languages; `*` marks those written right to left. `lang publish tr de` copies
their texts as `tr.json` and `de.json` into `lang/vendor/larakit/`, where you change the texts you want. The panel
reads them from there. `--all` copies every language, and `--dir` another folder. A file that exists is kept unless
you pass `--force`. See [Localization](../configuration/localization.md).

## theme

```bash
npx larakit theme list
npx larakit theme publish [preset] [--out resources/css/larakit-theme.css] [--force]
```

`theme list` prints the presets (`ink`, `petrol`, `cobalt`, `savanna`, `ocean`, `forest`, `mono`, `contrast`) and the
CSS tokens, which the panel uses as `--lk-<token>`. `theme publish` writes a stylesheet of every token for light and
dark mode, starting from a preset (`ink` when you name none), to `resources/css/larakit-theme.css`, and imports it in
`resources/css/app.css` after Larakit's own theme. Change the values there: Vite builds the file with the rest of the
styles. `--out` writes it elsewhere, and a file that exists is kept unless you pass `--force`. See
[Themes and layout](../styling/themes-and-layout.md).

## ui

```bash
npx larakit ui list
npx larakit ui publish [part...] [--all] [--dir resources/js/larakit/components/parts] [--lang go|rust] [--force]
```

`ui list` prints the 24 parts of the layout: `brand`, `nav`, `topbar`, `tenantSwitcher`, `header`, `breadcrumb`,
`table`, `cell`, `badge`, `empty`, `pagination`, `filters`, `form`, `field`, `button`, `section`, `tabs`, `modal`,
`dashboard`, `widget`, `stat`, `toast`, `loading` and `error`.

`ui publish nav` writes a component for each part you name to `resources/js/larakit/components/parts/`. It draws
Larakit's own part, `props.Default`, until you change it:

```tsx
import type { NavProps } from '@larakit/react';

/** Sidebar / topbar navigation menu, drawn by the app. props.Default is Larakit's own drawing, with the same props. */
export default function Nav(props: NavProps) {
    return <props.Default {...props} />;
}
```

It also gives the part to the component in the panel file, <!-- go -->`Parts: map[string]string{"nav": "parts/Nav"}`<!-- /go --><!-- rust -->`.part("nav", "parts/Nav")`<!-- /rust -->,
or prints the line when it can't tell where. `--all` writes all 24. `--dir` must be inside
`resources/js/larakit/components/`, where Vite finds the components. A file that exists stops the command unless you
pass `--force`. See [Parts of the layout](../styling/layout-parts.md).

## hooks

```bash
npx larakit hooks list
```

Prints the 24 render hooks, the places where the panel takes extra buttons, badges and text: `topbar.*`,
`sidebar.*`, `content.*`, `page.header.*`, `table.*`, `form.*`, `infolist.*`, `body.*` and `auth.login.*`. The server
fills them with <!-- go -->`RenderHook`<!-- /go --><!-- rust -->`.render_hook(...)`<!-- /rust -->, and a plugin's `ui` with `hooks`.
See [Render hooks](../styling/render-hooks.md).

## skills

```bash
npx larakit skills list
npx larakit skills install [--dir <path>] [--target agents|claude|cursor|all] [--force]
```

`skills list` prints the 10 agent skills that come with Larakit: instructions that teach an AI coding agent how to
build with Larakit. `skills install` copies them into the project:

| `--target` | Folder |
|---|---|
| `agents` (the default) | `.agents/skills`, for Codex and Antigravity |
| `claude` | `.claude/skills`, for Claude Code |
| `cursor` | `.cursor/skills`, for Cursor |
| `all` | All three |

`--dir` copies them to another folder instead; it can't be combined with `--target`. A skill that is there already is
kept unless you pass `--force`.
