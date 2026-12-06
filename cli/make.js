import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const KINDS = ['resource', 'page', 'widget'];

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
  if (found.length > 1) throw new Error('This project is both Go and Rust. Specify --lang go or --lang rust.');
  throw new Error('Could not detect a Laravel Go (go.mod) or Rust (Cargo.toml) project. Pass --lang go or --lang rust.');
}

function goModule(cwd) {
  const path = join(cwd, 'go.mod');
  if (!existsSync(path)) return 'app';
  return readFileSync(path, 'utf8').match(/^module\s+(\S+)/m)?.[1] ?? 'app';
}

function goTemplate(kind, names, module, stats) {
  const { pascal, kebab, title } = names;
  if (kind === 'resource') {
    return `package admin

import (
\t"${module}/models"
\tlarakit "github.com/larakitdev/larakit-go"
)

// ${pascal} defines the ${title} admin resource.
func ${pascal}() *larakit.Resource[models.${pascal}] {
\treturn larakit.For[models.${pascal}](${JSON.stringify(kebab)}, ${JSON.stringify(title)}).
\t\tIcon("file").
\t\tColumns(
\t\t\tlarakit.Text("id", "ID").Sortable(),
\t\t\tlarakit.Text("name", "Name").Sortable().Searchable(),
\t\t).
\t\tDefaultSort("-id")
}
`;
  }
  if (kind === 'page') {
    return `package admin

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
    return `package admin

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
  return `package admin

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
  if (kind === 'resource') {
    return `use larakit::{Resource, text};

use crate::models::${pascal};

/// Defines the ${title} admin resource.
pub fn resource() -> Resource<${pascal}> {
    Resource::new(${JSON.stringify(kebab)}, ${JSON.stringify(title)}, || ${pascal}::query())
        .icon("file")
        .columns([
            text("id", "ID", |r: &${pascal}| r.id).sortable(${pascal}::id),
        ])
}
`;
  }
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
  const server = lang === 'go' ? `admin/${snake}.go` : `src/admin/${snake}.rs`;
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

function registrationHint(lang, kind, names) {
  if (lang === 'go') {
    const field = kind === 'resource' ? 'Screens' : kind === 'page' ? 'Pages' : 'Dashboard';
    return `Next: register ${names.pascal}() in admin/admin.go (${field}):\n  ${names.pascal}()`;
  }
  if (kind === 'widget') {
    return `Next: add \`mod ${names.snake};\` and put it on the dashboard in src/admin.rs:\n  .dashboard([${names.snake}::widget()])`;
  }
  const method = kind === 'resource' ? 'screen' : 'page';
  return `Next: add \`mod ${names.snake};\` and register it in src/admin.rs:\n  .${method}(${names.snake}::${kind}())`;
}

