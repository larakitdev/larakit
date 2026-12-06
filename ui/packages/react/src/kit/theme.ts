import { useEffect } from 'react';
import { useBrowserState } from './hooks';
import type { Theme } from './api';

const key = 'larakit:mode';
const saved = () => { try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(key); } catch { return null; } };
// Asked when the page draws, not when the module loads: a server that draws the page first has no matchMedia.
const system = () => (typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-color-scheme: dark)'));

/** Black or white, whichever reads better on a color. */
function readable(color: string): string | undefined {
  if (!CSS.supports('color', color)) return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const c = canvas.getContext('2d');
  if (!c) return;
  c.fillStyle = color;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = [...c.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff';
}

/** Applies the panel's theme and lets the visitor switch light and dark. */
export function useTheme(theme?: Theme): ['light' | 'dark', (choice: 'light' | 'dark' | 'system') => void, 'light' | 'dark' | 'system'] {
  const [choice, setChoice] = useBrowserState<string | null>(null, saved);
  const [dark, setDark] = useBrowserState(false, () => system()?.matches ?? false);
  useEffect(() => {
    const query = system();
    if (!query) return;
    const change = () => setDark(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  const wanted = theme && theme.mode !== 'system' ? theme.mode : choice;
  const mode = wanted === 'light' || wanted === 'dark' ? wanted : dark ? 'dark' : 'light';
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.lkMode = mode;
    if (!theme) return;
    el.dataset.lkPreset = theme.preset;
    const own = { ...theme.tokens, ...theme[mode] };
    // A new primary color also needs readable text on it, unless the theme says which.
    if (own.primary && !own['on-primary']) own['on-primary'] = readable(own.primary) ?? own['on-primary'];
    // Charts follow a new primary color too.
    if (own.primary && !own.chart) own.chart = own.primary;
    // Focus rings follow a new primary color unless customized.
    if (own.primary && !own.ring) own.ring = `color-mix(in srgb, ${own.primary} 55%, transparent)`;
    for (const name of new Set(['on-primary', 'chart', 'ring', ...Object.keys(theme.tokens), ...Object.keys(theme.light), ...Object.keys(theme.dark)])) {
      if (own[name] === undefined) el.style.removeProperty('--lk-' + name);
      else el.style.setProperty('--lk-' + name, own[name]);
    }
  }, [theme, mode]);
  useEffect(() => {
    const links = (theme?.stylesheets ?? []).map((href) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = href;
      return document.head.appendChild(link);
    });
    return () => links.forEach((l) => l.remove());
  }, [theme]);
  return [mode, (next) => {
    try { localStorage.setItem(key, next); } catch { /* private window */ }
    setChoice(next);
  }, choice === 'light' || choice === 'dark' ? choice : 'system'];
}
