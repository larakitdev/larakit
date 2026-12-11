import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { after, test } from 'node:test';
import { makeAsking } from './make-ask.js';
import { make } from './make.js';
import { stripAnsi } from './view.js';

const work = mkdtempSync(join(tmpdir(), 'larakit-ask-'));
after(() => rmSync(work, { recursive: true }));

const DOWN = '\x1b[B';
const ENTER = '\r';

let n = 0;
function goApp() {
  const dir = join(work, `go-${n++}`);
  mkdirSync(join(dir, 'models'), { recursive: true });
  writeFileSync(join(dir, 'go.mod'), 'module github.com/acme/shop\n\ngo 1.24\n\nrequire go.laravel.com v0.3.0\n');
  // The models make resource reads.
  writeFileSync(join(dir, 'models/invoice.go'), 'package models\n\ntype Invoice struct {\n\tID     int64\n\tNumber string\n}\n');
  writeFileSync(join(dir, 'models/order.go'), 'package models\n\ntype Order struct {\n\tID     int64\n\tNumber string\n\tPaid   bool\n}\n');
  return dir;
}

/** Runs make as at a terminal, with the keys typed one after another; answers what it gave and what it printed. */
async function asking(cwd, kind, name, values, keys) {
  const input = new PassThrough();
  const output = new PassThrough();
  input.isRaw = false;
  input.setRawMode = (mode) => { input.isRaw = Boolean(mode); };
  output.isTTY = false;
  output.columns = 100;
  let printed = '';
  output.on('data', (chunk) => { printed += chunk.toString('utf8'); });
  keys.forEach((key, i) => setTimeout(() => input.write(key), 15 * (i + 1)));
  try {
    const made = await makeAsking(cwd, kind, name, values, { input, output, interactive: true });
    return { made, printed: stripAnsi(printed) };
  } catch (error) {
    return { error, printed: stripAnsi(printed) };
  }
}

test('make page asks for the name, where it goes and which of the resource\'s pages, then makes it', async () => {
  const dir = goApp();
  make(dir, 'resource', 'Orders');
  const { made, printed, error } = await asking(dir, 'page', undefined, {}, [...'Edit', ENTER, DOWN, ENTER, DOWN, DOWN, ENTER]);
  assert.equal(error, undefined, printed);
  assert.match(printed, /Name for the page/);
  assert.match(printed, /Where does the page go\?/);
  assert.match(printed, /A page of its own in the menu\s+drawn by pages\/Edit\.tsx/);
  assert.match(printed, /orders\s+admin\/resources\/orders\/resource\.go/);
  assert.match(printed, /Which of its pages\?/);
  assert.match(printed, /✓ {2}Which of its pages\?\n│ {2}edit/);
  assert.equal(made.asked, true);
  assert.match(made.text, /Created admin\/resources\/orders\/pages\/edit\.go and resources\/js\/larakit\/components\/orders\/Edit\.tsx \(the edit page of orders\)\./);
  assert.ok(existsSync(join(dir, 'resources/js/larakit/components/orders/Edit.tsx')));

  // Again: the edit page says what draws it now, and view says the resource isn't viewable.
  const again = await asking(dir, 'page', 'Other', { resource: 'orders' }, [DOWN, DOWN, DOWN, ENTER]);
  assert.match(again.printed, /edit\s+drawn by orders\/Edit now/);
  assert.match(again.printed, /view\s+needs Viewable\(\), with a form or an infolist/);
  assert.match(again.made.text, /Created admin\/resources\/orders\/pages\/view\.go/);

  // A page that another component draws is drawn by this one only when the answer is yes.
  const replace = await asking(dir, 'page', 'Other', { resource: 'orders', type: 'edit' }, [ENTER]);
  assert.match(replace.printed, /Draw it with orders\/Other instead of orders\/Edit\?\s+admin\/resources\/orders\/pages\/edit\.go names orders\/Edit/);
  assert.deepEqual(replace.made, { unchanged: true });
  assert.match(readFileSync(join(dir, 'admin/resources/orders/pages/edit.go'), 'utf8'), /"orders\/Edit"/);
});

