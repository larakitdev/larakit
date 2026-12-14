import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { bold, createView, emerald, gray } from './view.js';

export const PRESETS = {
  ink: {
    label: 'Neutral crisp slate & emerald accent (default)',
    light: { bg: '#f6f6f4', surface: '#ffffff', 'surface-2': '#f1f1ee', text: '#18181b', muted: '#5e6068', border: '#e5e5e0', primary: '#18181b', 'on-primary': '#ffffff', accent: '#eaf5f0', 'on-accent': '#0d5539', danger: '#be2525', radius: '0.5rem' },
    dark: { bg: '#111214', surface: '#181a1d', 'surface-2': '#202328', text: '#ededef', muted: '#969aa3', border: '#26292f', primary: '#22b573', 'on-primary': '#042216', accent: '#142921', 'on-accent': '#6ee7b7', danger: '#f87171', radius: '0.5rem' },
  },
  petrol: {
    label: 'Clean teal & deep slate',
    light: { bg: '#f8fafa', surface: '#ffffff', 'surface-2': '#eef4f3', text: '#18181b', muted: '#5e6068', border: '#e5e5e0', primary: '#0f766e', 'on-primary': '#ffffff', accent: '#ccfbf1', 'on-accent': '#134e4a', danger: '#be2525', radius: '0.5rem' },
    dark: { bg: '#08100f', surface: '#101b1a', 'surface-2': '#162523', text: '#ededef', muted: '#969aa3', border: '#223533', primary: '#2dd4bf', 'on-primary': '#042f2e', accent: '#134e4a', 'on-accent': '#ccfbf1', danger: '#f87171', radius: '0.5rem' },
  },
  cobalt: {
    label: 'Cool blue enterprise theme',
    light: { bg: '#f8fafc', surface: '#ffffff', 'surface-2': '#f1f5f9', text: '#0f172a', muted: '#64748b', border: '#e2e8f0', primary: '#1d4ed8', 'on-primary': '#ffffff', accent: '#dbeafe', 'on-accent': '#1e3a8a', danger: '#be2525', radius: '0.5rem' },
    dark: { bg: '#080c18', surface: '#101729', 'surface-2': '#182138', text: '#f8fafc', muted: '#94a3b8', border: '#253047', primary: '#93c5fd', 'on-primary': '#172554', accent: '#1e3a8a', 'on-accent': '#dbeafe', danger: '#f87171', radius: '0.5rem' },
  },
  savanna: {
    label: 'Warm stone & terracotta orange',
    light: { bg: '#fafaf9', surface: '#ffffff', 'surface-2': '#f5f5f4', text: '#1c1917', muted: '#57534e', border: '#e4e0dc', primary: '#c2410c', 'on-primary': '#ffffff', accent: '#ffedd5', 'on-accent': '#7c2d12', danger: '#be2525', radius: '0.5rem' },
    dark: { bg: '#100e0d', surface: '#1c1917', 'surface-2': '#272320', text: '#f5f5f4', muted: '#a8a29e', border: '#302c29', primary: '#fb923c', 'on-primary': '#431407', accent: '#431407', 'on-accent': '#fed7aa', danger: '#f87171', radius: '0.5rem' },
  },
  ocean: {
    label: 'Deep sky blue',
    light: { bg: '#f8fafc', surface: '#ffffff', 'surface-2': '#f1f5f9', text: '#0f172a', muted: '#64748b', border: '#e2e8f0', primary: '#0369a1', 'on-primary': '#ffffff', accent: '#e0f2fe', 'on-accent': '#0c4a6e', danger: '#be2525', radius: '0.5rem' },
    dark: { bg: '#070d1a', surface: '#0f172a', 'surface-2': '#17233b', text: '#f8fafc', muted: '#94a3b8', border: '#233044', primary: '#38bdf8', 'on-primary': '#082f49', accent: '#082f49', 'on-accent': '#bae6fd', danger: '#f87171', radius: '0.5rem' },
  },
  forest: {
    label: 'Soft rounded botanical green',
    light: { bg: '#f6f8f6', surface: '#ffffff', 'surface-2': '#eff3ef', text: '#18181b', muted: '#5e6068', border: '#e2e8e2', primary: '#15803d', 'on-primary': '#ffffff', accent: '#dcfce7', 'on-accent': '#14532d', danger: '#be2525', radius: '0.75rem' },
    dark: { bg: '#0b120d', surface: '#121c15', 'surface-2': '#19261d', text: '#ededef', muted: '#9ca3af', border: '#223326', primary: '#4ade80', 'on-primary': '#052e16', accent: '#052e16', 'on-accent': '#bbf7d0', danger: '#f87171', radius: '0.75rem' },
  },
  mono: {
    label: 'Minimal flat monochrome (0px radius)',
    light: { bg: '#fafafa', surface: '#ffffff', 'surface-2': '#f4f4f5', text: '#18181b', muted: '#52525b', border: '#e4e4e7', primary: '#18181b', 'on-primary': '#ffffff', accent: '#e4e4e7', 'on-accent': '#18181b', danger: '#be2525', radius: '0px' },
    dark: { bg: '#09090b', surface: '#18181b', 'surface-2': '#27272a', text: '#fafafa', muted: '#a1a1aa', border: '#27272a', primary: '#fafafa', 'on-primary': '#18181b', accent: '#27272a', 'on-accent': '#fafafa', danger: '#f87171', radius: '0px' },
  },
  contrast: {
    label: 'High-contrast accessible theme',
    light: { bg: '#ffffff', surface: '#ffffff', 'surface-2': '#f4f4f4', text: '#000000', muted: '#000000', border: '#000000', primary: '#0000c8', 'on-primary': '#ffffff', accent: '#ffff8a', 'on-accent': '#000000', danger: '#b91c1c', radius: '0.25rem' },
    dark: { bg: '#000000', surface: '#000000', 'surface-2': '#111111', text: '#ffffff', muted: '#ffffff', border: '#ffffff', primary: '#ffff00', 'on-primary': '#000000', accent: '#ffffff', 'on-accent': '#000000', danger: '#ff9d9d', radius: '0.25rem' },
  },
};

