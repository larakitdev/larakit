#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { create } from './create.js';
import { test } from './check.js';
import { installProject } from './setup.js';
import { apply, planInstall, planRolesInstall, planRolesRemove, questions } from './install.js';
import { listLocales, publishLocales } from './lang.js';
import { make } from './make.js';
import { runApp } from './app.js';
import { listHooks, publishHooks } from './hooks.js';
import { installSkills, listSkills } from './skills.js';
import { listThemes, publishTheme } from './theme.js';
import { listParts, publishParts } from './ui.js';

const help = `larakit install [--path /admin] [--roles | --no-roles] [--super id,id] [--lang go|rust] [--local path] [--yes] [--migrate | --no-migrate] [--scaffold-only]
    Adds an admin panel to the Laravel Go or Rust project in this directory. It asks what it needs,
    shows the files it will change and asks before changing them. --yes changes them without asking.
    Builds the project and offers to run its pending database migrations.
    --yes approves source changes. Pass --migrate separately to approve database changes.
    --scaffold-only writes the panel and registration for manual setup.
    --roles keeps roles and permissions in the database. --super names the users who may do everything.

larakit roles install [--super id,id] [--yes]
larakit roles remove [--yes]
    Turns roles on or off in a panel made by larakit install. Removing them keeps their tables and rows.

larakit make resource <Name> [--lang go|rust] [--force]
larakit make page <Name> [--lang go|rust] [--force]
larakit make widget <Name> [--lang go|rust] [--force]
    Scaffolds a starter Go (admin/<snake>.go) or Rust (src/admin/<snake>.rs) resource, page, or widget.
    Registers Rust pages automatically when src/admin.rs uses the standard panel builder.

larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--lang go|rust]
    Adds someone who signs in to a panel with its own sign-in page. It asks what you leave out, the
    password hidden. It runs the app's larakit:user command, with go run or cargo run.

larakit doctor [--lang go|rust]
    Checks the panel's settings, tables and users for problems, with the app's larakit:doctor command.

larakit lang list
larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]
    Lists the 64 built-in languages or copies editable <locale>.json files into your app to override strings.

larakit theme list
larakit theme publish [preset] [--out public/css/panel.css] [--force]
    Lists theme presets & CSS tokens, or generates an editable shadcn-style CSS stylesheet for your panel.

larakit ui list
larakit ui publish [component...] [--all] [--dir panel-ui] [--lang go|rust] [--force]
    Lists all 22 overridable UI components or scaffolds a local override plugin for editing components directly.

larakit hooks list
larakit hooks publish [hook...] [--all] [--dir panel-hooks] [--lang go|rust] [--force]
    Lists all 22 UI render hooks or scaffolds a local hook plugin calling api.hook(name, ...) without overrides.

larakit skills list
larakit skills install [--dir <path>] [--target agents|claude|cursor|all] [--force]
    Lists bundled agent skills or copies them to .agents/skills, .claude/skills, .cursor/skills, or --dir.

larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
    Creates a plugin in the directory larakit-<id>.
    --local uses a Larakit checkout on this computer in place of the published packages.

larakit plugin test [directory] [--skip go,rust,browser]
    Tests a plugin, also in a Chrome, Chromium or Edge on this computer (or the one in LARAKIT_BROWSER).
    This runs the plugin's code, so test only code you trust.`;

