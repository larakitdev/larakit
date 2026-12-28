import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { installSkills, listSkills } from './skills.js';

const work = mkdtempSync(join(tmpdir(), 'larakit-'));
after(() => rmSync(work, { recursive: true }));
const cli = (cwd, ...args) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'plugin', ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};
let n = 0;
const json = (change) => (dir) => {
  const path = join(dir, 'larakit.json'), m = JSON.parse(readFileSync(path));
  change(m);
  writeFileSync(path, JSON.stringify(m));
};

// A plugin as plugin new makes it now: its browser part is a ui folder.
const fresh = (change) => {
  const id = `u${n++}`;
  assert.equal(cli(work, 'new', id).code, 0);
  const dir = join(work, `larakit-${id}`);
  change?.(dir);
  return cli(dir, 'test', '--skip', 'go,rust');
};
const tsx = (body) => (dir) => writeFileSync(join(dir, 'ui/index.tsx'), body);
// What make printed, without the box it draws around the lines: one line, with single spaces.
const flat = (text) => text.replace(/[\s│╮╯╰─]+/g, ' ');

/** Writes models that make resource reads: each with an id and a name. */
const writeModels = (dir, lang, ...names) => {
  mkdirSync(join(dir, lang === 'go' ? 'models' : 'src/models'), { recursive: true });
  const body = names.map((n) => (lang === 'go' ? `type ${n} struct {\n\tID   int64\n\tName string\n}\n` : `#[model]\npub struct ${n} {\n    pub id: i64,\n    pub name: String,\n}\n`)).join('\n');
  writeFileSync(join(dir, lang === 'go' ? 'models/models.go' : 'src/models/mod.rs'), lang === 'go' ? `package models\n\n${body}` : `use laravel::model::model;\n\n${body}`);
};

test('a new plugin with a ui folder passes', () => {
  const { code, out } = fresh();
  assert.equal(code, 0, out);
  assert.match(out, /ok {4}larakit\.json/);
  assert.match(out, /ok {4}ui: imports only react, @larakit\/\* and its own files/);
  assert.match(out, /skip {2}types of ui: run npm install/);
  assert.doesNotMatch(out, /FAIL|warn/);
});

for (const [title, want, change] of [
  ['an import the app lacks', /ui\/index\.tsx imports lodash: a copy in an application has only/, tsx("import 'lodash';\nexport default () => ({ id: 'x' });\n")],
  ['an import outside the folder', /imports \.\.\/larakit\.json, outside the ui folder/, tsx("import m from '../larakit.json';\nexport default () => m;\n")],
  ['no default export', /has no default export/, tsx("export const plugin = { columns: { color: 1 }, fields: { color: 1 }, widgets: { hello: 1 }, pages: { hello: 1 } };\n")],
  ['no index', /the folder ui has no index\.tsx/, (d) => rmSync(join(d, 'ui/index.tsx'))],
  ['no ui', /but no ui/, json((m) => { delete m.ui; })],
  ['a bad folder', /ui must be a folder below larakit\.json/, json((m) => { m.ui = '../ui'; })],
]) test(`found in a ui: ${title}`, () => {
  const { code, out } = fresh(change);
  assert.equal(code, 1, out);
  assert.match(out, want);
});

test('a ui that leaves out a name of larakit.json is pointed out', () => {
  const { code, out } = fresh(json((m) => { m.widgets.push('more'); }));
  assert.equal(code, 0, out);
  assert.match(out, /warn {2}ui doesn't seem to draw widget more/);
});

for (const [title, want, change] of [
  ['broken JSON', /can't be read/, (d) => writeFileSync(join(d, 'larakit.json'), '{')],
  ['id', /id must be lowercase/, json((m) => { m.id = 'A/b'; })],
  ['protocol', /protocol must be 1/, json((m) => { m.protocol = 2; })],
  ['typo', /"colums" is not a known name/, json((m) => { m.colums = []; })],
  ['unknown part', /"footer" in replaces is not a part/, json((m) => { m.replaces = ['footer']; })],
  ['a script of 0.4', /script was for the embedded UI of Larakit 0\.4/, json((m) => { m.script = 'plugin.js'; })],
  ['a style of 0.4', /style was for the embedded UI of Larakit 0\.4/, json((m) => { m.style = 'plugin.css'; })],
  ['unknown hook', /"bad\.hook" in hooks is not a hook/, json((m) => { m.hooks = ['bad.hook']; })],
  ['duplicate hook', /hooks has a name twice/, json((m) => { m.hooks = ['topbar.start', 'topbar.start']; })],
  ['hooks without ui', /uses hooks, but has no ui/, json((m) => { m.hooks = ['topbar.start']; delete m.ui; })],
]) test(`found in larakit.json: ${title}`, () => {
  const { code, out } = fresh(change);
  assert.equal(code, 1, out);
  assert.match(out, want);
});

test('a language without code fails', () => {
  assert.equal(cli(work, 'new', 'only', '--lang', 'go').code, 0);
  const dir = join(work, 'larakit-only');
  json((m) => { m.languages = ['rust']; })(dir);
  const { code, out } = cli(dir, 'test');
  assert.equal(code, 1);
  assert.match(out, /Cargo.toml is missing/);
  assert.match(out, /go.mod is here/);
});

test('a plugin inside a Go application is tested with it', () => {
  assert.equal(cli(work, 'new', 'inside', '--lang', 'go').code, 0);
  const app = join(work, 'app'), dir = join(app, 'admin', 'reports');
  mkdirSync(join(app, 'admin'), { recursive: true });
  writeFileSync(join(app, 'go.mod'), 'module example.com/app\n\ngo 1.21\n');
  renameSync(join(work, 'larakit-inside'), dir);
  for (const f of readdirSync(dir)) if (/\.(go|mod|sum)$/.test(f)) rmSync(join(dir, f));
  writeFileSync(join(dir, 'reports.go'), 'package reports\n\ntype Plugin struct{}\n\nfunc (Plugin) Check() error { return nil }\n');
  writeFileSync(join(dir, 'reports_test.go'), 'package reports\n\nimport "testing"\n\nfunc TestPlugin(t *testing.T) {\n\tif err := (Plugin{}).Check(); err != nil {\n\t\tt.Fatal(err)\n\t}\n}\n');
  const { code, out } = cli(dir, 'test');
  assert.equal(code, 0, out);
  assert.match(out, /ok {4}go: the plugin is part of the application in \.\.\/\.\./);
  assert.match(out, /ok {4}go test -count=1 \.\/admin\/reports\/\.\.\./);
  assert.doesNotMatch(out, /FAIL|warn/);
});

test('plugin add finds the crate of a Rust plugin in a repository of several crates, or in a folder of one', async (t) => {
  if (spawnSync('cargo', ['--version']).status !== 0 || spawnSync('git', ['--version']).status !== 0) return t.skip('needs cargo and git');
  const { gitCrate, language } = await import('./plugin.js');
  // A repository like Larakit's: a library, a plugin in plugins/stars, and a folder with a larakit.json but no crate.
  const repo = join(work, 'several');
  const files = {
    'core/Cargo.toml': '[package]\nname = "lk-core"\nversion = "0.1.0"\nedition = "2021"\n',
    'core/src/lib.rs': 'pub struct P;\n',
    'plugins/stars/Cargo.toml': '[package]\nname = "lk-stars"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\nlk-core = { version = "0.1.0", path = "../../core" }\n',
    'plugins/stars/src/lib.rs': 'pub fn plugin() {}\n',
    'plugins/stars/larakit.json': '{"id":"stars","languages":["go","rust"],"ui":"ui"}',
    'tests/stars/larakit.json': '{"id":"stars","languages":["rust"],"ui":"ui"}',
  };
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(dirname(join(repo, f)), { recursive: true });
    writeFileSync(join(repo, f), text);
  }
  const git = (...args) => assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: repo }).status, 0);
  git('init', '-q');
  git('add', '-A');
  git('commit', '-qm', 'init');
  const url = `file://${repo}`;
  assert.deepEqual(await gitCrate(url), { url, crate: 'lk-stars' });
  // As Go names a module in a subfolder, the repository's URL can be followed by the plugin's folder.
  assert.deepEqual(await gitCrate(`${url}/plugins/stars`), { url, crate: 'lk-stars' });
  await assert.rejects(gitCrate(`${url}/core`), /has no Rust crate with a larakit\.json/);

  // cargo add can't choose among the crates by itself: the plugin's is added.
  const app = join(work, 'several-app');
  mkdirSync(join(app, 'src'), { recursive: true });
  writeFileSync(join(app, 'Cargo.toml'), '[package]\nname = "app"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n');
  writeFileSync(join(app, 'src/main.rs'), 'fn main() {}\n');
  assert.equal(await language.rust.fetch(app, { url }), 'lk-stars');
  assert.match(readFileSync(join(app, 'Cargo.toml'), 'utf8'), /^lk-stars = \{ git = "file:\/\/[^"]+several"/m);
  assert.doesNotMatch(readFileSync(join(app, 'Cargo.toml'), 'utf8'), /lk-core/);
});

