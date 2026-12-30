// The text on a solid tone reads at 4.5:1 (WCAG AA) in light and dark mode, also under the pointer. The colors are worked
// out from theme.css itself, so a new shade there is measured here.
import { describe, expect, it } from 'vitest';
import source from '../theme.css?raw';

type Mode = 'light' | 'dark';
type Vars = Record<string, string>;
type Rgb = number[];

const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
const MODES: Mode[] = ['light', 'dark'];
const TONES = ['gray', 'primary', 'info', 'success', 'warning', 'danger', 'indigo', 'purple', 'rose', 'orange', 'teal', 'cyan'];
const PRESETS = ['ink', ...new Set([...css.matchAll(/^ {2}:root\[data-lk-preset="(\w+)"\]/gm)].map((m) => m[1]))];

/** The declarations of every innermost rule with this selector in its list, the later ones winning. */
function declared(selector: string): Vars {
  const out: Vars = {};
  for (const [, selectors, body] of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(/,(?![^(]*\))/).some((s) => s.trim() === selector)) continue;
    for (const line of body.split(';')) {
      const at = line.indexOf(':');
      if (at > 0) out[line.slice(0, at).trim()] = line.slice(at + 1).trim();
    }
  }
  return out;
}

const root = (mode: Mode, preset: string): Vars => ({
  ...declared(':root'),
  ...(mode === 'dark' ? declared(':root[data-lk-mode="dark"]') : {}),
  ...declared(`:root[data-lk-preset="${preset}"]`),
  ...(mode === 'dark' ? declared(`:root[data-lk-preset="${preset}"][data-lk-mode="dark"]`) : {}),
});

/** The arguments of a function's text, split at its own commas. */
function args(text: string): string[] {
  const out = [''];
  let depth = 0;
  for (const c of text) {
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === ',' && !depth) out.push('');
    else out[out.length - 1] += c;
  }
  return out.map((a) => a.trim());
}

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]: Rgb) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const contrast = (a: Rgb, b: Rgb) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

/** A color of theme.css as sRGB: hex, var(), light-dark(), color-mix() and the black or white of info and success. */
function color(value: string, vars: Vars, mode: Mode): Rgb {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  }
  const [, name, inner] = /^([\w-]+)\(([\s\S]*)\)$/.exec(value) ?? [];
  const parts = args(inner ?? '');
  if (name === 'var') {
    const next = vars[parts[0]] ?? parts[1];
    if (next) return color(next, vars, mode);
  }
  if (name === 'light-dark') return color(parts[mode === 'light' ? 0 : 1], vars, mode);
  if (name === 'color-mix' && parts[0] === 'in srgb') {
    const [, first, share] = /^([\s\S]+) ([\d.]+)%$/.exec(parts[1]) ?? [];
    const [a, b] = [color(first, vars, mode), color(parts[2], vars, mode)];
    return a.map((v, i) => v * (Number(share) / 100) + b[i] * (1 - Number(share) / 100));
  }
  const [, from, limit] = /^from (var\([\w-]+\)) xyz-d65 .*?\(([\d.]+) - y\) \* 10000, 1\)/.exec(inner ?? '') ?? [];
  if (name === 'color' && from) return luminance(color(from, vars, mode)) < Number(limit) ? [1, 1, 1] : [0, 0, 0];
  throw new Error(`contrast.test.ts can't read the color "${value}"`);
}

/** The contrast of the text on a solid button, on a chosen solid toggle button, and on both under the pointer. */
function measure(tone: string, mode: Mode, { preset = 'ink', own = {} }: { preset?: string; own?: Vars } = {}) {
  const vars = { ...root(mode, preset), ...own, ...(tone ? declared(`.tone-${tone}`) : {}) };
  const on = (selector: string, text: string) => {
    const [back, front] = [declared(selector).background, declared(text).color];
    return contrast(color(back, vars, mode), color(front, vars, mode));
  };
  const button = '.btn[data-variant="solid"]';
  const choice = '.choice[data-on][data-variant="solid"]';
  return {
    button: on(button, button),
    'button:hover': on(button + ':hover:not(:disabled)', button + ':hover:not(:disabled)'),
    ...(tone ? { choice: on(choice, choice), 'choice:hover': on(choice + ':hover', choice) } : {}),
  };
}

const low = (measured: Record<string, number>, least = 4.5) => Object.entries(measured).filter(([, ratio]) => !(ratio >= least));

describe('the text on a solid tone', () => {
  for (const mode of MODES) {
    for (const tone of TONES) {
      it(`has 4.5:1 on ${tone} in ${mode} mode`, () => expect(low(measure(tone, mode))).toEqual([]));
    }

    it(`has 4.5:1 on the primary color of every preset in ${mode} mode`, () => {
      expect(PRESETS).toHaveLength(8);
      for (const preset of PRESETS) for (const tone of ['', 'primary']) expect([preset, ...low(measure(tone, mode, { preset }))]).toEqual([preset]);
    });

    it(`is black or white on a theme's own info and success in ${mode} mode`, () => {
      for (const own of ['#14532d', '#15803d', '#3b82f6', '#86efac', '#facc15', '#777777']) {
        const { button, choice } = measure('info', mode, { own: { '--lk-info': own } });
        expect(low({ button, choice: choice! })).toEqual([]);
        expect(measure('success', mode, { own: { '--lk-success': own } }).button).toBe(button);
      }
    });
  }
});

describe('a solid tone without text', () => {
  it('has 3:1 as the fill of a slider', () => {
    for (const mode of MODES) for (const tone of TONES.filter((t) => t !== 'gray')) {
      const vars = { ...root(mode, 'ink'), ...declared(`.tone-${tone}`) };
      expect([tone, mode, ...low({ fill: contrast(color(declared('.slider-fill').background, vars, mode), color('var(--lk-surface)', vars, mode)) }, 3)]).toEqual([tone, mode]);
    }
  });
});
