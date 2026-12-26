import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';

const work = mkdtempSync(join(tmpdir(), 'larakit-install-'));
after(() => rmSync(work, { recursive: true }));
// go and cargo stand-ins for the migrations roles install runs: they note their arguments in ran.txt and answer as
// the app does, or as an app whose database doesn't answer when STUB_FAIL is set.
const stubs = join(work, 'bin');
mkdirSync(stubs);
for (const name of ['go', 'cargo']) {
  writeFileSync(join(stubs, name), '#!/bin/sh\necho "$0 $*" >> ran.txt\nif [ -n "$STUB_FAIL" ]; then echo "Error: connection refused" >&2; exit 1; fi\necho "2 migrations ran"\n', { mode: 0o755 });
}
const cli = (cwd, ...args) => {
  if (args[0] === 'install') args.push('--scaffold-only');
  const env = args[0] === 'roles' ? { ...process.env, PATH: `${stubs}:${process.env.PATH}` } : process.env;
  if (args.includes('--fail')) {
    args.splice(args.indexOf('--fail'), 1);
    env.STUB_FAIL = '1';
  }
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env });
  return { code: r.status, out: r.stdout + r.stderr };
};
const read = (dir, file) => readFileSync(join(dir, file), 'utf8');

// New Laravel Go and Rust projects, as `laravel new` (Laravel CLI 0.5.0) makes them.
const skeletons = {
  go: {
    'go.mod': "module app\n\ngo 1.27\n\nignore ./node_modules\n\nrequire go.laravel.com v0.5.0\n\nrequire (\n\tgithub.com/cenkalti/backoff/v5 v5.0.3 // indirect\n\tgithub.com/cespare/xxhash/v2 v2.3.0 // indirect\n\tgithub.com/gabriel-vasile/mimetype v1.4.16 // indirect\n\tgithub.com/gertd/go-pluralize v0.2.1 // indirect\n\tgithub.com/go-logr/logr v1.4.4 // indirect\n\tgithub.com/go-logr/stdr v1.2.2 // indirect\n\tgithub.com/google/go-cmp v0.7.0 // indirect\n\tgithub.com/google/uuid v1.6.0 // indirect\n\tgithub.com/grpc-ecosystem/grpc-gateway/v2 v2.30.0 // indirect\n\tgithub.com/jackc/pgpassfile v1.0.0 // indirect\n\tgithub.com/jackc/pgservicefile v0.0.0-20240606120523-5a60cdf6a761 // indirect\n\tgithub.com/jackc/pgx/v5 v5.12.0 // indirect\n\tgithub.com/jackc/puddle/v2 v2.2.3 // indirect\n\tgithub.com/joho/godotenv v1.5.1 // indirect\n\tgithub.com/redis/go-redis/v9 v9.23.0 // indirect\n\tgithub.com/rs/cors v1.11.1 // indirect\n\tgo.opentelemetry.io/auto/sdk v1.2.1 // indirect\n\tgo.opentelemetry.io/otel v1.47.0 // indirect\n\tgo.opentelemetry.io/otel/exporters/otlp/otlptrace v1.47.0 // indirect\n\tgo.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp v1.47.0 // indirect\n\tgo.opentelemetry.io/otel/log v1.47.0 // indirect\n\tgo.opentelemetry.io/otel/metric v1.47.0 // indirect\n\tgo.opentelemetry.io/otel/sdk v1.47.0 // indirect\n\tgo.opentelemetry.io/otel/trace v1.47.0 // indirect\n\tgo.opentelemetry.io/proto/otlp v1.11.0 // indirect\n\tgo.uber.org/atomic v1.12.0 // indirect\n\tgolang.org/x/crypto v0.59.0 // indirect\n\tgolang.org/x/net v0.62.0 // indirect\n\tgolang.org/x/sync v0.25.0 // indirect\n\tgolang.org/x/sys v0.50.0 // indirect\n\tgolang.org/x/term v0.48.0 // indirect\n\tgolang.org/x/text v0.44.0 // indirect\n\tgoogle.golang.org/genproto/googleapis/api v0.0.0-20260928230214-8a89bd6388cc // indirect\n\tgoogle.golang.org/genproto/googleapis/rpc v0.0.0-20260928230214-8a89bd6388cc // indirect\n\tgoogle.golang.org/grpc v1.83.2 // indirect\n\tgoogle.golang.org/protobuf v1.36.12 // indirect\n)\n",
    'bootstrap/app.go': "package bootstrap\n\nimport (\n\tlaravel \"go.laravel.com\"\n\t\"go.laravel.com/auth\"\n\t\"go.laravel.com/config\"\n\t\"go.laravel.com/db\"\n\t\"go.laravel.com/db/postgres\"\n\t\"go.laravel.com/inertia\"\n\t\"go.laravel.com/web\"\n\n\t\"app/commands\"\n\t\"app/database/migrations\"\n\t\"app/database/schema\"\n\t\"app/database/seeders\"\n\t\"app/jobs\"\n\t\"app/listeners\"\n\t\"app/models\"\n\t\"app/resources\"\n\t\"app/routes\"\n\t\"app/services\"\n)\n\nfunc Options() laravel.Options {\n\treturn laravel.Options{\n\t\tRoutes: laravel.Routes{\n\t\t\tWeb:      routes.Web,\n\t\t\tAPI:      routes.API,\n\t\t\tChannels: routes.Channels,\n\t\t\tHealth:   \"/up\",\n\t\t},\n\t\tMiddleware: func(m *laravel.Middleware, cfg *config.Config) {\n\t\t\tm.Web.Append(auth.Session[models.User]{})\n\n\t\t\tm.Web.Append(inertia.Middleware{\n\t\t\t\tShare:     share,\n\t\t\t\tErrorPage: \"Error\",\n\t\t\t})\n\t\t},\n\t\tViews: resources.Views,\n\n\t\tDrivers:    []db.Driver{postgres.Driver},\n\t\tMigrations: migrations.All,\n\t\tSchema:     schema.Dumps,\n\t\tSeeders:    seeders.All,\n\n\t\tCommands:  commands.All,\n\t\tSchedule:  commands.Schedule,\n\t\tListeners: listeners.All,\n\t\tJobs:      jobs.All,\n\n\t\tServices: laravel.BuildServices(services.New),\n\t}\n}\n\nfunc share(r *web.Request) (inertia.Props, error) {\n\treturn inertia.Props{\n\t\t\"name\":   config.From(r).App.Name,\n\t\t\"status\": r.Session().Get(\"status\"),\n\t}, nil\n}\n",
    'models/user.go': "package models\n\nimport (\n\t\"context\"\n\t\"time\"\n\n\t\"go.laravel.com/auth\"\n)\n\ntype User struct {\n\tID              int64      `json:\"id\"`\n\tName            string     `json:\"name\"`\n\tEmail           string     `json:\"email\"`\n\tEmailVerifiedAt *time.Time `json:\"email_verified_at\"`\n\tPassword        string     `json:\"-\"`\n\tRememberToken   *string    `json:\"-\"`\n\tCreatedAt       time.Time  `json:\"created_at\"`\n\tUpdatedAt       time.Time  `json:\"updated_at\"`\n}\n\nfunc CurrentUser(ctx context.Context) *User {\n\treturn auth.User[User](ctx)\n}\n",
  },
  rust: {
    'Cargo.toml': "[package]\nname = \"rsapp\"\nversion = \"0.1.0\"\nedition = \"2024\"\nrust-version = \"1.99\"\npublish = false\n\n# Keep `app` as the library name when renaming the package.\n[lib]\nname = \"app\"\n\n[dependencies]\nlaravel-rust = { version = \"0.3\", features = [\"database-postgres\", \"redis\", \"sqs\"] }\nmimalloc = \"0.1\"\nserde = { version = \"1\", features = [\"derive\"] }\nserde_json = \"1\"\nthiserror = \"2\"\ntokio = { version = \"1\", features = [\"fs\", \"io-util\", \"macros\"] }\ntracing = \"0.1\"\n\n# Line tables keep panic and backtrace locations while making builds faster and binaries smaller.\n[profile.dev]\ndebug = \"line-tables-only\"\n\n[profile.dev.package.\"*\"]\ndebug = false\n",
    'src/lib.rs': "mod app;\npub mod config;\nmod console;\npub mod events;\npub mod http;\npub mod listeners;\npub mod models;\npub mod routes;\n#[path = \"../database/seeders/mod.rs\"]\npub mod seeders;\npub mod testing;\n\npub use app::{configure, create};\n",
    'src/models/mod.rs': "mod user;\n\npub use user::{User, UserFactory};\n",
    'src/models/user.rs': "use laravel::auth::{Authenticatable, RememberToken};\nuse laravel::hash::PasswordHash;\nuse laravel::model::{Faker, IntoCreate, create, factory, model};\nuse laravel::time::Timestamp;\n\n#[model]\n#[derive(Authenticatable)]\npub struct User {\n    pub id: u64,\n    pub name: String,\n    pub email: String,\n    pub email_verified_at: Option<Timestamp>,\n    #[serde(skip)]\n    pub password: PasswordHash,\n    #[serde(skip)]\n    pub remember_token: Option<RememberToken>,\n    pub created_at: Timestamp,\n    pub updated_at: Timestamp,\n}\n\n#[factory(User)]\npub struct UserFactory;\n\nimpl UserFactory {\n    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {\n        create!(User {\n            name: fake.name(),\n            email: fake.unique().email(),\n            email_verified_at: laravel::now(),\n            password: \"password\",\n        })\n    }\n\n    pub fn unverified(self) -> Self {\n        self.state(|user, _| user.email_verified_at(None::<Timestamp>))\n    }\n}\n",
    'src/app.rs': "use laravel::foundation::ApplicationBuilder;\nuse laravel::{Application, inertia, model};\n\nuse crate::http::middleware::{HandleInertiaRequests, example_middleware};\nuse crate::models::User;\nuse crate::routes;\n\nlaravel::db::migrations!(fn migrations = \"database/migrations\");\n\npub fn configure() -> ApplicationBuilder {\n    Application::configure()\n        .with_migrations(migrations())\n        .with_schema(laravel::db::schema!(\"database/schema\"))\n        .with_auth(|auth, _| {\n            auth.session::<model::Users<User>>();\n        })\n        .with_routing(|routing, _| {\n            routing\n                .web(routes::web::routes)\n                .api(routes::api::routes)\n                .channels(routes::channels::routes)\n                .health(\"/up\");\n        })\n        .with_middleware(|middleware, _| {\n            middleware.web(|web| {\n                web.append(inertia::middleware(HandleInertiaRequests))\n                    .append(example_middleware);\n            });\n        })\n}\n\npub fn create() -> Application {\n    configure().create()\n}\n",
  },
};
// The React frontend both starters have (Laravel CLI 0.5.1), shortened.
const frontend = {
  'package.json': '{\n    "private": true,\n    "type": "module",\n    "scripts": {\n        "dev": "concurrently \\"npm run dev:server\\" \\"npm run dev:vite\\"",\n        "build": "vp build"\n    },\n    "dependencies": {\n        "@inertiajs/react": "^3.8.0",\n        "@inertiajs/vite": "^3.8.0",\n        "@tailwindcss/vite": "^4.3.3",\n        "@vitejs/plugin-react": "^6.1.1",\n        "react": "^19.3.0",\n        "react-dom": "^19.3.0",\n        "tailwindcss": "^4.3.3",\n        "vite": "npm:@voidzero-dev/vite-plus-core@8.3.8001"\n    },\n    "devDependencies": {\n        "laravel-vite-plugin": "^3.2.0",\n        "vite-plus": "1.8.0"\n    }\n}\n',
  'package-lock.json': '{}\n',
  'resources/js/app.tsx': "import '../css/app.css';\nimport { createInertiaApp } from '@inertiajs/react';\n\nvoid createInertiaApp({\n    serverHead: true,\n    progress: {\n        color: '#F53003',\n    },\n});\n",
  'resources/css/app.css': "@import 'tailwindcss';\n\n@source '../js';\n\n@source not '../../storage';\n\n@theme {\n    --font-sans: 'Instrument Sans', ui-sans-serif;\n}\n",
  'vite.config.ts': "import inertia from '@inertiajs/vite';\nimport tailwindcss from '@tailwindcss/vite';\nimport react from '@vitejs/plugin-react';\nimport laravel from 'laravel-vite-plugin';\nimport { defineConfig, lazyPlugins } from 'vite-plus';\n\nexport default defineConfig({\n    lint: {\n        ignorePatterns: ['public/**', 'bootstrap/ssr/**', 'storage/**'],\n    },\n    fmt: {\n        ignorePatterns: ['**/*.md', 'resources/views/**'],\n    },\n    plugins: lazyPlugins(() => [\n        laravel({ input: 'resources/js/app.tsx', refresh: ['resources/views/**'], detectTls: false }),\n        inertia(),\n        react(),\n        tailwindcss(),\n    ]),\n    server: {\n        host: 'localhost',\n        watch: { ignored: ['**/storage/**'] },\n    },\n});\n",
};
let n = 0;
const project = (lang, change = {}) => {
  const dir = join(work, `${lang}${n++}`);
  for (const [file, text] of Object.entries({ ...frontend, ...skeletons[lang], ...change })) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
  return dir;
};

