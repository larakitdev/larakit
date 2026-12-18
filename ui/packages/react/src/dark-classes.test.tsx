// Tailwind's dark: variant follows the system, not the panel's mode (data-lk-mode on <html>), so with a dark system
// and a light panel it drew dark colors on a light page (#53). Larakit's components take their colors from theme.css,
// which follows the panel's mode, and the stylesheet keeps to Larakit's own elements.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { DefaultBadge } from './ui';

afterEach(cleanup);

// Vite reads the components when it loads the test, as text (import.meta.glob is typed in layout-parts.test.tsx).
const sources = import.meta.glob(['./**/*.ts', './**/*.tsx', '!./**/*.test.*'], { query: '?raw', import: 'default', eager: true });

describe('the colors of the panel', () => {
  it("come from no dark: class, which would follow the system's mode", () => {
    const using = Object.keys(sources).filter((file) => /(^|[\s'"`])dark:[\w[]/m.test(sources[file]));
    expect(using).toEqual([]);
  });

  it('draw a badge in its tone from theme.css', () => {
    const { container } = render(<DefaultBadge color="success">Paid</DefaultBadge>);
    const badge = container.querySelector('[data-lk="badge"]');
    expect(badge?.getAttribute('data-color')).toBe('success');
    expect(badge?.classList.contains('badge')).toBe(true);
  });

  it('draw a badge of an unknown color in gray', () => {
    const { container } = render(<DefaultBadge color="chartreuse">New</DefaultBadge>);
    expect(container.querySelector('[data-lk="badge"]')?.getAttribute('data-color')).toBe('gray');
  });
});
