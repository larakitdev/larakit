import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import {
  closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync,
  readFileSync, realpathSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { confirm, planInstall, VERSION } from './install.js';

const goPackage = 'github.com/larakitdev/larakit-go';
const frameworkHelp = {
  go: 'https://github.com/laravel/go/releases/tag/v0.2.0',
  rust: 'https://github.com/laravel/rust-framework/releases/tag/v0.2.0',
};
const interactive = () => Boolean(process.stdin.isTTY && process.stdout.isTTY);
const color = (code, text) => process.stdout.isTTY && process.env.TERM !== 'dumb' && !('NO_COLOR' in process.env)
  ? `\x1b[${code}m${text}\x1b[0m` : text;
const elapsed = (since) => {
  const ms = Math.round(performance.now() - since);
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
};

function run(cwd, command, args, { inherit = false, limit = 16 * 1024 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: inherit ? [interactive() ? 'inherit' : 'ignore', 'inherit', 'inherit'] : ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '', stderr = '';
    child.stdout?.setEncoding('utf8').on('data', (chunk) => { stdout = (stdout + chunk).slice(-limit); });
    child.stderr?.setEncoding('utf8').on('data', (chunk) => { stderr = (stderr + chunk).slice(-limit); });
    child.once('error', (error) => reject(new Error(error.code === 'ENOENT'
      ? `Cannot find ${command}. Install the project's toolchain and make sure it is on PATH.`
      : `Could not start ${command}: ${error.message}`)));
    child.once('close', (code, signal) => {
      if (code === 0) return resolve(stdout);
      const details = (stderr || stdout).trim().slice(-12000);
      reject(new Error(`${[command, ...args].join(' ')} exited with ${signal ?? code}.${details ? '\n' + details : ''}`));
    });
  });
}

async function step(label, work) {
  const start = performance.now();
  const animated = interactive() && process.env.TERM !== 'dumb';
  let frame = 0;
  const draw = () => process.stdout.write(`\r  ${color(36, '|/-\\'[frame++ % 4])} ${label}`);
  if (!animated) console.log(`  … ${label}`);
  const timer = animated ? setInterval(draw, 90) : undefined;
  if (animated) draw();
  try {
    const result = await work();
    if (animated) process.stdout.write('\r\x1b[2K');
    console.log(`  ${color(32, '✓')} ${label} ${color(90, `(${elapsed(start)})`)}`);
    return result;
  } catch (error) {
    if (animated) process.stdout.write('\r\x1b[2K');
    console.log(`  ${color(31, '×')} ${label} (${elapsed(start)})`);
    throw error;
  } finally {
    clearInterval(timer);
  }
}

function unsupported(lang, current) {
  return new Error(`This installer targets Laravel ${lang === 'go' ? 'Go' : 'Rust'} 0.2.x; the project uses ${current}. Update the framework and its application APIs first: ${frameworkHelp[lang]}`);
}

function localPackage(dir, lang, local) {
  if (local === undefined) return;
  const folder = resolve(dir, local, lang);
  if (!existsSync(join(folder, lang === 'go' ? 'go.mod' : 'Cargo.toml'))) {
    throw new Error(`No Larakit package found in ${folder}. Pass the checkout root to --local.`);
  }
  return realpathSync(folder);
}

async function inspectGo(dir, local) {
  const mod = JSON.parse(await run(dir, 'go', ['mod', 'edit', '-json']));
  const framework = mod.Require?.find(({ Path }) => Path === 'go.laravel.com');
  if (!framework) throw new Error('Add a direct go.laravel.com requirement to go.mod before installing Larakit.');
  if (!/^v0\.2\./.test(framework.Version)) throw unsupported('go', framework.Version);

  const dep = mod.Require?.find(({ Path }) => Path === goPackage);
  const replacement = mod.Replace?.find(({ Old }) => Old.Path === goPackage && (!Old.Version || Old.Version === dep?.Version));
  if (local && (dep || replacement) && (!replacement || replacement.New.Version || resolve(dir, replacement.New.Path) !== local)) {
    throw new Error('go.mod already configures Larakit. Edit the existing requirement or replacement before using --local.');
  }
  const env = JSON.parse(await run(dir, 'go', ['env', '-json', 'GOWORK', 'GOFLAGS']));
  if (/(?:^|\s)-modfile(?:=|\s)/.test(env.GOFLAGS)) {
    throw new Error('GOFLAGS selects an alternate module file. Run the installer with the application go.mod selected.');
  }
  const workspace = env.GOWORK && env.GOWORK !== 'off' ? env.GOWORK : undefined;
  const vendor = existsSync(join(workspace ? dirname(workspace) : dir, 'vendor', 'modules.txt'));
  const modFlags = /(?:^|\s)-mod(?:=|\s)/.test(env.GOFLAGS) || workspace || vendor ? [] : ['-mod=mod'];
  if (!dep && vendor) {
    throw new Error('This project uses vendored dependencies. Add Larakit and refresh the vendor directory before installing the panel.');
  }
  return {
    dependency: dep,
    files: ['go.mod', 'go.sum', ...(workspace ? [workspace + '.sum'] : [])],
    async add() {
      if (replacement || local) {
        const args = ['mod', 'edit', '-require=' + goPackage + '@v0.0.0'];
        if (!replacement) args.push('-replace=' + goPackage + '=' + local);
        await run(dir, 'go', args);
        await run(dir, 'go', ['get', goPackage + '@v0.0.0']);
      } else {
        await run(dir, 'go', ['get', goPackage + '@v' + VERSION]);
      }
    },
    async build(binary) {
      const selected = JSON.parse(await run(dir, 'go', ['list', '-m', '-json', 'go.laravel.com']));
      const version = selected.Replace?.Version || selected.Version;
      if (!/^v0\.2\./.test(version)) throw unsupported('go', version);
      await run(dir, 'go', ['build', ...modFlags, '-o', binary, '.']);
    },
    migrate: (binary) => run(dir, binary, ['migrate'], { inherit: true }),
    manual: 'go run . migrate',
  };
}

