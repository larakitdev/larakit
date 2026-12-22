// `larakit user reset`, a new password for someone who signs in to the panel, and `larakit make user --super-admin`.
// The app's own larakit:user does the work, which hashes the password as the app does.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { appCommand } from './app.js';
import { addSuperAdmin, panelFile } from './install.js';
import { detectLang } from './make.js';
import { UNREACHABLE, emailProblem, password as randomPassword, run } from './setup.js';
import { ask, bold, createView, firstLine, gray, interactive, mint } from './view.js';

const short = (v) => ([...v].length >= 8 ? '' : 'Use at least 8 characters.');

/** One line on why the app's larakit:user failed, from all it printed. */
export function userProblem(output, email) {
  if (/no account uses/i.test(output)) return `No account uses ${email}. Add one with npx larakit make user.`;
  if (/flag provided but not defined: -reset|unexpected argument '--reset'/.test(output)) {
    return "The app's Larakit has no larakit:user --reset yet. Run npx larakit@latest upgrade first.";
  }
  if (/no sign-in page of its own/.test(output)) return "The panel has no sign-in page of its own, so its passwords aren't Larakit's to change.";
  if (UNREACHABLE.test(output)) return "Can't connect to the database. Check DATABASE_URL or DB_* in .env.";
  return firstLine(output);
}

/**
 * Asks for what the flags leave out and checks it: the email, the password (Enter for a random one) and, for a new
 * user, the name. Nothing has run yet, so what is wrong here changes nothing.
 */
async function answers(dir, lang, values, { reset }) {
  const tty = interactive();
  // Without a list of super admins in the panel file there is nowhere to add one: say so before anything changes.
  if (values['super-admin'] && addSuperAdmin(dir, lang, '0') === undefined) {
    throw new Error(`${panelFile(lang)} has no list of super admins that larakit can change. Turn roles on with larakit roles install, or leave --super-admin out.`);
  }
  // LARAKIT_USER_PASSWORD keeps the password out of the shell history and the process list, unlike the flag.
  let password = values.password ?? (process.env.LARAKIT_USER_PASSWORD || undefined);
  let email = values.email?.trim(), name = values.name?.trim();
  if (!tty && (!email || password === undefined || !reset && !name)) {
    throw new Error(`Pass ${reset ? '--email' : '--name, --email'}, and the ${reset ? 'new ' : ''}password in LARAKIT_USER_PASSWORD or --password, in a terminal nobody answers.`);
  }
  if (email && emailProblem(email)) throw new Error(`"${email}" is not an email address.`);
  if (password !== undefined && short(password)) throw new Error('The password needs at least 8 characters.');

  const view = createView();
  view.intro('User', reset ? 'A new password for someone who signs in' : 'Someone who signs in, as a super admin');
  if (!reset) name ||= (await ask(view, { question: 'Name', check: (v) => (v.trim() ? '' : 'Enter a name.') })).trim();
  email ||= (await ask(view, { question: 'Email', check: emailProblem })).trim();
  let generated = false;
  if (password === undefined) {
    password = await ask(view, { question: reset ? 'New password' : 'Password', kind: 'secret', fallback: 'random', check: (v) => (v === 'random' ? '' : short(v)) });
    generated = password === 'random';
    if (generated) password = randomPassword();
  }
  return { view, tty, name, email, password, generated };
}

/** Runs the app's larakit:user and gives what it printed. The password goes in the environment. */
function larakitUser(dir, options) {
  const { program, args, env } = appCommand(dir, 'larakit:user', options);
  return run(dir, program, args, { env });
}

/** Adds the user whose id `out` ends with to the super admins of the panel file. Answers a step's detail. */
async function promote(dir, lang, email, out) {
  const id = out.match(/Their id is (\S+?)\.?\s*$/m)?.[1];
  const text = id && addSuperAdmin(dir, lang, id);
  if (!text) return { detail: `${email}, but larakit couldn't add them to the super admins in ${panelFile(lang)}.` };
  writeFileSync(join(dir, panelFile(lang)), text);
  if (lang === 'go') await run(dir, 'gofmt', ['-w', panelFile(lang)]);
  return `${email} · super admin`;
}

/** Runs larakit user reset in the app in dir. Answers the exit code. */
export async function resetUser(dir, values) {
  const lang = detectLang(dir, values.lang);
  const given = await answers(dir, lang, values, { reset: true });
  return change(dir, lang, given, values['super-admin']);
}

/** Gives the account a new password, and with `superAdmin` a place in the super admins. */
async function change(dir, lang, { view, email, password, generated }, superAdmin) {
  try {
    await view.step('Password changed', async () => {
      const out = await larakitUser(dir, { lang, email, password, reset: true })
        .catch((error) => { throw new Error(userProblem(error.message, email)); });
      return superAdmin ? promote(dir, lang, email, out) : email;
    });
  } catch {
    return 1;
  }
  if (generated) view.line(`Password of ${bold(email)}: ${mint(password)}  ${gray('(shown once)')}`);
  view.outro(superAdmin ? `Restart the app: ${panelFile(lang)} changed.` : 'They can sign in with it now. Where they were signed in, they no longer are.');
  return 0;
}

/**
 * Runs larakit make user --super-admin in the app in dir: adds the user and puts their id in the panel file. The CLI
 * asks here, and not the app's command as make user does, because it needs the id that command prints.
 */
export async function makeSuperAdmin(dir, values) {
  const lang = detectLang(dir, values.lang);
  const given = await answers(dir, lang, values, { reset: false });
  const { view, tty, name, email, password, generated } = given;
  let taken = false;
  try {
    await view.step('User added', async () => {
      let out;
      try {
        out = await larakitUser(dir, { lang, name, email, password });
      } catch (error) {
        taken = /another account uses/i.test(error.message);
        throw new Error(taken ? `${email} has an account already.` : userProblem(error.message, email));
      }
      return promote(dir, lang, email, out);
    });
  } catch {
    if (!taken) return 1;
    if (tty && await ask(view, { question: 'Give that account this password and make it a super admin?', kind: 'confirm', fallback: false })) {
      return change(dir, lang, given, true);
    }
    view.outro('Nothing changed. npx larakit user reset --super-admin gives that account a new password and makes it a super admin.');
    return 1;
  }
  if (generated) view.line(`Password of ${bold(email)}: ${mint(password)}  ${gray('(shown once)')}`);
  view.outro(`Restart the app: ${panelFile(lang)} changed.`);
  return 0;
}
