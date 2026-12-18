// `larakit plugin add` and `larakit plugin update`. A plugin is a Go module or a Rust crate with a ui folder: the
// package manager of the language fetches it, and its ui is copied into the app at resources/js/larakit/plugins/<id>,
// with its larakit.json beside it (the version the doctor compares). Nothing is installed from npm.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { ignorePlugins } from './frontend.js';
import { detect, panelFile } from './install.js';
import { run, runJSON } from './setup.js';
import { createView, emerald, firstLine, gray } from './view.js';

const COPIES = 'resources/js/larakit/plugins';
const APP = 'resources/js/app.tsx';
const ui = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const camel = (id) => id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

/** What a source names: a folder on this computer, a git URL, or a module path or crate name. */
function source(text) {
  if (existsSync(text) && statSync(text).isDirectory()) return { dir: resolve(text) };
  if (/^(https?:\/\/|git@|ssh:\/\/|file:\/\/)/.test(text)) return { url: text.replace(/\/+$/, '') };
  return { name: text };
}

/** A module path from a git URL, as Go names it. */
const modulePath = (url) => url.replace(/^git@([^:]+):/, '$1/').replace(/^[a-z+]+:\/\/(?:[^@/]+@)?/, '').replace(/\.git$/, '');

/** The Go module or Rust crate of a plugin, fetched, and the folder it is in. */
export const language = {
  go: {
    files: ['go.mod', 'go.sum'],
    async fetch(dir, from, version) {
      if (from.dir) {
        const module = readFileSync(join(from.dir, 'go.mod'), 'utf8').match(/^module\s+(\S+)/m)?.[1];
        if (!module) throw new Error(`${from.dir} has no go.mod.`);
        await run(dir, 'go', ['mod', 'edit', `-require=${module}@v0.0.0`, `-replace=${module}=${from.dir}`]);
        await run(dir, 'go', ['get', `${module}@v0.0.0`]);
        return module;
      }
      const module = from.url ? modulePath(from.url) : from.name;
      await run(dir, 'go', ['get', `${module}@${version ?? 'latest'}`]);
      return module;
    },
    async folder(dir, module) {
      return (await run(dir, 'go', ['list', '-m', '-f', '{{if .Replace}}{{.Replace.Dir}}{{else}}{{.Dir}}{{end}}', module])).trim();
    },
    async update(dir, module, version) {
      const replaced = (await run(dir, 'go', ['list', '-m', '-f', '{{if .Replace}}{{.Replace.Path}}{{end}}', module])).trim();
      if (!replaced) await run(dir, 'go', ['get', `${module}@${version ?? 'latest'}`]);
    },
    /** Every module of the app with a larakit.json, by its plugin id. */
    async installed(dir) {
      const out = await run(dir, 'go', ['list', '-m', '-f', '{{.Path}}\t{{if .Replace}}{{.Replace.Dir}}{{else}}{{.Dir}}{{end}}', 'all']);
      return out.split('\n').map((l) => l.split('\t')).filter(([, at]) => at && existsSync(join(at, 'larakit.json'))).map(([module, at]) => ({ module, dir: at }));
    },
  },
  rust: {
    files: ['Cargo.toml', 'Cargo.lock'],
    async fetch(dir, from, version) {
      const before = new Set((await deps(dir)).map((d) => d.name));
      const git = (url, crate) => ['--git', url, ...(version ? ['--tag', version] : []), ...(crate ? [crate] : [])];
      const args = from.dir ? ['--path', from.dir] : from.url ? git(from.url) : [version ? `${from.name}@${version}` : from.name];
      try {
        await run(dir, 'cargo', ['add', ...args]);
      } catch (error) {
        // A repository with several crates, or a plugin in a folder of one (as Go names a module in a subfolder):
        // the crate is the one with a larakit.json beside its Cargo.toml.
        if (!from.url) throw error;
        const found = await gitCrate(from.url, version, error);
        from = { url: found.url };
        await run(dir, 'cargo', ['add', ...git(found.url, found.crate)]);
      }
      const after = await deps(dir);
      const added = after.find((d) => !before.has(d.name))
        ?? after.find((d) => from.dir ? d.path && resolve(d.path) === from.dir : from.url ? d.source?.includes(from.url.replace(/\.git$/, '')) : d.name === from.name);
      if (!added) throw new Error('cargo add did not add a crate.');
      return added.name;
    },
    async folder(dir, crate) {
      const meta = await runJSON(dir, 'cargo', ['metadata', '--format-version', '1']);
      const pkg = meta.packages.find((p) => p.name === crate && meta.resolve?.nodes.some((n) => n.id === p.id));
      if (!pkg) throw new Error(`cargo metadata has no crate ${crate}.`);
      return dirname(pkg.manifest_path);
    },
    async update(dir, crate) {
      await run(dir, 'cargo', ['update', '-p', crate]);
    },
    async installed(dir) {
      const meta = await runJSON(dir, 'cargo', ['metadata', '--format-version', '1']);
      const used = new Set(meta.resolve?.nodes.map((n) => n.id));
      return meta.packages.filter((p) => used.has(p.id) && existsSync(join(dirname(p.manifest_path), 'larakit.json')))
        .map((p) => ({ module: p.name, dir: dirname(p.manifest_path) }));
    },
  },
};

