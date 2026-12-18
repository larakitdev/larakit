// How this larakit runs: installed globally with bun, npm or pnpm, run once (npx, bunx, pnpm dlx), or from somewhere
// else (a checkout, a project's node_modules). An old global larakit on a project that has moved on is then told how
// to update itself, instead of advice about the project.
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareVersions } from './codemods.js';
import { VERSION } from './install.js';

/** The real path of this larakit's files. */
export function entry() {
  const file = fileURLToPath(import.meta.url);
  try { return realpathSync(file); } catch { return file; }
}

const slashed = (path) => String(path).replaceAll('\\', '/');

/** Who put the larakit at path there: 'bun' | 'npm' | 'pnpm' (global), 'bunx' | 'npx' | 'dlx' (once), or 'other'. */
function runner(path) {
  const p = slashed(path);
  if (/\/bunx-[^/]+\//.test(p)) return 'bunx';
  if (/\/_npx\//.test(p)) return 'npx';
  if (/\/dlx\//.test(p)) return 'dlx';
  if (!p.includes('/node_modules/larakit/')) return 'other';
  if (/\/install\/global\/node_modules\//.test(p)) return 'bun';
  if (/\/pnpm\/global\//.test(p)) return 'pnpm';
  if (/\/lib\/node_modules\/larakit\//.test(p) || /\/npm\/node_modules\/larakit\//.test(p)) return 'npm';
  return 'other';
}

/** How the larakit at path (this one by default) runs: 'bun' | 'npm' | 'pnpm' | 'once' | 'other'. */
export function howRunning(path = entry()) {
  const r = runner(path);
  return ['bunx', 'npx', 'dlx'].includes(r) ? 'once' : r;
}

/** The command that gives a larakit run as how the latest version: an update, or the latest run once. */
export function updateLine(how = howRunning(), command = 'upgrade', path = entry()) {
  if (how === 'bun') return 'bun add -g larakit@latest';
  if (how === 'npm') return 'npm install -g larakit@latest';
  if (how === 'pnpm') return 'pnpm add -g larakit@latest';
  const once = how === 'once' ? runner(path) : 'npx';
  return `${once === 'bunx' ? 'bunx' : once === 'dlx' ? 'pnpm dlx' : 'npx'} larakit@latest ${command}`;
}

/** What to say when the app has a newer Larakit than this larakit: how to get the newer one, and run command again. */
export function staleAdvice(command, path = entry()) {
  const how = howRunning(path);
  if (how === 'once') return `Run ${updateLine(how, command, path)}.`;
  if (how === 'other') return `Run npx larakit@latest ${command}, or update the larakit you installed.`;
  return `Update it with ${updateLine(how)}, then run larakit ${command} again.`;
}

/** The larakit package a file belongs to: { file, version }, from the nearest package.json named larakit. */
function packageOf(file) {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    const pkg = join(dir, 'package.json');
    if (existsSync(pkg)) {
      try {
        const json = JSON.parse(readFileSync(pkg, 'utf8'));
        if (json.name === 'larakit' && json.version) return { file, version: json.version };
      } catch { /* not one */ }
    }
    if (dirname(dir) === dir) return undefined;
  }
}

/**
 * The larakit installed globally on PATH: { file, version, how }, or undefined. A shim (pnpm's, npm's on Windows)
 * is read for the script it starts. Nothing is run.
 */
export function globalLarakit({ PATH = process.env.PATH ?? '', platform = process.platform } = {}) {
  const names = platform === 'win32' ? ['larakit.cmd', 'larakit.ps1', 'larakit'] : ['larakit'];
  for (const dir of PATH.split(platform === 'win32' ? ';' : delimiter).filter(Boolean)) {
    for (const name of names) {
      const at = join(dir, name);
      let real;
      try {
        real = realpathSync(at);
        if (!statSync(real).isFile()) continue;
      } catch { continue; }
      let found = runner(real) === 'other' ? undefined : packageOf(real);
      if (!found) {
        // A shim names the script it starts, as $basedir/…/node_modules/larakit/larakit.js or a path of its own.
        let text = '';
        try { if (statSync(real).size < 64 * 1024) text = readFileSync(real, 'utf8'); } catch { /* unreadable */ }
        const named = text.match(/["']?([^"'\s]*node_modules[\\/]larakit[\\/]larakit\.js)/)?.[1];
        if (named) {
          const target = resolve(dirname(real), named.replace(/^(?:\$basedir|%~?dp0%?|\$PSScriptRoot)[\\/]?/i, ''));
          try { found = packageOf(realpathSync(target)); } catch { /* gone */ }
        }
      }
      if (!found) continue;
      const how = howRunning(found.file);
      if (['bun', 'npm', 'pnpm'].includes(how)) return { ...found, how };
    }
  }
  return undefined;
}

/**
 * After a larakit run once: one line about the larakit installed globally when it is older than this one, or
 * undefined.
 */
export function installedNote({ path = entry(), version = VERSION, PATH, platform } = {}) {
  if (howRunning(path) !== 'once') return undefined;
  const installed = globalLarakit({ PATH, platform });
  if (!installed || compareVersions(installed.version, version) >= 0) return undefined;
  return `The larakit you installed is ${installed.version}. Update it with ${updateLine(installed.how)}.`;
}