test('Go: install with roles, then again', () => {
  const dir = project('go');
  const first = cli(dir, 'install', '--roles', '--yes');
  assert.equal(first.code, 0, first.out);
  assert.match(first.out, /create {2}admin\/admin\.go/);
  assert.match(first.out, /create {2}resources\/js\/pages\/larakit\/Resource\/Index\.tsx/);
  assert.match(first.out, /change {2}resources\/js\/app\.tsx/);
  assert.match(first.out, /change {2}bootstrap\/app\.go/);
  const panel = read(dir, 'admin/admin.go');
  assert.ok(panel.includes('Dashboard: append([]*larakit.Widget{'));
  // The panel names the list of what is in admin/resources, admin/pages and admin/widgets once.
  assert.match(panel, /Screens: +discoveredScreens\(\),\n\t\tPages: +discoveredPages\(\),/);
  assert.match(panel, /\t\t\}, discoveredWidgets\(\)\.\.\.\),\n/);
  assert.match(first.out, /create {2}admin\/discovered\.go/);
  assert.match(read(dir, 'admin/discovered.go'), /^\/\/ Code generated by larakit discover\. DO NOT EDIT\.\n[\s\S]*func discoveredScreens\(\) \[\]larakit\.Screen \{\n\treturn nil\n\}/);
  assert.ok(panel.includes('"welcome", "Welcome to Larakit"'));
  assert.ok(panel.includes('"documentation", "Documentation"'));
  assert.ok(panel.includes('"Read the docs", "https://larakit.com/docs"'));
  assert.ok(panel.includes('{Label: "Version", Value: larakit.Version()}'));
  assert.match(panel, /Path: +"\/admin"/);
  // Guests sign in on the panel's own page.
  assert.match(panel, /Auth: larakit\.Auth\[models\.User\]\(\),/);
  assert.match(panel, /Guests sign in at \/admin\/login\./);
  assert.match(panel, /"app\/models"/);
  // install makes the first admin a super admin, by the id larakit:user gives.
  assert.match(panel, /Roles: &larakit\.Roles\{User: auth\.ID, SuperAdmins: \[\]string\{\}\}/);
  // With roles comes the Roles screen, which manages them.
  assert.match(panel, /^\tp := &larakit\.Panel\{$/m);
  assert.match(panel, /\t\t\/\/ larakit:roles end\n\t\}\n\t\/\/ The Roles screen[^\n]*\n\treturn p\.RolesScreen\(\)\n\}\n$/);
  const app = read(dir, 'bootstrap/app.go');
  assert.match(app, /Packages: +\[\]laravel\.Package\{admin\.Panel\(\)\},/);
  // Among the application's own imports, where gofmt keeps them.
  assert.match(app, /"go\.laravel\.com\/web"\n\n\t"app\/admin"\n\t"app\/commands"/);

  const again = cli(dir, 'install', '--roles', '--yes');
  assert.equal(again.code, 0, again.out);
  assert.match(again.out, /installed already\. Nothing changed/);
  assert.equal(read(dir, 'bootstrap/app.go'), app);
  assert.equal(read(dir, 'admin/admin.go'), panel);
});

