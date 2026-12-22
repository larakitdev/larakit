// What `larakit help` prints: a short list of the commands, and a page of its own for each with `larakit help <command>`.
import { badge, bold, createView, cyan, emerald, gray, mint } from './view.js';

/** The commands, in the order the list shows them: [name, its arguments, one line on what it does]. */
export const COMMANDS = [
  ['install', '', 'Add an admin panel to the Laravel project in this directory'],
  ['upgrade', '', 'Move the project to this Larakit version'],
  ['doctor', '', 'Check the packages, the panel\'s pages and the app'],
  ['make', '<kind> <Name>', 'Write a resource, page, widget or user'],
  ['user', '<reset>', 'Give someone who signs in a new password'],
  ['discover', '', 'List the resources, pages and widgets of the folders for the panel'],
  ['roles', '<install|remove>', 'Turn roles and the Roles screen on or off'],
  ['plugin', '<add|update|new|test>', 'Add, update, create or test a plugin'],
  ['ui', '<list|publish>', 'Draw a part of the layout with your own component'],
  ['theme', '<list|publish>', 'List the theme presets or write an editable theme'],
  ['lang', '<list|publish>', 'List the languages or write editable translations'],
  ['hooks', '<list>', 'List the render hooks'],
  ['skills', '<list|install>', 'Install the AI agent skills'],
];

/**
 * The words each command takes after its name: [fewest, most, what a missing one is]. A command with words of its
 * own (make resource, plugin add) is the group and that word.
 */
export const ARGS = {
  install: [0, 0],
  upgrade: [0, 0],
  doctor: [0, 0],
  'make resource': [1, 1, 'a name, such as larakit make resource Post'],
  'make page': [1, 1, 'a name, such as larakit make page Reports'],
  'make widget': [1, 1, 'a name, such as larakit make widget Sales'],
  'make user': [0, 0],
  'user reset': [0, 0],
  discover: [0, 0],
  'roles install': [0, 0],
  'roles remove': [0, 0],
  'plugin add': [1, 1, 'what to add: a Go module, a crate, a git URL or a folder, such as larakit plugin add github.com/you/larakit-x'],
  'plugin update': [0, Infinity],
  'plugin new': [1, 1, "the plugin's id, such as larakit plugin new stars"],
  'plugin test': [0, 1],
  'ui list': [0, 0],
  'ui publish': [0, Infinity],
  'theme list': [0, 0],
  'theme publish': [0, 1],
  'lang list': [0, 0],
  'lang publish': [0, Infinity],
  'hooks list': [0, 0],
  'skills list': [0, 0],
  'skills install': [0, 0],
};

/** What every command says outside a Laravel Go or Rust project. */
export const NOT_A_PROJECT = "This is not a Laravel Go or Rust project: run larakit in the project's directory.";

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

Run the newest CLI, as in npx larakit@latest upgrade: a project moves only to the version of the command. On a
project that is ahead of it, it says how to update the larakit that runs.`,

  doctor: `larakit doctor [--lang go|rust]

