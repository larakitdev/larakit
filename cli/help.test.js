import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ARGS, COMMANDS, DETAILS, checkWords, subcommands } from './help.js';

// An empty directory: no command may get as far as looking for a project.
const work = mkdtempSync(join(tmpdir(), 'larakit-help-'));
after(() => rmSync(work, { recursive: true }));
const cli = (...args) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), ...args], { cwd: work, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};

/** Each message about the command line is one line that ends with the help page to read. */
const oneLine = (args, pattern) => {
  const { code, out } = cli(...args);
  assert.equal(code, 2, `larakit ${args.join(' ')}: ${out}`);
  assert.equal(out.trim().split('\n').length, 1, `larakit ${args.join(' ')}: ${out}`);
  assert.doesNotMatch(out, /undefined/, `larakit ${args.join(' ')}: ${out}`);
  assert.match(out, / See larakit help( [a-z]+)?\.\n$/, `larakit ${args.join(' ')}: ${out}`);
  if (pattern) assert.match(out, pattern, `larakit ${args.join(' ')}: ${out}`);
};

test('every command has its words and its help page', () => {
  for (const [name] of COMMANDS) {
    assert.ok(DETAILS[name], name);
    assert.ok(ARGS[name] || subcommands(name), name);
  }
});

test('help make names the folders a resource and its pages go in', () => {
  assert.match(DETAILS.make, /admin\/resources\/<name>\/ \(resource\.go, table\.go and form\.go\)/);
  assert.match(DETAILS.make, /src\/admin\/resources\/<name>\/ \(mod\.rs, table\.rs and form\.rs\)/);
  assert.match(DETAILS.make, /--model <Model>/);
  assert.match(DETAILS.make, /pages\/<type>\.go or\s+pages\/<type>\.rs/);
  assert.doesNotMatch(DETAILS.make, /writes only/);
});

test('help discover names the file it writes and the folders it reads', () => {
  assert.match(DETAILS.discover, /admin\/discovered\.go/);
  assert.match(DETAILS.discover, /src\/admin\/discovered\.rs/);
  assert.match(DETAILS.discover, /--dry-run/);
  assert.match(DETAILS.make, /larakit help discover/);
  assert.match(cli('help', 'discover').out, /larakit discover \[--dry-run\]/);
  assert.match(cli('help').out, /discover +List the resources, pages and widgets/);
});

test('a group without its command names the commands it has', () => {
  for (const [name] of COMMANDS.filter(([name]) => subcommands(name))) {
    oneLine([name], new RegExp(`^larakit ${name} needs (one of [a-z]+(, [a-z]+)* or [a-z]+|its command, [a-z]+)\\. `));
  }
  oneLine(['make'], /^larakit make needs one of resource, page, widget or user\. See larakit help make\.$/m);
});

test("a group's command the CLI doesn't have gets the closest one", () => {
  for (const [name] of COMMANDS.filter(([name]) => subcommands(name))) oneLine([name, 'nope'], /^Unknown command /);
  oneLine(['make', 'foo', 'X'], /^Unknown command make foo\. See larakit help make\.$/m);
  oneLine(['make', 'resorce', 'Post'], /Did you mean larakit make resource\?/);
  oneLine(['plugin', 'ad', 'x'], /Did you mean larakit plugin add\?/);
});

test('a missing word is named', () => {
  for (const [command, [fewest, , what]] of Object.entries(ARGS)) {
    if (fewest) oneLine(command.split(' '), new RegExp(`^larakit ${command} needs `));
    assert.ok(!fewest || what, command);
  }
  oneLine(['plugin', 'add'], /^larakit plugin add needs what to add: .*See larakit help plugin\.$/m);
  oneLine(['make', 'resource'], /^larakit make resource needs a name, such as larakit make resource Post\./);
});

test('a word too many is named', () => {
  for (const [command, [, most]] of Object.entries(ARGS)) {
    if (most !== Infinity) {
      const words = [...command.split(' '), ...Array(most).fill('A'), 'extra'];
      oneLine(words, new RegExp(`^larakit ${command} doesn't take extra\\.`));
    }
  }
});

test("a command the CLI doesn't have still gets one line", () => {
  oneLine(['doct'], /^Unknown command doct\. Did you mean larakit doctor\? See larakit help\.$/m);
  oneLine(['make', 'resource', 'Post', '--bogus'], /^Unknown option --bogus for larakit make\./);
});

test('a command outside a project says so in the same words everywhere', () => {
  for (const args of [['doctor'], ['discover'], ['upgrade', '--yes'], ['make', 'user'], ['make', 'resource', 'Post']]) {
    const { code, out } = cli(...args);
    assert.notEqual(code, 0, args.join(' '));
    assert.match(out, /This is not a Laravel Go or Rust project: run larakit in the project's directory\./, args.join(' '));
  }
});

test('hooks publish still says what took its place', () => {
  assert.match(cli('hooks', 'publish').out, /no longer has/);
});

test('in a terminal, a command that asks for a missing word asks in place of the line', () => {
  for (const words of [['make'], ['make', 'resource'], ['make', 'page'], ['make', 'widget'], ['plugin', 'new']]) {
    assert.equal(checkWords(words, { ask: true }), undefined, words.join(' '));
    assert.match(checkWords(words), /needs/, words.join(' '));
  }
  // What can't be asked is still said: a command it doesn't have, a word too many, a word that isn't asked for.
  assert.match(checkWords(['make', 'foo'], { ask: true }), /^Unknown command make foo\./);
  assert.match(checkWords(['doctor', 'extra'], { ask: true }), /doesn't take extra/);
  assert.match(checkWords(['plugin', 'add'], { ask: true }), /needs what to add/);
});