/** The repository's URL among a git URL and the folders that may follow it, and the plugin's crate in it. */
export async function gitCrate(url, version, failure) {
  const work = mkdtempSync(join(tmpdir(), 'larakit-plugin-'));
  try {
    // https://host/owner/repo/plugins/stars is the repository https://host/owner/repo and its folder plugins/stars.
    const parts = url.split('/'), least = /^[a-z+]+:\/\//.test(url) ? 5 : 2;
    let repo, folder = '';
    for (let n = parts.length; n >= Math.min(least, parts.length) && repo === undefined; n--) {
      const at = join(work, String(n));
      try {
        await run(work, 'git', ['clone', '--quiet', '--depth', '1', ...(version ? ['--branch', version] : []), parts.slice(0, n).join('/'), at], { env: { GIT_TERMINAL_PROMPT: '0' } });
        repo = { url: parts.slice(0, n).join('/'), at };
        folder = parts.slice(n).join('/');
      } catch {
        // Not a repository: one folder less.
      }
    }
    if (repo === undefined) throw failure;
    const root = join(repo.at, folder);
    if (!existsSync(root)) throw new Error(`${repo.url} has no folder ${folder}.`);
    const crates = pluginCrates(root).map((at) => ({ at: relative(repo.at, at).replaceAll('\\', '/'), crate: crateName(at) })).filter((c) => c.crate);
    if (crates.length === 1) return { url: repo.url, crate: crates[0].crate };
    if (!crates.length) throw new Error(`${folder ? `${repo.url}/${folder}` : repo.url} has no Rust crate with a larakit.json: it is not a Larakit plugin.`);
    throw new Error(`${repo.url} has ${crates.length} plugins. Name one by its folder: ${crates.map((c) => `${repo.url}/${c.at}`).join(', ')}.`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/** The folders under `root` with a Cargo.toml and a larakit.json for Rust. */
function pluginCrates(root, depth = 0) {
  const here = existsSync(join(root, 'Cargo.toml')) && existsSync(join(root, 'larakit.json'))
    && (() => { try { return json(join(root, 'larakit.json')).languages?.includes('rust'); } catch { return false; } })();
  if (here) return [root];
  if (depth > 6) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !['target', 'node_modules', 'vendor'].includes(e.name))
    .flatMap((e) => pluginCrates(join(root, e.name), depth + 1));
}

/** The package name in a folder's Cargo.toml. */
function crateName(at) {
  return readFileSync(join(at, 'Cargo.toml'), 'utf8').match(/^\[package\][^[]*?^name\s*=\s*"([^"]+)"/m)?.[1];
}

async function deps(dir) {
  const meta = await runJSON(dir, 'cargo', ['metadata', '--format-version', '1', '--no-deps']);
  const root = meta.packages.find((p) => resolve(dirname(p.manifest_path)) === resolve(dir)) ?? meta.packages[0];
  return root.dependencies.filter((d) => !d.kind);
}

/** The plugin's manifest, refused when the app can't use its ui. */
function manifestOf(at, lang) {
  if (!existsSync(join(at, 'larakit.json'))) throw new Error(`${at} has no larakit.json: it is not a Larakit plugin.`);
  const m = json(join(at, 'larakit.json'));
  if (!/^[a-z0-9-]+$/.test(m.id ?? '')) throw new Error(`The larakit.json in ${at} has no good id.`);
  if (!m.languages?.includes(lang)) throw new Error(`The plugin ${m.id} is not for ${lang === 'go' ? 'Go' : 'Rust'}: its larakit.json lists ${(m.languages ?? []).join(', ') || 'no language'}.`);
  if (m.ui === undefined) throw new Error(`The plugin ${m.id} has no ui folder (ui in its larakit.json). A plugin made for the embedded UI of Larakit 0.4 draws nothing on the 0.5 panel.`);
  if (!ui.test(m.ui) || !existsSync(join(at, m.ui, 'index.tsx')) && !existsSync(join(at, m.ui, 'index.ts'))) throw new Error(`The ui folder of the plugin ${m.id} (${m.ui}) has no index.tsx.`);
  return m;
}

/** Copies the plugin's ui, and its larakit.json beside it, over what was there. */
function copy(dir, at, m) {
  const to = join(dir, COPIES, m.id);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  cpSync(join(at, m.ui), to, { recursive: true });
  cpSync(join(at, 'larakit.json'), join(to, 'larakit.json'));
}

/** The copy's files that differ from the plugin's ui at `at`, or undefined when there is no copy. */
function edited(dir, at, m) {
  const to = join(dir, COPIES, m.id);
  if (!existsSync(to)) return undefined;
  const list = (root, base = root) => readdirSync(root, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? list(join(root, e.name), base) : [join(root, e.name).slice(base.length + 1)]);
  const mine = list(to).filter((f) => f !== 'larakit.json'), theirs = existsSync(join(at, m.ui)) ? list(join(at, m.ui)) : [];
  return [...new Set([...mine, ...theirs])].filter((f) => !existsSync(join(to, f)) || !existsSync(join(at, m.ui, f)) || !readFileSync(join(to, f)).equals(readFileSync(join(at, m.ui, f))));
}

/** app.tsx with the plugin imported and passed to larakit({ plugins }), or undefined when it can't tell where. */
export function registerUi(text, id) {
  const name = camel(id), from = `./larakit/plugins/${id}`;
  if (new RegExp(`from\\s+['"]${from.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(/index(\\.tsx?)?)?['"]`).test(text)) return text;
  const call = text.match(/\blarakit\s*\(\s*\{/);
  if (!call) return undefined;
  // The end of the object larakit() is given.
  let depth = 0, end = -1;
  for (let i = call.index + call[0].length - 1; i < text.length; i++) {
    if ('{(['.includes(text[i])) depth++;
    else if ('})]'.includes(text[i]) && --depth === 0) { end = i; break; }
  }
  if (end < 0) return undefined;
  const object = text.slice(call.index + call[0].length, end);
  const list = object.match(/\bplugins\s*:\s*\[/);
  let out;
  if (list) {
    const at = call.index + call[0].length + list.index + list[0].length;
    const rest = text.slice(at);
    const close = rest.indexOf(']');
    const inside = rest.slice(0, close).trim();
    out = text.slice(0, at) + (inside ? rest.slice(0, close).replace(/\s*$/, '') + (inside.endsWith(',') ? ' ' : ', ') + `${name}()` : `${name}()`) + rest.slice(close);
  } else {
    const before = text.slice(0, end).replace(/[\s,]*$/, '');
    out = before + `, plugins: [${name}()]` + text.slice(before.length).replace(/^[\s,]*(?=\s*\})/, ' ');
  }
  const imports = [...out.matchAll(/^import\b[^;]*;[^\n]*\n/gm)].at(-1);
  const line = `import ${name} from '${from}';\n`;
  return imports ? out.slice(0, imports.index + imports[0].length) + line + out.slice(imports.index + imports[0].length) : line + out;
}

/** What is between the parentheses that open at `at` (just after the "("), with the nested ones. */
function inside(text, at) {
  let depth = 1;
  for (let i = at; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return text.slice(at, i);
  }
  return text.slice(at);
}

/** The parameters of a plugin's function, or undefined when there is none. */
function params(sources, pattern) {
  for (const source of sources) {
    const found = source.match(pattern);
    if (found) return inside(source, found.index + found[0].length).replace(/\s+/g, ' ').trim();
  }
}

/** The panel file with the plugin's server part, or a line to add by hand when its function takes arguments. */
function registerServer(dir, lang, at, module) {
  const file = panelFile(lang), path = join(dir, file);
  if (!existsSync(path)) return { manual: `There is no ${file}: run npx larakit install first.` };
  const panel = readFileSync(path, 'utf8');
  if (lang === 'go') {
    const sources = readdirSync(at).filter((f) => f.endsWith('.go') && !f.endsWith('_test.go')).map((f) => readFileSync(join(at, f), 'utf8'));
    const pkg = sources.map((s) => s.match(/^package\s+(\w+)/m)?.[1]).find(Boolean) ?? basename(module);
    const fn = params(sources, /^func\s+Plugin\(/m);
    const call = `${pkg}.Plugin()`;
    if (panel.includes(`"${module}"`) && panel.includes(`${pkg}.Plugin(`)) return { text: panel };
    if (fn === undefined) return { manual: `Add the plugin to Plugins in ${file}: its module has no func Plugin.` };
    if (fn) return { manual: `Add Plugins: []*larakit.Plugin{${pkg}.Plugin(…)} to the panel in ${file} and import "${module}". Its Plugin takes ${fn}.` };
    let text = panel;
    const list = text.match(/Plugins:\s*\[\]\*larakit\.Plugin\{/);
    if (list) {
      const at = list.index + list[0].length, close = text.indexOf('}', at);
      const inside = text.slice(at, close).trim();
      text = text.slice(0, at) + (inside ? text.slice(at, close).replace(/[\s,]*$/, '') + ', ' : '') + call + text.slice(close);
    } else {
      const marker = text.match(/^([ \t]*)\/\/ larakit:roles$/m);
      if (!marker) return { manual: `Add Plugins: []*larakit.Plugin{${call}} to the panel in ${file} and import "${module}".` };
      text = text.slice(0, marker.index) + `${marker[1]}Plugins: []*larakit.Plugin{${call}},\n` + text.slice(marker.index);
    }
    const imports = text.match(/^import \(\n/m);
    if (!imports) return { manual: `Import "${module}" in ${file}.` };
    text = text.slice(0, imports.index + imports[0].length) + `\t"${module}"\n` + text.slice(imports.index + imports[0].length);
    return { text };
  }
  const crate = module.replaceAll('-', '_');
  const lib = existsSync(join(at, 'src', 'lib.rs')) ? readFileSync(join(at, 'src', 'lib.rs'), 'utf8') : '';
  const fn = params([lib], /^pub\s+fn\s+plugin\s*(?:<[^>]*>)?\s*\(/m);
  if (panel.includes(`${crate}::plugin(`)) return { text: panel };
  if (fn === undefined) return { manual: `Add the plugin with .plugin(...) in ${file}: the crate ${module} has no pub fn plugin.` };
  if (fn) return { manual: `Add .plugin(${crate}::plugin(…)) to the panel in ${file}. Its plugin takes ${fn}.` };
  const marker = panel.match(/^([ \t]*)\/\/ larakit:roles$/m);
  if (!marker) return { manual: `Add .plugin(${crate}::plugin()) to the panel in ${file}.` };
  return { text: panel.slice(0, marker.index) + `${marker[1]}.plugin(${crate}::plugin())\n` + panel.slice(marker.index) };
}

function snapshot(dir, files) {
  return files.map((f) => join(dir, f)).map((path) => ({ path, original: existsSync(path) ? readFileSync(path) : undefined }));
}
function restore(saved) {
  for (const { path, original } of saved) {
    if (original === undefined) rmSync(path, { force: true });
    else writeFileSync(path, original);
  }
}

/**
 * The lines of larakit:doctor's output that say something is wrong with a plugin. The output reaches the CLI through a
 * pipe, so it has no ◆/▲/■ markers: the one line about plugins that says all is well is left out by its words.
 */
export function pluginNotes(out) {
  return out.split('\n')
    .map((l) => l.replace(/\x1b\[[0-9;]*m/g, '').replace(/^\s*[◆◇▲■●]\s*/, '').trim())
    .filter((l) => /\bplugin\b/i.test(l) && !/^The ui of the (\d+ )?plugins? is copied and imported\.$/.test(l));
}

export async function doctor(view, dir, lang, packageProblems = 0) {
  const [program, args] = lang === 'go' ? ['go', ['run', '.', 'larakit:doctor']] : ['cargo', ['run', '--quiet', '--', 'larakit:doctor']];
  let out;
  try {
    out = await run(dir, program, args);
  } catch (error) {
    out = error.output ?? error.message;
  }
  const plugin = pluginNotes(out);
  const summary = out.replace(/\x1b\[[0-9;]*m/g, '').match(/^\s*(No problems[^\n]*|\d+ problems?, [^\n]*)$/m)?.[1] ?? 'no answer';
  if (packageProblems) view.warn('Doctor', `${packageProblems} with the packages, in the list below`);
  else if (/^No problems/.test(summary)) view.done('Doctor', summary.replace(/\.$/, '').toLowerCase());
  else view.warn('Doctor', `${firstLine(summary)} Run npx larakit doctor.`);
  for (const l of plugin) view.note(l);
}

/** `larakit plugin add <module, crate, git URL or folder> [--version v]`. */
export async function addPlugin(dir, what, { lang, version, force } = {}) {
  const view = createView();
  lang = detect(dir, lang);
  const from = source(what);
  view.intro(`Larakit · add plugin ${what}`);
  const tools = language[lang];
  const saved = snapshot(dir, [...tools.files, APP, panelFile(lang), 'vite.config.ts', 'vite.config.js', '.prettierignore', '.eslintignore', '.oxlintignore', 'biome.json']);
  let copied, m;
  try {
    let module;
    await view.step('Fetched', async () => {
      module = await tools.fetch(dir, from, version);
      return module;
    });
    const at = await tools.folder(dir, module);
    m = manifestOf(at, lang);
    const to = join(dir, COPIES, m.id);
    if (existsSync(join(to, 'larakit.json')) && json(join(to, 'larakit.json')).id !== m.id && !force) throw new Error(`${COPIES}/${m.id} holds another plugin. Move it away, or add --force.`);
    if (existsSync(to) && !existsSync(join(to, 'larakit.json')) && !force) throw new Error(`${COPIES}/${m.id} exists and is not a copy of a plugin. Move it away, or add --force.`);
    await view.step('UI copied', async () => {
      copied = to;
      copy(dir, at, m);
      return `${COPIES}/${m.id} · ${m.version}`;
    });
    let server;
    await view.step('Registered', async () => {
      const app = existsSync(join(dir, APP)) ? readFileSync(join(dir, APP), 'utf8') : undefined;
      const appText = app === undefined ? undefined : registerUi(app, m.id);
      if (appText === undefined) throw new Error(`Pass ${camel(m.id)}() to larakit({ plugins }) in ${APP} yourself: larakit install sets that up.`);
      if (appText !== app) writeFileSync(join(dir, APP), appText);
      server = registerServer(dir, lang, at, module);
      if (server.text !== undefined) {
        writeFileSync(join(dir, panelFile(lang)), server.text);
        if (lang === 'go') await run(dir, 'gofmt', ['-w', panelFile(lang)]);
      }
      for (const change of ignorePlugins(dir)) writeFileSync(join(dir, change.file), change.text);
      return server.manual ? `${APP} · server part by hand` : `${APP} · ${panelFile(lang)}`;
    });
    if (server.manual) {
      view.gap();
      view.box('Manual registration required', [server.manual], { tone: 'warn', icon: '▲' });
    }
    await doctor(view, dir, lang);
    view.gap();
    view.box(`Added ${m.name ?? m.id} ${m.version}`, [
      `${emerald('✓')}  Plugin ready in ${COPIES}/${m.id}`,
    ], { tone: server.manual ? 'warn' : 'success', icon: server.manual ? '▲' : '✓' });
    return server.manual ? 1 : 0;
  } catch (error) {
    if (copied) rmSync(copied, { recursive: true, force: true });
    restore(saved);
    view.line(firstLine(error.message));
    view.outro('All changes were rolled back.');
    return 1;
  }
}

/** `larakit plugin update [id…] [--force]`: newer modules or crates, and their ui copied again where it changed. */
export async function updatePlugins(dir, ids, { lang, version, force } = {}) {
  const view = createView();
  lang = detect(dir, lang);
  const tools = language[lang];
  view.intro('Larakit · update plugins');
  const found = await view.step('Plugins found', async () => {
    const list = (await tools.installed(dir)).map((p) => ({ ...p, manifest: json(join(p.dir, 'larakit.json')) })).filter((p) => p.manifest.ui !== undefined);
    return list;
  }).catch(() => []);
  const wanted = ids.length ? ids : found.map((p) => p.manifest.id);
  let code = 0;
  for (const id of wanted) {
    const plugin = found.find((p) => p.manifest.id === id);
    if (!plugin) {
      view.fail(id, `No ${lang === 'go' ? 'module' : 'crate'} of the app is the plugin ${id}. Add it with npx larakit plugin add.`);
      code = 1;
      continue;
    }
    const stamp = join(dir, COPIES, id, 'larakit.json');
    const before = existsSync(stamp) ? json(stamp).version : undefined;
    // Hand edits are seen against the version the copy came from, while it is still on disk.
    const changed = before === plugin.manifest.version ? edited(dir, plugin.dir, plugin.manifest) : undefined;
    try {
      await view.step(id, async () => {
        await tools.update(dir, plugin.module, version);
        const at = await tools.folder(dir, plugin.module);
        const m = manifestOf(at, lang);
        const edits = changed ?? (before === undefined ? undefined : edited(dir, at, m));
        if (before === m.version && !edits?.length) return `${m.version}, up to date`;
        if (before !== undefined && changed?.length && !force) {
          return { warn: id, detail: `${changed.length} file${changed.length === 1 ? '' : 's'} of the copy changed by hand (${changed.slice(0, 3).join(', ')}). Add --force to copy ${m.version} over them.` };
        }
        copy(dir, at, m);
        const app = existsSync(join(dir, APP)) ? readFileSync(join(dir, APP), 'utf8') : undefined;
        const appText = app && registerUi(app, id);
        if (appText && appText !== app) writeFileSync(join(dir, APP), appText);
        return before === undefined ? `${m.version}, copied` : before === m.version ? `${m.version}, copied again` : `${before} → ${m.version}`;
      });
    } catch {
      code = 1;
    }
  }
  if (!wanted.length) view.note(gray('The app has no plugin with a ui.'));
  view.outro(code ? 'Some plugins were not updated.' : 'Done.');
  return code;
}