Checks that @larakit/* match the Go module or Rust crate and that the panel's pages are there, then runs the
app's larakit:doctor (settings, components, plugins' ui copies, tables and users).`,

  make: `larakit make resource <Name> [--model <Model>] [--lang go|rust] [--force] [--dry-run]
    Writes the resource in a folder of its own, admin/resources/<name>/ (resource.go, table.go and form.go) or
    src/admin/resources/<name>/ (mod.rs, table.rs and form.rs), from the fields of its model: the one --model
    names, else the one with the resource's name, read from models/ or src/models/. The table has a column for
    each field, the form a field for each one people fill in. A resource made before in one file, admin/<name>.go
    or src/admin/<name>.rs, is only registered in the panel that larakit install made.

larakit make page <Name> [--lang go|rust] [--force] [--dry-run]
    Writes the page in admin/pages/<name>.go or src/admin/pages/<name>.rs, and
    resources/js/larakit/components/pages/<Name>.tsx, which draws it.

larakit make page <Name> --resource <resource> --type list|create|edit|view [--force] [--dry-run]
    Draws one of a resource's own pages with your component, resources/js/larakit/components/<resource>/<Name>.tsx,
    which wraps Larakit's page. Writes the page, with what it loads, in the resource's folder (pages/<type>.go or
    pages/<type>.rs) and adds it to the resource's Pages (Go) or .pages (Rust). A resource made in one file gets
    the component named with PageComponent or .page_component instead.

larakit make widget <Name> [--lang go|rust] [--force] [--dry-run] [--stats]
    Writes the widget in admin/widgets/<name>.go or src/admin/widgets/<name>.rs, and
    resources/js/larakit/components/widgets/<Name>.tsx, which draws it, for the dashboard. --stats writes a stats
    widget that Larakit draws, with no component.

larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--super-admin] [--lang go|rust]
    Adds someone who signs in to a panel with its own sign-in page. It asks what you leave out, the password
    hidden, and runs the app's larakit:user command. When the email has an account already, it offers to give that
    account a new password. --super-admin also adds them to the super admins in the panel file, who may do
    everything.

Nothing is added to the panel file: make writes admin/discovered.go or src/admin/discovered.rs again (see
larakit help discover), and the panel has what is in the folders. A file that is there is kept; --force writes it
again. --dry-run says what would be written.

In a terminal it asks for what you leave out: the kind and the name, the model of a resource, where a page goes
and which of a resource's pages, how a widget is drawn, whether to overwrite a file that is there, and the language of a project that is both.
Without one (CI, a pipe, an agent) it asks nothing: pass the name and the flags.`,

  user: `larakit user reset [--email ada@example.com] [--password ...] [--super-admin] [--lang go|rust]

Gives someone who signs in to a panel with its own sign-in page a new password, hashed as the app hashes
passwords, and signs them out where they were signed in. It asks what you leave out, the password hidden; press
Enter for a random one, shown once. It runs the app's larakit:user --reset command.

  --password      Stays in the shell's history: type it when asked, or set LARAKIT_USER_PASSWORD.
  --super-admin   Also add them to the super admins in the panel file, who may do everything.`,

  discover: `larakit discover [--dry-run] [--lang go|rust]

Lists what is in the panel's folders: the resources of admin/resources/<name>/ (Go, func Resource() in
resource.go) or src/admin/resources/ (Rust, pub fn resource()), and the pages and widgets of admin/pages and
admin/widgets (exported functions that give a *larakit.Page or a *larakit.Widget) or src/admin/pages and
src/admin/widgets (pub fn page() and pub fn widget()). It writes the list to admin/discovered.go, or to
src/admin/discovered.rs with the folders' mod.rs, which the panel names once. larakit make does it by itself;
run it after adding, renaming or removing a file there by hand. larakit doctor says when the list is behind.

A panel larakit install made that doesn't name the list yet gets it, and loses what it registered by hand that
the list has now, with the imports only that needed. Another panel gets the lines to add.

  --dry-run    Only show what it would change.`,

  roles: `larakit roles install [--super id,id] [--yes] [--migrate | --no-migrate]
larakit roles remove [--yes]

Turns roles and the Roles screen, which manages them, on or off in a panel made by larakit install. On a panel
that has roles without the screen, install adds the screen. Removing them keeps their tables and rows.

  --no-migrate      Don't run the migrations that make the tables of the roles; run them yourself.
  --migrate         Run the migrations with APP_ENV=production too, where it asks otherwise.`,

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
  const buf = [];
  const view = createView((s) => buf.push(s));
  const width = Math.max(...COMMANDS.map(([name, args]) => `${name} ${args}`.trim().length)) + 3;
  const row = (name, args, what) => {
    const plainLen = `${name}${args ? ' ' + args : ''}`.length;
    const pad = ' '.repeat(Math.max(2, width - plainLen));
    view.line(`${emerald(name)}${args ? ' ' + gray(args) : ''}${pad}${what}`);
  };
  const find = (name) => COMMANDS.find(([n]) => n === name);

  view.intro(`Larakit CLI ${gray(`v${version}`)}`, 'Admin panels for Laravel Go & Rust');
  view.heading('Usage');
  view.line(`${emerald('larakit')} ${gray('<command> [options]')}`);
  view.gap();

  for (const [heading, names] of [
    ['Setup & Health', ['install', 'upgrade', 'doctor', 'roles', 'user']],
    ['Generators', ['make', 'discover']],
    ['Customization & AI', ['ui', 'theme', 'lang', 'hooks', 'skills']],
    ['Plugins', ['plugin']],
  ]) {
    view.heading(heading);
    for (const name of names) {
      const cmd = find(name);
      if (cmd) row(cmd[0], cmd[1], cmd[2]);
    }
    view.gap();
  }

  view.heading('Options');
  view.line(`${cyan('-h, --help')}             Print help`);
  view.line(`${cyan('-v, --version')}          Print version`);
  view.outro(`Run ${mint('larakit help <command>')} for detailed flags and examples.`);
  buf.push('\n');
  view.box('Quickstart', [
    `${emerald('$')} npx larakit install             ${gray('# Add panel, frontend & roles')}`,
    `${emerald('$')} npx larakit make resource Post  ${gray('# Scaffold a CRUD resource')}`,
    `${emerald('$')} npx larakit skills install      ${gray('# Teach your AI assistant Larakit')}`,
  ], { tone: 'success', icon: '◆' });
  return buf.join('').trimEnd();
}

/** A command's own page, or undefined when there is no such command. */
export function details(command) {
  if (!DETAILS[command]) return undefined;
  const header = `${badge('LARAKIT')}  ${bold(command)}`;
  return `${header}\n\n${DETAILS[command]}`;
}

