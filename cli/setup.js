// `larakit install`: at most three questions, then each step with a spinner, and everything rolled back when a step
// before the database fails. A database that can't be reached leaves the panel installed: running install again does
// only what is missing.
import { randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import {
  closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readdirSync,
  readFileSync, realpathSync, rmdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { packageManager } from './frontend.js';
import { addSuperAdmin, detect, hasRoles, panelFile, planInstall, VERSION } from './install.js';
import { howRunning, entry, staleAdvice, updateLine } from './self.js';
import { currentVersions } from './upgrade.js';
import { compareVersions } from './codemods.js';
import { ask, bold, createView, cyan, emerald, firstLine, gray, interactive, mint, took } from './view.js';

const goPackage = 'github.com/larakitdev/larakit-go';
/** The minor version of Laravel Go and Laravel Rust that this Larakit is built on. */
export const FRAMEWORK = '0.5';
const frameworkHelp = {
  go: 'https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md',
  rust: 'https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md',
};

/** Whether a Go module version (v0.5.1) or a Cargo requirement (0.5, ^0.5.1) is on FRAMEWORK. */
export function onFramework(version) {
  const [major, minor] = String(version).replace(/^[v=~^]\s*/, '').split('.');
  return `${major}.${minor}` === FRAMEWORK;
}

/** The Laravel version an app asks for, from go.mod or Cargo.toml, or undefined when it can't be read. */
export function frameworkOf(dir, lang) {
  const file = join(dir, lang === 'go' ? 'go.mod' : 'Cargo.toml');
  if (!existsSync(file)) return undefined;
  const text = readFileSync(file, 'utf8');
  const found = lang === 'go'
    ? text.match(/^\s*(?:require\s+)?go\.laravel\.com\s+(v\S+)/m)
    : text.match(/^laravel-rust\s*=\s*(?:"([^"]+)"|\{[^}\n]*\bversion\s*=\s*"([^"]+)")/m);
  return found?.[1] ?? found?.[2];
}

/** Whether a Go module version or a Cargo requirement is on a Laravel newer than FRAMEWORK. */
export function aheadOfFramework(version) {
  const [major, minor] = String(version).replace(/^[v=~^]\s*/, '').split('.').map(Number);
  const [fMajor, fMinor] = FRAMEWORK.split('.').map(Number);
  if (!Number.isInteger(major) || !Number.isInteger(minor)) return false;
  return major > fMajor || (major === fMajor && minor > fMinor);
}

/**
 * What to say about an app on another Laravel version: on a newer one, this larakit is likely old, so how to get a
 * newer one; on an older one, upgrade Laravel first.
 */
export function frameworkAdvice(lang, current, command = 'install', path = entry()) {
  const Lang = lang === 'go' ? 'Go' : 'Rust';
  if (aheadOfFramework(current)) {
    return `This larakit (${VERSION}) is for Laravel ${Lang} ${FRAMEWORK}.x and the app uses ${current}. A newer larakit may support it: ${updateLine(howRunning(path), command, path)}.`;
  }
  return `Larakit needs Laravel ${Lang} ${FRAMEWORK}.x; this app uses ${current}. Upgrade Laravel first (ask your agent to use Laravel's upgrade skill, or follow ${frameworkHelp[lang]}), then run larakit again.`;
}

export function run(cwd, command, args, { limit = 16 * 1024 * 1024, env, quiet = false } = {}) {
  return new Promise((done, fail) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: env ? { ...process.env, ...env } : process.env });
    let stdout = '', stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout = (stdout + chunk).slice(-limit); });
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr = (stderr + chunk).slice(-limit); });
    child.once('error', (error) => fail(new Error(error.code === 'ENOENT'
      ? `Cannot find ${command}. Install it and make sure it is on PATH.`
      : `Could not start ${command}: ${error.message}`)));
    child.once('close', (code, signal) => {
      // A command's warnings go to stderr; JSON a command prints is read without them.
      if (code === 0) return done(quiet ? stdout : stdout + stderr);
      const details = (stderr || stdout).trim().slice(-12000);
      fail(Object.assign(new Error(`${details || `${[command, ...args].join(' ')} exited with ${signal ?? code}.`}`), { output: stdout + stderr }));
    });
  });
}

