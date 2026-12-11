// `larakit upgrade`: Larakit's Go module or Rust crate and @larakit/* moved to one version together, the codemods of
// each version step on the app's code (shown, then "Continue?"), the frontend Larakit needs, fresh copies of the
// thin pages and of plugins' ui, a build and the doctor. A step before the build that fails, or a build that breaks,
// puts every file back as it was.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { Project, compareVersions, goImports, rootView, stepsBetween, withImport } from './codemods.js';
import { counted, planDiscover, scan } from './discover.js';
import { frontendFindings, serverVersion } from './doctor.js';
import { BASE, PAGES, ignorePlugins, larakitPackages, packageManager, planFrontend } from './frontend.js';
import { VERSION, detect } from './install.js';
import { doctor as appDoctor, language, registerUi } from './plugin.js';
import { checkout, frameworkAdvice, frameworkOf, onFramework, run, runJSON } from './setup.js';
import { installedNote, staleAdvice } from './self.js';
import { lineDiff, mask } from './source.js';
import { ask, createView, cyan, firstLine, gray, interactive, took } from './view.js';

const GO_MODULE = 'github.com/larakitdev/larakit-go';
const COPIES = 'resources/js/larakit/plugins';
const page = (name) => `export { ${name} as default } from '@larakit/react/pages';\n`;
/** What the thin pages of each version were, newest first: a page that is one of them was not changed by hand. */
const PAGE_HISTORY = [(name) => page(name)];

/* ------------------------------------------------------------------------------------------------------------------ */
/* Versions                                                                                                            */

/** The Larakit version the app uses now: { server, npm, local } (undefined where it can't tell). */
export function currentVersions(dir, lang) {
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '');
  let server, local = false;
  if (lang === 'go') {
    const mod = read('go.mod');
    server = mod.match(new RegExp(`${GO_MODULE.replaceAll('.', '\\.')}\\s+(v[0-9][^\\s]*)`))?.[1];
    const replaced = mod.match(new RegExp(`^\\s*(?:replace\\s+)?${GO_MODULE.replaceAll('.', '\\.')}(?:\\s+v\\S+)?\\s*=>\\s*(\\S+)(\\s+v\\S+)?`, 'm'));
    if (replaced && !replaced[2] && /^[./~]|^[A-Za-z]:/.test(replaced[1])) local = true;
    if (server === 'v0.0.0') server = undefined;
  } else {
    const toml = read('Cargo.toml');
    const deps = toml.split(/^\[/m).filter((s) => /^(target\.[^\]]+\.)?dependencies\]/.test(s)).join('\n');
    const line = deps.match(/^larakit\s*=\s*(.+)$/m)?.[1] ?? '';
    if (/\bpath\s*=/.test(line) || /\bgit\s*=/.test(line)) local = /\bpath\s*=/.test(line);
    server = line.match(/^"[=^~]?\s*([0-9][^"]*)"/)?.[1] ?? line.match(/\bversion\s*=\s*"[=^~]?\s*([0-9][^"]*)"/)?.[1];
  }
  let npm;
  try {
    const pkg = JSON.parse(read('package.json') || '{}');
    const range = { ...pkg.devDependencies, ...pkg.dependencies }['@larakit/react'];
    npm = range?.match(/^[\^~=]?\s*([0-9][^\s]*)$/)?.[1];
    // A range such as ^0.5.0 may have installed 0.5.1: the newer of the two is what the app has.
    const installed = JSON.parse(read('node_modules/@larakit/react/package.json') || '{}').version;
    if (installed && (!npm || compareVersions(installed, npm) > 0)) npm = installed;
  } catch { /* none */ }
  return { server: server?.replace(/^v/, ''), npm, local };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Frontend                                                                                                            */

