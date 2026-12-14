import { useEffect } from 'react';
import { useBrowserState } from './hooks';
import { setMode, type Theme } from './api';

type Mode = 'light' | 'dark';
type Choice = Mode | 'system';

const isMode = (value: unknown): value is Mode => value === 'light' || value === 'dark';
// Where the browser kept the visitor's choice before the server kept it in a cookie.
const key = 'larakit:mode';
const saved = (): Mode | undefined => {
  try { const value = typeof localStorage === 'undefined' ? null : localStorage.getItem(key); return isMode(value) ? value : undefined; } catch { return undefined; }
};
const forget = () => { try { localStorage.removeItem(key); } catch { /* private window */ } };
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

/** The mode the theme or the visitor asks for, or none when the system decides. A theme's own light or dark wins. */
export const wantedMode = (theme: Theme | undefined, choice: Choice | undefined): Mode | undefined =>
  theme && theme.mode !== 'system' ? theme.mode : isMode(choice) ? choice : undefined;

/**
 * Applies the panel's theme and lets the visitor switch light and dark. `chosen` is the visitor's choice as the
 * server knows it, so the page the server draws is already in it.
 */
export function useTheme(theme?: Theme, chosen?: Mode): [Mode, (choice: Choice) => void, Choice] {
  const [choice, setChoice] = useBrowserState<Choice>(chosen ?? 'system', () => chosen ?? saved() ?? 'system');
  const [dark, setDark] = useBrowserState(false, () => system()?.matches ?? false);
  useEffect(() => {
    const query = system();
    if (!query) return;
    const change = () => setDark(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  const mode = wantedMode(theme, choice) ?? (dark ? 'dark' : 'light');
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
  return [mode, (next) => {
    forget();
    setChoice(next);
    void setMode(next);
  }, choice];
}

/** A choice the browser kept before the server did goes to the server once, unless the server has one already. */
export function useSavedChoice(chosen: Mode | undefined) {
  useEffect(() => {
    const old = saved();
    forget();
    if (old && !chosen) void setMode(old);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the panel first draws in the browser
  }, []);
}
