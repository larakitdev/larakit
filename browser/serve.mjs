// Starts the test application of one language in production mode, with a new database:
//
//   node serve.mjs go 8911
//
// `bun run build` must have run first. Everything the application writes is in browser/.run/<language>.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [lang, port] = process.argv.slice(2);
if (!['go', 'rust'].includes(lang) || !/^\d+$/.test(port ?? '')) throw new Error('usage: node serve.mjs go|rust <port>');

const here = import.meta.dirname, repo = resolve(here, '..');
if (!existsSync(join(here, 'public/build/manifest.json'))) throw new Error('run `bun run build` in browser/ first');

const run = (cwd, command, args, env) => {
  const { status, error } = spawnSync(command, args, { cwd, stdio: 'inherit', env });
  if (error) throw error;
  if (status !== 0) process.exit(status ?? 1);
};

const base = join(here, '.run', lang), program = join(here, '.run', `${lang}-app`);
rmSync(base, { recursive: true, force: true });
mkdirSync(join(base, 'storage/app/public'), { recursive: true });
mkdirSync(join(base, 'storage/logs'), { recursive: true });
cpSync(join(here, 'public'), join(base, 'public'), { recursive: true });

if (lang === 'go') run(join(repo, 'go'), 'go', ['build', '-o', program, './internal/browserapp'], process.env);
else {
  run(join(repo, 'rust'), 'cargo', ['build', '--example', 'browserapp'], process.env);
  const target = process.env.CARGO_TARGET_DIR ?? join(repo, 'rust/target');
  cpSync(join(target, 'debug/examples/browserapp'), program);
  // Laravel for Rust reads the views from disk; the Go program has them inside.
  cpSync(join(repo, 'rust/tests/browserapp/app.html'), join(base, 'resources/views/app.html'));
}

const database = join(base, 'database.sqlite');
writeFileSync(database, '');
const env = {
  ...process.env,
  APP_ENV: 'production', APP_DEBUG: 'false', APP_KEY: 'base64:' + randomBytes(32).toString('base64'),
  APP_URL: `http://localhost:${port}`, APP_BASE_PATH: base,
  ...(lang === 'rust' ? { DB_CONNECTION: 'sqlite' } : {}), DATABASE_URL: `sqlite:${database}`,
  SESSION_DRIVER: 'cookie', SESSION_SECURE_COOKIE: 'false', CACHE_STORE: 'memory', QUEUE_CONNECTION: 'sync', MAIL_MAILER: 'log', LOG_CHANNEL: 'stderr', LOG_LEVEL: 'warn',
  SERVER_HOST: '127.0.0.1', SERVER_PORT: port,
};
run(base, program, ['migrate', '--force'], env);

const server = spawn(program, ['serve'], { cwd: base, stdio: 'inherit', env });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', (code) => process.exit(code ?? 0));
