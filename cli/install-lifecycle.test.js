import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const matrix = process.env.LARAKIT_INSTALL_MATRIX;
const suites = {
  go: { tag: 'v0.5.0', old: 'v0.4.0', panel: 'admin/admin.go', app: 'bootstrap/app.go', manifest: 'go.mod', lock: 'go.sum' },
  rust: { tag: 'v0.5.0', old: 'v0.4.0', panel: 'src/admin.rs', app: 'src/app.rs', manifest: 'Cargo.toml', lock: 'Cargo.lock' },
};
const repo = resolve(import.meta.dirname, '..');
const run = (cwd, cmd, args, vars = {}) => {
  const result = spawnSync(cmd, args, {
    cwd, encoding: 'utf8', env: { ...process.env, ...vars }, timeout: 8 * 60_000, maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  return { code: result.status, out: result.stdout + result.stderr };
};
const ok = (result) => {
  assert.equal(result.code, 0, result.out);
  return result.out;
};

for (const [lang, config] of Object.entries(suites)) {
  test(`packed CLI installs into the official Laravel ${lang} starter`, {
    skip: matrix !== 'all' && matrix !== lang,
    timeout: 20 * 60_000,
  }, () => {
    const work = mkdtempSync(join(tmpdir(), 'larakit-installer-ci-'));
    try {
      const remote = `https://github.com/laravel/${lang}.git`;
      const clone = (tag, name) => {
        const dir = join(work, name);
        ok(run(work, 'git', ['clone', '--quiet', '--depth', '1', '--branch', tag, remote, dir]));
        return dir;
      };
      const archive = join(work, 'cli.tgz');
      ok(run(join(repo, 'cli'), 'bun', ['pm', 'pack', '--filename', archive, '--quiet']));
      // The packed files alone, as npm would install them: a file missing from "files" fails here.
      ok(run(work, 'tar', ['-xzf', archive]));
      const install = (dir, args, env) => run(dir, process.execPath, [join(work, 'package', 'larakit.js'), 'install', ...args], env);

      const legacy = clone(config.old, 'legacy');
      const rejected = install(legacy, ['--yes']);
      assert.notEqual(rejected.code, 0);
      assert.match(rejected.out, /Larakit needs Laravel .* 0\.5\.x; this app uses [v^]?0\.4/);
      assert.equal(ok(run(legacy, 'git', ['status', '--porcelain'])), '');
      assert.equal(existsSync(join(legacy, config.panel)), false);
      assert.equal(existsSync(join(legacy, '.larakit-install.lock')), false);

      const dir = clone(config.tag, 'current');
      const path = (file) => join(dir, file);
      const read = (file) => readFileSync(path(file), 'utf8');
      const app = read(config.app);
      const manifest = read(config.manifest);
      // Configure the official starter for an isolated SQLite file. The installer uses these
      // settings as-is and exercises the framework's real migrations and database driver.
      if (lang === 'go') {
        writeFileSync(path(config.app), app.replace('db/postgres', 'db/sqlite').replace('postgres.Driver', 'sqlite.Driver'));
        ok(run(dir, 'go', ['mod', 'tidy']));
      }
      else writeFileSync(path(config.manifest), manifest.replace('database-postgres', 'database-sqlite'));
      const db = path('database/installer.sqlite');
      writeFileSync(db, '');
      const env = { APP_ENV: 'local', DATABASE_URL: 'sqlite:database/installer.sqlite', ...(lang === 'rust' ? { DB_CONNECTION: 'sqlite' } : {}) };
      const opts = ['--yes', '--roles', '--path', '/office', '--admin-email', 'ada@example.com', '--admin-password', 'correct-horse-1'];
      // @larakit/core and @larakit/react come from npm, or from this checkout with --local.
      if (process.env.LARAKIT_INSTALL_LOCAL === '1') opts.push('--local', repo);
      const files = [config.app, config.manifest, 'package.json', 'resources/js/app.tsx', 'resources/css/app.css', 'vite.config.ts'];

      const before = files.map(read);
      const failureFile = path(lang === 'go' ? 'main.go' : 'src/main.rs');
      const validMain = readFileSync(failureFile);
      writeFileSync(failureFile, 'intentional compiler error');
      const failed = install(dir, opts, env);
      assert.notEqual(failed.code, 0);
      assert.match(failed.out, /✗ {2}Built/);
      assert.match(failed.out, /All changes were rolled back\./);
      assert.deepEqual(files.map(read), before);
      assert.equal(existsSync(path(config.panel)), false);
      assert.equal(existsSync(path('resources/js/pages/larakit')), false);
      assert.equal(existsSync(path('.env')), false);
      writeFileSync(failureFile, validMain);

      // A database that can't be reached leaves the panel installed; install runs again later.
      const unreachable = { ...env, DATABASE_URL: 'sqlite:/nonexistent/larakit/installer.sqlite' };
      const first = ok(install(dir, opts, unreachable));
      assert.match(first, /✓ {2}Larakit added/);
      assert.match(first, /✓ {2}Frontend ready/);
      assert.match(first, /▲ {2}Database skipped +Can't connect/);
      assert.match(first, /re-run npx larakit install once the database answers/);
      assert.equal(readFileSync(db).length, 0);
      assert.match(read(config.panel), /Welcome to Larakit/);
      assert.match(read('.env'), /^APP_KEY=base64:/m);
      assert.match(read('resources/js/app.tsx'), /larakit\(\{ components: import\.meta\.glob/);
      assert.ok(existsSync(path('resources/js/pages/larakit/Dashboard.tsx')));

      // In production the migrations wait for a yes, which --yes alone doesn't give.
      const production = ok(install(dir, ['--yes'], { ...env, APP_ENV: 'production' }));
      assert.match(production, /Already there: Larakit, the panel, the frontend\./);
      assert.match(production, /▲ {2}Database skipped/);
      assert.doesNotMatch(production, /Admin created/);
      assert.equal(readFileSync(db).length, 0);

      // A database with another app's tables: the reason, whose it may be, and that there is no admin yet.
      ok(run(dir, 'sqlite3', [db, 'CREATE TABLE users (x)']));
      const taken = install(dir, opts, env);
      assert.equal(taken.code, 1, taken.out);
      assert.match(taken.out, /✗ {2}Database ready .*already exists/);
      assert.match(taken.out, /already has a table "users" that this app's migrations didn't make/);
      assert.match(taken.out, /The first admin, ada@example\.com, was not created\./);
      writeFileSync(db, '');

      const migrated = ok(install(dir, opts, env));
      assert.match(migrated, /Already there: Larakit, the panel, the frontend\./);
      assert.match(migrated, /✓ {2}Database ready +\d+ migrations ran/);
      assert.match(migrated, /✓ {2}Admin created +ada@example\.com · super admin/);
      assert.match(migrated, /Panel ready[\s\S]*Open http:\/\/localhost:\d+\/office/);
      for (const table of ['users', 'larakit_roles', 'larakit_role_permissions', 'larakit_role_users']) {
        assert.equal(ok(run(dir, 'sqlite3', [db, `SELECT name FROM sqlite_master WHERE type='table' AND name='${table}'`])), table + '\n');
      }
      const state = [...files, config.panel, '.env'].map(read);

      const again = ok(install(dir, ['--yes'], env));
      assert.match(again, /✓ {2}Database ready +no pending migrations/);
      assert.doesNotMatch(again, /Admin created/);
      assert.deepEqual([...files, config.panel, '.env'].map(read), state);
      assert.equal(existsSync(path('.larakit-install.lock')), false);

      // The admin's email has an account that isn't a super admin, such as one from before roles: install makes
      // that account the super admin, or nobody could see anything in the panel.
      writeFileSync(path(config.panel), read(config.panel).replace(/(SuperAdmins: \[\]string\{|super_admins\(\[)[^}\]]*/, '$1'));
      const existing = ok(install(dir, opts, env));
      assert.match(existing, /▲ {2}Admin exists +ada@example\.com had an account already; it is the super admin\./);
      assert.deepEqual([...files, config.panel, '.env'].map(read), state);

      // A password written to the table by hand: the doctor finds it, user reset hashes a new one.
      const command = (...args) => (lang === 'go' ? run(dir, 'go', ['run', '.', ...args], env) : run(dir, 'cargo', ['run', '--quiet', '--', ...args], env));
      const user = (...args) => run(dir, process.execPath, [join(work, 'package', 'larakit.js'), 'user', 'reset', ...args], env);
      const stored = () => ok(run(dir, 'sqlite3', [db, 'SELECT password FROM users']));
      ok(run(dir, 'sqlite3', [db, "UPDATE users SET password = 'plain-text'"]));
      assert.match(command('larakit:doctor').out, /1 person can't sign in, as their password isn't hashed \(id 1\)/);
      assert.match(ok(user('--email', 'ada@example.com', '--password', 'battery-staple-2', '--super-admin')), /✓ {2}Password changed +ada@example\.com · super admin/);
      assert.match(stored(), /^\$2y\$/);
      assert.match(command('larakit:doctor').out, /1 person can sign in/);
      assert.deepEqual([...files, config.panel, '.env'].map(read), state);
      const unknown = user('--email', 'cy@example.com', '--password', 'battery-staple-2');
      assert.equal(unknown.code, 1, unknown.out);
      assert.match(unknown.out, /No account uses cy@example\.com/);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  });
}