// Only edit the direct panel builder used by the Rust installer. Preserve custom bootstraps. A page goes in with
// .page(name::page()), a widget on the dashboard's list, .dashboard([..., name::widget()]).
function registerRust(source, name, kind = 'page') {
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
    const registration = new RegExp(`\\.page\\s*\\(\\s*(?:self::|crate::admin::)?${name}\\s*::\\s*page\\s*\\(\\s*\\)\\s*,?\\s*\\)`);
    if (!registration.test(code)) {
      source = source.slice(0, end) + newline + `        .page(${name}::page())` + source.slice(end);
    }
  }
  if (!declaration) {
    // Keep any module documentation and inner attributes at the top of the file.
    const header = /^(?:(?:[ \t]*\/\/(?!\/)[^\r\n]*|[ \t]*#!\[[^\r\n]*\]|[ \t]*)\r?\n)*/.exec(source)[0];
    source = header + `mod ${name};` + newline + newline + source.slice(header.length);
  }
  return source;
}

/** admin/admin.go with a Go resource, page or widget in the panel, or undefined when larakit install didn't make it. */
function registerGo(source, kind, pascal) {
  if (!source.includes('Created by larakit install.')) return undefined;
  const [field, type] = kind === 'resource' ? ['Screens', '[]larakit.Screen'] : kind === 'page' ? ['Pages', '[]*larakit.Page'] : ['Dashboard', '[]*larakit.Widget'];
  if (new RegExp(`\\b${pascal}\\(\\)`).test(source)) return source;
  const list = source.match(new RegExp(`${field}:\\s*${type.replace(/[[\]*.]/g, '\\$&')}\\{`));
  if (list) {
    const at = list.index + list[0].length, close = source.indexOf('}', at);
    const inside = source.slice(at, close).replace(/[\s,]*$/, '');
    return source.slice(0, at) + (inside.trim() ? inside + ', ' : '') + `${pascal}()` + source.slice(close);
  }
  const marker = source.match(/^([ \t]*)\/\/ larakit:roles$/m);
  if (!marker) return undefined;
  return source.slice(0, marker.index) + `${marker[1]}${field}: ${type}{${pascal}()},\n` + source.slice(marker.index);
}

/**
 * Scaffolds a Go or Rust admin resource, page, or widget, and registers it in the panel that larakit install made.
 * A page and a widget are drawn by the application's own Inertia component, which it writes too, under
 * resources/js/larakit/components/pages or widgets; `stats` keeps a widget that Larakit draws, with no component.
 * `dryRun` writes nothing and says what it would write.
 */
export function make(cwd, kind, rawName, { lang, force, stats, dryRun, resource, type } = {}) {
  if (resource !== undefined || type !== undefined) {
    if (kind !== 'page') throw new Error('--resource and --type are for make page.');
    return makeResourcePage(cwd, rawName, { lang, force, dryRun, resource, type });
  }
  if (!KINDS.includes(kind)) {
    throw new Error(`Unknown make target "${kind}". Use resource, page, or widget.`);
  }
  if (!rawName) {
    throw new Error(`Specify a name (such as "larakit make ${kind} Post").`);
  }
  if (stats && kind !== 'widget') throw new Error('--stats is for make widget.');
  const names = normalizeName(rawName);
  const resolvedLang = detectLang(cwd, lang);
  const relPath = resolvedLang === 'go' ? join('admin', `${names.snake}.go`) : join('src', 'admin', `${names.snake}.rs`);
  const fullPath = join(cwd, relPath);
  const drawn = kind === 'page' || (kind === 'widget' && !stats);
  const viewRel = drawn ? `resources/js/larakit/components/${kind}s/${names.pascal}.tsx` : undefined;

  const display = (relative(cwd, fullPath) || relPath).replaceAll('\\', '/');
  const panelPath = join(cwd, resolvedLang === 'go' ? 'admin/admin.go' : 'src/admin.rs');
  const panel = (resolvedLang === 'go' || kind !== 'resource') && existsSync(panelPath) ? readFileSync(panelPath, 'utf8') : undefined;
  const registered = panel === undefined ? undefined
    : resolvedLang === 'go' ? registerGo(panel, kind, names.pascal) : registerRust(panel, names.snake, kind);
  const where = resolvedLang === 'go' ? 'admin/admin.go' : 'src/admin.rs';
  const fn = kind === 'widget' ? 'widget' : 'page';

  if (existsSync(fullPath) && !force) {
    if (registered !== undefined && (resolvedLang === 'go' || new RegExp(`^pub\\s+fn\\s+${fn}\\s*\\(`, 'm').test(readFileSync(fullPath, 'utf8')))) {
      if (registered === panel) return `Already registered ${display} in ${where}.`;
      if (dryRun) return `Would register existing ${display} in ${where}.`;
      writeFileSync(panelPath, registered);
      if (resolvedLang === 'go') spawnSync('gofmt', ['-w', panelPath]);
      return `Registered existing ${display} in ${where}.`;
    }
    throw new Error(`${display} already exists (pass --force to overwrite).`);
  }
  if (viewRel && existsSync(join(cwd, viewRel)) && !force) {
    throw new Error(`${viewRel} already exists (pass --force to overwrite).`);
  }

  const content = resolvedLang === 'go'
    ? goTemplate(kind, names, goModule(cwd), stats)
    : rustTemplate(kind, names, stats);
  const register = registered !== undefined && registered !== panel;
  const done = [`${display} (${resolvedLang} ${kind} "${names.kebab}")`, ...(viewRel ? [viewRel] : [])];
  const next = registered === undefined ? registrationHint(resolvedLang, kind, names) : `Registered in ${where}.`;
  if (dryRun) {
    return `Would create ${done.join(' and ')}.\n${registered === undefined ? next : register ? `Would register it in ${where}.` : `Already registered in ${where}.`}`;
  }

  mkdirSync(dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, content);
  if (viewRel) {
    mkdirSync(dirname(join(cwd, viewRel)), { recursive: true });
    writeFileSync(join(cwd, viewRel), componentTemplate(kind, names, resolvedLang));
  }

  if (register) {
    writeFileSync(panelPath, registered);
    if (resolvedLang === 'go') spawnSync('gofmt', ['-w', panelPath]);
  }

  return `Created ${done.join(' and ')}.\n${next}`;
}

const RESOURCE_PAGES = ['list', 'create', 'edit', 'view'];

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
 * Writes the component of one of a resource's own pages, resources/js/larakit/components/<resource>/<Name>.tsx, and
 * names it in the resource's server file with PageComponent (Go) or .page_component (Rust).
 */
export function makeResourcePage(cwd, rawName, { lang, force, dryRun, resource, type } = {}) {
  if (!rawName) throw new Error('Specify a name (such as "larakit make page Edit --resource orders --type edit").');
  if (!resource) throw new Error('Name the resource with --resource, such as --resource orders.');
  if (!RESOURCE_PAGES.includes(type)) throw new Error(`Name the page with --type ${RESOURCE_PAGES.join('|')}.`);
  const names = normalizeName(rawName), owner = normalizeName(resource);
  const resolvedLang = detectLang(cwd, lang);
  const server = resolvedLang === 'go' ? `admin/${owner.snake}.go` : `src/admin/${owner.snake}.rs`;
  const component = `${owner.snake}/${names.pascal}`;
  const viewRel = `resources/js/larakit/components/${component}.tsx`;
  const call = resolvedLang === 'go' ? `PageComponent(${JSON.stringify(type)}, ${JSON.stringify(component)})` : `.page_component(${JSON.stringify(type)}, ${JSON.stringify(component)})`;
  if (!existsSync(join(cwd, server))) {
    throw new Error(`${server} is missing. Make the resource first (larakit make resource ${owner.pascal}), or add ${resolvedLang === 'go' ? '.' : ''}${call} to it yourself.`);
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
  else if (has && !force) throw new Error(`${server} already draws its ${type} page with ${has[1]} (pass --force to name ${component} instead).`);
  else if (has) {
    wired = source.slice(0, has.index) + call + source.slice(has.index + has[0].length);
    said = `Named it in ${server}, instead of ${has[1]}.`;
  } else {
    const end = constructorEnd(source, resolvedLang);
    if (end < 0) {
      if (kept) throw new Error(`${viewRel} already exists (pass --force to overwrite). Add ${resolvedLang === 'go' ? '.' : ''}${call} to the resource in ${server}.`);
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

function write(cwd, rel, content) {
  mkdirSync(dirname(join(cwd, rel)), { recursive: true });
  writeFileSync(join(cwd, rel), content);
  return '';
}
