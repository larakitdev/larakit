import { useEffect, useState, type CSSProperties } from 'react';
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

// Whether black reads better than white on an sRGB color given as 0–255 channels, by its relative luminance.
const blackOn = (channels: number[]) => {
  const [r, g, b] = channels.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179;
};

/** Black or white for a hex color, worked out without a browser, so a page the server draws has it too. */
export function readableHex(color: string): string | undefined {
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color.trim())?.[1];
  if (!hex) return;
  const full = hex.length <= 4 ? [...hex].map((c) => c + c).join('') : hex;
  return blackOn([0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))) ? '#000' : '#fff';
}

/** Black or white, whichever reads better on a color: a hex color anywhere, any other with the browser's canvas. */
function readable(color: string): string | undefined {
  const known = readableHex(color);
  if (known || typeof document === 'undefined' || !CSS.supports('color', color)) return known;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const c = canvas.getContext('2d');
  if (!c) return;
  c.fillStyle = color;
  c.fillRect(0, 0, 1, 1);
  return blackOn([...c.getImageData(0, 0, 1, 1).data]) ? '#000' : '#fff';
}

/**
 * The theme's own tokens in one mode, with what follows a new primary color unless the theme names it: readable text
 * on it (when `contrast` can tell), charts and focus rings.
 */
function own(theme: Theme, mode: Mode, contrast: (color: string) => string | undefined): Record<string, string> {
  const all: Record<string, string> = { ...theme.tokens, ...theme[mode] };
  if (all.primary && !all['on-primary']) {
    const on = contrast(all.primary);
    if (on) all['on-primary'] = on;
  }
  if (all.primary && !all.chart) all.chart = all.primary;
  if (all.primary && !all.ring) all.ring = `color-mix(in srgb, ${all.primary} 55%, transparent)`;
  return all;
}

// Tokens that are not colors, so light-dark() can't choose them by the mode.
const notColors = new Set(['shadow', 'radius', 'btn-radius', 'input-radius', 'card-radius', 'badge-radius', 'font', 'font-mono', 'space']);

/**
 * The theme's own tokens as CSS variables for the panel's root element, so a page the server drew is in the theme's
 * colors before the script sets them on <html>. With a mode, that mode's tokens. Without one the system decides, so a
 * color that differs between the modes is written as light-dark(), which follows the page's color-scheme; another
 * token that differs, or that only one mode sets, is left to the script.
 */
export function firstDrawTokens(theme: Theme | undefined, mode: Mode | undefined): Record<string, string> | undefined {
  if (!theme) return;
  let tokens = mode && own(theme, mode, readableHex);
  if (!tokens) {
    const [light, dark] = [own(theme, 'light', readableHex), own(theme, 'dark', readableHex)];
    tokens = {};
    for (const name of new Set([...Object.keys(light), ...Object.keys(dark)])) {
      const [l, d] = [light[name], dark[name]];
      if (l === d) tokens[name] = l;
      else if (l !== undefined && d !== undefined && !notColors.has(name)) tokens[name] = `light-dark(${l}, ${d})`;
    }
  }
  const style = Object.fromEntries(Object.entries(tokens).map(([name, value]) => ['--lk-' + name, value]));
  return Object.keys(style).length ? style : undefined;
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
    const tokens = own(theme, mode, readable);
    for (const name of new Set(['on-primary', 'chart', 'ring', ...Object.keys(theme.tokens), ...Object.keys(theme.light), ...Object.keys(theme.dark)])) {
      if (tokens[name] === undefined) el.style.removeProperty('--lk-' + name);
      else el.style.setProperty('--lk-' + name, tokens[name]);
    }
  }, [theme, mode]);
  return [mode, (next) => {
    forget();
    setChoice(next);
    void setMode(next);
  }, choice];
}

/**
 * What the panel's root element carries so that a page the server drew is in the theme's preset and its own tokens
 * before the script runs: the preset's name, which theme.css follows until <html> has data-lk-mode, and the tokens as
 * an inline style. Once the page is drawn in the browser, useTheme has put them on <html> and the style goes away.
 */
export function useFirstDraw(theme: Theme | undefined, mode: Mode | undefined): { 'data-lk-preset'?: string; style?: CSSProperties } {
  // A panel drawn again in the browser, after a visit to another page, finds them on <html> already.
  const [first, setFirst] = useState(() => typeof document === 'undefined' || !document.documentElement.dataset.lkMode);
  useEffect(() => setFirst(false), []);
  return { 'data-lk-preset': theme?.preset, style: first ? (firstDrawTokens(theme, mode) as CSSProperties | undefined) : undefined };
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
