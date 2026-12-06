import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { detect, panelFile } from './install.js';

export const PARTS = [
  ['Layout & Chrome', [
    ['brand', 'Logo and name at the top of the menu'],
    ['nav', 'Sidebar / topbar navigation menu'],
    ['topbar', 'Top navigation bar wrapper'],
    ['tenantSwitcher', 'Multi-tenant workspace switcher'],
    ['header', 'Page & resource toolbar header'],
    ['breadcrumb', 'Record page breadcrumb trail'],
  ]],
  ['Data Display', [
    ['table', 'Resource data table'],
    ['cell', 'Individual table cell renderer'],
    ['badge', 'Status & filter chip badge'],
    ['empty', 'Empty table placeholder'],
    ['pagination', 'Table page controls & per-page selector'],
    ['filters', 'Filter menu trigger & popover'],
  ]],
  ['Forms & Controls', [
    ['form', 'Form fields layout container'],
    ['field', 'Individual form field wrapper (label, help, errors)'],
    ['button', 'All panel & action buttons'],
    ['section', 'Section and fieldset card containers'],
    ['tabs', 'Form tab navigation & panels'],
    ['modal', 'Dialogs, drawers, and confirm modals'],
  ]],
  ['Dashboard & Feedback', [
    ['dashboard', 'Dashboard widget grid'],
    ['widget', 'Dashboard widget card wrapper'],
    ['stat', 'Individual stat metric block'],
    ['toast', 'Notification toast banner'],
    ['loading', 'Delayed loading skeletons'],
    ['error', 'A panel page that failed: 403, 404, 500'],
  ]],
];

const ALL_PARTS = PARTS.flatMap(([, items]) => items.map(([name]) => name));

export function listParts() {
  console.log(`${ALL_PARTS.length} parts of the layout an app can draw with its own component (larakit ui publish <part>):\n`);
  for (const [group, items] of PARTS) {
    console.log(`  ${group}:`);
    for (const [name, desc] of items) {
      console.log(`    ${name.padEnd(16)} ${desc}`);
    }
    console.log('');
  }
}

const COMPONENTS = 'resources/js/larakit/components';
const pascal = (part) => part[0].toUpperCase() + part.slice(1);

/** The panel file with the parts given to the app's components, or undefined when it can't tell where. */
function registerParts(text, lang, parts) {
  const missing = parts.filter(([part]) => !new RegExp(lang === 'go' ? `"${part}"\\s*:` : `\\.part\\(\\s*"${part}"`).test(text));
  if (!missing.length) return text;
  const marker = text.match(/^([ \t]*)\/\/ larakit:roles$/m);
  if (lang === 'go') {
    const entries = missing.map(([part, name]) => `${JSON.stringify(part)}: ${JSON.stringify(name)}`).join(', ');
    const map = text.match(/Parts:\s*map\[string\]string\{/);
    if (map) {
      const at = map.index + map[0].length, close = text.indexOf('}', at);
      const inside = text.slice(at, close).replace(/[\s,]*$/, '');
      return text.slice(0, at) + (inside.trim() ? inside + ', ' : '') + entries + text.slice(close);
    }
    if (!marker) return undefined;
    return text.slice(0, marker.index) + `${marker[1]}// The app's own components draw these parts: resources/js/larakit/components/<name>.tsx.\n${marker[1]}Parts: map[string]string{${entries}},\n` + text.slice(marker.index);
  }
  if (!marker) return undefined;
  return text.slice(0, marker.index) + missing.map(([part, name]) => `${marker[1]}.part(${JSON.stringify(part)}, ${JSON.stringify(name)})\n`).join('') + text.slice(marker.index);
}

/**
 * `larakit ui publish <part...>`: a component of the app for each part, under resources/js/larakit/components/parts,
 * which draws Larakit's own (`props.Default`) until it is changed, and the part given to it on the server.
 */
export function publishParts(cwd, requested, { dir, all, lang, force } = {}) {
  const chosen = all ? ALL_PARTS : requested;
  if (!chosen.length) {
    throw new Error('Name the parts (such as "larakit ui publish button badge") or pass --all.');
  }
  for (const name of chosen) {
    if (!ALL_PARTS.includes(name)) {
      throw new Error(`Unknown part "${name}". Run "larakit ui list" to see all ${ALL_PARTS.length} parts.`);
    }
  }
  lang = detect(cwd, lang);
  const unique = [...new Set(chosen)];
  const root = resolve(cwd, COMPONENTS);
  const outDir = resolve(cwd, dir || join(COMPONENTS, 'parts'));
  if (outDir !== root && !outDir.startsWith(root + '/')) throw new Error(`--dir must be inside ${COMPONENTS}, where Vite finds the app's components.`);
  const parts = unique.map((part) => {
    const file = join(outDir, `${pascal(part)}.tsx`);
    return [part, relative(root, file).replaceAll('\\', '/').replace(/\.tsx$/, ''), file];
  });
  const taken = parts.find(([, , file]) => existsSync(file));
  if (taken && !force) throw new Error(`${relative(cwd, taken[2])} already exists (pass --force to overwrite).`);

  mkdirSync(outDir, { recursive: true });
  for (const [part, , file] of parts) {
    const description = PARTS.flatMap(([, items]) => items).find(([name]) => name === part)[1];
    writeFileSync(file, `import type { ${pascal(part)}Props } from '@larakit/react';

/** ${description}, drawn by the app. props.Default is Larakit's own drawing, with the same props. */
export default function ${pascal(part)}(props: ${pascal(part)}Props) {
    return <props.Default {...props} />;
}
`);
  }
  const panel = join(cwd, panelFile(lang));
  const text = existsSync(panel) ? readFileSync(panel, 'utf8') : undefined;
  const registered = text === undefined ? undefined : registerParts(text, lang, parts);
  if (registered !== undefined && registered !== text) {
    writeFileSync(panel, registered);
    if (lang === 'go') spawnSync('gofmt', ['-w', panel]);
  }
  console.log(`Published ${unique.length === 1 ? 'a component' : `${unique.length} components`} to ${relative(cwd, outDir) || '.'}/: ${parts.map(([, name]) => name).join(', ')}`);
  if (registered !== undefined) console.log(`Gave ${unique.join(', ')} to them in ${panelFile(lang)}.`);
  else if (lang === 'go') console.log(`Add to the panel in ${panelFile(lang)}:\n  Parts: map[string]string{${parts.map(([p, n]) => `${JSON.stringify(p)}: ${JSON.stringify(n)}`).join(', ')}},`);
  else console.log(`Add to the panel in ${panelFile(lang)}:\n${parts.map(([p, n]) => `  .part(${JSON.stringify(p)}, ${JSON.stringify(n)})`).join('\n')}`);
}
