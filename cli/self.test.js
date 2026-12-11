import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { frameworkAdvice } from './setup.js';
import { globalLarakit, howRunning, installedNote, staleAdvice, updateLine } from './self.js';

const work = mkdtempSync(join(tmpdir(), 'larakit-self-'));
after(() => rmSync(work, { recursive: true, force: true }));

const paths = {
  bun: '/Users/me/.bun/install/global/node_modules/larakit/larakit.js',
  npm: '/usr/local/lib/node_modules/larakit/larakit.js',
  nvm: '/Users/me/.nvm/versions/node/v22.1.0/lib/node_modules/larakit/larakit.js',
  windowsNpm: 'C:\\Users\\me\\AppData\\Roaming\\npm\\node_modules\\larakit\\larakit.js',
  pnpm: '/Users/me/Library/pnpm/global/5/.pnpm/larakit@0.5.2/node_modules/larakit/larakit.js',
  npx: '/Users/me/.npm/_npx/1d6e82a4126006c4/node_modules/larakit/larakit.js',
  bunx: '/private/tmp/bunx-501-larakit@latest/node_modules/larakit/larakit.js',
  dlx: '/Users/me/Library/Caches/pnpm/dlx/abc/19a-1f/node_modules/.pnpm/larakit@0.5.4/node_modules/larakit/larakit.js',
  checkout: '/Users/me/code/larakit/cli/larakit.js',
  project: '/Users/me/code/shop/node_modules/larakit/larakit.js',
};

test('how this larakit runs, from where its files are', () => {
  assert.equal(howRunning(paths.bun), 'bun');
  assert.equal(howRunning(paths.npm), 'npm');
  assert.equal(howRunning(paths.nvm), 'npm');
  assert.equal(howRunning(paths.windowsNpm), 'npm');
  assert.equal(howRunning(paths.pnpm), 'pnpm');
  for (const p of [paths.npx, paths.bunx, paths.dlx]) assert.equal(howRunning(p), 'once', p);
  assert.equal(howRunning(paths.checkout), 'other');
  assert.equal(howRunning(paths.project), 'other');
});

test('how to get the latest larakit, and what to say when the app is ahead', () => {
  assert.equal(updateLine('bun'), 'bun add -g larakit@latest');
  assert.equal(updateLine('npm'), 'npm install -g larakit@latest');
  assert.equal(updateLine('pnpm'), 'pnpm add -g larakit@latest');
  assert.equal(updateLine('once', 'install', paths.npx), 'npx larakit@latest install');
  assert.equal(updateLine('once', 'upgrade', paths.bunx), 'bunx larakit@latest upgrade');
  assert.equal(updateLine('once', 'upgrade', paths.dlx), 'pnpm dlx larakit@latest upgrade');
  assert.equal(updateLine('other', 'install', paths.checkout), 'npx larakit@latest install');

  assert.equal(staleAdvice('upgrade', paths.bun), 'Update it with bun add -g larakit@latest, then run larakit upgrade again.');
  assert.equal(staleAdvice('install', paths.npm), 'Update it with npm install -g larakit@latest, then run larakit install again.');
  assert.equal(staleAdvice('upgrade', paths.bunx), 'Run bunx larakit@latest upgrade.');
  assert.equal(staleAdvice('upgrade', paths.npx), 'Run npx larakit@latest upgrade.');
  assert.equal(staleAdvice('upgrade', paths.checkout), 'Run npx larakit@latest upgrade, or update the larakit you installed.');
});

test('an app on a newer Laravel is told this larakit may be old; an older one, to upgrade Laravel', () => {
  assert.match(frameworkAdvice('rust', '^0.4', 'install', paths.bun),
    /^This larakit \(\d+\.\d+\.\d+\) is for Laravel Rust 0\.3\.x and the app uses \^0\.4\. A newer larakit may support it: bun add -g larakit@latest\.$/);
  assert.match(frameworkAdvice('go', 'v0.4.1', 'upgrade', paths.bunx), /Laravel Go 0\.3\.x and the app uses v0\.4\.1\. A newer larakit may support it: bunx larakit@latest upgrade\.$/);
  assert.match(frameworkAdvice('go', 'v1.0.0', 'upgrade', paths.checkout), /A newer larakit may support it: npx larakit@latest upgrade\.$/);
  assert.match(frameworkAdvice('rust', '0.2', 'install', paths.bun), /^Larakit needs Laravel Rust 0\.3\.x; this app uses 0\.2\. Upgrade Laravel first/);
});

// A larakit package at dir with version, and the file to start it.
const pkg = (dir, version) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'larakit', version }));
  writeFileSync(join(dir, 'larakit.js'), '#!/usr/bin/env node\n');
  return join(dir, 'larakit.js');
};
const link = (target, at) => {
  mkdirSync(dirname(at), { recursive: true });
  symlinkSync(target, at);
  return dirname(at);
};

