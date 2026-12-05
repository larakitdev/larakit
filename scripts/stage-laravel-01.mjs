import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.length !== 3) throw new Error('Usage: node scripts/stage-laravel-01.mjs <new staging directory>');
const source = fileURLToPath(new URL('../rust/', import.meta.url));
const target = resolve(process.argv[2]);
mkdirSync(target);
for (const file of ['Cargo.toml', 'Cargo.lock', 'LICENSE', 'README.md', 'src', 'assets', 'packed', 'locales', 'migrations', 'build.rs', 'tests']) {
  cpSync(join(source, file), join(target, file), { recursive: true });
}

function adapt(file, pattern, replacement, expected) {
  const path = join(target, file);
  const source = readFileSync(path, 'utf8');
  if ([...source.matchAll(pattern)].length !== expected) throw new Error(`Update the Laravel 0.1 adapter for ${file}`);
  writeFileSync(path, source.replace(pattern, replacement));
}

adapt('Cargo.toml', /^name = "larakit"$/gm, 'name = "larakit-laravel-01"', 1);
adapt('Cargo.toml', /^\[package.metadata.docs.rs\]$/gm, '[lib]\nname = "larakit"\n\n[package.metadata.docs.rs]', 1);
adapt('Cargo.toml', /^(laravel-rust|laravel_http)( = .*version = )"0\.2"/gm, '$1$2"0.1.2"', 3);

for (const [file, name] of [['src/lib.rs', 'role_migrations'], ['tests/testapp/app.rs', 'migrations']]) {
  adapt(file, /laravel::db::migrations!\(fn (\w+) = ("[^"]+")\);/g,
    (_, fnName, path) => {
      if (fnName !== name) throw new Error(`Unexpected migration function in ${file}`);
      return `fn ${fnName}() -> laravel::db::Migrations {\n    laravel::db::migrations!(${path})\n}`;
    }, 1);
}