/** The Inertia middleware in the Go app's Middleware option, or undefined when it can't tell where. */
function goInertia(project) {
  for (const file of project.files((r) => r.endsWith('.go'))) {
    const text = project.read(file), masked = mask(text, 'go');
    if (/\binertia\s*\.\s*Middleware\b/.test(masked)) return { file, already: true };
    const fn = masked.match(/\bMiddleware\s*:\s*func\s*\(\s*(\w+)\s*\*\s*\w+\s*\.\s*Middleware\b[^{]*\{/);
    if (!fn) continue;
    const m = fn[1], body = fn.index + fn[0].length;
    const append = masked.slice(body).match(new RegExp(`\\b${m}\\s*\\.\\s*Web\\s*\\.\\s*Append\\s*\\(`));
    let at, indent;
    if (append) {
      // After the statement: the end of the line its call closes on.
      let depth = 0, i = body + append.index + append[0].length - 1;
      for (; i < masked.length; i++) { if (masked[i] === '(') depth++; else if (masked[i] === ')' && --depth === 0) break; }
      at = text.indexOf('\n', i) + 1;
      const start = text.lastIndexOf('\n', body + append.index) + 1;
      indent = text.slice(start).match(/^[ \t]*/)[0];
    } else {
      at = text.indexOf('\n', body) + 1;
      indent = text.slice(at).match(/^[ \t]*/)[0] || '\t\t\t';
    }
    return { file, at, line: text.slice(0, at).split('\n').length, text, indent, m };
  }
}

/** A Vite + React + Inertia frontend for a Go app that has none (an app made before Larakit 0.5 needed one). */
function scaffoldGo(project, { version, local }) {
  const view = rootView(project);
  const viewDir = posix.dirname(view);
  const deps = {
    ...BASE, ...larakitPackages(project.dir, version, local),
    '@types/react': '^19.3.0', '@types/react-dom': '^19.3.0', typescript: '^5.9.3', vite: '^8.4.1',
  };
  const sorted = Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b)));
  const pkg = { private: true, type: 'module', scripts: { dev: 'vite', build: 'vite build', 'types:check': 'tsc --noEmit' }, dependencies: sorted, devDependencies: { 'laravel-vite-plugin': '^3.2.0' } };
  project.write('package.json', JSON.stringify(pkg, null, 4) + '\n', 'package');
  const linked = local ? `    // @larakit/* are linked to a local checkout (file:): they are read where they are linked, so they use the app's
    // React and Inertia, and served as source, so a change to them shows up.
    resolve: { preserveSymlinks: true },
    optimizeDeps: { exclude: ['@larakit/core', '@larakit/react'] },
` : '';
  project.write('vite.config.ts', `import inertia from '@inertiajs/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        laravel({ input: 'resources/js/app.tsx', refresh: [${JSON.stringify(viewDir + '/**')}], detectTls: false }),
        inertia(),
        react(),
        tailwindcss(),
    ],
${linked}    server: { host: 'localhost'${local ? ", watch: { ignored: ['!**/node_modules/@larakit/**'] }" : ''} },
});
`, 'frontend');
  if (!project.exists('tsconfig.json')) {
    project.write('tsconfig.json', JSON.stringify({
      compilerOptions: {
        target: 'ESNext', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, noEmit: true,
        isolatedModules: true, skipLibCheck: true, ...(local ? { preserveSymlinks: true } : {}), types: ['vite/client'],
      },
      include: ['resources/js/**/*.ts', 'resources/js/**/*.tsx', 'vite.config.ts'],
    }, null, 4) + '\n', 'frontend');
  }
  project.write('resources/js/app.tsx', `import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';

// The panel's own components, which its screens name with Component("..."): Vite finds them from here.
larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

void createInertiaApp({ progress: { color: '#4f46e5' } });
`, 'frontend');
  project.write('resources/css/app.css', `@import 'tailwindcss';
@import '@larakit/react/theme.css';

@source '../js';
@source '../../node_modules/@larakit/react/src';
`, 'frontend');
  if (!project.exists(view)) {
    project.write(view, `<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        {{viteReactRefresh}}
        {{vite "resources/js/app.tsx" (print "resources/js/pages/" .Component ".tsx")}}
        {{.Head}}
    </head>
    <body class="antialiased">
        {{.Body}}
    </body>
</html>
`, 'frontend');
  }
  for (const [p, name] of Object.entries(PAGES)) {
    if (!project.exists(`resources/js/pages/${p}.tsx`)) project.write(`resources/js/pages/${p}.tsx`, page(name), 'frontend');
  }
  const ignore = project.read('.gitignore');
  if (ignore !== undefined) {
    const add = ['node_modules/', '/public/build/', '/public/hot'].filter((l) => !ignore.split('\n').some((x) => x.trim() === l || x.trim() === l.replace(/^\//, '')));
    if (add.length) project.write('.gitignore', ignore.replace(/\n*$/, '\n') + add.join('\n') + '\n', 'frontend');
  }
  // The Inertia middleware: the panel's pages are Inertia pages.
  const mw = goInertia(project);
  if (mw && !mw.already) {
    const text = mw.text.slice(0, mw.at) + `${mw.indent}// Larakit 0.5 draws its screens as Inertia pages in the app's own frontend (resources/js).\n${mw.indent}${mw.m}.Web.Append(inertia.Middleware{})\n` + mw.text.slice(mw.at);
    project.write(mw.file, text, 'code');
    project.pendingImports = { file: mw.file, add: ['go.laravel.com/inertia'] };
    project.show(mw.file, mw.line, `+ ${mw.m}.Web.Append(inertia.Middleware{}) (the panel's pages are Inertia pages)`);
  } else if (!mw) {
    project.manual('', 0, 'Add inertia.Middleware{} to the web middleware (m.Web.Append(inertia.Middleware{}) in the Middleware option of laravel.Options): the panel\'s pages are Inertia pages.');
  }
  return { scaffold: true };
}

/** The frontend changes of the upgrade, staged in the project. */
function planFront(project, { lang, version, local }) {
  if (project.read('package.json') === undefined) {
    if (lang === 'go') return scaffoldGo(project, { version, local });
    project.manual('package.json', 0, 'This app has no frontend. Larakit 0.5 draws the panel with Inertia and React in the app\'s Vite build: add the React starter of `laravel new`, then run npx larakit upgrade again.');
    return { scaffold: false, missing: true };
  }
  const fe = planFrontend(project.dir, { lang, version, local });
  for (const c of fe.changes) project.write(c.file, c.text, c.file === 'package.json' ? 'package' : 'frontend');
  for (const m of fe.manual) project.manual('', 0, m);
  // @larakit/* at the new version (planFrontend adds them only when missing).
  const text = project.read('package.json');
  const pkg = JSON.parse(text);
  const want = larakitPackages(project.dir, version, local);
  let changed = false;
  for (const [name, range] of Object.entries(want)) {
    const section = ['dependencies', 'devDependencies'].find((s) => pkg[s]?.[name] !== undefined) ?? 'dependencies';
    const had = pkg[section]?.[name];
    if (had === range || (!name.startsWith('@larakit/') && had !== undefined)) continue;
    // Packages linked to a checkout stay linked, unless --local names one again.
    if (!local && /^(file|link):/.test(had ?? '')) continue;
    pkg[section] = { ...pkg[section], [name]: range };
    changed = true;
  }
  if (changed) {
    const indent = text.match(/^[ \t]+(?=")/m)?.[0] ?? '  ';
    project.write('package.json', JSON.stringify(pkg, null, indent) + '\n', 'package');
  }
  return { scaffold: false };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Copies                                                                                                              */

const list = (root, base = root) => (existsSync(root) ? readdirSync(root, { withFileTypes: true }) : [])
  .flatMap((e) => (e.isDirectory() ? list(join(root, e.name), base) : [relative(base, join(root, e.name)).replaceAll('\\', '/')]));
const same = (a, b) => a !== undefined && b !== undefined && a.replace(/\r\n/g, '\n').trimEnd() === b.replace(/\r\n/g, '\n').trimEnd();

/** A file of a copy: replaced when it is what was copied, else the new one goes beside it as .new. */
function refreshFile(project, rel, fresh, base, report) {
  const now = project.read(rel);
  if (now === undefined) { project.write(rel, fresh, 'refresh'); report.added.push(rel); return; }
  if (same(now, fresh)) return;
  if (base !== undefined && same(now, base)) { project.write(rel, fresh, 'refresh'); report.replaced.push(rel); return; }
  project.write(`${rel}.new`, fresh, 'refresh');
  report.kept.push({ file: rel, ...lineDiff(now, fresh) });
}

/**
 * The thin pages and plugins' ui copies brought up to date. `plugins` are { id, ui (folder of the plugin's ui now),
 * manifest (its larakit.json text), base (folder of the ui the copy came from, when it can be found) }.
 */
export function refreshCopies(project, { pages = true, plugins = [] } = {}) {
  const report = { added: [], replaced: [], kept: [], plugins: [] };
  if (pages) {
    for (const [p, name] of Object.entries(PAGES)) {
      const rel = `resources/js/pages/${p}.tsx`;
      if (!project.exists(rel)) continue;
      const now = project.read(rel);
      const base = PAGE_HISTORY.map((f) => f(name)).find((old) => same(now, old));
      refreshFile(project, rel, page(name), base, report);
    }
  }
  for (const plugin of plugins) {
    const to = `${COPIES}/${plugin.id}`;
    if (!project.exists(`${to}/larakit.json`)) continue;
    const before = report.added.length + report.replaced.length + report.kept.length;
    for (const file of list(plugin.ui)) {
      const fresh = readFileSync(join(plugin.ui, file), 'utf8');
      const base = plugin.base && existsSync(join(plugin.base, file)) ? readFileSync(join(plugin.base, file), 'utf8') : undefined;
      refreshFile(project, `${to}/${file}`, fresh, base, report);
    }
    if (!same(project.read(`${to}/larakit.json`), plugin.manifest)) project.write(`${to}/larakit.json`, plugin.manifest, 'refresh');
    if (report.added.length + report.replaced.length + report.kept.length > before) report.plugins.push(plugin.id);
  }
  return report;
}

/** The plugins of the app with a ui copy: where their ui is now, and the ui the copy came from when it can be found. */
async function pluginsOf(dir, lang) {
  let installed = [];
  try { installed = await language[lang].installed(dir); } catch { return []; }
  const out = [];
  for (const { module, dir: at } of installed) {
    let m;
    try { m = JSON.parse(readFileSync(join(at, 'larakit.json'), 'utf8')); } catch { continue; }
    if (m.ui === undefined || !existsSync(join(dir, COPIES, m.id, 'larakit.json'))) continue;
    let stamp;
    try { stamp = JSON.parse(readFileSync(join(dir, COPIES, m.id, 'larakit.json'), 'utf8')).version; } catch { /* none */ }
    out.push({ id: m.id, module, ui: join(at, m.ui), manifest: readFileSync(join(at, 'larakit.json'), 'utf8'), base: await baseOf(dir, lang, module, at, m, stamp) });
  }
  return out;
}

/** The folder of the plugin's ui at the version its copy was made from, if this computer still has it. */
async function baseOf(dir, lang, module, at, m, stamp) {
  if (!stamp) return undefined;
  const current = JSON.parse(readFileSync(join(at, 'larakit.json'), 'utf8'));
  if (current.version === stamp) return join(at, m.ui);
  if (lang === 'go') {
    try {
      const info = await runJSON(dir, 'go', ['mod', 'download', '-json', `${module}@v${stamp.replace(/^v/, '')}`]);
      return info.Dir && existsSync(join(info.Dir, m.ui)) ? join(info.Dir, m.ui) : undefined;
    } catch { return undefined; }
  }
  const registry = join(process.env.CARGO_HOME ?? join(homedir(), '.cargo'), 'registry', 'src');
  for (const index of existsSync(registry) ? readdirSync(registry) : []) {
    const folder = join(registry, index, `${module}-${stamp}`);
    if (existsSync(join(folder, m.ui))) return join(folder, m.ui);
  }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Packages                                                                                                            */

function packages(dir, lang, { version, local }) {
  if (lang === 'go') {
    return {
      files: ['go.mod', 'go.sum'],
      label: local ? 'larakit-go local' : `larakit-go ${version}`,
      command: local ? `go mod edit -replace=${GO_MODULE}=${local}/go && go get ${GO_MODULE}@v0.0.0` : `go get ${GO_MODULE}@v${version}`,
      async run() {
        if (local) {
          await run(dir, 'go', ['mod', 'edit', `-require=${GO_MODULE}@v0.0.0`, `-replace=${GO_MODULE}=${join(local, 'go')}`]);
          await run(dir, 'go', ['get', `${GO_MODULE}@v0.0.0`]);
        } else {
          await run(dir, 'go', ['mod', 'edit', `-dropreplace=${GO_MODULE}`]).catch(() => {});
          await run(dir, 'go', ['get', `${GO_MODULE}@v${version}`]);
        }
      },
      build: async (scratch) => run(dir, 'go', ['build', '-o', join(scratch, process.platform === 'win32' ? 'app.exe' : 'app'), '.']),
    };
  }
  return {
    files: ['Cargo.toml', 'Cargo.lock'],
    label: local ? 'larakit local' : `larakit ${version}`,
    command: local ? `cargo add larakit --path ${join(local, 'rust')}` : `cargo add larakit@=${version}`,
    run: () => run(dir, 'cargo', ['add', ...(local ? ['larakit', '--path', join(local, 'rust')] : [`larakit@=${version}`])]),
    build: () => run(dir, 'cargo', ['build']),
  };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Writing and putting back                                                                                            */

function snapshot(dir, rels) {
  return [...new Set(rels)].map((rel) => {
    const path = join(dir, rel);
    const stat = existsSync(path) ? statSync(path) : undefined;
    return { rel, path, original: stat?.isFile() ? readFileSync(path) : undefined };
  });
}

/** Puts the files back, and removes the folders made for new ones once they are empty again. */
export function restore(dir, saved) {
  for (const { path, original } of saved) {
    if (original === undefined) rmSync(path, { force: true });
    else if (!existsSync(path) || !readFileSync(path).equals(original)) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, original);
    }
  }
  const root = resolve(dir);
  for (const { path } of saved) {
    for (let at = dirname(path); at.startsWith(root + '/') && existsSync(at) && !readdirSync(at).length; at = dirname(at)) rmdirSync(at);
  }
}

/** Writes the staged files of some groups; gives the files written. */
export function writeStaged(project, groups) {
  const done = [];
  for (const [rel, { text, group }] of project.staged) {
    if (!groups.includes(group)) continue;
    const path = project.path(rel);
    if (text === null) {
      rmSync(path, { force: true });
      for (let at = dirname(path); at.startsWith(resolve(project.dir) + '/') && existsSync(at) && !readdirSync(at).length; at = dirname(at)) rmdirSync(at);
    } else {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
    done.push(rel);
  }
  return done;
}

function gitChanges(dir) {
  const r = spawnSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) return undefined;
  return r.stdout.split('\n').filter((l) => l.trim() && !l.includes('.larakit-upgrade.lock'));
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Planning                                                                                                            */

/** Everything the upgrade would change, without changing anything. */
export function planUpgrade(dir, { lang, from, to = VERSION, local }) {
  const project = new Project(dir, lang);
  const steps = compareVersions(from, to) < 0 ? stepsBetween(from, to) : [];
  const front = planFront(project, { lang, version: to, local });
  const opts = {
    registerUi(id) {
      const app = project.read('resources/js/app.tsx');
      const next = app === undefined ? undefined : registerUi(app, id);
      if (next === undefined) project.manual('resources/js/app.tsx', 0, `Pass the plugin ${id} to larakit({ plugins }): import ${id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())} from './larakit/plugins/${id}'.`);
      else project.write('resources/js/app.tsx', next, project.staged.get('resources/js/app.tsx')?.group ?? 'frontend');
    },
    importCss(path) {
      const css = project.read('resources/css/app.css');
      const next = css === undefined ? undefined : withImport(css, path);
      if (next === undefined) return false;
      project.write('resources/css/app.css', next, project.staged.get('resources/css/app.css')?.group ?? 'frontend');
      return true;
    },
  };
  for (const step of steps) step.run(project, opts);
  planDiscovery(project);
  project.shown.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  if (project.pendingImports) {
    // The Inertia import of the scaffold, after the codemods' own changes to that file.
    const { file, add } = project.pendingImports;
    project.write(file, goImports(project.read(file), { add }), 'code');
  }
  if ([...project.staged.keys()].some((r) => r.startsWith(COPIES + '/'))) {
    for (const change of ignorePlugins(dir)) if (!project.staged.has(change.file)) project.write(change.file, change.text, 'frontend');
  }
  return { project, steps, front };
}

/**
 * The list of what is in the panel's folders (see discover.js), for an app that has resources, pages or widgets in
 * them: written again, and named in the panel larakit install made, which loses what it registered by hand.
 */
function planDiscovery(project) {
  const read = (rel) => project.read(rel);
  const found = scan(project.dir, project.lang, read);
  if (!found.resources.length && !found.pages.length && !found.widgets.length) return;
  const plan = planDiscover(project.dir, project.lang, { read });
  const before = read(plan.panel);
  for (const c of plan.changes) project.write(c.file, c.text, 'code');
  if (plan.changes.some((c) => c.file !== plan.panel)) project.show(plan.file, 1, `${counted(found)}, listed for the panel`);
  if (plan.adopted) {
    const after = plan.changes.find((c) => c.file === plan.panel).text.split('\n');
    const line = before.split('\n').findIndex((l, i) => l !== after[i]) + 1;
    project.show(plan.panel, line, `+ ${project.lang === 'go' ? 'discoveredScreens(), discoveredPages(), discoveredWidgets()' : '.discovered()'}  (the panel has what ${plan.file} lists)`);
  }
  for (const r of plan.removed) project.show(plan.panel, r.line, `${r.call}  →  ${plan.file}`);
  for (const m of plan.manual) project.manual(plan.panel, 0, m);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The command                                                                                                         */

export async function upgradeProject(dir, values) {
  const view = createView();
  const dry = Boolean(values['dry-run']);
  const lang = detect(dir, values.lang);
  const tty = interactive() && !values.yes;
  if (!tty && !values.yes && !dry) throw new Error('Add --yes to upgrade without questions, in a terminal nobody answers.');
  const local = checkout(dir, values.local, lang);
  const now = currentVersions(dir, lang);
  const from = values.from?.replace(/^v/, '') ?? now.server ?? (now.local ? VERSION : undefined);
  if (!from) throw new Error(`Can't tell which Larakit this app uses (no ${lang === 'go' ? GO_MODULE + ' in go.mod' : 'larakit in Cargo.toml'}). Run npx larakit install, or say it with --from 0.4.5.`);
  const to = VERSION;
  const Lang = lang === 'go' ? 'Go' : 'Rust';
  view.intro(`Larakit ${from === to ? to : `${from} → ${to}`} · Laravel ${Lang}${local ? ' · local checkout' : ''}${dry ? ' · dry run' : ''}`);
  const newer = [[from, `Larakit ${from}`], [now.npm, `@larakit/react ${now.npm}`]].find(([v]) => v && compareVersions(v, to) > 0);
  if (newer) {
    view.outro(`This app has ${newer[1]}, newer than this larakit (${to}). ${staleAdvice('upgrade')}`);
    return 1;
  }
  // Larakit moves with Laravel's minor version: on another, the app's own code has to move first.
  const framework = frameworkOf(dir, lang);
  if (framework && !onFramework(framework)) {
    view.outro(frameworkAdvice(lang, framework, 'upgrade'));
    return 1;
  }

  const lock = join(dir, '.larakit-upgrade.lock');
  if (!dry) {
    try { writeFileSync(lock, String(process.pid), { flag: 'wx' }); } catch (error) {
      if (error.code === 'EEXIST') throw new Error('Another upgrade is in progress. If it was interrupted, remove the stale .larakit-upgrade.lock first.');
      throw error;
    }
  }
  let scratch;
  try {
    const changes = gitChanges(dir);
    if (changes?.length) {
      view.warn('You have uncommitted changes.');
      if (tty && !dry) {
        const go = await ask(view, { question: 'Continue anyway?', kind: 'confirm', fallback: false });
        if (!go) { view.outro('Nothing changed.'); return 1; }
      } else view.gap();
    }

    let plan;
    try {
      plan = planUpgrade(dir, { lang, from, to, local });
    } catch (error) {
      view.fail("Can't upgrade", firstLine(error.message));
      throw Object.assign(error, { shown: true });
    }
    const { project, front } = plan;
    if (front.missing) {
      view.fail("Can't upgrade", 'This app has no package.json, so no frontend to draw the panel in.');
      for (const t of project.todo) view.line(t.text);
      view.outro('Nothing changed.');
      return 1;
    }
    const plugins = dry ? [] : await pluginsOf(dir, lang);

    // The code changes, before anything is written.
    if (project.shown.length) {
      view.heading('These code changes will be made:');
      const width = Math.min(38, Math.max(...project.shown.map((s) => `${s.file}:${s.line}`.length)));
      for (const s of project.shown) view.line(`${`${s.file}:${s.line}`.padEnd(width)}  ${s.text}`);
      if (tty && !dry) {
        const go = await ask(view, { question: 'Continue?', kind: 'confirm', fallback: true, quiet: true });
        view.line(`Continue?  ${go ? 'Yes' : 'No'}`);
        if (!go) { view.outro('Nothing changed.'); return 1; }
      }
      view.gap();
    }
    const tools = packages(dir, lang, { version: to, local });
    const pm = packageManager(dir);
    const npm = project.staged.has('package.json') || front.scaffold;

    if (dry) {
      const groups = { package: 'package.json', frontend: 'Frontend', code: 'Code', copies: 'Plugin copies' };
      const files = [...project.staged].map(([rel, { text, group }]) => `${text === null ? 'delete' : project.exists(rel) && existsSync(project.path(rel)) ? 'change' : 'create'}  ${rel}  ${gray(`(${groups[group] ?? group})`)}`);
      const report = refreshCopies(project, { plugins });
      for (const r of [...report.added, ...report.replaced]) files.push(`refresh  ${r}`);
      for (const k of report.kept) files.push(`create  ${k.file}.new  ${gray(`(you changed ${k.file}: +${k.added} -${k.removed})`)}`);
      view.answered('These files would change', files.length ? files.join('\n│  ') : 'none');
      const commands = [compareVersions(from, to) < 0 || local ? tools.command : '', npm && `${pm.name} install`, lang === 'go' ? 'go build .' : 'cargo build', `${pm.name} run build`, 'larakit:doctor'].filter(Boolean);
      view.answered('These commands would run', commands.join('\n│  '));
      todoList(view, project);
      view.outro('Dry run: nothing changed.');
      return 0;
    }

    // Everything up to a working build is put back when a step fails.
    const lockFile = pm.lock ?? (front.scaffold ? 'package-lock.json' : undefined);
    const saved = snapshot(dir, [...project.staged.keys(), ...tools.files, 'package.json', ...(lockFile ? [lockFile] : []), ...[...project.staged.keys()].map((r) => `${r}.new`)]);
    scratch = mkdtempSync(join(tmpdir(), 'larakit-upgrade-'));
    let refreshed;
    try {
      const already = [];
      const move = compareVersions(from, to) < 0 || Boolean(local);
      if (move || npm) await view.step('Packages updated', async () => {
        if (move) await tools.run();
        if (npm) {
          writeStaged(project, ['package']);
          await run(dir, pm.name, ['install']);
        }
        return `${tools.label} · @larakit/* ${local || now.local ? 'local' : to}`;
      });
      else already.push(`Larakit ${to}`);
      if (project.shown.length || [...project.staged.values()].some((s) => s.group === 'code')) {
        await view.step('Code updated', async () => {
          const written = writeStaged(project, ['code']);
          const goFiles = written.filter((f) => f.endsWith('.go') && existsSync(join(dir, f)));
          if (goFiles.length) await run(dir, 'gofmt', ['-w', ...goFiles]);
          const files = [...new Set(project.shown.map((s) => s.file))];
          const n = project.shown.length;
          return `${n} change${n === 1 ? '' : 's'} in ${files.length === 1 ? files[0] : `${files.length} files`}`;
        });
      }
      if ([...project.staged.values()].some((x) => x.group === 'frontend' || x.group === 'copies')) {
        await view.step('Frontend ready', async () => {
          writeStaged(project, ['frontend', 'copies']);
          return front.scaffold ? 'added Vite · Inertia · React' : 'Inertia · React';
        });
      } else already.push('the frontend');
      if (already.length) view.note(`Already there: ${already.join(', ')}.`);
      // Pages and plugins' ui copies: from the versions installed now.
      const fresh = await pluginsOf(dir, lang);
      const report = refreshCopies(project, { plugins: fresh.length ? fresh : plugins });
      if (report.added.length || report.replaced.length || report.kept.length) {
        for (const r of [...project.staged.keys()].filter((k) => project.staged.get(k).group === 'refresh')) {
          if (!saved.some((s) => s.rel === r)) saved.push(...snapshot(dir, [r]));
        }
        await view.step('Copies refreshed', async () => {
          writeStaged(project, ['refresh']);
          const parts = [];
          const pages = [...report.added, ...report.replaced].filter((f) => f.startsWith('resources/js/pages/')).length;
          if (pages) parts.push(`${pages} page${pages === 1 ? '' : 's'}`);
          if (report.plugins.length) parts.push(report.plugins.join(', '));
          if (report.kept.length) parts.push(`${report.kept.length} .new`);
          return parts.join(' · ');
        });
        refreshed = report;
      }
      if (values['no-build']) view.warn('Build skipped', 'Build and run npx larakit doctor yourself.');
      else {
        await view.step('Built', async (start) => {
          await tools.build(scratch);
          const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
          if (pkg.scripts?.build) await run(dir, pm.name, ['run', 'build']);
          return took(start);
        });
      }
    } catch (error) {
      try { restore(dir, saved); } catch (rollbackError) { view.line(`Could not fully roll back: ${rollbackError.message}`); }
      const detail = error.output ?? error.message;
      for (const l of String(detail).split('\n').filter((l) => /error|\.go:\d+|\.rs:\d+|-->/i.test(l)).slice(0, 8)) view.note(l.trim().slice(0, 160));
      todoList(view, project);
      view.outro('All changes were rolled back.');
      throw Object.assign(error, { shown: true });
    }

    if (!values['no-build']) {
      let packageProblems = 0;
      try {
        const version = await serverVersion(dir, lang);
        for (const [level, text] of frontendFindings(dir, { lang, version })) {
          if (level === 2) { project.manual('', 0, text); packageProblems++; }
        }
      } catch { /* the app's doctor says more */ }
      await appDoctor(view, dir, lang, packageProblems);
    }
    for (const k of refreshed?.kept ?? []) {
      project.manual(`${k.file}.new`, 0, `You changed ${posix.basename(k.file)}, so the new one is beside it (+${k.added} -${k.removed}): merge it, then delete the .new.`);
    }
    const todo = todoList(view, project);
    view.gap();
    // Run once (npx, bunx): the larakit installed globally may be the one left behind.
    const installed = installedNote();
    view.box(todo ? 'Upgraded with follow-up steps' : `Upgraded to ${to}`, [
      todo ? 'Finish the remaining manual steps shown above.' : `Everything is up to date on Larakit ${cyan(to)}.`,
      ...(installed ? [installed] : []),
    ], { tone: todo ? 'warn' : 'success', icon: todo ? '▲' : '✓' });
    return todo ? 1 : 0;
  } finally {
    if (scratch) rmSync(scratch, { recursive: true, force: true });
    if (!dry) rmSync(lock, { force: true });
  }
}

/** The "Do this yourself" list; gives how many there are. */
function todoList(view, project) {
  if (!project.todo.length) return 0;
  view.gap();
  view.warn('Do this yourself:');
  for (const t of project.todo) view.line(`${t.file ? `${t.file}${t.line ? `:${t.line}` : ''} — ` : ''}${t.text}`);
  return project.todo.length;
}