export const TOKENS = [
  ['Surfaces & Text', ['bg', 'surface', 'surface-2', 'text', 'muted', 'border', 'ring', 'shadow']],
  ['Brand & Semantics', ['primary', 'on-primary', 'accent', 'on-accent', 'info', 'success', 'warning', 'danger']],
  ['Chrome (Sidebar / Topbar)', ['sidebar-bg', 'sidebar-text', 'sidebar-border', 'topbar-bg', 'topbar-border']],
  ['Charts', ['chart', 'chart-2', 'chart-3', 'chart-4']],
  ['Radius & Typography', ['radius', 'btn-radius', 'input-radius', 'card-radius', 'badge-radius', 'font', 'font-mono', 'space']],
];

export function listThemes() {
  const view = createView();
  view.intro('Themes', `${Object.keys(PRESETS).length} presets · 33 CSS tokens`);
  view.heading('Presets');
  for (const [name, p] of Object.entries(PRESETS)) {
    view.line(`  ${emerald(name.padEnd(12))} ${p.label}`);
  }
  view.gap();
  view.heading('CSS Tokens (--lk-<token>)');
  for (const [group, names] of TOKENS) {
    view.line(`  ${bold(group)}: ${gray(names.join(', '))}`);
  }
  view.outro('Publish an editable theme stylesheet with larakit theme publish [preset].');
}

