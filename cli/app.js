import { spawn } from 'node:child_process';
import { detectLang } from './make.js';

/** The program and arguments that run one of the panel's commands in the app in cwd. */
export function appCommand(cwd, name, { lang, ...options } = {}) {
  const args = [name];
  for (const key of ['name', 'email']) {
    if (options[key] !== undefined) args.push(`--${key}`, options[key]);
  }
  if (options.reset) args.push('--reset');
  // The password goes in the environment: arguments show in the process list.
  const command = detectLang(cwd, lang) === 'go'
    ? { program: 'go', args: ['run', '.', ...args] }
    : { program: 'cargo', args: ['run', '--quiet', '--', ...args] };
  return options.password !== undefined ? { ...command, env: { LARAKIT_USER_PASSWORD: options.password } } : command;
}

/** Runs one of the panel's commands in the app in cwd, so that it can ask its questions. */
export function runApp(cwd, name, options) {
  const { program, args, env } = appCommand(cwd, name, options);
  return new Promise((done, fail) => {
    const child = spawn(program, args, { cwd, stdio: 'inherit', env: env ? { ...process.env, ...env } : process.env });
    child.on('error', (e) => fail(e.code === 'ENOENT' ? new Error(`${program} is not installed or not on PATH.`) : e));
    child.on('exit', (code) => done(code ?? 1));
  });
}
