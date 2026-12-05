import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { VERSION } from './install.js';

export const HOOK_GROUPS = [
  ['Topbar', [
    ['topbar.start', 'Start of the topbar before brand and menu toggle'],
    ['topbar.before-search', 'Before the global search input in the topbar'],
    ['topbar.after-search', 'After the global search input in the topbar'],
    ['topbar.end', 'End of the topbar near notifications and user menu'],
  ]],
  ['Sidebar', [
    ['sidebar.header', 'Top header area of the sidebar'],
    ['sidebar.nav.start', 'Before sidebar navigation items'],
    ['sidebar.nav.end', 'After sidebar navigation items'],
    ['sidebar.footer', 'Bottom footer area of the sidebar'],
  ]],
  ['Content', [
    ['content.start', 'Top of the main panel content area'],
    ['content.end', 'Bottom of the main panel content area'],
  ]],
  ['Page Header', [
    ['page.header.actions.before', 'Before page and resource header actions'],
    ['page.header.actions.after', 'After page and resource header actions'],
  ]],
  ['Table', [
    ['table.toolbar.start', 'Start of the resource table toolbar'],
    ['table.toolbar.end', 'End of the resource table toolbar'],
    ['table.before', 'Immediately above the resource table'],
    ['table.after', 'Immediately below the resource table'],
  ]],
  ['Form', [
    ['form.before', 'Immediately above form fields'],
    ['form.after', 'Immediately below form fields'],
  ]],
  ['Infolist', [
    ['infolist.before', 'Immediately above record infolist entries'],
    ['infolist.after', 'Immediately below record infolist entries'],
  ]],
  ['Body', [
    ['body.start', 'Start of the panel body wrapper'],
    ['body.end', 'End of the panel body wrapper'],
  ]],
];

export const HOOKS = HOOK_GROUPS.flatMap(([, items]) => items.map(([name]) => name));

/** Prints all 22 canonical UI render hooks grouped by location. */
export function listHooks() {
  console.log(`${HOOKS.length} UI render hooks:\n`);
  for (const [group, items] of HOOK_GROUPS) {
    console.log(`  ${group}:`);
    for (const [name, desc] of items) {
      console.log(`    ${name.padEnd(28)} ${desc}`);
    }
    console.log('');
  }
  console.log('Tip: Buttons, badges, banners, text, and actions can also be added natively from Go/Rust with zero JS via Link, TopbarActions / .topbar_actions(), and RenderHook / .render_hook().');
}

function resolveLangs(cwd, lang) {
  const langs = lang
    ? lang.split(',').map((s) => s.trim()).filter(Boolean)
    : [
        ...(existsSync(join(cwd, 'go.mod')) ? ['go'] : []),
        ...(existsSync(join(cwd, 'Cargo.toml')) ? ['rust'] : []),
      ];
  if (!langs.length) langs.push('go');
  for (const l of langs) {
    if (l !== 'go' && l !== 'rust') throw new Error(`Unsupported --lang "${l}" (use go or rust).`);
  }
  return langs;
}

function pluginIdFor(dirPath) {
  const raw = basename(dirPath).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-');
  return /^[a-z][a-z0-9-]*$/.test(raw) ? raw : 'panel-hooks';
}