/** The commands that go after a group's name, such as resource, page, widget and user for make. */
export function subcommands(group) {
  const names = Object.keys(ARGS).filter((k) => k.startsWith(`${group} `)).map((k) => k.slice(group.length + 1));
  return names.length ? names : undefined;
}

/** The name closest to a mistyped one, such as doctor for doct, or undefined when none is close. */
export function closest(word, names = COMMANDS.map(([name]) => name)) {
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

/** Every message about the command line: what is wrong, then the help page to read. */
function line(text, group) {
  return `${text} See ${DETAILS[group] ? `larakit help ${group}` : 'larakit help'}.`;
}

const or = (names) => `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`;

/**
 * The message for a command, a group's command or an option the CLI doesn't have: one line, the closest name when
 * one is close, and where to look.
 */
export function unknown(group, option, command) {
  if (option) return line(`Unknown option ${option}${DETAILS[group] ? ` for larakit ${group}` : ''}.`, group);
  if (command !== undefined) {
    const near = closest(command, subcommands(group));
    return line(`Unknown command ${group} ${command}.${near ? ` Did you mean larakit ${group} ${near}?` : ''}`, group);
  }
  const near = closest(group);
  return line(`Unknown command ${group}.${near ? ` Did you mean larakit ${near}?` : ''}`);
}

/** The message for a command that is missing a word. */
export function missing(command, what) {
  return line(`larakit ${command} needs ${what}.`, command.split(' ')[0]);
}

/** The commands that ask for a missing word in a terminal, in place of saying it is missing. */
export const ASKS = new Set(['make', 'make resource', 'make page', 'make widget', 'plugin new']);

/**
 * What is wrong with the command's words (the positionals after larakit), or undefined when they are right:
 * a command the CLI doesn't have, a missing word, or one too many. With `ask` (someone at a terminal) a word that a
 * command of ASKS asks for may be missing; a script still gets the line.
 */
export function checkWords([group, ...words], { ask = false } = {}) {
  if (!DETAILS[group]) return unknown(group);
  const subs = subcommands(group);
  let command = group;
  if (subs) {
    const [sub, ...rest] = words;
    if (sub === undefined) return ask && ASKS.has(group) ? undefined : missing(group, subs.length > 1 ? `one of ${or(subs)}` : `its command, ${subs[0]}`);
    // hooks publish is gone, and says what took its place.
    if (group === 'hooks' && sub === 'publish') return undefined;
    if (!subs.includes(sub)) return unknown(group, undefined, sub);
    command = `${group} ${sub}`;
    words = rest;
  }
  const [fewest, most, what] = ARGS[command];
  if (words.length < fewest) return ask && ASKS.has(command) ? undefined : missing(command, what);
  if (words.length > most) return line(`larakit ${command} doesn't take ${words.slice(most).join(' ')}.`, group);
  return undefined;
}