try {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    lang: { type: 'string' }, module: { type: 'string' }, local: { type: 'string' }, skip: { type: 'string' },
    path: { type: 'string' }, roles: { type: 'boolean' }, 'no-roles': { type: 'boolean' }, super: { type: 'string' },
    name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string' },
    dir: { type: 'string' }, out: { type: 'string' }, target: { type: 'string' }, all: { type: 'boolean' }, force: { type: 'boolean' },
    migrate: { type: 'boolean' }, 'no-migrate': { type: 'boolean' }, 'scaffold-only': { type: 'boolean' },
    yes: { type: 'boolean', short: 'y' }, help: { type: 'boolean', short: 'h' } } });
  const [group, command, target, ...rest] = positionals;
  const allowed = group === 'install' ? ['lang', 'path', 'roles', 'no-roles', 'super', 'local', 'yes', 'migrate', 'no-migrate', 'scaffold-only']
    : group === 'roles' ? (command === 'install' ? ['lang', 'super', 'yes'] : ['lang', 'yes'])
    : group === 'make' ? (command === 'user' ? ['lang', 'name', 'email', 'password'] : ['lang', 'force'])
    : group === 'doctor' ? ['lang']
    : group === 'lang' ? (command === 'publish' ? ['dir', 'all', 'force'] : [])
    : group === 'theme' ? (command === 'publish' ? ['out', 'force'] : [])
    : group === 'ui' ? (command === 'publish' ? ['dir', 'all', 'lang', 'force'] : [])
    : group === 'hooks' ? (command === 'publish' ? ['dir', 'all', 'lang', 'force'] : [])
    : group === 'skills' ? (command === 'install' ? ['dir', 'target', 'force'] : [])
    : command === 'new' ? ['lang', 'module', 'local'] : ['skip'];
  const foreign = Object.keys(values).find((v) => v !== 'help' && !allowed.includes(v));
  const dir = process.cwd();
  if (values.help || !group) console.log(help);
  else if (foreign || values.roles && values['no-roles'] || values.migrate && (values['no-migrate'] || values['scaffold-only']) || values.local && values['scaffold-only']) throw new Error('Unknown command or option.\n\n' + help);
  else if (group === 'install' && !command) {
    const options = await questions(values, { install: true, dir });
    if (values['scaffold-only']) {
      const plan = withWarning(planInstall(dir, options), options);
      process.exitCode = await apply(dir, plan, values);
      if (!process.exitCode && plan.changes.length) {
        console.log('Run larakit install again to resolve dependencies, compile, and configure migrations.');
      }
    } else {
      process.exitCode = await installProject(dir, options, values, withWarning);
    }
  } else if (group === 'roles' && command === 'install' && !target) {
    const options = await questions(values, { install: false });
    process.exitCode = await apply(dir, withWarning(planRolesInstall(dir, options), { ...options, roles: true }), values);
  } else if (group === 'roles' && command === 'remove' && !target) process.exitCode = await apply(dir, planRolesRemove(dir, values), values);
  else if (group === 'make' && command === 'user' && !target) process.exitCode = await runApp(dir, 'larakit:user', values);
  else if (group === 'doctor' && !command) process.exitCode = await runApp(dir, 'larakit:doctor', values);
  else if (group === 'make' && !rest.length) console.log(make(dir, command, target, values));
  else if (group === 'lang' && command === 'list' && !target) listLocales();
  else if (group === 'lang' && command === 'publish') publishLocales(dir, positionals.slice(2), values);
  else if (group === 'theme' && command === 'list' && !target) listThemes();
  else if (group === 'theme' && command === 'publish' && !rest.length) publishTheme(dir, target, values);
  else if (group === 'ui' && command === 'list' && !target) listParts();
  else if (group === 'ui' && command === 'publish') publishParts(dir, positionals.slice(2), values);
  else if (group === 'hooks' && command === 'list' && !target) listHooks();
  else if (group === 'hooks' && command === 'publish') publishHooks(dir, positionals.slice(2), values);
  else if (group === 'skills' && command === 'list' && !target) listSkills();
  else if (group === 'skills' && command === 'install' && !target) installSkills(dir, values);
  else if (group !== 'plugin' || rest.length) throw new Error('Unknown command or option.\n\n' + help);
  else if (command === 'new' && target) console.log(create(target, values));
  else if (command === 'test') process.exitCode = await test(target ?? '.', values.skip);
  else throw new Error('Unknown command.\n\n' + help);
} catch (e) {
  if (e.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') e.message += '\n\n' + help;
  console.error(e.message);
  process.exitCode = 2;
}

/** Roles without a super admin give an empty panel to everyone, so say so. */
function withWarning(plan, options) {
  if (options.roles && !options.superAdmins?.length && !plan.already && plan.changes.length) {
    plan.after = 'Nobody is a super admin yet, so the panel is empty for everyone. Add a user id to the super admins in the panel file, or run larakit roles install --super <id> after larakit roles remove.';
  }
  return plan;
}
