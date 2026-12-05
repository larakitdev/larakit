import { existsSync, readFileSync, realpathSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';

// The panel file is ours as long as it has this line. Roles live between the two markers.
const MADE = 'Created by larakit install.';
const START = '// larakit:roles', END = '// larakit:roles end';
// The Rust crate's version that a new panel asks for. Go takes the newest with go mod tidy.
export const VERSION = '0.4.0';

const files = {
  go: { panel: 'admin/admin.go', app: 'bootstrap/app.go' },
  rust: { panel: 'src/admin.rs', app: 'src/app.rs' },
};

/** Which language the project in `dir` is written in. */
function detect(dir, lang) {
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '');
  const found = [read('go.mod').includes('go.laravel.com') && 'go', read('Cargo.toml').includes('laravel-rust') && 'rust'].filter(Boolean);
  if (lang !== undefined) {
    if (!['go', 'rust'].includes(lang)) throw new Error(`"${lang}" is not a language. Use go or rust.`);
    if (!found.includes(lang)) throw new Error(`This is not a Laravel ${lang === 'go' ? 'Go' : 'Rust'} project: run larakit in the project's directory.`);
    return lang;
  }
  if (found.length === 1) return found[0];
  if (found.length === 0) throw new Error('This is not a Laravel Go or Rust project: run larakit in the project\'s directory.');
  throw new Error('This project is both Go and Rust. Say which with --lang go or --lang rust.');
}

const goModule = (dir) => readFileSync(join(dir, 'go.mod'), 'utf8').match(/^module\s+(\S+)/m)?.[1] ?? 'app';

function rolesCode(lang, ids) {
  if (lang === 'go') {
    return `\t\t// Roles keep who may do what in the database. Super admins may do everything.\n` +
      `\t\tRoles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{${ids.map((i) => JSON.stringify(i)).join(', ')}}},\n`;
  }
  return `        // Roles keep who may do what in the database. Super admins may do everything.\n` +
    `        .roles(larakit::Roles::logged_in().super_admins([${ids.map((i) => JSON.stringify(i)).join(', ')}]))\n`;
}

/** Whether the project has the User model of a new application, with a name and an email. */
function hasUser(dir, lang) {
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '');
  if (lang === 'go') return /type User struct \{[^}]*\bName\s+string[^}]*\bEmail\s+string/.test(read('models/user.go'));
  return /pub struct User \{[^}]*\bpub name: String[^}]*\bpub email: String/.test(read('src/models/user.rs')) && /\bUser\b/.test(read('src/models/mod.rs'));
}

