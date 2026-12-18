// The codemods of `larakit upgrade`: small rewrites of the application's own code, one list per version step. A
// codemod changes code only where it recognises the shape for certain (see source.js); everything else becomes a
// "Do this yourself" line with the file and line. Each change is shown before anything is written.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { chain, closing, edit, goFields, items, lineAt, lineStart, literal, mask, wholeLines } from './source.js';

const GO_MODULE = 'github.com/larakitdev/larakit-go';
const COPIES = 'resources/js/larakit/plugins';
const PARTS_DIR = 'resources/js/larakit/components/parts';
const SKIP = new Set(['node_modules', 'target', 'vendor', '.git', 'storage', 'dist', '.demo', '.larakit-upgrade']);
const pascal = (s) => s[0].toUpperCase() + s.slice(1);
const camel = (id) => id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

/** The application's files as the upgrade will leave them: what is on disk, with the planned changes over it. */
export class Project {
  constructor(dir, lang) {
    this.dir = dir;
    this.lang = lang;
    this.staged = new Map(); // relative path → { text (null: removed), group }
    this.shown = [];         // code changes shown before "Continue?": { file, line, text }
    this.todo = [];          // "Do this yourself": { file, line, text }
    this.state = { favicons: [], stylesheets: [], retired: [] };
  }
  path(rel) { return join(this.dir, rel); }
  exists(rel) {
    const s = this.staged.get(rel);
    return s ? s.text !== null : existsSync(this.path(rel));
  }
  read(rel) {
    const s = this.staged.get(rel);
    if (s) return s.text ?? undefined;
    const at = this.path(rel);
    return existsSync(at) && statSync(at).isFile() ? readFileSync(at, 'utf8') : undefined;
  }
  /** Plans a new text for a file (group: code, frontend, package or copies). */
  write(rel, text, group = 'code') {
    const disk = existsSync(this.path(rel)) ? readFileSync(this.path(rel), 'utf8') : undefined;
    if (text === disk) this.staged.delete(rel);
    else this.staged.set(rel, { text, group: this.staged.get(rel)?.group ?? group });
  }
  remove(rel, group = 'code') {
    if (existsSync(this.path(rel)) || this.staged.has(rel)) this.staged.set(rel, { text: null, group });
  }
  show(file, line, text) { this.shown.push({ file, line, text }); }
  manual(file, line, text) {
    if (!this.todo.some((t) => t.file === file && t.line === line && t.text === text)) this.todo.push({ file, line, text });
  }
  /** Every file of the app below `under` whose name passes `want`, skipping dependencies, builds and plugin copies. */
  files(want, under = '') {
    const out = [];
    const walk = (rel) => {
      let entries;
      try { entries = readdirSync(this.path(rel), { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const r = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDirectory()) {
          if (SKIP.has(e.name) || r === COPIES || r === 'public/build' || r === 'bootstrap/ssr' || e.name.startsWith('.')) continue;
          walk(r);
        } else if (want(r)) out.push(r);
      }
    };
    walk(under);
    for (const [rel, s] of this.staged) if (s.text !== null && want(rel) && !out.includes(rel)) out.push(rel);
    return out.filter((r) => this.exists(r)).sort();
  }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Go                                                                                                                  */

/** The name a Go file gives larakit-go, or undefined when it doesn't import it. */
function goAlias(text) {
  const m = text.match(new RegExp(`(?:^|\\n)\\s*(?:import\\s+)?(\\w+|\\.|_)?\\s*"${GO_MODULE.replaceAll('.', '\\.')}"`));
  if (!m) return undefined;
  return m[1] && m[1] !== '_' ? m[1] : 'larakit';
}

/** The composite literals of `alias.Type{` in a Go file: { open, close, fields }. */
function goLiterals(masked, alias, type) {
  const out = [];
  const re = new RegExp(`\\b${alias}\\s*\\.\\s*${type}\\s*\\{`, 'g');
  for (const m of masked.matchAll(re)) {
    // *larakit.Panel { is a type before a body, []larakit.Plugin{ a slice: neither is a literal of fields.
    const before = masked.slice(0, m.index).trimEnd().at(-1);
    if (before === '*' || before === ']') continue;
    const open = m.index + m[0].length - 1;
    const found = goFields(masked, open);
    if (found) out.push({ open, close: found.close, fields: found.fields, start: m.index });
  }
  return out;
}

const field = (lit, key) => lit.fields.find((f) => f.key === key);
const textOf = (text, [from, to]) => text.slice(from, to).trim();
const short = (s, n = 48) => { const one = s.replace(/\s+/g, ' ').trim(); return one.length > n ? one.slice(0, n - 1) + '…' : one; };

/** Go: Login/Logout → Auth: AppAuth(...) (LA-315). */
function goSignIn(f) {
  for (const lit of goLiterals(f.masked, f.alias, 'Panel')) {
    const login = field(lit, 'Login'), logout = field(lit, 'Logout'), auth = field(lit, 'Auth');
    if (login && auth) {
      f.manual(login.start, 'Login and Auth are both set, which Larakit 0.4 refused too. Keep one: Auth: larakit.Auth[User]() for Larakit\'s sign-in, or Auth: larakit.AppAuth("/login") for the app\'s.');
      continue;
    }
    if (login) {
      const value = textOf(f.text, login.value);
      f.edit(login.start, login.end, `Auth: ${f.alias}.AppAuth(${value})`);
      f.show(login.start, `Login: ${short(value, 24)}${logout ? ' / Logout' : ''}  →  Auth: ${f.alias}.AppAuth(${short(value, 24)})`);
    }
    if (logout) {
      f.remove(logout);
      const value = short(textOf(f.text, logout.value), 30);
      if (login) {
        f.manual(logout.start, `Logout: ${value} was removed. With the app's sign-in, "Log out" posts to the app's own route: add a POST route that signs out (${value}) and redirects, then write Auth: ${f.alias}.AppAuth(${short(textOf(f.text, login.value), 24)}).Logout("/logout").`);
      } else if (!auth) {
        f.show(logout.start, `Logout: ${value} removed`);
        f.manual(logout.start, 'The panel has no sign-in setting. Set Auth: larakit.Auth[User]() (Larakit\'s pages) or larakit.AppAuth("/login") (the app\'s).');
      } else f.show(logout.start, `Logout: ${value} removed (Larakit's own sign-in signs out)`);
    }
  }
}

/** Go: DefaultCSP and CSP: "-" are gone; an empty CSP sends none (LA-314). */
function goCsp(f) {
  for (const lit of goLiterals(f.masked, f.alias, 'Panel')) {
    const csp = field(lit, 'CSP');
    if (!csp) continue;
    const value = textOf(f.text, csp.value);
    if (new RegExp(`^${f.alias}\\s*\\.\\s*DefaultCSP$`).test(value) || value === '"-"') {
      f.remove(csp);
      f.show(csp.start, `CSP: ${value} removed${value === '"-"' ? '' : ' (no default policy in 0.5: the app sets its own)'}`);
    }
  }
}

/** Go: Favicon is gone: the tab's icon is a <link> in the root view (LA-317). */
function goFavicon(f) {
  for (const lit of goLiterals(f.masked, f.alias, 'Panel')) {
    const icon = field(lit, 'Favicon');
    if (!icon) continue;
    f.remove(icon);
    const href = literal(textOf(f.text, icon.value));
    f.favicon(icon.start, href, textOf(f.text, icon.value));
  }
}

/** Go: Theme.Stylesheets is gone: the app's CSS imports them (LA-317). */
function goStylesheets(f) {
  const panels = goLiterals(f.masked, f.alias, 'Panel');
  for (const lit of goLiterals(f.masked, f.alias, 'Theme')) {
    const sheets = field(lit, 'Stylesheets');
    if (!sheets) continue;
    const list = f.masked.slice(...sheets.value).match(/^\[\]string\s*\{/);
    const hrefs = [];
    if (list) {
      const open = sheets.value[0] + list[0].length - 1;
      for (const item of items(f.masked, open)?.list ?? []) hrefs.push(literal(f.text.slice(item.start, item.end)));
    }
    // A theme that only had stylesheets goes with them, when it is a field of the panel.
    const owner = panels.flatMap((p) => p.fields).find((x) => x.key === 'Theme' && x.value[0] <= lit.start && lit.close < x.value[1] + 1);
    if (lit.fields.length === 1 && owner && f.masked.slice(owner.value[0], lit.start).trim() === '' && f.masked.slice(lit.close + 1, owner.value[1]).trim() === '') {
      f.remove(owner);
    } else f.remove(sheets);
    f.stylesheets(sheets.start, hrefs, textOf(f.text, sheets.value));
  }
}

/** The lines of a Go statement starting at `at` up to the end of its line (and an `if err != nil { … }` after it). */
function goStatement(f, at, err) {
  const { start } = lineStart(f.text, at);
  let end = f.text.indexOf('\n', at) + 1;
  if (err && err !== '_') {
    const next = f.masked.slice(end).match(new RegExp(`^\\s*if\\s+${err}\\s*!=\\s*nil\\s*\\{`));
    if (next) {
      const close = closing(f.masked, end + next[0].length - 1);
      if (close > 0) end = f.text.indexOf('\n', close) + 1;
    }
  }
  return [start, end];
}

/** Go: Plugin.Files and the embed of the 0.4 script's assets are gone (LA-317). */
function goPluginFiles(f) {
  for (const lit of goLiterals(f.masked, f.alias, 'Plugin')) {
    const files = field(lit, 'Files');
    if (!files) continue;
    f.remove(files);
    const value = textOf(f.masked, files.value);
    f.show(files.start, `Files: ${short(value, 24)} removed (0.5 plugins draw with a ui folder)`);
    if (!/^[A-Za-z_]\w*$/.test(value)) {
      f.manual(files.start, `Files: ${short(value)} was removed: take out what only fed it.`);
      continue;
    }
    // files, err := fs.Sub(assets, "assets") [if err != nil { … }]
    const sub = f.masked.match(new RegExp(`^[ \\t]*${value}\\s*,\\s*(\\w+)\\s*:?=\\s*fs\\s*\\.\\s*Sub\\s*\\(`, 'm'));
    if (!sub) {
      f.manual(files.start, `${value} only fed Files: take out where it is made, and its embed.`);
      continue;
    }
    const open = sub.index + sub[0].length - 1;
    const args = items(f.masked, open)?.list ?? [];
    const embedVar = args[0] && f.text.slice(args[0].start, args[0].end).trim();
    const folder = args[1] && literal(f.text.slice(args[1].start, args[1].end));
    const [from, to] = goStatement(f, sub.index, sub[1]);
    f.editRaw(from, to, '');
    if (!/^\w+$/.test(embedVar ?? '') || folder === undefined) continue;
    // The embedded FS: dropped when nothing else reads it, else only the folder leaves its //go:embed line.
    const uses = [...f.masked.matchAll(new RegExp(`\\b${embedVar}\\b`, 'g'))].length;
    const decl = f.text.match(new RegExp(`^([ \\t]*)//go:embed ([^\\n]+)\\n(?:[ \\t]*//[^\\n]*\\n)*[ \\t]*(?:var\\s+)?${embedVar}\\s+embed\\.FS[^\\n]*\\n`, 'm'));
    if (!decl) continue;
    const patterns = decl[2].trim().split(/\s+/);
    if (uses <= 2) {
      f.editRaw(...wholeLines(f.text, decl.index + decl[1].length, decl.index + decl[0].length - 1));
    } else if (patterns.includes(folder)) {
      const kept = patterns.filter((p) => p !== folder);
      const at = decl.index + decl[1].length;
      f.editRaw(at, at + `//go:embed ${decl[2]}`.length, `//go:embed ${kept.join(' ')}`);
    }
  }
}

/** Go: the panel's Plugins list without one plugin, or undefined when it isn't in a list of the panel. */
function goDropPlugin(f, call) {
  for (const lit of goLiterals(f.masked, f.alias, 'Panel')) {
    const plugins = field(lit, 'Plugins');
    if (!plugins) continue;
    const list = f.masked.slice(...plugins.value).match(/^\[\]\s*\*\s*\w+\s*\.\s*Plugin\s*\{/);
    if (!list) continue;
    const found = items(f.masked, plugins.value[0] + list[0].length - 1);
    const item = found?.list.find((i) => f.masked.slice(i.start, i.end).replace(/\s+/g, '') === call);
    if (!item) continue;
    if (found.list.length === 1) f.remove(plugins);
    else f.editRaw(...wholeLines(f.text, item.start, item.end, { comma: item.comma }));
    return plugins.start;
  }
}

/** Go: Parts given to the app's components, added to the panel's literal. */
function goAddParts(f, parts) {
  const lit = goLiterals(f.masked, f.alias, 'Panel')[0];
  if (!lit) return false;
  const entries = parts.map(([part, name]) => `${JSON.stringify(part)}: ${JSON.stringify(name)}`);
  const existing = field(lit, 'Parts');
  if (existing) {
    const map = f.masked.slice(...existing.value).match(/^map\s*\[\s*string\s*\]\s*string\s*\{/);
    if (!map) return false;
    const open = existing.value[0] + map[0].length - 1, close = closing(f.masked, open);
    const inside = f.text.slice(open + 1, close).replace(/[\s,]*$/, '');
    const fresh = entries.filter((e) => !inside.includes(e.split(':')[0]));
    if (fresh.length) f.editRaw(open + 1 + inside.length, close, (inside.trim() ? ', ' : '') + fresh.join(', '));
    return true;
  }
  const { indent } = lineStart(f.text, lit.fields.at(-1)?.start ?? lit.close);
  const last = lit.fields.at(-1);
  const at = last ? (last.comma >= 0 ? last.comma + 1 : last.end) : lit.open + 1;
  f.editRaw(at, at, `${last && last.comma < 0 ? ',' : ''}\n${indent}// The app's own components draw these parts: resources/js/larakit/components/<name>.tsx.\n${indent}Parts: map[string]string{${entries.join(', ')}},`);
  return true;
}

/** Go: the imports a changed file needs, after its other changes. */
export function goImports(text, { add = [], drop = [] } = {}) {
  const masked = mask(text, 'go');
  const block = text.match(/^import \(\n([\s\S]*?)^\)/m);
  const single = !block && [...text.matchAll(/^import\s+((?:\w+\s+)?"[^"]+")[ \t]*\n/gm)];
  const body = block ? masked.slice(0, block.index) + masked.slice(block.index + block[0].length) : masked;
  const lines = block ? block[1].split('\n') : single.map((m) => m[1]);
  const pathOf = (l) => l.match(/"([^"]+)"/)?.[1];
  const nameOf = (l) => l.trim().match(/^(\w+|_|\.)\s+"/)?.[1] ?? pathOf(l)?.split('/').pop().replace(/-/g, '');
  const kept = [];
  for (const line of lines) {
    const path = pathOf(line);
    if (!path) { kept.push(line); continue; }
    if (drop.includes(path)) continue;
    const name = nameOf(line);
    if (path === 'io/fs' && name === 'fs' && !/\bfs\s*\./.test(body)) continue;
    if (path === 'embed' && name === 'embed' && !/\bembed\s*\./.test(body)) {
      if (/^\/\/go:embed\s/m.test(text)) kept.push(line.replace('"embed"', '_ "embed"'));
      continue;
    }
    kept.push(line);
  }
  for (const path of add) {
    if (lines.some((l) => pathOf(l) === path)) continue;
    const near = kept.findLastIndex((l) => (pathOf(l) ?? '').startsWith(path.split('/')[0] + '/'));
    const line = `\t"${path}"`;
    if (near >= 0) kept.splice(near + 1, 0, line);
    else kept.push(line);
  }
  if (block) {
    const list = kept.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
    return text.slice(0, block.index) + `import (\n${list}${list.endsWith('\n') ? '' : '\n'})` + text.slice(block.index + block[0].length);
  }
  if (!single.length) return text;
  const first = single[0].index, last = single.at(-1);
  const out = kept.length === 1 && !kept[0].startsWith('\t') ? `import ${kept[0].trim()}\n` : kept.length ? `import (\n${kept.map((l) => '\t' + l.trim()).join('\n')}\n)\n` : '';
  return text.slice(0, first) + out + text.slice(last.index + last[0].length);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Rust                                                                                                                */

/** The builder chains of `Panel::new(...)` and `Plugin::new(...)` in a Rust file. */
function rustChains(masked, type) {
  const out = [];
  for (const m of masked.matchAll(new RegExp(`\\b${type}\\s*::\\s*new\\s*\\(`, 'g'))) {
    const close = closing(masked, m.index + m[0].length - 1);
    if (close > 0) out.push({ start: m.index, close, calls: chain(masked, close + 1) });
  }
  return out;
}

const argsOf = (f, call) => f.text.slice(...call.args).trim();

/** Rust: .login()/.logout::<U>() → .auth(larakit::app_auth(...)) (LA-315). */
function rustSignIn(f) {
  for (const c of rustChains(f.masked, 'Panel')) {
    const login = c.calls.find((x) => x.name === 'login'), logout = c.calls.find((x) => x.name === 'logout');
    const auth = c.calls.find((x) => x.name === 'auth');
    if (login && auth) {
      f.manual(login.dot, '.login() and .auth() are both set, which Larakit 0.4 refused too. Keep one: .auth(larakit::auth::<User>()) for Larakit\'s sign-in, or .auth(larakit::app_auth("/login")) for the app\'s.');
      continue;
    }
    if (login) {
      const value = argsOf(f, login);
      f.editRaw(login.dot, login.end, `.auth(larakit::app_auth(${value}))`);
      f.show(login.dot, `.login(${short(value, 20)})${logout ? ' / .logout()' : ''}  →  .auth(larakit::app_auth(${short(value, 20)}))`);
    }
    if (logout) {
      f.dropCall(logout);
      const user = f.text.slice(logout.dot, logout.end).match(/::\s*<\s*([^>]+)>/)?.[1]?.trim() ?? 'User';
      if (login) {
        f.manual(logout.dot, `.logout::<${user}>() was removed. With the app's sign-in, "Log out" posts to the app's own route: add a POST route that signs ${user} out and redirects, then write .auth(larakit::app_auth(${short(argsOf(f, login), 20)}).logout("/logout")).`);
      } else if (!auth) {
        f.show(logout.dot, `.logout::<${user}>() removed`);
        f.manual(logout.dot, 'The panel has no sign-in setting. Add .auth(larakit::auth::<User>()) (Larakit\'s pages) or .auth(larakit::app_auth("/login")) (the app\'s).');
      } else f.show(logout.dot, `.logout::<${user}>() removed (Larakit's own sign-in signs out)`);
    }
  }
}

/** Rust: larakit::CSP is gone; an empty .csp() sends none (LA-314). */
function rustCsp(f) {
  for (const c of rustChains(f.masked, 'Panel')) {
    for (const call of c.calls.filter((x) => x.name === 'csp')) {
      const value = argsOf(f, call);
      if (/^(larakit\s*::\s*)?CSP(\.(to_string|to_owned|into)\(\))?$/.test(value) || value === '"-"') {
        f.dropCall(call);
        f.show(call.dot, `.csp(${value}) removed${value === '"-"' ? '' : ' (no default policy in 0.5: the app sets its own)'}`);
      }
    }
  }
}

/** Rust: .favicon() is gone (LA-317). */
function rustFavicon(f) {
  for (const c of rustChains(f.masked, 'Panel')) {
    for (const call of c.calls.filter((x) => x.name === 'favicon')) {
      f.dropCall(call);
      f.favicon(call.dot, literal(argsOf(f, call)), argsOf(f, call));
    }
  }
}

/** Rust: Theme { stylesheets } is gone (LA-317). */
function rustStylesheets(f) {
  for (const m of f.masked.matchAll(/\bTheme\s*\{/g)) {
    const open = m.index + m[0].length - 1;
    const found = goFields(f.masked, open);
    if (!found) continue;
    const sheets = found.fields.find((x) => x.key === 'stylesheets');
    if (!sheets) continue;
    const value = f.text.slice(...sheets.value);
    const vec = f.masked.slice(...sheets.value).match(/^vec\s*!\s*\[/);
    const hrefs = [];
    if (vec) {
      for (const item of items(f.masked, sheets.value[0] + vec[0].length - 1)?.list ?? []) {
        const raw = f.text.slice(item.start, item.end);
        hrefs.push(literal(raw.match(/"(?:[^"\\]|\\.)*"/)?.[0] ?? ''));
      }
    }
    // .theme(Theme { stylesheets: …, ..Default::default() }) goes as a whole.
    const rest = found.fields.filter((x) => x !== sheets);
    const call = rustChains(f.masked, 'Panel').flatMap((c) => c.calls).find((x) => x.name === 'theme' && x.args[0] <= m.index && found.close < x.args[1]);
    const onlyDefault = rest.length === 1 && /^\.\.\s*(Default::default\(\)|Theme::default\(\))$/.test(f.masked.slice(rest[0].start, rest[0].end).replace(/\s+/g, ''));
    if (call && (rest.length === 0 || onlyDefault) && f.masked.slice(call.args[0], m.index).replace(/(larakit\s*::\s*)?(theme\s*::\s*)?$/, '').trim() === '' && f.masked.slice(found.close + 1, call.args[1]).trim() === '') {
      f.dropCall(call);
    } else f.remove(sheets);
    f.stylesheets(sheets.start, hrefs, short(value, 40));
  }
}

/** Rust: Plugin::files() is gone (LA-317). */
function rustPluginFiles(f) {
  for (const c of rustChains(f.masked, 'Plugin')) {
    for (const call of c.calls.filter((x) => x.name === 'files')) {
      f.dropCall(call);
      f.show(call.dot, `.files(${short(argsOf(f, call), 28)}) removed (0.5 plugins draw with a ui folder)`);
    }
  }
}

/** Rust: `use` lines of names a change took out. */
export function rustUses(text) {
  const masked = mask(text, 'rust');
  let out = text;
  const used = (name, without) => new RegExp(`\\b${name}\\b`).test(masked.slice(0, without[0]) + masked.slice(without[1]));
  const single = [...out.matchAll(/^[ \t]*use\s+laravel::embed\s*;[ \t]*\n/gm)].at(0);
  if (single && !/\bembed\s*!/.test(masked)) out = out.slice(0, single.index) + out.slice(single.index + single[0].length);
  const csp = out.match(/^[ \t]*use\s+larakit::CSP\s*;[ \t]*\n/m);
  if (csp && !used('CSP', [csp.index, csp.index + csp[0].length])) out = out.slice(0, csp.index) + out.slice(csp.index + csp[0].length);
  const group = out.match(/^([ \t]*use\s+larakit::\{)([^}]*)(\}\s*;)/m);
  if (group && /\bCSP\b/.test(group[2]) && !used('CSP', [group.index, group.index + group[0].length])) {
    const names = group[2].split(',').map((s) => s.trim()).filter((s) => s && s !== 'CSP');
    out = out.slice(0, group.index) + group[1] + names.join(', ') + group[3] + out.slice(group.index + group[0].length);
  }
  return out;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* One source file                                                                                                     */

/** A Go or Rust file being changed: the codemods add edits to the same original text, so lines stay right. */
function sourceFile(project, file, text) {
  const lang = file.endsWith('.go') ? 'go' : 'rust';
  const masked = mask(text, lang);
  const edits = [];
  const f = {
    file, text, masked, lang, alias: lang === 'go' ? goAlias(text) : 'larakit', imports: { add: [], drop: [] },
    line: (at) => lineAt(text, at),
    editRaw(from, to, replacement) { edits.push([from, to, replacement]); },
    edit(from, to, replacement) { edits.push([from, to, replacement]); },
    /** A field of a Go literal (or Rust struct literal), with its comma and, when alone, its lines. */
    remove(fld) { edits.push(wholeLines(text, fld.start, fld.end, { comma: fld.comma })); },
    /** A call of a builder chain: its own lines when it has them, else just the call. */
    dropCall(call) {
      const { start } = lineStart(text, call.dot);
      const lineEnd = text.indexOf('\n', call.end);
      const after = text.slice(call.end, lineEnd < 0 ? text.length : lineEnd);
      if (!text.slice(start, call.dot).trim() && !after.trim()) edits.push(wholeLines(text, call.dot, call.end));
      else {
        let from = call.dot;
        while (from > 0 && /\s/.test(text[from - 1])) from--;
        edits.push([from, call.end, '']);
      }
    },
    show(at, what) { project.show(file, lineAt(text, at), what); },
    manual(at, what) { project.manual(file, lineAt(text, at), what); },
    favicon(at, href, raw) {
      project.state.favicons.push({ file, line: lineAt(text, at), href, raw });
    },
    stylesheets(at, hrefs, raw) {
      project.state.stylesheets.push({ file, line: lineAt(text, at), hrefs, raw });
    },
    done() {
      if (!edits.length && !f.imports.add.length && !f.imports.drop.length) return;
      let out = edit(text, edits);
      out = lang === 'go' ? goImports(out, f.imports) : rustUses(out);
      project.write(file, out, 'code');
    },
  };
  return f;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Plugins of Larakit 0.4 in the app: larakit.json with script/style, and `ui publish`'s panel-ui                      */

const UI_PUBLISH_CSS = '/* Custom component styles bundled with panel-ui */';

/** The block of components.js that overrides a part, and whether it is still what `ui publish` 0.4 wrote. */
function overrideBlock(script, part) {
  const at = script.search(new RegExp(`replace\\(\\s*['"]${part}['"]`));
  if (at < 0) return { line: 1, untouched: false };
  const template = `replace('${part}', ({ Default, ...props }) => { return h(Default, props); });`;
  const end = script.indexOf('});', at);
  const block = script.slice(at, end + 3).replace(/\s+/g, ' ').replace(/\{ return/, '{ return');
  return { line: lineAt(script, at), untouched: block === template.replace(/\s+/g, ' ') };
}

/** The ui stub of a converted plugin: the names of its larakit.json, drawn as nothing (or Larakit's own part). */
function uiStub(m, scriptFile, css) {
  const names = (list) => (list ?? []).map((n) => (typeof n === 'string' ? n : n?.name)).filter(Boolean);
  const entry = (key, list, draw) => (list.length ? `    ${key}: { ${list.map((n) => `${/^[A-Za-z_$][\w$]*$/.test(n) ? n : JSON.stringify(n)}: ${draw}`).join(', ')} },\n` : '');
  return `// The browser part of the plugin ${m.id}, written by npx larakit upgrade in place of its Larakit 0.4 script
// (${scriptFile ?? 'none'}). It draws nothing of its own yet: move the drawing of that script here, then copy this
// folder to resources/js/larakit/plugins/${m.id} again. See docs/plugins/browser-part.md.
import { definePlugin } from '@larakit/react';
${css ? `import './${css}';\n` : ''}
/** The plugin, for larakit({ plugins: [${camel(m.id)}()] }) in resources/js/app.tsx. */
export default function ${camel(m.id)}() {
  return definePlugin({
    id: ${JSON.stringify(m.id)},
${entry('columns', names(m.columns), '() => null')}${entry('fields', names(m.fields), '() => null')}${entry('widgets', names(m.widgets), '() => null')}${entry('pages', names(m.pages), '() => null')}${entry('bars', names(m.bars), '() => null')}${entry('hooks', names(m.hooks), '() => null')}${entry('parts', names(m.replaces), '(props) => <props.Default {...props} />')}  });
}
`;
}

/** larakit.json without script and style, with "ui": "ui" where script was. */
function manifestWithUi(text) {
  const lines = text.split('\n');
  let placed = false;
  const out = [];
  for (const line of lines) {
    const key = line.match(/^(\s*)"(script|style)"\s*:\s*"[^"]*"\s*(,?)\s*$/);
    if (!key) { out.push(line); continue; }
    if (!placed) { out.push(`${key[1]}"ui": "ui"${key[3]}`); placed = true; }
  }
  let next = out.join('\n');
  // The last property may have lost what followed it.
  next = next.replace(/,(\s*\n\s*\})/, '$1');
  try {
    const parsed = JSON.parse(next);
    if (parsed.ui === 'ui' && parsed.script === undefined && parsed.style === undefined) return next;
  } catch { /* falls through */ }
  const m = JSON.parse(text);
  const rebuilt = {};
  for (const [k, v] of Object.entries(m)) {
    if (k === 'script') rebuilt.ui = 'ui';
    else if (k !== 'style') rebuilt[k] = v;
  }
  if (rebuilt.ui === undefined) rebuilt.ui = 'ui';
  return JSON.stringify(rebuilt, null, 2) + '\n';
}

/** Where a 0.4 plugin's script or style is: below assets/ (what Files served) or next to larakit.json. */
function assetOf(project, dir, name) {
  if (!name) return undefined;
  return [`${dir}/assets/${name}`, `${dir}/${name}`].map((p) => posix.normalize(p).replace(/^\.\//, '')).find((p) => project.exists(p));
}

/** The Go package and import path of a folder of the app, as other files import it. */
function goPackageOf(project, dir) {
  const module = project.read('go.mod')?.match(/^module\s+(\S+)/m)?.[1];
  const file = project.files((r) => r.startsWith(dir + '/') && r.endsWith('.go') && !r.slice(dir.length + 1).includes('/'))[0];
  const pkg = file && project.read(file).match(/^package\s+(\w+)/m)?.[1];
  return module && pkg ? { path: `${module}/${dir}`, pkg } : undefined;
}

/** The Rust module of the app whose source is the plugin folder (`#[path = ".../panel-ui/mod.rs"] mod x;`). */
function rustModuleOf(project, dir) {
  for (const file of project.files((r) => r.endsWith('.rs'))) {
    const text = project.read(file);
    for (const m of text.matchAll(/^([ \t]*)#\[path\s*=\s*"([^"]+)"\]\s*\n[ \t]*(?:pub(?:\([^)]*\))?\s+)?mod\s+(\w+)\s*;[ \t]*\n/gm)) {
      const target = posix.normalize(posix.join(posix.dirname(file), m[2]));
      if (posix.dirname(target) === dir) return { file, name: m[3], decl: [m.index, m.index + m[0].length] };
    }
  }
}

/** The changes for one plugin folder of the app made for Larakit 0.4. */
function convertPlugin(project, manifestFile, opts) {
  const dir = posix.dirname(manifestFile);
  const text = project.read(manifestFile);
  let m;
  try { m = JSON.parse(text); } catch { return; }
  if (m.script === undefined && m.style === undefined) return;
  const script = assetOf(project, dir, m.script), style = assetOf(project, dir, m.style);
  const uiPublish = m.id === 'panel-ui' && Array.isArray(m.replaces) && !m.columns && !m.fields && !m.widgets && !m.pages && !m.bars && !m.hooks;
  if (uiPublish) return convertPanelUi(project, dir, m, script, style, opts);

  if (project.exists(`${dir}/ui/index.tsx`) || project.exists(`${dir}/ui/index.ts`)) {
    project.manual(manifestFile, 1, `larakit.json still names a script or style, which 0.5 refuses: take them out and add "ui": "ui".`);
    return;
  }
  const css = style ? `${m.id}.css` : undefined;
  const files = { 'index.tsx': uiStub(m, script && posix.relative(dir, script), css) };
  if (style) files[css] = project.read(style);
  const manifest = manifestWithUi(text);
  project.write(manifestFile, manifest, 'code');
  for (const [name, body] of Object.entries(files)) project.write(`${dir}/ui/${name}`, body, 'code');
  project.show(manifestFile, lineAt(text, Math.max(0, text.search(/"(script|style)"/))), `"script"/"style"  →  "ui": "ui" (${dir}/ui/index.tsx${css ? `, ${css}` : ''})`);
  // The app's copy of the ui, as npx larakit plugin add makes it, passed to larakit({ plugins }).
  for (const [name, body] of Object.entries(files)) project.write(`${COPIES}/${m.id}/${name}`, body, 'copies');
  project.write(`${COPIES}/${m.id}/larakit.json`, manifest, 'copies');
  opts.registerUi?.(m.id);
  if (script) project.manual(script, 1, `The Larakit 0.4 script of the plugin ${m.id}. 0.5 doesn't load it: move its drawing into ${dir}/ui/index.tsx (it draws nothing until then), copy ${dir}/ui to ${COPIES}/${m.id} again, then delete ${posix.dirname(script) === dir ? script : posix.dirname(script)}.`);
  for (const old of ['larakit.test.json', 'larakit.browser.mjs']) {
    if (project.exists(`${dir}/${old}`)) project.manual(`${dir}/${old}`, 1, '0.5\'s npx larakit plugin test has no browser step: delete this file.');
  }
}

/** `ui publish` of Larakit 0.4 (panel-ui/): parts drawn by the app's own components (LA-322). */
function convertPanelUi(project, dir, m, script, style, opts) {
  const code = script ? project.read(script) : '';
  const parts = m.replaces.filter((p) => typeof p === 'string');
  const blocks = parts.map((part) => ({ part, ...overrideBlock(code, part) }));
  const css = style ? project.read(style) : '';
  const cssOwn = css.trim() && css.trim() !== UI_PUBLISH_CSS;
  const named = parts.map((part) => [part, `parts/${pascal(part)}`]);

  // The components, as 0.5's ui publish writes them: Larakit's own drawing until they are changed.
  for (const [part] of named) {
    const file = `${PARTS_DIR}/${pascal(part)}.tsx`;
    if (!project.exists(file)) {
      project.write(file, `import type { ${pascal(part)}Props } from '@larakit/react';\n\n/** The ${part} part, drawn by the app. props.Default is Larakit's own drawing, with the same props. */\nexport default function ${pascal(part)}(props: ${pascal(part)}Props) {\n    return <props.Default {...props} />;\n}\n`, 'code');
    }
  }
  // The panel: the plugin out, the parts in.
  let registered = false;
  if (project.lang === 'go') {
    const pkg = goPackageOf(project, dir);
    for (const file of pkg ? project.files((r) => r.endsWith('.go') && !r.startsWith(dir + '/')) : []) {
      const f = opts.source(file);
      if (!f.alias || !f.text.includes(`"${pkg.path}"`)) continue;
      const at = goDropPlugin(f, `${pkg.pkg}.Plugin()`);
      if (at === undefined) continue;
      if (!goAddParts(f, named)) break;
      f.imports.drop.push(pkg.path);
      f.show(at, `${pkg.pkg}.Plugin()  →  Parts: ${named.map(([p, n]) => `"${p}": "${n}"`).join(', ')}`);
      registered = true;
      break;
    }
  } else {
    const mod = rustModuleOf(project, dir);
    for (const file of mod ? project.files((r) => r.endsWith('.rs') && !r.startsWith(dir + '/')) : []) {
      const f = opts.source(file);
      const chains = rustChains(f.masked, 'Panel');
      const c = chains.find((x) => x.calls.some((call) => call.name === 'plugin' && f.masked.slice(...call.args).replace(/\s+/g, '') === `${mod.name}::plugin()`));
      if (!c) continue;
      const call = c.calls.find((x) => x.name === 'plugin' && f.masked.slice(...x.args).replace(/\s+/g, '') === `${mod.name}::plugin()`);
      f.dropCall(call);
      const next = c.calls[0];
      const { indent } = next ? lineStart(f.text, next.dot) : { indent: '        ' };
      f.editRaw(c.close + 1, c.close + 1, named.map(([p, n]) => `\n${indent}.part(${JSON.stringify(p)}, ${JSON.stringify(n)})`).join(''));
      f.show(call.dot, `.plugin(${mod.name}::plugin())  →  ${named.map(([p, n]) => `.part("${p}", "${n}")`).join(' ')}`);
      if (mod.file === file) f.editRaw(...mod.decl, '');
      else opts.source(mod.file).editRaw(...mod.decl, '');
      registered = true;
      break;
    }
  }
  if (!registered) {
    project.manual(`${dir}/larakit.json`, 1, `Take the ${m.id} plugin out of the panel and give the parts to the app's components: ${project.lang === 'go' ? `Parts: map[string]string{${named.map(([p, n]) => `"${p}": "${n}"`).join(', ')}}` : named.map(([p, n]) => `.part("${p}", "${n}")`).join(' ')}.`);
    return;
  }
  // Styles of their own are kept, imported by app.css.
  project.state.retired.push(dir + '/');
  if (cssOwn) {
    project.write('resources/css/panel-ui.css', css, 'code');
    if (opts.importCss('./panel-ui.css')) project.show(style, 1, `${posix.basename(style)}  →  resources/css/panel-ui.css, imported by app.css`);
    else project.manual(style, 1, 'Copied to resources/css/panel-ui.css: @import it in resources/css/app.css.');
  }
  const edited = blocks.filter((b) => !b.untouched);
  for (const b of edited) {
    project.manual(`${script}`, b.line, `Old UI override of ${b.part}: move it to ${PARTS_DIR}/${pascal(b.part)}.tsx (it draws Larakit's own until then).`);
  }
  if (!edited.length) {
    // Nothing of the app's own is lost: what it drew was Larakit's own part.
    for (const file of project.files((r) => r.startsWith(dir + '/'))) project.remove(file, 'code');
    project.show(`${dir}/larakit.json`, 1, `${dir}/ removed (its overrides drew Larakit's own parts)`);
  } else {
    project.manual(`${dir}/`, 0, `Delete ${dir}/ once its overrides are moved: nothing loads it now.`);
  }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The root view and the app's CSS                                                                                     */

/** Where the Inertia root view of the app is (resources/views/app.html in a new app). */
export function rootView(project) {
  if (project.lang === 'go') {
    for (const file of project.files((r) => r.endsWith('.go'))) {
      const text = project.read(file), masked = mask(text, 'go');
      const views = masked.match(/\bViews\s*:\s*(\w+)\s*[,}\n]/);
      if (!views) continue;
      const sub = masked.match(new RegExp(`\\b${views[1]}\\s*,\\s*\\w+\\s*:?=\\s*fs\\s*\\.\\s*Sub\\s*\\(\\s*(\\w+)\\s*,\\s*"`));
      if (!sub) break;
      const folder = literal(text.slice(sub.index).match(/"(?:[^"\\]|\\.)*"/)[0]);
      const pkgDir = posix.dirname(file);
      for (const other of project.files((r) => posix.dirname(r) === pkgDir && r.endsWith('.go'))) {
        const decl = project.read(other).match(new RegExp(`^[ \\t]*//go:embed ([^\\n]+)\\n[ \\t]*(?:var\\s+)?${sub[1]}\\s+embed\\.FS`, 'm'));
        if (decl) return posix.join(pkgDir, folder, 'app.html');
      }
    }
  }
  return 'resources/views/app.html';
}

/** The root view with a <link rel="icon">, or undefined when it can't tell where. */
export function withIcon(html, href) {
  if (/rel=["']icon["']/.test(html)) return html;
  const anchor = html.match(/^([ \t]*)(\{\{\s*viteReactRefresh|@viteReactRefresh|\{\{\s*vite\b|@vite\b|<\/head>)/m);
  if (!anchor) return undefined;
  const indent = anchor[2] === '</head>' ? anchor[1] + '    ' : anchor[1];
  return html.slice(0, anchor.index) + `${indent}<link rel="icon" href="${href.replace(/"/g, '&quot;')}">\n` + html.slice(anchor.index);
}

/** app.css with an @import after the panel's theme (or after Tailwind), or undefined when it can't tell where. */
export function withImport(css, path) {
  if (css.includes(`'${path}'`) || css.includes(`"${path}"`)) return css;
  const imports = [...css.matchAll(/^@import\s+[^\n]*\n/gm)];
  const after = imports.find((m) => m[0].includes('@larakit/react/theme.css')) ?? imports.at(-1);
  if (!after) return undefined;
  const at = after.index + after[0].length;
  return css.slice(0, at) + `@import '${path}';\n` + css.slice(at);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* 0.4 → 0.5                                                                                                           */

// Addresses and headers of the embedded UI that the app's own code may still use, with what took their place.
const GONE = [
  [/X-Larakit-As\b/i, 'The X-Larakit-As header is ignored in 0.5: preview a role with POST {panel}/preview {role} and end it with DELETE {panel}/preview.'],
  [/X-Larakit-Tenant\b/i, 'The X-Larakit-Tenant header is ignored in 0.5: choose the tenant with POST {panel}/tenant {tenant}, kept in the session.'],
  [/\/api\/auth\b/, 'GET {panel}/api/auth is gone: the sign-in pages get it as the Inertia prop auth.'],
  [/\/api\/plugins\/[^/\s'"`]+\/pages\b/, 'GET {panel}/api/plugins/{id}/pages/{page} is gone: the plugin page gets its data as props.data of GET {panel}/{id}/{page}.'],
  [/\/vendor\/larakit/, 'The embedded UI\'s /vendor/larakit… files are gone: the panel is drawn by the app\'s Vite build.'],
  [/["'`/]embedded\b/, 'The panel\'s /embedded page is gone: its address is an Inertia page now.'],
  [/\bhooks publish\b/, 'larakit hooks publish is gone: use RenderHook (Go) or .render_hook() (Rust), or a plugin ui\'s hooks.'],
  [/plugin test\b[^\n]*\bbrowser\b|LARAKIT_BROWSER|larakit\.browser\.mjs/, 'npx larakit plugin test has no browser step in 0.5: --skip takes go and rust only.'],
];

/** Lines that use what 0.5 took out and no codemod could change. */
function leftovers(project) {
  const want = (r) => /\.(go|rs|ts|tsx|js|jsx|mjs|sh|ya?ml)$/.test(r) || /(^|\/)(Makefile|Dockerfile|package\.json)$/.test(r);
  for (const file of project.files(want)) {
    if (file.startsWith(COPIES + '/')) continue;
    const text = project.read(file);
    if (text.length > 2_000_000) continue;
    const lang = file.endsWith('.go') ? 'go' : file.endsWith('.rs') ? 'rust' : undefined;
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      for (const [re, why] of GONE) if (re.test(line)) project.manual(file, i + 1, why);
    });
    if (!lang) continue;
    const masked = mask(text, lang);
    const code = masked.split('\n');
    const say = (re, why) => code.forEach((line, i) => { if (re.test(line)) project.manual(file, i + 1, why); });
    if (lang === 'go') {
      const alias = goAlias(text);
      if (!alias) continue;
      say(new RegExp(`\\b${alias}\\s*\\.\\s*DefaultCSP\\b`), 'larakit.DefaultCSP is gone: 0.5 sends no Content-Security-Policy unless the panel\'s CSP sets one.');
      say(/\.\s*(Login|Logout)\s*=[^=]/, 'Panel.Login and Panel.Logout are gone: set Auth: larakit.AppAuth("/login").Logout("/logout").');
      say(/\.\s*Favicon\s*=[^=]/, 'Panel.Favicon is gone: put <link rel="icon"> in the root view.');
      say(/\.\s*Stylesheets\s*=[^=]|\bStylesheets\s*:/, 'Theme.Stylesheets is gone: @import the stylesheet in resources/css/app.css.');
      say(/\.\s*Files\s*=[^=]/, 'Plugin.Files is gone: a 0.5 plugin draws with a ui folder.');
    } else {
      if (!/\blarakit\b/.test(masked)) continue;
      say(/\blarakit\s*::\s*CSP\b/, 'larakit::CSP is gone: 0.5 sends no Content-Security-Policy unless .csp() sets one.');
      say(/\.\s*logout\s*::\s*</, '.logout::<U>() is gone: use .auth(larakit::app_auth("/login").logout("/logout")).');
      say(/\.\s*favicon\s*\(/, '.favicon() is gone: put <link rel="icon"> in the root view.');
      say(/\bstylesheets\s*[:(]/, 'Theme stylesheets are gone: @import the stylesheet in resources/css/app.css.');
    }
  }
  for (const dir of ['public/vendor']) {
    let names = [];
    try { names = readdirSync(project.path(dir)).filter((n) => n.startsWith('larakit')); } catch { /* none */ }
    for (const n of names) project.manual(`${dir}/${n}`, 0, 'Files of the embedded UI of Larakit 0.4, which nothing loads now: delete them.');
  }
}

/** The 0.4 → 0.5 codemods. `opts.registerUi(id)` and `opts.importCss(path)` come from the upgrade's frontend. */
function to05(project, opts) {
  const sources = new Map();
  const source = (file) => {
    if (!sources.has(file)) sources.set(file, sourceFile(project, file, project.read(file)));
    return sources.get(file);
  };
  opts = { ...opts, source };
  const ext = project.lang === 'go' ? '.go' : '.rs';
  const code = project.files((r) => r.endsWith(ext) && !r.startsWith(COPIES + '/'));

  // Plugins of the app first: they decide which Go/Rust code of theirs goes.
  for (const manifest of project.files((r) => r.endsWith('larakit.json') && posix.basename(r) === 'larakit.json' && !r.startsWith(COPIES + '/') && !r.startsWith('lang/'))) {
    convertPlugin(project, manifest, opts);
  }
  for (const file of code) {
    // A folder that nothing compiles any more (a converted panel-ui) is left as it is, or goes.
    if (project.state.retired.some((d) => file.startsWith(d))) continue;
    const text = project.read(file);
    if (project.lang === 'go' && !goAlias(text)) continue;
    if (project.lang === 'rust' && !/\blarakit\b/.test(text)) continue;
    const f = source(file);
    if (project.lang === 'go') {
      goSignIn(f); goCsp(f); goFavicon(f); goStylesheets(f); goPluginFiles(f);
    } else {
      rustSignIn(f); rustCsp(f); rustFavicon(f); rustStylesheets(f); rustPluginFiles(f);
    }
  }
  for (const f of sources.values()) f.done();

  // The tab's icon goes into the root view.
  const view = rootView(project);
  for (const { file, line, href, raw } of project.state.favicons) {
    const html = project.read(view);
    const next = href && html !== undefined ? withIcon(html, href) : undefined;
    if (next !== undefined) {
      project.write(view, next, 'code');
      project.show(file, line, `${project.lang === 'go' ? 'Favicon' : '.favicon()'} ${short(raw, 24)}  →  <link rel="icon"> in ${view}`);
    } else {
      project.show(file, line, `${project.lang === 'go' ? 'Favicon' : '.favicon()'} ${short(raw, 24)} removed`);
      project.manual(file, line, `The panel's favicon is gone: add <link rel="icon" href=${raw.trim()}> to the root view (${view}).`);
    }
  }
  // Stylesheets: a file under public/ is copied into resources/css and imported by app.css; the rest is said.
  for (const { file, line, hrefs, raw } of project.state.stylesheets) {
    const done = [];
    for (const href of hrefs) {
      const path = href?.split(/[?#]/)[0];
      const from = path && /^\/[^/]/.test(path) && `public${path}`;
      const css = from && project.read(from);
      if (css === undefined) {
        project.manual(file, line, `The stylesheet ${href ?? '(not a plain string)'} was loaded by the theme: @import it in resources/css/app.css (move it into resources/css/).`);
        continue;
      }
      const theme = /^\/\*\s*Larakit Panel Custom Theme/.test(css);
      const name = theme ? 'larakit-theme.css' : posix.basename(path);
      if (!project.exists(`resources/css/${name}`)) project.write(`resources/css/${name}`, css, 'code');
      if (opts.importCss(`./${name}`)) {
        done.push(`resources/css/${name}`);
        project.manual(from, 0, `Copied to resources/css/${name}, which app.css imports. Delete ${from} once nothing else links to it.`);
      } else project.manual(file, line, `@import './${name}' in resources/css/app.css: the theme loaded ${href}.`);
    }
    project.show(file, line, `${project.lang === 'go' ? 'Stylesheets' : 'stylesheets'} ${short(raw, 30)}  →  ${done.length ? `@import in resources/css/app.css` : 'removed'}`);
  }
  leftovers(project);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* 0.5 → 0.6                                                                                                           */

/** The calls chained after `from` in Go: `.Name(...)`, as { name, end }. */
function goChain(masked, from) {
  const calls = [];
  let at = from;
  for (;;) {
    const m = masked.slice(at).match(/^\s*\.\s*([A-Za-z_]\w*)\s*\(/);
    if (!m) break;
    const close = closing(masked, at + m[0].length - 1);
    if (close < 0) break;
    calls.push({ name: m[1], end: close + 1 });
    at = close + 1;
  }
  return calls;
}

/** The calls `alias.Name(...)` (or `alias.Name[T](...)`) of a Go file: { start, open, close, args }. */
function goCalls(f, names) {
  const out = [];
  const re = new RegExp(`\\b${f.alias}\\s*\\.\\s*(${names.join('|')})\\s*(?:\\[[^\\]\\n]*\\])?\\s*\\(`, 'g');
  for (const m of f.masked.matchAll(re)) {
    const open = m.index + m[0].length - 1;
    const found = items(f.masked, open);
    if (found) out.push({ name: m[1], start: m.index, open, close: found.close, args: found.list });
  }
  return out;
}

const EMPTY_LABEL = ['Repeater', 'RepeatableEntry', 'SelectFrom', 'SelectMany', 'SelectSearch'];
const OFFERS = ['Select', 'Radio', 'ToggleButtons', 'CheckboxList'];

/** Go: `""` as the label of Repeater and the others meant none; in 0.6 it means a label made from the key. */
function goEmptyLabels(f) {
  for (const call of goCalls(f, EMPTY_LABEL)) {
    const label = call.args[1];
    if (!label || literal(f.text.slice(label.start, label.end)) !== '') continue;
    if (goChain(f.masked, call.close + 1).some((c) => c.name === 'Label')) continue;
    f.editRaw(call.close + 1, call.close + 1, '.Label("")');
    f.show(call.start, `${f.alias}.${call.name}(${short(f.text.slice(call.args[0].start, call.args[0].end), 20)}, "", …)  →  ….Label("") (no label, as in 0.5)`);
  }
}

/** Go: options spread from a slice no longer compile on Select, Radio, ToggleButtons and CheckboxList. */
function goSpreadOptions(f) {
  for (const call of goCalls(f, OFFERS)) {
    const last = call.args.at(-1);
    if (!last || !f.masked.slice(last.start, last.end).endsWith('...')) continue;
    const key = f.text.slice(call.args[0].start, call.args[0].end).trim();
    const label = call.args.length > 2 ? f.text.slice(call.args[1].start, call.args[1].end).trim() : undefined;
    f.manual(call.start, `${f.alias}.${call.name}(${short(f.text.slice(call.open + 1, call.close), 64)}) no longer compiles: options spread from a slice are gone. Write ${f.alias}.${call.name}(${key})${label ? `.Label(${label})` : ''}.Choices(...) with ${f.alias}.Choice values made from ${short(f.text.slice(last.start, last.end - 3), 30)}.`);
  }
}

/** Go: the label of Column, Field and Entry is the field Text now, so that .Label(...) can set it. */
function goLabelFields(f) {
  for (const type of ['Column', 'Field', 'Entry']) {
    for (const lit of goLiterals(f.masked, f.alias, type)) {
      const label = field(lit, 'Label');
      if (!label) continue;
      f.editRaw(label.start, label.start + 'Label'.length, 'Text');
      f.show(label.start, `${f.alias}.${type}{Label: …}  →  ${f.alias}.${type}{Text: …}`);
    }
  }
  // An assignment can't be told apart from that of the many other types with a Label field: it is only said.
  if (!new RegExp(`\\b${f.alias}\\s*\\.\\s*(Column|Field|Entry)\\b(?!\\s*\\()`).test(f.masked)) return;
  for (const m of f.masked.matchAll(/\.\s*Label\s*=[^=]/g)) {
    f.manual(m.index, 'If this sets the label of a Column, Field or Entry, write .Text: in 0.6 the field is Text, and Label is the method that sets it.');
  }
}

/** Go: AllowCreate that always answers false keeps working, but Creatable(false) is what says so. */
function goNeverCreates(f) {
  const re = /\.\s*AllowCreate\s*\(\s*func\s*\([^)]*\)\s*bool\s*\{\s*return\s+false\s*;?\s*\}\s*\)/g;
  for (const m of f.masked.matchAll(re)) {
    f.manual(m.index, 'AllowCreate returning false keeps working. Write .Creatable(false) instead: the Roles screen then lists no create permission, and the create page and saving a new record answer 404 where they answered 403. Change a test that expects 403 there.');
  }
}

/** Rust: the same for allow_create. */
function rustNeverCreates(f) {
  const re = /\.\s*allow_create\s*\(\s*(?:move\s*)?\|[^|]*\|\s*(?:\{\s*false\s*\}|false)\s*\)/g;
  for (const m of f.masked.matchAll(re)) {
    f.manual(m.index, '.allow_create() answering false keeps working. Write .creatable(false) instead: the Roles screen then lists no create permission, and the create page and saving a new record answer 404 where they answered 403. Change a test that expects 403 there.');
  }
}

const OLD_DARK = ':root[data-lk-mode="dark"] {';
const NEW_DARK = ':root[data-lk-mode="dark"], :root:not([data-lk-mode]):has(.larakit[data-lk-theme="dark"]) {';

/**
 * A theme written by `npx larakit theme publish` before 0.6: its dark colors only follow data-lk-mode, which the
 * panel's script sets, so a page drawn with Inertia SSR is light until then. The dark block, with the app's colors,
 * also follows the panel's root element and the system's mode, as 0.6's theme publish writes it.
 */
function oldTheme(project) {
  for (const file of project.files((r) => r.endsWith('.css') && r.startsWith('resources/'))) {
    const css = project.read(file);
    // A theme without dark colors has nothing that waits for the script.
    if (!/^\/\*\s*Larakit Panel Custom Theme/.test(css) || !css.includes('data-lk-mode') || css.includes(':root:not([data-lk-mode])')) continue;
    const m = css.match(/^:root\[data-lk-mode="dark"\]\s*\{\n([^{}]*?)\n?\}[ \t]*\n/m);
    if (!m) {
      project.manual(file, css.includes(OLD_DARK) ? lineAt(css, css.indexOf(OLD_DARK)) : 1, 'A theme published before 0.6 draws a page drawn with Inertia SSR in light colors until the scripts run. Publish it again (npx larakit theme publish --out <another file>) and carry your changes over.');
      continue;
    }
    const body = m[1].replace(/\s+$/, '');
    const indented = body.split('\n').map((l) => (l.trim() ? `  ${l}` : l)).join('\n');
    const block = `/* Until the panel's script sets data-lk-mode, a page the server drew follows the mode on the panel's root element
   (data-lk-theme), or the system's when it has none. */
${NEW_DARK}
${body}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-lk-mode]):has(.larakit:not([data-lk-theme="light"])) {
${indented}
  }
}
`;
    project.write(file, css.slice(0, m.index) + block + css.slice(m.index + m[0].length), 'code');
    project.show(file, lineAt(css, m.index), 'dark colors  →  also before the script runs (Inertia SSR), from the panel\'s mode or the system\'s');
  }
}

/** The 0.5 → 0.6 codemods. */
function to06(project) {
  const ext = project.lang === 'go' ? '.go' : '.rs';
  for (const file of project.files((r) => r.endsWith(ext) && !r.startsWith(COPIES + '/'))) {
    const text = project.read(file);
    if (project.lang === 'go') {
      const alias = goAlias(text);
      if (!alias || alias === '.') continue;
      const f = sourceFile(project, file, text);
      goEmptyLabels(f); goSpreadOptions(f); goLabelFields(f); goNeverCreates(f);
      f.done();
    } else {
      if (!/\blarakit\b/.test(text)) continue;
      const f = sourceFile(project, file, text);
      rustNeverCreates(f);
      f.done();
    }
  }
  oldTheme(project);
}

/**
 * The version steps. `since` is the oldest version the step can start from; a step runs when the app's version is
 * below `to` and the target is at least `to`. Each brings its own codemods.
 */
export const STEPS = [
  { since: '0.4.0', to: '0.5.0', run: to05 },
  { since: '0.5.0', to: '0.6.0', run: to06 },
];

const parts = (v) => v.replace(/^v/, '').split(/[.-]/).slice(0, 3).map((n) => parseInt(n, 10) || 0);
/** -1, 0 or 1, as a is older, the same or newer than b. */
export function compareVersions(a, b) {
  const x = parts(a), y = parts(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}

/** The steps from one version to another, oldest first. Throws when `from` is older than any step can start from. */
export function stepsBetween(from, to) {
  const steps = STEPS.filter((s) => compareVersions(from, s.to) < 0 && compareVersions(s.to, to) <= 0);
  if (steps.length && compareVersions(from, steps[0].since) < 0) {
    throw new Error(`Larakit ${from} is older than this upgrade knows: move to ${steps[0].since} first (npx larakit@${steps[0].since} and its changelog).`);
  }
  return steps;
}

