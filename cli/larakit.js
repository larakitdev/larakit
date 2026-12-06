#!/usr/bin/env node
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { create } from './create.js';
import { test } from './check.js';
import { installProject } from './setup.js';
import { VERSION, apply, planInstall, planRolesInstall, planRolesRemove, questions } from './install.js';
import { doctorProject } from './doctor.js';
import { listLocales, publishLocales } from './lang.js';
import { make } from './make.js';
import { runApp } from './app.js';
import { listHooks } from './hooks.js';
import { addPlugin, updatePlugins } from './plugin.js';
import { installSkills, listSkills } from './skills.js';
import { listThemes, publishTheme } from './theme.js';
import { listParts, publishParts } from './ui.js';
import { upgradeProject } from './upgrade.js';

const help = `larakit help, larakit --help    This list.
larakit -v, larakit --version, larakit version  The version of Larakit this CLI installs and upgrades to.

larakit install [--path /admin] [--roles | --no-roles] [--admin-email a@b.c] [--admin-name Ada] [--admin-password ...]
                [--yes] [--dry-run] [--migrate | --no-migrate] [--local path] [--lang go|rust]
    Adds an admin panel to the Laravel Go or Rust project in this directory, with its pages drawn by the app's
    Inertia and React frontend. It asks three questions (the panel's path, roles, the first admin), each with a
    default, and then shows each step. When a step fails, everything is rolled back. Running it again does only
    what is missing, such as the database after it couldn't connect.
    --yes takes the defaults and asks nothing; the first admin is made only with --admin-email (a random password
    is shown when --admin-password
    and LARAKIT_ADMIN_PASSWORD are left out; the environment variable keeps it out of the shell history). Migrations run, except with APP_ENV=production, where it asks (or
    --migrate). --dry-run lists the files it would change and the commands it would run.
    --local uses a Larakit checkout on this computer for the Go module or Rust crate and @larakit/*.
    --scaffold-only writes the files and runs nothing.

larakit upgrade [--dry-run] [--yes] [--local path] [--from 0.4.5] [--no-build] [--lang go|rust]
    Moves the Go module or Rust crate and @larakit/* to this CLI's version together, one version step at a time.
    Each step changes the app's code where it is certain (shown first, then "Continue?") and lists the rest under
    "Do this yourself". It adds the frontend Larakit needs, refreshes the copied pages and plugins' ui (a copy you
    changed gets a .new beside it), then builds and runs the doctor. When the build breaks, every file is put back.
    It warns about uncommitted changes. --dry-run only shows what it would do. --no-build leaves building to you.

larakit roles install [--super id,id] [--yes]
larakit roles remove [--yes]
    Turns roles and the Roles screen, which manages them, on or off in a panel made by larakit install. On a panel
    that has roles without the screen, install adds the screen. Removing them keeps their tables and rows.

larakit make resource <Name> [--lang go|rust] [--force] [--dry-run]
    Writes the resource's server file, admin/<name>.go or src/admin/<name>.rs. In Go it is registered in the
    panel that larakit install made; in Rust it says the line to add.
larakit make page <Name> [--lang go|rust] [--force] [--dry-run]
    Writes the page's server file and resources/js/larakit/components/pages/<Name>.tsx, which draws it, and
    registers the page in the panel that larakit install made.
larakit make page <Name> --resource <resource> --type list|create|edit|view [--lang go|rust] [--force] [--dry-run]
    Draws one of a resource's own pages with your component: writes only
    resources/js/larakit/components/<resource>/<Name>.tsx, which wraps Larakit's page, and names it in the
    resource's server file (admin/<resource>.go or src/admin/<resource>.rs).
larakit make widget <Name> [--lang go|rust] [--force] [--dry-run] [--stats]
    Writes the widget's server file and resources/js/larakit/components/widgets/<Name>.tsx, which draws it, and
    puts it on the dashboard of the panel that larakit install made. --stats writes a stats widget that Larakit
    draws, with no component.
    A file that is there is kept; --force writes it again. --dry-run says what would be written.

larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--lang go|rust]
    Adds someone who signs in to a panel with its own sign-in page. It asks what you leave out, the
    password hidden. It runs the app's larakit:user command, with go run or cargo run.

larakit doctor [--lang go|rust]
    Checks that @larakit/* match the Go module or Rust crate and that the panel's pages are there, then runs the
    app's larakit:doctor (settings, components, plugins' ui copies, tables and users).

larakit lang list
larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]
    Lists the 64 built-in languages or copies editable <locale>.json files into your app to override strings.

larakit theme list
larakit theme publish [preset] [--out resources/css/larakit-theme.css] [--force]
    Lists theme presets and CSS tokens, or writes an editable stylesheet of tokens that app.css imports.

larakit ui list
larakit ui publish [part...] [--all] [--dir resources/js/larakit/components/parts] [--lang go|rust] [--force]
    Lists the 24 parts of the layout, or writes a .tsx component for each that draws Larakit's own until you
    change it, and gives the part to it in the panel.

larakit hooks list
    Lists the UI render hooks: the server fills them with RenderHook / .render_hook(), a plugin's ui with hooks.

larakit skills list
larakit skills install [--dir <path>] [--target agents|claude|cursor|all] [--force]
    Lists bundled agent skills or copies them to .agents/skills, .claude/skills, .cursor/skills, or --dir.

larakit plugin add <module | crate | git URL | folder> [--version v1.2.3] [--force]
    Fetches a plugin with go get or cargo add, copies its ui folder to resources/js/larakit/plugins/<id>, passes it
    to larakit({ plugins }) in app.tsx and adds it to the panel, then runs the doctor. A plugin in a folder of a
    repository is its git URL followed by the folder, such as https://github.com/you/repo/plugins/x; for a
    repository of several crates, the plugin's crate is the one with a larakit.json. --version is a tag.

larakit plugin update [id...] [--version v1.2.3] [--force]
    Updates plugins and copies their ui again where it changed. A copy changed by hand is kept unless --force.

larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
    Creates a plugin in the directory larakit-<id>: a Go module and a Rust crate with its browser part in ui/.
    --local uses a Larakit checkout on this computer in place of the published packages.

larakit plugin test [directory] [--skip go,rust]
    Tests a plugin: its larakit.json, its ui folder (imports, names, types), and its Go and Rust code.
    This runs the plugin's code, so test only code you trust.`;

