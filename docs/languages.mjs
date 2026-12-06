#!/usr/bin/env node
// The docs are written once for both languages, and larakit.com shows them twice: once for Go and once for Rust.
// A reader of the Go docs never sees Rust, and the other way round. What only fits one language is marked:
//
//   <!-- go -->
//   A paragraph, list, table or code block for Go only.
//   <!-- /go -->
//
// or inline, within a line: if <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust --> exists.
// Fenced code blocks tagged go or rust are left out of the other language's docs by themselves. Every other block
// (bash, tsx, css, json, text) and every sentence outside the markers is shared, so it may not name either language
// or its API: the leak check below fails when it does.
//
// A go or rust block is a complete file that compiles as it is, imports and all: the docs' examples are copied into
// go/internal/doccheck and rust/tests/docs, and go vet / cargo test build them. A block that can't be complete, such
// as one line to add to a file, says so in its info string and stays short:
//
//   ```go fragment
//   ```rust fragment
//
// docs/tr/ is the Turkish edition. It has every page of the English docs, with the same headings, markers and code
// (comments in the code may be translated); the check fails when the two drift apart.
//
//   node docs/languages.mjs check              checks markers, leaks, commands, examples and the Turkish edition
//   node docs/languages.mjs examples           writes the examples to go/internal/doccheck and rust/tests/docs
//   node docs/languages.mjs examples --test docs_x page.md...
//                                              writes only those pages' examples, and rust/tests/docs_x.rs that
//                                              builds just them (cargo test --test docs_x); delete it afterwards
//   node docs/languages.mjs go docs/x.md       prints the page as the Go docs show it (or rust)

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const LANGS = ['go', 'rust'];
const MARK = /<!--\s*(\/?)(go|rust)\s*-->/g;
const DOCS = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(DOCS);
const GO_OUT = join(ROOT, 'go/internal/doccheck');
const RUST_OUT = join(ROOT, 'rust/tests/docs');
const RUST_ROOT = join(ROOT, 'rust/tests/docs.rs');
const GO_MODULE = 'github.com/larakitdev/larakit-go';
/** The most lines a fragment may have. A longer example is worth making complete. */
const FRAGMENT_LINES = 30;
/** Pages outside docs/ whose examples are compiled too. They show both languages, so they are not leak-checked. */
const READMES = ['README.md', 'go/README.md', 'rust/README.md'];

