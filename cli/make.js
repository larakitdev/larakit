import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { RUST_RESERVED, syncDiscovered } from './discover.js';
import { NOT_A_PROJECT, missing, unknown } from './help.js';
import { MODELS_DIR, findModels, goModelResource, pickModel, planResource, rustModelResource } from './model.js';

const KINDS = ['resource', 'page', 'widget'];

/**
 * An error that a question could have avoided, with what to ask in a terminal: `overwrite` the files that are there,
 * `replace` the component that draws a page already, or pick the `lang` of a project that is both.
 */
const askable = (message, fields) => Object.assign(new Error(message), fields);

/** The files of the list that are there. */
const there = (cwd, files) => files.filter((f) => f && existsSync(join(cwd, f)));

/** Normalizes an arbitrary identifier into PascalCase, snake_case, kebab-case, and Title Case. */
export function normalizeName(raw) {
  const input = String(raw ?? '').trim();
  if (!input || !/^[A-Za-z][A-Za-z0-9 _-]*$/.test(input)) {
    throw new Error(`Invalid name "${raw}". Use letters, digits, spaces, underscores, or dashes, starting with a letter.`);
  }
  const words = input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
  if (!words.length) throw new Error(`Invalid name "${raw}".`);
  const titleWords = words.map((w) => w[0].toUpperCase() + w.slice(1));
  return {
    pascal: titleWords.join(''),
    snake: words.join('_'),
    kebab: words.join('-'),
    title: titleWords.join(' '),
  };
}

/** Detects whether cwd is a Laravel Go or Rust project, or honors an explicit --lang value. */
export function detectLang(cwd, lang) {
  if (lang !== undefined) {
    if (lang !== 'go' && lang !== 'rust') throw new Error(`Unsupported --lang "${lang}" (use go or rust).`);
    return lang;
  }
  const read = (f) => (existsSync(join(cwd, f)) ? readFileSync(join(cwd, f), 'utf8') : '');
  const found = [
    read('go.mod').includes('go.laravel.com') && 'go',
    read('Cargo.toml').includes('laravel-rust') && 'rust',
  ].filter(Boolean);
  if (found.length === 1) return found[0];
  if (found.length > 1) throw askable('This project is both Go and Rust. Specify --lang go or --lang rust.', { ask: 'lang' });
  throw new Error(NOT_A_PROJECT);
}

function goModule(cwd) {
  const path = join(cwd, 'go.mod');
  if (!existsSync(path)) return 'app';
  return readFileSync(path, 'utf8').match(/^module\s+(\S+)/m)?.[1] ?? 'app';
}

function goTemplate(kind, names, module, stats) {
  const { pascal, kebab, title } = names;
  if (kind === 'page') {
    return `package pages

import (
\t"context"
\t"time"

\tlarakit "github.com/larakitdev/larakit-go"
)

// ${pascal} is the ${title} page. resources/js/larakit/components/pages/${pascal}.tsx draws it, with what Load
// answers as data; its run("hello") runs the call below.
func ${pascal}() *larakit.Page {
\treturn larakit.NewPage(${JSON.stringify(kebab)}, ${JSON.stringify(title)}).
\t\tIcon("file").
\t\tComponent("pages/${pascal}").
\t\tLoad(func(ctx context.Context) (map[string]any, error) {
\t\t\treturn map[string]any{"message": "Hello from the server", "loadedAt": time.Now().Unix()}, nil
\t\t}).
\t\tCalls(larakit.HeaderAction("hello", "Say hello", func(ctx context.Context) (string, error) {
\t\t\treturn "Hello from ${title}!", nil
\t\t}))
}
`;
  }
  if (kind === 'widget' && !stats) {
    return `package widgets

import (
\t"context"

\tlarakit "github.com/larakitdev/larakit-go"
)

// ${pascal} is the ${title} widget. resources/js/larakit/components/widgets/${pascal}.tsx draws it, with what its
// function answers as data.
func ${pascal}() *larakit.Widget {
\treturn larakit.ComponentWidget(${JSON.stringify(kebab)}, ${JSON.stringify(title)}, "widgets/${pascal}", func(ctx context.Context) (map[string]any, error) {
\t\treturn map[string]any{"value": 0}, nil
\t})
}
`;
  }
  return `package widgets

import (
\t"context"

\tlarakit "github.com/larakitdev/larakit-go"
)

// ${pascal} returns the ${title} dashboard stats widget.
func ${pascal}() *larakit.Widget {
\treturn larakit.Stats(${JSON.stringify(kebab)}, ${JSON.stringify(title)}, func(ctx context.Context) ([]larakit.Stat, error) {
\t\treturn []larakit.Stat{
\t\t\t{Label: ${JSON.stringify(title)}, Value: 0, Note: "Updated just now"},
\t\t}, nil
\t})
}
`;
}

function rustTemplate(kind, names, stats) {
  const { pascal, kebab, title } = names;
  if (kind === 'page') {
    return `use larakit::Page;
use larakit::action::Action;
use serde_json::json;

/// The ${title} page. resources/js/larakit/components/pages/${pascal}.tsx draws it, with what load
/// answers as data; its run("hello") runs the call below.
pub fn page() -> Page {
    Page::new(${JSON.stringify(kebab)}, ${JSON.stringify(title)})
        .icon("file")
        .component("pages/${pascal}")
        .load(|| async { Ok(json!({ "message": "Hello from the server", "loadedAt": now() })) })
        .calls([Action::new("hello", "Say hello", |_: ()| async {
            Ok("Hello from ${title}!".to_owned())
        })])
}

fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs())
}
`;
  }
  if (kind === 'widget' && !stats) {
    return `use larakit::{Widget, component_widget};
use serde_json::json;

/// The ${title} widget. resources/js/larakit/components/widgets/${pascal}.tsx draws it, with what its
/// function answers as data.
pub fn widget() -> Widget {
    component_widget(${JSON.stringify(kebab)}, ${JSON.stringify(title)}, "widgets/${pascal}", || async {
        Ok(json!({ "value": 0 }))
    })
}
`;
  }
  return `use larakit::{Stat, Widget, stats};

/// Returns the ${title} dashboard stats widget.
pub fn widget() -> Widget {
    stats(${JSON.stringify(kebab)}, ${JSON.stringify(title)}, || async {
        Ok(vec![Stat::new(${JSON.stringify(title)}, 0).note("Updated just now")])
    })
}
`;
}

