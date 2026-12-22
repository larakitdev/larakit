import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { compareVersions, stepsBetween } from './codemods.js';
import { mask } from './source.js';
import { frameworkOf, onFramework } from './setup.js';
import { currentVersions, planUpgrade, refreshCopies } from './upgrade.js';

const work = mkdtempSync(join(tmpdir(), 'larakit-upgrade-'));
after(() => rmSync(work, { recursive: true, force: true }));
let n = 0;
const app = (files) => {
  const dir = join(work, `app${n++}`);
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
  return dir;
};
const plan = (dir, lang, from = '0.4.5') => planUpgrade(dir, { lang, from });
const staged = (p, file) => p.project.staged.get(file)?.text;
const todo = (p) => p.project.todo.map((t) => `${t.file}:${t.line} ${t.text}`).join('\n');
const cli = (cwd, args, env = {}) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), ...args], { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1', ...env } });
  return { code: r.status, out: r.stdout + r.stderr };
};

// The frontend of `laravel new`, as both starters have it (shortened).
const frontend = {
  'package.json': JSON.stringify({ private: true, type: 'module', scripts: { build: 'vite build' }, dependencies: { '@inertiajs/react': '^3.8.0', '@inertiajs/vite': '^3.8.0', react: '^19.3.0', 'react-dom': '^19.3.0', '@vitejs/plugin-react': '^6.1.1', tailwindcss: '^4.3.3', '@tailwindcss/vite': '^4.3.3' } }, null, 4) + '\n',
  'resources/js/app.tsx': "import '../css/app.css';\nimport { createInertiaApp } from '@inertiajs/react';\n\nvoid createInertiaApp({ progress: { color: '#F53003' } });\n",
  'resources/css/app.css': "@import 'tailwindcss';\n\n@source '../js';\n",
  'resources/views/app.html': '<!DOCTYPE html>\n<html>\n    <head>\n        <meta charset="utf-8">\n        {{viteReactRefresh}}\n        {{.Head}}\n    </head>\n    <body>{{.Body}}</body>\n</html>\n',
  'vite.config.ts': "import inertia from '@inertiajs/vite';\nimport react from '@vitejs/plugin-react';\nimport { defineConfig } from 'vite';\n\nexport default defineConfig({\n    plugins: [inertia(), react()],\n});\n",
};
const goMod = 'module shop\n\ngo 1.27\n\nrequire (\n\tgithub.com/larakitdev/larakit-go v0.4.5\n\tgo.laravel.com v0.4.0\n)\n';