try {
  const argv = process.argv.slice(2);
  if (argv.length === 1 && ['-v', '--version', 'version'].includes(argv[0])) {
    console.log(VERSION);
    process.exit(0);
  }
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    lang: { type: 'string' }, module: { type: 'string' }, local: { type: 'string' }, skip: { type: 'string' },
    path: { type: 'string' }, roles: { type: 'boolean' }, 'no-roles': { type: 'boolean' }, super: { type: 'string' },
    'admin-email': { type: 'string' }, 'admin-name': { type: 'string' }, 'admin-password': { type: 'string' },
    'dry-run': { type: 'boolean' }, version: { type: 'string' },
    name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string' },
    dir: { type: 'string' }, out: { type: 'string' }, target: { type: 'string' }, all: { type: 'boolean' }, force: { type: 'boolean' }, stats: { type: 'boolean' }, resource: { type: 'string' }, type: { type: 'string' },
    from: { type: 'string' }, 'no-build': { type: 'boolean' },
    migrate: { type: 'boolean' }, 'no-migrate': { type: 'boolean' }, 'scaffold-only': { type: 'boolean' },
    yes: { type: 'boolean', short: 'y' }, help: { type: 'boolean', short: 'h' } } });
  const [group, command, target, ...rest] = positionals;
  const allowed = group === 'install' ? ['lang', 'path', 'roles', 'no-roles', 'local', 'yes', 'migrate', 'no-migrate', 'scaffold-only', 'dry-run', 'admin-email', 'admin-name', 'admin-password']
    : group === 'upgrade' ? ['lang', 'local', 'yes', 'dry-run', 'from', 'no-build']
    : group === 'roles' ? (command === 'install' ? ['lang', 'super', 'yes'] : ['lang', 'yes'])
    : group === 'make' ? (command === 'user' ? ['lang', 'name', 'email', 'password'] : ['lang', 'force', 'dry-run', ...(command === 'widget' ? ['stats'] : command === 'page' ? ['resource', 'type'] : [])])
    : group === 'doctor' ? ['lang']
    : group === 'lang' ? (command === 'publish' ? ['dir', 'all', 'force'] : [])
    : group === 'theme' ? (command === 'publish' ? ['out', 'force'] : [])
    : group === 'ui' ? (command === 'publish' ? ['dir', 'all', 'lang', 'force'] : [])
    : group === 'hooks' ? []
    : group === 'skills' ? (command === 'install' ? ['dir', 'target', 'force'] : [])
    : command === 'new' ? ['lang', 'module', 'local'] : command === 'add' ? ['lang', 'version', 'force']
    : command === 'update' ? ['lang', 'version', 'force'] : ['skip'];
  const foreign = Object.keys(values).find((v) => v !== 'help' && !allowed.includes(v));
  const dir = process.cwd();
  if (values.help || !group || group === 'help' && !command) console.log(help);
  else if (foreign || values.roles && values['no-roles'] || values.migrate && (values['no-migrate'] || values['scaffold-only']) || values['dry-run'] && values['scaffold-only']) throw new Error('Unknown command or option.\n\n' + help);
  else if (group === 'install' && !command) {
    if (values['scaffold-only']) {
      const options = { lang: values.lang, path: values.path, roles: Boolean(values.roles), local: values.local && resolve(dir, values.local) };
      const plan = withWarning(planInstall(dir, options), options);
      process.exitCode = await apply(dir, plan, values);
      if (!process.exitCode && plan.changes.length) {
        console.log('Run larakit install again to fetch the packages, build, migrate and add the first admin.');
      }
    } else {
      process.exitCode = await installProject(dir, values);
    }
  } else if (group === 'upgrade' && !command) {
    process.exitCode = await upgradeProject(dir, values);
  } else if (group === 'roles' && command === 'install' && !target) {
    const options = await questions(values);
    process.exitCode = await apply(dir, withWarning(planRolesInstall(dir, options), { ...options, roles: true }), values);
  } else if (group === 'roles' && command === 'remove' && !target) process.exitCode = await apply(dir, planRolesRemove(dir, values), values);
  else if (group === 'make' && command === 'user' && !target) process.exitCode = await runApp(dir, 'larakit:user', values);
  else if (group === 'doctor' && !command) process.exitCode = await doctorProject(dir, values);
  else if (group === 'make' && !rest.length) console.log(make(dir, command, target, { ...values, dryRun: values['dry-run'] }));
  else if (group === 'lang' && command === 'list' && !target) listLocales();
  else if (group === 'lang' && command === 'publish') publishLocales(dir, positionals.slice(2), values);
  else if (group === 'theme' && command === 'list' && !target) listThemes();
  else if (group === 'theme' && command === 'publish' && !rest.length) publishTheme(dir, target, values);
  else if (group === 'ui' && command === 'list' && !target) listParts();
  else if (group === 'ui' && command === 'publish') publishParts(dir, positionals.slice(2), values);
  else if (group === 'hooks' && command === 'list' && !target) listHooks();
  else if (group === 'hooks' && command === 'publish') throw new Error('hooks publish made a plugin for the embedded UI, which Larakit 0.5 no longer has. Fill a hook from the server with RenderHook (Go) or .render_hook(...) (Rust), draw a part with your own component (larakit ui publish <part>), or give a plugin\'s ui hooks (larakit plugin new).');
  else if (group === 'skills' && command === 'list' && !target) listSkills();
  else if (group === 'skills' && command === 'install' && !target) installSkills(dir, values);
  else if (group !== 'plugin' || rest.length && command !== 'update') throw new Error('Unknown command or option.\n\n' + help);
  else if (command === 'new' && target) console.log(create(target, values));
  else if (command === 'test') process.exitCode = await test(target ?? '.', values.skip);
  else if (command === 'add' && target) process.exitCode = await addPlugin(dir, target, values);
  else if (command === 'update') process.exitCode = await updatePlugins(dir, positionals.slice(2), values);
  else throw new Error('Unknown command.\n\n' + help);
} catch (e) {
  if (e.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') e.message += '\n\n' + help;
  if (e.cancelled) process.exitCode = 130;
  else {
    // A step the install view showed already said what failed: the rest of the message is the detail.
    console.error(e.shown ? e.message.split('\n').slice(0, 40).join('\n') : e.message);
    process.exitCode = e.shown ? 1 : 2;
  }
}

/** Roles without a super admin give an empty panel to everyone, so say so (install makes the first admin one). */
function withWarning(plan, options) {
  if (options.roles && !options.superAdmins?.length && !plan.already && !plan.screenOnly && plan.changes.length) {
    plan.after = 'Nobody is a super admin yet, so the panel is empty for everyone. Add a user id to the super admins in the panel file, or run larakit roles install --super <id> after larakit roles remove.';
  }
  return plan;
}