/** The Inertia component of a page or a widget that the application draws, under resources/js/larakit/components. */
function componentTemplate(kind, names, lang) {
  const { pascal, title, snake } = names;
  const server = lang === 'go' ? `admin/${kind}s/${snake}.go` : `src/admin/${kind}s/${snake}.rs`;
  if (kind === 'page') {
    return `import { useState } from 'react';
import type { PageProps } from '@larakit/react';

/** What ${server} loads for the page. */
type Data = { message: string; loadedAt: number };

/** The ${title} page: Larakit draws the menu and the heading, this draws the rest. */
export default function ${pascal}({ data, run }: PageProps<Data>) {
  const [busy, setBusy] = useState(false);
  const hello = async () => {
    setBusy(true);
    // Runs the page's call on the server, shows its message and loads data again.
    await run('hello');
    setBusy(false);
  };
  return (
    <div className="surface rounded-(--lk-radius) border p-6">
      <p data-test="message" className="text-lg font-semibold">{data.message}</p>
      <p className="muted mt-1 text-sm">Loaded at {data.loadedAt}</p>
      <button type="button" className="btn mt-4" disabled={busy} onClick={hello}>Say hello</button>
    </div>
  );
}
`;
  }
  return `import type { ComponentWidgetProps } from '@larakit/react';

/** What ${server} loads for the widget. */
type Data = { value: number };

/** The ${title} widget: Larakit draws the card and its title, this draws what is in it. */
export default function ${pascal}({ data }: ComponentWidgetProps<Data>) {
  return <p data-test="value" className="text-3xl font-semibold tabular-nums">{data.value}</p>;
}
`;
}

