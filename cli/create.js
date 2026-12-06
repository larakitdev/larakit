import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { VERSION } from './install.js';

const template = join(import.meta.dirname, 'template');
export const languages = (text) => {
  const list = text.split(',').map((s) => s.trim());
  const odd = list.find((l) => !['go', 'rust'].includes(l));
  if (odd !== undefined) throw new Error(`"${odd}" is not a language. Use go, rust or go,rust.`);
  return ['go', 'rust'].filter((l) => list.includes(l));
};

/** Creates a plugin and returns what to do next. */
export function create(id, { lang = 'go,rust', module, local }) {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) throw new Error(`"${id}" can't be an id. Use lowercase letters, digits and single dashes, and start with a letter.`);
  const langs = languages(lang);
  module ??= `example.com/larakit-${id}`;
  if (!/^[A-Za-z0-9.-]+(\/[A-Za-z0-9._~-]+)+$/.test(module)) throw new Error(`"${module}" can't be a Go module path.`);
  const to = resolve(`larakit-${id}`);
  if (existsSync(to)) throw new Error(`${to} exists already.`);
  if (local !== undefined) {
    for (const l of langs) if (!existsSync(join(local, l))) throw new Error(`${local} is not a Larakit checkout: it has no ${l} directory.`);
    local = realpathSync(local);
  }
  // "lk" keeps the package from being named like a Go keyword.
  const pack = 'lk' + id.replaceAll('-', ''), crate = 'larakit_' + id.replaceAll('-', '_');
  const install = { go: '```go\nPlugins: []*larakit.Plugin{' + pack + '.Plugin()},\n```', rust: '```rust\npanel.plugin(' + crate + '::plugin())\n```' };
  const words = { ID: id, NAME: id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '), PACKAGE: pack,
    MODULE: module, VERSION, LANGUAGES: langs.map((l) => JSON.stringify(l)).join(', '),
    GO_LOCAL: local ? `\nreplace github.com/larakitdev/larakit-go => ${JSON.stringify(join(local, 'go'))}\n` : '',
    RUST_LARAKIT: local ? `{ path = ${JSON.stringify(join(local, 'rust'))} }` : JSON.stringify(VERSION),
    NPM_CORE: local ? 'file:' + join(local, 'ui', 'packages', 'core') : '^' + VERSION,
    NPM_REACT: local ? 'file:' + join(local, 'ui', 'packages', 'react') : '^' + VERSION,
    CAMEL: id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()),
    INSTALL: langs.map((l) => install[l]).join('\n\n') };
  const fill = (from, at) => {
    mkdirSync(at, { recursive: true });
    for (const e of readdirSync(from, { withFileTypes: true })) {
      // npm leaves a .gitignore out, and Go and Cargo would read the template's own go.mod and Cargo.toml.
      const name = e.name.replace(/^_/, '.').replace(/\.tmpl$/, '').replace(/@@ID@@/g, id);
      if (e.isDirectory()) fill(join(from, e.name), join(at, name));
      else writeFileSync(join(at, name), readFileSync(join(from, e.name), 'utf8').replace(/@@([A-Z_]+)@@/g, (_, k) => words[k]), { flag: 'wx' });
    }
  };
  for (const part of ['shared', ...langs]) fill(join(template, part), to);
  return [`Created larakit-${id}: a Go module and a Rust crate, with its browser part in ui/. Next:`, '', `  cd larakit-${id}`,
    ...(langs.includes('go') ? ['  go mod tidy'] : []), '  npm install       # only to check the types of ui/', '  npx larakit plugin test'].join('\n');
}
