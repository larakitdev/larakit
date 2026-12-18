import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { generateGo, generateRust, generateRustMod, onlyMods, scan } from './discover.js';
import { planFrontend } from './frontend.js';
import { NOT_A_PROJECT } from './help.js';
import { ask, createView, interactive } from './view.js';

// The panel file is ours as long as it has this line. Roles live between the two markers.
const MADE = 'Created by larakit install.';
const START = '// larakit:roles', END = '// larakit:roles end';
// Last coordinated release available from both package registries.
export const VERSION = '0.6.2';

const files = {
  go: { panel: 'admin/admin.go', app: 'bootstrap/app.go' },
  rust: { panel: 'src/admin.rs', app: 'src/app.rs' },
};

/** Which language the project in `dir` is written in. */
export function detect(dir, lang) {
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '');
  const found = [read('go.mod').includes('go.laravel.com') && 'go', read('Cargo.toml').includes('laravel-rust') && 'rust'].filter(Boolean);
  if (lang !== undefined) {
    if (!['go', 'rust'].includes(lang)) throw new Error(`"${lang}" is not a language. Use go or rust.`);
    if (!found.includes(lang)) throw new Error(`This is not a Laravel ${lang === 'go' ? 'Go' : 'Rust'} project: run larakit in the project's directory.`);
    return lang;
  }
  if (found.length === 1) return found[0];
  if (found.length === 0) throw new Error(NOT_A_PROJECT);
  throw new Error('This project is both Go and Rust. Say which with --lang go or --lang rust.');
}

const goModule = (dir) => readFileSync(join(dir, 'go.mod'), 'utf8').match(/^module\s+(\S+)/m)?.[1] ?? 'app';

function rolesCode(lang, ids) {
  if (lang === 'go') {
    return `\t\t// Roles keep who may do what in the database. Super admins may do everything, by their user id.\n` +
      `\t\tRoles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{${ids.map((i) => JSON.stringify(i)).join(', ')}}},\n`;
  }
  return `        // Roles keep who may do what in the database. Super admins may do everything, by their user id.\n` +
    `        .roles(larakit::Roles::logged_in().super_admins([${ids.map((i) => JSON.stringify(i)).join(', ')}]))\n`;
}

// The Roles screen, which roles install turns on with roles. Go builds the panel as a value, so the screen goes on
// it before it is returned; Rust's line is in the roles region, so that roles remove takes it away with them.
const GO_OPEN = '\n\treturn &larakit.Panel{\n', GO_SCREEN_OPEN = '\n\tp := &larakit.Panel{\n';
const GO_SCREEN = '\t// The Roles screen manages the roles and what each may do, from the menu.\n\treturn p.RolesScreen()\n';
const RUST_SCREEN = '        // The Roles screen manages the roles and what each may do, from the menu.\n        .roles_screen()\n';

/** The panel file's text with the Roles screen on: the same text when it is on already, undefined when it can't tell where. */
function withRolesScreen(lang, text) {
  if (lang === 'go') {
    if (/\.RolesScreen\(/.test(text)) return text;
    const open = text.indexOf(GO_OPEN), close = text.indexOf(`${END}\n\t}\n`, open);
    if (open < 0 || close < 0) return undefined;
    const after = close + END.length + '\n\t}\n'.length;
    return text.slice(0, open) + GO_SCREEN_OPEN + text.slice(open + GO_OPEN.length, after) + GO_SCREEN + text.slice(after);
  }
  if (/\.roles_screen(?:_with)?\s*\(/.test(text)) return text;
  const end = text.indexOf(`        ${END}\n`);
  if (end < 0) return undefined;
  return text.slice(0, end) + RUST_SCREEN + text.slice(end);
}

/** The panel file's text without the Roles screen that withRolesScreen put there. */
function withoutRolesScreen(lang, text) {
  if (lang === 'go') {
    return text.includes(GO_SCREEN_OPEN) && text.includes(GO_SCREEN) ? text.replace(GO_SCREEN_OPEN, GO_OPEN).replace(GO_SCREEN, '') : text;
  }
  return text.replace(RUST_SCREEN, '');
}

/** The panel file with one more super admin, or undefined when it has no list of them that larakit made. */
export function addSuperAdmin(dir, lang, id) {
  checkIds([id]);
  const file = join(dir, files[lang].panel);
  if (!existsSync(file)) return undefined;
  const text = readFileSync(file, 'utf8');
  const list = lang === 'go' ? /(SuperAdmins:\s*\[\]string\{)([^}]*)(\})/ : /(\.super_admins\(\[)([^\]]*)(\]\))/;
  const found = text.match(list);
  if (!found) return undefined;
  const ids = found[2].split(',').map((s) => s.trim()).filter(Boolean);
  if (ids.includes(JSON.stringify(id))) return text;
  return text.replace(list, (_, open, __, close) => open + [...ids, JSON.stringify(id)].join(', ') + close);
}

