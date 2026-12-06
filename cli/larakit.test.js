import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { installSkills, listSkills } from './skills.js';
import { embedded, legacy } from './fixtures/legacy.js';

const work = mkdtempSync(join(tmpdir(), 'larakit-'));
after(() => rmSync(work, { recursive: true }));
const cli = (cwd, ...args) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'plugin', ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, out: (r.stdout + r.stderr).replace(embedded, '') };
};
let n = 0;
// A plugin for the embedded UI, which the script harness tests.
const make = (change) => {
  const id = `p${n++}`;
  assert.equal(cli(work, 'new', id).code, 0);
  const dir = join(work, `larakit-${id}`);
  legacy(dir);
  change?.(dir);
  return cli(dir, 'test', '--skip', 'go,rust,browser');
};
const js = (body) => (dir) => writeFileSync(join(dir, 'assets/plugin.js'), body);
const json = (change) => (dir) => {
  const path = join(dir, 'larakit.json'), m = JSON.parse(readFileSync(path));
  change(m);
  writeFileSync(path, JSON.stringify(m));
};
const start = (body) => `export default ({ React, column, field, widget, page, replace, api }) => {
  const h = React.createElement, good = () => h('input', { id: 'larakit-test', 'aria-invalid': true, 'aria-describedby': 'larakit-error' });
  ${body}
};`;
const part = (p, page = 'good') => start(`column('color', good); widget('hello', good); page('hello', ${page}); field('color', good); ${p}`);

const replaces = (name, body) => (dir) => {
  json((m) => { m.replaces = [name]; })(dir);
  js(part(`replace('${name}', ${body});`))(dir);
};

// A plugin as plugin new makes it now: its browser part is a ui folder.
const fresh = (change) => {
  const id = `u${n++}`;
  assert.equal(cli(work, 'new', id).code, 0);
  const dir = join(work, `larakit-${id}`);
  change?.(dir);
  return cli(dir, 'test', '--skip', 'go,rust,browser');
};
const tsx = (body) => (dir) => writeFileSync(join(dir, 'ui/index.tsx'), body);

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

test('an embedded-UI plugin passes the script harness', () => {
  const { code, out } = make();
  assert.equal(code, 0, out);
  assert.match(out, /skip {2}go, as you asked/);
  assert.doesNotMatch(out, /FAIL|warn/);
});

