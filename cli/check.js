import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { find } from './chrome.js';
import { languages } from './create.js';
import { HOOKS } from './hooks.js';

const name = /^[a-z0-9-]+$/, file = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
const keys = ['$schema', 'id', 'name', 'version', 'protocol', 'languages', 'ui', 'script', 'style', 'columns', 'fields', 'widgets', 'pages', 'bars', 'replaces', 'hooks', 'permissions'];

const folder = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;

/** Every problem in a manifest, as text. `dir` is the plugin's folder, for its ui. */
export function manifest(m, files, dir) {
  const bad = [];
  if (typeof m !== 'object' || m === null || Array.isArray(m)) return ['it must be an object'];
  for (const k of Object.keys(m)) if (!keys.includes(k)) bad.push(`"${k}" is not a known name`);
  for (const k of ['id', 'name', 'version']) if (typeof m[k] !== 'string' || !m[k]) bad.push(`${k} must be text and not empty`);
  if (typeof m.id === 'string' && m.id && !name.test(m.id)) bad.push('id must be lowercase letters, digits and dashes');
  if (m.protocol !== 1) bad.push('protocol must be 1');
  const list = (k) => Array.isArray(m[k]) && m[k].every((v) => typeof v === 'string');
  if (!list('languages') || !m.languages.length || m.languages.some((l) => !['go', 'rust'].includes(l))) bad.push('languages must list go, rust or both');
  let components = 0;
  for (const k of ['columns', 'fields', 'widgets', 'pages', 'bars']) {
    if (m[k] === undefined) continue;
    if (!list(k) || m[k].some((v) => !name.test(v))) { bad.push(`${k} must be a list of names: lowercase letters, digits and dashes`); continue; }
    if (new Set(m[k]).size !== m[k].length) bad.push(`${k} has a name twice`);
    components += m[k].length;
  }
  if (m.permissions !== undefined && !list('permissions')) bad.push('permissions must be a list of texts');
  if (m.ui !== undefined) {
    if (typeof m.ui !== 'string' || !folder.test(m.ui) || m.ui.length > 200) bad.push('ui must be a folder below larakit.json, such as "ui"');
    else if (dir && !['index.tsx', 'index.ts', 'index.jsx', 'index.js'].some((f) => existsSync(join(dir, m.ui, f)))) bad.push(`the folder ${m.ui} has no index.tsx`);
  }
  const draws = Boolean(m.ui || m.script);
  for (const k of ['script', 'style']) {
    if (m[k] === undefined || m[k] === '') continue;
    if (typeof m[k] !== 'string' || !file.test(m[k])) bad.push(`${k} must be the name of a file in assets`);
    else if (!files.includes(m[k])) bad.push(`the file assets/${m[k]} is missing`);
  }
  if (m.replaces !== undefined) {
    if (!list('replaces')) bad.push('replaces must be a list of texts');
    else {
      for (const p of m.replaces) if (!['nav', 'topbar', 'tenantSwitcher', 'header', 'breadcrumb', 'table', 'cell', 'badge', 'empty', 'pagination', 'filters', 'form', 'field', 'button', 'section', 'tabs', 'modal', 'dashboard', 'widget', 'stat', 'toast', 'loading'].includes(p)) bad.push(`"${p}" in replaces is not a part`);
      if (new Set(m.replaces).size !== m.replaces.length) bad.push('replaces has a name twice');
      if (m.replaces.length && !draws) bad.push('it replaces parts, but has no ui');
    }
  }
  if (m.hooks !== undefined) {
    if (!list('hooks')) bad.push('hooks must be a list of texts');
    else {
      for (const h of m.hooks) if (!HOOKS.includes(h)) bad.push(`"${h}" in hooks is not a hook`);
      if (new Set(m.hooks).size !== m.hooks.length) bad.push('hooks has a name twice');
      if (m.hooks.length && !draws) bad.push('it uses hooks, but has no ui');
    }
  }
  if (components && !draws) bad.push('it has columns, fields, widgets, pages or bars, but no ui');
  return bad;
}

function run(command, args, cwd, limit) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', late = false;
    const add = (b) => { out += b; };
    child.stdout.setEncoding('utf8').on('data', add);
    child.stderr.setEncoding('utf8').on('data', add);
    const timer = limit && setTimeout(() => { late = true; child.kill('SIGKILL'); }, limit);
    child.on('error', (e) => { clearTimeout(timer); done({ code: -1, out: e.code === 'ENOENT' ? `${command} is not installed` : e.message }); });
    child.on('close', (code) => { clearTimeout(timer); done({ code: late ? -1 : code, out: late ? out + '\nit took too long' : out }); });
  });
}

/** The nearest folder above dir that has the file, or null. */
function above(dir, needs) {
  for (let at = dirname(dir); ; at = dirname(at)) {
    if (existsSync(join(at, needs))) return at;
    if (dirname(at) === at) return null;
  }
}