/** Runs a command that prints JSON and reads it, without the warnings it may print beside it. */
export async function runJSON(cwd, command, args, options = {}) {
  return JSON.parse(await run(cwd, command, args, { ...options, quiet: true }));
}

function unsupported(lang, current) {
  return new Error(frameworkAdvice(lang, current));
}

/** The Larakit checkout that --local names, or undefined. */
export function checkout(dir, local, lang) {
  if (local === undefined) return;
  const root = resolve(dir, local);
  if (!existsSync(join(root, lang, lang === 'go' ? 'go.mod' : 'Cargo.toml')) || !existsSync(join(root, 'ui', 'packages', 'react'))) {
    throw new Error(`No Larakit checkout found in ${root}. Pass the checkout's root to --local.`);
  }
  return realpathSync(root);
}

async function inspectGo(dir, local) {
  const mod = await runJSON(dir, 'go', ['mod', 'edit', '-json']);
  const framework = mod.Require?.find(({ Path }) => Path === 'go.laravel.com');
  if (!framework) throw new Error('Add a direct go.laravel.com requirement to go.mod before installing Larakit.');
  if (!onFramework(framework.Version)) throw unsupported('go', framework.Version);

  const dep = mod.Require?.find(({ Path }) => Path === goPackage);
  const replacement = mod.Replace?.find(({ Old }) => Old.Path === goPackage && (!Old.Version || Old.Version === dep?.Version));
  if (local && (dep || replacement) && (!replacement || replacement.New.Version || resolve(dir, replacement.New.Path) !== join(local, 'go'))) {
    throw new Error('go.mod already configures Larakit. Edit the existing requirement or replacement before using --local.');
  }
  const env = await runJSON(dir, 'go', ['env', '-json', 'GOWORK', 'GOFLAGS']);
  if (/(?:^|\s)-modfile(?:=|\s)/.test(env.GOFLAGS)) {
    throw new Error('GOFLAGS selects an alternate module file. Run the installer with the application go.mod selected.');
  }
  const workspace = env.GOWORK && env.GOWORK !== 'off' ? env.GOWORK : undefined;
  const vendor = existsSync(join(workspace ? dirname(workspace) : dir, 'vendor', 'modules.txt'));
  const modFlags = /(?:^|\s)-mod(?:=|\s)/.test(env.GOFLAGS) || workspace || vendor ? [] : ['-mod=mod'];
  if (!dep && vendor) {
    throw new Error('This project uses vendored dependencies. Add Larakit and refresh the vendor directory before installing the panel.');
  }
  let binary;
  return {
    dependency: dep,
    files: ['go.mod', 'go.sum', ...(workspace ? [workspace + '.sum'] : [])],
    added: 'go.mod',
    commands: {
      add: local ? `go mod edit -replace=${goPackage}=${local}/go` : `go get ${goPackage}@v${VERSION}`,
      build: 'go build .', migrate: 'go run . migrate', user: 'go run . larakit:user',
    },
    async add() {
      if (replacement || local) {
        const args = ['mod', 'edit', '-require=' + goPackage + '@v0.0.0'];
        if (!replacement) args.push('-replace=' + goPackage + '=' + join(local, 'go'));
        await run(dir, 'go', args);
        await run(dir, 'go', ['get', goPackage + '@v0.0.0']);
      } else {
        await run(dir, 'go', ['get', goPackage + '@v' + VERSION]);
      }
    },
    async build(scratch) {
      const selected = await runJSON(dir, 'go', ['list', '-m', '-json', 'go.laravel.com']);
      const version = selected.Replace?.Version || selected.Version;
      if (!onFramework(version)) throw unsupported('go', version);
      binary = join(scratch, process.platform === 'win32' ? 'app.exe' : 'app');
      await run(dir, 'go', ['build', ...modFlags, '-o', binary, '.']);
    },
    app: (args, options) => run(dir, binary, args, options),
    manual: 'go run . migrate',
  };
}