test('new refuses what it can not make', () => {
  for (const args of [['../x'], ['1a'], ['a--b'], ['ok', '--lang', 'php'], ['ok', '--module', 'x y'], ['ok', '--local', work], ['ok', '--skip', 'go'], ['only']]) {
    assert.equal(cli(work, 'new', ...args).code, 2, args.join(' '));
  }
});

test('lang list and lang publish follow Laravel vendor conventions', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'lang', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const listed = run(work, 'list');
  assert.equal(listed.code, 0, listed.out);
  assert.match(listed.out, /64 supported languages/);
  assert.match(listed.out, /\bar\*/);
  assert.match(listed.out, /\bpt_BR\b/);

  const app = join(work, 'lang-app');
  mkdirSync(app);
  const pub = run(app, 'publish', 'tr', 'pt-br');
  assert.equal(pub.code, 0, pub.out);
  const trFile = join(app, 'lang/vendor/larakit/tr.json');
  const brFile = join(app, 'lang/vendor/larakit/pt_BR.json');
  assert.equal(JSON.parse(readFileSync(trFile, 'utf8'))['nav.logout'], 'Oturumu kapat');
  assert.ok(JSON.parse(readFileSync(brFile, 'utf8'))['nav.dashboard']);

  // Existing files are preserved unless --force is passed.
  writeFileSync(trFile, '{"nav.dashboard":"Custom"}\n');
  const skip = run(app, 'publish', 'tr');
  assert.equal(skip.code, 0, skip.out);
  assert.match(skip.out, /Skipped existing/);
  assert.equal(JSON.parse(readFileSync(trFile, 'utf8'))['nav.dashboard'], 'Custom');

  const forced = run(app, 'publish', 'tr', '--force');
  assert.equal(forced.code, 0, forced.out);
  assert.equal(JSON.parse(readFileSync(trFile, 'utf8'))['form.save'], 'Kaydet');
});