function sources(dir, ending) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.') || ['target', 'node_modules', 'vendor'].includes(e.name)) return [];
    const path = join(dir, e.name);
    return e.isDirectory() ? sources(path, ending) : e.name.endsWith(ending) ? [readFileSync(path, 'utf8')] : [];
  });
}

// What a copy of a plugin's ui may import: the application has these, and nothing else is promised.
const shared = /^(react|react-dom|@inertiajs\/react|@larakit\/react|@larakit\/core)(\/.*)?$/;

/** The files under dir, with their path below it. */
function files(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory()
    ? (e.name === 'node_modules' ? [] : files(join(dir, e.name), base))
    : [relative(base, join(dir, e.name)).split(sep).join('/')]);
}

/** The ui folder: what it imports, the names of larakit.json in it, its CSS and, when TypeScript is there, its types. */
async function testUi(dir, m, say) {
  const root = join(dir, m.ui), list = files(root);
  const code = list.filter((f) => /\.[cm]?[jt]sx?$/.test(f) && !/\.(test|spec)\.[jt]sx?$/.test(f));
  let bad = 0, text = '';
  for (const f of code) {
    const source = readFileSync(join(root, f), 'utf8');
    text += source + '\n';
    for (const [, named, bare] of source.matchAll(/(?:^|[\s;])(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|(?:^|[\s;])import\s*\(?\s*['"]([^'"]+)['"]/gm)) {
      const from = named ?? bare;
      if (from === undefined) continue;
      if (from.startsWith('.')) {
        const target = resolve(dirname(join(root, f)), from);
        if (target !== root && !target.startsWith(root + sep)) { bad++; say.fail(`${m.ui}/${f} imports ${from}, outside the ui folder: the application copies only the folder`); }
      } else if (!shared.test(from)) { bad++; say.fail(`${m.ui}/${f} imports ${from}: a copy in an application has only react, @inertiajs/react, @larakit/react and @larakit/core`); }
    }
  }
  if (!bad) say.ok(`${m.ui}: imports only react, @larakit/* and its own files`);
  if (!/export\s+default\b/.test(readFileSync(join(root, code.find((f) => /^index\.[jt]sx?$/.test(f)) ?? code[0] ?? ''), 'utf8'))) {
    say.fail(`${m.ui}/index.tsx has no default export: export default () => definePlugin({ id: '${m.id}', ... })`);
  }
  const missing = [];
  for (const k of ['columns', 'fields', 'widgets', 'pages', 'bars', 'hooks', 'replaces']) {
    for (const n of m[k] ?? []) if (!new RegExp(`(^|[\\s{,])(['"]?)${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\2\\s*:`, 'm').test(text)) missing.push(`${k.replace(/s$/, '')} ${n}`);
  }
  if (missing.length) say.warn(`${m.ui} doesn't seem to draw ${missing.join(', ')}, which larakit.json lists`);
  for (const f of list.filter((f) => f.endsWith('.css'))) {
    const css = readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    if (/(@import\s+|url\(\s*)['"]?(https?:)?\/\//i.test(css)) say.warn(`${m.ui}/${f} loads something from another site, which many applications block`);
  }
  // The types: with the plugin's own dev packages (npm install), against @larakit/react.
  let tsc;
  for (let at = dir; ; at = dirname(at)) {
    if (existsSync(join(at, 'node_modules', 'typescript', 'bin', 'tsc'))) { tsc = join(at, 'node_modules', 'typescript', 'bin', 'tsc'); break; }
    if (dirname(at) === at) break;
  }
  if (!tsc || !existsSync(join(dir, 'tsconfig.json'))) {
    say.skip(`types of ${m.ui}: run npm install in the plugin first (its package.json has TypeScript and @larakit/react), and keep a tsconfig.json`);
    return;
  }
  const { code: status, out } = await run(process.execPath, [tsc, '--noEmit', '-p', dir], dir, 120000);
  if (status === 0) say.ok(`types of ${m.ui}`);
  else say.fail(`types of ${m.ui}\n${out.trim().split('\n').slice(-30).map((l) => '      ' + l).join('\n')}`);
}

/** Tests the plugin in a directory, prints what it finds and returns the exit code. */
export async function test(where, skip) {
  const dir = resolve(where), asked = (skip ?? '').split(',').filter(Boolean), skipped = asked.filter((s) => s !== 'browser');
  if (skipped.length) languages(skipped.join(','));
  let failed = 0, warned = 0;
  const say = {
    ok: (t) => console.log(`ok    ${t}`),
    fail: (t) => { failed++; console.log(`FAIL  ${t}`); },
    warn: (t) => { warned++; console.log(`warn  ${t}`); },
    skip: (t) => { warned++; console.log(`skip  ${t}`); },
  };
  const end = () => {
    console.log(failed ? `\n${failed} failed, ${warned} to look at.` : warned ? `\nPassed, with ${warned} to look at.` : '\nPassed.');
    return failed ? 1 : 0;
  };
  const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
  const assets = join(dir, 'assets');
  const files = existsSync(assets) ? readdirSync(assets).filter((f) => statSync(join(assets, f)).isFile()) : [];

  let m;
  try { m = json(join(dir, 'larakit.json')); } catch (e) { say.fail(`larakit.json can't be read: ${e.message}`); return end(); }
  const bad = manifest(m, files, dir);
  if (bad.length) { bad.forEach((b) => say.fail(`larakit.json: ${b}`)); return end(); }
  say.ok('larakit.json');

  if (m.style) {
    const css = readFileSync(join(assets, m.style), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    if (/(@import\s+|url\(\s*)['"]?(https?:)?\/\//i.test(css)) say.warn(`${m.style} loads something from another site, which many applications block`);
    else say.ok(m.style);
  }

  if (m.ui) await testUi(dir, m, say);

  if (m.script) {
    say.warn(`${m.script} is a plain script, which only the embedded UI of Larakit 0.4 loads: the 0.5 panel draws a plugin's ui folder`);
    let examples = {};
    const path = join(dir, 'larakit.test.json');
    try { if (existsSync(path)) examples = json(path) ?? {}; } catch (e) { say.fail(`larakit.test.json can't be read: ${e.message}`); }
    // A process of its own, so that an endless loop can be stopped.
    const input = { dir: assets, script: m.script, want: { column: m.columns ?? [], field: m.fields ?? [], widget: m.widgets ?? [], page: m.pages ?? [], bar: m.bars ?? [], replace: m.replaces ?? [], hook: m.hooks ?? [] }, examples };
    const child = async (file, flags, input, limit, title) => {
      const { code, out } = await run(process.execPath, [...flags, join(import.meta.dirname, file), JSON.stringify(input)], dir, limit);
      for (const l of out.split('\n').filter((l) => l.startsWith('\u0001'))) { const [kind, text] = JSON.parse(l.slice(1)); say[kind](text); }
      if (code !== 0) say.fail(`${title}: ${out.split('\n').filter((l) => l && !l.startsWith('\u0001')).join('\n').slice(-2000) || 'it stopped without an answer'}`);
    };
    const before = failed;
    await child('script.js', ['--no-warnings', '--experimental-vm-modules'], input, 15000, m.script);

    const browser = find();
    if (asked.includes('browser')) say.skip('browser, as you asked');
    else if (!browser) say.skip('browser: no Chrome, Chromium or Edge found. Set LARAKIT_BROWSER to its path');
    else if (failed > before) say.skip('browser: fix the script first');
    else {
      const profile = mkdtempSync(join(tmpdir(), 'larakit-browser-'));
      try { await child('browser.js', [], { dir, manifest: m, examples, path: browser, profile }, 180000, 'browser'); }
      finally { try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* the system clears it */ } }
    }
  }

  const steps = {
    go: { needs: 'go.mod', check: [/\.Check\(\)/, '_test.go'], commands: [['go', 'vet', './...'], ['go', 'test', '-count=1', './...']] },
    rust: { needs: 'Cargo.toml', check: [/\.check\(\)/, '.rs'], commands: [['cargo', 'test', '--quiet']] },
  };
  for (const [lang, { needs, check, commands }] of Object.entries(steps)) {
    if (!m.languages.includes(lang)) {
      if (existsSync(join(dir, needs))) say.warn(`${needs} is here, but larakit.json does not list ${lang}`);
      continue;
    }
    if (skipped.includes(lang)) { say.skip(`${lang}, as you asked`); continue; }
    // A plugin inside an application has no go.mod or Cargo.toml of its own: the application's are tested.
    let root = dir, own = commands;
    if (!existsSync(join(dir, needs))) {
      root = above(dir, needs);
      if (!root) { say.fail(`larakit.json lists ${lang}, but ${needs} is missing here and in the folders above`); continue; }
      const path = './' + relative(root, dir).split(sep).join('/') + '/...';
      own = lang === 'go' ? [['go', 'vet', path], ['go', 'test', '-count=1', path]] : commands;
      say.ok(`${lang}: the plugin is part of the application in ${relative(dir, root).split(sep).join('/')}`);
    }
    if (![dir, root].some((d) => sources(d, check[1]).some((s) => check[0].test(s)))) say.warn(`no ${lang} test calls ${lang === 'go' ? 'Check()' : 'check()'}, so nothing tests that a panel accepts the plugin`);
    for (const [command, ...args] of own) {
      const { code, out } = await run(command, args, root);
      const title = [command, ...args].join(' ');
      if (code === 0) say.ok(title);
      else { say.fail(`${title}\n${out.trim().split('\n').slice(-30).map((l) => '      ' + l).join('\n')}`); break; }
    }
  }
  return end();
}