async function inspectRust(dir, local) {
  const metadata = await runJSON(dir, 'cargo', ['metadata', '--format-version', '1', '--no-deps']);
  const manifest = realpathSync(join(dir, 'Cargo.toml'));
  const pkg = metadata.packages.find((entry) => realpathSync(entry.manifest_path) === manifest);
  if (!pkg) throw new Error('Run Larakit from the Laravel application crate, where src/app.rs and Cargo.toml live.');
  const primary = (name) => pkg.dependencies.find((d) => d.name === name && !d.kind && !d.target);
  const framework = primary('laravel-rust');
  if (!framework) throw new Error('The application needs a normal laravel-rust dependency in Cargo.toml.');
  const fixed = framework.req.match(/^[=~^]?\s*(\d+)\.(\d+)(?:\.[\d*]+)?$/);
  if (fixed && !onFramework(`${fixed[1]}.${fixed[2]}`)) throw unsupported('rust', framework.req);

  const dep = primary('larakit');
  if (dep?.optional) throw new Error('The existing larakit dependency is optional. Enable it unconditionally before installing the panel.');
  if (local && dep && (!dep.path || realpathSync(dep.path) !== join(local, 'rust'))) {
    throw new Error('Cargo.toml already configures Larakit. Edit the existing dependency before using --local.');
  }
  const bins = pkg.targets.filter((target) => target.kind.includes('bin'));
  const bin = pkg.default_run ?? (bins.length === 1 ? bins[0].name : undefined);
  if (!bins.length) throw new Error('No application binary found. Add a Laravel executable target to Cargo.toml.');
  const packageArgs = ['--package', pkg.name];
  const runArgs = [...packageArgs, ...(bin ? ['--bin', bin] : [])];
  return {
    dependency: dep,
    rustDependency: dep?.rename,
    files: ['Cargo.toml', join(metadata.workspace_root, 'Cargo.lock')],
    added: 'Cargo.toml',
    commands: {
      add: local ? `cargo add larakit --path ${join(local, 'rust')}` : `cargo add larakit@=${VERSION}`,
      build: 'cargo build', migrate: 'cargo run -- migrate', user: 'cargo run -- larakit:user',
    },
    add: () => run(dir, 'cargo', ['add', ...packageArgs, ...(local ? ['larakit', '--path', join(local, 'rust')] : ['larakit@=' + VERSION])]),
    build: () => run(dir, 'cargo', ['build', ...packageArgs, ...(bin ? ['--bin', bin] : ['--bins'])]),
    app: bin ? (args, options) => run(dir, 'cargo', ['run', '--quiet', ...runArgs, '--', ...args], options) : undefined,
    manual: bin ? 'cargo run -- migrate' : 'cargo run --bin <application> -- migrate',
  };
}

function snapshot(paths) {
  return [...new Set(paths)].map((path) => {
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (stat && !stat.isFile()) throw new Error(`Expected a regular file at ${path}.`);
    return { path, original: stat ? readFileSync(path) : undefined };
  });
}

/** Puts the files back, and removes the folders that were made for new ones and are empty again. */
function restore(snapshots, root) {
  for (const { path, original } of snapshots) {
    if (original === undefined) rmSync(path, { force: true });
    else if (!existsSync(path) || !readFileSync(path).equals(original)) writeFileSync(path, original);
  }
  for (const { path, original } of snapshots) {
    if (original !== undefined) continue;
    for (let at = dirname(path); at.startsWith(root + '/') && existsSync(at) && !readdirSync(at).length; at = dirname(at)) rmdirSync(at);
  }
}