test('the larakit installed globally on PATH, and the line after an upgrade run once', () => {
  const home = join(work, 'home');
  const bunBin = link(pkg(join(home, '.bun/install/global/node_modules/larakit'), '0.5.2'), join(home, '.bun/bin/larakit'));
  const npmBin = link(pkg(join(home, 'npm/lib/node_modules/larakit'), '0.5.3'), join(home, 'npm/bin/larakit'));
  // pnpm puts a shell script on PATH that starts the package's file.
  const pnpmHome = join(home, 'Library/pnpm');
  pkg(join(pnpmHome, 'global/5/.pnpm/larakit@0.5.1/node_modules/larakit'), '0.5.1');
  mkdirSync(join(pnpmHome, 'global/5/node_modules'), { recursive: true });
  symlinkSync(join(pnpmHome, 'global/5/.pnpm/larakit@0.5.1/node_modules/larakit'), join(pnpmHome, 'global/5/node_modules/larakit'));
  writeFileSync(join(pnpmHome, 'larakit'), '#!/bin/sh\nbasedir=$(dirname "$0")\nexec node  "$basedir/global/5/node_modules/larakit/larakit.js" "$@"\n', { mode: 0o755 });
  const empty = join(home, 'empty');
  mkdirSync(empty);
  const other = link(pkg(join(home, 'code/larakit/cli'), '0.4.0'), join(home, 'code/bin/larakit'));

  const first = globalLarakit({ PATH: `${empty}:${bunBin}:${npmBin}`, platform: 'darwin' });
  assert.deepEqual([first.version, first.how], ['0.5.2', 'bun'], 'the first on PATH');
  assert.equal(globalLarakit({ PATH: npmBin, platform: 'darwin' }).how, 'npm');
  const viaPnpm = globalLarakit({ PATH: pnpmHome, platform: 'darwin' });
  assert.equal(viaPnpm.how, 'pnpm');
  assert.equal(viaPnpm.version, '0.5.1');
  assert.equal(globalLarakit({ PATH: `${empty}:${other}`, platform: 'darwin' }), undefined, 'a checkout on PATH is not an install');

  const once = { path: paths.bunx, version: '0.5.4', platform: 'darwin' };
  assert.equal(installedNote({ ...once, PATH: bunBin }), 'The larakit you installed is 0.5.2. Update it with bun add -g larakit@latest.');
  assert.equal(installedNote({ ...once, PATH: npmBin }), 'The larakit you installed is 0.5.3. Update it with npm install -g larakit@latest.');
  assert.equal(installedNote({ ...once, PATH: pnpmHome }), 'The larakit you installed is 0.5.1. Update it with pnpm add -g larakit@latest.');
  assert.equal(installedNote({ ...once, version: '0.5.2', PATH: bunBin }), undefined, 'current');
  assert.equal(installedNote({ ...once, PATH: empty }), undefined, 'none installed');
  assert.equal(installedNote({ ...once, path: paths.bun, PATH: bunBin }), undefined, 'not run once');
});

const cli = (cwd, args) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), ...args], { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  return { code: r.status, out: r.stdout + r.stderr };
};
const app = (name, files) => {
  const dir = join(work, name);
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
  return dir;
};
const goMod = (larakit, laravel = 'v0.3.0') => `module shop\n\ngo 1.27\n\nrequire (\n\tgithub.com/larakitdev/larakit-go ${larakit}\n\tgo.laravel.com ${laravel}\n)\n`;
const files = { 'package.json': '{"private":true}\n', 'bootstrap/app.go': 'package bootstrap\n' };

test('install on an app with a newer Larakit stops before changing anything', () => {
  const dir = app('ahead', { ...files, 'go.mod': goMod('v9.0.0') });
  const r = cli(dir, ['install', '--yes']);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /This app has Larakit 9\.0\.0, newer than this larakit \(\d+\.\d+\.\d+\)\. Run npx larakit@latest install, or update the larakit you installed\./);
  assert.equal(spawnSync('ls', ['-A', dir], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean).sort().join(' '), 'bootstrap go.mod package.json');
});

test('upgrade on an app with a newer Larakit, or on a newer Laravel, says how to get a newer larakit', () => {
  const ahead = cli(app('ahead-upgrade', { ...files, 'go.mod': goMod('v9.0.0') }), ['upgrade', '--dry-run']);
  assert.equal(ahead.code, 1, ahead.out);
  assert.match(ahead.out, /This app has Larakit 9\.0\.0, newer than this larakit \(\d+\.\d+\.\d+\)\. Run npx larakit@latest upgrade, or update the larakit you installed\./);
  const laravel = cli(app('laravel-ahead', { ...files, 'go.mod': goMod('v0.5.0', 'v0.4.0') }), ['upgrade', '--dry-run']);
  assert.equal(laravel.code, 1, laravel.out);
  assert.match(laravel.out, /is for Laravel Go 0\.3\.x and the app uses v0\.4\.0\. A newer larakit may support it: npx larakit@latest upgrade\./);
});