async function inspectRust(dir, local) {
  const metadata = JSON.parse(await run(dir, 'cargo', ['metadata', '--format-version', '1', '--no-deps']));
  const manifest = realpathSync(join(dir, 'Cargo.toml'));
  const pkg = metadata.packages.find((entry) => realpathSync(entry.manifest_path) === manifest);
  if (!pkg) throw new Error('Run Larakit from the Laravel application crate, where src/app.rs and Cargo.toml live.');
  const primary = (name) => pkg.dependencies.find((d) => d.name === name && !d.kind && !d.target);
  const framework = primary('laravel-rust');
  if (!framework) throw new Error('The application needs a normal laravel-rust dependency in Cargo.toml.');
  const fixed = framework.req.match(/^[=~^]?\s*(\d+)\.(\d+)(?:\.[\d*]+)?$/);
  if (fixed && (fixed[1] !== '0' || fixed[2] !== '2')) throw unsupported('rust', framework.req);

  const dep = primary('larakit');
  // The old installer wrote this exact registry dependency alongside a generated panel.
  const oldManifest = /^larakit[ \t]*=[ \t]*"0\.3\.0"[ \t]*\r?$/m.test(readFileSync(manifest, 'utf8'));
  const generatedPanel = join(dir, 'src/admin.rs');
  const repair = !local && !dep?.rename && dep?.req === '^0.3.0'
    && dep.source === 'registry+https://github.com/rust-lang/crates.io-index' && oldManifest
    && existsSync(generatedPanel) && readFileSync(generatedPanel, 'utf8').includes('Created by larakit install.');
  if (dep?.optional) throw new Error('The existing larakit dependency is optional. Enable it unconditionally before installing the panel.');
  if (local && dep && (!dep.path || realpathSync(dep.path) !== local)) {
    throw new Error('Cargo.toml already configures Larakit. Edit the existing dependency before using --local.');
  }
  const bins = pkg.targets.filter((target) => target.kind.includes('bin'));
  const bin = pkg.default_run ?? (bins.length === 1 ? bins[0].name : undefined);
  if (!bins.length) throw new Error('No application binary found. Add a Laravel executable target to Cargo.toml.');
  const packageArgs = ['--package', pkg.name];
  const runArgs = [...packageArgs, ...(bin ? ['--bin', bin] : [])];
  return {
    dependency: dep,
    repair,
    rustDependency: dep?.rename,
    files: ['Cargo.toml', join(metadata.workspace_root, 'Cargo.lock')],
    add: () => run(dir, 'cargo', ['add', ...packageArgs, ...(local ? ['larakit', '--path', local] : ['larakit@=' + VERSION])]),
    build: () => run(dir, 'cargo', ['build', ...packageArgs, ...(bin ? ['--bin', bin] : ['--bins'])]),
    migrate: () => run(dir, 'cargo', ['run', '--quiet', ...runArgs, '--', 'migrate'], { inherit: true }),
    canMigrate: Boolean(bin),
    manual: bin ? 'cargo run -- migrate' : 'cargo run --bin <application> -- migrate',
  };
}

function snapshot(paths) {
  return [...new Set(paths)].map((path) => {
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (stat && !stat.isFile()) throw new Error(`Expected a regular file at ${path}.`);
    return { path, original: stat ? readFileSync(path) : undefined };
  });
}

function restore(snapshots) {
  for (const { path, original } of snapshots) {
    if (original === undefined) rmSync(path, { force: true });
    else if (!existsSync(path) || !readFileSync(path).equals(original)) writeFileSync(path, original);
  }
}