/** Whether the project has the User model of a new application, with a name and an email. */
function hasUser(dir, lang) {
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '');
  if (lang === 'go') return /type User struct \{[^}]*\bName\s+string[^}]*\bEmail\s+string/.test(read('models/user.go'));
  return /pub struct User \{[^}]*\bpub name: String[^}]*\bpub email: String/.test(read('src/models/user.rs')) && /\bUser\b/.test(read('src/models/mod.rs'));
}

function panelCode(lang, path, roles, module, rustDependency) {
  if (lang === 'go') {
    const user = module === undefined ? '' : `\t\t// Guests sign in at ${path}/login. The user menu has "Profile" and "Log out".
\t\tAuth: larakit.Auth[models.User](),
`;
    return `// Package admin is the admin panel. ${MADE}
package admin

import (
\t"context"

\tlarakit "github.com/larakitdev/larakit-go"
\t"go.laravel.com/auth"
\t"go.laravel.com/web"${module === undefined ? '' : `\n\n\t"${module}/models"`}
)

// Panel is the admin panel at ${path}. The resources, pages and widgets in admin/resources, admin/pages and
// admin/widgets are in it by themselves: admin/discovered.go lists them, and larakit make writes it again.
func Panel() *larakit.Panel {
\treturn &larakit.Panel{
\t\tName: "Admin",
\t\tPath: ${JSON.stringify(path)},
\t\t// Only people who are logged in may enter.
\t\tAccess:  func(r *web.Request) bool { return auth.Check(r) },
\t\tScreens: discoveredScreens(),
\t\tPages:   discoveredPages(),
\t\t// The widgets of admin/widgets come after these.
\t\tDashboard: append([]*larakit.Widget{
\t\t\tlarakit.Stats("welcome", "Welcome to Larakit", func(_ context.Context) ([]larakit.Stat, error) {
\t\t\t\treturn []larakit.Stat{{Label: "Version", Value: larakit.Version()}}, nil
\t\t\t}),
\t\t\tlarakit.Stats("documentation", "Documentation", func(_ context.Context) ([]larakit.Stat, error) {
\t\t\t\treturn []larakit.Stat{{Label: "Getting started", Value: "Build your first screen", Icon: "book", Note: "Follow the guide to scaffold and register a resource."}}, nil
\t\t\t}).Link("Read the docs", "https://larakit.com/docs"),
\t\t}, discoveredWidgets()...),
${user}\t\t${START}
${roles ?? ''}\t\t${END}
\t}
}
`;
  }
  const user = module === undefined ? '' : `        // Guests sign in at ${path}/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
`;
  return `//! The admin panel. ${MADE}
mod discovered;
mod pages;
mod resources;
mod widgets;

${rustDependency ? `use ${rustDependency.replaceAll('-', '_')} as larakit;\n` : ''}use larakit::{Panel, Stat, stats};

${module === undefined ? '' : 'use crate::models::User;\n'}use discovered::Discovered;

/// The admin panel at ${path}. The resources, pages and widgets in src/admin/resources, src/admin/pages and
/// src/admin/widgets are in it by themselves: src/admin/discovered.rs lists them, and larakit make writes it again.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", ${JSON.stringify(path)}, |request| larakit::user_id(request).is_some())
        .dashboard([
            stats("welcome", "Welcome to Larakit", || async {
                Ok(vec![Stat::new("Version", larakit::version())])
            }),
            stats("documentation", "Documentation", || async {
                Ok(vec![Stat::new("Getting started", "Build your first screen")
                    .icon("book")
                    .note("Follow the guide to scaffold and register a resource.")])
            })
            .link("Read the docs", "https://larakit.com/docs"),
        ])
        // What is in src/admin/resources, pages and widgets, after the widgets above.
        .discovered()
${user}        ${START}
${roles ?? ''}        ${END}
}
`;
}