test('Go: "no" to roles leaves no roles, and they can come later and go again', () => {
  const dir = project('go');
  assert.equal(cli(dir, 'install', '--no-roles', '--yes').code, 0);
  const without = read(dir, 'admin/admin.go');
  assert.doesNotMatch(without, /Roles:/);

  const on = cli(dir, 'roles', 'install', '--super', '7', '--yes');
  assert.equal(on.code, 0, on.out);
  // The tables of the roles are made right away: a panel with roles and no tables answers 500.
  assert.match(on.out, /Migrated: 2 migrations ran\./);
  assert.match(read(dir, 'ran.txt'), /\/go run \. migrate\n$/);
  assert.match(read(dir, 'admin/admin.go'), /SuperAdmins: \[\]string\{"7"\}/);
  assert.match(read(dir, 'admin/admin.go'), /\treturn p\.RolesScreen\(\)\n/);
  const withScreen = read(dir, 'admin/admin.go');
  assert.match(cli(dir, 'roles', 'install', '--yes').out, /installed already/);
  assert.equal(read(dir, 'admin/admin.go'), withScreen);
  // Nothing changed, so nothing ran.
  assert.equal(read(dir, 'ran.txt').split('\n').filter(Boolean).length, 1);

  // Roles that an older larakit turned on, without the screen, get only the screen.
  writeFileSync(join(dir, 'admin/admin.go'), withScreen.replace('\tp := &larakit.Panel{', '\treturn &larakit.Panel{').replace(/\t\/\/ The Roles screen[^\n]*\n\treturn p\.RolesScreen\(\)\n/, ''));
  const screen = cli(dir, 'roles', 'install', '--yes');
  assert.equal(screen.code, 0, screen.out);
  assert.match(screen.out, /turn the Roles screen on/);
  assert.doesNotMatch(screen.out, /Nobody is a super admin/);
  assert.equal(read(dir, 'admin/admin.go'), withScreen);

  const off = cli(dir, 'roles', 'remove', '--yes');
  assert.equal(off.code, 0, off.out);
  assert.match(off.out, /tables .* stay/);
  assert.equal(read(dir, 'admin/admin.go'), without);
  assert.match(cli(dir, 'roles', 'remove', '--yes').out, /not installed/);
});

