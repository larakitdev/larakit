// The frontend half of `larakit install`: the @larakit/* packages, the thin pages Inertia shows, and the lines
// app.tsx, app.css and (for a local checkout) vite.config need. The panel is drawn by the app's own Vite build.
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** The thin pages under resources/js/pages: the server names them, @larakit/react draws them. */
export const PAGES = {
  'larakit/Dashboard': 'Dashboard', 'larakit/Page': 'Page', 'larakit/Profile': 'Profile', 'larakit/Error': 'Error',
  'larakit/Resource/Index': 'ResourceIndex', 'larakit/Auth/Login': 'Login',
  'larakit/Auth/ForgotPassword': 'ForgotPassword', 'larakit/Auth/ResetPassword': 'ResetPassword',
};

// What an app without the React frontend of `laravel new` gets, at the versions that frontend uses.
export const BASE = {
  '@inertiajs/react': '^3.8.0', '@inertiajs/vite': '^3.8.0', react: '^19.3.0', 'react-dom': '^19.3.0',
  '@vitejs/plugin-react': '^6.1.1', tailwindcss: '^4.3.3', '@tailwindcss/vite': '^4.3.3',
};

const LOCKS = [['bun.lock', 'bun'], ['bun.lockb', 'bun'], ['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['package-lock.json', 'npm']];

/** The package manager the app uses, from its lock file; npm when there is none. */
export function packageManager(dir) {
  const [lock, name] = LOCKS.find(([file]) => existsSync(join(dir, file))) ?? [undefined, 'npm'];
  return { name, lock, install: [name, ['install']], run: (script) => [name, ['run', script]] };
}

const read = (dir, file) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), 'utf8') : undefined);
const indentOf = (text) => text.match(/^[ \t]+(?=")/m)?.[0] ?? '  ';

/** The versions of @larakit/* that the app asks for: npm's, or links to a checkout. */
export function larakitPackages(dir, version, local) {
  const at = (name) => local ? 'file:' + relative(dir, join(local, 'ui', 'packages', name)).replaceAll('\\', '/') : '^' + version;
  // A linked @larakit/react's own dependencies stay in the checkout: the app gets them itself.
  return { '@larakit/core': at('core'), '@larakit/react': at('react'), ...(local ? { 'lucide-react': '^1.88.0' } : {}) };
}

/**
 * The changes the frontend needs, without making them: { changes, manual, install, added, done }.
 * `install` is whether package.json gained packages, so the package manager must run.
 */
export function planFrontend(dir, { lang, version, local }) {
  const changes = [], manual = [], added = [];
  const pkgText = read(dir, 'package.json');
  if (pkgText === undefined) {
    manual.push('This app has no package.json. Larakit draws the panel with Inertia and React in the app\'s Vite build: start from an app that `laravel new` made, which has them.');
    return { changes, manual, added, install: false };
  }
  const pkg = JSON.parse(pkgText);
  const deps = { ...pkg.dependencies }, all = { ...pkg.devDependencies, ...pkg.dependencies };
  const wanted = { ...BASE, ...larakitPackages(dir, version, local) };
  for (const [name, range] of Object.entries(wanted)) {
    const larakit = name.startsWith('@larakit/');
    if (all[name] !== undefined && !(larakit && all[name] !== range && local)) continue;
    deps[name] = range;
    added.push(name);
  }
  if (added.length) {
    const sorted = Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b)));
    changes.push({ file: 'package.json', why: 'the @larakit/* packages', text: JSON.stringify({ ...pkg, dependencies: sorted }, null, indentOf(pkgText)) + '\n' });
  }

  for (const [page, name] of Object.entries(PAGES)) {
    const file = `resources/js/pages/${page}.tsx`;
    if (!existsSync(join(dir, file))) changes.push({ file, why: 'a page of the panel', text: `export { ${name} as default } from '@larakit/react/pages';\n` });
  }

  const appFile = 'resources/js/app.tsx', app = read(dir, appFile);
  if (app === undefined) manual.push(`${appFile} is missing. Larakit needs the Inertia app of a new Laravel ${lang === 'go' ? 'Go' : 'Rust'} application there.`);
  else if (!/\blarakit\s*\(/.test(app)) {
    const call = app.search(/^[^\n]*\bcreateInertiaApp\s*\(/m), imports = [...app.matchAll(/^import\b[^;]*;[^\n]*\n/gm)];
    if (call < 0 || !imports.length) manual.push(`Add larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') }) from '@larakit/react' to ${appFile}, before createInertiaApp.`);
    else {
      const last = imports.at(-1), afterImports = last.index + last[0].length;
      const component = lang === 'go' ? 'Component("...")' : '.component("...")';
      const text = app.slice(0, afterImports) + "import { larakit } from '@larakit/react';\n" + app.slice(afterImports, call)
        + `// The panel's own components, which its screens name with ${component}: Vite finds them from here.\n`
        + "larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });\n\n" + app.slice(call);
      changes.push({ file: appFile, why: 'draw the panel', text });
    }
  }

  const cssFile = 'resources/css/app.css', css = read(dir, cssFile);
  if (css === undefined) manual.push(`${cssFile} is missing. Import 'tailwindcss' and '@larakit/react/theme.css' in the stylesheet app.tsx imports.`);
  else if (!css.includes('@larakit/react/theme.css')) {
    const tailwind = css.match(/^@import\s+['"]tailwindcss['"][^\n]*\n/m);
    if (!tailwind) manual.push(`Add @import '@larakit/react/theme.css'; and @source '../../node_modules/@larakit/react/src'; to ${cssFile}, after Tailwind.`);
    else {
      const at = tailwind.index + tailwind[0].length;
      const sources = [...css.matchAll(/^@source\s+(?!not\b|inline\b)[^\n]*\n/gm)].at(-1);
      // Tailwind skips node_modules unless told: the classes @larakit/react uses are in its source.
      const source = "@source '../../node_modules/@larakit/react/src';\n";
      const inserts = [[at, "@import '@larakit/react/theme.css';\n" + (sources ? '' : '\n' + source)]];
      if (sources) inserts.push([sources.index + sources[0].length, source]);
      let text = css;
      for (const [where, what] of inserts.sort((a, b) => b[0] - a[0])) text = text.slice(0, where) + what + text.slice(where);
      changes.push({ file: cssFile, why: "the panel's styles", text });
    }
  }

  const viteFile = ['vite.config.ts', 'vite.config.js', 'vite.config.mts', 'vite.config.mjs'].find((f) => existsSync(join(dir, f)));
  const vite = viteFile && read(dir, viteFile);
  if (!vite) manual.push('vite.config.ts is missing. Larakit needs the Vite build of a new Laravel application.');
  else {
    for (const [plugin, from] of [['inertia', '@inertiajs/vite'], ['react', '@vitejs/plugin-react']]) {
      if (!vite.includes(from)) manual.push(`Add ${plugin}() from '${from}' to the plugins in ${viteFile}.`);
    }
    if (local && !vite.includes('preserveSymlinks')) {
      // The object given to defineConfig, or returned by the function given to it, as in defineConfig(({ isSsrBuild }) => ({.
      const open = vite.match(/defineConfig\((?:\([^()]*\)\s*=>\s*\(?)?\{[ \t]*\n/);
      if (!open || /^\s*resolve\s*:/m.test(vite) || /^\s*optimizeDeps\s*:/m.test(vite)) manual.push(`Add resolve: { preserveSymlinks: true } and optimizeDeps: { exclude: ['@larakit/core', '@larakit/react'] } to ${viteFile}, for the linked @larakit/* packages.`);
      else {
        const pad = vite.slice(open.index + open[0].length).match(/^[ \t]*/)[0] || '    ';
        let text = vite.slice(0, open.index + open[0].length)
          + `${pad}// @larakit/* are linked to a local checkout (file:): they are read where they are linked, so they use the\n`
          + `${pad}// app's React and Inertia, and served as source, so a change to them shows up.\n`
          + `${pad}resolve: { preserveSymlinks: true },\n${pad}optimizeDeps: { exclude: ['@larakit/core', '@larakit/react'] },\n`
          + vite.slice(open.index + open[0].length);
        // Vite doesn't watch node_modules: the linked packages are watched all the same.
        text = text.replace(/(\bignored\s*:\s*\[[^\]]*?)(\s*)\]/, (_, list, space) => `${list}, '!**/node_modules/@larakit/**'${space}]`);
        changes.push({ file: viteFile, why: 'the linked @larakit/* packages', text });
      }
    }
  }
  return { changes, manual, added, install: added.length > 0 };
}

/** Whether a folder is ignored by the app's linter and formatter: the copies of plugins' ui are not the app's. */
export function ignorePlugins(dir) {
  const glob = 'resources/js/larakit/plugins/**';
  const changes = [];
  const viteFile = ['vite.config.ts', 'vite.config.js', 'vite.config.mts', 'vite.config.mjs'].find((f) => existsSync(join(dir, f)));
  const vite = viteFile && read(dir, viteFile);
  if (vite && !vite.includes(glob) && /\b(lint|fmt)\s*:\s*\{/.test(vite)) {
    // Vite+ (vp) keeps oxlint's and the formatter's settings in vite.config.
    const text = vite.replace(/(\b(?:lint|fmt)\s*:\s*\{[^}]*?\bignorePatterns\s*:\s*\[[^\]]*?)(\s*)\]/g, (_, list, space) => `${list}, '${glob}'${space}]`);
    if (text !== vite) changes.push({ file: viteFile, text });
  }
  for (const file of ['.prettierignore', '.eslintignore', '.oxlintignore']) {
    const text = read(dir, file);
    if (text !== undefined && !text.includes(glob)) changes.push({ file, text: text.replace(/\n*$/, '\n') + glob + '\n' });
  }
  const biomeFile = ['biome.json', 'biome.jsonc'].find((f) => existsSync(join(dir, f)));
  if (biomeFile) {
    const text = read(dir, biomeFile);
    if (!text.includes(glob)) {
      try {
        const biome = JSON.parse(text);
        biome.files = { ...biome.files, includes: [...(biome.files?.includes ?? ['**']), '!' + glob] };
        changes.push({ file: biomeFile, text: JSON.stringify(biome, null, indentOf(text)) + '\n' });
      } catch { /* a biome.jsonc with comments: left alone */ }
    }
  }
  return changes;
}
