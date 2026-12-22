#!/usr/bin/env node
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { create } from './create.js';
import { test } from './check.js';
import { installProject, migrateRoles } from './setup.js';
import { VERSION, apply, detect, planInstall, planRolesInstall, planRolesRemove, questions } from './install.js';
import { discoverProject } from './discover.js';
import { doctorProject } from './doctor.js';
import { listLocales, publishLocales } from './lang.js';
import { makeAsking } from './make-ask.js';
import { runApp } from './app.js';
import { makeSuperAdmin, resetUser } from './user.js';
import { listHooks } from './hooks.js';
import { addPlugin, updatePlugins } from './plugin.js';
import { installSkills, listSkills } from './skills.js';
import { PRESETS, listThemes, publishTheme } from './theme.js';
import { PARTS, listParts, publishParts } from './ui.js';
import { upgradeProject } from './upgrade.js';
import { checkWords, details, unknown, usage } from './help.js';
import { ask, createView, interactive, multiselect, red, select } from './view.js';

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
    name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string' }, 'super-admin': { type: 'boolean' },
    dir: { type: 'string' }, out: { type: 'string' }, target: { type: 'string' }, all: { type: 'boolean' }, force: { type: 'boolean' }, stats: { type: 'boolean' }, resource: { type: 'string' }, type: { type: 'string' }, model: { type: 'string' },
    from: { type: 'string' }, 'no-build': { type: 'boolean' },
    migrate: { type: 'boolean' }, 'no-migrate': { type: 'boolean' }, 'scaffold-only': { type: 'boolean' },
    yes: { type: 'boolean', short: 'y' }, help: { type: 'boolean', short: 'h' } } });
  const [group, command, target, ...rest] = positionals;
  const allowed = group === 'install' ? ['lang', 'path', 'roles', 'no-roles', 'local', 'yes', 'migrate', 'no-migrate', 'scaffold-only', 'dry-run', 'admin-email', 'admin-name', 'admin-password']
    : group === 'upgrade' ? ['lang', 'local', 'yes', 'dry-run', 'from', 'no-build']
    : group === 'roles' ? (command === 'install' ? ['lang', 'super', 'yes', 'migrate', 'no-migrate'] : ['lang', 'yes'])
    : group === 'make' ? (command === 'user' ? ['lang', 'name', 'email', 'password', 'super-admin'] : ['lang', 'force', 'dry-run', ...(command === 'widget' ? ['stats'] : command === 'page' ? ['resource', 'type'] : command === 'resource' ? ['model'] : [])])
    : group === 'user' ? ['lang', 'email', 'password', 'super-admin']
    : group === 'doctor' ? ['lang']
    : group === 'discover' ? ['lang', 'dry-run']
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
  else if (checkWords(positionals, { ask: interactive() })) fail(checkWords(positionals, { ask: interactive() }));
  else if (values.roles && values['no-roles'] || values.migrate && (values['no-migrate'] || values['scaffold-only']) || values['dry-run'] && values['scaffold-only']) fail(`Those options can't go together. See larakit help ${group}.`);
  else if (group === 'install' && !command) {
    if (values['scaffold-only']) {
      const options = { lang: values.lang, path: values.path, roles: Boolean(values.roles), local: values.local && resolve(dir, values.local) };
      const plan = withWarning(planInstall(dir, options), options);
      process.exitCode = await apply(dir, plan, values);
      if (!process.exitCode && plan.changes.length) {
        const view = createView();
        view.box('Scaffold complete', [
          'Run larakit install again to fetch the packages, build, migrate and add the first admin.',
        ], { tone: 'info' });
      }
    } else {
      process.exitCode = await installProject(dir, values);
    }
  } else if (group === 'upgrade' && !command) {
    process.exitCode = await upgradeProject(dir, values);
  } else if (group === 'roles' && command === 'install' && !target) {
    const options = await questions(values);
    const plan = withWarning(planRolesInstall(dir, options), { ...options, roles: true });
    let code = await apply(dir, plan, values);
    // Roles turned on just now need their tables: a panel with roles and no tables answers 500.
    if (code === 0 && plan.changes.length && !plan.screenOnly) code = await migrateRoles(dir, plan.lang, values);
    process.exitCode = code;
  } else if (group === 'roles' && command === 'remove' && !target) process.exitCode = await apply(dir, planRolesRemove(dir, values), values);
  else if (group === 'make' && command === 'user' && !target) process.exitCode = values['super-admin'] ? await makeSuperAdmin(dir, values) : await runApp(dir, 'larakit:user', values);
  else if (group === 'user' && command === 'reset' && !target) process.exitCode = await resetUser(dir, values);
  else if (group === 'doctor' && !command) process.exitCode = await doctorProject(dir, values);
  else if (group === 'discover' && !command) process.exitCode = discoverProject(dir, detect(dir, values.lang), { dryRun: Boolean(values['dry-run']) });
  else if (group === 'make' && !rest.length) {
    const made = await makeAsking(dir, command, target, values);
    if (made.kind === 'user') process.exitCode = await runApp(dir, 'larakit:user', values);
    else if (!made.unchanged) renderCreated('Make', `${made.kind} ${made.name ?? ''}`.trim(), made.text, { intro: !made.asked });
  } else if (group === 'lang' && command === 'list' && !target) listLocales();
  else if (group === 'lang' && command === 'publish') {
    let requested = positionals.slice(2);
    let opts = values;
    if (interactive() && !requested.length && !values.all) {
      const view = createView();
      view.intro('Publish Locales', 'Override or add translation JSON files');
      const raw = await ask(view, {
        question: 'Which locale codes do you want to publish?',
        hint: 'comma or space separated (e.g. tr, de, ar) or "all"',
        placeholder: 'tr, de',
        check: (v) => (v.trim() ? null : 'Enter one or more locale codes, or "all".'),
      });
      const tokens = raw.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
      if (tokens.includes('all')) opts = { ...values, all: true };
      else requested = tokens;
    }
    publishLocales(dir, requested, opts);
  } else if (group === 'theme' && command === 'list' && !target) listThemes();
  else if (group === 'theme' && command === 'publish' && !rest.length) {
    let preset = target;
    if (interactive() && !preset) {
      const view = createView();
      view.intro('Publish Theme', 'Create an editable theme CSS stylesheet');
      preset = await select(view, {
        question: 'Choose a base theme preset',
        options: Object.entries(PRESETS).map(([key, p]) => ({ value: key, label: key, hint: p.label })),
      });
    }
    publishTheme(dir, preset, values);
  } else if (group === 'ui' && command === 'list' && !target) listParts();
  else if (group === 'ui' && command === 'publish') {
    let requested = positionals.slice(2);
    if (interactive() && !requested.length && !values.all) {
      const view = createView();
      view.intro('Publish UI Parts', `Choose from ${PARTS.flatMap(([, items]) => items).length} overridable components`);
      requested = await multiselect(view, {
        question: 'Which UI parts do you want to publish?',
        hint: 'space toggles · a toggles all · enter confirms',
        required: true,
        options: PARTS.flatMap(([grp, items]) => items.map(([name, desc]) => ({ value: name, label: name, hint: `${grp} — ${desc}` }))),
      });
    }
    publishParts(dir, requested, values);
  } else if (group === 'hooks' && command === 'list' && !target) listHooks();
  else if (group === 'hooks' && command === 'publish') throw new Error('hooks publish made a plugin for the embedded UI, which Larakit 0.5 no longer has. Fill a hook from the server with RenderHook (Go) or .render_hook(...) (Rust), draw a part with your own component (larakit ui publish <part>), or give a plugin\'s ui hooks (larakit plugin new).');
  else if (group === 'skills' && command === 'list' && !target) listSkills();
  else if (group === 'skills' && command === 'install' && !target) {
    let opts = values;
    if (interactive() && !values.target && !values.dir) {
      const view = createView();
      view.intro('Install AI Skills', 'Choose target directories');
      const picked = await select(view, {
        question: 'Where should Larakit install the AI skills?',
        options: [
          { value: 'all', label: 'all', hint: '.agents/skills, .claude/skills & .cursor/skills' },
          { value: 'agents', label: 'agents', hint: '.agents/skills (Antigravity, Codex)' },
          { value: 'claude', label: 'claude', hint: '.claude/skills (Claude Code)' },
          { value: 'cursor', label: 'cursor', hint: '.cursor/skills (Cursor)' },
        ],
      });
      opts = { ...values, target: picked };
    }
    installSkills(dir, opts);
  } else if (group !== 'plugin' || rest.length && command !== 'update') fail(unknown(group));
  else if (command === 'new' && (target || interactive())) {
    let id = target;
    let opts = values;
    if (interactive() && (!id || !values.lang)) {
      const view = createView();
      view.intro('New Plugin', 'Scaffold a Larakit plugin');
      if (!id) {
        id = await ask(view, {
          question: 'Plugin id (kebab-case)',
          placeholder: 'audit-log',
          check: (v) => (/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(v.trim()) ? null : 'Use lowercase letters, digits, and single dashes (e.g. audit-log).'),
        });
      }
      if (!values.lang) {
        const lang = await select(view, {
          question: 'Which server backends should the plugin scaffold?',
          options: [
            { value: 'go,rust', label: 'Go & Rust', hint: 'Dual-backend module + crate (recommended)' },
            { value: 'go', label: 'Go only', hint: 'Go module + browser UI' },
            { value: 'rust', label: 'Rust only', hint: 'Rust crate + browser UI' },
          ],
        });
        opts = { ...opts, lang };
      }
    }
    renderCreated('New Plugin', `larakit-${id}`, create(id, opts));
  } else if (command === 'test') process.exitCode = await test(target ?? '.', values.skip);
  else if (command === 'add' && target) process.exitCode = await addPlugin(dir, target, values);
  else if (command === 'update') process.exitCode = await updatePlugins(dir, positionals.slice(2), values);
  else fail(unknown(group));
} catch (e) {
  if (e.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') e.message = unknown(process.argv.slice(2).find((a) => !a.startsWith('-')) ?? 'help', e.message.match(/'([^']+)'/)?.[1] ?? 'option');
  if (e.cancelled) process.exitCode = 130;
  else {
    // A step the install view showed already said what failed: the rest of the message is the detail.
    const msg = e.shown ? e.message.split('\n').slice(0, 40).join('\n') : e.message;
    if (process.stderr.isTTY && !process.env.NO_COLOR) {
      const lines = String(msg).split('\n');
      console.error(`  ${red('✗')} ${lines[0]}`);
      for (const extra of lines.slice(1)) console.error(`    ${extra}`);
    } else {
      console.error(msg);
    }
    process.exitCode = e.shown ? 1 : 2;
  }
}

function renderCreated(title, subtitle, output, { intro = true } = {}) {
  const lines = String(output).split('\n');
  const first = lines[0] ?? '';
  const body = lines.slice(1).map((l) => l.replace(/^  /, '')).filter((l, i, arr) => !(i === 0 && l === '') && !(i === arr.length - 1 && l === ''));
  const view = createView();
  if (intro) view.intro(title, subtitle);
  view.done(first);
  if (body.length) view.box('Next', body, { tone: 'success' });
}

/** Roles without a super admin give an empty panel to everyone, so say so (install makes the first admin one). */
function withWarning(plan, options) {
  if (options.roles && !options.superAdmins?.length && !plan.already && !plan.screenOnly && plan.changes.length) {
    plan.after = 'Nobody is a super admin yet, so the panel is empty for everyone. Add a user id to the super admins in the panel file, or run larakit roles install --super <id> after larakit roles remove.';
  }
  return plan;
}
