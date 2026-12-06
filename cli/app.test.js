import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { appCommand } from './app.js';

const work = mkdtempSync(join(tmpdir(), 'larakit-app-'));
after(() => rmSync(work, { recursive: true }));

test('make user runs larakit:user in a Go app', () => {
  writeFileSync(join(work, 'go.mod'), 'module example.com/app\n\nrequire go.laravel.com v0.2.0\n');
  assert.deepEqual(appCommand(work, 'larakit:user', { name: 'Ada', email: 'ada@example.com' }),
    { program: 'go', args: ['run', '.', 'larakit:user', '--name', 'Ada', '--email', 'ada@example.com'] });
});

test('make user hands the password over in the environment, not as an argument', () => {
  const run = appCommand(work, 'larakit:user', { lang: 'rust', email: 'ada@example.com', password: 'correct-horse-1' });
  assert.deepEqual(run.args, ['run', '--quiet', '--', 'larakit:user', '--email', 'ada@example.com']);
  assert.deepEqual(run.env, { LARAKIT_USER_PASSWORD: 'correct-horse-1' });
  assert.ok(!run.args.includes('correct-horse-1'));
});

test('doctor runs larakit:doctor in a Rust app', () => {
  assert.deepEqual(appCommand(work, 'larakit:doctor', { lang: 'rust' }),
    { program: 'cargo', args: ['run', '--quiet', '--', 'larakit:doctor'] });
});

test('make user and doctor take only their options', () => {
  const cli = (...args) => spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), ...args], { cwd: work, encoding: 'utf8' });
  assert.equal(cli('make', 'user', '--force').status, 2);
  assert.equal(cli('doctor', '--name', 'Ada').status, 2);
  assert.match(cli('make', 'user', '--force').stderr, /^Unknown option --force for larakit make\. See larakit help make\.$/m);
  assert.match(cli('--help').stdout, /^  doctor +Check/m);
  assert.match(cli('help', 'make').stdout, /larakit make user/);
  assert.match(cli('doctor', '--help').stdout, /larakit doctor \[--lang go\|rust\]/);
});