function panelCode(lang, path, roles, module) {
  if (lang === 'go') {
    const user = module === undefined ? '' : `\t\t// The user menu shows who is logged in, and lets them log out.
\t\tUser: func(r *web.Request) *larakit.Visitor {
\t\t\tuser := auth.User[models.User](r)
\t\t\tif user == nil {
\t\t\t\treturn nil
\t\t\t}
\t\t\treturn &larakit.Visitor{Name: user.Name, Detail: user.Email}
\t\t},
\t\tLogout: auth.Logout,
`;
    return `// Package admin is the admin panel. ${MADE}
package admin

import (
\tlarakit "github.com/larakitdev/larakit-go"
\t"go.laravel.com/auth"
\t"go.laravel.com/web"${module === undefined ? '' : `\n\n\t"${module}/models"`}
)

// Panel is the admin panel at ${path}. Add your screens to Screens.
func Panel() *larakit.Panel {
\treturn &larakit.Panel{
\t\tName: "Admin",
\t\tPath: ${JSON.stringify(path)},
\t\t// Only people who are logged in may enter.
\t\tAccess:  func(r *web.Request) bool { return auth.Check(r) },
\t\tScreens: []larakit.Screen{},
${user}\t\t${START}
${roles ?? ''}\t\t${END}
\t}
}
`;
  }
  const user = module === undefined ? '' : `        // The user menu shows who is logged in, and lets them log out.
        .user(|request| async move {
            let user: Option<User> = request.user().await?;
            Ok(user.map(|u| Visitor {
                name: u.name,
                detail: u.email,
                avatar: String::new(),
            }))
        })
        .logout::<User>()
`;
  return `//! The admin panel. ${MADE}
use larakit::${module === undefined ? 'Panel' : '{Panel, Visitor}'};
${module === undefined ? '' : '\nuse crate::models::User;\n'}
/// The admin panel at ${path}. Add your screens with \`.screen(...)\`.
pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", ${JSON.stringify(path)}, |request| larakit::user_id(request).is_some())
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
  const configure = text.match(/Application::configure\(\)/);
  if (!configure) return undefined;
  const at = configure.index + configure[0].length, pad = indentAt(text, configure.index);
  // A chain on one line goes on its own line after the providers.
  const rest = text.slice(at).replace(/^\./, `\n${pad}    .`);
  return text.slice(0, at) + `\n${pad}    .with_providers(|providers| {\n${pad}        providers.add(crate::admin::panel());\n${pad}    })` + rest;
}

const indentAt = (text, index) => text.slice(text.lastIndexOf('\n', index) + 1).match(/^[ \t]*/)[0];

/** The changes `larakit install` makes, without making them. */
export function planInstall(dir, { lang, path = '/admin', roles = false, superAdmins = [], local }) {
  lang = detect(dir, lang);
  if (!/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(path)) throw new Error(`"${path}" can't be the panel's address. Use something like /admin.`);
  checkIds(superAdmins);
  const f = files[lang], changes = [], manual = [];
  const panelPath = join(dir, f.panel);
  if (existsSync(panelPath)) {
    if (!readFileSync(panelPath, 'utf8').includes(MADE)) throw new Error(`${f.panel} exists already and larakit install did not make it. Move it away first.`);
  } else {
    changes.push({ file: f.panel, why: 'the panel', text: panelCode(lang, path, roles ? rolesCode(lang, superAdmins) : undefined, !hasUser(dir, lang) ? undefined : lang === 'go' ? goModule(dir) : 'crate') });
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
  changes.push(...dependency(dir, lang, local));
  const next = lang === 'go' ? 'Next: run go mod tidy, then go run . migrate.' : 'Next: run cargo run -- migrate.';
  return { lang, changes, manual, next };
}

/** Adds Larakit to go.mod or Cargo.toml when it is missing. */
function dependency(dir, lang, local) {
  if (local !== undefined) {
    if (!existsSync(join(local, lang))) throw new Error(`${local} is not a Larakit checkout: it has no ${lang} directory.`);
    local = realpathSync(join(local, lang));
  }
  if (lang === 'go') {
    const mod = readFileSync(join(dir, 'go.mod'), 'utf8');
    if (local === undefined || mod.includes('github.com/larakitdev/larakit-go')) return [];
    return [{ file: 'go.mod', why: 'use Larakit from ' + local, text: mod.replace(/\n*$/, '\n') + `\nrequire github.com/larakitdev/larakit-go v0.0.0\n\nreplace github.com/larakitdev/larakit-go => ${JSON.stringify(local)}\n` }];
  }
  const cargo = readFileSync(join(dir, 'Cargo.toml'), 'utf8');
  if (/^larakit\s*=/m.test(cargo)) return [];
  const line = `larakit = ${local === undefined ? `"${VERSION}"` : `{ path = ${JSON.stringify(local)} }`}`;
  const deps = cargo.match(/^\[dependencies\]\n/m);
  const text = deps ? cargo.slice(0, deps.index + deps[0].length) + line + '\n' + cargo.slice(deps.index + deps[0].length) : cargo.replace(/\n*$/, '\n') + `\n[dependencies]\n${line}\n`;
  return [{ file: 'Cargo.toml', why: 'add Larakit', text }];
}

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
  if (r.text.slice(r.from, r.to).trim()) return { lang: r.lang, changes: [], manual: [], already: 'Roles are installed already.' };
  return { lang: r.lang, manual: [], changes: [{ file: r.file, why: 'turn roles on', text: r.text.slice(0, r.from) + rolesCode(r.lang, superAdmins) + r.text.slice(r.to) }] };
}

/** The change `larakit roles remove` makes. The tables and their rows stay. */
export function planRolesRemove(dir, { lang }) {
  const r = region(dir, lang);
  if (!r.text.slice(r.from, r.to).trim()) return { lang: r.lang, changes: [], manual: [], already: 'Roles are not installed.' };
  return { lang: r.lang, manual: [], changes: [{ file: r.file, why: 'turn roles off', text: r.text.slice(0, r.from) + r.text.slice(r.to) }],
    after: 'The tables larakit_roles, larakit_role_permissions and larakit_role_users stay, with their rows. Drop them yourself if you want them gone.' };
}

/** Shows the plan, asks, and writes. Returns the exit code. */
export async function apply(dir, plan, { yes, out = console.log }) {
  if (plan.already) {
    out(plan.already + ' Nothing changed.');
    return 0;
  }
  if (plan.changes.length === 0 && plan.manual.length === 0) {
    out('Larakit is installed already. Nothing changed.');
    return 0;
  }
  if (plan.changes.length) {
    out('larakit will change these files:');
    for (const c of plan.changes) out(`  ${existsSync(join(dir, c.file)) ? 'change' : 'create'}  ${c.file}  (${c.why})`);
    if (!yes) {
      if (!process.stdin.isTTY) throw new Error('Add --yes to change the files without asking.');
      if (!(await confirm('Go ahead?', true))) {
        out('Nothing changed.');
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
    out('Done. The changes show in git, so you can undo them there.');
    if (plan.next) out(plan.next);
  }
  for (const m of plan.manual) out('You do this yourself: ' + m);
  if (plan.after) out(plan.after);
  return plan.manual.length ? 1 : 0;
}

async function ask(question, fallback) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(`${question} ${fallback ? `(${fallback}) ` : ''}`)).trim();
    return answer || fallback;
  } finally {
    rl.close();
  }
}

async function confirm(question, yes) {
  const answer = (await ask(question + (yes ? ' (Y/n)' : ' (y/N)'), '')).toLowerCase();
  return answer === '' ? yes : answer.startsWith('y') || answer.startsWith('e');
}

/** Fills in what the flags left out, by asking when someone is there to answer. */
export async function questions(values, { install }) {
  const tty = process.stdin.isTTY && !values.yes;
  const ids = values.super?.split(',').map((s) => s.trim()).filter(Boolean);
  const options = { lang: values.lang, path: values.path, local: values.local, superAdmins: ids };
  if (install) {
    if (values.path === undefined && tty) options.path = await ask('Panel address:', '/admin');
    options.roles = values.roles ? true : values['no-roles'] ? false : tty ? await confirm('Keep roles and permissions in the database?', true) : false;
    if (!options.roles) return options;
  }
  if (ids === undefined && tty) {
    options.superAdmins = (await ask('User id of the first super admin, who may do everything:', '')).split(',').map((s) => s.trim()).filter(Boolean);
  }
  return options;
}