/** The settings in .env, with the process's environment over them, as Laravel reads them. */
function environment(dir) {
  const file = join(dir, '.env');
  const env = {};
  if (existsSync(file)) {
    for (const [, key, value] of readFileSync(file, 'utf8').matchAll(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/gm)) {
      env[key] = value.replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  for (const key of ['APP_ENV', 'APP_URL', 'APP_KEY', 'DATABASE_URL', 'DB_DATABASE']) if (process.env[key] !== undefined) env[key] = process.env[key];
  return env;
}

/** The text of .env with an APP_KEY, or undefined when it needs none (or the environment gives one). */
function withKey(dir) {
  if (process.env.APP_KEY) return undefined;
  const key = () => 'APP_KEY=base64:' + randomBytes(32).toString('base64');
  const file = join(dir, '.env'), example = join(dir, '.env.example');
  if (existsSync(file)) {
    const text = readFileSync(file, 'utf8');
    return /^APP_KEY=[ \t]*\r?$/m.test(text) ? text.replace(/^APP_KEY=[ \t]*/m, key) : undefined;
  }
  const text = existsSync(example) ? readFileSync(example, 'utf8') : '';
  // Only a fresh environment with the standard empty starter key.
  if (!/^APP_KEY=[ \t]*\r?$/m.test(text) || [...text.matchAll(/^\s*(?:export\s+)?APP_KEY\s*=/gm)].length !== 1) return undefined;
  return text.replace(/^APP_KEY=[ \t]*/m, key);
}

const git = (dir, key) => spawnSync('git', ['config', '--get', key], { cwd: dir, encoding: 'utf8' }).stdout?.trim() || '';
export const emailProblem = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter an email address, such as name@example.com.';
const pathProblem = (v) => /^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(v) ? '' : 'Use something like /admin: lowercase letters, digits and dashes.';
const nameOf = (email) => email.split('@')[0].split(/[._-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || 'Admin';
// A password someone can read off the screen and type: no 0/O or 1/l.
export const password = () => [...randomBytes(16)].map((b) => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 55]).join('');
// What a database that doesn't answer says, from Go's and Rust's drivers.
export const UNREACHABLE = /unable to open database|connection refused|could not connect|can't connect|cannot connect|failed to connect|no such host|could not translate host|name or service not known|timed out|timeout|connection reset|password authentication failed|access denied for user|database "[^"]+" does not exist|unknown database|no such file or directory|error connecting|pool timed out|the application's drivers open/i;

/**
 * What to say about migrations that failed, from what they printed: the reason in one line, and for a table that is
 * there already, that the database may be another app's. `migrate` is the command that runs the migrations.
 */
export function migrationProblem(output, env, migrate) {
  const lines = output.split('\n').map((l) => l.trim()).filter((l) => l && !/^(Migrating|exit status)\b/.test(l));
  const reason = firstLine(lines.find((l) => /failed|error/i.test(l)) ?? lines.at(-1) ?? 'The migrations failed.');
  const table = output.match(/(?:relation|table) ["'`]?([\w.]+)["'`]? already exists/i)?.[1];
  if (!table) return { reason, advice: [] };
  let name = env.DB_DATABASE;
  try {
    name = decodeURIComponent(new URL(env.DATABASE_URL).pathname).replace(/^\/+/, '') || name;
  } catch { /* no DATABASE_URL, or one that isn't a URL */ }
  return {
    reason,
    advice: [
      `The database${name ? ` "${name}"` : ''} already has a table "${table}" that this app's migrations didn't make: another app may use it.`,
      `Give this app a database of its own in .env. If nothing in this one is needed, ${migrate}:fresh deletes ALL its tables and migrates.`,
    ],
  };
}

/** The first admin: from the flags, or asked. Undefined when nobody is there to ask. */
async function firstAdmin(view, values, tty, dir) {
  if (values['admin-email'] !== undefined) {
    const email = values['admin-email'].trim();
    if (emailProblem(email)) throw new Error(`"${email}" is not an email address.`);
    // LARAKIT_ADMIN_PASSWORD keeps the password out of the shell history and the process list, unlike the flag.
    const pw = values['admin-password'] ?? (process.env.LARAKIT_ADMIN_PASSWORD || undefined);
    if (pw !== undefined && [...pw].length < 8) throw new Error('The admin\'s password needs at least 8 characters.');
    const admin = { email, name: values['admin-name']?.trim() || nameOf(email), password: pw ?? password(), generated: pw === undefined };
    view.answered('First admin', `${admin.email} · ${admin.name}`);
    return admin;
  }
  if (!tty) return undefined;
  const gitEmail = git(dir, 'user.email'), gitName = git(dir, 'user.name');
  const email = await ask(view, { question: 'First admin: email', fallback: emailProblem(gitEmail) ? 'admin@example.com' : gitEmail, check: emailProblem, quiet: true });
  const name = await ask(view, { question: 'First admin: name', fallback: gitName || nameOf(email), check: (v) => v.trim() ? '' : 'Enter a name.', quiet: true });
  const secret = await ask(view, { question: 'First admin: password', kind: 'secret', fallback: 'random', check: (v) => v === 'random' || [...v].length >= 8 ? '' : 'Use at least 8 characters.', quiet: true });
  view.answered('First admin', `${email} · ${name}`);
  return { email, name: name.trim(), password: secret === 'random' ? password() : secret, generated: secret === 'random' };
}

export async function installProject(dir, values) {
  const view = createView();
  const dry = Boolean(values['dry-run']);
  const lang = detect(dir, values.lang);
  const tty = interactive() && !values.yes;
  if (!tty && !values.yes && !dry) throw new Error('Add --yes to install without questions, in a terminal nobody answers.');
  const local = checkout(dir, values.local, lang);
  const env = environment(dir);
  const production = env.APP_ENV === 'production';
  view.intro(`Larakit ${VERSION} · Laravel ${lang === 'go' ? 'Go' : 'Rust'}${local ? ' · local checkout' : ''}${dry ? ' · dry run' : ''}`);
  // An app on a newer Larakit than this larakit: this larakit is old, not the app.
  const now = currentVersions(dir, lang);
  const newer = [[now.server, `Larakit ${now.server}`], [now.npm, `@larakit/react ${now.npm}`]].find(([v]) => v && compareVersions(v, VERSION) > 0);
  if (newer) {
    view.outro(`This app has ${newer[1]}, newer than this larakit (${VERSION}). ${staleAdvice('install')}`);
    return 1;
  }

  const lock = join(dir, '.larakit-install.lock');
  let fd;
  if (!dry) {
    try {
      fd = openSync(lock, 'wx');
    } catch (error) {
      if (error.code === 'EEXIST') throw new Error('Another installation is in progress. If it was interrupted, remove the stale .larakit-install.lock before retrying.');
      throw error;
    }
  }
  let scratch;
  try {
    let tools;
    try {
      tools = lang === 'go' ? await inspectGo(dir, local) : await inspectRust(dir, local);
    } catch (error) {
      view.fail("Can't install", firstLine(error.message));
      throw Object.assign(error, { shown: true });
    }

    // The questions: only those whose answer isn't in a flag or decided by an earlier install.
    const installed = existsSync(join(dir, panelFile(lang)));
    const options = { lang, local, rustDependency: tools.rustDependency, path: values.path ?? '/admin', roles: false };
    if (pathProblem(options.path)) throw new Error(`"${options.path}" can't be the panel's address. ${pathProblem(options.path)}`);
    let admin, migrate = !values['no-migrate'];
    if (!installed) {
      if (values.path === undefined && tty) options.path = await ask(view, { question: 'Panel path', fallback: '/admin', check: pathProblem });
      else if (values.path !== undefined) view.answered('Panel path', options.path);
      if (values.roles || values['no-roles']) {
        options.roles = Boolean(values.roles);
        view.answered('Enable roles and permissions?', options.roles ? 'Yes' : 'No');
      } else if (tty) options.roles = await ask(view, { question: 'Enable roles and permissions?', kind: 'confirm', fallback: false });
    }
    let plan = planInstall(dir, options);
    if (plan.manual.length) {
      view.fail("Can't install", 'Do this first, then run npx larakit install again:');
      for (const m of plan.manual) view.line(m);
      view.outro('Nothing changed.');
      return 1;
    }
    if (plan.signIn) admin = await firstAdmin(view, values, tty && !installed, dir);
    if (production && !values.migrate && !values['no-migrate']) {
      migrate = tty ? await ask(view, { question: 'APP_ENV is production. Run the database migrations?', kind: 'confirm', fallback: false }) : false;
    } else if (values.migrate) migrate = true;

    const key = withKey(dir);
    const pm = packageManager(dir);
    const hasBuild = Boolean(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts?.build);
    const add = !tools.dependency;
    if (dry) {
      const files = [...plan.changes.map((c) => c.file), ...(key ? ['.env'] : [])];
      view.answered('These files would change', files.length ? files.map((f) => `${existsSync(join(dir, f)) ? 'change' : 'create'}  ${f}`).join('\n│  ') : 'none');
      const commands = [add && tools.commands.add, plan.npm.length && `${pm.name} install`, tools.commands.build, hasBuild && `${pm.name} run build`,
        migrate && tools.commands.migrate, admin && `${tools.commands.user} --name ${JSON.stringify(admin.name)} --email ${admin.email}`].filter(Boolean);
      view.answered('These commands would run', commands.join('\n│  '));
      view.outro('Dry run: nothing changed.');
      return 0;
    }

    // Everything up to a working build is undone when a step fails.
    const paths = [...plan.changes.map((c) => c.file), ...(key ? ['.env'] : [])].map((p) => resolve(dir, p));
    const npmFiles = plan.npm.length ? [join(dir, 'package.json'), ...(pm.lock ? [join(dir, pm.lock)] : [])] : [];
    const saved = snapshot([...paths, ...tools.files.map((p) => resolve(dir, p)), ...npmFiles]);
    const write = (files) => {
      for (const { file, text } of files) {
        mkdirSync(dirname(join(dir, file)), { recursive: true });
        writeFileSync(join(dir, file), text);
      }
    };
    const panelChanges = plan.changes.filter((c) => !c.file.startsWith('resources/') && !/^vite\.config\./.test(c.file) && c.file !== 'package.json');
    const frontChanges = plan.changes.filter((c) => !panelChanges.includes(c) && c.file !== 'package.json');
    if (lang === 'go') scratch = mkdtempSync(join(tmpdir(), 'larakit-build-'));
    const already = [];
    try {
      if (add || plan.npm.length) {
        await view.step('Larakit added', async () => {
          if (add) await tools.add();
          if (plan.npm.length) {
            write(plan.changes.filter((c) => c.file === 'package.json'));
            await run(dir, ...pm.install);
          }
          return [add && tools.added, ...plan.npm.filter((n) => n.startsWith('@larakit/'))].filter(Boolean).join(' · ') || plan.npm.join(' · ');
        });
      } else already.push('Larakit');
      if (panelChanges.length || key) {
        await view.step('Panel created', async () => {
          write(panelChanges);
          if (key) writeFileSync(join(dir, '.env'), key, { mode: 0o600 });
          const goFiles = panelChanges.map((c) => c.file).filter((f) => f.endsWith('.go'));
          if (goFiles.length) await run(dir, 'gofmt', ['-w', ...goFiles]);
          return panelChanges.find((c) => c.file === panelFile(lang)) ? panelFile(lang) : [...panelChanges.map((c) => c.file), key && 'APP_KEY'].filter(Boolean).join(' · ');
        });
      } else already.push('the panel');
      if (frontChanges.length) {
        await view.step('Frontend ready', async () => {
          write(frontChanges);
          const added = plan.npm.filter((n) => ['@inertiajs/react', 'react'].includes(n));
          return [added.length ? 'added Inertia · React' : 'Inertia · React', frontChanges.some((c) => c.file.startsWith('resources/js/pages/larakit/')) && 'resources/js/pages/larakit'].filter(Boolean).join(' · ');
        });
      } else already.push('the frontend');
      if (already.length) view.note(`Already there: ${already.join(', ')}.`);
      await view.step('Built', async (start) => {
        await tools.build(scratch);
        if (hasBuild) await run(dir, ...pm.run('build'));
        return took(start);
      });
    } catch (error) {
      try {
        restore(saved, dir);
      } catch (rollbackError) {
        view.line(`Could not fully roll back: ${rollbackError.message}`);
      }
      view.outro('All changes were rolled back.');
      throw Object.assign(error, { shown: true });
    }

    // The database: what fails from here on leaves the panel installed, and install can be run again.
    const url = (env.APP_URL || 'http://localhost:8000').replace(/\/+$/, '') + plan.path;
    let reached = true, code = 0;
    if (!tools.app) {
      view.warn('Database skipped', `Set default-run in Cargo.toml, then run ${tools.manual}.`);
      reached = false;
    } else if (!migrate) {
      view.warn('Database skipped', `Run ${tools.manual}, then npx larakit install again for the first admin.`);
      reached = 'later';
    } else {
      try {
        await view.step('Database ready', async () => {
          try {
            const out = await tools.app(['migrate']);
            const ran = out.match(/(\d+) migrations? ran/);
            return ran ? `${ran[1]} migration${ran[1] === '1' ? '' : 's'} ran` : /No pending migrations/i.test(out) ? 'no pending migrations' : 'migrated';
          } catch (error) {
            if (!UNREACHABLE.test(error.message)) {
              const { reason, advice } = migrationProblem(error.message, env, tools.manual);
              throw Object.assign(new Error(reason), { advice });
            }
            reached = false;
            return { warn: 'Database skipped', detail: "Can't connect. Check DB_* in .env, then run npx larakit install again." };
          }
        });
      } catch (error) {
        for (const line of error.advice ?? []) view.line(line);
        if (admin) view.line(`The first admin, ${admin.email}, was not created.`);
        view.outro(`The panel is installed, the migrations failed. Fix them, then run npx larakit install again${plan.signIn ? ': it adds the first admin' : ''}.`);
        return 1;
      }
    }

    let generated;
    if (reached === true && plan.signIn && tools.app) {
      let nobody = !installed;
      if (!admin && installed) {
        // Asked again only when nobody can sign in yet: install ran before, without one.
        const doctor = await tools.app(['larakit:doctor']).catch((e) => e.output ?? '');
        nobody = /Nobody can sign in yet/.test(doctor);
        if (nobody) admin = await firstAdmin(view, values, tty, dir);
      }
      if (admin) {
        const made = await view.step('Admin created', async () => {
          let out, existing = false;
          try {
            // The password goes in the environment: arguments show in the process list.
            out = await tools.app(['larakit:user', '--name', admin.name, '--email', admin.email], { env: { LARAKIT_USER_PASSWORD: admin.password } });
          } catch (error) {
            if (!/another account uses/i.test(error.message)) throw error;
            // The email has an account already: that account is the first admin, so with roles it becomes the
            // super admin, or nobody could see anything in the panel.
            out = error.message;
            existing = true;
          }
          const id = out.match(/Their id is (\S+?)\.?\s*$/m)?.[1];
          if (id && hasRoles(dir, lang)) {
            const text = addSuperAdmin(dir, lang, id);
            if (text) {
              writeFileSync(join(dir, panelFile(lang)), text);
              if (lang === 'go') await run(dir, 'gofmt', ['-w', panelFile(lang)]);
              return existing ? { warn: 'Admin exists', detail: `${admin.email} had an account already; it is the super admin. Its password is unchanged: npx larakit user reset gives it a new one.` } : `${admin.email} · super admin`;
            }
          }
          if (existing) return { warn: 'Admin skipped', detail: `${admin.email} has an account already. Its password is unchanged: npx larakit user reset gives it a new one.` };
          return admin.email;
        }).catch((error) => {
          code = 1;
          view.line(firstLine(error.message));
        });
        if (typeof made === 'string' && admin.generated) generated = admin.password;
      } else if (nobody) {
        view.warn('Admin skipped', 'Add one with npx larakit make user.');
      }
    }
    if (generated) {
      view.line(`Password of ${bold(admin.email)}: ${mint(generated)}  ${gray('(shown once)')}`);
    }
    view.gap();
    if (reached === 'later') {
      view.box('Panel installed', [
        `Migrations were skipped (${gray(tools.manual)}).`,
        'Run migrations, then re-run npx larakit install to add the first admin.',
      ], { tone: 'warn', icon: '▲' });
    } else if (!reached) {
      view.box('Panel installed', [
        'Database is unreachable right now. Check DB_* in .env,',
        `then re-run ${emerald('npx larakit install')} once the database answers.`,
      ], { tone: 'warn', icon: '▲' });
    } else {
      view.box('Panel ready', [
        'Start local development using:',
        '',
        `  ${emerald('1.')} ${cyan('laravel dev')}`,
        `  ${emerald('2.')} Open ${cyan(url)}`,
        `  ${emerald('3.')} ${gray('npx larakit make resource Post')}  ${gray('# Scaffold your first CRUD screen')}`,
        ...(generated ? ['', `${bold('Generated password:')} ${mint(generated)}  ${gray('(save it now)')}`] : []),
      ], { tone: 'success', icon: '✓' });
    }
    return code;
  } finally {
    if (scratch) rmSync(scratch, { recursive: true, force: true });
    if (fd !== undefined) {
      closeSync(fd);
      rmSync(lock);
    }
  }
}


/**
 * Runs the app's migrations after `larakit roles install`, so that the tables of the roles are there when the panel
 * starts. Like install, it asks first when APP_ENV is production, and --migrate / --no-migrate decide without asking.
 * Returns the exit code.
 */
export async function migrateRoles(dir, lang, values, out = console.log) {
  const command = lang === 'go' ? ['go', ['run', '.', 'migrate']] : ['cargo', ['run', '--quiet', '--', 'migrate']];
  const shown = lang === 'go' ? 'go run . migrate' : 'cargo run -- migrate';
  const later = `Run ${shown} before you open the panel: the roles keep their tables in the database.`;
  if (values['no-migrate']) {
    out(later);
    return 0;
  }
  if (environment(dir).APP_ENV === 'production' && !values.migrate) {
    const tty = interactive() && !values.yes;
    const go = tty && await ask(createView(), { question: 'APP_ENV is production. Run the database migrations?', kind: 'confirm', fallback: false });
    if (!go) {
      out(later);
      return 0;
    }
  }
  out(`Running ${shown} for the tables of the roles...`);
  const r = spawnSync(command[0], command[1], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const text = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim();
  if (r.error || r.status !== 0) {
    const why = r.error?.code === 'ENOENT' ? `${command[0]} is not installed or not on PATH.` : firstLine(text.split('\n').filter(Boolean).at(-1) ?? 'it failed');
    out(UNREACHABLE.test(text) ? "Can't connect to the database. Check DB_* in .env." : `The migrations failed: ${why}`);
    out(later);
    return 1;
  }
  const ran = text.match(/(\d+) migrations? ran/);
  out(ran ? `Migrated: ${ran[1]} migration${ran[1] === '1' ? '' : 's'} ran.` : /No pending migrations/i.test(text) ? 'Migrated: no pending migrations.' : 'Migrated.');
  return 0;
}