test('a name make would refuse is said under the box and asked again', async () => {
  const dir = goApp();
  const { made, printed, error } = await asking(dir, 'resource', undefined, {}, [...'Func', ENTER, '\x15', ...'Order', ENTER, ENTER]);
  assert.equal(error, undefined, printed);
  assert.match(printed, /Func can't be a Go resource: its package would be named func, a Go keyword\./);
  assert.match(made.text, /Created admin\/resources\/order\/resource\.go/);
  assert.ok(!existsSync(join(dir, 'admin/resources/func')));

  // A name given on the command line that make would refuse is said, then asked.
  const given = await asking(dir, 'resource', 'String', {}, [...'Strings', ENTER, ENTER]);
  assert.match(given.printed, /▲ {2}String can't be a Go resource: its package would be named string, a name Go predeclares\./);
  assert.match(given.made.text, /Created admin\/resources\/strings\/resource\.go/);
});

test('a file that is there is overwritten only when the answer is yes', async () => {
  const dir = goApp();
  make(dir, 'widget', 'Sales', { stats: true });
  const file = join(dir, 'admin/widgets/sales.go');
  writeFileSync(file, 'package widgets // mine\n');

  const no = await asking(dir, 'widget', 'Sales', { stats: true }, [ENTER]);
  assert.deepEqual(no.made, { unchanged: true });
  assert.match(no.printed, /Overwrite admin\/widgets\/sales\.go\?/);
  assert.match(no.printed, /└ {2}Nothing changed\./);
  assert.equal(readFileSync(file, 'utf8'), 'package widgets // mine\n');

  const yes = await asking(dir, 'widget', 'Sales', { stats: true }, ['y', ENTER]);
  assert.match(yes.made.text, /Created admin\/widgets\/sales\.go/);
  assert.match(readFileSync(file, 'utf8'), /larakit\.Stats/);
});

test('make widget asks how it is drawn', async () => {
  const dir = goApp();
  const { made, printed } = await asking(dir, 'widget', 'Visits', {}, [DOWN, ENTER]);
  assert.match(printed, /How is the widget drawn\?/);
  assert.match(printed, /Drawn by your component\s+widgets\/Visits\.tsx/);
  assert.match(made.text, /Created admin\/widgets\/visits\.go \(go widget "visits"\)\.\nListed it in admin\/discovered\.go\./);
  assert.match(readFileSync(join(dir, 'admin/widgets/visits.go'), 'utf8'), /larakit\.Stats/);
  assert.ok(!existsSync(join(dir, 'resources/js/larakit/components/widgets/Visits.tsx')));
});

test('a resource that is missing is picked from those there, or made first', async () => {
  const dir = goApp();
  make(dir, 'resource', 'Orders');
  const picked = await asking(dir, 'page', 'Edit', { resource: 'order', type: 'edit' }, [ENTER]);
  assert.match(picked.printed, /There is no resource order\. Which resource\?/);
  assert.match(picked.made.text, /the edit page of orders/);

  const first = await asking(dir, 'page', 'List', { resource: 'invoices', type: 'list' }, [DOWN, ENTER, ENTER]);
  assert.match(first.printed, /Make the resource invoices first/);
  assert.match(first.printed, /✓ {2}Which model is the Invoices resource for\?\n│ {2}Invoice/);
  assert.match(first.made.text, /^Created admin\/resources\/invoices\/resource\.go[\s\S]*the list page of invoices/);
  assert.ok(existsSync(join(dir, 'admin/resources/invoices/pages/list.go')));
});

test('a project that is both Go and Rust asks which one', async () => {
  const dir = goApp();
  writeFileSync(join(dir, 'Cargo.toml'), '[dependencies]\nlaravel-rust = "0.3"\n');
  const { made, printed } = await asking(dir, 'page', 'About', {}, [DOWN, ENTER]);
  assert.match(printed, /This project is both Go and Rust\. Which one\?/);
  assert.match(made.text, /Created src\/admin\/pages\/about\.rs/);
});

test('Esc cancels, and nothing changes', async () => {
  const dir = goApp();
  const { error, printed } = await asking(dir, 'resource', undefined, {}, ['\x1b']);
  assert.equal(error?.cancelled, true);
  assert.match(printed, /Cancelled[\s│]*└ {2}Nothing changed\./);
  assert.ok(!existsSync(join(dir, 'admin')));
});

test('without a terminal make takes the flags only, with the same errors', async () => {
  const dir = goApp();
  await assert.rejects(makeAsking(dir, 'page', 'X', { resource: 'nope', type: 'edit' }, { interactive: false }),
    /admin\/resources\/nope\/resource\.go is missing\. Make the resource first \(larakit make resource Nope\)/);
  await assert.rejects(makeAsking(dir, 'resource', 'Func', {}, { interactive: false }), /Func can't be a Go resource/);
  make(dir, 'resource', 'Order');
  assert.match((await makeAsking(dir, 'resource', 'Order', {}, { interactive: false })).text, /is there already\.\nadmin\/discovered\.go lists it already\./);
  writeFileSync(join(dir, 'admin/resources/order/resource.go'), 'package order // mine\n');
  await assert.rejects(makeAsking(dir, 'resource', 'Order', {}, { interactive: false }),
    /admin\/resources\/order\/resource\.go already exists \(pass --force to overwrite\)\./);

  // The command, with stdin and stdout not a terminal.
  const run = (...args) => spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'make', ...args], { cwd: dir, encoding: 'utf8' });
  const noName = run('page');
  assert.equal(noName.status, 2);
  assert.match(noName.stderr, /larakit make page needs a name, such as larakit make page Reports\./);
  const noType = run('page', 'Edit', '--resource', 'order');
  assert.equal(noType.status, 2);
  assert.match(noType.stderr, /Name the page with --type list\|create\|edit\|view\./);
});

test('make resource asks for the model, the one with its name first', async () => {
  const dir = goApp();
  const { made, printed, error } = await asking(dir, 'resource', 'Order', {}, [ENTER]);
  assert.equal(error, undefined, printed);
  assert.match(printed, /Which model is the Order resource for\?\s+its table and form are written from its fields/);
  assert.match(printed, /Invoice\s+models\/invoice\.go/);
  assert.match(printed, /✓ {2}Which model is the Order resource for\?\n│ {2}Order/);
  assert.match(made.text, /Created admin\/resources\/order\/resource\.go \(go resource "order" for Order\), admin\/resources\/order\/table\.go and admin\/resources\/order\/form\.go\./);
  assert.match(readFileSync(join(dir, 'admin/resources/order/table.go'), 'utf8'), /larakit\.IconColumn\("paid"\),/);

  // Another one, picked with the arrows.
  const other = await asking(dir, 'resource', 'Bills', {}, [DOWN, ENTER]);
  assert.match(other.made.text, /\(go resource "bills" for Order\)/);
  assert.match(readFileSync(join(dir, 'admin/resources/bills/resource.go'), 'utf8'), /larakit\.For\[models\.Order\]\("bills", "Bills"\)/);

  // --model is not asked again; one that isn't there is said, then asked.
  const flag = await asking(dir, 'resource', 'Sales', { model: 'Invoice' }, []);
  assert.doesNotMatch(flag.printed, /Which model/);
  assert.match(flag.made.text, /for Invoice\)/);
  const wrong = await asking(dir, 'resource', 'Receipts', { model: 'Receipt' }, [ENTER]);
  assert.match(wrong.printed, /▲ {2}There is no model Receipt\./);
  assert.match(wrong.made.text, /for Invoice\)/);
});

test('without a terminal a resource whose model is not found says which models there are', async () => {
  const dir = goApp();
  await assert.rejects(makeAsking(dir, 'resource', 'Customer', {}, { interactive: false }),
    /There is no model Customer in models\/\. The models found: Invoice and Order\. Name one with --model, such as --model Invoice\./);
  await assert.rejects(makeAsking(dir, 'resource', 'Customer', { model: 'Client' }, { interactive: false }), /There is no model Client in models\//);
  assert.match((await makeAsking(dir, 'resource', 'Customer', { model: 'Order' }, { interactive: false })).text, /for Order\)/);
  // The plural of a model's name finds it.
  assert.match((await makeAsking(dir, 'resource', 'Invoices', {}, { interactive: false })).text, /for Invoice\)/);
  assert.throws(() => make(dir, 'page', 'Report', { model: 'Order' }), /--model is for make resource\./);
  const run = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'make', 'resource', 'Things'], { cwd: dir, encoding: 'utf8' });
  assert.equal(run.status, 2);
  assert.match(run.stderr.replace(/[\s│]+/g, ' '), /There is no model Things in models\/\. The models found: Invoice and Order\./);
});
