// What `larakit help` prints: a short list of the commands, and a page of its own for each with `larakit help <command>`.
import { bold, cyan, gray } from './view.js';

/** The commands, in the order the list shows them: [name, its arguments, one line on what it does]. */
export const COMMANDS = [
  ['install', '', 'Add an admin panel to the Laravel project in this directory'],
  ['upgrade', '', 'Move the project to this Larakit version'],
  ['doctor', '', 'Check the packages, the panel\'s pages and the app'],
  ['make', '<kind> <Name>', 'Write a resource, page, widget or user'],
  ['roles', '<install|remove>', 'Turn roles and the Roles screen on or off'],
  ['plugin', '<add|update|new|test>', 'Add, update, create or test a plugin'],
  ['ui', '<list|publish>', 'Draw a part of the layout with your own component'],
  ['theme', '<list|publish>', 'List the theme presets or write an editable theme'],
  ['lang', '<list|publish>', 'List the languages or write editable translations'],
  ['hooks', '<list>', 'List the render hooks'],
  ['skills', '<list|install>', 'Install the AI agent skills'],
];

/** Each command's own page: how to call it, and what it does. */
export const DETAILS = {
  install: `larakit install [--path /admin] [--roles | --no-roles] [--admin-email a@b.c] [--admin-name Ada]
                [--admin-password ...] [--yes] [--dry-run] [--migrate | --no-migrate] [--local path] [--lang go|rust]

Adds an admin panel to the Laravel Go or Rust project in this directory, with its pages drawn by the app's
Inertia and React frontend. It asks three questions (the panel's path, roles, the first admin), each with a
default, and then shows each step. When a step fails, everything is rolled back. Running it again does only
what is missing, such as the database after it couldn't connect.

  --yes             Take the defaults and ask nothing. The first admin is made only with --admin-email; a random
                    password is shown when --admin-password and LARAKIT_ADMIN_PASSWORD are left out.
  --migrate         Run the migrations with APP_ENV=production too, where it asks otherwise.
  --dry-run         List the files it would change and the commands it would run.
  --local <path>    Use a Larakit checkout on this computer for the Go module or Rust crate and @larakit/*.
  --scaffold-only   Write the files and run nothing.`,

  upgrade: `larakit upgrade [--dry-run] [--yes] [--local path] [--from 0.4.5] [--no-build] [--lang go|rust]

Moves the Go module or Rust crate and @larakit/* to this CLI's version together, one version step at a time.
Each step changes the app's code where it is certain (shown first, then "Continue?") and lists the rest under
"Do this yourself". It adds the frontend Larakit needs, refreshes the copied pages and plugins' ui (a copy you
changed gets a .new beside it), then builds and runs the doctor. When the build breaks, every file is put back.
It warns about uncommitted changes.

  --dry-run    Only show what it would do.
  --no-build   Leave building to you.
  --from       The version to start from, in place of the one it reads from the project.

Run the newest CLI, as in npx larakit@latest upgrade: a project moves only to the version of the command.`,

  doctor: `larakit doctor [--lang go|rust]

Checks that @larakit/* match the Go module or Rust crate and that the panel's pages are there, then runs the
app's larakit:doctor (settings, components, plugins' ui copies, tables and users).`,

  make: `larakit make resource <Name> [--lang go|rust] [--force] [--dry-run]
    Writes the resource's server file, admin/<name>.go or src/admin/<name>.rs. In Go it is registered in the
    panel that larakit install made; in Rust it says the line to add.

larakit make page <Name> [--lang go|rust] [--force] [--dry-run]
    Writes the page's server file and resources/js/larakit/components/pages/<Name>.tsx, which draws it, and
    registers the page in the panel that larakit install made.

larakit make page <Name> --resource <resource> --type list|create|edit|view [--force] [--dry-run]
    Draws one of a resource's own pages with your component: writes only
    resources/js/larakit/components/<resource>/<Name>.tsx, which wraps Larakit's page, and names it in the
    resource's server file.

larakit make widget <Name> [--lang go|rust] [--force] [--dry-run] [--stats]
    Writes the widget's server file and resources/js/larakit/components/widgets/<Name>.tsx, which draws it, and
    puts it on the dashboard. --stats writes a stats widget that Larakit draws, with no component.

larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--lang go|rust]
    Adds someone who signs in to a panel with its own sign-in page. It asks what you leave out, the password
    hidden, and runs the app's larakit:user command.

A file that is there is kept; --force writes it again. --dry-run says what would be written.`,

  roles: `larakit roles install [--super id,id] [--yes]
larakit roles remove [--yes]

Turns roles and the Roles screen, which manages them, on or off in a panel made by larakit install. On a panel
that has roles without the screen, install adds the screen. Removing them keeps their tables and rows.`,

  plugin: `larakit plugin add <module | crate | git URL | folder> [--version v1.2.3] [--force]
    Fetches a plugin with go get or cargo add, copies its ui folder to resources/js/larakit/plugins/<id>, passes it
    to larakit({ plugins }) in app.tsx and adds it to the panel, then runs the doctor. A plugin in a folder of a
    repository is its git URL followed by the folder, such as https://github.com/you/repo/plugins/x. --version is
    a tag.

larakit plugin update [id...] [--version v1.2.3] [--force]
    Updates plugins and copies their ui again where it changed. A copy changed by hand is kept unless --force.

larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
    Creates a plugin in the directory larakit-<id>: a Go module and a Rust crate with its browser part in ui/.

larakit plugin test [directory] [--skip go,rust]
    Tests a plugin: its larakit.json, its ui folder (imports, names, types), and its Go and Rust code. This runs
    the plugin's code, so test only code you trust.`,

  ui: `larakit ui list
larakit ui publish [part...] [--all] [--dir resources/js/larakit/components/parts] [--lang go|rust] [--force]

Lists the 24 parts of the layout, or writes a .tsx component for each that draws Larakit's own until you change
it, and gives the part to it in the panel.`,

  theme: `larakit theme list
larakit theme publish [preset] [--out resources/css/larakit-theme.css] [--force]

Lists the theme presets and CSS tokens, or writes an editable stylesheet of tokens that app.css imports.`,

  lang: `larakit lang list
larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]

Lists the 64 built-in languages, or copies editable <locale>.json files into your app to override strings.`,

  hooks: `larakit hooks list

Lists the UI render hooks: the server fills them with RenderHook / .render_hook(), a plugin's ui with hooks.`,

  skills: `larakit skills list
larakit skills install [--dir <path>] [--target agents|claude|cursor|all] [--force]

Lists the bundled AI agent skills, or copies them to .agents/skills, .claude/skills, .cursor/skills or --dir.`,
};