/** Adds the panel to the application. Gives the new text, or undefined when it can't tell where. */
function register(lang, text, module) {
  if (lang === 'go') {
    if (/\badmin\.Panel\(\)/.test(text)) return text;
    let out = text;
    const packages = out.match(/Packages:\s*\[\]laravel\.Package\{/);
    if (packages) {
      const at = packages.index + packages[0].length;
      const rest = out.slice(at);
      const add = rest.startsWith('}') ? 'admin.Panel()' : rest.startsWith('\n') ? `\n${indentAt(out, packages.index)}\tadmin.Panel(),` : 'admin.Panel(), ';
      out = out.slice(0, at) + add + rest;
    } else {
      const options = out.match(/return\s+laravel\.Options\{\n/);
      if (!options) return undefined;
      const at = options.index + options[0].length;
      out = out.slice(0, at) + `${indentAt(out, options.index)}\tPackages: []laravel.Package{admin.Panel()},\n` + out.slice(at);
    }
    const imports = out.match(/^import \(\n([\s\S]*?)^\)/m);
    if (!imports) return undefined;
    // Into the group of the application's own imports when there is one, as gofmt keeps them.
    const end = imports.index + imports[0].length - 1;
    const last = imports[1].trimEnd().split('\n\n').pop();
    const own = last.split('\n').some((l) => l.trim().startsWith(`"${module}/`));
    return out.slice(0, end) + (own ? '' : '\n') + `\t"${module}/admin"\n` + out.slice(end);
  }
  if (/\badmin::panel\(\)/.test(text)) return text;
  const providers = text.match(/\.with_providers\((?:move\s+)?\|(\w+)\|\s*\{/);
  if (providers) {
    const at = providers.index + providers[0].length;
    return text.slice(0, at) + `\n${indentAt(text, providers.index)}    ${providers[1]}.add(crate::admin::panel());` + text.slice(at);
  }
  if (/\.with_providers\(/.test(text)) return undefined;
  const configure = text.match(/Application::configure\(\)/);
  if (!configure) return undefined;
  const at = configure.index + configure[0].length, pad = indentAt(text, configure.index);
  // A chain on one line goes on its own line after the providers.
  const rest = text.slice(at).replace(/^\./, `\n${pad}    .`);
  return text.slice(0, at) + `\n${pad}    .with_providers(|providers| {\n${pad}        providers.add(crate::admin::panel());\n${pad}    })` + rest;
}

const indentAt = (text, index) => text.slice(text.lastIndexOf('\n', index) + 1).match(/^[ \t]*/)[0];

/** The changes `larakit install` makes, without making them. */
export function planInstall(dir, { lang, path = '/admin', roles = false, superAdmins = [], rustDependency, local }) {
  lang = detect(dir, lang);
  if (!/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(path)) throw new Error(`"${path}" can't be the panel's address. Use something like /admin.`);
  checkIds(superAdmins);
  const f = files[lang], changes = [], manual = [];
  const panelPath = join(dir, f.panel);
  let configuredPath = path;
  if (existsSync(panelPath)) {
    const installed = readFileSync(panelPath, 'utf8');
    if (!installed.includes(MADE)) throw new Error(`${f.panel} exists already and larakit install did not make it. Move it away first.`);
    configuredPath = installed.match(lang === 'go' ? /^\s*Path:\s*"([^"]+)"/m : /Panel::new\("Admin",\s*"([^"]+)"/)?.[1];
  } else {
    const panel = panelCode(lang, path, roles ? rolesCode(lang, superAdmins) : undefined, !hasUser(dir, lang) ? undefined : lang === 'go' ? goModule(dir) : 'crate', rustDependency);
    changes.push({ file: f.panel, why: 'the panel', text: roles ? withRolesScreen(lang, panel) : panel });
    // What is in the panel's folders, which the panel names: larakit make and larakit discover write it again.
    const found = scan(dir, lang);
    if (lang === 'go') changes.push({ file: 'admin/discovered.go', why: 'what is in admin/resources, pages and widgets', text: generateGo(found) });
    else {
      changes.push({ file: 'src/admin/discovered.rs', why: 'what is in src/admin/resources, pages and widgets', text: generateRust(found, { renamed: Boolean(rustDependency) }) });
      for (const kind of ['pages', 'resources', 'widgets']) {
        const mod = join(dir, `src/admin/${kind}/mod.rs`);
        if (!existsSync(mod) || onlyMods(readFileSync(mod, 'utf8'))) {
          changes.push({ file: `src/admin/${kind}/mod.rs`, why: `the modules of src/admin/${kind}`, text: generateRustMod(kind, found.modules[kind]) });
        }
      }
    }
  }
  const appPath = join(dir, f.app);
  const app = existsSync(appPath) ? readFileSync(appPath, 'utf8') : undefined;
  const registered = app === undefined ? undefined : register(lang, app, lang === 'go' ? goModule(dir) : '');
  if (registered === undefined) {
    manual.push(lang === 'go'
      ? `Add admin.Panel() to Packages in ${f.app}, and import "${goModule(dir)}/admin".`
      : `Add providers.add(crate::admin::panel()) to with_providers in ${f.app}.`);
  } else if (registered !== app) {
    changes.push({ file: f.app, why: 'register the panel', text: registered });
  }
  if (lang === 'rust') {
    const lib = readFileSync(join(dir, 'src/lib.rs'), 'utf8');
    if (!/^\s*(pub\s+)?mod\s+admin\s*;/m.test(lib)) changes.push({ file: 'src/lib.rs', why: 'the admin module', text: lib.replace(/\n*$/, '\n') + 'pub mod admin;\n' });
  }
  const frontend = planFrontend(dir, { lang, version: VERSION, local });
  return {
    lang, changes: [...changes, ...frontend.changes], manual: [...manual, ...frontend.manual], path: configuredPath,
    signIn: hasUser(dir, lang), installed: existsSync(panelPath), npm: frontend.added, roles: existsSync(panelPath) ? undefined : roles,
  };
}

/** Whether the panel larakit install made keeps roles. */
export function hasRoles(dir, lang) {
  const file = join(dir, files[lang].panel);
  return existsSync(file) && /SuperAdmins:|\.super_admins\(/.test(readFileSync(file, 'utf8'));
}

export const panelFile = (lang) => files[lang].panel;

function checkIds(ids) {
  const bad = ids.find((i) => !/^[A-Za-z0-9@._+-]+$/.test(i));
  if (bad !== undefined) throw new Error(`"${bad}" can't be a user id. Use letters, digits and @ . _ + -.`);
}

/** The panel file's text and its roles region. */
function region(dir, lang) {
  lang = detect(dir, lang);
  const file = files[lang].panel, at = join(dir, file);
  if (!existsSync(at)) throw new Error('There is no panel yet. Run larakit install first.');
  const text = readFileSync(at, 'utf8');
  const start = text.indexOf(START + '\n'), end = text.indexOf(END);
  if (!text.includes(MADE) || start < 0 || end < start) {
    throw new Error(`${file} has no ${START} lines, so larakit can't tell where roles go. Set them yourself:\n\n` + rolesCode(lang, ['1']));
  }
  return { lang, file, text, from: start + START.length + 1, to: text.lastIndexOf('\n', end) + 1 };
}

/** The change `larakit roles install` makes. */
export function planRolesInstall(dir, { lang, superAdmins = [] }) {
  checkIds(superAdmins);
  const r = region(dir, lang);
  const on = Boolean(r.text.slice(r.from, r.to).trim());
  const text = withRolesScreen(r.lang, on ? r.text : r.text.slice(0, r.from) + rolesCode(r.lang, superAdmins) + r.text.slice(r.to));
  const manual = text === undefined ? [r.lang === 'go'
    ? `Turn the Roles screen on in ${r.file}: return p.RolesScreen() for the panel p.`
    : `Turn the Roles screen on in ${r.file}: add .roles_screen() to the panel.`] : [];
  if (on && (text === undefined || text === r.text)) return { lang: r.lang, changes: [], manual, already: 'Roles and the Roles screen are installed already.' };
  // A panel with roles from before the screen came with them gets only the screen.
  return { lang: r.lang, manual, screenOnly: on, changes: [{ file: r.file, why: on ? 'turn the Roles screen on' : 'turn roles and the Roles screen on', text: text ?? r.text.slice(0, r.from) + rolesCode(r.lang, superAdmins) + r.text.slice(r.to) }] };
}

/** The change `larakit roles remove` makes. The tables and their rows stay. */
export function planRolesRemove(dir, { lang }) {
  const r = region(dir, lang);
  if (!r.text.slice(r.from, r.to).trim()) return { lang: r.lang, changes: [], manual: [], already: 'Roles are not installed.' };
  return { lang: r.lang, manual: [], changes: [{ file: r.file, why: 'turn roles and the Roles screen off', text: withoutRolesScreen(r.lang, r.text.slice(0, r.from) + r.text.slice(r.to)) }],
    after: 'The tables larakit_roles, larakit_role_permissions and larakit_role_users stay, with their rows. Drop them yourself if you want them gone.' };
}

/** Shows the plan, asks, and writes. Returns the exit code. */
export async function apply(dir, plan, { yes, out = console.log } = {}) {
  const customOut = out !== console.log;
  const view = createView(customOut ? (s) => out(s.replace(/\n$/, '')) : undefined);
  const emit = (text) => (customOut ? out(text) : view.line(text));

  if (!customOut) view.intro(`Larakit ${VERSION}`);
  if (plan.already) {
    if (customOut) out(plan.already + ' Nothing changed.');
    else view.outro(plan.already + ' Nothing changed.');
    return 0;
  }
  if (plan.changes.length === 0 && plan.manual.length === 0) {
    if (customOut) out('Larakit is installed already. Nothing changed.');
    else view.outro('Larakit is installed already. Nothing changed.');
    return 0;
  }
  if (plan.changes.length) {
    if (customOut) out('larakit will change these files:');
    else view.heading('larakit will change these files:');
    const items = plan.changes.map((c) => ({
      action: existsSync(join(dir, c.file)) ? 'change' : 'create',
      file: c.file,
      why: c.why,
    }));
    if (customOut) {
      for (const c of items) out(`  ${c.action}  ${c.file}  (${c.why})`);
    } else {
      view.changes(items);
      view.gap();
    }
    if (!yes) {
      if (!process.stdin.isTTY) throw new Error('Add --yes to change the files without asking.');
      if (!(await ask(view, { question: 'Go ahead?', kind: 'confirm', fallback: true }))) {
        if (customOut) out('Nothing changed.');
        else view.outro('Nothing changed.');
        return 1;
      }
    }
    for (const c of plan.changes) {
      mkdirSync(dirname(join(dir, c.file)), { recursive: true });
      writeFileSync(join(dir, c.file), c.text);
    }
    if (plan.lang === 'go') {
      const go = plan.changes.filter((c) => c.file.endsWith('.go')).map((c) => join(dir, c.file));
      if (go.length) spawnSync('gofmt', ['-w', ...go]);
    }
    if (customOut) out('Done. The changes show in git, so you can undo them there.');
    else view.done('Changes written', 'inspect anytime with git diff');
  }
  for (const m of plan.manual) emit('You do this yourself: ' + m);
  if (plan.after) emit(plan.after);
  if (!customOut) {
    view.gap();
    view.box('Done', ['The changes show in git, so you can undo them there.'], { tone: plan.manual.length ? 'warn' : 'success', icon: plan.manual.length ? '▲' : '✓' });
  }
  return plan.manual.length ? 1 : 0;
}

/** The super admins of `larakit roles install`, asked when someone is there to answer. */
export async function questions(values) {
  const tty = interactive() && !values.yes;
  const ids = values.super?.split(',').map((s) => s.trim()).filter(Boolean);
  const options = { lang: values.lang, superAdmins: ids };
  if (ids === undefined && tty) {
    const view = createView();
    const raw = await ask(view, {
      question: 'User id of the first super admin',
      hint: 'comma-separated, or Enter to skip',
      placeholder: '1',
      fallback: '',
    });
    options.superAdmins = raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return options;
}