for (const [title, want, change] of [
  ['broken JSON', /can't be read/, (d) => writeFileSync(join(d, 'larakit.json'), '{')],
  ['id', /id must be lowercase/, json((m) => { m.id = 'A/b'; })],
  ['protocol', /protocol must be 1/, json((m) => { m.protocol = 2; })],
  ['typo', /"colums" is not a known name/, json((m) => { m.colums = []; })],
  ['file', /assets\/gone.js is missing/, json((m) => { m.script = 'gone.js'; })],
  ['path', /must be the name of a file/, json((m) => { m.style = '../larakit.json'; })],
  ['no script', /but no ui/, json((m) => { delete m.script; })],
  ['not added', /lists the widget "more", but/, json((m) => { m.widgets.push('more'); })],
  ['not listed', /adds the column "color", but/, json((m) => { m.columns = []; })],
  ['unknown part', /"footer" in replaces is not a part/, json((m) => { m.replaces = ['footer']; })],
  ['part not listed', /adds the replaced nav, but/, js(part('replace("nav", good);'))],
  ['part not added', /lists the replaced nav, but/, json((m) => { m.replaces = ['nav']; })],
  ['part breaks', /replaced table: it breaks/, replaces('table', '({ rows }) => h("b", null, rows[0].id)')],
  ['page not listed', /adds the page "more", but/, js(part('page("more", good);'))],
  ['page not added', /lists the page "more", but/, json((m) => { m.pages.push('more'); })],
  ['page breaks', /page "hello": it breaks/, (d) => writeFileSync(join(d, 'larakit.test.json'), '{"pages":{"hello":[{"data":{}}]}}') || js(part('', '({ data }) => h("p", null, data.none.x)'))(d)],
  ['syntax', /plugin.js: /, js('export default (')],
  ['no default', /default export/, js('export const a = 1;')],
  ['import', /"react" can't be imported/, js('import "react"; export default () => {};')],
  ['Node module', /"node:fs" can't be imported/, js('import "node:fs"; export default () => {};')],
  ['outside', /outside of assets/, js('import "../x.js"; export default () => {};')],
  ['Node global', /process is not defined/, js('export default () => process.exit();')],
  ['throws', /plugin.js: oops/, js('export default () => { throw new Error("oops"); };')],
  ['not a component', /is not a component/, js(part('column("color", 5);'))],
  ['never ready', /over 10 seconds/, js('export default () => new Promise(() => {});')],
  ['endless loop', /took too long/, js('export default () => { for (;;); };')],
  ['endless drawing', /took too long/, js(part('column("color", () => { for (;;); });'))],
  ['column breaks on null', /column "color": it breaks: .*\(with null\)/s, js(part('column("color", ({ value }) => h("b", null, value.length));'))],
  ['label', /label is not connected/, js(part('field("color", () => h("input"));'))],
  ['widget example', /widget "hello": it breaks/, js(part('widget("hello", ({ data }) => h("p", null, data.none.x));'))],
]) test(`found: ${title}`, () => {
  const { code, out } = make(change);
  assert.equal(code, 1, out);
  assert.match(out, want);
});

for (const [title, want, change] of [
  ['needs a browser to start', /uses document while it starts/, js('document.title; export default () => {};')],
  ['needs a browser to draw', /uses window while it draws/, js(part('column("color", () => h("b", null, window.x));'))],
  ['field left out', /replaced form: it leaves out status/, replaces('form', '({ Field }) => h(Field, { name: "title" })')],
  ['menu item left out', /replaced nav: it leaves out posts/, replaces('nav', () => null)],
  ['accessibility', /does not set aria-invalid/, js(part('field("color", ({ id }) => h("input", { id }));'))],
  ['no example', /add what its server code answers/, (d) => writeFileSync(join(d, 'larakit.test.json'), '{}')],
  ['other site', /another site/, (d) => writeFileSync(join(d, 'assets/plugin.css'), '@import "https://example.com/a.css";')],
]) test(`pointed out: ${title}`, () => {
  const { code, out } = make(change);
  assert.equal(code, 0, out);
  assert.match(out, want);
});

test('hooks work', () => {
  const { code, out } = make(js(part('column("color", () => { const [n] = React.useState(1); React.useEffect(() => document.title); return n; });')));
  assert.equal(code, 0, out);
  assert.match(out, /ok {4}column "color"/);
});

test('replaced parts can be wrapped', () => {
  for (const name of ['nav', 'topbar', 'tenantSwitcher', 'header', 'breadcrumb', 'table', 'cell', 'badge', 'empty', 'pagination', 'filters', 'form', 'field', 'button', 'section', 'tabs', 'modal', 'dashboard', 'widget', 'stat', 'toast', 'loading']) {
    const { code, out } = make(replaces(name, '({ Default, ...props }) => h("div", null, h(Default, props))'));
    assert.equal(code, 0, out);
    assert.match(out, new RegExp(`ok {4}replaced ${name}`));
    assert.doesNotMatch(out, /warn/);
  }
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
  const { code, out } = cli(dir, 'test', '--skip', 'browser');
  assert.equal(code, 0, out);
  assert.match(out, /ok {4}go: the plugin is part of the application in \.\.\/\.\./);
  assert.match(out, /ok {4}go test -count=1 \.\/admin\/reports\/\.\.\./);
  assert.doesNotMatch(out, /FAIL|warn/);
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
    writeFileSync(join(app, lang === 'go' ? 'go.mod' : 'Cargo.toml'), lang === 'go' ? 'module app\n\nrequire go.laravel.com v0.2.0\n' : '[dependencies]\nlaravel-rust = "0.2"\n');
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
  writeFileSync(join(goApp, 'go.mod'), 'module github.com/acme/shop\n\ngo 1.24\n\nrequire go.laravel.com v0.2.0\n');

  const goRes = run(goApp, 'resource', 'BlogPost');
  assert.equal(goRes.code, 0, goRes.out);
  assert.match(goRes.out, /Created admin\/blog_post\.go/);
  assert.match(goRes.out, /admin\/admin\.go \(Screens\)/);
  const goResCode = readFileSync(join(goApp, 'admin/blog_post.go'), 'utf8');
  assert.match(goResCode, /"github\.com\/acme\/shop\/models"/);
  assert.match(goResCode, /func BlogPost\(\) \*larakit\.Resource\[models\.BlogPost\]/);
  assert.match(goResCode, /larakit\.For\[models\.BlogPost\]\("blog-post", "Blog Post"\)/);

  const goPage = run(goApp, 'page', 'sales-report');
  assert.equal(goPage.code, 0, goPage.out);
  assert.match(readFileSync(join(goApp, 'admin/sales_report.go'), 'utf8'), /larakit\.NewPage\("sales-report", "Sales Report"\)/);

  const goWidget = run(goApp, 'widget', 'revenue_summary');
  assert.equal(goWidget.code, 0, goWidget.out);
  assert.match(readFileSync(join(goApp, 'admin/revenue_summary.go'), 'utf8'), /larakit\.Stats\("revenue-summary", "Revenue Summary"/);

  // Refuses overwrite without --force, overwrites with --force.
  writeFileSync(join(goApp, 'admin/blog_post.go'), '// custom\n');
  const blocked = run(goApp, 'resource', 'BlogPost');
  assert.equal(blocked.code, 2, blocked.out);
  assert.match(blocked.out, /already exists/);
  assert.equal(readFileSync(join(goApp, 'admin/blog_post.go'), 'utf8'), '// custom\n');

  const forced = run(goApp, 'resource', 'BlogPost', '--force');
  assert.equal(forced.code, 0, forced.out);
  assert.match(readFileSync(join(goApp, 'admin/blog_post.go'), 'utf8'), /func BlogPost\(\)/);

  const rustApp = join(work, 'make-rust');
  mkdirSync(rustApp);
  writeFileSync(join(rustApp, 'Cargo.toml'), '[package]\nname = "shop"\n\n[dependencies]\nlaravel-rust = "0.2"\n');

  const rustRes = run(rustApp, 'resource', 'OrderItem');
  assert.equal(rustRes.code, 0, rustRes.out);
  assert.match(rustRes.out, /Created src\/admin\/order_item\.rs/);
  assert.match(rustRes.out, /src\/admin\.rs/);
  const rustResCode = readFileSync(join(rustApp, 'src/admin/order_item.rs'), 'utf8');
  assert.match(rustResCode, /pub fn resource\(\) -> Resource<OrderItem>/);
  assert.match(rustResCode, /Resource::new\("order-item", "Order Item"/);

  const panelPath = join(rustApp, 'src/admin.rs');
  writeFileSync(panelPath, `//! Admin panel.
use larakit::Panel;

// mod analytics;
pub fn panel() -> Panel {
    // A nested access check and a string containing a closing parenthesis.
    Panel::new("Admin )", "/admin", |request| larakit::user_id(request).is_some())
        .page(dashboard::page())
}
`);
  const rustPage = run(rustApp, 'page', 'Analytics');
  assert.equal(rustPage.code, 0, rustPage.out);
  assert.match(readFileSync(join(rustApp, 'src/admin/analytics.rs'), 'utf8'), /pub fn page\(\) -> Page/);

  assert.match(rustPage.out, /Registered in src\/admin\.rs/);
  const registeredPanel = readFileSync(panelPath, 'utf8');
  assert.match(registeredPanel, /^\/\/! Admin panel\.\nmod analytics;/);
  assert.match(registeredPanel, /is_some\(\)\)\n {8}\.page\(analytics::page\(\)\)\n {8}\.page\(dashboard::page\(\)\)/);
  assert.equal(run(rustApp, 'page', 'Analytics', '--force').code, 0);
  assert.equal(readFileSync(panelPath, 'utf8'), registeredPanel);

  const settingsPath = join(rustApp, 'src/admin/settings.rs');
  const settings = 'pub fn page() -> Page { /* custom page */ }\n';
  writeFileSync(settingsPath, settings);
  const existingPage = run(rustApp, 'page', 'Settings');
  assert.equal(existingPage.code, 0, existingPage.out);
  assert.match(existingPage.out, /Registered existing/);
  assert.match(readFileSync(panelPath, 'utf8'), /\.page\(settings::page\(\)\)/);
  assert.equal(readFileSync(settingsPath, 'utf8'), settings);

  writeFileSync(panelPath, 'pub fn panel() -> Panel { custom_panel() }\n');
  const fallback = run(rustApp, 'page', 'Help');
  assert.equal(fallback.code, 0, fallback.out);
  assert.match(fallback.out, /add `mod help;`/);
  assert.equal(readFileSync(panelPath, 'utf8'), 'pub fn panel() -> Panel { custom_panel() }\n');

  const rustWidget = run(rustApp, 'widget', 'DailyStats');
  assert.equal(rustWidget.code, 0, rustWidget.out);
  assert.match(readFileSync(join(rustApp, 'src/admin/daily_stats.rs'), 'utf8'), /pub fn widget\(\) -> Widget/);

  // Explicit --lang overrides auto-detection in a neutral directory.
  const neutral = join(work, 'make-neutral');
  mkdirSync(neutral);
  assert.equal(run(neutral, 'page', 'About').code, 2);
  assert.equal(run(neutral, 'page', 'About', '--lang', 'rust').code, 0);
  assert.ok(existsSync(join(neutral, 'src/admin/about.rs')));
});

test('hooks list lists the render hooks, and hooks publish says what took its place', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'hooks', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const listed = run(work, 'list');
  assert.equal(listed.code, 0, listed.out);
  assert.match(listed.out, /22 UI render hooks/);
  assert.match(listed.out, /topbar\.after-search/);
  assert.match(listed.out, /infolist\.after/);
  assert.match(listed.out, /RenderHook/);
  const gone = run(work, 'publish', 'topbar.end');
  assert.equal(gone.code, 2);
  assert.match(gone.out, /embedded UI, which Larakit 0\.5 no longer has/);
  assert.match(gone.out, /larakit ui publish/);
});

test('plugin checker and tester validate hooks manifest and HookProps rendering', () => {
  const withHooks = (hooks, body) => (dir) => {
    json((m) => {
      m.columns = [];
      m.fields = [];
      m.widgets = [];
      m.pages = [];
      m.hooks = hooks;
    })(dir);
    js(body)(dir);
  };

  const valid = make(withHooks(
    ['topbar.after-search'],
    `export default ({ React, hook }) => {
      const h = React.createElement;
      hook('topbar.after-search', ({ hook: name, panel, screen, place }) => {
        if (!panel || !panel.layout) throw new Error('missing panel');
        return h('span', { 'data-hook': name, 'data-screen': screen, 'data-place': place }, name);
      });
    };`,
  ));
  assert.equal(valid.code, 0, valid.out);
  assert.match(valid.out, /ok {4}hook "topbar\.after-search"/);

  for (const [title, want, change] of [
    ['unknown hook', /"bad\.hook" in hooks is not a hook/, json((m) => { m.hooks = ['bad.hook']; })],
    ['duplicate hook', /hooks has a name twice/, json((m) => { m.hooks = ['topbar.start', 'topbar.start']; })],
    ['hooks without script', /uses hooks, but has no ui/, json((m) => { m.hooks = ['topbar.start']; delete m.script; })],
    ['hook not registered', /lists the hook "topbar\.start", but the script does not add it/, withHooks(['topbar.start'], 'export default () => {};')],
    ['hook not listed', /adds the hook "topbar\.end", but larakit\.json does not list it/, withHooks([], 'export default ({ hook }) => { hook("topbar.end", () => null); };')],
    ['hook not a component', /the hook "topbar\.start" is not a component/, withHooks(['topbar.start'], 'export default ({ hook }) => { hook("topbar.start", 42); };')],
  ]) {
    const res = make(change);
    assert.equal(res.code, 1, `${title}: ${res.out}`);
    assert.match(res.out, want, title);
  }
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