export function publishTheme(cwd, preset = 'ink', { out, force } = {}) {
  const name = (preset || 'ink').toLowerCase();
  const base = PRESETS[name];
  if (!base) {
    throw new Error(`Unknown preset "${preset}". Run "larakit theme list" to see available presets.`);
  }
  const dest = resolve(cwd, out || join('resources', 'css', 'larakit-theme.css'));
  if (existsSync(dest) && !force) {
    throw new Error(`${relative(cwd, dest) || dest} already exists (pass --force to overwrite).`);
  }
  mkdirSync(dirname(dest), { recursive: true });

  const formatVars = (map, indent = '  ') => Object.entries(map).map(([k, v]) => `${indent}--lk-${k}: ${v};`).join('\n');
  const darkVars = (indent) => `${formatVars(base.dark, indent)}
${indent}--lk-info: #3b82f6;
${indent}--lk-success: #22c55e;
${indent}--lk-warning: #f59e0b;`;
  const css = `/* Larakit Panel Custom Theme (seeded from "${name}")
 * All Larakit styles live in @layer base and @layer components,
 * so any rules here override cleanly without !important.
 */

:root {
${formatVars(base.light)}
  --lk-info: #2563eb;
  --lk-success: #15803d;
  --lk-warning: #d97706;

  /* Component radii & layout chrome */
  --lk-btn-radius: var(--lk-radius);
  --lk-input-radius: var(--lk-radius);
  --lk-card-radius: calc(var(--lk-radius) * 1.4);
  --lk-badge-radius: calc(var(--lk-radius) * 0.75);
  --lk-sidebar-bg: color-mix(in srgb, var(--lk-bg) 45%, var(--lk-surface));
  --lk-sidebar-text: var(--lk-muted);
  --lk-sidebar-border: var(--lk-border);
  --lk-topbar-bg: color-mix(in srgb, var(--lk-surface) 88%, transparent);
  --lk-topbar-border: var(--lk-border);
  --lk-font: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  --lk-font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

/* Until the panel's script sets data-lk-mode, a page the server drew follows the mode on the panel's root element
   (data-lk-theme), or the system's when it has none. */
:root[data-lk-mode="dark"], :root:not([data-lk-mode]):has(.larakit[data-lk-theme="dark"]) {
${darkVars('  ')}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-lk-mode]):has(.larakit:not([data-lk-theme="light"])) {
${darkVars('    ')}
  }
}

/* Optional: override specific components via stable [data-lk] & [data-variant] hooks.
[data-lk="side"] { box-shadow: inset -1px 0 0 var(--lk-sidebar-border); }
[data-lk="button"][data-variant="solid"] { letter-spacing: -0.01em; }
[data-lk="table-card"] { border-width: 1px; }
*/
`;
  const view = createView();
  view.intro('Publish Theme', `preset "${name}"`);
  writeFileSync(dest, css);
  const rel = relative(cwd, dest) || dest;
  view.done(`Published "${name}" theme stylesheet to ${rel}`);
  // The panel is drawn with the app's own stylesheet: it imports the theme after Larakit's.
  const app = join(cwd, 'resources', 'css', 'app.css');
  const from = relative(dirname(app), dest).replaceAll('\\', '/');
  const line = `@import '${from.startsWith('.') ? from : './' + from}';`;
  const text = existsSync(app) ? readFileSync(app, 'utf8') : undefined;
  if (text?.includes(line)) {
    view.outro('Theme tokens are ready to customize.');
    return;
  }
  const theme = text?.match(/^@import\s+['"]@larakit\/react\/theme\.css['"];[^\n]*\n/m);
  if (theme) {
    const at = theme.index + theme[0].length;
    writeFileSync(app, text.slice(0, at) + line + '\n' + text.slice(at));
    view.done(`Imported it in resources/css/app.css, after Larakit's theme.`);
    view.outro('Edit CSS variables in ' + rel + ' to restyle your panel.');
  } else {
    view.box('Import stylesheet', [
      `Add after @import '@larakit/react/theme.css';`,
      emerald(line),
    ], { tone: 'info' });
  }
}
