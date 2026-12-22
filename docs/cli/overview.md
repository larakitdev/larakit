---
title: The command line
description: Every npx larakit command and option.
---

# The command line

The `larakit` command adds a panel to a project, upgrades it to a new Larakit, scaffolds screens, and adds, starts and
tests plugins. You run it in the project's directory. It needs Node.js 20.11 or later, which the project needs anyway
for its Vite build.

```bash
npx larakit install
```

On larakit.com each command can be shown for npm, pnpm or bun.

`npx` and `bunx` keep the package they downloaded, and may run that copy again even after a new version is out. Add
`@latest` to run the newest one, as in `npx larakit@latest upgrade`. To type only `larakit`, install the command once,
and run the same command again after each release:

```bash
npm install -g larakit
```

`larakit --version` shows which version runs. An installed `larakit` that is older than the project says so, with
the command that updates it.

```bash
npx larakit@latest --version
```

| Command | What it does |
|---|---|
| [`larakit install`](install.md) | Adds a panel to the project in this directory |
| [`larakit upgrade`](upgrade.md) | Moves the project to this Larakit version, and changes the code that must change |
| [`larakit roles install`](roles.md#roles-install) | Keeps roles and permissions in the database |
| [`larakit roles remove`](roles.md#roles-remove) | Goes back to permissions in code |
| [`larakit make resource`, `page`, `widget`](make.md#make) | Writes a starting resource, in a folder of its own, or a page or dashboard widget |
| [`larakit make user`](make.md#make-user) | Adds someone who signs in to the panel |
| [`larakit user reset`](tools.md#user-reset) | Gives someone who signs in a new password |
| [`larakit discover`](discover.md) | Lists the resources, pages and widgets of the panel's folders for the panel |
| [`larakit doctor`](tools.md#doctor) | Looks for what stops the panel from working |
| [`larakit lang list`, `lang publish`](tools.md#lang) | Lists the 64 built-in languages, or copies their texts into the project to change |
| [`larakit theme list`, `theme publish`](tools.md#theme) | Lists the theme presets and CSS tokens, or writes a stylesheet of tokens to change |
| [`larakit ui list`, `ui publish`](tools.md#ui) | Lists the 24 parts of the layout, or writes a component for a part to change |
| [`larakit hooks list`](tools.md#hooks) | Lists the 22 render hooks |
| [`larakit skills list`, `skills install`](tools.md#skills) | Lists the 10 bundled agent skills, or copies them for an AI coding agent |
| [`larakit plugin add`](plugin.md#plugin-add) | Adds a plugin to the project |
| [`larakit plugin update`](plugin.md#plugin-update) | Updates plugins and their copies |
| [`larakit plugin new`](plugin.md#plugin-new) | Starts a plugin |
| [`larakit plugin test`](plugin.md#plugin-test) | Checks a plugin |
| [`larakit help`, `larakit version`](#help-and-version) | Lists the commands, a command's options, or the version |

Commands that change files show what they change. `install` and `upgrade` ask their questions, then show each step
as it runs; when a step fails, they put every file back. Without a terminal to answer in, such as in a script or in
CI, pass `--yes`. The changes show in git, so you can review and undo them there.

In a terminal, some commands ask for what you leave out: `make` asks what to make and its name, `plugin new` the
plugin's id and languages, `ui publish` the parts, `theme publish` the preset, `lang publish` the languages and
`skills install` where to put them. Give them on the command line to skip the questions.

A command or option it doesn't know, a missing word or one too many gets one line back that says what is wrong and
which `larakit help` page to read, and the command exits with code 2. Without a terminal, a missing word gets that
line too.

## help and version

```bash
npx larakit help
npx larakit help install
npx larakit --version
```

`help`, `--help`, `-h`, or no command at all, lists the commands, one line each. `help <command>`, or `--help` after
a command, shows that command's options. A command it doesn't know gets one line back, with the closest command, such
as `doctor` for `doct` or `make resource` for `make resorce`. `version`, `--version` or `-v` prints
the version of Larakit that this command installs and upgrades to, such as `0.6.3`.