/** Scaffolds a local render-hook plugin without overriding any core UI components. */
export function publishHooks(cwd, requested, { dir, all, lang, force } = {}) {
  const chosen = all ? HOOKS : requested;
  if (!chosen.length) {
    throw new Error('Specify hook names (such as "larakit hooks publish topbar.after-search") or pass --all.');
  }
  for (const name of chosen) {
    if (!HOOKS.includes(name)) {
      throw new Error(`Unknown render hook "${name}". Run "larakit hooks list" to see all ${HOOKS.length} hooks.`);
    }
  }
  const unique = [...new Set(chosen)];
  const outDir = resolve(cwd, dir || 'panel-hooks');
  if (existsSync(join(outDir, 'larakit.json')) && !force) {
    throw new Error(`${relative(cwd, outDir) || outDir}/larakit.json already exists (pass --force to overwrite).`);
  }

  const langs = resolveLangs(cwd, lang);
  const id = pluginIdFor(outDir);
  const goPkg = id.replaceAll('-', '');
  const rustCrate = id.replaceAll('-', '_');

  mkdirSync(join(outDir, 'assets'), { recursive: true });
  writeFileSync(
    join(outDir, 'larakit.json'),
    JSON.stringify(
      {
        $schema: 'https://raw.githubusercontent.com/larakitdev/larakit/main/protocol/plugin.schema.json',
        id,
        name: 'Panel Hooks',
        version: '0.1.0',
        protocol: 1,
        languages: langs,
        script: 'panel.js',
        hooks: unique,
      },
      null,
      2,
    ) + '\n',
  );

  const registrations = unique.map((name) => `  api.hook(${JSON.stringify(name)}, ({ hook, screen }) =>
    h('span', { className: 'text-xs muted', 'data-lk': 'hook-item' }, \`\${hook}\${screen ? \` (\${screen})\` : ''}\`)
  );`).join('\n\n');

  writeFileSync(
    join(outDir, 'assets', 'panel.js'),
    `// Local render hook registrations for Larakit (${unique.length} hook${unique.length === 1 ? '' : 's'}, no core component overrides).
// Works in Go & Rust panels without an extra build step.

export default (api) => {
  const h = api.React.createElement;

${registrations}
};
`,
  );

  if (langs.includes('go')) {
    writeFileSync(
      join(outDir, 'go.mod'),
      `module example.com/${id}\n\ngo 1.27.3\n\nrequire github.com/larakitdev/larakit-go v${VERSION}\n`,
    );
    writeFileSync(
      join(outDir, 'hooks.go'),
      `// Package ${goPkg} registers local UI render hooks on a Larakit panel.
package ${goPkg}

import (
\t"embed"
\t"io/fs"

\tlarakit "github.com/larakitdev/larakit-go"
)

//go:embed larakit.json
var manifest []byte

//go:embed assets
var assets embed.FS

// Plugin returns the local render-hook plugin.
func Plugin() *larakit.Plugin {
\tfiles, err := fs.Sub(assets, "assets")
\tif err != nil {
\t\tpanic(err)
\t}
\treturn &larakit.Plugin{
\t\tManifest: manifest,
\t\tFiles:    files,
\t}
}
`,
    );
    writeFileSync(
      join(outDir, 'hooks_test.go'),
      `package ${goPkg}

import "testing"

func TestPlugin(t *testing.T) {
\tif err := Plugin().Check(); err != nil {
\t\tt.Fatal(err)
\t}
}
`,
    );
  }

  if (langs.includes('rust')) {
    mkdirSync(join(outDir, 'src'), { recursive: true });
    writeFileSync(
      join(outDir, 'Cargo.toml'),
      `[package]
name = "${id}"
version = "0.1.0"
edition = "2024"

[dependencies]
larakit = "${VERSION}"
laravel-rust = { version = "0.2", default-features = false, features = ["database"] }

[dev-dependencies]
laravel-rust = { version = "0.2", default-features = false, features = ["database-sqlite"] }
`,
    );
    writeFileSync(
      join(outDir, 'src', 'lib.rs'),
      `//! Local UI render-hook plugin for Larakit.
use larakit::Plugin;

/// Returns the local render-hook plugin.
pub fn plugin() -> Plugin {
    Plugin::new(include_str!("../larakit.json")).files(laravel::embed!("assets"))
}

#[cfg(test)]
mod tests {
    #[test]
    fn panel_accepts_plugin() {
        assert_eq!(super::plugin().check(), Ok(()));
    }
}
`,
    );
  }

  const installSnippets = [
    ...(langs.includes('go') ? [`Go:\n\n\`\`\`go\nPlugins: []*larakit.Plugin{${goPkg}.Plugin()},\n\`\`\``] : []),
    ...(langs.includes('rust') ? [`Rust:\n\n\`\`\`rust\npanel.plugin(${rustCrate}::plugin())\n\`\`\``] : []),
  ].join('\n\n');

  writeFileSync(
    join(outDir, 'README.md'),
    `# ${id}

Local Larakit render-hook plugin (uses \`api.hook\` without overriding core components).

Registered hooks:
${unique.map((h) => `- \`${h}\``).join('\n')}

## Usage

${installSnippets}

Edit \`assets/panel.js\` to customize rendered hook components and run \`npx larakit plugin test\`.
`,
  );

  const rel = relative(cwd, outDir) || '.';
  console.log(`Published render hooks (${unique.join(', ')}) to ${rel}/`);
  if (langs.includes('go')) console.log(`  Go:   attach ${goPkg}.Plugin() to Panel.Plugins`);
  if (langs.includes('rust')) console.log(`  Rust: attach ${rustCrate}::plugin() with .plugin(...)`);
}
