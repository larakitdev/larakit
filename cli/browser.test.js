// Broken plugins in a real browser. Skipped when this computer has none.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { find } from './chrome.js';
import { embedded, legacy } from './fixtures/legacy.js';

const skip = find() ? false : 'no browser';
const work = mkdtempSync(join(tmpdir(), 'larakit-'));
after(() => rmSync(work, { recursive: true }));
const cli = (cwd, args, env) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'plugin', ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
  return { code: r.status, out: (r.stdout + r.stderr).replace(embedded, '') };
};
let n = 0;
/** A plugin with one working component of each kind, with some changed. */
const run = ({ parts = {}, css = '', tests, replaces, examples = {} }, env) => {
  const id = `b${n++}`;
  assert.equal(cli(work, ['new', id]).code, 0);
  const dir = join(work, 'larakit-' + id), at = (f) => join(dir, f);
  legacy(dir);
  const all = { column: '() => h("b", null, "x")', field: '({ id, value, onChange }) => h("input", { id, value, onChange: (e) => onChange(e.target.value) })', widget: '() => h("p", null, "x")', page: '() => h("p", null, "x")', more: '', ...parts };
  writeFileSync(at('assets/plugin.js'), `export default ({ React, column, field, widget, page, replace, api }) => { const h = React.createElement, { useEffect, useState } = React;
    column('color', ${all.column}); field('color', ${all.field}); widget('hello', ${all.widget}); page('hello', ${all.page}); ${all.more} };`);
  writeFileSync(at('assets/plugin.css'), css);
  if (replaces) writeFileSync(at('larakit.json'), JSON.stringify({ ...JSON.parse(readFileSync(at('larakit.json'))), replaces }));
  writeFileSync(at('larakit.test.json'), JSON.stringify({ widgets: { hello: [{}] }, pages: { hello: [{ data: {} }] }, ...examples }));
  if (tests === undefined) rmSync(at('larakit.browser.mjs')); else writeFileSync(at('larakit.browser.mjs'), tests);
  return cli(dir, ['test', '--skip', 'go,rust'], env);
};
const own = (body) => `export default (test) => test('mine', async (t) => { ${body} });`;

test('a new plugin passes in a browser', { skip }, () => {
  assert.equal(cli(work, ['new', 'fresh']).code, 0);
  legacy(join(work, 'larakit-fresh'));
  const { code, out } = cli(join(work, 'larakit-fresh'), ['test', '--skip', 'go,rust']);
  assert.equal(code, 0, out);
  assert.match(out, /ok {4}browser test: the page asks the server/);
  assert.doesNotMatch(out, /FAIL|warn/);
});

for (const [title, want, change, code = 0] of [
  ['start', /browser: plugin.js does not start: TypeError/, { parts: { more: 'document.nothing.here();' } }, 1],
  ['effect', /column "color": it breaks: Error: oops/, { parts: { column: '() => { useEffect(() => { throw new Error("oops"); }, []); return "x"; }' } }, 1],
  ['leaving', /widget "hello": it breaks: Error: bye/, { parts: { widget: '() => { useEffect(() => () => { setTimeout(() => { throw new Error("bye"); }); }, []); return "x"; }' } }, 1],
  ['leaving a table', /column "color": it breaks: Error: bye/, { parts: { column: '() => { useEffect(() => () => { setTimeout(() => { throw new Error("bye"); }); }, []); return "x"; }' } }, 1],
  ['request', /page "hello": it breaks: The test has no answer/, { parts: { page: '() => { useEffect(() => { api("/x"); }, []); return "x"; }' } }, 1],
  ['token', /POST \/x has no CSRF token/, { parts: { page: '() => { useEffect(() => { fetch("/admin/api/plugins/b" + location.pathname.length, { method: "POST" }).catch(() => {}); fetch(document.querySelector("link[data-plugin]").href.replace(/vendor.larakit-/, "admin/api/plugins/").replace("plugin.css", "x"), { method: "POST" }); }, []); return "x"; }' } }, 1],
  ['keyboard', /field "color": the keyboard can't reach it/, { parts: { field: '({ id }) => h("div", { id }, "x")' } }, 1],
  ['contrast', /widget "hello": "Pale" \(.* hard to read in light mode/, { parts: { widget: '() => h("p", { className: "pale" }, "Pale")' }, css: '.pale { color: #eee }' }],
  ['dark', /widget "hello": "Ink" \(.* hard to read in dark mode/, { parts: { widget: '() => h("p", { className: "ink" }, "Ink")' }, css: '.ink { color: #222 }' }],
  ['phone', /page "hello": it is too wide for a phone/, { parts: { page: '() => h("div", { style: { width: 700 } }, "x")' } }],
  ['name', /widget "hello": a button has no name/, { parts: { widget: '() => h("button")' } }],
  ['id', /column "color": the id "same" is there twice/, { parts: { column: '() => h("b", { id: "same" }, "x")' } }],
  ['outside', /it asks https:\/\/example.com/, { parts: { more: 'fetch("https://example.com/a").catch(() => {});' } }],
  ['part', /replaced table: it breaks: Error: no table/, { replaces: ['table'], parts: { more: 'replace("table", ({ Default, ...p }) => { useEffect(() => { throw new Error("no table"); }, []); return h(Default, p); });' } }, 1],
  ['own test', /FAIL {2}browser test: mine: "Never" is not on the page/, { tests: own('await t.page("hello", { data: {} }); await t.see("Never");') }, 1],
  ['own typo', /no page "helo"/, { tests: own('await t.page("helo");') }, 1],
  ['covered', /can't be clicked/, { parts: { page: '() => h("div", null, h("button", { id: "b" }, "x"), h("i", { style: { position: "fixed", inset: 0 } }))' }, tests: own('await t.page("hello"); await t.click("#b");') }, 1],
  ['own error', /browser test: mine: Error: late/, { parts: { page: '() => h("button", { id: "b", onClick: () => { throw new Error("late"); } }, "x")' }, tests: own('await t.page("hello"); await t.click("#b");') }, 1],
  ['no tests', /larakit.browser.mjs has no tests/, { tests: 'export default () => {};' }],
]) test('finds: ' + title, { skip }, () => {
  const r = run(change);
  assert.match(r.out, want);
  assert.equal(r.code, code, r.out);
});

test('keys, text and saving work', { skip }, () => {
  const r = run({ tests: own(`await t.field('color', { value: 'old' }); await t.fill('#f-color', 'İyi'); await t.press('Backspace'); await t.press('k');
    const v = (await t.save()).color; if (v !== 'İyk') throw new Error(v);`) });
  assert.equal(r.code, 0, r.out);
});
test('good replaced parts pass', { skip }, () => {
  const r = run({ replaces: ['nav', 'table', 'form', 'dashboard'], parts: { more: 'for (const p of ["nav", "table", "form", "dashboard"]) replace(p, ({ Default, ...props }) => h(Default, props));' } });
  assert.equal(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /warn {2}browser/);
});
test('a wrong browser is an error', () => {
  const r = run({}, { LARAKIT_BROWSER: join(work, 'none') });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /browser does not start/);
});
test('an endless loop is stopped', { skip }, () => {
  const r = run({ tests: own('await t.page("hello"); await t.eval(() => { for (;;); });') });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /over 20 seconds/);
});