test('roles install says how to make the tables when it does not, or cannot, migrate', () => {
  const dir = project('go');
  assert.equal(cli(dir, 'install', '--no-roles', '--yes').code, 0);
  const skipped = cli(dir, 'roles', 'install', '--super', '1', '--yes', '--no-migrate');
  assert.equal(skipped.code, 0, skipped.out);
  assert.match(skipped.out, /Run go run \. migrate before you open the panel/);
  assert.ok(!existsSync(join(dir, 'ran.txt')));

  const other = project('rust');
  assert.equal(cli(other, 'install', '--no-roles', '--yes').code, 0);
  const failed = cli(other, 'roles', 'install', '--super', '1', '--yes', '--fail');
  assert.equal(failed.code, 1, failed.out);
  assert.match(failed.out, /Can't connect to the database\. Check DB_\* in \.env\./);
  assert.match(failed.out, /Run cargo run -- migrate before you open the panel/);
  // The panel file keeps its roles: running the migrations is what is left.
  assert.match(read(other, 'src/admin.rs'), /\.roles_screen\(\)/);

  // In production it asks, and without anyone to answer it leaves the migrations to you, unless --migrate.
  const prod = project('go', { '.env': 'APP_ENV=production\n' });
  assert.equal(cli(prod, 'install', '--no-roles', '--yes').code, 0);
  assert.match(cli(prod, 'roles', 'install', '--super', '1', '--yes').out, /Run go run \. migrate/);
  assert.ok(!existsSync(join(prod, 'ran.txt')));
  assert.equal(cli(prod, 'roles', 'remove', '--yes').code, 0);
  assert.match(cli(prod, 'roles', 'install', '--super', '1', '--yes', '--migrate').out, /Migrated/);
});

test('Go: an application with packages keeps them', () => {
  const dir = project('go', { 'bootstrap/app.go': skeletons.go['bootstrap/app.go'].replace('\t\tRoutes:', '\t\tPackages: []laravel.Package{\n\t\t\tinspire.New(),\n\t\t},\n\t\tRoutes:') });
  assert.equal(cli(dir, 'install', '--no-roles', '--path', '/office', '--yes').code, 0);
  assert.match(read(dir, 'bootstrap/app.go'), /Packages: \[\]laravel\.Package\{\n\t\t\tadmin\.Panel\(\),\n\t\t\tinspire\.New\(\),/);
  assert.match(read(dir, 'admin/admin.go'), /Path: +"\/office"/);
});

test('Go: a file it does not know is left alone, with what to do', () => {
  const dir = project('go', { 'bootstrap/app.go': 'package bootstrap\n\nvar options = build()\n' });
  const r = cli(dir, 'install', '--no-roles', '--yes');
  assert.equal(r.code, 1);
  assert.match(r.out, /You do this yourself: Add admin\.Panel\(\) to Packages/);
  assert.equal(read(dir, 'bootstrap/app.go'), 'package bootstrap\n\nvar options = build()\n');
});

test('Go: a panel file of its own is never overwritten', () => {
  const dir = project('go', { 'admin/admin.go': 'package admin\n' });
  const r = cli(dir, 'install', '--yes');
  assert.equal(r.code, 2);
  assert.match(r.out, /larakit install did not make it/);
  assert.equal(read(dir, 'admin/admin.go'), 'package admin\n');
  assert.match(cli(dir, 'roles', 'install', '--yes').out, /can't tell where roles go/);
});

test('Rust: install with roles, then again', () => {
  const dir = project('rust');
  const first = cli(dir, 'install', '--roles', '--yes');
  assert.equal(first.code, 0, first.out);
  const panel = read(dir, 'src/admin.rs');
  assert.ok(panel.includes('.dashboard(['));
  assert.ok(panel.includes('"welcome", "Welcome to Larakit"'));
  assert.ok(panel.includes('"documentation", "Documentation"'));
  assert.ok(panel.includes('"Read the docs", "https://larakit.com/docs"'));
  assert.ok(panel.includes('Stat::new("Version", larakit::version())'));
  assert.match(panel, /Panel::new\("Admin", "\/admin", \|request\| larakit::user_id\(request\)\.is_some\(\)\)/);
  assert.match(panel, /^use larakit::{Panel, Stat, stats};$/m);
  assert.match(panel, /\.auth\(larakit::auth::<User>\(\)\)/);
  assert.match(panel, /\.roles\(larakit::Roles::logged_in\(\)\.super_admins\(\[\]\)\)\n[^\n]*Roles screen[^\n]*\n {8}\.roles_screen\(\)\n {8}\/\/ larakit:roles end\n/);
  assert.match(read(dir, 'src/app.rs'), /Application::configure\(\)\n {8}\.with_providers\(\|providers\| \{\n {12}providers\.add\(crate::admin::panel\(\)\);\n {8}\}\)\n {8}\.with_migrations/);
  assert.match(read(dir, 'src/lib.rs'), /^pub mod admin;$/m);
  assert.equal(read(dir, 'Cargo.toml'), skeletons.rust['Cargo.toml']);

  const files = ['src/admin.rs', 'src/app.rs', 'src/lib.rs', 'Cargo.toml', 'package.json', 'resources/js/app.tsx'].map((f) => read(dir, f));
  assert.match(cli(dir, 'install', '--yes').out, /installed already\. Nothing changed/);
  assert.deepEqual(['src/admin.rs', 'src/app.rs', 'src/lib.rs', 'Cargo.toml', 'package.json', 'resources/js/app.tsx'].map((f) => read(dir, f)), files);
});

test('Rust: providers that are there already keep their place', () => {
  const dir = project('rust', { 'src/app.rs': skeletons.rust['src/app.rs'].replace('.with_routing', '.with_providers(|p| {\n            p.add(Inspire);\n        })\n        .with_routing') });
  assert.equal(cli(dir, 'install', '--no-roles', '--yes').code, 0);
  assert.match(read(dir, 'src/app.rs'), /\.with_providers\(\|p\| \{\n {12}p\.add\(crate::admin::panel\(\)\);\n {12}p\.add\(Inspire\);/);
  assert.doesNotMatch(read(dir, 'src/admin.rs'), /roles\(/);
  const without = read(dir, 'src/admin.rs');
  assert.equal(cli(dir, 'roles', 'install', '--super', '1', '--yes').code, 0);
  assert.match(read(dir, 'ran.txt'), /\/cargo run --quiet -- migrate\n$/);
  const on = read(dir, 'src/admin.rs');
  assert.match(on, /\.super_admins\(\["1"\]\)\)\n[^\n]*\n {8}\.roles_screen\(\)\n/);
  assert.match(cli(dir, 'roles', 'install', '--yes').out, /installed already/);
  assert.equal(read(dir, 'src/admin.rs'), on);
  // Roles without the screen, from an older larakit, get only the screen.
  writeFileSync(join(dir, 'src/admin.rs'), on.replace(/[^\n]*Roles screen[^\n]*\n {8}\.roles_screen\(\)\n/, ''));
  assert.match(cli(dir, 'roles', 'install', '--yes').out, /turn the Roles screen on/);
  assert.equal(read(dir, 'src/admin.rs'), on);
  assert.equal(cli(dir, 'roles', 'remove', '--yes').code, 0);
  assert.doesNotMatch(read(dir, 'src/admin.rs'), /roles\(|roles_screen/);
  assert.equal(read(dir, 'src/admin.rs'), without);
});

test('Rust: a chain on one line is split', () => {
  const dir = project('rust', { 'src/app.rs': 'pub fn configure() -> ApplicationBuilder {\n    Application::configure().with_migrations(m)\n}\n' });
  assert.equal(cli(dir, 'install', '--no-roles', '--yes').code, 0);
  assert.equal(read(dir, 'src/app.rs'), 'pub fn configure() -> ApplicationBuilder {\n    Application::configure()\n        .with_providers(|providers| {\n            providers.add(crate::admin::panel());\n        })\n        .with_migrations(m)\n}\n');
});

test('Roles without a super admin say the panel is empty', () => {
  const r = cli(project('go'), 'install', '--roles', '--yes');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Nobody is a super admin yet/);
});

test('without --yes and nobody to ask, nothing changes', () => {
  const dir = project('go');
  const r = cli(dir, 'install', '--no-roles');
  assert.equal(r.code, 2);
  assert.match(r.out, /Add --yes/);
  assert.equal(existsSync(join(dir, 'admin')), false);
});

test('only a Laravel project, and only good answers', () => {
  assert.match(cli(work, 'install', '--yes').out, /not a Laravel Go or Rust project/);
  assert.match(cli(project('go'), 'install', '--path', 'admin', '--yes').out, /can't be the panel's address/);
  // The first admin is the super admin: install has no --super, roles install still does.
  assert.match(cli(project('go'), 'install', '--roles', '--super', '1', '--yes').out, /Unknown option --super for larakit install/);
  assert.match(cli(project('go'), 'roles', 'install', '--super', 'a"b', '--yes').out, /can't be a user id/);
  assert.match(cli(project('go'), 'install', '--roles', '--no-roles').out, /can't go together/);
  assert.match(cli(project('go'), 'install', '--module', 'x').out, /Unknown option --module for larakit install/);
});

test('Without the User model of a new application, the panel has no user menu', () => {
  for (const [lang, file, panel] of [['go', 'models/user.go', 'admin/admin.go'], ['rust', 'src/models/user.rs', 'src/admin.rs']]) {
    const dir = project(lang, { [file]: lang === 'go' ? 'package models\n\ntype User struct{ ID int64 }\n' : 'pub struct User { pub id: u64 }\n' });
    const r = cli(dir, 'install', '--yes');
    assert.equal(r.code, 0, r.out);
    assert.doesNotMatch(read(dir, panel), /Auth|auth::<|models/);
  }
});

test('the frontend gets @larakit/*, the pages, larakit() in app.tsx and the theme in app.css', () => {
  const dir = project('go');
  assert.equal(cli(dir, 'install', '--no-roles', '--yes').code, 0);
  const pkg = JSON.parse(read(dir, 'package.json'));
  assert.equal(pkg.dependencies['@larakit/core'], '^0.6.5');
  assert.equal(pkg.dependencies['@larakit/react'], '^0.6.5');
  assert.deepEqual(Object.keys(pkg.dependencies), Object.keys(pkg.dependencies).toSorted());
  assert.match(read(dir, 'package.json'), /^ {4}"private": true,$/m);
  for (const [page, name] of [['Dashboard', 'Dashboard'], ['Page', 'Page'], ['Profile', 'Profile'], ['Error', 'Error'], ['Resource/Index', 'ResourceIndex'], ['Auth/Login', 'Login'], ['Auth/ForgotPassword', 'ForgotPassword'], ['Auth/ResetPassword', 'ResetPassword']]) {
    assert.equal(read(dir, `resources/js/pages/larakit/${page}.tsx`), `export { ${name} as default } from '@larakit/react/pages';\n`);
  }
  assert.equal(read(dir, 'resources/js/app.tsx'), "import '../css/app.css';\nimport { createInertiaApp } from '@inertiajs/react';\nimport { larakit } from '@larakit/react';\n\n// The panel's own components, which its screens name with Component(\"...\"): Vite finds them from here.\nlarakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });\n\nvoid createInertiaApp({\n    serverHead: true,\n    progress: {\n        color: '#F53003',\n    },\n});\n");
  assert.equal(read(dir, 'resources/css/app.css'), "@import 'tailwindcss';\n@import '@larakit/react/theme.css';\n\n@source '../js';\n@source '../../node_modules/@larakit/react/src';\n\n@source not '../../storage';\n\n@theme {\n    --font-sans: 'Instrument Sans', ui-sans-serif;\n}\n");
  // A package from npm needs nothing in vite.config.
  assert.equal(read(dir, 'vite.config.ts'), frontend['vite.config.ts']);
});

test('a local checkout is linked, with what Vite needs for linked packages', () => {
  const dir = project('rust');
  const repo = join(import.meta.dirname, '..');
  assert.equal(cli(dir, 'install', '--no-roles', '--yes', '--local', repo).code, 0);
  const pkg = JSON.parse(read(dir, 'package.json'));
  assert.match(pkg.dependencies['@larakit/react'], /^file:.*ui\/packages\/react$/);
  assert.match(pkg.dependencies['@larakit/core'], /^file:.*ui\/packages\/core$/);
  assert.equal(pkg.dependencies['lucide-react'], '^1.88.0');
  const vite = read(dir, 'vite.config.ts');
  assert.match(vite, /export default defineConfig\(\{\n {4}\/\/ @larakit\/\* are linked[^\n]*\n[^\n]*\n {4}resolve: \{ preserveSymlinks: true \},\n {4}optimizeDeps: \{ exclude: \['@larakit\/core', '@larakit\/react'\] \},\n {4}lint:/);
  assert.match(vite, /ignored: \['\*\*\/storage\/\*\*', '!\*\*\/node_modules\/@larakit\/\*\*'\]/);
  assert.match(read(dir, 'resources/js/app.tsx'), /\.component\("\.\.\."\)/);
});

test('a local checkout gets what Vite needs when defineConfig is given a function, as in the Laravel 0.4 starters', () => {
  const dir = project('go');
  const vite = read(dir, 'vite.config.ts').replace('export default defineConfig({\n', 'export default defineConfig(({ isSsrBuild }) => ({\n').replace(/\}\);\n$/, '}));\n');
  writeFileSync(join(dir, 'vite.config.ts'), vite);
  assert.equal(cli(dir, 'install', '--no-roles', '--yes', '--local', join(import.meta.dirname, '..')).code, 0);
  assert.match(read(dir, 'vite.config.ts'), /export default defineConfig\(\(\{ isSsrBuild \}\) => \(\{\n {4}\/\/ @larakit\/\* are linked[^\n]*\n[^\n]*\n {4}resolve: \{ preserveSymlinks: true \},\n {4}optimizeDeps: /);
});

test('an app without the React frontend is told what it needs, and nothing changes', () => {
  const dir = project('go');
  rmSync(join(dir, 'package.json'));
  // The whole install stops before it changes anything; --scaffold-only writes what it can, as always.
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'install', '--yes'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /✗ {2}Can't install +Do this first/);
  assert.match(r.stdout, /no package\.json/);
  assert.match(r.stdout, /└ {2}Nothing changed\./);
  assert.equal(existsSync(join(dir, 'admin')), false);
  assert.equal(read(dir, 'go.mod'), skeletons.go['go.mod']);
});

test('--dry-run lists what would change and runs nothing', () => {
  const dir = project('go');
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'install', '--dry-run', '--roles', '--admin-email', 'ada@example.com'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /┌ {2}\[LARAKIT\] {2}Larakit 0\.6\.5 · Laravel Go · dry run/);
  assert.match(r.stdout, /These files would change\n│ {2}create {2}admin\/admin\.go\n│ {2}create {2}admin\/discovered\.go\n│ {2}change {2}bootstrap\/app\.go\n│ {2}change {2}package\.json/);
  assert.match(r.stdout, /create {2}resources\/js\/pages\/larakit\/Dashboard\.tsx/);
  assert.match(r.stdout, /These commands would run\n│ {2}go get github\.com\/larakitdev\/larakit-go@v0\.6\.5\n│ {2}npm install\n│ {2}go build \.\n│ {2}npm run build\n│ {2}go run \. migrate\n│ {2}go run \. larakit:user --name "[^"]*" --email ada@example\.com/);
  assert.match(r.stdout, /└ {2}Dry run: nothing changed\./);
  assert.equal(existsSync(join(dir, 'admin')), false);
  assert.equal(existsSync(join(dir, '.larakit-install.lock')), false);
  assert.equal(read(dir, 'package.json'), frontend['package.json']);
});

test('the first admin is added to the super admins that install wrote', async () => {
  const { addSuperAdmin } = await import('./install.js');
  for (const [lang, panel, want] of [['go', 'admin/admin.go', /SuperAdmins: \[\]string\{"1", "ada@example\.com"\}/], ['rust', 'src/admin.rs', /super_admins\(\["1", "ada@example\.com"\]\)/]]) {
    const dir = project(lang);
    assert.equal(cli(dir, 'install', '--roles', '--yes').code, 0);
    writeFileSync(join(dir, panel), addSuperAdmin(dir, lang, '1'));
    writeFileSync(join(dir, panel), addSuperAdmin(dir, lang, 'ada@example.com'));
    assert.match(read(dir, panel), want);
    assert.equal(addSuperAdmin(dir, lang, '1'), read(dir, panel));
    assert.throws(() => addSuperAdmin(dir, lang, 'a"b'), /can't be a user id/);
  }
});

test('Go: make writes into the folders and lists them in admin/discovered.go, and the panel stays as install wrote it', () => {
  const dir = project('go');
  assert.equal(cli(dir, 'install', '--yes').code, 0);
  const installed = read(dir, 'admin/admin.go');
  writeFileSync(join(dir, 'models/post.go'), 'package models\n\nimport "time"\n\ntype Post struct {\n\tID        int64\n\tUserID    int64\n\tTitle     string\n\tCreatedAt time.Time\n\n\tUser *User `model:"belongs_to"`\n}\n\ntype BlogPost struct {\n\tID   int64\n\tName string\n}\n');
  for (const args of [['widget', 'PostStats', '--stats'], ['page', 'Authors'], ['resource', 'Post']]) {
    const made = cli(dir, 'make', ...args);
    assert.equal(made.code, 0, made.out);
    assert.match(made.out, /Listed it in admin\/discovered\.go\./);
  }
  // Nothing is added to the panel: it names the list already.
  assert.equal(read(dir, 'admin/admin.go'), installed);
  assert.match(read(dir, 'admin/pages/authors.go'), /^package pages\n[\s\S]*func Authors\(\) \*larakit\.Page \{/);
  assert.match(read(dir, 'admin/widgets/post_stats.go'), /^package widgets\n[\s\S]*func PostStats\(\) \*larakit\.Widget \{/);
  assert.match(read(dir, 'admin/resources/post/resource.go'), /^package post\n[\s\S]*func Resource\(\) \*larakit\.Resource\[models\.Post\] \{\n\treturn larakit\.For\[models\.Post\]\("post", "Post"\)\.\n\t\tIcon\("file"\)\.\n\t\tColumns\(columns\(\)\.\.\.\)\./);
  assert.match(read(dir, 'admin/resources/post/table.go'), /^package post\n[\s\S]*func columns\(\) \[\]larakit\.Column \{\n\treturn \[\]larakit\.Column\{\n\t\tlarakit\.TextColumn\("id"\)\.Label\("ID"\)\.Sortable\(\),\n\t\tlarakit\.TextColumn\("user\.name"\)\.Label\("User"\),\n\t\tlarakit\.TextColumn\("title"\)\.Searchable\(\),\n\t\tlarakit\.TextColumn\("created_at"\)\.DateTime\(\)\.Sortable\(\),\n\t\}/);
  const form = read(dir, 'admin/resources/post/form.go');
  assert.match(form, /type Input struct \{\n\tUserID int64  `json:"user_id"`\n\tTitle  string `json:"title"`\n\}/);
  assert.match(form, /larakit\.SelectFrom\[models\.User\]\("user_id", "User", "name", nil\)\.Required\(\),\n\t\tlarakit\.TextInput\("title"\)\.Required\(\),/);
  // The user model of a new application hides its password, which a new user needs: no form.
  const users = cli(dir, 'make', 'resource', 'Users', '--dry-run');
  assert.match(users.out.replace(/[\s│]+/g, ' '), /Would create admin\/resources\/users\/resource\.go \(go resource "users" for User\) and admin\/resources\/users\/table\.go\./);
  assert.match(users.out.replace(/[\s│]+/g, ' '), /No form: a new User needs password, which the model hides\. Write the form yourself\./);
  const listed = read(dir, 'admin/discovered.go');
  assert.match(listed, /import \(\n\t"app\/admin\/pages"\n\t"app\/admin\/resources\/post"\n\t"app\/admin\/widgets"\n\n\tlarakit "github\.com\/larakitdev\/larakit-go"\n\)/);
  assert.match(listed, /return \[\]larakit\.Screen\{\n\t\tpost\.Resource\(\),\n\t\}/);
  assert.match(listed, /return \[\]\*larakit\.Page\{\n\t\tpages\.Authors\(\),\n\t\}/);
  assert.match(listed, /return \[\]\*larakit\.Widget\{\n\t\twidgets\.PostStats\(\),\n\t\}/);
  // Again: nothing changes.
  const again = cli(dir, 'make', 'resource', 'Post');
  assert.match(again.out, /admin\/resources\/post\/resource\.go is there already\.[\s\S]*admin\/discovered\.go lists it already\./);
  assert.equal(read(dir, 'admin/discovered.go'), listed);
  // A second resource: in the order of the names, whichever came first.
  assert.equal(cli(dir, 'make', 'resource', 'BlogPost').code, 0);
  const two = read(dir, 'admin/discovered.go');
  assert.match(two, /\n\t"app\/admin\/resources\/blogpost"\n\t"app\/admin\/resources\/post"\n/);
  assert.match(two, /\t\tblogpost\.Resource\(\),\n\t\tpost\.Resource\(\),\n/);
  assert.match(read(dir, 'admin/resources/blogpost/resource.go'), /^package blogpost\n[\s\S]*larakit\.For\[models\.BlogPost\]\("blog-post", "Blog Post"\)/);
  // A name whose package Go reserves, or that the panel imports already, is refused.
  for (const [name, why] of [['Type', /package would be named type, a Go keyword/], ['String', /a name Go predeclares/], ['Models', /models, a name the panel's code/], ['Widgets', /widgets, a name the panel's code/], ['Web', /web, a package admin\/admin\.go imports already/]]) {
    const refused = cli(dir, 'make', 'resource', name);
    assert.equal(refused.code, 2, refused.out);
    assert.match(refused.out, why);
    assert.match(refused.out, new RegExp(`such as larakit make resource ${name}Item`));
  }
  // A page whose file Go would read as a test.
  assert.match(cli(dir, 'make', 'page', 'LoadTest').out, /Go reads its file, admin\/pages\/load_test\.go, as a file only for tests/);
  assert.equal(read(dir, 'admin/discovered.go'), two);
  assert.equal(read(dir, 'admin/admin.go'), installed);
  for (const file of ['admin/admin.go', 'admin/discovered.go', 'admin/resources/post/resource.go', 'admin/resources/post/table.go', 'admin/resources/post/form.go', 'admin/pages/authors.go', 'admin/widgets/post_stats.go']) {
    const parsed = spawnSync('gofmt', ['-l', join(dir, file)], { encoding: 'utf8' });
    if (!parsed.error) assert.equal(parsed.status + parsed.stdout, '0', `${file}: ${parsed.stderr}`);
  }
});

test('Rust: make writes into the folders and lists them in src/admin/discovered.rs, and the panel stays as install wrote it', () => {
  const dir = project('rust');
  const first = cli(dir, 'install', '--yes');
  assert.equal(first.code, 0, first.out);
  const installed = read(dir, 'src/admin.rs');
  assert.match(installed, /^\/\/! The admin panel\. Created by larakit install\.\nmod discovered;\nmod pages;\nmod resources;\nmod widgets;\n\nuse larakit::\{Panel, Stat, stats\};\n\nuse crate::models::User;\nuse discovered::Discovered;\n/);
  assert.match(installed, /\n {8}\]\)\n {8}\/\/ [^\n]*\n {8}\.discovered\(\)\n/);
  for (const kind of ['pages', 'resources', 'widgets']) assert.match(read(dir, `src/admin/${kind}/mod.rs`), /^\/\/! Code generated by larakit discover\. DO NOT EDIT\./);
  assert.match(read(dir, 'src/admin/discovered.rs'), /impl Discovered for Panel \{\n {4}fn discovered\(self\) -> Self \{\n {8}self\n {4}\}\n\}/);
  writeFileSync(join(dir, 'src/models/post.rs'), 'use laravel::model::{BelongsTo, model};\n\nuse crate::models::User;\n\n#[model]\npub struct Post {\n    pub id: u64,\n    pub user_id: u64,\n    pub title: String,\n    #[belongs_to]\n    pub user: BelongsTo<User>,\n}\n\n#[model]\npub struct OrderItem {\n    pub id: u64,\n    pub sku: String,\n    pub quantity: i32,\n}\n');
  for (const args of [['resource', 'Post'], ['resource', 'OrderItem'], ['page', 'Authors'], ['widget', 'Visits', '--stats']]) {
    const made = cli(dir, 'make', ...args);
    assert.equal(made.code, 0, made.out);
    assert.match(made.out, /Listed it in src\/admin\/discovered\.rs\./);
  }
  assert.equal(read(dir, 'src/admin.rs'), installed);
  // Every module of a folder is listed in its mod.rs, which discover writes.
  assert.match(read(dir, 'src/admin/resources/mod.rs'), /\n\npub mod order_item;\npub mod post;\n$/);
  assert.match(read(dir, 'src/admin/pages/mod.rs'), /\n\npub mod authors;\n$/);
  assert.match(read(dir, 'src/admin/widgets/mod.rs'), /\n\npub mod visits;\n$/);
  const listed = read(dir, 'src/admin/discovered.rs');
  assert.match(listed, /use super::\{pages, resources, widgets\};/);
  assert.match(listed, / {8}self\.screen\(resources::order_item::resource\(\)\)\n {12}\.screen\(resources::post::resource\(\)\)\n {12}\.page\(pages::authors::page\(\)\)\n {12}\.widget\(widgets::visits::widget\(\)\)\n/);
  const resource = read(dir, 'src/admin/resources/order_item/mod.rs');
  assert.match(resource, /^mod form;\nmod table;\n\nuse/);
  assert.match(resource, /use crate::models::OrderItem;/);
  assert.match(resource, /pub fn resource\(\) -> Resource<OrderItem> \{\n {4}Resource::new\("order-item", "Order Item", OrderItem::query\)\n {8}\.icon\("file"\)\n {8}\.columns\(table::columns\(\)\)\n {8}\.form\(/);
  assert.match(read(dir, 'src/admin/resources/order_item/table.rs'), /pub fn columns\(\) -> Vec<Column<OrderItem, Typed>> \{\n {4}vec!\[\n {8}TextColumn::make\(OrderItem::id\)\.label\("ID"\)\.sortable\(\),\n {8}TextColumn::make\(OrderItem::sku\)\.searchable\(\),\n {8}TextColumn::make\(OrderItem::quantity\)\.sortable\(\),\n {4}\]/);
  // A belongs-to shows the related row's name, loaded with the page, and is a select of it in the form.
  assert.match(read(dir, 'src/admin/resources/post/mod.rs'), /Post::query\(\)\.with\(Post::user\)/);
  assert.match(read(dir, 'src/admin/resources/post/table.rs'), /TextColumn::computed\("user\.name", \|p: &Post\| p\.user\.name\.clone\(\)\)\.label\("User"\)/);
  const form = read(dir, 'src/admin/resources/post/form.rs');
  assert.match(form, /#\[laravel::input\]\n#\[validate\(anyone\)\]\npub struct Input \{\n {4}#\[validate\(required\)\]\n {4}pub user_id: u64,\n {4}#\[validate\(required\)\]\n {4}pub title: String,\n\}/);
  assert.match(form, /SelectFrom::make\(Post::user_id, User::query, User::name\)\s*\.label\("User"\)\s*\.required\(\)/);
  assert.match(form, /create!\(Post \{\n {8}user_id: input\.user_id,\n {8}title: input\.title,\n {4}\}\)/);
  assert.match(read(dir, 'src/admin/pages/authors.rs'), /pub fn page\(\) -> Page \{/);
  const again = cli(dir, 'make', 'resource', 'Post');
  assert.match(again.out, /src\/admin\/resources\/post\/mod\.rs is there already\.[\s\S]*src\/admin\/discovered\.rs lists it already\./);
  assert.equal(read(dir, 'src/admin/discovered.rs'), listed);
  for (const [args, problem] of [[['resource', 'Match'], /module would be named match, a Rust keyword\. Pick another name, such as larakit make resource MatchItem\./], [['page', 'Type'], /can't be a Rust page: its module would be named type/]]) {
    const refused = cli(dir, 'make', ...args);
    assert.equal(refused.code, 2, refused.out);
    assert.match(refused.out, problem);
  }
  assert.ok(!existsSync(join(dir, 'src/admin/resources/match')));
});