// Only edit the direct panel builder used by the Rust installer. Preserve custom bootstraps. A page goes in with
// .page(name::page()), a resource with .screen(name::resource()), a widget on the dashboard's list,
// .dashboard([..., name::widget()]).
function registerRust(source, name, kind = 'page', path = name) {
  const code = source.replace(/"(?:\\[\s\S]|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g,
    (match) => match.replace(/[^\r\n]/g, ' '));
  const builder = /^\s*(?:pub\s+)?fn\s+panel\s*\(\s*\)\s*->\s*(?:larakit::)?Panel\s*\{\s*(?:larakit::)?Panel::new\s*\(/m.exec(code);
  if (!builder) return;

  let end = builder.index + builder[0].length;
  let depth = 1;
  while (end < code.length && depth) {
    if (code[end] === '(') depth++;
    if (code[end] === ')') depth--;
    end++;
  }
  if (depth || !/^\s*[.}]/.test(code.slice(end))) return;

  const declaration = new RegExp(`\\bmod\\s+${name}\\s*([;{])`).exec(code);
  if (declaration?.[1] === '{' || (declaration && /#\[[^\]]*\]\s*(?:pub(?:\([^)]*\))?\s+)?$/.test(code.slice(0, declaration.index)))) return;
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  if (kind === 'widget') {
    if (!new RegExp(`(?:self::|crate::admin::)?\\b${name}\\s*::\\s*widget\\s*\\(\\s*\\)`).test(code)) {
      const list = /\.dashboard\s*\(\s*(?:vec!\s*)?\[/.exec(code.slice(builder.index));
      if (list) {
        let at = builder.index + list.index + list[0].length, open = 1;
        while (at < code.length && open) {
          if (code[at] === '[') open++;
          if (code[at] === ']') open--;
          at++;
        }
        if (open) return;
        const close = at - 1, inside = source.slice(0, close).replace(/[\s,]*$/, '');
        const empty = inside.endsWith('[');
        source = inside + (empty ? '' : ', ') + `${name}::widget()` + source.slice(close);
      } else {
        source = source.slice(0, end) + newline + `        .dashboard([${name}::widget()])` + source.slice(end);
      }
    }
  } else {
    // A page goes in with .page(name::page()), a resource with .screen(name::resource()).
    const [method, fn] = kind === 'resource' ? ['screen', 'resource'] : ['page', 'page'];
    const registration = new RegExp(`\\.${method}\\s*\\(\\s*(?:self::|crate::admin::)?${path.split('::').join('\\s*::\\s*')}\\s*::\\s*${fn}\\s*\\(\\s*\\)\\s*,?\\s*\\)`);
    if (!registration.test(code)) {
      source = source.slice(0, end) + newline + `        .${method}(${path}::${fn}())` + source.slice(end);
    }
  }
  if (!declaration) {
    // Keep any module documentation and inner attributes at the top of the file.
    const header = /^(?:(?:[ \t]*\/\/(?!\/)[^\r\n]*|[ \t]*#!\[[^\r\n]*\]|[ \t]*)\r?\n)*/.exec(source)[0];
    source = header + `mod ${name};` + newline + newline + source.slice(header.length);
  }
  return source;
}

/**
 * Where the Go composite literal whose body starts at `from` closes: the matching `}`, past the braces of the
 * entries in it and anything in strings, runes and comments. -1 when it doesn't close.
 */
function closingBrace(source, from) {
  let depth = 0;
  for (let i = from; i < source.length; i++) {
    const c = source[i];
    if (c === '/' && source[i + 1] === '/') i = source.indexOf('\n', i) === -1 ? source.length : source.indexOf('\n', i);
    else if (c === '/' && source[i + 1] === '*') i = source.indexOf('*/', i + 2) === -1 ? source.length : source.indexOf('*/', i + 2) + 1;
    else if (c === '`') i = source.indexOf('`', i + 1) === -1 ? source.length : source.indexOf('`', i + 1);
    else if (c === '"' || c === "'") {
      for (i++; i < source.length && source[i] !== c && source[i] !== '\n'; i++) if (source[i] === '\\') i++;
    } else if (c === '{') depth++;
    else if (c === '}' && depth-- === 0) return i;
  }
  return -1;
}

/** admin/admin.go with a Go resource, page or widget in the panel, or undefined when larakit install didn't make it. */
function registerGo(source, kind, pascal) {
  if (!source.includes('Created by larakit install.')) return undefined;
  const [field, type] = kind === 'resource' ? ['Screens', '[]larakit.Screen'] : kind === 'page' ? ['Pages', '[]*larakit.Page'] : ['Dashboard', '[]*larakit.Widget'];
  if (new RegExp(`\\b${pascal.replace('.', '\\.')}\\(\\)`).test(source)) return source;
  // A panel that names admin/discovered.go has its own entries in a list before the discovered ones.
  const discovered = { Screens: 'discoveredScreens', Pages: 'discoveredPages', Dashboard: 'discoveredWidgets' }[field];
  const bare = source.match(new RegExp(`(${field}:\\s*)${discovered}\\(\\)`));
  if (bare) return source.slice(0, bare.index) + `${bare[1]}append(${type}{${pascal}()}, ${discovered}()...)` + source.slice(bare.index + bare[0].length);
  const list = source.match(new RegExp(`${field}:\\s*(?:append\\(\\s*)?${type.replace(/[[\]*.]/g, '\\$&')}\\{`));
  if (list) {
    const at = list.index + list[0].length, close = closingBrace(source, at);
    if (close === -1) return undefined;
    const body = source.slice(at, close);
    const inside = body.replace(/[\s,]*$/, '');
    if (!inside.trim()) return source.slice(0, at) + `${pascal}()` + source.slice(close);
    // A list over several lines, such as the dashboard install writes, gets the new entry on a line of its own.
    const indent = body.includes('\n') ? /\n([ \t]*)\S/.exec(body)?.[1] : undefined;
    const entry = indent === undefined ? `, ${pascal}()` : `,\n${indent}${pascal}()`;
    return source.slice(0, at) + inside + entry + body.slice(inside.length) + source.slice(close);
  }
  const marker = source.match(/^([ \t]*)\/\/ larakit:roles$/m);
  if (!marker) return undefined;
  return source.slice(0, marker.index) + `${marker[1]}${field}: ${type}{${pascal}()},\n` + source.slice(marker.index);
}

const GO_RESERVED = new Set([
  // Keywords.
  'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else', 'fallthrough', 'for', 'func', 'go', 'goto',
  'if', 'import', 'interface', 'map', 'package', 'range', 'return', 'select', 'struct', 'switch', 'type', 'var',
]);
const GO_PREDECLARED = new Set([
  'any', 'bool', 'byte', 'comparable', 'complex64', 'complex128', 'error', 'float32', 'float64', 'int', 'int8', 'int16',
  'int32', 'int64', 'rune', 'string', 'uint', 'uint8', 'uint16', 'uint32', 'uint64', 'uintptr', 'true', 'false', 'iota',
  'nil', 'append', 'cap', 'clear', 'close', 'complex', 'copy', 'delete', 'imag', 'len', 'make', 'max', 'min', 'new',
  'panic', 'print', 'println', 'real', 'recover',
]);
// Names the panel's own code uses, and folder names that Go treats in its own way.
const GO_TAKEN = new Set(['models', 'admin', 'larakit', 'pages', 'widgets', 'main', 'internal', 'vendor', 'testdata']);
const RUST_TAKEN = new Set(['std', 'core', 'alloc', 'larakit']);

/** The imports of a Go file: the name each one goes by, and its path. */
function goImports(source) {
  const found = [];
  const spec = /^\s*(?:([A-Za-z_]\w*|\.)\s+)?"([^"]+)"/;
  const block = /^import\s*\(([\s\S]*?)^\)/m.exec(source);
  const lines = [...(block ? block[1].split('\n') : []), ...[...source.matchAll(/^import\s+((?:[A-Za-z_]\w*\s+)?"[^"]+")/gm)].map((m) => m[1])];
  for (const line of lines) {
    const m = spec.exec(line);
    if (m) found.push({ name: m[1] ?? m[2].split('/').pop(), path: m[2] });
  }
  return found;
}

/** A Go file that imports `path` too: into the module's group of the import block, or a group of its own. */
function addGoImport(source, path, module) {
  if (source.includes(`"${path}"`)) return source;
  const block = /^import\s*\(([\s\S]*?)^\)/m.exec(source);
  if (block) {
    const lines = block[1].split('\n');
    const own = lines.findLastIndex((l) => l.includes(`"${module}/`));
    const body = own >= 0
      ? [...lines.slice(0, own + 1), `\t"${path}"`, ...lines.slice(own + 1)].join('\n')
      : `${block[1].replace(/\n*$/, '')}\n\n\t"${path}"\n`;
    return source.slice(0, block.index) + `import (${body}` + source.slice(block.index + `import (${block[1]}`.length);
  }
  const single = [...source.matchAll(/^import\s+[^\n]*\n/gm)].pop();
  const at = single ? single.index + single[0].length : /^package\s+\w+[^\n]*\n/m.exec(source)?.[0].length ?? 0;
  return source.slice(0, at) + (single ? '' : '\n') + `import "${path}"\n` + source.slice(at);
}

/** Why a resource's Go package can't have that name, or undefined when it can. */
function goNameProblem(pkg, panel) {
  if (GO_RESERVED.has(pkg)) return 'a Go keyword';
  if (GO_PREDECLARED.has(pkg)) return 'a name Go predeclares';
  if (GO_TAKEN.has(pkg)) return 'a name the panel\'s code or Go itself uses';
  if (panel && goImports(panel).some((i) => i.name === pkg && !i.path.endsWith(`/admin/resources/${pkg}`))) return 'a package admin/admin.go imports already';
  return undefined;
}

function rustNameProblem(snake) {
  if (RUST_RESERVED.has(snake)) return 'a Rust keyword';
  if (RUST_TAKEN.has(snake)) return 'the name of a crate the code uses';
  return undefined;
}

/** The text with strings and comments blanked out, so that brackets in them don't count. */
function blank(source) {
  return source.replace(/"(?:\\[\s\S]|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\r\n]/g, ' '));
}

/**
 * The text with `item` at the end of the list that opens right before `at` and closes with `close`: after a comma, on a
 * line of its own when the list is over several lines. undefined when the list doesn't close.
 */
function appendTo(source, at, open, close, item) {
  const code = blank(source);
  let end = at, depth = 1;
  while (end < code.length && depth) {
    if (code[end] === open) depth++;
    if (code[end] === close) depth--;
    end++;
  }
  if (depth) return undefined;
  const shut = end - 1, body = source.slice(at, shut), inside = body.replace(/[\s,]*$/, '');
  if (!inside.trim()) return source.slice(0, at) + item + source.slice(shut);
  const indent = body.includes('\n') ? /\n([ \t]*)\S/.exec(body)?.[1] : undefined;
  return source.slice(0, at) + inside + (indent === undefined ? `, ${item}` : `,\n${indent}${item}`) + body.slice(inside.length) + source.slice(shut);
}

/** `mod name;` near the top of a Rust file: after its other mod lines, or after its documentation and attributes. */
function addRustMod(source, name, pub = false) {
  if (new RegExp(`\\bmod\\s+${name}\\s*[;{]`).test(blank(source))) return source;
  const newline = source.includes('\r\n') ? '\r\n' : '\n', line = `${pub ? 'pub ' : ''}mod ${name};`;
  // In the order rustfmt keeps them: by name.
  const mods = [...source.matchAll(/^(?:pub(?:\([^)]*\))?\s+)?mod\s+(\w+)\s*;[^\r\n]*\r?\n/gm)];
  if (mods.length) {
    const after = mods.find((m) => m[1] > name);
    const at = after ? after.index : mods.at(-1).index + mods.at(-1)[0].length;
    return source.slice(0, at) + line + newline + source.slice(at);
  }
  const header = /^(?:(?:[ \t]*\/\/[^\r\n]*|[ \t]*#!\[[^\r\n]*\]|[ \t]*)\r?\n)*/.exec(source)[0];
  const rest = source.slice(header.length);
  return header + line + newline + (rest.trim() ? newline : '') + rest;
}

function listed(files) {
  return files.length < 2 ? files.join('') : `${files.slice(0, -1).join(', ')} and ${files.at(-1)}`;
}

/** The edition of the Rust project, for rustfmt. */
function rustEdition(cwd) {
  const path = join(cwd, 'Cargo.toml');
  return (existsSync(path) && /^\s*edition\s*=\s*"(\d{4})"/m.exec(readFileSync(path, 'utf8'))?.[1]) || '2021';
}

/**
 * The model a resource is made from, read from the source, and the plan of its table and form: the model that
 * `model` names, else the one with the resource's name. Without one it says which models there are, with `ask`
 * 'model' and their names for a terminal to ask.
 */
export function resourcePlan(cwd, names, lang, model) {
  const { models, inputs } = findModels(cwd, lang);
  const picked = pickModel(models, names.pascal, model);
  if (!picked) {
    const where = MODELS_DIR[lang];
    const example = lang === 'go' ? `models/${names.snake}.go with type ${names.pascal} struct` : `src/models/${names.snake}.rs with #[model] pub struct ${names.pascal}`;
    const wanted = model ?? names.pascal;
    if (!models.length) {
      throw new Error(`There are no models in ${where}. make resource writes the table and the form from the model's fields: write the model first, such as ${example}.`);
    }
    const found = models.map((m) => m.name);
    throw askable(`There is no model ${wanted} in ${where}. The models found: ${listed(found)}. Name one with --model, such as --model ${found[0]}.`, { ask: 'model', models: found });
  }
  return planResource(picked, models, inputs, lang);
}

/** The Go package of a resource, admin/resources/<pkg>: its snake_case name without the underscores. */
const goPackage = (names) => names.snake.replaceAll('_', '');

/** Why the resource's Go package or Rust module can't have its name, or undefined when it can. */
function resourceNameProblem(names, lang, panel) {
  const go = lang === 'go';
  const pkg = go ? goPackage(names) : names.snake;
  const problem = go ? goNameProblem(pkg, panel) : rustNameProblem(pkg);
  return problem && `${names.pascal} can't be a ${go ? 'Go' : 'Rust'} resource: its ${go ? 'package' : 'module'} would be named ${pkg}, ${problem}. Pick another name, such as larakit make resource ${names.pascal}Item.`;
}

/** A resource of the one-file layout that came before folders: admin/<snake>.go or src/admin/<snake>.rs. */
const flatResource = (source, lang) => (lang === 'go' ? /\blarakit\.For\[/ : /\bResource::new\b|->\s*Resource\s*</).test(source);

/**
 * Why make would refuse the name, by the rules it makes with, or undefined when it takes it: a name that isn't one,
 * and for a resource a package or module name that can't be. A resource made in one file before is only registered,
 * so its name is fine.
 */
export function nameProblem(cwd, kind, raw, lang) {
  let names;
  try {
    names = normalizeName(raw);
  } catch (error) {
    return error.message;
  }
  if (!lang) return undefined;
  if (kind === 'page' || kind === 'widget') return folderNameProblem(names, kind, lang);
  if (kind !== 'resource') return undefined;
  const go = lang === 'go';
  const flat = join(cwd, go ? `admin/${names.snake}.go` : `src/admin/${names.snake}.rs`);
  if (existsSync(flat) && flatResource(readFileSync(flat, 'utf8'), lang)) return undefined;
  const panelPath = join(cwd, go ? 'admin/admin.go' : 'src/admin.rs');
  return resourceNameProblem(names, lang, existsSync(panelPath) ? readFileSync(panelPath, 'utf8') : undefined);
}

/** The server file of the resource that --resource names, the folder's or the one file's, or undefined. */
export function resourceFile(cwd, lang, raw) {
  let owner;
  try {
    owner = normalizeName(raw);
  } catch {
    return undefined;
  }
  const go = lang === 'go';
  const folder = go ? `admin/resources/${goPackage(owner)}/resource.go` : `src/admin/resources/${owner.snake}/mod.rs`;
  const flat = go ? `admin/${owner.snake}.go` : `src/admin/${owner.snake}.rs`;
  return there(cwd, [folder, flat])[0];
}

/**
 * The resources of the project, in folders and in one file: what --resource takes for it (its key, or the name of
 * its folder or file when the key doesn't lead there), its key and title, its server file and its source.
 */
export function findResources(cwd, lang) {
  const go = lang === 'go';
  const key = go ? /\blarakit\.For\[[^\]]+\]\(\s*"([^"]+)"\s*,\s*"([^"]*)"/ : /\bResource::new\s*\(\s*"([^"]+)"\s*,\s*"([^"]*)"/;
  const list = (dir) => {
    try {
      return readdirSync(join(cwd, dir), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return [];
    }
  };
  const found = [];
  const add = (file, name) => {
    const source = readFileSync(join(cwd, file), 'utf8');
    const [, k, title] = key.exec(source) ?? [];
    const value = k && resourceFile(cwd, lang, k) === file ? k : name;
    if (resourceFile(cwd, lang, value) !== file || found.some((r) => r.value === value)) return;
    found.push({ value, key: k ?? value, title: title || normalizeName(value).title, file, source });
  };
  const base = go ? 'admin/resources' : 'src/admin/resources';
  for (const entry of list(base)) {
    const file = `${base}/${entry.name}/${go ? 'resource.go' : 'mod.rs'}`;
    if (entry.isDirectory() && /^[A-Za-z]\w*$/.test(entry.name) && existsSync(join(cwd, file))) add(file, entry.name);
  }
  const flatDir = go ? 'admin' : 'src/admin';
  for (const entry of list(flatDir)) {
    const match = entry.isFile() && new RegExp(`^([A-Za-z]\\w*)\\.${go ? 'go' : 'rs'}$`).exec(entry.name);
    if (!match || match[1] === 'admin' || entry.name.endsWith('_test.go')) continue;
    const file = `${flatDir}/${entry.name}`;
    if (flatResource(readFileSync(join(cwd, file), 'utf8'), lang)) add(file, match[1]);
  }
  return found;
}

/**
 * What draws each of a resource's own pages now, by its type: the component's name, or true for a page file that
 * names none; and whether the resource is viewable. For the questions of make page.
 */
export function resourcePages(cwd, lang, resource) {
  const go = lang === 'go';
  const pages = {};
  const folder = !resource.file.startsWith(go ? 'admin/resources/' : 'src/admin/resources/') ? undefined : dirname(resource.file);
  for (const type of RESOURCE_PAGES) {
    if (folder) {
      const page = join(cwd, folder, 'pages', `${type}.${go ? 'go' : 'rs'}`);
      if (!existsSync(page)) continue;
      const named = new RegExp(go ? `\\b${capital(type)}Page\\[[^\\]]*\\]\\(\\s*"([^"]*)"` : `\\bResourcePage::${type}\\s*\\(\\s*"([^"]*)"`).exec(readFileSync(page, 'utf8'));
      pages[type] = named?.[1] ?? true;
    } else {
      const named = new RegExp(go ? `PageComponent\\(\\s*"${type}"\\s*,\\s*"([^"]*)"` : `\\.page_component\\(\\s*"${type}"\\s*,\\s*"([^"]*)"`).exec(resource.source);
      if (named) pages[type] = named[1];
    }
  }
  const viewable = (go ? /\.\s*Viewable\s*\(\s*\)/ : /\.\s*viewable\s*\(\s*\)/).test(blank(resource.source));
  return { pages, viewable };
}

/**
 * Makes a resource in a folder of its own, admin/resources/<name>/ (Go) or src/admin/resources/<name>/ (Rust), with its
 * table and its form in files of their own, written from the fields of its model (see model.js), and lists it in admin/discovered.go or src/admin/discovered.rs, which the panel names
 * (see discover.js). A resource made before, in one file (admin/<name>.go or src/admin/<name>.rs), stays where it is:
 * it is only registered in the panel that larakit install made, as before.
 */
function makeResource(cwd, names, lang, { force, dryRun, model }) {
  const go = lang === 'go';
  const where = go ? 'admin/admin.go' : 'src/admin.rs';
  const panelPath = join(cwd, where);
  const panel = existsSync(panelPath) ? readFileSync(panelPath, 'utf8') : undefined;
  const save = (text) => {
    writeFileSync(panelPath, text);
    if (go) spawnSync('gofmt', ['-w', panelPath]);
  };

  // A resource of the flat layout that came before: one file in admin/ or src/admin/.
  const flat = go ? `admin/${names.snake}.go` : `src/admin/${names.snake}.rs`;
  const flatSource = existsSync(join(cwd, flat)) ? readFileSync(join(cwd, flat), 'utf8') : '';
  if (flatResource(flatSource, lang)) {
    const folder = go ? `admin/resources/${goPackage(names)}/` : `src/admin/resources/${names.snake}/`;
    if (force) {
      throw new Error(`${flat} is the ${names.title} resource already, in one file. To make ${folder} instead, delete ${flat} and its registration in ${where} first.`);
    }
    const registered = panel === undefined ? undefined : go ? registerGo(panel, 'resource', names.pascal) : registerRust(panel, names.snake, 'resource');
    if (registered !== undefined && (go || /^pub\s+fn\s+resource\s*\(/m.test(flatSource))) {
      if (registered === panel) return `Already registered ${flat} in ${where}.`;
      if (dryRun) return `Would register existing ${flat} in ${where}.`;
      save(registered);
      return `Registered existing ${flat} in ${where}.`;
    }
    throw new Error(`${flat} is the ${names.title} resource already. Register it in ${where} yourself.`);
  }

  const pkg = go ? goPackage(names) : names.snake;
  const problem = resourceNameProblem(names, lang, panel);
  if (problem) throw new Error(problem);
  const dir = go ? `admin/resources/${pkg}` : `src/admin/resources/${pkg}`;
  const main = `${dir}/${go ? 'resource.go' : 'mod.rs'}`;

  // A resource that is there already is only listed, when it is one.
  if (existsSync(join(cwd, main)) && !force && new RegExp(go ? '^func\\s+Resource\\s*\\(' : '^pub\\s+fn\\s+resource\\s*\\(', 'm').test(readFileSync(join(cwd, main), 'utf8'))) {
    return `${main} is there already.\n${syncDiscovered(cwd, lang, { dryRun })}`;
  }

  // The table and the form, from the model's fields.
  const plan = resourcePlan(cwd, names, lang, model);
  const templates = go ? goModelResource(names, goModule(cwd), pkg, plan) : rustModelResource(names, plan);
  const others = Object.keys(templates).slice(1).map((f) => `${dir}/${f}`);
  if (existsSync(join(cwd, main)) && !force) {
    throw askable(`${main} already exists (pass --force to overwrite).`, { ask: 'overwrite', files: there(cwd, [main, ...others, `${dir}/${go ? 'form.go' : 'form.rs'}`]) });
  }
  const blocked = others.find((f) => existsSync(join(cwd, f)));
  if (blocked && !force) throw askable(`${blocked} already exists (pass --force to overwrite).`, { ask: 'overwrite', files: there(cwd, others) });
  // A form written before that the new resource has none of would no longer fit it: --force removes it.
  const formFile = go ? 'form.go' : 'form.rs';
  const stale = !templates[formFile] && existsSync(join(cwd, dir, formFile)) ? `${dir}/${formFile}` : undefined;

  const files = [`${main} (${lang} resource "${names.kebab}" for ${plan.model.name})`, ...others];
  const note = plan.note ? `\n${plan.note}` : '';
  const removed = stale ? ` Removed ${stale}, which it has no form for.` : '';
  if (dryRun) return `Would create ${listed(files)}.${removed.replace(' Removed', ' Would remove')}${note}\n${syncDiscovered(cwd, lang, { dryRun })}`;
  if (stale) rmSync(join(cwd, stale));
  for (const [file, content] of Object.entries(templates)) write(cwd, `${dir}/${file}`, content);
  const written = Object.keys(templates).map((file) => join(cwd, dir, file));
  if (go) spawnSync('gofmt', ['-w', ...written]);
  else spawnSync('rustfmt', ['--edition', rustEdition(cwd), ...written]);
  return `Created ${listed(files)}.${removed}${note}\n${syncDiscovered(cwd, lang, { dryRun })}`;
}

/**
 * Scaffolds a Go or Rust admin resource, page, or widget, and writes the list of what the panel's folders have again
 * (see discover.js), so that the panel has it with no line added to it.
 * A resource gets a folder of its own, admin/resources/<name>/ or src/admin/resources/<name>/ (see makeResource).
 * A page goes in admin/pages or src/admin/pages, a widget in admin/widgets or src/admin/widgets. Both are drawn by the application's own Inertia component, which it writes too, under
 * resources/js/larakit/components/pages or widgets; `stats` keeps a widget that Larakit draws, with no component.
 * `dryRun` writes nothing and says what it would write.
 */
export function make(cwd, kind, rawName, { lang, force, stats, dryRun, resource, type, model } = {}) {
  if (model !== undefined && kind !== 'resource') throw new Error('--model is for make resource.');
  if (resource !== undefined || type !== undefined) {
    if (kind !== 'page') throw new Error('--resource and --type are for make page.');
    return makeResourcePage(cwd, rawName, { lang, force, dryRun, resource, type });
  }
  if (!KINDS.includes(kind)) {
    throw new Error(kind === undefined ? missing('make', 'one of resource, page, widget or user') : unknown('make', undefined, kind));
  }
  if (!rawName) {
    throw new Error(missing(`make ${kind}`, `a name, such as larakit make ${kind} Post`));
  }
  if (stats && kind !== 'widget') throw new Error('--stats is for make widget.');
  const names = normalizeName(rawName);
  const resolvedLang = detectLang(cwd, lang);
  if (kind === 'resource') return makeResource(cwd, names, resolvedLang, { force, dryRun, model });
  const go = resolvedLang === 'go';
  const problem = folderNameProblem(names, kind, resolvedLang);
  if (problem) throw new Error(problem);
  // A page goes in admin/pages or src/admin/pages, a widget in admin/widgets or src/admin/widgets.
  const display = go ? `admin/${kind}s/${names.snake}.go` : `src/admin/${kind}s/${names.snake}.rs`;
  const fullPath = join(cwd, display);
  const drawn = kind === 'page' || (kind === 'widget' && !stats);
  const viewRel = drawn ? `resources/js/larakit/components/${kind}s/${names.pascal}.tsx` : undefined;

  if (existsSync(fullPath) && !force) {
    const fn = go ? `^func\\s+${names.pascal}\\s*\\(` : `^pub\\s+fn\\s+${kind}\\s*\\(`;
    if (new RegExp(fn, 'm').test(readFileSync(fullPath, 'utf8'))) return `${display} is there already.\n${syncDiscovered(cwd, resolvedLang, { dryRun })}`;
    throw askable(`${display} already exists (pass --force to overwrite).`, { ask: 'overwrite', files: there(cwd, [display, viewRel]) });
  }
  if (viewRel && existsSync(join(cwd, viewRel)) && !force) {
    throw askable(`${viewRel} already exists (pass --force to overwrite).`, { ask: 'overwrite', files: [viewRel] });
  }

  const content = go ? goTemplate(kind, names, goModule(cwd), stats) : rustTemplate(kind, names, stats);
  const done = [`${display} (${resolvedLang} ${kind} "${names.kebab}")`, ...(viewRel ? [viewRel] : [])];
  if (dryRun) return `Would create ${done.join(' and ')}.\n${syncDiscovered(cwd, resolvedLang, { dryRun })}`;

  write(cwd, display, content);
  if (go) spawnSync('gofmt', ['-w', fullPath]);
  if (viewRel) write(cwd, viewRel, componentTemplate(kind, names, resolvedLang));
  return `Created ${done.join(' and ')}.\n${syncDiscovered(cwd, resolvedLang, { dryRun })}`;
}

/** Why a page or a widget can't have its name in its folder, or undefined when it can. */
function folderNameProblem(names, kind, lang) {
  if (lang === 'go' && /_test$|_(?:aix|android|darwin|dragonfly|freebsd|illumos|ios|js|linux|netbsd|openbsd|plan9|solaris|wasip1|windows|386|amd64|arm|arm64|loong64|mips|mips64|mips64le|mipsle|ppc64|ppc64le|riscv64|s390x|wasm)$/.test(names.snake)) {
    return `${names.pascal} can't be a Go ${kind}: Go reads its file, admin/${kind}s/${names.snake}.go, as a file only for tests or for one system. Pick another name, such as larakit make ${kind} ${names.pascal}View.`;
  }
  if (lang === 'rust' && (RUST_RESERVED.has(names.snake) || names.snake === 'mod')) {
    return `${names.pascal} can't be a Rust ${kind}: its module would be named ${names.snake}, a Rust keyword. Pick another name, such as larakit make ${kind} ${names.pascal}View.`;
  }
  return undefined;
}

export const RESOURCE_PAGES = ['list', 'create', 'edit', 'view'];

/** The component of one of a resource's own pages: it gets Larakit's page as Default and wraps it. */
function resourcePageTemplate(type, names, resource, server) {
  const { pascal, title } = names;
  if (type === 'list') {
    return `import type { ResourcePageProps } from '@larakit/react';

/** The ${resource.title} list, named in ${server}. Default is Larakit's list, with its table, search and filters. */
export default function ${pascal}({ table, Default }: ResourcePageProps) {
  return (
    <div className="space-y-4">
      <p data-test="total" className="muted text-sm">{table.total} records</p>
      <Default />
    </div>
  );
}
`;
  }
  const what = { create: 'the form that makes a record', edit: "a record's form", view: "a record's view" }[type];
  return `import type { ResourcePageProps } from '@larakit/react';

/**
 * The ${title} page of ${resource.title}, named in ${server}. Default is Larakit's page, ${what}, which saves,
 * checks and allows as always; run(action, id) runs one of the resource's actions.
 */
export default function ${pascal}({ id, Default }: ResourcePageProps) {
  return (
    <div className="space-y-4">
      <p data-test="record" className="muted text-sm">{id === null ? 'A new record' : \`Record \${id}\`}</p>
      <Default />
    </div>
  );
}
`;
}

/** Where the resource's constructor call ends in its server file, so that the page component goes right after it. */
function constructorEnd(source, lang) {
  const code = source.replace(/"(?:\\[\s\S]|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\r\n]/g, ' '));
  const call = (lang === 'go' ? /\blarakit\.For\[[^\]]+\]\(/ : /\bResource::new\s*\(/).exec(code);
  if (!call) return -1;
  let end = call.index + call[0].length, depth = 1;
  while (end < code.length && depth) {
    if (code[end] === '(') depth++;
    if (code[end] === ')') depth--;
    end++;
  }
  return depth ? -1 : end;
}

/**
 * Writes the component of one of a resource's own pages, resources/js/larakit/components/<resource>/<Name>.tsx, and the
 * page's server file in the resource's folder, admin/resources/<resource>/pages/<type>.go or
 * src/admin/resources/<resource>/pages/<type>.rs, which the resource lists in its Pages or .pages. A resource made in
 * one file before gets the component named in it with PageComponent (Go) or .page_component (Rust).
 */
export function makeResourcePage(cwd, rawName, { lang, force, dryRun, resource, type } = {}) {
  if (!rawName) throw new Error('Specify a name (such as "larakit make page Edit --resource orders --type edit").');
  if (!resource) throw new Error('Name the resource with --resource, such as --resource orders.');
  if (!RESOURCE_PAGES.includes(type)) throw new Error(`Name the page with --type ${RESOURCE_PAGES.join('|')}.`);
  const names = normalizeName(rawName), owner = normalizeName(resource);
  const resolvedLang = detectLang(cwd, lang);
  const folder = resolvedLang === 'go' ? `admin/resources/${goPackage(owner)}/resource.go` : `src/admin/resources/${owner.snake}/mod.rs`;
  if (existsSync(join(cwd, folder))) return makeFolderResourcePage(cwd, names, owner, resolvedLang, { force, dryRun, type });
  // A resource made in one file, before resources had folders, gets the component named with PageComponent or
  // .page_component, as it did then.
  const server = resolvedLang === 'go' ? `admin/${owner.snake}.go` : `src/admin/${owner.snake}.rs`;
  const component = `${owner.snake}/${names.pascal}`;
  const viewRel = `resources/js/larakit/components/${component}.tsx`;
  const call = resolvedLang === 'go' ? `PageComponent(${JSON.stringify(type)}, ${JSON.stringify(component)})` : `.page_component(${JSON.stringify(type)}, ${JSON.stringify(component)})`;
  if (!existsSync(join(cwd, server))) {
    throw new Error(`${folder} is missing. Make the resource first (larakit make resource ${owner.pascal}).`);
  }
  // A component that is already there is kept, and rerunning only names it in the resource; --force writes it again.
  const kept = existsSync(join(cwd, viewRel)) && !force;
  const source = readFileSync(join(cwd, server), 'utf8');
  const named = new RegExp(resolvedLang === 'go' ? `PageComponent\\(\\s*"${type}"\\s*,\\s*"([^"]*)"\\s*\\)` : `\\.page_component\\(\\s*"${type}"\\s*,\\s*"([^"]*)"\\s*,?\\s*\\)`);
  const has = named.exec(source);
  let wired = source, said;
  if (has && has[1] === component) {
    if (kept) return `${viewRel} is there and ${server} already names it.`;
    said = `${server} already names it.`;
  }
  else if (has && !force) {
    throw askable(`${server} already draws its ${type} page with ${has[1]} (pass --force to name ${component} instead).`,
      { ask: 'replace', file: server, by: has[1], component, files: there(cwd, [viewRel]) });
  }
  else if (has) {
    wired = source.slice(0, has.index) + call + source.slice(has.index + has[0].length);
    said = `Named it in ${server}, instead of ${has[1]}.`;
  } else {
    const end = constructorEnd(source, resolvedLang);
    if (end < 0) {
      if (kept) throw askable(`${viewRel} already exists (pass --force to overwrite). Add ${resolvedLang === 'go' ? '.' : ''}${call} to the resource in ${server}.`, { ask: 'overwrite', files: [viewRel] });
      return `${dryRun ? 'Would create' : 'Created'} ${viewRel}.\nNext: add ${resolvedLang === 'go' ? '.' : ''}${call} to the resource in ${server}.`
        + (dryRun ? '' : write(cwd, viewRel, resourcePageTemplate(type, names, owner, server)));
    }
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    wired = source.slice(0, end) + (resolvedLang === 'go' ? `.${newline}\t\t${call}` : `${newline}        ${call}`) + source.slice(end);
    said = `Named it in ${server}.`;
  }
  if (dryRun) return `${kept ? `Would keep ${viewRel}` : `Would create ${viewRel}`}.\n${said.replace(/^Named/, 'Would name')}`;
  if (!kept) write(cwd, viewRel, resourcePageTemplate(type, names, owner, server));
  if (wired !== source) {
    writeFileSync(join(cwd, server), wired);
    if (resolvedLang === 'go') spawnSync('gofmt', ['-w', join(cwd, server)]);
  }
  return `${kept ? `Kept ${viewRel}` : `Created ${viewRel}`} (the ${type} page of ${owner.kebab}).\n${said}`;
}

const capital = (word) => word[0].toUpperCase() + word.slice(1);

function goPageTemplate(type, model, modelImport, component, names, resource) {
  const Type = capital(type);
  return `package pages

import (
\t"context"
\t"time"

\t"${modelImport}"

\tlarakit "github.com/larakitdev/larakit-go"
)

// ${Type} is the ${type} page of ${resource.title}. resources/js/larakit/components/${component}.tsx draws it, around
// Larakit's own page, with what Load answers as data.
func ${Type}() *larakit.ResourcePage[${model}] {
\treturn larakit.${Type}Page[${model}](${JSON.stringify(component)}).
\t\tLoad(func(ctx context.Context, ${type === 'edit' || type === 'view' ? 'record' : '_'} *${model}) (map[string]any, error) {
\t\t\treturn map[string]any{"loadedAt": time.Now().Unix()}, nil
\t\t})
}
`;
}

function rustPageTemplate(type, model, modelUse, component, resource) {
  const record = type === 'edit' || type === 'view';
  return `use larakit::ResourcePage;
use serde_json::json;

use ${modelUse};

/// The ${type} page of ${resource.title}. resources/js/larakit/components/${component}.tsx draws it, around
/// Larakit's own page, with what load answers as data.
pub fn page() -> ResourcePage<${model}> {
    ResourcePage::${type}(${JSON.stringify(component)})
        .load(${record ? `|_record: ${model}| async move` : '|| async'} { Ok(json!({ "loadedAt": now() })) })
}

fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs())
}
`;
}

/**
 * One of a resource's own pages in the folder layout: the page's server file in the resource's pages folder, with what
 * it loads, its component, and the page on the resource's Pages (Go) or .pages (Rust).
 */
function makeFolderResourcePage(cwd, names, owner, lang, { force, dryRun, type }) {
  const go = lang === 'go';
  const dir = go ? `admin/resources/${goPackage(owner)}` : `src/admin/resources/${owner.snake}`;
  const server = go ? `${dir}/resource.go` : `${dir}/mod.rs`;
  const source = readFileSync(join(cwd, server), 'utf8');
  const component = `${owner.snake}/${names.pascal}`;
  const viewRel = `resources/js/larakit/components/${component}.tsx`;
  const pageRel = go ? `${dir}/pages/${type}.go` : `${dir}/pages/${type}.rs`;
  const item = go ? `pages.${capital(type)}()` : `pages::${type}::page()`;

  // The model, from the resource's constructor, and where it comes from.
  let model, modelFrom;
  if (go) {
    model = /\blarakit\.For\[\s*([\w.]+)\s*\]/.exec(source)?.[1];
    const qualifier = model?.includes('.') ? model.split('.')[0] : undefined;
    modelFrom = qualifier && goImports(source).find((i) => i.name === qualifier)?.path;
    if (!modelFrom) throw new Error(`Can't tell the model of ${server}: it has no larakit.For[models.X](...). Write ${pageRel} yourself.`);
  } else {
    model = /->\s*(?:larakit::)?Resource\s*<\s*(\w+)\s*>/.exec(source)?.[1];
    if (!model) throw new Error(`Can't tell the model of ${server}: it has no fn resource() -> Resource<X>. Write ${pageRel} yourself.`);
    modelFrom = new RegExp(`^\\s*use\\s+((?:crate|super)(?:::\\w+)*::${model})\\s*;`, 'm').exec(source)?.[1] ?? `crate::models::${model}`;
    if (modelFrom.startsWith('super::')) modelFrom = `crate::models::${model}`;
  }
  const content = go
    ? goPageTemplate(type, model, modelFrom, component, names, owner)
    : rustPageTemplate(type, model, modelFrom, component, owner);

  const said = [];
  // The page's server file: written when it is missing, kept when it names this component, and named this component
  // instead of another with --force.
  let state = 'create', pageWrite = content;
  if (existsSync(join(cwd, pageRel))) {
    const page = readFileSync(join(cwd, pageRel), 'utf8');
    const named = new RegExp(go ? `\\b${capital(type)}Page\\[[^\\]]*\\]\\(\\s*"([^"]*)"` : `\\bResourcePage::${type}\\s*\\(\\s*"([^"]*)"`).exec(page);
    if (named && named[1] === component) state = 'keep';
    else if (named && !force) {
      throw askable(`${pageRel} already draws its ${type} page with ${named[1]} (pass --force to name ${component} instead).`,
        { ask: 'replace', file: pageRel, by: named[1], component, files: there(cwd, [viewRel]) });
    }
    else if (named) {
      const at = named.index + named[0].length - named[1].length - 2;
      pageWrite = (page.slice(0, at) + JSON.stringify(component) + page.slice(at + named[1].length + 2))
        .replaceAll(`components/${named[1]}.tsx`, `components/${component}.tsx`);
      state = 'rename';
      said.push(`Named ${component} in ${pageRel}, instead of ${named[1]}.`);
    } else if (!force) throw askable(`${pageRel} already exists (pass --force to overwrite).`, { ask: 'overwrite', files: there(cwd, [pageRel, viewRel]) });
  }

  // Rust: the pages folder's mod.rs lists the page.
  const pagesMod = `${dir}/pages/mod.rs`;
  const pagesModSource = go ? undefined : existsSync(join(cwd, pagesMod)) ? readFileSync(join(cwd, pagesMod), 'utf8') : '';
  const pagesModNext = go ? undefined : addRustMod(pagesModSource, type, true);

  // The resource: the pages package or module, and the page on its Pages.
  let wired = source;
  if (!new RegExp(go ? `\\bpages\\.${capital(type)}\\(\\)` : `\\bpages\\s*::\\s*${type}\\s*::\\s*page\\s*\\(\\s*\\)`).test(blank(source))) {
    const code = blank(source);
    const list = (go ? /\.\s*Pages\s*\(/ : /\.\s*pages\s*\(\s*(?:vec!\s*)?\[/).exec(code);
    if (list) {
      wired = appendTo(source, list.index + list[0].length, go ? '(' : '[', go ? ')' : ']', item);
    } else {
      const end = constructorEnd(source, lang);
      if (end >= 0) {
        const newline = source.includes('\r\n') ? '\r\n' : '\n';
        wired = source.slice(0, end) + (go ? `.${newline}\t\tPages(${item})` : `${newline}        .pages([${item}])`) + source.slice(end);
      } else wired = undefined;
    }
    if (wired !== undefined) wired = go ? addGoImport(wired, `${goModule(cwd)}/${dir}/pages`, goModule(cwd)) : addRustMod(wired, 'pages');
  }
  // A view page needs the resource to be viewable, which needs a form or an infolist: say so when it isn't.
  const notViewable = type === 'view' && !(go ? /\.\s*Viewable\s*\(\s*\)/ : /\.\s*viewable\s*\(\s*\)/).test(blank(wired ?? source));

  const kept = existsSync(join(cwd, viewRel)) && !force;
  const created = [...(state === 'create' ? [pageRel] : []), ...(kept ? [] : [viewRel])];
  const keptFiles = [...(state === 'keep' ? [pageRel] : []), ...(kept ? [viewRel] : [])];
  const tell = (would) => {
    const lines = [];
    if (created.length) lines.push(`${would ? 'Would create' : 'Created'} ${listed(created)} (the ${type} page of ${owner.kebab}).`);
    if (keptFiles.length) lines.push(`${would ? 'Would keep' : 'Kept'} ${listed(keptFiles)}.`);
    for (const s of said) lines.push(would ? s.replace(/^Named/, 'Would name') : s);
    if (wired === undefined) lines.push(`Next: add ${go ? '.' : ''}${go ? `Pages(${item})` : `.pages([${item}])`} to the resource in ${server}${go ? `, and import "${goModule(cwd)}/${dir}/pages"` : ', and `mod pages;`'}.`);
    else if (wired === source) lines.push(`${server} already has ${item}.`);
    else lines.push(`${would ? 'Would add' : 'Added'} ${item} to ${server}.`);
    if (notViewable) lines.push(`Next: make the resource viewable (${go ? 'Viewable()' : '.viewable()'}), with a form or an infolist. A view page needs it.`);
    return lines.join('\n');
  };
  if (dryRun) return tell(true);
  if (state !== 'keep') {
    write(cwd, pageRel, pageWrite);
    if (go) spawnSync('gofmt', ['-w', join(cwd, pageRel)]);
  }
  if (!go && pagesModNext !== pagesModSource) write(cwd, pagesMod, pagesModNext);
  if (!kept) write(cwd, viewRel, resourcePageTemplate(type, names, owner, pageRel));
  if (wired !== undefined && wired !== source) {
    writeFileSync(join(cwd, server), wired);
    if (go) spawnSync('gofmt', ['-w', join(cwd, server)]);
  }
  return tell(false);
}

function write(cwd, rel, content) {
  mkdirSync(dirname(join(cwd, rel)), { recursive: true });
  writeFileSync(join(cwd, rel), content);
  return '';
}
