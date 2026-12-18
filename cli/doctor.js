// `larakit doctor`: what only the CLI can see (the npm packages next to the Go module or Rust crate, and the
// frontend files install writes, and the list of what is in the panel's folders), then the app's own larakit:doctor, which checks the panel, the components the
// screens name, the plugins' ui copies and the database.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runApp } from './app.js';
import { discoveryFindings } from './discover.js';
import { PAGES } from './frontend.js';
import { detect } from './install.js';
import { run, runJSON } from './setup.js';
import { createView, emerald, gray } from './view.js';

const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : undefined);
const bare = (version) => version?.replace(/^v/, '').replace(/\+.*$/, '');

/** The version `go list -m -json` gives for larakit-go, or 'local' when a go.work or a replace points at a checkout. */
export function goModuleVersion(m) {
  if (m.Main || (m.Replace && !m.Replace.Version)) return 'local';
  return bare(m.Replace?.Version ?? m.Version);
}

/** The Go module's or Rust crate's version, or 'local' when it is a checkout on this computer. */
export async function serverVersion(dir, lang) {
  if (lang === 'go') {
    return goModuleVersion(await runJSON(dir, 'go', ['list', '-m', '-json', 'github.com/larakitdev/larakit-go']));
  }
  const meta = await runJSON(dir, 'cargo', ['metadata', '--format-version', '1']);
  const used = new Set(meta.resolve?.nodes.map((n) => n.id));
  const pkg = meta.packages.find((p) => p.name === 'larakit' && used.has(p.id));
  if (!pkg) throw new Error('The app has no larakit crate.');
  return pkg.source ? bare(pkg.version) : 'local';
}

/** Findings about the npm side, as [level, text]: 0 ok, 1 warning, 2 problem. */
export function frontendFindings(dir, server) {
  const out = [];
  const pkg = JSON.parse(read(join(dir, 'package.json')) ?? '{}');
  const ranges = { ...pkg.devDependencies, ...pkg.dependencies };
  const name = server.lang === 'go' ? 'larakit-go' : 'the larakit crate';
  const versions = [];
  for (const p of ['@larakit/core', '@larakit/react']) {
    const installed = JSON.parse(read(join(dir, 'node_modules', p, 'package.json')) ?? 'null');
    if (ranges[p] === undefined) out.push([2, `package.json has no ${p}. Run npx larakit install.`]);
    else if (!installed) out.push([2, `${p} is not installed. Run your package manager's install.`]);
    else versions.push([p, ranges[p].startsWith('file:') || ranges[p].startsWith('link:') ? 'local' : bare(installed.version)]);
  }
  const off = versions.filter(([, v]) => v !== 'local' && server.version !== 'local' && v !== server.version);
  if (off.length) {
    // A project moves as one: larakit upgrade puts the server package and @larakit/* on the same version.
    const same = off.length === 2 && off[0][1] === off[1][1];
    const what = same ? `@larakit/core and @larakit/react are ${off[0][1]}` : off.map(([p, v]) => `${p} is ${v}`).join(', ');
    out.push([2, `${what}, ${name} is ${server.version}: they must be the same version. Run npx larakit@latest upgrade.`]);
  }
  if (versions.length === 2 && !out.length) {
    out.push([0, versions.some(([, v]) => v === 'local') || server.version === 'local'
      ? '@larakit/core and @larakit/react are linked to a local checkout.'
      : `@larakit/core and @larakit/react are ${server.version}, as ${name}.`]);
  }
  const missing = Object.keys(PAGES).filter((page) => !['tsx', 'jsx', 'ts', 'js'].some((e) => existsSync(join(dir, 'resources/js/pages', `${page}.${e}`))));
  if (missing.length) out.push([2, `resources/js/pages/${missing[0]}.tsx${missing.length > 1 ? ` and ${missing.length - 1} more pages` : ''} ${missing.length > 1 ? 'are' : 'is'} missing, which the panel shows. Run npx larakit install.`]);
  else out.push([0, 'The panel\'s pages are in resources/js/pages/larakit.']);
  const app = read(join(dir, 'resources/js/app.tsx'));
  if (app !== undefined && !/\blarakit\s*\(/.test(app)) out.push([2, "resources/js/app.tsx doesn't call larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') }) from '@larakit/react'."]);
  return out;
}

export async function doctorProject(dir, values) {
  const lang = detect(dir, values.lang);
  const view = createView();
  view.intro('Larakit doctor');
  let worst = 0;
  try {
    const version = await serverVersion(dir, lang);
    for (const [level, text] of frontendFindings(dir, { lang, version })) {
      worst = Math.max(worst, level);
      [view.done, view.warn, view.fail][level](text);
    }
  } catch (error) {
    view.fail(error.message.split('\n')[0]);
    worst = 2;
  }
  // The list of the panel's folders: it reads only files, so it is said even when the packages can't be read.
  for (const [level, text] of discoveryFindings(dir, lang)) {
    worst = Math.max(worst, level);
    [view.done, view.warn, view.fail][level](text);
  }
  view.section(`App health (${emerald('larakit:doctor')})`);
  const code = await runApp(dir, 'larakit:doctor', values);
  return worst === 2 ? 1 : code;
}