const goPanel = `package admin

import (
\tlarakit "github.com/larakitdev/larakit-go"
\t"go.laravel.com/auth"
\t"go.laravel.com/web"

\tpanelui "shop/panel-ui"
\t"shop/themes"
)

func Panel() *larakit.Panel {
\treturn &larakit.Panel{
\t\tName: "Shop", Path: "/admin",
\t\tAccess: func(r *web.Request) bool { return auth.Check(r) },
\t\tLogin:  "/login",
\t\tLogout: auth.Logout,
\t\tLogo:   "/logo.svg", Favicon: "/icon.svg",
\t\tCSP:    larakit.DefaultCSP,
\t\t// The theme's own stylesheet.
\t\tTheme:   larakit.Theme{Stylesheets: []string{"/css/panel.css"}},
\t\tPlugins: []*larakit.Plugin{themes.Plugin(), panelui.Plugin()},
\t}
}
`;
const goThemes = `// Package themes is a plugin.
package themes

import (
\t"embed"
\t"io/fs"

\tlarakit "github.com/larakitdev/larakit-go"
)

//go:embed larakit.json
var manifest []byte

//go:embed assets
var assets embed.FS

// Plugin creates the plugin.
func Plugin() *larakit.Plugin {
\tfiles, err := fs.Sub(assets, "assets")
\tif err != nil {
\t\tpanic(err)
\t}
\treturn &larakit.Plugin{Manifest: manifest, Files: files}
}
`;
const themesManifest = '{\n  "id": "themes",\n  "name": "Themes",\n  "version": "0.0.1",\n  "protocol": 1,\n  "languages": ["go"],\n  "script": "plugin.js",\n  "style": "plugin.css",\n  "bars": ["picker"]\n}\n';
// What `larakit ui publish section` of 0.4.5 wrote.
const panelUi = (block = "  replace('section', ({ Default, ...props }) => {\n    return h(Default, props);\n  });") => ({
  'panel-ui/larakit.json': JSON.stringify({ id: 'panel-ui', name: 'Custom UI Overrides', version: '0.1.0', protocol: 1, languages: ['go', 'rust'], script: 'components.js', style: 'overrides.css', replaces: ['section'] }, null, 2) + '\n',
  'panel-ui/assets/components.js': `// Local component overrides for Larakit (1 replaced part).\n// Works in Go & Rust panels without an extra build step.\n\nexport default ({ React, replace }) => {\n  const h = React.createElement;\n\n  // Customize or wrap "section" — props vary by component (see docs/plugins.md).\n${block}\n};\n`,
  'panel-ui/assets/overrides.css': '/* Custom component styles bundled with panel-ui */\n',
  'panel-ui/ui.go': 'package panelui\n\nimport (\n\t"embed"\n\t"io/fs"\n\n\tlarakit "github.com/larakitdev/larakit-go"\n)\n\n//go:embed larakit.json assets\nvar files embed.FS\n\n// Plugin registers your local UI component overrides on a Larakit panel.\nfunc Plugin() *larakit.Plugin {\n\tmanifest, _ := files.ReadFile("larakit.json")\n\tassets, _ := fs.Sub(files, "assets")\n\treturn &larakit.Plugin{\n\t\tManifest: manifest,\n\t\tFiles:    assets,\n\t}\n}\n',
  'panel-ui/mod.rs': 'use larakit::Plugin;\nuse laravel::embed;\n\npub fn plugin() -> Plugin {\n    Plugin::new(include_str!("larakit.json"))\n        .files(embed!("panel-ui/assets"))\n}\n',
});
const goApp = (extra = {}) => app({
  ...frontend, 'go.mod': goMod, 'admin/admin.go': goPanel, 'themes/plugin.go': goThemes, 'themes/larakit.json': themesManifest,
  'themes/assets/plugin.js': 'export default (api) => {};\n', 'themes/assets/plugin.css': '.picker { color: red; }\n',
  'public/css/panel.css': '/* Larakit Panel Custom Theme (seeded from "ink")\n */\n:root { --lk-bg: #fff; }\n',
  ...panelUi(), ...extra,
});

test('the source mask blanks comments and strings, and keeps offsets', () => {
  const go = 'a := "x{y}" // }\nb := `}` /* { */ c';
  assert.equal(mask(go, 'go').length, go.length);
  assert.ok(!/[{}]/.test(mask(go, 'go')));
  const rs = "let s = r#\"}\"#; let c = '}'; fn f<'a>(x: &'a str) {} /* /* } */ */";
  assert.equal(mask(rs, 'rust').replace(/[^{}]/g, ''), '{}');
});

test('versions: steps between them, and what the app uses', () => {
  assert.equal(compareVersions('0.4.5', '0.5.0'), -1);
  assert.equal(compareVersions('v0.5.0', '0.5.0'), 0);
  assert.equal(stepsBetween('0.4.5', '0.5.0').length, 1);
  assert.equal(stepsBetween('0.5.0', '0.5.0').length, 0);
  assert.equal(stepsBetween('0.4.5', '0.6.3').length, 2);
  assert.equal(stepsBetween('0.5.5', '0.6.3').length, 1);
  assert.equal(stepsBetween('0.6.0', '0.6.3').length, 0);
  assert.throws(() => stepsBetween('0.3.0', '0.5.0'), /older than this upgrade knows/);
  assert.deepEqual(currentVersions(goApp(), 'go'), { server: '0.4.5', npm: undefined, local: false });
  const rs = app({ 'Cargo.toml': '[package]\nname = "x"\n\n[dependencies]\nlarakit = "=0.4.5"\nlaravel-rust = "0.4"\n', 'package.json': '{"dependencies":{"@larakit/react":"^0.4.5"}}' });
  assert.deepEqual(currentVersions(rs, 'rust'), { server: '0.4.5', npm: '0.4.5', local: false });
  const linked = app({ 'Cargo.toml': '[dependencies]\nlarakit = { path = "../larakit/rust" }\n' });
  assert.equal(currentVersions(linked, 'rust').local, true);
});

