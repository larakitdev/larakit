// A page the server drew carries the theme's own tokens on the panel's root element until the script sets them on
// <html> (#58). There is no canvas there, so what follows a new primary color is worked out from hex colors.
import { describe, expect, it } from 'vitest';
import { firstDrawTokens, readableHex } from './kit/theme';

const theme = (own: object) => ({ preset: 'ink', mode: 'system' as const, tokens: {}, light: {}, dark: {}, ...own });

describe('readable text on a hex color', () => {
  it('is black on a light color and white on a dark one', () => {
    expect(readableHex('#fde047')).toBe('#000');
    expect(readableHex('#0f766e')).toBe('#fff');
    expect(readableHex('#FFF')).toBe('#000');
    expect(readableHex('#000c')).toBe('#fff');
    expect(readableHex(' #a78bfaff ')).toBe('#000');
  });

  it('is unknown for any other color', () => {
    expect(readableHex('oklch(0.6 0.2 300)')).toBeUndefined();
    expect(readableHex('rebeccapurple')).toBeUndefined();
    expect(readableHex('#12345')).toBeUndefined();
  });
});

describe("the theme's tokens for the first draw", () => {
  it('are none without a theme, or for a theme with no tokens of its own', () => {
    expect(firstDrawTokens(undefined, 'dark')).toBeUndefined();
    expect(firstDrawTokens(theme({ preset: 'petrol' }), undefined)).toBeUndefined();
  });

  it("are the mode's, over the ones for both modes", () => {
    expect(firstDrawTokens(theme({ tokens: { bg: '#fff', radius: '0' }, dark: { bg: '#000' } }), 'dark')).toEqual({ '--lk-bg': '#000', '--lk-radius': '0' });
  });

  it('leave readable text on a primary color that is not hex to the script', () => {
    expect(firstDrawTokens(theme({ tokens: { primary: 'oklch(0.6 0.2 300)' } }), 'light')).toEqual({
      '--lk-primary': 'oklch(0.6 0.2 300)',
      '--lk-chart': 'oklch(0.6 0.2 300)',
      '--lk-ring': 'color-mix(in srgb, oklch(0.6 0.2 300) 55%, transparent)',
    });
  });

  it("keep the theme's own text color, chart color and focus ring", () => {
    const own = { primary: '#0f766e', 'on-primary': '#ff0', chart: '#f00', ring: '#00f' };
    expect(firstDrawTokens(theme({ tokens: own }), 'light')).toEqual(Object.fromEntries(Object.entries(own).map(([k, v]) => ['--lk-' + k, v])));
  });

  it('follow the system with light-dark() when the visitor has no mode', () => {
    const tokens = firstDrawTokens(theme({ tokens: { radius: '1rem', accent: '#eee' }, light: { primary: '#0f766e' }, dark: { primary: '#a78bfa' } }), undefined);
    expect(tokens).toEqual({
      '--lk-radius': '1rem',
      '--lk-accent': '#eee',
      '--lk-primary': 'light-dark(#0f766e, #a78bfa)',
      '--lk-on-primary': 'light-dark(#fff, #000)',
      '--lk-chart': 'light-dark(#0f766e, #a78bfa)',
      '--lk-ring': 'light-dark(color-mix(in srgb, #0f766e 55%, transparent), color-mix(in srgb, #a78bfa 55%, transparent))',
    });
  });

  it('leave to the script a token that is not a color and differs, or that only one mode sets, when the system decides', () => {
    const tokens = firstDrawTokens(theme({ light: { radius: '0' }, dark: { radius: '1rem', bg: '#000' } }), undefined);
    expect(tokens).toBeUndefined();
  });
});
