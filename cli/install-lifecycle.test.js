import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const matrix = process.env.LARAKIT_INSTALL_MATRIX;
const suites = {
  go: { tag: 'v0.2.0', old: 'v0.1.1', panel: 'admin/admin.go', app: 'bootstrap/app.go', manifest: 'go.mod', lock: 'go.sum' },
  rust: { tag: 'v0.2.0', old: 'v0.1.3', panel: 'src/admin.rs', app: 'src/app.rs', manifest: 'Cargo.toml', lock: 'Cargo.lock' },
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
  test(`packed Bun CLI installs into the official Laravel ${lang} starter`, {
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
      const install = (dir, args, env) => run(dir, 'bunx', ['--package', archive, 'larakit', 'install', ...args], env);

      const legacy = clone(config.old, 'legacy');
      const rejected = install(legacy, ['--yes', '--migrate']);
      assert.notEqual(rejected.code, 0);
      assert.match(rejected.out, /installer targets Laravel .* 0\.2\.x/);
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
      if (lang === 'go') writeFileSync(path(config.app), app.replace('db/postgres', 'db/sqlite').replace('postgres.Driver', 'sqlite.Driver'));
      else writeFileSync(path(config.manifest), manifest.replace('database-postgres', 'database-sqlite'));
      const db = path('database/installer.sqlite');
      writeFileSync(db, '');
      const env = { APP_ENV: 'local', DATABASE_URL: 'sqlite:database/installer.sqlite', ...(lang === 'rust' ? { DB_CONNECTION: 'sqlite' } : {}) };
      const opts = ['--yes', '--roles', '--super', '1', '--path', '/office'];
      if (process.env.LARAKIT_INSTALL_LOCAL === '1') opts.push('--local', repo);

      const bootstrap = read(config.app);
      const configuredManifest = read(config.manifest);
      const failureFile = path(lang === 'go' ? 'main.go' : 'src/main.rs');
      const validMain = readFileSync(failureFile);
      writeFileSync(failureFile, 'intentional compiler error');
      const failed = install(dir, opts, env);
      assert.notEqual(failed.code, 0);
      assert.match(failed.out, /Installation changes were rolled back/);
      assert.equal(read(config.app), bootstrap);
      assert.equal(read(config.manifest), configuredManifest);
      assert.equal(existsSync(path(config.panel)), false);
      assert.equal(existsSync(path('.env')), false);
      writeFileSync(failureFile, validMain);

      const first = ok(install(dir, opts, env));
      assert.match(first, /Larakit ready at \/office/);
      assert.match(first, /Database migrations skipped/);
      assert.equal(readFileSync(db).length, 0);
      assert.match(read(config.panel), /Welcome to Larakit/);
      assert.match(read('.env'), /^APP_KEY=base64:/m);
      const state = [config.app, config.panel, config.manifest, config.lock, '.env'].map(read);

      const production = install(dir, ['--yes', '--migrate'], { ...env, APP_ENV: 'production' });
      assert.notEqual(production.code, 0);
      assert.match(production.out, /application is in production/i);
      assert.equal(readFileSync(db).length, 0);

      const badDatabase = install(dir, ['--yes', '--migrate'], { ...env, DATABASE_URL: 'sqlite:database' });
      assert.notEqual(badDatabase.code, 0);
      assert.match(badDatabase.out, /Larakit is configured/);
      assert.equal(readFileSync(db).length, 0);

      const migrated = ok(install(dir, ['--yes', '--migrate'], env));
      assert.match(migrated, /Database migrations complete/);
      assert.match(migrated, /Larakit ready at \/office/);
      for (const table of ['users', 'larakit_roles', 'larakit_role_permissions', 'larakit_role_users']) {
        assert.equal(ok(run(dir, 'sqlite3', [db, `SELECT name FROM sqlite_master WHERE type='table' AND name='${table}'`])), table + '\n');
      }
      if (lang === 'rust' && process.env.LARAKIT_INSTALL_LOCAL !== '1') {
        // Reproduce the exact dependency declaration left by the old installer.
        writeFileSync(path(config.manifest), read(config.manifest).replace(/^larakit = "=[^"]+"/m, 'larakit = "0.3.0"'));
        const repaired = ok(install(dir, ['--yes', '--no-migrate'], env));
        assert.match(repaired, /Update +Larakit 0\.3\.0/);
      }
      const again = ok(install(dir, ['--yes', '--migrate'], env));
      assert.match(again, /No pending migrations found/);
      assert.deepEqual([config.app, config.panel, config.manifest, config.lock, '.env'].map(read), state);
      assert.equal(existsSync(path('.larakit-install.lock')), false);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  });
}