test('Go: sign-in, CSP, favicon, stylesheets and plugin files', () => {
  const dir = goApp();
  const p = plan(dir, 'go');
  const panel = staged(p, 'admin/admin.go');
  assert.match(panel, /Auth: larakit\.AppAuth\("\/login"\),\n/);
  assert.doesNotMatch(panel, /Logout|Favicon|DefaultCSP|Stylesheets|Theme:|panelui|panel-ui/);
  assert.match(panel, /Logo: {3}"\/logo\.svg",\n/);
  assert.match(panel, /Plugins: \[\]\*larakit\.Plugin\{themes\.Plugin\(\)\},/);
  assert.match(panel, /Parts: map\[string\]string\{"section": "parts\/Section"\},/);
  assert.match(todo(p), /admin\/admin\.go:17 Logout: auth\.Logout was removed.*Logout\("\/logout"\)/);
  // The favicon goes into the root view; the theme's stylesheet into resources/css, imported by app.css.
  assert.match(staged(p, 'resources/views/app.html'), / {8}<link rel="icon" href="\/icon\.svg">\n {8}\{\{viteReactRefresh\}\}/);
  assert.match(staged(p, 'resources/css/larakit-theme.css'), /--lk-bg/);
  assert.match(staged(p, 'resources/css/app.css'), /@import '@larakit\/react\/theme\.css';\n@import '\.\/larakit-theme\.css';\n/);
  assert.match(todo(p), /public\/css\/panel\.css:0 Copied to resources\/css\/larakit-theme\.css/);
  // That theme has no dark colors, so 0.6's step has nothing to say about it.
  assert.doesNotMatch(todo(p), /A theme published before 0\.6/);
  // The plugin's Files and its assets embed go; its manifest gets a ui folder, copied into the app.
  const themes = staged(p, 'themes/plugin.go');
  assert.doesNotMatch(themes, /io\/fs|assets|Files|fs\.Sub|panic/);
  assert.match(themes, /_ "embed"/);
  assert.match(themes, /return &larakit\.Plugin\{Manifest: manifest\}/);
  assert.deepEqual(JSON.parse(staged(p, 'themes/larakit.json')), { id: 'themes', name: 'Themes', version: '0.0.1', protocol: 1, languages: ['go'], ui: 'ui', bars: ['picker'] });
  assert.match(staged(p, 'themes/larakit.json'), /"languages": \["go"\],\n {2}"ui": "ui",/);
  assert.match(staged(p, 'themes/ui/index.tsx'), /bars: \{ picker: \(\) => null \}/);
  assert.equal(staged(p, 'themes/ui/themes.css'), '.picker { color: red; }\n');
  assert.equal(staged(p, 'resources/js/larakit/plugins/themes/index.tsx'), staged(p, 'themes/ui/index.tsx'));
  assert.match(staged(p, 'resources/js/app.tsx'), /import themes from '\.\/larakit\/plugins\/themes';[\s\S]*plugins: \[themes\(\)\]/);
  assert.match(todo(p), /themes\/assets\/plugin\.js:1 The Larakit 0\.4 script of the plugin themes/);
  // panel-ui of 0.4's ui publish, untouched: its parts are the app's components and the folder goes.
  assert.match(staged(p, 'resources/js/larakit/components/parts/Section.tsx'), /<props\.Default \{\.\.\.props\} \/>/);
  assert.equal(p.project.staged.get('panel-ui/ui.go').text, null);
  // Every change was shown with its file and line.
  const shown = p.project.shown.map((s) => `${s.file}:${s.line} ${s.text}`).join('\n');
  assert.match(shown, /admin\/admin\.go:16 Login: "\/login" \/ Logout {2}→ {2}Auth: larakit\.AppAuth\("\/login"\)/);
  assert.match(shown, /admin\/admin\.go:19 CSP: larakit\.DefaultCSP removed/);
  assert.match(shown, /admin\/admin\.go:18 Favicon "\/icon\.svg" {2}→ {2}<link rel="icon"> in resources\/views\/app\.html/);
  assert.match(shown, /admin\/admin\.go:\d+ panelui\.Plugin\(\) {2}→ {2}Parts: "section": "parts\/Section"/);
  // And the frontend: the packages and pages.
  assert.match(staged(p, 'package.json'), /"@larakit\/react": "\^0\.6\.3"/);
  assert.equal(staged(p, 'resources/js/pages/larakit/Dashboard.tsx'), "export { Dashboard as default } from '@larakit/react/pages';\n");
});