test('theme list and theme publish generate editable CSS themes', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'theme', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const listed = run(work, 'list');
  assert.equal(listed.code, 0, listed.out);
  assert.match(listed.out, /\bink\b/);
  assert.match(listed.out, /\bsurface-2\b/);
  assert.match(listed.out, /\bbtn-radius\b/);

  const app = join(work, 'theme-app');
  mkdirSync(join(app, 'resources/css'), { recursive: true });
  writeFileSync(join(app, 'resources/css/app.css'), "@import 'tailwindcss';\n@import '@larakit/react/theme.css';\n\n@source '../js';\n");
  const pub = run(app, 'publish', 'cobalt');
  assert.equal(pub.code, 0, pub.out);
  // The app's stylesheet imports it after Larakit's theme, once.
  assert.equal(readFileSync(join(app, 'resources/css/app.css'), 'utf8'), "@import 'tailwindcss';\n@import '@larakit/react/theme.css';\n@import './larakit-theme.css';\n\n@source '../js';\n");
  const css = readFileSync(join(app, 'resources/css/larakit-theme.css'), 'utf8');
  assert.match(css, /--lk-primary: #1d4ed8/);
  assert.match(css, /:root\[data-lk-mode="dark"\]/);
  // A page the server drew is dark before the scripts run, as the panel's root element or the system says.
  assert.match(css, /:root:not\(\[data-lk-mode\]\):has\(\.larakit\[data-lk-theme="dark"\]\) \{/);
  assert.match(css, /@media \(prefers-color-scheme: dark\) \{\n  :root:not\(\[data-lk-mode\]\):has\(\.larakit:not\(\[data-lk-theme="light"\]\)\) \{\n    --lk-bg: /);

  const conflict = run(app, 'publish', 'forest');
  assert.equal(conflict.code, 2);
  const forced = run(app, 'publish', 'forest', '--force');
  assert.equal(forced.code, 0, forced.out);
  assert.match(readFileSync(join(app, 'resources/css/larakit-theme.css'), 'utf8'), /--lk-primary: #15803d/);
  assert.equal(readFileSync(join(app, 'resources/css/app.css'), 'utf8').match(/larakit-theme/g).length, 1);
});

test('ui list and ui publish write the app part components and give the parts to them', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'ui', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const listed = run(work, 'list');
  assert.equal(listed.code, 0, listed.out);
  assert.match(listed.out, /24 parts of the layout/);
  for (const part of ['brand', 'tenantSwitcher', 'button', 'modal', 'error']) assert.match(listed.out, new RegExp(`\\b${part}\\b`));

  for (const lang of ['go', 'rust']) {
    const app = join(work, `ui-${lang}`), panel = lang === 'go' ? 'admin/admin.go' : 'src/admin.rs';
    mkdirSync(join(app, dirname(panel)), { recursive: true });
    writeFileSync(join(app, lang === 'go' ? 'go.mod' : 'Cargo.toml'), lang === 'go' ? 'module app\n\nrequire go.laravel.com v0.5.0\n' : '[dependencies]\nlaravel-rust = "0.5"\n');
    const marker = lang === 'go' ? '\t\t// larakit:roles\n' : '        // larakit:roles\n';
    writeFileSync(join(app, panel), `// Created by larakit install.\n${lang === 'go' ? '\treturn &larakit.Panel{\n' : '    Panel::new("Admin", "/admin", |_| true)\n'}${marker}`);
    const pub = run(app, 'publish', 'button', 'tenantSwitcher');
    assert.equal(pub.code, 0, pub.out);
    const button = readFileSync(join(app, 'resources/js/larakit/components/parts/Button.tsx'), 'utf8');
    assert.match(button, /import type \{ ButtonProps \} from '@larakit\/react';/);
    assert.match(button, /export default function Button\(props: ButtonProps\) \{\n {4}return <props\.Default \{\.\.\.props\} \/>;/);
    assert.ok(existsSync(join(app, 'resources/js/larakit/components/parts/TenantSwitcher.tsx')));
    const text = readFileSync(join(app, panel), 'utf8');
    if (lang === 'go') assert.match(text, /Parts: map\[string\]string\{"button": "parts\/Button", "tenantSwitcher": "parts\/TenantSwitcher"\},/);
    else assert.match(text, /\.part\("button", "parts\/Button"\)\n {8}\.part\("tenantSwitcher", "parts\/TenantSwitcher"\)/);
    // Again: the files are there, and the panel keeps one entry each.
    assert.equal(run(app, 'publish', 'button').code, 2);
    const again = run(app, 'publish', 'button', 'brand', '--force');
    assert.equal(again.code, 0, again.out);
    const twice = readFileSync(join(app, panel), 'utf8');
    assert.equal(twice.match(/"button"/g).length, 1);
    assert.match(twice, /"brand"/);
  }
  assert.equal(run(join(work, 'ui-go'), 'publish', 'footer').code, 2);
  assert.equal(run(join(work, 'ui-go'), 'publish', 'nav', '--dir', 'elsewhere').code, 2);
});

test('make scaffolds Go and Rust resources, pages, and widgets with overwrite protection', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'make', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };

  const goApp = join(work, 'make-go');
  mkdirSync(goApp);
  writeFileSync(join(goApp, 'go.mod'), 'module github.com/acme/shop\n\ngo 1.24\n\nrequire go.laravel.com v0.5.0\n');
  // Without its model, a resource can't be made: make says what to write.
  const noModel = run(goApp, 'resource', 'BlogPost');
  assert.equal(noModel.code, 2, noModel.out);
  assert.match(flat(noModel.out), /There are no models in models\/\. make resource writes the table and the form from the model's fields: write the model first, such as models\/blog_post\.go with type BlogPost struct\./);
  mkdirSync(join(goApp, 'models'));
  writeFileSync(join(goApp, 'models/blog_post.go'), 'package models\n\ntype BlogPost struct {\n\tID   int64\n\tName string\n}\n');

  const goRes = run(goApp, 'resource', 'BlogPost');
  assert.equal(goRes.code, 0, goRes.out);
  // A resource is a package of its own, named as its folder: the snake_case name without the underscores.
  assert.match(flat(goRes.out), /Created admin\/resources\/blogpost\/resource\.go \(go resource "blog-post" for BlogPost\), admin\/resources\/blogpost\/table\.go and admin\/resources\/blogpost\/form\.go\./);
  // It is listed in admin/discovered.go, which the panel larakit install makes names.
  assert.match(flat(goRes.out), /Listed it in admin\/discovered\.go\. Next: There is no panel in admin\/admin\.go yet: run npx larakit install\./);
  assert.match(readFileSync(join(goApp, 'admin/discovered.go'), 'utf8'), /"github\.com\/acme\/shop\/admin\/resources\/blogpost"[\s\S]*\t\tblogpost\.Resource\(\),/);
  const goResCode = readFileSync(join(goApp, 'admin/resources/blogpost/resource.go'), 'utf8');
  assert.match(goResCode, /^package blogpost\n/);
  assert.match(goResCode, /"github\.com\/acme\/shop\/models"/);
  assert.match(goResCode, /func Resource\(\) \*larakit\.Resource\[models\.BlogPost\]/);
  assert.match(goResCode, /larakit\.For\[models\.BlogPost\]\("blog-post", "Blog Post"\)\.\n\t\tIcon\("file"\)\.\n\t\tColumns\(columns\(\)\.\.\.\)\.\n\t\tForm\[Input\]\(nil, fields\(\)\.\.\.\)\.\n\t\tDefaultSort\("-id"\)/);
  assert.match(readFileSync(join(goApp, 'admin/resources/blogpost/table.go'), 'utf8'), /func columns\(\) \[\]larakit\.Column \{\n\treturn \[\]larakit\.Column\{\n\t\tlarakit\.TextColumn\("id"\)\.Label\("ID"\)\.Sortable\(\),\n\t\tlarakit\.TextColumn\("name"\)\.Searchable\(\),\n\t\}/);
  assert.match(readFileSync(join(goApp, 'admin/resources/blogpost/form.go'), 'utf8'), /type Input struct \{\n\tName string `json:"name"`\n\}[\s\S]*larakit\.TextInput\("name"\)\.Required\(\),/);
  assert.ok(!existsSync(join(goApp, 'admin/blog_post.go')));

  // A page is a file of admin/pages and the Inertia component that draws it; --dry-run writes neither.
  const dry = run(goApp, 'page', 'sales-report', '--dry-run');
  assert.equal(dry.code, 0, dry.out);
  assert.match(flat(dry.out), /Would create admin\/pages\/sales_report\.go .* and resources\/js\/larakit\/components\/pages\/SalesReport\.tsx\. ✓ Next Would list it in admin\/discovered\.go\./);
  assert.ok(!existsSync(join(goApp, 'admin/pages')));
  const goPage = run(goApp, 'page', 'sales-report');
  assert.equal(goPage.code, 0, goPage.out);
  const goPageCode = readFileSync(join(goApp, 'admin/pages/sales_report.go'), 'utf8');
  assert.match(goPageCode, /^package pages\n/);
  assert.match(goPageCode, /func SalesReport\(\) \*larakit\.Page \{/);
  assert.match(goPageCode, /larakit\.NewPage\("sales-report", "Sales Report"\)/);
  assert.match(goPageCode, /Component\("pages\/SalesReport"\)/);
  assert.match(goPageCode, /Calls\(larakit\.HeaderAction\("hello"/);
  assert.match(readFileSync(join(goApp, 'admin/discovered.go'), 'utf8'), /\t\tpages\.SalesReport\(\),/);
  const goView = readFileSync(join(goApp, 'resources/js/larakit/components/pages/SalesReport.tsx'), 'utf8');
  assert.match(goView, /export default function SalesReport\(\{ data, run \}: PageProps<Data>\)/);
  assert.match(goView, /What admin\/pages\/sales_report\.go loads/);
  assert.match(goView, /run\('hello'\)/);
  // The component is never overwritten without --force, even when the server file is gone.
  rmSync(join(goApp, 'admin/pages/sales_report.go'));
  const viewKept = run(goApp, 'page', 'sales-report');
  assert.equal(viewKept.code, 2, viewKept.out);
  assert.match(viewKept.out, /SalesReport\.tsx already exists/);

  const goWidget = run(goApp, 'widget', 'revenue_summary');
  assert.equal(goWidget.code, 0, goWidget.out);
  assert.match(readFileSync(join(goApp, 'admin/widgets/revenue_summary.go'), 'utf8'), /^package widgets\n[\s\S]*larakit\.ComponentWidget\("revenue-summary", "Revenue Summary", "widgets\/RevenueSummary"/);
  assert.match(readFileSync(join(goApp, 'resources/js/larakit/components/widgets/RevenueSummary.tsx'), 'utf8'), /ComponentWidgetProps<Data>/);
  const goStats = run(goApp, 'widget', 'orders_today', '--stats');
  assert.equal(goStats.code, 0, goStats.out);
  assert.match(readFileSync(join(goApp, 'admin/widgets/orders_today.go'), 'utf8'), /larakit\.Stats\("orders-today", "Orders Today"/);
  assert.ok(!existsSync(join(goApp, 'resources/js/larakit/components/widgets/OrdersToday.tsx')));
  // The sales report page's file is gone, so it is gone from the list too.
  const goListed = readFileSync(join(goApp, 'admin/discovered.go'), 'utf8');
  assert.match(goListed, /func discoveredPages\(\) \[\]\*larakit\.Page \{\n\treturn nil\n\}/);
  assert.match(goListed, /\t\twidgets\.OrdersToday\(\),\n\t\twidgets\.RevenueSummary\(\),\n/);
  assert.equal(run(goApp, 'page', 'Other', '--stats').code, 2);

  // Refuses overwrite without --force, overwrites with --force.
  const goResPath = join(goApp, 'admin/resources/blogpost/resource.go');
  writeFileSync(goResPath, '// custom\n');
  const blocked = run(goApp, 'resource', 'BlogPost');
  assert.equal(blocked.code, 2, blocked.out);
  assert.match(blocked.out, /admin\/resources\/blogpost\/resource\.go already exists \(pass --force/);
  assert.equal(readFileSync(goResPath, 'utf8'), '// custom\n');
  // The table alone blocks too.
  rmSync(goResPath);
  assert.match(run(goApp, 'resource', 'BlogPost').out, /admin\/resources\/blogpost\/table\.go already exists/);
  assert.ok(!existsSync(goResPath));

  const forced = run(goApp, 'resource', 'BlogPost', '--force');
  assert.equal(forced.code, 0, forced.out);
  assert.match(readFileSync(goResPath, 'utf8'), /func Resource\(\)/);
  const keyword = run(goApp, 'resource', 'Func', '--dry-run');
  assert.equal(keyword.code, 2, keyword.out);
  assert.match(keyword.out, /Func can't be a Go resource: its package would be named func, a Go keyword\. Pick another name, such as larakit make resource FuncItem\./);

  const rustApp = join(work, 'make-rust');
  mkdirSync(rustApp);
  writeFileSync(join(rustApp, 'Cargo.toml'), '[package]\nname = "shop"\n\n[dependencies]\nlaravel-rust = "0.5"\n');
  mkdirSync(join(rustApp, 'src/models'), { recursive: true });
  writeFileSync(join(rustApp, 'src/models/order_item.rs'), 'use laravel::model::model;\n\n#[model]\npub struct OrderItem {\n    pub id: i64,\n    pub name: String,\n}\n');

  const rustRes = run(rustApp, 'resource', 'OrderItem');
  assert.equal(rustRes.code, 0, rustRes.out);
  assert.match(flat(rustRes.out), /Created src\/admin\/resources\/order_item\/mod\.rs \(rust resource "order-item" for OrderItem\), src\/admin\/resources\/order_item\/table\.rs and src\/admin\/resources\/order_item\/form\.rs\./);
  assert.match(rustRes.out, /Listed it in src\/admin\/discovered\.rs\./);
  assert.match(readFileSync(join(rustApp, 'src/admin/resources/mod.rs'), 'utf8'), /^\/\/! Code generated by larakit discover\. DO NOT EDIT\.\n[\s\S]*\n\npub mod order_item;\n$/);
  const rustResCode = readFileSync(join(rustApp, 'src/admin/resources/order_item/mod.rs'), 'utf8');
  assert.match(rustResCode, /^mod form;\nmod table;\n/);
  assert.match(rustResCode, /pub fn resource\(\) -> Resource<OrderItem>/);
  assert.match(rustResCode, /Resource::new\("order-item", "Order Item", OrderItem::query\)/);
  assert.match(rustResCode, /\.columns\(table::columns\(\)\)/);
  assert.match(rustResCode, /\.form\(\s*form::fields\(\),\s*form::create_order_item,\s*form::update_order_item,?\s*\)/);
  // The columns name the model's columns, which the compiler checks.
  assert.match(readFileSync(join(rustApp, 'src/admin/resources/order_item/table.rs'), 'utf8'), /TextColumn::make\(OrderItem::id\)\.label\("ID"\)\.sortable\(\),\n {8}TextColumn::make\(OrderItem::name\)\.searchable\(\),/);
  const rustKeyword = run(rustApp, 'resource', 'Loop');
  assert.equal(rustKeyword.code, 2, rustKeyword.out);
  assert.match(rustKeyword.out, /its module would be named loop, a Rust keyword/);

  // A panel larakit install didn't make is left alone: make says what to add to it.
  const panelPath = join(rustApp, 'src/admin.rs');
  const custom = `//! Admin panel.
use larakit::Panel;

pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .page(dashboard::page())
}
`;
  writeFileSync(panelPath, custom);
  const rustPage = run(rustApp, 'page', 'Analytics');
  assert.equal(rustPage.code, 0, rustPage.out);
  assert.match(readFileSync(join(rustApp, 'src/admin/pages/analytics.rs'), 'utf8'), /pub fn page\(\) -> Page/);
  assert.match(readFileSync(join(rustApp, 'src/admin/pages/analytics.rs'), 'utf8'), /\.component\("pages\/Analytics"\)/);
  assert.match(flat(rustPage.out), /Next: Add to src\/admin\.rs: mod discovered; mod pages; mod resources; mod widgets; use discovered::Discovered; and \.discovered\(\) on the panel, after \.dashboard\(\.\.\.\)\./);
  assert.equal(readFileSync(panelPath, 'utf8'), custom);
  assert.match(readFileSync(join(rustApp, 'src/admin/pages/mod.rs'), 'utf8'), /\n\npub mod analytics;\n$/);
  // A page that is there already, with its pub fn page(), is only listed.
  const settings = 'pub fn page() -> Page { /* custom page */ }\n';
  writeFileSync(join(rustApp, 'src/admin/pages/settings.rs'), settings);
  const existingPage = run(rustApp, 'page', 'Settings');
  assert.equal(existingPage.code, 0, existingPage.out);
  assert.match(flat(existingPage.out), /src\/admin\/pages\/settings\.rs is there already\. ✓ Next Listed it in src\/admin\/discovered\.rs\./);
  assert.equal(readFileSync(join(rustApp, 'src/admin/pages/settings.rs'), 'utf8'), settings);

  const rustWidget = run(rustApp, 'widget', 'DailyStats');
  assert.equal(rustWidget.code, 0, rustWidget.out);
  assert.match(readFileSync(join(rustApp, 'src/admin/widgets/daily_stats.rs'), 'utf8'), /pub fn widget\(\) -> Widget/);
  assert.match(readFileSync(join(rustApp, 'src/admin/widgets/daily_stats.rs'), 'utf8'), /component_widget\("daily-stats", "Daily Stats", "widgets\/DailyStats"/);
  assert.match(readFileSync(join(rustApp, 'resources/js/larakit/components/widgets/DailyStats.tsx'), 'utf8'), /What src\/admin\/widgets\/daily_stats\.rs loads/);
  const rustListed = readFileSync(join(rustApp, 'src/admin/discovered.rs'), 'utf8');
  assert.match(rustListed, /self\.screen\(resources::order_item::resource\(\)\)\n {12}\.page\(pages::analytics::page\(\)\)\n {12}\.page\(pages::settings::page\(\)\)\n {12}\.widget\(widgets::daily_stats::widget\(\)\)\n/);
  assert.ok(existsSync(join(rustApp, 'resources/js/larakit/components/pages/Analytics.tsx')));

  // Explicit --lang overrides auto-detection in a neutral directory.
  const neutral = join(work, 'make-neutral');
  mkdirSync(neutral);
  assert.equal(run(neutral, 'page', 'About').code, 2);
  assert.equal(run(neutral, 'page', 'About', '--lang', 'rust').code, 0);
  assert.ok(existsSync(join(neutral, 'src/admin/pages/about.rs')));
});

// A resource made in one file, admin/orders.go or src/admin/orders.rs, as make resource did before resources had folders.
const flatGo = `package admin

import (
\t"github.com/acme/shop/models"
\tlarakit "github.com/larakitdev/larakit-go"
)

func Orders() *larakit.Resource[models.Orders] {
\treturn larakit.For[models.Orders]("orders", "Orders").
\t\tIcon("file").
\t\tDefaultSort("-id")
}
`;
const flatRust = `use larakit::{Resource, text};

use crate::models::Orders;

pub fn resource() -> Resource<Orders> {
    Resource::new("orders", "Orders", || Orders::query())
        .icon("file")
}
`;

test("make page --resource names the component in a resource made in one file, as before", () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'make', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const goApp = join(work, 'own-go');
  mkdirSync(goApp);
  writeFileSync(join(goApp, 'go.mod'), 'module github.com/acme/shop\n\ngo 1.24\n\nrequire go.laravel.com v0.5.0\n');
  mkdirSync(join(goApp, 'admin'));
  writeFileSync(join(goApp, 'admin/orders.go'), flatGo);
  const before = readFileSync(join(goApp, 'admin/orders.go'), 'utf8');
  const dry = run(goApp, 'page', 'Edit', '--resource', 'orders', '--type', 'edit', '--dry-run');
  assert.equal(dry.code, 0, dry.out);
  assert.match(dry.out, /Would create resources\/js\/larakit\/components\/orders\/Edit\.tsx\.[\s\S]*Would name it in admin\/orders\.go\./);
  assert.equal(readFileSync(join(goApp, 'admin/orders.go'), 'utf8'), before);
  const made = run(goApp, 'page', 'Edit', '--resource', 'orders', '--type', 'edit');
  assert.equal(made.code, 0, made.out);
  // Only the component is written; the server file gets one call, and no page of its own.
  assert.ok(!existsSync(join(goApp, 'admin/edit.go')));
  const go = readFileSync(join(goApp, 'admin/orders.go'), 'utf8');
  assert.match(go, /larakit\.For\[models\.Orders\]\("orders", "Orders"\)\.\n\t\tPageComponent\("edit", "orders\/Edit"\)\.\n\t\tIcon\("file"\)/);
  const tsx = readFileSync(join(goApp, 'resources/js/larakit/components/orders/Edit.tsx'), 'utf8');
  assert.match(tsx, /export default function Edit\(\{ id, Default \}: ResourcePageProps\)/);
  assert.match(tsx, /<Default \/>/);
  // Again: nothing to do, and a component changed by hand is kept. --force writes it again, as the other make commands do.
  const editPath = join(goApp, 'resources/js/larakit/components/orders/Edit.tsx');
  writeFileSync(editPath, '// mine\n');
  assert.match(run(goApp, 'page', 'Edit', '--resource', 'orders', '--type', 'edit').out, /already names it/);
  assert.equal(readFileSync(editPath, 'utf8'), '// mine\n');
  const rewritten = run(goApp, 'page', 'Edit', '--resource', 'orders', '--type', 'edit', '--force');
  assert.equal(rewritten.code, 0, rewritten.out);
  assert.match(rewritten.out, /Created resources\/js\/larakit\/components\/orders\/Edit\.tsx/);
  assert.equal(readFileSync(editPath, 'utf8'), tsx);
  assert.equal((readFileSync(join(goApp, 'admin/orders.go'), 'utf8').match(/PageComponent\("edit"/g) ?? []).length, 1);
  // Another component for the same page needs --force.
  const other = run(goApp, 'page', 'Other', '--resource', 'orders', '--type', 'edit');
  assert.equal(other.code, 2);
  assert.match(other.out, /already draws its edit page with orders\/Edit \(pass --force/);
  assert.equal(run(goApp, 'page', 'Other', '--resource', 'orders', '--type', 'edit', '--force').code, 0);
  assert.match(readFileSync(join(goApp, 'admin/orders.go'), 'utf8'), /PageComponent\("edit", "orders\/Other"\)/);
  assert.doesNotMatch(readFileSync(join(goApp, 'admin/orders.go'), 'utf8'), /orders\/Edit/);
  assert.equal(run(goApp, 'page', 'List', '--resource', 'orders', '--type', 'list').code, 0);
  assert.match(readFileSync(join(goApp, 'resources/js/larakit/components/orders/List.tsx'), 'utf8'), /table\.total/);
  for (const [args, problem] of [
    [['page', 'X', '--resource', 'orders', '--type', 'index'], /--type list\|create\|edit\|view/],
    [['page', 'X', '--type', 'edit'], /--resource/],
    [['page', 'X', '--resource', 'nope', '--type', 'edit'], /admin\/resources\/nope\/resource\.go is missing\. Make the resource first \(larakit make resource Nope\)/],
    [['widget', 'X', '--resource', 'orders', '--type', 'edit'], /Unknown option --resource for larakit make/],
  ]) {
    const r = run(goApp, ...args);
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, problem);
  }

  const rustApp = join(work, 'own-rust');
  mkdirSync(rustApp);
  writeFileSync(join(rustApp, 'Cargo.toml'), '[package]\nname = "shop"\n\n[dependencies]\nlaravel-rust = "0.5"\n');
  writeModels(rustApp, 'rust', 'Post', 'BlogPost', 'Report');
  mkdirSync(join(rustApp, 'src/admin'), { recursive: true });
  writeFileSync(join(rustApp, 'src/admin/orders.rs'), flatRust);
  assert.equal(run(rustApp, 'page', 'Show', '--resource', 'orders', '--type', 'view').code, 0);
  const rs = readFileSync(join(rustApp, 'src/admin/orders.rs'), 'utf8');
  assert.match(rs, /Resource::new\("orders", "Orders", \|\| Orders::query\(\)\)\n        \.page_component\("view", "orders\/Show"\)\n        \.icon\("file"\)/);
  assert.ok(existsSync(join(rustApp, 'resources/js/larakit/components/orders/Show.tsx')));
});

test('make resource keeps a resource made in one file where it is, and only registers it', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'make', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const goApp = join(work, 'flat-go');
  mkdirSync(join(goApp, 'admin'), { recursive: true });
  writeFileSync(join(goApp, 'go.mod'), 'module github.com/acme/shop\n\ngo 1.24\n\nrequire go.laravel.com v0.5.0\n');
  writeModels(goApp, 'go', 'Post', 'BlogPost', 'Report');
  writeFileSync(join(goApp, 'admin/orders.go'), flatGo);
  const panel = '// Created by larakit install.\npackage admin\n\nfunc Panel() *larakit.Panel {\n\treturn &larakit.Panel{\n\t\tScreens: []larakit.Screen{},\n\t}\n}\n';
  writeFileSync(join(goApp, 'admin/admin.go'), panel);
  assert.match(run(goApp, 'resource', 'Orders', '--dry-run').out, /Would register existing admin\/orders\.go in admin\/admin\.go\./);
  assert.equal(readFileSync(join(goApp, 'admin/admin.go'), 'utf8'), panel);
  const registered = run(goApp, 'resource', 'Orders');
  assert.equal(registered.code, 0, registered.out);
  assert.match(registered.out, /Registered existing admin\/orders\.go in admin\/admin\.go\./);
  assert.match(readFileSync(join(goApp, 'admin/admin.go'), 'utf8'), /Screens: \[\]larakit\.Screen\{Orders\(\)\}/);
  assert.match(run(goApp, 'resource', 'Orders').out, /Already registered admin\/orders\.go in admin\/admin\.go\./);
  // --force doesn't make a second copy of it in a folder.
  const forced = run(goApp, 'resource', 'Orders', '--force');
  assert.equal(forced.code, 2, forced.out);
  assert.match(forced.out, /admin\/orders\.go is the Orders resource already, in one file\. To make admin\/resources\/orders\/ instead, delete admin\/orders\.go and its registration in admin\/admin\.go first\./);
  assert.ok(!existsSync(join(goApp, 'admin/resources')));
  assert.equal(readFileSync(join(goApp, 'admin/orders.go'), 'utf8'), flatGo);
  // A file of that name that isn't a resource, such as a page, leaves the name to a resource in a folder.
  writeFileSync(join(goApp, 'admin/report.go'), 'package admin\n\nfunc Report() *larakit.Page { return nil }\n');
  assert.equal(run(goApp, 'resource', 'Report').code, 0);
  assert.ok(existsSync(join(goApp, 'admin/resources/report/resource.go')));

  const rustApp = join(work, 'flat-rust');
  mkdirSync(join(rustApp, 'src/admin'), { recursive: true });
  writeFileSync(join(rustApp, 'Cargo.toml'), '[package]\nname = "shop"\n\n[dependencies]\nlaravel-rust = "0.5"\n');
  writeModels(rustApp, 'rust', 'Post', 'BlogPost', 'Report');
  writeFileSync(join(rustApp, 'src/admin/orders.rs'), flatRust);
  writeFileSync(join(rustApp, 'src/admin.rs'), 'pub fn panel() -> Panel {\n    Panel::new("Admin", "/admin", |_| true)\n}\n');
  const rust = run(rustApp, 'resource', 'Orders');
  assert.equal(rust.code, 0, rust.out);
  assert.match(rust.out, /Registered existing src\/admin\/orders\.rs in src\/admin\.rs\./);
  assert.equal(readFileSync(join(rustApp, 'src/admin.rs'), 'utf8'), 'mod orders;\n\npub fn panel() -> Panel {\n    Panel::new("Admin", "/admin", |_| true)\n        .screen(orders::resource())\n}\n');
  assert.ok(!existsSync(join(rustApp, 'src/admin/resources')));
});

test("make page --resource writes a page of a resource in a folder, and lists it in the resource's Pages", () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'make', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const goApp = join(work, 'pages-go');
  mkdirSync(goApp);
  writeFileSync(join(goApp, 'go.mod'), 'module github.com/acme/shop\n\ngo 1.24\n\nrequire go.laravel.com v0.5.0\n');
  writeModels(goApp, 'go', 'Post', 'BlogPost', 'Report');
  assert.equal(run(goApp, 'resource', 'BlogPost').code, 0);
  const resourcePath = join(goApp, 'admin/resources/blogpost/resource.go');
  const before = readFileSync(resourcePath, 'utf8');
  const dry = run(goApp, 'page', 'Edit', '--resource', 'BlogPost', '--type', 'edit', '--dry-run');
  assert.equal(dry.code, 0, dry.out);
  assert.match(dry.out, /Would create admin\/resources\/blogpost\/pages\/edit\.go and resources\/js\/larakit\/components\/blog_post\/Edit\.tsx \(the edit page of blog-post\)\.[\s\S]*Would add pages\.Edit\(\) to admin\/resources\/blogpost\/resource\.go\./);
  assert.equal(readFileSync(resourcePath, 'utf8'), before);
  assert.ok(!existsSync(join(goApp, 'admin/resources/blogpost/pages')));

  const made = run(goApp, 'page', 'Edit', '--resource', 'BlogPost', '--type', 'edit');
  assert.equal(made.code, 0, made.out);
  assert.match(made.out, /Created admin\/resources\/blogpost\/pages\/edit\.go and resources\/js\/larakit\/components\/blog_post\/Edit\.tsx \(the edit page of blog-post\)\.[\s\S]*Added pages\.Edit\(\) to admin\/resources\/blogpost\/resource\.go\./);
  const edit = readFileSync(join(goApp, 'admin/resources/blogpost/pages/edit.go'), 'utf8');
  assert.match(edit, /^package pages\n/);
  assert.match(edit, /func Edit\(\) \*larakit\.ResourcePage\[models\.BlogPost\] \{\n\treturn larakit\.EditPage\[models\.BlogPost\]\("blog_post\/Edit"\)\.\n\t\tLoad\(func\(ctx context\.Context, record \*models\.BlogPost\) \(map\[string\]any, error\) \{/);
  assert.match(edit, /"github\.com\/acme\/shop\/models"/);
  let resource = readFileSync(resourcePath, 'utf8');
  assert.match(resource, /\t"github\.com\/acme\/shop\/admin\/resources\/blogpost\/pages"\n\t"github\.com\/acme\/shop\/models"\n/);
  assert.match(resource, /larakit\.For\[models\.BlogPost\]\("blog-post", "Blog Post"\)\.\n\t\tPages\(pages\.Edit\(\)\)\.\n\t\tIcon\("file"\)/);
  assert.match(readFileSync(join(goApp, 'resources/js/larakit/components/blog_post/Edit.tsx'), 'utf8'), /named in admin\/resources\/blogpost\/pages\/edit\.go/);

  // The next page goes into the same Pages call; a list page loads without a record.
  assert.equal(run(goApp, 'page', 'Index', '--resource', 'blog_post', '--type', 'list').code, 0);
  resource = readFileSync(resourcePath, 'utf8');
  assert.match(resource, /\t\tPages\(pages\.Edit\(\), pages\.List\(\)\)\.\n/);
  assert.equal(resource.match(/admin\/resources\/blogpost\/pages"/g).length, 1);
  assert.match(readFileSync(join(goApp, 'admin/resources/blogpost/pages/list.go'), 'utf8'), /larakit\.ListPage\[models\.BlogPost\]\("blog_post\/Index"\)\.\n\t\tLoad\(func\(ctx context\.Context, _ \*models\.BlogPost\)/);

  // Again: nothing changes, and files changed by hand are kept.
  const editTsx = join(goApp, 'resources/js/larakit/components/blog_post/Edit.tsx');
  writeFileSync(editTsx, '// mine\n');
  const again = run(goApp, 'page', 'Edit', '--resource', 'BlogPost', '--type', 'edit');
  assert.equal(again.code, 0, again.out);
  assert.match(again.out, /Kept admin\/resources\/blogpost\/pages\/edit\.go and resources\/js\/larakit\/components\/blog_post\/Edit\.tsx\.[\s\S]*resource\.go already has pages\.Edit\(\)\./);
  assert.equal(readFileSync(editTsx, 'utf8'), '// mine\n');
  assert.equal(readFileSync(resourcePath, 'utf8'), resource);
  // Another component for the same page needs --force, which names it in the page's file and keeps the rest.
  const other = run(goApp, 'page', 'Other', '--resource', 'BlogPost', '--type', 'edit');
  assert.equal(other.code, 2, other.out);
  assert.match(other.out, /admin\/resources\/blogpost\/pages\/edit\.go already draws its edit page with blog_post\/Edit \(pass --force to name blog_post\/Other instead\)\./);
  const editPath = join(goApp, 'admin/resources/blogpost/pages/edit.go');
  writeFileSync(editPath, edit.replace('"loadedAt"', '"mine"'));
  const forced = run(goApp, 'page', 'Other', '--resource', 'BlogPost', '--type', 'edit', '--force');
  assert.equal(forced.code, 0, forced.out);
  assert.match(forced.out, /Named blog_post\/Other in admin\/resources\/blogpost\/pages\/edit\.go,[\s│]*instead of blog_post\/Edit\./);
  const renamed = readFileSync(editPath, 'utf8');
  assert.match(renamed, /EditPage\[models\.BlogPost\]\("blog_post\/Other"\)/);
  assert.match(renamed, /components\/blog_post\/Other\.tsx draws it/);
  assert.match(renamed, /"mine"/);
  assert.equal(readFileSync(resourcePath, 'utf8'), resource);
  for (const file of [resourcePath, editPath, join(goApp, 'admin/resources/blogpost/pages/list.go')]) {
    const parsed = spawnSync('gofmt', ['-l', file], { encoding: 'utf8' });
    if (!parsed.error) assert.equal(parsed.status + parsed.stdout, '0', `${file}: ${parsed.stderr}`);
  }

  const rustApp = join(work, 'pages-rust');
  mkdirSync(rustApp);
  writeFileSync(join(rustApp, 'Cargo.toml'), '[package]\nname = "shop"\n\n[dependencies]\nlaravel-rust = "0.5"\n');
  writeModels(rustApp, 'rust', 'Post', 'BlogPost', 'Report');
  assert.equal(run(rustApp, 'resource', 'Post').code, 0);
  const rustMade = run(rustApp, 'page', 'Edit', '--resource', 'post', '--type', 'edit');
  assert.equal(rustMade.code, 0, rustMade.out);
  assert.match(rustMade.out, /Created src\/admin\/resources\/post\/pages\/edit\.rs and resources\/js\/larakit\/components\/post\/Edit\.tsx[\s\S]*Added pages::edit::page\(\) to src\/admin\/resources\/post\/mod\.rs\./);
  const modPath = join(rustApp, 'src/admin/resources/post/mod.rs');
  let mod = readFileSync(modPath, 'utf8');
  assert.match(mod, /^mod form;\nmod pages;\nmod table;\n/);
  assert.match(mod, /Resource::new\("post", "Post", Post::query\)\n {8}\.pages\(\[pages::edit::page\(\)\]\)\n {8}\.icon\("file"\)/);
  assert.equal(readFileSync(join(rustApp, 'src/admin/resources/post/pages/mod.rs'), 'utf8'), 'pub mod edit;\n');
  const rustEdit = readFileSync(join(rustApp, 'src/admin/resources/post/pages/edit.rs'), 'utf8');
  assert.match(rustEdit, /use larakit::ResourcePage;/);
  assert.match(rustEdit, /use crate::models::Post;/);
  assert.match(rustEdit, /pub fn page\(\) -> ResourcePage<Post> \{\n {4}ResourcePage::edit\("post\/Edit"\)\n {8}\.load\(\|_record: Post\| async move \{ Ok\(json!\(\{ "loadedAt": now\(\) \}\)\) \}\)\n\}/);
  assert.equal(run(rustApp, 'page', 'Make', '--resource', 'post', '--type', 'create').code, 0);
  mod = readFileSync(modPath, 'utf8');
  assert.match(mod, /\.pages\(\[pages::edit::page\(\), pages::create::page\(\)\]\)/);
  assert.equal(mod.match(/^mod pages;/gm).length, 1);
  assert.equal(readFileSync(join(rustApp, 'src/admin/resources/post/pages/mod.rs'), 'utf8'), 'pub mod create;\npub mod edit;\n');
  assert.match(readFileSync(join(rustApp, 'src/admin/resources/post/pages/create.rs'), 'utf8'), /ResourcePage::create\("post\/Make"\)\n {8}\.load\(\|\| async \{/);
  assert.match(run(rustApp, 'page', 'Make', '--resource', 'post', '--type', 'create').out, /mod\.rs already has pages::create::page\(\)\./);
  assert.equal(readFileSync(modPath, 'utf8'), mod);
  assert.match(run(rustApp, 'page', 'X', '--resource', 'nope', '--type', 'edit').out, /src\/admin\/resources\/nope\/mod\.rs is missing/);
});

test('make page --resource --type view says that the resource needs to be viewable', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'make', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const goApp = join(work, 'view-go');
  mkdirSync(goApp);
  writeFileSync(join(goApp, 'go.mod'), 'module github.com/acme/shop\n\ngo 1.24\n\nrequire go.laravel.com v0.5.0\n');
  writeModels(goApp, 'go', 'Post', 'BlogPost', 'Report');
  assert.equal(run(goApp, 'resource', 'Post').code, 0);
  const made = run(goApp, 'page', 'Show', '--resource', 'post', '--type', 'view');
  assert.equal(made.code, 0, made.out);
  assert.match(made.out, /Next: make the resource viewable \(Viewable\(\)\),[\s│]+with[\s│]+a[\s│]+form[\s│]+or[\s│]+an[\s│]+infolist\.[\s│]+A[\s│]+view[\s│]+page[\s│]+needs[\s│]+it\./);
  assert.doesNotMatch(readFileSync(join(goApp, 'admin/resources/post/resource.go'), 'utf8'), /Viewable/);
  assert.doesNotMatch(run(goApp, 'page', 'Edit', '--resource', 'post', '--type', 'edit').out, /viewable/);

  const rustApp = join(work, 'view-rust');
  mkdirSync(rustApp);
  writeFileSync(join(rustApp, 'Cargo.toml'), '[package]\nname = "shop"\n\n[dependencies]\nlaravel-rust = "0.5"\n');
  writeModels(rustApp, 'rust', 'Post', 'BlogPost', 'Report');
  assert.equal(run(rustApp, 'resource', 'Post').code, 0);
  const mod = join(rustApp, 'src/admin/resources/post/mod.rs');
  writeFileSync(mod, readFileSync(mod, 'utf8').replace('.icon("file")', '.viewable()\n        .icon("file")'));
  const rust = run(rustApp, 'page', 'Show', '--resource', 'post', '--type', 'view');
  assert.equal(rust.code, 0, rust.out);
  assert.doesNotMatch(rust.out, /viewable/);
});

test('hooks list lists the render hooks, and hooks publish says what took its place', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'hooks', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const listed = run(work, 'list');
  assert.equal(listed.code, 0, listed.out);
  assert.match(listed.out, /24 UI render hooks/);
  assert.match(listed.out, /auth\.login\.before/);
  assert.match(listed.out, /auth\.login\.after/);
  assert.match(listed.out, /topbar\.after-search/);
  assert.match(listed.out, /infolist\.after/);
  assert.match(listed.out, /RenderHook/);
  const gone = run(work, 'publish', 'topbar.end');
  assert.equal(gone.code, 2);
  assert.match(gone.out, /embedded UI, which Larakit 0\.5 no longer has/);
  assert.match(gone.out, /larakit ui publish/);
});

test('skills list and skills install parse frontmatter and respect targets and --force', () => {
  const sourceDir = join(work, 'mock-skills');
  mkdirSync(join(sourceDir, 'larakit/references'), { recursive: true });
  mkdirSync(join(sourceDir, 'larakit-buttons'), { recursive: true });
  writeFileSync(join(sourceDir, 'larakit/SKILL.md'), '---\nname: larakit\ndescription: "Build Larakit admin panels."\n---\n# Larakit\n');
  writeFileSync(join(sourceDir, 'larakit/references/guide.md'), '# Guide\n');
  writeFileSync(join(sourceDir, 'larakit-buttons/SKILL.md'), '---\nname: larakit-buttons\ndescription: Style buttons and actions.\n---\n# Buttons\n');

  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'skills', ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, LARAKIT_SKILLS_DIR: sourceDir },
    });
    return { code: r.status, out: r.stdout + r.stderr };
  };

  const listed = run(work, 'list');
  assert.equal(listed.code, 0, listed.out);
  assert.match(listed.out, /2 available Larakit skills/);
  assert.match(listed.out, /larakit\s+Build Larakit admin panels\./);
  assert.match(listed.out, /larakit-buttons\s+Style buttons and actions\./);

  const proj = join(work, 'skills-proj');
  mkdirSync(proj);

  // Default target installs to .agents/skills and preserves subfiles.
  const def = run(proj, 'install');
  assert.equal(def.code, 0, def.out);
  assert.match(def.out, /Installed 2 skills to \.agents\/skills \(skipped 0 existing\)/);
  assert.ok(existsSync(join(proj, '.agents/skills/larakit/references/guide.md')));

  // Existing skills are skipped unless --force is passed.
  writeFileSync(join(proj, '.agents/skills/larakit/SKILL.md'), 'custom\n');
  const skip = run(proj, 'install');
  assert.equal(skip.code, 0, skip.out);
  assert.match(skip.out, /Installed 0 skills to \.agents\/skills \(skipped 2 existing/);
  assert.equal(readFileSync(join(proj, '.agents/skills/larakit/SKILL.md'), 'utf8'), 'custom\n');

  const forced = run(proj, 'install', '--force');
  assert.equal(forced.code, 0, forced.out);
  assert.match(readFileSync(join(proj, '.agents/skills/larakit/SKILL.md'), 'utf8'), /Build Larakit admin panels\./);

  // Target all installs to agents, claude, and cursor; --dir installs to custom path.
  const allProj = join(work, 'skills-all');
  mkdirSync(allProj);
  const allRes = run(allProj, 'install', '--target', 'all');
  assert.equal(allRes.code, 0, allRes.out);
  assert.ok(existsSync(join(allProj, '.agents/skills/larakit-buttons/SKILL.md')));
  assert.ok(existsSync(join(allProj, '.claude/skills/larakit-buttons/SKILL.md')));
  assert.ok(existsSync(join(allProj, '.cursor/skills/larakit-buttons/SKILL.md')));

  const customOut = installSkills(allProj, { dir: 'custom/skills', sourceDir });
  assert.equal(customOut.created, 2);
  assert.ok(existsSync(join(allProj, 'custom/skills/larakit/SKILL.md')));
  assert.doesNotThrow(() => listSkills({ sourceDir }));
});

test('JSON a command prints is read without the warnings beside it', async () => {
  const { run, runJSON } = await import('./setup.js');
  const script = 'console.log(JSON.stringify({ ok: true })); console.error("go: downloading go.laravel.com v0.5.0")';
  assert.deepEqual(await runJSON(process.cwd(), process.execPath, ['-e', script]), { ok: true });
  // Other commands still show what they printed on both.
  assert.match(await run(process.cwd(), process.execPath, ['-e', script]), /downloading/);
});

test('the doctor summary of an upgrade lists plugin problems, not the line that says all is well', async () => {
  const { pluginNotes } = await import('./plugin.js');
  const out = [
    'APP_KEY is set.',
    '\x1b[32m◆\x1b[0m The ui of the plugin is copied and imported.',
    'The ui of the 2 plugins is copied and imported.',
    'The plugin Stars has no copy of its ui at resources/js/larakit/plugins/stars. Copy its ui folder there, with its larakit.json beside it: npx larakit plugin update stars',
    '▲ No file in resources/js imports ./larakit/plugins/stars: pass the plugin Stars to larakit({ plugins: [...] }) in app.tsx.',
    '2 problems, 0 warnings.',
  ].join('\n');
  assert.deepEqual(pluginNotes(out), [
    'The plugin Stars has no copy of its ui at resources/js/larakit/plugins/stars. Copy its ui folder there, with its larakit.json beside it: npx larakit plugin update stars',
    'No file in resources/js imports ./larakit/plugins/stars: pass the plugin Stars to larakit({ plugins: [...] }) in app.tsx.',
  ]);
});