/** Returns the problems with a page's markers, one line each. */
export function problems(text) {
  const out = [];
  let open = null, fence = false;
  text.split('\n').forEach((line, i) => {
    const n = i + 1;
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence && !/^\s*(```|~~~)/.test(line)) return;
    const marks = [...line.matchAll(MARK)];
    if (!marks.length) return;
    const alone = line.trim() === marks[0][0] && marks.length === 1;
    if (!alone && line.trimStart().startsWith('<!--')) out.push(`${n}: an inline marker can't start a line; Markdown would end the paragraph there`);
    for (const [, close, lang] of marks) {
      if (close) {
        if (open !== lang) out.push(`${n}: <!-- /${lang} --> closes nothing`);
        open = null;
      } else {
        if (open) out.push(`${n}: <!-- ${lang} --> inside <!-- ${open} -->`);
        open = lang;
      }
    }
    if (!alone && open) out.push(`${n}: an inline <!-- ${open} --> must close on the same line`);
  });
  if (open) out.push(`end: <!-- ${open} --> is never closed`);
  return out;
}

/** Returns the page as the docs of one language show it. */
export function only(text, lang) {
  const other = LANGS.filter((l) => l !== lang);
  let out = text;
  for (const o of other) {
    // Whole lines first, so that no empty lines are left behind; then inline parts.
    out = out.replace(new RegExp(`^[ \\t]*<!--\\s*${o}\\s*-->[ \\t]*\\n[\\s\\S]*?^[ \\t]*<!--\\s*/${o}\\s*-->[ \\t]*\\n`, 'gm'), '');
    out = out.replace(new RegExp(`<!--\\s*${o}\\s*-->[\\s\\S]*?<!--\\s*/${o}\\s*-->`, 'g'), '');
    out = out.replace(new RegExp('^(```|~~~)' + o + '\\b[^\\n]*\\n[\\s\\S]*?^\\1[ \\t]*\\n?', 'gm'), '');
  }
  out = out.replace(new RegExp(`^[ \\t]*<!--\\s*/?${lang}\\s*-->[ \\t]*\\n`, 'gm'), '');
  out = out.replace(new RegExp(`<!--\\s*/?${lang}\\s*-->`, 'g'), '');
  return out.replace(/\n{3,}/g, '\n\n');
}

/**
 * Reads a page into its parts: the fenced code blocks (with the language they belong to: the marker around them or
 * their own tag) and the shared prose lines, with marked inline parts taken out.
 */
export function parse(text) {
  const blocks = [], prose = [], headings = [], marks = [];
  let fence = null, block = null, region = null;
  text.split('\n').forEach((line, i) => {
    const n = i + 1;
    if (fence) {
      if (line.trim().startsWith(fence) && line.trim().replace(new RegExp(`^${fence[0]}+`), '') === '') {
        fence = null;
        blocks.push(block);
        block = null;
      } else {
        block.lines.push(line);
      }
      return;
    }
    const open = line.match(/^\s*(```+|~~~+)\s*(.*)$/);
    if (open) {
      fence = open[1];
      const info = open[2].trim().split(/\s+/).filter(Boolean);
      const tag = info[0] ?? '';
      block = { line: n, tag, info, lines: [], lang: LANGS.includes(tag) ? tag : region };
      return;
    }
    const all = [...line.matchAll(MARK)];
    for (const [, close, lang] of all) marks.push(`${close}${lang}`);
    if (all.length && line.trim() === all[0][0] && all.length === 1) {
      region = all[0][1] ? null : all[0][2];
      return;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) headings.push({ line: n, level: heading[1].length, text: heading[2], lang: region });
    if (region) return;
    // Marked parts within a line are not shared.
    const shared = line.replace(/<!--\s*(go|rust)\s*-->[\s\S]*?<!--\s*\/\1\s*-->/g, ' ');
    prose.push({ line: n, text: shared });
  });
  return { blocks, prose, headings, marks };
}

// ---------------------------------------------------------------------------------------------------------------
// Leaks: shared text that names one language.

/** Words that name one language wherever they appear in shared prose or a shared code block. */
const WORDS = {
  go: [
    [/\bGo\b/, 'the word Go'], [/\bgo (get|run|build|test|vet|mod|install|work)\b/, 'a go command'],
    [/\bgo\.(mod|sum|work)\b/, 'go.mod / go.sum'], [/\bgofmt\b/, 'gofmt'], [/[\w*-]\.go\b/, 'a .go file'],
    [/\bfunc[ (]/, 'func'], [/\bgo\.laravel\.com\b/, 'the Go framework'], [/\blarakit-go\b/, 'the Go module'],
    [/(^|[^\w.])larakit\.(?!com\b|json\b|test\b|browser\b)[A-Za-z]/, 'larakit.X'], [/\bmodels\.[A-Z]/, 'models.X'],
    [/\bmap\[string\]/, 'a Go map'], [/\[\]\*?[a-z]+\.[A-Z]/, 'a Go slice'], [/\bgoroutines?\b/, 'goroutine'],
  ],
  rust: [
    [/\bRust\b/, 'the word Rust'], [/\bcargo\b/i, 'cargo'], [/\bcrates?(\.io)?\b/, 'crate'], [/[\w*-]\.rs\b/, 'a .rs file'],
    [/\bimpl\s/, 'impl'], [/\bfn\s/, 'fn'], [/\b(larakit|crate|laravel|std|super)::/, 'a Rust path'],
    [/#\[/, 'a Rust attribute'], [/\.await\b/, '.await'], [/\basync move\b/, 'async move'], [/\b(Option|Vec|Result)</, 'a Rust type'],
    [/\blaravel-rust\b/, 'the Rust framework'], [/\bsrc\/(admin|main|lib|app|models)\b/, 'a Rust source path'],
    [/\|[a-z_]+(: [^|]+)?\|\s/, 'a Rust closure'], [/\.[a-z]+(_[a-z]+)+\(/, 'a Rust method'],
  ],
};

/**
 * Names of the two APIs, to tell `Sortable()` (Go) and `.sortable(...)` / `default_sort` (Rust) apart in shared
 * inline code. A name both languages have, or one the frontend (@larakit/*) has, is shared.
 */
function apiNames() {
  const go = new Set(), rust = new Set(), shared = new Set();
  const walk = (dir, ext, fn) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (!['internal', 'locales', 'node_modules', 'target', 'tests'].includes(e.name)) walk(p, ext, fn);
      } else if (e.name.endsWith(ext) && !e.name.endsWith('_test.go') && !e.name.includes('.test.')) fn(readFileSync(p, 'utf8'));
    }
  };
  walk(join(ROOT, 'go'), '.go', (src) => {
    for (const m of src.matchAll(/^func (?:\([^)]*\) )?([A-Z]\w*)/gm)) go.add(m[1]);
    for (const m of src.matchAll(/^type ([A-Z]\w*)/gm)) go.add(m[1]);
    for (const m of src.matchAll(/^\t([A-Z]\w*)\s+[^\s=]/gm)) go.add(m[1]);
  });
  walk(join(ROOT, 'rust/src'), '.rs', (src) => {
    for (const m of src.matchAll(/\bpub(?:\([^)]*\))? (?:async )?(?:fn|struct|enum|trait|type|const) (\w+)/g)) rust.add(m[1]);
  });
  walk(join(ROOT, 'ui/packages'), '.ts', (src) => {
    for (const m of src.matchAll(/\b(?:export )?(?:interface|type|function|const) (\w+)/g)) shared.add(m[1]);
  });
  walk(join(ROOT, 'ui/packages'), '.tsx', (src) => {
    for (const m of src.matchAll(/\b(?:export )?(?:interface|type|function|const) (\w+)/g)) shared.add(m[1]);
    for (const m of src.matchAll(/\b(\w+)[?]?:/g)) shared.add(m[1]);
  });
  const goOnly = new Set([...go].filter((n) => !rust.has(n) && !shared.has(n)));
  // Rust names are snake_case: only those with an underscore are told apart; a one-word name reads as plain English.
  const rustOnly = new Set([...rust].filter((n) => n.includes('_') && !go.has(n) && !shared.has(n)));
  return { goOnly, rustOnly };
}

/** Names that may stand in shared text although only one API has them. Keep it short: split the text instead. */
const ALLOWED = new Set([
  // Words of the panel and the JSON protocol, written the same in prose.
  'Panel', 'Resource', 'Theme', 'Layout', 'Page', 'Widget', 'Stat', 'Choice', 'Point', 'Series', 'Plugin',
  // The models of the examples.
  'User', 'Post', 'Category', 'Tag', 'Comment', 'Order', 'Customer', 'Product', 'Team',
]);

/** Returns the leaks of a page: shared text that names one language, one line each. */
export function leaks(text, names = apiNames()) {
  const out = [];
  const { blocks, prose } = parse(text);
  const look = (n, s, where) => {
    for (const lang of LANGS) {
      for (const [re, what] of WORDS[lang]) {
        const m = s.match(re);
        if (m) out.push(`${n}: ${where} names ${what} (${JSON.stringify(m[0].trim())}): mark it <!-- ${lang} --> or say it for both`);
      }
    }
  };
  for (const { line, text: s } of prose) {
    // Links and images: the address may name a file of either language; their text is checked.
    const plain = s.replace(/\]\([^)]*\)/g, ']').replace(/<[^>]+>/g, ' ');
    look(line, plain, 'shared text');
    for (const [, code] of plain.matchAll(/`([^`]+)`/g)) {
      // Header names (X-Larakit-Version) and addresses (posts?filter.user_id=7) are not API.
      if (/[?=/]/.test(code)) continue;
      const callish = /\(/.test(code) || code.startsWith('.');
      for (const [name] of code.matchAll(/[A-Za-z_][\w-]*/g)) {
        if (ALLOWED.has(name) || name.includes('-')) continue;
        if (names.goOnly.has(name)) out.push(`${line}: shared text names Go's ${name} in \`${code}\`: mark it <!-- go -->`);
        if (callish && names.rustOnly.has(name)) out.push(`${line}: shared text names Rust's ${name} in \`${code}\`: mark it <!-- rust -->`);
      }
    }
  }
  for (const b of blocks) {
    if (b.lang) continue;
    if (!b.tag) out.push(`${b.line}: a code block needs a language, such as bash, tsx or text`);
    if (['toml'].includes(b.tag)) out.push(`${b.line}: a ${b.tag} block only fits Rust: mark it <!-- rust -->`);
    if (['tsx', 'ts', 'jsx', 'js', 'css', 'json', 'html'].includes(b.tag)) continue;
    b.lines.forEach((l, i) => look(b.line + 1 + i, l, `a shared ${b.tag || 'code'} block`));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Commands: every `npx larakit <command>` in a shell block is one the CLI has.

function cliCommands() {
  const src = readFileSync(join(ROOT, 'cli/larakit.js'), 'utf8');
  const help = src.slice(src.indexOf('const help = `'), src.indexOf('`;', src.indexOf('const help = `')));
  const known = new Set();
  for (const m of help.matchAll(/^larakit ([a-z][\w-]*)(?: ([a-z][\w-]*))?/gm)) {
    known.add(m[1]);
    if (m[2]) known.add(`${m[1]} ${m[2]}`);
  }
  for (const m of help.matchAll(/larakit (-v|--version|--help|-h|help|version)\b/g)) known.add(m[1]);
  return known;
}

/** Returns shell lines that run a larakit command the CLI doesn't have. */
export function commands(text, known = cliCommands()) {
  const out = [];
  for (const b of parse(text).blocks) {
    if (!['bash', 'sh', 'shell', 'console'].includes(b.tag)) continue;
    b.lines.forEach((l, i) => {
      for (const m of l.matchAll(/\b(?:npx|bunx|pnpm dlx|yarn dlx) larakit(?:@[\w.-]+)?(?: ([a-z-][\w-]*))?(?: ([a-z][\w-]*))?/g)) {
        const [, cmd, sub] = m;
        if (!cmd) continue;
        const ok = known.has(cmd) && (!sub || !['roles', 'make', 'lang', 'theme', 'ui', 'hooks', 'skills', 'plugin'].includes(cmd) || known.has(`${cmd} ${sub}`));
        if (!ok) out.push(`${b.line + 1 + i}: \`${m[0]}\` is not a command of the CLI (see npx larakit help)`);
      }
    });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Examples: every complete go or rust block is compiled.

const slug = (page) => page.replace(/^docs\//, '').replace(/\.md$/, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').toLowerCase();
const isFragment = (b) => b.info.includes('fragment');

/** Returns the files the examples of a page become, keyed by their path, and the problems found on the way. */
export function examples(page, text) {
  const files = {}, out = [];
  const name = slug(page);
  const header = `Code generated by docs/languages.mjs from ${page}; DO NOT EDIT.`;
  let go = 0, rust = [];
  for (const b of parse(text).blocks) {
    if (b.tag !== 'go' && b.tag !== 'rust') continue;
    const at = `${b.line}`;
    if (isFragment(b)) {
      if (b.lines.length > FRAGMENT_LINES) out.push(`${at}: a fragment has ${b.lines.length} lines (at most ${FRAGMENT_LINES}): make the example complete, or shorter`);
      continue;
    }
    const code = b.lines.join('\n') + '\n';
    if (b.tag === 'go') {
      const pkg = code.match(/^package (\w+)/m);
      const first = code.split('\n').find((l) => l.trim() && !l.trim().startsWith('//'));
      if (!pkg || !first?.startsWith('package ')) {
        out.push(`${at}: a go block is a whole file, from its package line on; mark it \`go fragment\` if it is only a part`);
        continue;
      }
      let bad = false;
      const rewritten = code.replace(/"app\/([\w/]+)"/g, (all, path) => {
        if (path === 'models') return `"${GO_MODULE}/internal/doccheck/app/models"`;
        out.push(`${at}: imports "app/${path}", which the check doesn't have; only "app/models" is there (go/internal/doccheck/app/models)`);
        bad = true;
        return all;
      });
      if (bad) continue;
      go++;
      const dir = `go/internal/doccheck/${name}/b${String(go).padStart(2, '0')}`;
      files[`${dir}/example.go`] = `// ${header}\n\n${rewritten}`;
      // A panel of the docs also passes the checks Larakit runs when the application starts.
      if (pkg[1] !== 'main' && /^func Panel\(\) \*larakit\.Panel \{/m.test(code)) {
        files[`${dir}/example_test.go`] = `// ${header}\n\npackage ${pkg[1]}\n\nimport "testing"\n\nfunc TestThePanelPassesItsChecks(t *testing.T) {\n\tif err := Panel().Check(); err != nil {\n\t\tt.Fatal(err)\n\t}\n}\n`;
      }
    } else {
      const outside = [...code.matchAll(/\bcrate::(\w+)/g)].map((m) => m[1]).filter((m) => m !== 'models');
      if (outside.length) {
        out.push(`${at}: uses crate::${outside[0]}, which the check doesn't have; only crate::models is there (rust/tests/docs/models.rs)`);
        continue;
      }
      if (/^\s*mod \w+;/m.test(code)) {
        out.push(`${at}: declares a module of another file; mark it \`rust fragment\``);
        continue;
      }
      // A panel of the docs also passes the checks Larakit runs when the application starts.
      const test = /^pub fn panel\(\) -> Panel \{/m.test(code)
        ? '\n#[test]\nfn the_panel_passes_its_checks() {\n    panel().check().unwrap();\n}\n'
        : '';
      rust.push({ line: b.line, code: code + test });
    }
  }
  if (rust.length) {
    const mods = rust.map((r, i) => `// ${page}:${r.line}\npub mod b${String(i + 1).padStart(2, '0')} {\n${indent(r.code)}}\n`);
    files[`rust/tests/docs/${name}.rs`] = `// ${header}\n\n${mods.join('\n')}`;
  }
  return { files, problems: out };
}

const indent = (code) => code.split('\n').map((l) => (l ? `    ${l}` : l)).join('\n').replace(/\n+$/, '\n');

/** The file that builds the Rust examples of the given pages as one test target. */
function rustRoot(names) {
  const mods = names.map((n) => `#[path = "docs/${n}.rs"]\nmod ${n};\n`).join('');
  return `//! Code generated by docs/languages.mjs; DO NOT EDIT. The Rust examples of the docs, which must keep compiling.
//! Each page is a module, each example a module in it, and \`crate::models\` is the application's models.
#![allow(dead_code, unused_imports)]

#[path = "docs/models.rs"]
mod models;
${mods ? '\n' + mods : ''}`;
}


// ---------------------------------------------------------------------------------------------------------------
// Anchors: a link to #heading finds that heading on the page, in each language's edition.

/** The id larakit.com gives a heading, as goldmark makes it: ASCII letters and digits lower-cased, spaces, - and _
 * as -, everything else (Turkish letters too) left out; a repeated id gets -1, -2. */
export function headingIds(markdown) {
  const ids = [], seen = new Map();
  let fence = false;
  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence) continue;
    const h = line.match(/^#{1,6}\s+(.*?)\s*#*\s*$/);
    if (!h) continue;
    const text = h[1].replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`/g, '').replace(/<[^>]+>/g, '').replace(/\*\*|__|\*/g, '');
    let id = '';
    for (const ch of text.trim()) {
      if (/[A-Za-z0-9]/.test(ch)) id += ch.toLowerCase();
      else if (/[ \t\-_]/.test(ch)) id += '-';
    }
    if (!id) id = 'heading';
    let unique = id;
    if (seen.has(id)) {
      let n = seen.get(id);
      do unique = `${id}-${++n}`; while (seen.has(unique));
      seen.set(id, n);
    }
    seen.set(unique, seen.get(unique) ?? 0);
    ids.push(unique);
  }
  return ids;
}

/** Returns the links of a page whose #anchor is no heading of the page it points to, in either edition. */
export function anchors(file, text, read) {
  const out = [];
  for (const lang of LANGS) {
    const page = only(text, lang);
    for (const m of page.matchAll(/\]\(([^)\s#]*)#([^)\s]+)\)/g)) {
      const [, target, id] = m;
      if (/^[a-z]+:/.test(target) || (target && !target.endsWith('.md'))) continue;
      const path = target ? join(dirname(file), target) : file;
      const body = read(path);
      if (body === undefined) {
        out.push(`a link to ${target} finds no page`);
        continue;
      }
      const ids = headingIds(only(body, lang));
      if (!ids.includes(id)) out.push(`the ${lang} edition links to ${target || 'this page'}#${id}, which has no such heading (${ids.slice(0, 40).join(', ')})`);
    }
  }
  return [...new Set(out)];
}

// ---------------------------------------------------------------------------------------------------------------
// The Turkish edition.

/** The code of a block with its comments taken out, which the Turkish edition may translate. */
function codeOf(b) {
  const lines = b.lines.map((l) => {
    if (['bash', 'sh', 'shell', 'toml', 'text', 'yaml'].includes(b.tag)) return l.replace(/(^|\s)#(\s.*|$)/, '').trimEnd();
    if (b.tag === 'css') return l.replace(/\/\*.*?\*\//g, '').trimEnd();
    return l.replace(/\{?\/\*.*?\*\/\}?/g, '').replace(/(^|\s)\/\/.*$/, '').trimEnd();
  });
  return lines.filter((l) => l.trim()).join('\n');
}

/** Returns how a Turkish page differs from its English page in structure. */
export function drift(en, tr) {
  const a = parse(en), b = parse(tr), out = [];
  const levels = (p) => p.headings.map((h) => h.level).join(',');
  if (levels(a) !== levels(b)) out.push(`headings differ: English ${a.headings.length} (${levels(a)}), Turkish ${b.headings.length} (${levels(b)})`);
  if (a.marks.join(',') !== b.marks.join(',')) out.push(`the go/rust markers differ: English ${a.marks.length}, Turkish ${b.marks.length}`);
  if (a.blocks.length !== b.blocks.length) out.push(`code blocks differ: English ${a.blocks.length}, Turkish ${b.blocks.length}`);
  a.blocks.forEach((x, i) => {
    const y = b.blocks[i];
    if (!y) return;
    if (x.info.join(' ') !== y.info.join(' ')) out.push(`block ${i + 1} (English line ${x.line}) is \`${x.info.join(' ')}\`, Turkish line ${y.line} is \`${y.info.join(' ')}\``);
    else if (codeOf(x) !== codeOf(y)) out.push(`block ${i + 1} (English line ${x.line}, Turkish line ${y.line}) has other code; only comments may be translated`);
  });
  const links = (t) => [...t.matchAll(/\]\(([^)#\s]+\.md)(#[^)]*)?\)/g)].map((m) => m[1]).join(',');
  if (links(en) !== links(tr)) out.push('the links to other pages differ');
  return out;
}

// ---------------------------------------------------------------------------------------------------------------

function pages(dir, skip = ['readme', 'tr', 'images']) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return skip.includes(e.name) ? [] : pages(path, skip);
    return e.name.endsWith('.md') ? [path] : [];
  });
}

/** Every page whose examples are compiled, as paths from the repository root. */
function sources() {
  return [...pages(DOCS).map((p) => relative(ROOT, p)), ...READMES.filter((p) => existsSync(join(ROOT, p)))].sort();
}

function generated() {
  const have = {};
  if (existsSync(GO_OUT)) {
    for (const d of readdirSync(GO_OUT)) {
      if (d === 'app' || !statSync(join(GO_OUT, d)).isDirectory()) continue;
      for (const f of walkFiles(join(GO_OUT, d))) have[relative(ROOT, f)] = readFileSync(f, 'utf8');
    }
  }
  if (existsSync(RUST_OUT)) {
    for (const f of readdirSync(RUST_OUT)) if (f !== 'models.rs') have[`rust/tests/docs/${f}`] = readFileSync(join(RUST_OUT, f), 'utf8');
  }
  if (existsSync(RUST_ROOT)) have['rust/tests/docs.rs'] = readFileSync(RUST_ROOT, 'utf8');
  return have;
}

function walkFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walkFiles(join(dir, e.name)) : [join(dir, e.name)]));
}

function wanted(list = sources()) {
  const files = {}, bad = [];
  for (const page of list) {
    const r = examples(page, readFileSync(join(ROOT, page), 'utf8'));
    Object.assign(files, r.files);
    for (const p of r.problems) bad.push(`${page}:${p}`);
  }
  return { files, bad };
}

function check() {
  const bad = [];
  const names = apiNames(), known = cliCommands();
  const english = pages(DOCS);
  for (const page of [...english, ...(existsSync(join(DOCS, 'tr')) ? pages(join(DOCS, 'tr'), ['images']) : [])]) {
    const text = readFileSync(page, 'utf8');
    const at = relative(ROOT, page);
    for (const p of problems(text)) bad.push(`${at}:${p}`);
    for (const p of leaks(text, names)) bad.push(`${at}:${p}`);
    for (const p of commands(text, known)) bad.push(`${at}:${p}`);
    const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : undefined);
    for (const p of anchors(page, text, read)) bad.push(`${at}: ${p}`);
  }
  // The examples.
  const { files, bad: broken } = wanted();
  bad.push(...broken);
  const all = { ...files, 'rust/tests/docs.rs': rustRoot(Object.keys(files).filter((f) => f.startsWith('rust/tests/docs/')).map((f) => f.slice(16, -3)).sort()) };
  const have = generated();
  for (const [f, body] of Object.entries(all)) {
    if (have[f] !== body) bad.push(`${f}: out of date: run node docs/languages.mjs examples`);
  }
  for (const f of Object.keys(have)) if (!(f in all)) bad.push(`${f}: no longer made by any page: run node docs/languages.mjs examples`);
  // The Turkish edition.
  const tr = join(DOCS, 'tr');
  if (!existsSync(tr)) {
    bad.push('docs/tr: the Turkish edition is missing');
  } else {
    const trPages = new Set(pages(tr, ['images']).map((p) => relative(tr, p)));
    for (const page of english) {
      const rel = relative(DOCS, page);
      if (!trPages.has(rel)) {
        bad.push(`docs/tr/${rel}: missing (docs/${rel} has no Turkish page)`);
        continue;
      }
      trPages.delete(rel);
      for (const p of drift(readFileSync(page, 'utf8'), readFileSync(join(tr, rel), 'utf8'))) bad.push(`docs/tr/${rel}: ${p} (docs/${rel})`);
    }
    for (const rel of trPages) bad.push(`docs/tr/${rel}: has no English page docs/${rel}`);
  }
  return bad;
}

function write(list, test) {
  const { files, bad } = wanted(list);
  if (!test) {
    // Everything is made again, so what no page makes any more goes.
    if (existsSync(GO_OUT)) for (const d of readdirSync(GO_OUT)) if (d !== 'app') rmSync(join(GO_OUT, d), { recursive: true, force: true });
    if (existsSync(RUST_OUT)) for (const f of readdirSync(RUST_OUT)) if (f !== 'models.rs') rmSync(join(RUST_OUT, f));
  } else {
    for (const page of list) {
      rmSync(join(GO_OUT, slug(page)), { recursive: true, force: true });
      rmSync(join(RUST_OUT, `${slug(page)}.rs`), { force: true });
    }
  }
  for (const [f, body] of Object.entries(files)) {
    mkdirSync(dirname(join(ROOT, f)), { recursive: true });
    writeFileSync(join(ROOT, f), body);
  }
  const rust = Object.keys(files).filter((f) => f.startsWith('rust/tests/docs/')).map((f) => f.slice(16, -3)).sort();
  if (test) {
    writeFileSync(join(ROOT, `rust/tests/${test}.rs`), rustRoot(rust));
  } else {
    writeFileSync(RUST_ROOT, rustRoot(rust));
  }
  for (const b of bad) console.error(b);
  const goDirs = [...new Set(Object.keys(files).filter((f) => f.startsWith('go/')).map((f) => f.split('/')[3]))];
  console.log(`${Object.keys(files).length} files written.`);
  if (goDirs.length) console.log(`Go:   cd go && go vet ${goDirs.map((d) => `./internal/doccheck/${d}/...`).join(' ')}`);
  if (rust.length) console.log(`Rust: cd rust && cargo clippy --test ${test ?? 'docs'} -- -D warnings`);
  return bad.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, ...rest] = process.argv.slice(2);
  if (what === 'check') {
    const bad = check();
    for (const b of bad) console.error(b);
    if (bad.length) console.error(`\n${bad.length} problems.`);
    process.exit(bad.length ? 1 : 0);
  } else if (what === 'examples') {
    let test;
    if (rest[0] === '--test') {
      test = rest[1];
      if (!/^docs_\w+$/.test(test ?? '')) {
        console.error('--test takes a name such as docs_tables');
        process.exit(2);
      }
      rest.splice(0, 2);
    }
    const list = rest.length ? rest.map((p) => relative(ROOT, join(process.cwd(), p))) : sources();
    process.exit(write(list, test));
  } else if (LANGS.includes(what) && rest[0]) {
    process.stdout.write(only(readFileSync(rest[0], 'utf8'), what));
  } else {
    console.error('usage: node docs/languages.mjs check | examples [--test docs_x] [page...] | go <page> | rust <page>');
    process.exit(2);
  }
}