/** The short list `larakit help` prints. */
export function usage(version) {
  const width = Math.max(...COMMANDS.map(([name, args]) => `${name} ${args}`.trim().length)) + 3;
  const row = (left, plain, right) => `  ${left}${' '.repeat(width - plain.length)}${right}`;
  return [
    `Larakit CLI ${version}`,
    '',
    `${bold('Usage:')} ${cyan('larakit')} ${gray('<COMMAND> [OPTIONS]')}`,
    '',
    bold('Commands:'),
    ...COMMANDS.map(([name, args, what]) => row(`${cyan(name)}${args ? ' ' + gray(args) : ''}`, `${name} ${args}`.trim(), what)),
    '',
    bold('Options:'),
    row(cyan('-h, --help'), '-h, --help', 'Print help'),
    row(cyan('-v, --version'), '-v, --version', 'Print version'),
    '',
    bold('Examples:'),
    '  larakit install',
    '  larakit make resource Post',
    '  larakit plugin add github.com/you/larakit-x',
    '  larakit help install',
    '',
    `Run ${cyan('larakit help <command>')} for a command's options.`,
  ].join('\n');
}

/** A command's own page, or undefined when there is no such command. */
export function details(command) {
  return DETAILS[command] && `${bold('Larakit')} ${cyan(command)}\n\n${DETAILS[command]}`;
}

/** The command closest to a mistyped one, such as doctor for doct, or undefined when none is close. */
export function closest(word) {
  const names = COMMANDS.map(([name]) => name);
  const prefix = names.find((n) => word && n.startsWith(word));
  if (prefix) return prefix;
  let best, score = 3;
  for (const n of names) {
    const d = distance(word ?? '', n);
    if (d < score) [best, score] = [n, d];
  }
  return best;
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = next;
    }
  }
  return row[b.length];
}

/** The message for a command or option the CLI doesn't have: one line, and where to look. */
export function unknown(group, option) {
  if (option) {
    const page = DETAILS[group] ? `larakit help ${group}` : 'larakit help';
    return `Unknown option ${option}${DETAILS[group] ? ` for larakit ${group}` : ''}. See ${page}.`;
  }
  if (DETAILS[group]) return `That isn't a larakit ${group} command. See larakit help ${group}.`;
  const near = closest(group);
  return `Unknown command ${group}.${near ? ` Did you mean larakit ${near}?` : ''} See larakit help.`;
}
