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

function goTemplate(kind, names, module) {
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
\tlarakit "github.com/larakitdev/larakit-go"
)

// ${pascal} defines the ${title} admin page.
func ${pascal}() *larakit.Page {
\treturn larakit.NewPage(${JSON.stringify(kebab)}, ${JSON.stringify(title)}).
\t\tIcon("file").
\t\tDescription(${JSON.stringify(`${title} overview.`)})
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

function rustTemplate(kind, names) {
  const { pascal, kebab, title } = names;
  if (kind === 'resource') {
    return `use larakit::{Resource, text};

use crate::models::${pascal};

/// Defines the ${title} admin resource.
pub fn resource() -> Resource<${pascal}> {
    Resource::new(${JSON.stringify(kebab)}, ${JSON.stringify(title)}, || ${pascal}::query())
        .icon("file")
        .columns([
            text("id", "ID", |r| r.id).sortable(),
        ])
}
`;
  }
  if (kind === 'page') {
    return `use larakit::Page;

/// Defines the ${title} admin page.
pub fn page() -> Page {
    Page::new(${JSON.stringify(kebab)}, ${JSON.stringify(title)})
        .icon("file")
        .description(${JSON.stringify(`${title} overview.`)})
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

function registrationHint(lang, kind, names) {
  if (lang === 'go') {
    const field = kind === 'resource' ? 'Screens' : kind === 'page' ? 'Pages' : 'Dashboard';
    return `Next: register ${names.pascal}() in admin/admin.go (${field}):\n  ${names.pascal}()`;
  }
  const method = kind === 'resource' ? 'screen' : kind === 'page' ? 'page' : 'widget';
  const fn = kind;
  return `Next: add \`mod ${names.snake};\` and register it in src/admin.rs:\n  .${method}(${names.snake}::${fn}())`;
}

// Only edit the direct panel builder used by the Rust installer. Preserve custom bootstraps.
function registerRustPage(source, name) {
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
  const registration = new RegExp(`\\.page\\s*\\(\\s*(?:self::|crate::admin::)?${name}\\s*::\\s*page\\s*\\(\\s*\\)\\s*,?\\s*\\)`);
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  if (!registration.test(code)) {
    source = source.slice(0, end) + newline + `        .page(${name}::page())` + source.slice(end);
  }
  if (!declaration) {
    // Keep any module documentation and inner attributes at the top of the file.
    const header = /^(?:(?:[ \t]*\/\/(?!\/)[^\r\n]*|[ \t]*#!\[[^\r\n]*\]|[ \t]*)\r?\n)*/.exec(source)[0];
    source = header + `mod ${name};` + newline + newline + source.slice(header.length);
  }
  return source;
}

/** admin/admin.go with a Go resource or page in the panel, or undefined when larakit install didn't make it. */
function registerGo(source, kind, pascal) {
  if (kind === 'widget' || !source.includes('Created by larakit install.')) return undefined;
  const [field, type] = kind === 'resource' ? ['Screens', '[]larakit.Screen'] : ['Pages', '[]*larakit.Page'];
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

/** Scaffolds a Go or Rust admin resource, page, or widget starter file. */
export function make(cwd, kind, rawName, { lang, force } = {}) {
  if (!KINDS.includes(kind)) {
    throw new Error(`Unknown make target "${kind}". Use resource, page, or widget.`);
  }
  if (!rawName) {
    throw new Error(`Specify a name (such as "larakit make ${kind} Post").`);
  }
  const names = normalizeName(rawName);
  const resolvedLang = detectLang(cwd, lang);
  const relPath = resolvedLang === 'go' ? join('admin', `${names.snake}.go`) : join('src', 'admin', `${names.snake}.rs`);
  const fullPath = join(cwd, relPath);

  const display = (relative(cwd, fullPath) || relPath).replaceAll('\\', '/');
  const panelPath = join(cwd, resolvedLang === 'go' ? 'admin/admin.go' : 'src/admin.rs');
  const panel = (resolvedLang === 'go' || kind === 'page') && existsSync(panelPath) ? readFileSync(panelPath, 'utf8') : undefined;
  const registered = panel === undefined ? undefined
    : resolvedLang === 'go' ? registerGo(panel, kind, names.pascal) : registerRustPage(panel, names.snake);
  const where = resolvedLang === 'go' ? 'admin/admin.go' : 'src/admin.rs';

  if (existsSync(fullPath) && !force) {
    if (registered !== undefined && (resolvedLang === 'go' || /^pub\s+fn\s+page\s*\(/m.test(readFileSync(fullPath, 'utf8')))) {
      if (registered === panel) return `Already registered ${display} in ${where}.`;
      writeFileSync(panelPath, registered);
      if (resolvedLang === 'go') spawnSync('gofmt', ['-w', panelPath]);
      return `Registered existing ${display} in ${where}.`;
    }
    throw new Error(`${display} already exists (pass --force to overwrite).`);
  }

  const content = resolvedLang === 'go'
    ? goTemplate(kind, names, goModule(cwd))
    : rustTemplate(kind, names);

  mkdirSync(dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, content);

  if (registered !== undefined && registered !== panel) {
    writeFileSync(panelPath, registered);
    if (resolvedLang === 'go') spawnSync('gofmt', ['-w', panelPath]);
  }

  return `Created ${display} (${resolvedLang} ${kind} "${names.kebab}").\n${registered === undefined ? registrationHint(resolvedLang, kind, names) : `Registered in ${where}.`}`;
}