export async function installProject(dir, options, values, withWarning) {
  const start = performance.now();
  let plan = planInstall(dir, options);
  if (plan.manual.length) throw new Error(plan.manual.join('\n'));
  if (!values.yes && !interactive()) throw new Error('Add --yes to approve project changes in a non-interactive terminal.');

  const local = localPackage(dir, plan.lang, options.local);
  console.log(`\n  ${color(1, 'Larakit')}  ${plan.lang === 'go' ? 'Laravel Go' : 'Laravel Rust'}\n`);
  const lock = join(dir, '.larakit-install.lock');
  let fd;
  try {
    fd = openSync(lock, 'wx');
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Another installation is in progress. If it was interrupted, remove the stale .larakit-install.lock before retrying.');
    throw error;
  }
  let scratch;
  try {
    const tools = await step('Check project and framework', () => plan.lang === 'go' ? inspectGo(dir, local) : inspectRust(dir, local));
    plan = withWarning(planInstall(dir, { ...options, rustDependency: tools.rustDependency }), options);
    if (plan.manual.length) throw new Error(plan.manual.join('\n'));
    if (values.migrate && tools.canMigrate === false) {
      throw new Error(`Configure default-run in Cargo.toml or run ${tools.manual} after installing.`);
    }
    const envExample = join(dir, '.env.example');
    const envFile = join(dir, '.env');
    const example = !existsSync(envFile) && existsSync(envExample) ? readFileSync(envExample, 'utf8') : '';
    // Only bootstrap a fresh environment with the standard empty starter key.
    const initializeEnv = /^APP_KEY=[ \t]*\r?$/m.test(example)
      && [...example.matchAll(/^\s*(?:export\s+)?APP_KEY\s*=/gm)].length === 1;
    const paths = [...plan.changes.map((c) => c.file), ...(initializeEnv ? ['.env'] : [])];
    const resolveDependency = !tools.dependency || tools.repair;
    if (paths.length || resolveDependency) {
      console.log('  Project changes');
      for (const file of paths) console.log(`    ${existsSync(join(dir, file)) ? 'Update' : 'Create'}  ${file}`);
      if (tools.repair) console.log(`    Update  Larakit 0.3.0 → ${VERSION} (missing registry release)`);
      else if (resolveDependency) console.log(`    Add     Larakit ${local ? '(local checkout)' : VERSION}`);
      console.log(`    Resolve ${plan.lang === 'go' ? 'go.mod and go.sum' : 'Cargo.toml and Cargo.lock'} as needed`);
      if (!values.yes && !(await confirm('Apply these changes and compile the application?', true))) {
        console.log('  Installation cancelled.');
        return 1;
      }
    } else if (!values.yes && !(await confirm('Larakit is already configured. Verify the application build?', true))) {
      return 1;
    }
    const source = new Map(snapshot(paths.map((path) => resolve(dir, path))).map((entry) => [entry.path, entry]));
    const dependencies = snapshot(tools.files.map((path) => resolve(dir, path)));
    const written = [];
    if (plan.lang === 'go') scratch = mkdtempSync(join(tmpdir(), 'larakit-build-'));
    const binary = scratch && join(scratch, process.platform === 'win32' ? 'app.exe' : 'app');
    try {
      if (paths.length) await step('Configure the admin panel', async () => {
        for (const { file, text } of plan.changes) {
          const target = join(dir, file);
          mkdirSync(dirname(target), { recursive: true });
          const before = source.get(target);
          writeFileSync(target, text, { flag: before.original === undefined ? 'wx' : 'w' });
          written.push(before);
        }
        if (initializeEnv) {
          // Keep environment-provided secrets out of files, including the starter's .env.
          const env = process.env.APP_KEY ? example : example.replace(/^APP_KEY=[ \t]*/m, () => 'APP_KEY=base64:' + randomBytes(32).toString('base64'));
          writeFileSync(envFile, env, { mode: 0o600, flag: 'wx' });
          written.push(source.get(envFile));
        }
        const goFiles = paths.filter((file) => file.endsWith('.go'));
        if (goFiles.length) await run(dir, 'gofmt', ['-w', ...goFiles]);
      });
      if (resolveDependency) await step('Resolve Larakit dependencies', tools.add);
      await step('Compile the application', () => tools.build(binary));
    } catch (error) {
      try {
        restore([...written, ...dependencies]);
      } catch (rollbackError) {
        throw new Error(`${error.message}\n  Could not fully roll back the project: ${rollbackError.message}`);
      }
      throw new Error(`${error.message}\n  Installation changes were rolled back. Fix the reported problem and retry.`);
    }

    let migrated = false;
    if (values.migrate || !values['no-migrate'] && !values.yes && interactive() && tools.canMigrate !== false
      && await confirm('Run all pending Laravel migrations against the configured database?', false)) {
      const since = performance.now();
      console.log('\n  Applying pending Laravel migrations');
      try {
        await tools.migrate(binary);
      } catch (error) {
        throw new Error(`${error.message}\n  Larakit is configured. Review the migration output, then retry with larakit install --yes --migrate.`);
      }
      console.log(`  ${color(32, '✓')} Database migrations complete (${elapsed(since)})`);
      migrated = true;
    }
    console.log(`\n  ${color(32, '✓')} Larakit ready${plan.path ? ' at ' + plan.path : ''} (${elapsed(start)})`);
    if (!migrated) console.log(`  Database migrations skipped. Run ${tools.manual} when ready.`);
    if (plan.signIn) console.log('  Add who signs in with npx larakit make user.');
    if (plan.after) console.log('  ' + plan.after);
    return 0;
  } finally {
    if (scratch) rmSync(scratch, { recursive: true, force: true });
    closeSync(fd);
    rmSync(lock);
  }
}
