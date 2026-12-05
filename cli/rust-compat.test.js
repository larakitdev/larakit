import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const version = process.env.LARAKIT_TEST_FRAMEWORK;
test('installer compiles an app with roles and preserves its framework and lockfile on retry',
  { skip: !version }, (t) => {
    const root = mkdtempSync(join(tmpdir(), 'larakit-compat-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const legacy = version.startsWith('0.1.');
    const crate = legacy ? 'larakit-laravel-01' : 'larakit';
    const dir = legacy ? root : join(root, 'app');
    const lockfile = join(root, 'Cargo.lock');
    const framework = `{ version = "=${version}", features = ["database-sqlite"] }`;
    if (!legacy) {
      mkdirSync(dir);
      writeFileSync(join(root, 'Cargo.toml'), `
[workspace]
members = ["app"]
resolver = "3"

[workspace.dependencies]
framework = { package = "laravel-rust", version = "=${version}", features = ["database-sqlite"] }

[profile.dev]
debug = false
`);
    }
    writeFileSync(join(dir, 'Cargo.toml'), `
[package]
name = "compat-app"
version = "0.1.0"
edition = "2024"
rust-version = "1.99"

[dependencies]
${legacy ? `laravel-rust = ${framework}\n\n[profile.dev]\ndebug = false` : 'framework.workspace = true'}
`);
    mkdirSync(join(dir, 'src'));
    mkdirSync(join(dir, 'migrations'));
    writeFileSync(join(dir, 'src/lib.rs'), `${legacy ? '' : 'extern crate framework as laravel;\n'}pub mod app;\n`);
    writeFileSync(join(dir, 'src/app.rs'), `use laravel::Application;
${legacy ? '' : 'laravel::db::migrations!(fn migrations = "migrations");'}
pub fn configure() -> laravel::foundation::ApplicationBuilder {
    Application::configure().with_migrations(${legacy ? 'laravel::db::migrations!("migrations")' : 'migrations()'})
}
`);
    const run = (cmd, ...args) => {
      const result = spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stdout + result.stderr);
      return result.stdout;
    };
    const local = process.env.LARAKIT_TEST_CRATE;
    const install = () => run(process.execPath, join(import.meta.dirname, 'larakit.js'), 'install',
      '--yes', '--roles', '--super', '1', ...(local ? ['--local', local] : []));
    assert.match(install(), /Cargo check passed/);
    const lock = readFileSync(lockfile, 'utf8');
    assert.match(lock, new RegExp(`name = "laravel-rust"\\nversion = "${version.replaceAll('.', '\\.')}"`));
    assert.equal(lock.match(/^name = "laravel-rust"$/gm).length, 1);
    assert.match(lock, new RegExp(`name = "${crate}"`));
    assert.match(install(), /configuration verified/);
    assert.equal(readFileSync(lockfile, 'utf8'), lock);
    if (version === '0.1.6' && local) {
      // Recreate the dependency that the original 0.4.0 installer wrote.
      const manifest = join(dir, 'Cargo.toml');
      const panel = readFileSync(join(dir, 'src/admin.rs'), 'utf8');
      const source = readFileSync(manifest, 'utf8');
      const broken = source.replace(/^larakit = .+$/m, 'larakit = "0.4.0"');
      assert.notEqual(broken, source);
      writeFileSync(manifest, broken);
      const graph = JSON.parse(run('cargo', 'metadata', '--format-version', '1'));
      assert.equal(graph.packages.filter((pkg) => pkg.name === 'laravel-rust').length, 2);
      assert.match(install(), /Larakit installed/);
      assert.equal(readFileSync(join(dir, 'src/admin.rs'), 'utf8'), panel);
      assert.equal(readFileSync(lockfile, 'utf8')
        .match(/^name = "laravel-rust"$/gm).length, 1);
    }

  });
