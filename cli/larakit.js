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
import { details, unknown, usage } from './help.js';

const fail = (message) => { throw new Error(message); };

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
  if (!group || group === 'help' && !command) console.log(usage(VERSION));
  else if (group === 'help') console.log(details(command) ?? fail(unknown(command)));
  else if (values.help) console.log(details(group) ?? fail(unknown(group)));
  else if (foreign) fail(unknown(group, `--${foreign}`));
  else if (values.roles && values['no-roles'] || values.migrate && (values['no-migrate'] || values['scaffold-only']) || values['dry-run'] && values['scaffold-only']) fail(`Those options can't go together. See larakit help ${group}.`);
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
  else if (group !== 'plugin' || rest.length && command !== 'update') fail(unknown(group));
  else if (command === 'new' && target) console.log(create(target, values));
  else if (command === 'test') process.exitCode = await test(target ?? '.', values.skip);
  else if (command === 'add' && target) process.exitCode = await addPlugin(dir, target, values);
  else if (command === 'update') process.exitCode = await updatePlugins(dir, positionals.slice(2), values);
  else fail(unknown(group));
} catch (e) {
  if (e.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') e.message = unknown(process.argv.slice(2).find((a) => !a.startsWith('-')) ?? 'help', e.message.match(/'([^']+)'/)?.[1] ?? 'option');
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