test('Go: what a codemod is not sure of goes to the list', () => {
  const dir = goApp({
    'admin/admin.go': goPanel.replace('Login:  "/login",', 'Login: "/login", Auth: larakit.Auth[User](),').replace('"/css/panel.css"', '"/brand/x.css"'),
    'admin/more.go': 'package admin\n\nimport larakit "github.com/larakitdev/larakit-go"\n\nfunc more(p *larakit.Panel) {\n\tp.CSP = larakit.DefaultCSP\n\tp.Favicon = "/x.svg"\n}\n',
    'static/app.js': "fetch('/admin/api/auth', { headers: { 'X-Larakit-As': 'clerk' } });\n",
  });
  const p = plan(dir, 'go');
  const list = todo(p);
  assert.match(list, /admin\/admin\.go:16 Login and Auth are both set/);
  assert.match(list, /The stylesheet \/brand\/x\.css was loaded by the theme/);
  assert.match(list, /admin\/more\.go:6 larakit\.DefaultCSP is gone/);
  assert.match(list, /admin\/more\.go:7 Panel\.Favicon is gone/);
  assert.match(list, /static\/app\.js:1 The X-Larakit-As header is ignored/);
  assert.match(list, /static\/app\.js:1 GET \{panel\}\/api\/auth is gone/);
  assert.match(staged(p, 'admin/admin.go'), /Login: "\/login", Auth: larakit\.Auth\[User\]\(\),/);
});

test('Go: an edited panel-ui override stays, with its line in the list; its own CSS is kept', () => {
  const dir = goApp(panelUi("  replace('section', ({ Default, group, ...props }) => {\n    return h('b', null, 'mine');\n  });"));
  writeFileSync(join(dir, 'panel-ui/assets/overrides.css'), '/* Custom component styles bundled with panel-ui */\n.mine { color: red; }\n');
  const p = plan(dir, 'go');
  assert.match(todo(p), /panel-ui\/assets\/components\.js:8 Old UI override of section: move it to resources\/js\/larakit\/components\/parts\/Section\.tsx/);
  assert.match(todo(p), /Delete panel-ui\/ once its overrides are moved/);
  assert.ok(!p.project.staged.has('panel-ui/ui.go'));
  assert.match(staged(p, 'resources/css/panel-ui.css'), /\.mine/);
  assert.match(staged(p, 'resources/css/app.css'), /@import '\.\/panel-ui\.css';/);
});

