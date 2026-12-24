import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { migrationProblem } from './setup.js';
import { userProblem } from './user.js';

const work = mkdtempSync(join(tmpdir(), 'larakit-user-'));
after(() => rmSync(work, { recursive: true }));
// A go that notes what it was given and answers as larakit:user --reset does, or as STUB_FAIL says. gofmt does nothing.
const bin = join(work, 'bin');
mkdirSync(bin);
writeFileSync(join(bin, 'go'), '#!/bin/sh\necho "$* [$LARAKIT_USER_PASSWORD]" >> ran.txt\nif [ -n "$STUB_FAIL" ]; then echo "$STUB_FAIL" >&2; exit 1; fi\necho "ada@example.com has a new password and can sign in at /admin/login. Their id is 7." >&2\n', { mode: 0o755 });
writeFileSync(join(bin, 'gofmt'), '#!/bin/sh\n', { mode: 0o755 });

let n = 0;
const app = (panel) => {
  const dir = join(work, `app${n++}`);
  mkdirSync(join(dir, 'admin'), { recursive: true });
  writeFileSync(join(dir, 'go.mod'), 'module app\n\nrequire go.laravel.com v0.5.0\n');
  if (panel) writeFileSync(join(dir, 'admin/admin.go'), panel);
  return dir;
};
const cli = (dir, args, env = {}) => run(dir, ['user', 'reset', ...args], env);
const run = (dir, args, env = {}) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), ...args], {
    cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, LARAKIT_USER_PASSWORD: '', ...env },
  });
  return { code: r.status, out: r.stdout + r.stderr };
};
const read = (dir, file) => readFileSync(join(dir, file), 'utf8');

test('user reset gives the password to larakit:user --reset in the environment', () => {
  const dir = app();
  const r = cli(dir, ['--email', 'ada@example.com', '--password', 'new-password']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /✓ {2}Password changed +ada@example\.com/);
  assert.doesNotMatch(r.out, /new-password/);
  assert.equal(read(dir, 'ran.txt'), 'run . larakit:user --email ada@example.com --reset [new-password]\n');
  assert.equal(cli(dir, ['--email', 'ada@example.com'], { LARAKIT_USER_PASSWORD: 'from-the-env' }).code, 0);
  assert.match(read(dir, 'ran.txt'), /\[from-the-env\]\n$/);
});

test('user reset --super-admin adds the account to the super admins', () => {
  const dir = app('\t\tRoles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},\n');
  const r = cli(dir, ['--email', 'ada@example.com', '--password', 'new-password', '--super-admin']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /ada@example\.com · super admin/);
  assert.match(r.out, /Restart the app: admin\/admin\.go changed\./);
  assert.match(read(dir, 'admin/admin.go'), /SuperAdmins: \[\]string\{"1", "7"\}/);

  // Without a list to add to, nothing is changed, the password neither.
  const none = app('package admin\n');
  const refused = cli(none, ['--email', 'ada@example.com', '--password', 'new-password', '--super-admin']);
  assert.equal(refused.code, 2);
  assert.match(refused.out, /has no list of super admins/);
  assert.throws(() => read(none, 'ran.txt'));
});

test('make user --super-admin adds the user and puts their id in the panel file', () => {
  const panel = '\t\tRoles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{}},\n';
  const ada = ['make', 'user', '--name', 'Ada', '--email', 'ada@example.com', '--password', 'new-password', '--super-admin'];
  const dir = app(panel);
  const r = run(dir, ada);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /✓ {2}User added +ada@example\.com · super admin/);
  assert.match(r.out, /Restart the app: admin\/admin\.go changed\./);
  assert.doesNotMatch(r.out, /new-password/);
  assert.equal(read(dir, 'ran.txt'), 'run . larakit:user --name Ada --email ada@example.com [new-password]\n');
  assert.match(read(dir, 'admin/admin.go'), /SuperAdmins: \[\]string\{"7"\}/);

  // The email has an account: without anyone to ask, that account keeps its password and isn't promoted.
  const taken = app(panel);
  const refused = run(taken, ada, { STUB_FAIL: 'another account uses ada@example.com. Their id is 3.' });
  assert.equal(refused.code, 1);
  assert.match(refused.out, /✗ {2}User added +ada@example\.com has an account already\./);
  assert.match(refused.out, /Nothing changed\. npx larakit user reset --super-admin/);
  assert.equal(read(taken, 'admin/admin.go'), panel);

  const none = app('package admin\n');
  assert.match(run(none, ada).out, /has no list of super admins/);
  assert.match(run(none, ['make', 'user', '--super-admin']).out, /has no list of super admins/);
  assert.match(run(dir, ['make', 'user', '--super-admin', '--email', 'a@b.co', '--password', 'new-password']).out, /Pass --name, --email/);
  assert.throws(() => read(none, 'ran.txt'));
});

test('user reset says what is wrong', () => {
  const dir = app();
  assert.match(cli(dir, []).out, /Pass --email, and the new password/);
  assert.match(cli(dir, ['--email', 'ada', '--password', 'new-password']).out, /"ada" is not an email address/);
  assert.match(cli(dir, ['--email', 'ada@example.com', '--password', 'short']).out, /at least 8 characters/);
  assert.throws(() => read(dir, 'ran.txt'));
  const failed = cli(dir, ['--email', 'cy@example.com', '--password', 'new-password'], { STUB_FAIL: 'no account uses cy@example.com' });
  assert.equal(failed.code, 1);
  assert.match(failed.out, /✗ {2}Password changed +No account uses cy@example\.com\. Add one with npx larakit make user\./);

  for (const old of ['flag provided but not defined: -reset', "error: unexpected argument '--reset' found"]) {
    assert.match(userProblem(old, 'a@b.co'), /larakit@latest upgrade/);
  }
  assert.match(userProblem('dial error: connection refused', 'a@b.co'), /^Can't connect to the database/);
});

test('a table that is there already says the database may be another app\'s', () => {
  const pg = 'Migrating `0001_create_users_table`...\nmigration `0001_create_users_table` failed: ERROR: relation "users" already exists (SQLSTATE 42P07)\nexit status 1';
  const { reason, advice } = migrationProblem(pg, { DATABASE_URL: 'postgres://me:secret@127.0.0.1/laravel?sslmode=disable' }, 'go run . migrate');
  assert.match(reason, /^migration `0001_create_users_table` failed: ERROR: relation "users" already exists/);
  assert.match(advice[0], /^The database "laravel" already has a table "users"/);
  assert.match(advice[1], /go run \. migrate:fresh deletes ALL its tables/);
  assert.doesNotMatch(advice.join(), /secret/);

  for (const text of ["Error 1050 (42S01): Table 'users' already exists", 'SQL logic error: table "users" already exists (1)', 'table users already exists']) {
    assert.match(migrationProblem(text, { DB_DATABASE: 'shop' }, 'cargo run -- migrate').advice[0], /"shop" already has a table "users"/, text);
  }
  assert.deepEqual(migrationProblem('migration `x` failed: syntax error', {}, 'go run . migrate').advice, []);
});