test('Go: an app without a frontend gets one, and the Inertia middleware', () => {
  const dir = app({
    'go.mod': goMod, '.gitignore': '/demo\n',
    'app/options.go': 'package app\n\nimport (\n\t"embed"\n\t"io/fs"\n\n\tlaravel "go.laravel.com"\n\t"go.laravel.com/auth"\n\t"go.laravel.com/config"\n)\n\n//go:embed views\nvar views embed.FS\n\nfunc Options() laravel.Options {\n\tpages, _ := fs.Sub(views, "views")\n\treturn laravel.Options{\n\t\tViews: pages,\n\t\tMiddleware: func(m *laravel.Middleware, _ *config.Config) {\n\t\t\tm.Web.Append(auth.Session[User]{})\n\t\t},\n\t}\n}\n',
    'app/views/login.html': '<p>login</p>\n',
    'app/admin.go': 'package app\n\nimport larakit "github.com/larakitdev/larakit-go"\n\nfunc Panel() *larakit.Panel {\n\treturn &larakit.Panel{Name: "A", Path: "/admin", Favicon: "/i.svg"}\n}\n',
  });
  const p = plan(dir, 'go');
  assert.equal(p.front.scaffold, true);
  assert.match(staged(p, 'package.json'), /"@larakit\/core": "\^0\.6\.3"[\s\S]*"laravel-vite-plugin"/);
  assert.match(staged(p, 'vite.config.ts'), /refresh: \["app\/views\/\*\*"\]/);
  assert.match(staged(p, 'app/views/app.html'), /<link rel="icon" href="\/i\.svg">\n {8}\{\{viteReactRefresh\}\}/);
  assert.match(staged(p, 'resources/js/app.tsx'), /larakit\(\{ components/);
  assert.equal(staged(p, '.gitignore'), '/demo\nnode_modules/\n/public/build/\n/public/hot\n');
  const options = staged(p, 'app/options.go');
  assert.match(options, /m\.Web\.Append\(auth\.Session\[User\]\{\}\)\n\t\t\t\/\/ Larakit 0\.5 draws[^\n]*\n\t\t\tm\.Web\.Append\(inertia\.Middleware\{\}\)\n/);
  assert.match(options, /"go\.laravel\.com\/config"\n\t"go\.laravel\.com\/inertia"\n/);
  assert.equal(staged(p, 'app/admin.go'), 'package app\n\nimport larakit "github.com/larakitdev/larakit-go"\n\nfunc Panel() *larakit.Panel {\n\treturn &larakit.Panel{Name: "A", Path: "/admin"}\n}\n');
});

const rustPanel = `//! The admin panel.
mod order;
#[path = "../panel-ui/mod.rs"]
mod panel_ui;

use larakit::{CSP, Panel, Theme};
use crate::models::User;

pub fn panel() -> Panel {
    Panel::new("Admin", "/cms", |request| larakit::user_id(request).is_some())
        .plugin(panel_ui::plugin())
        .screen(order::resource())
        .login("/login")
        .logout::<User>()
        .csp(CSP)
        .favicon("/icon.svg")
        .theme(Theme { stylesheets: vec!["/css/extra.css".into()], ..Default::default() })
}
`;
const rustApp = (extra = {}) => app({
  ...frontend, 'Cargo.toml': '[package]\nname = "shop"\n\n[dependencies]\nlarakit = "=0.4.5"\nlaravel-rust = "0.4"\n',
  'src/admin.rs': rustPanel,
  'plugins/hello/larakit.json': '{\n  "id": "hello",\n  "name": "Hello",\n  "version": "1.0.0",\n  "protocol": 1,\n  "languages": ["rust"],\n  "script": "hello.js",\n  "replaces": ["empty"],\n  "hooks": ["topbar.end"]\n}\n',
  'plugins/hello/assets/hello.js': 'export default () => {};\n',
  'plugins/hello/src/lib.rs': 'use larakit::Plugin;\nuse laravel::embed;\n\npub fn plugin() -> Plugin {\n    Plugin::new(include_str!("../larakit.json")).files(embed!("plugins/hello/assets"))\n}\n',
  'public/css/extra.css': '.extra { color: blue; }\n',
  ...panelUi(), ...extra,
});

test('Rust: sign-in, CSP, favicon, stylesheets and plugin files', () => {
  const p = plan(rustApp(), 'rust');
  const panel = staged(p, 'src/admin.rs');
  assert.equal(panel, `//! The admin panel.
mod order;

use larakit::{Panel, Theme};
use crate::models::User;

pub fn panel() -> Panel {
    Panel::new("Admin", "/cms", |request| larakit::user_id(request).is_some())
        .part("section", "parts/Section")
        .screen(order::resource())
        .auth(larakit::app_auth("/login"))
}
`);
  assert.match(todo(p), /src\/admin\.rs:14 \.logout::<User>\(\) was removed.*\.logout\("\/logout"\)/);
  assert.match(staged(p, 'resources/views/app.html'), /<link rel="icon" href="\/icon\.svg">/);
  assert.equal(staged(p, 'resources/css/extra.css'), '.extra { color: blue; }\n');
  assert.match(staged(p, 'resources/css/app.css'), /@import '\.\/extra\.css';/);
  assert.equal(staged(p, 'plugins/hello/src/lib.rs'), 'use larakit::Plugin;\n\npub fn plugin() -> Plugin {\n    Plugin::new(include_str!("../larakit.json"))\n}\n');
  const ui = staged(p, 'plugins/hello/ui/index.tsx');
  assert.match(ui, /hooks: \{ "topbar\.end": \(\) => null \}/);
  assert.match(ui, /parts: \{ empty: \(props\) => <props\.Default \{\.\.\.props\} \/> \}/);
  assert.equal(p.project.staged.get('panel-ui/mod.rs')?.text ?? null, null);
  const shown = p.project.shown.map((s) => `${s.file}:${s.line} ${s.text}`).join('\n');
  assert.match(shown, /src\/admin\.rs:13 \.login\("\/login"\) \/ \.logout\(\) {2}→ {2}\.auth\(larakit::app_auth\("\/login"\)\)/);
  assert.match(shown, /src\/admin\.rs:15 \.csp\(CSP\) removed/);
  assert.match(shown, /src\/admin\.rs:11 \.plugin\(panel_ui::plugin\(\)\) {2}→ {2}\.part\("section", "parts\/Section"\)/);
});

test('Rust: a chain on one line, and leftovers', () => {
  const p = plan(rustApp({
    'src/admin.rs': 'pub fn panel() -> larakit::Panel {\n    larakit::Panel::new("A", "/a", |_| true).csp(larakit::CSP).favicon(ICON);\n}\nfn other(p: larakit::Panel) -> larakit::Panel { p.csp(larakit::CSP) }\n',
  }), 'rust');
  assert.equal(staged(p, 'src/admin.rs'), 'pub fn panel() -> larakit::Panel {\n    larakit::Panel::new("A", "/a", |_| true);\n}\nfn other(p: larakit::Panel) -> larakit::Panel { p.csp(larakit::CSP) }\n');
  assert.match(todo(p), /src\/admin\.rs:2 The panel's favicon is gone: add <link rel="icon" href=ICON>/);
  assert.match(todo(p), /src\/admin\.rs:4 larakit::CSP is gone/);
  // panel-ui is registered nowhere here, so it is said, not changed.
  assert.match(todo(p), /panel-ui\/larakit\.json:1 Take the panel-ui plugin out of the panel/);
});

// An app of Larakit 0.5.
const go05 = (files) => app({ ...frontend, 'go.mod': goMod.replace('v0.4.5', 'v0.5.5'), ...files });
const theme05 = '/* Larakit Panel Custom Theme (seeded from "ink")\n */\n\n:root {\n  --lk-bg: #fff;\n}\n\n:root[data-lk-mode="dark"] {\n  --lk-bg: #111;\n  --lk-brand: #f0f;\n}\n\n/* Optional */\n';

test('0.5 → 0.6, Go: empty labels, spread options, label fields and never creating', () => {
  const dir = go05({
    'admin/posts.go': `package admin

import (
\tlarakit "github.com/larakitdev/larakit-go"

\t"shop/models"
)

func form() []larakit.Field {
\treturn []larakit.Field{
\t\tlarakit.Repeater("items", "", larakit.TextInput("name", "Name")),
\t\tlarakit.SelectFrom[models.User]("user_id", "", "name", nil),
\t\tlarakit.SelectMany[models.Tag]("tags", "", "name", nil).Label("Tags"),
\t\tlarakit.SelectSearch("city", "City", nil, nil),
\t\tlarakit.Select("country", "Country", models.Countries...),
\t\tlarakit.Radio("size", "Size", "s", "m"),
\t\tlarakit.Field{Key: "x", Label: "X", Type: "text"},
\t}
}

func columns(c larakit.Column) larakit.Column {
\tc.Label = "Name"
\treturn larakit.Column{Key: "name", Label: "Name"}
}

func resource() *larakit.Resource[models.Post] {
\treturn larakit.NewResource[models.Post]().AllowCreate(func(ctx context.Context) bool { return false })
}
`,
    'resources/css/larakit-theme.css': theme05,
  });
  const p = plan(dir, 'go', '0.5.5');
  const posts = staged(p, 'admin/posts.go');
  assert.match(posts, /larakit\.Repeater\("items", "", larakit\.TextInput\("name", "Name"\)\)\.Label\(""\),/);
  assert.match(posts, /larakit\.SelectFrom\[models\.User\]\("user_id", "", "name", nil\)\.Label\(""\),/);
  assert.match(posts, /larakit\.SelectMany\[models\.Tag\]\("tags", "", "name", nil\)\.Label\("Tags"\),/);
  assert.match(posts, /larakit\.SelectSearch\("city", "City", nil, nil\),/);
  assert.match(posts, /larakit\.Field\{Key: "x", Text: "X", Type: "text"\}/);
  assert.match(posts, /return larakit\.Column\{Key: "name", Text: "Name"\}/);
  assert.match(posts, /larakit\.Select\("country", "Country", models\.Countries\.\.\.\),/);
  const list = todo(p);
  assert.match(list, /admin\/posts\.go:15 larakit\.Select\("country", "Country", models\.Countries\.\.\.\) no longer compiles.*larakit\.Select\("country"\)\.Label\("Country"\)\.Choices\(\.\.\.\)/);
  assert.doesNotMatch(list, /Radio/);
  assert.match(list, /admin\/posts\.go:22 If this sets the label of a Column, Field or Entry, write \.Text/);
  assert.match(list, /admin\/posts\.go:27 AllowCreate returning false keeps working\. Write \.Creatable\(false\)/);
  const shown = p.project.shown.map((s) => `${s.file}:${s.line} ${s.text}`).join('\n');
  assert.match(shown, /admin\/posts\.go:11 larakit\.Repeater\("items", "", …\) {2}→ {2}…\.Label\(""\)/);
  assert.match(shown, /admin\/posts\.go:17 larakit\.Field\{Label: …\} {2}→ {2}larakit\.Field\{Text: …\}/);
  // The published theme's dark colors, the app's own, also follow the panel's mode before the script runs.
  const theme = staged(p, 'resources/css/larakit-theme.css');
  assert.match(theme, /:root\[data-lk-mode="dark"\], :root:not\(\[data-lk-mode\]\):has\(\.larakit\[data-lk-theme="dark"\]\) \{\n {2}--lk-bg: #111;\n {2}--lk-brand: #f0f;\n\}\n/);
  assert.match(theme, /@media \(prefers-color-scheme: dark\) \{\n {2}:root:not\(\[data-lk-mode\]\):has\(\.larakit:not\(\[data-lk-theme="light"\]\)\) \{\n {4}--lk-bg: #111;\n {4}--lk-brand: #f0f;\n {2}\}\n\}\n\n\/\* Optional \*\/\n$/);
  assert.match(shown, /resources\/css\/larakit-theme\.css:8 dark colors/);
  // Upgrading again changes the theme no more.
  assert.equal(plan(dir, 'go', '0.6.0').project.staged.get('resources/css/larakit-theme.css'), undefined);
});

test('0.5 → 0.6, Rust: never creating, and a theme it cannot read', () => {
  const p = plan(app({
    ...frontend,
    'Cargo.toml': '[package]\nname = "x"\n\n[dependencies]\nlarakit = "=0.5.5"\nlaravel-rust = "0.3"\n',
    'src/admin.rs': 'pub fn posts() -> larakit::Resource<Post> {\n    larakit::Resource::new("posts")\n        .allow_create(|_request| false)\n        .allow_update(|_| false)\n}\n',
    'resources/css/theme.css': theme05.replace('--lk-brand: #f0f;', '--lk-brand: #f0f;\n  & .x { color: red; }'),
  }), 'rust', '0.5.5');
  const list = todo(p);
  assert.match(list, /src\/admin\.rs:3 \.allow_create\(\) answering false keeps working\. Write \.creatable\(false\)/);
  assert.doesNotMatch(list, /allow_update/);
  assert.match(list, /resources\/css\/theme\.css:8 A theme published before 0\.6/);
  assert.equal(staged(p, 'resources/css/theme.css'), undefined);
});

test('copies: unchanged pages are replaced, changed ones get a .new beside them', () => {
  const page = (name) => `export { ${name} as default } from '@larakit/react/pages';\n`;
  const ui = app({ 'index.tsx': 'export default 2;\n', 'a.css': '.a{}\n', 'new.ts': 'export {};\n' });
  const base = app({ 'index.tsx': 'export default 1;\n', 'a.css': '.a{}\n' });
  const dir = app({
    'resources/js/pages/larakit/Dashboard.tsx': page('Dashboard'),
    'resources/js/pages/larakit/Page.tsx': "// mine\nexport { Page as default } from '@larakit/react/pages';\n",
    'resources/js/larakit/plugins/stars/larakit.json': '{"id":"stars","version":"1.0.0"}\n',
    'resources/js/larakit/plugins/stars/index.tsx': 'export default 1;\n',
    'resources/js/larakit/plugins/stars/a.css': '.a{ color: red }\n',
    'resources/js/larakit/plugins/other/larakit.json': '{"id":"other","version":"1.0.0"}\n',
    'resources/js/larakit/plugins/other/index.tsx': 'export default 1; // mine\n',
  });
  const project = planUpgrade(dir, { lang: 'go', from: '0.5.0' }).project;
  project.staged.clear();
  const report = refreshCopies(project, { plugins: [
    { id: 'stars', ui, base, manifest: '{"id":"stars","version":"2.0.0"}\n' },
    { id: 'other', ui, base: undefined, manifest: '{"id":"other","version":"2.0.0"}\n' },
  ] });
  const at = (f) => project.staged.get(f)?.text;
  assert.equal(at('resources/js/pages/larakit/Dashboard.tsx'), undefined);
  assert.equal(at('resources/js/pages/larakit/Page.tsx.new'), page('Page'));
  assert.equal(at('resources/js/pages/larakit/Page.tsx'), undefined);
  // stars: index.tsx was as copied, so it is replaced; a.css was changed, so its new one goes beside it.
  assert.equal(at('resources/js/larakit/plugins/stars/index.tsx'), 'export default 2;\n');
  assert.equal(at('resources/js/larakit/plugins/stars/a.css.new'), '.a{}\n');
  assert.equal(at('resources/js/larakit/plugins/stars/new.ts'), 'export {};\n');
  assert.equal(at('resources/js/larakit/plugins/stars/larakit.json'), '{"id":"stars","version":"2.0.0"}\n');
  // other: the ui it came from is unknown, so a file that differs is treated as changed.
  assert.equal(at('resources/js/larakit/plugins/other/index.tsx.new'), 'export default 2;\n');
  assert.deepEqual(report.plugins, ['stars', 'other']);
  assert.deepEqual(report.kept.map((k) => [k.file, k.added, k.removed]), [
    ['resources/js/pages/larakit/Page.tsx', 0, 1],
    ['resources/js/larakit/plugins/stars/a.css', 1, 1],
    ['resources/js/larakit/plugins/other/index.tsx', 1, 1],
  ]);
});

test('--dry-run shows the changes and the list, and changes nothing', () => {
  const dir = goApp();
  const before = readFileSync(join(dir, 'admin/admin.go'), 'utf8');
  const r = cli(dir, ['upgrade', '--dry-run']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Larakit 0\.4\.5 → 0\.6\.3 · Laravel Go · dry run/);
  assert.match(r.out, /These code changes will be made:\n│ {2}admin\/admin\.go:16 +Login: "\/login" \/ Logout {2}→ {2}Auth: larakit\.AppAuth\("\/login"\)/);
  assert.match(r.out, /change {2}admin\/admin\.go/);
  assert.match(r.out, /delete {2}panel-ui\/ui\.go/);
  assert.match(r.out, /go get github\.com\/larakitdev\/larakit-go@v0\.6\.3/);
  assert.match(r.out, /Do this yourself:/);
  assert.match(r.out, /Dry run: nothing changed\./);
  assert.equal(readFileSync(join(dir, 'admin/admin.go'), 'utf8'), before);
  assert.ok(!existsSync(join(dir, 'resources/js/pages/larakit')));
  assert.equal(cli(dir, ['upgrade']).code, 2, 'without a terminal it needs --yes');
});

test('an app on another Laravel version is told to upgrade Laravel first, and nothing changes', () => {
  const dir = goApp({ 'go.mod': goMod.replace('go.laravel.com v0.4.0', 'go.laravel.com v0.3.0') });
  const before = readFileSync(join(dir, 'admin/admin.go'), 'utf8');
  const r = cli(dir, ['upgrade', '--dry-run']);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /Larakit needs Laravel Go 0\.4\.x; this app uses v0\.3\.0\. Upgrade Laravel first \(ask your agent to use Laravel's upgrade skill/);
  assert.equal(readFileSync(join(dir, 'admin/admin.go'), 'utf8'), before);
});

test('the Laravel version an app asks for', () => {
  assert.equal(frameworkOf(goApp(), 'go'), 'v0.4.0');
  assert.equal(frameworkOf(app({ 'Cargo.toml': '[dependencies]\nlaravel-rust = { version = "0.3", features = ["database"] }\n' }), 'rust'), '0.3');
  assert.equal(frameworkOf(app({ 'Cargo.toml': '[dependencies]\nlaravel-rust = "^0.4.1"\n' }), 'rust'), '^0.4.1');
  assert.equal(frameworkOf(app({}), 'go'), undefined);
  for (const v of ['v0.4.0', 'v0.4.12', '0.4', '^0.4.1', '=0.4.0']) assert.ok(onFramework(v), v);
  for (const v of ['v0.3.0', '0.3', 'v1.4.0', '0.40']) assert.ok(!onFramework(v), v);
});

test('a build that breaks puts every file back', () => {
  const dir = goApp();
  const files = ['admin/admin.go', 'themes/plugin.go', 'themes/larakit.json', 'go.mod', 'package.json', 'resources/js/app.tsx', 'panel-ui/ui.go'];
  const before = Object.fromEntries(files.map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
  // go and npm that do what upgrade asks, except the build, which fails.
  const bin = join(work, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'go'), '#!/bin/sh\nif [ "$1" = build ]; then echo "admin/admin.go:3:1: undefined: larakit.Nope" >&2; exit 1; fi\nexit 0\n');
  writeFileSync(join(bin, 'npm'), '#!/bin/sh\nexit 0\n');
  writeFileSync(join(bin, 'gofmt'), '#!/bin/sh\nexit 0\n');
  for (const b of ['go', 'npm', 'gofmt']) chmodSync(join(bin, b), 0o755);
  const r = cli(dir, ['upgrade', '--yes'], { PATH: `${bin}:${process.env.PATH}` });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /✓ {2}Code updated/);
  assert.match(r.out, /✗ {2}Built/);
  assert.match(r.out, /admin\/admin\.go:3:1: undefined: larakit\.Nope/);
  assert.match(r.out, /All changes were rolled back\./);
  for (const f of files) assert.equal(readFileSync(join(dir, f), 'utf8'), before[f], f);
  for (const gone of ['resources/js/pages/larakit', 'themes/ui', 'resources/js/larakit', 'resources/css/larakit-theme.css', '.larakit-upgrade.lock']) {
    assert.ok(!existsSync(join(dir, gone)), gone);
  }
});
