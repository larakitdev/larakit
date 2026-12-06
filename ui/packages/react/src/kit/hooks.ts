import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';

/**
 * A value only the browser knows, such as what it remembered or how wide it is. It starts as the server's guess, so
 * that the first draw in the browser matches the page the server drew, and turns into the browser's own before the
 * browser paints.
 */
export function useBrowserState<T>(server: T, browser: () => T) {
  const [value, set] = useState(server);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- read once, when the page is first drawn in the browser
  useLayoutEffect(() => set(browser()), []);
  return [value, set] as const;
}

/** Supported semantic color tones across badges, buttons, and notifications. */
export const TONES: readonly string[] = [
  'gray',
  'primary',
  'info',
  'success',
  'warning',
  'danger',
  'indigo',
  'purple',
  'rose',
  'orange',
  'teal',
  'cyan',
];

/** Reads and decodes the XSRF-TOKEN cookie when present. */
export function xsrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const raw = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.slice(11);
  return raw ? decodeURIComponent(raw) : undefined;
}

/** Maps a column alignment setting ('center' | 'end') to its utility class. */
export const alignClass = (align?: string) => (align === 'end' ? ' text-right' : align === 'center' ? ' text-center' : '');

export type PopoverPositionOptions = {
  open: boolean;
  anchor: () => Element | null | undefined;
  panel: RefObject<HTMLElement | null>;
  width?: number | ((anchorRect: DOMRect) => number);
  minHeight?: number;
  maxHeight?: number;
  flipThreshold?: number;
  gap?: number;
  margin?: number;
  align?: 'start' | 'auto';
  constrainHeight?: boolean;
  heightOffset?: number;
  onHashChange?: () => void;
};

/** Keeps a fixed/top-layer popover positioned relative to its anchor and viewport bounds. */
export function usePopoverPosition(options: PopoverPositionOptions) {
  const latest = useRef(options);
  latest.current = options;

  const place = useCallback(() => {
    const opts = latest.current;
    const target = opts.anchor();
    const pop = opts.panel.current;
    if (!target || !pop) return;

    const r = target.getBoundingClientRect();
    const view = window.visualViewport;
    const vh = view?.height ?? innerHeight;
    const vt = view?.offsetTop ?? 0;
    const margin = opts.margin ?? 8;
    const gap = opts.gap ?? 6;
    const width = typeof opts.width === 'function' ? opts.width(r) : Math.min(opts.width ?? 300, innerWidth - margin * 2);
    const below = vt + vh - r.bottom;
    const above = r.top - vt;
    const up = below < (opts.flipThreshold ?? 300) && above > below;
    const rawLeft = opts.align === 'auto' && r.left < innerWidth / 3 ? r.left : opts.align === 'auto' ? r.right - width : r.left;
    const left = Math.max(margin, Math.min(rawLeft, innerWidth - width - margin));

    pop.style.width = width + 'px';
    pop.style.left = left + 'px';
    pop.style.top = up ? 'auto' : r.bottom + gap + 'px';
    pop.style.bottom = up ? innerHeight - r.top + gap + 'px' : 'auto';
    if (opts.constrainHeight !== false) {
      const available = (up ? above : below) - (opts.heightOffset ?? 22);
      const bounded = opts.maxHeight ? Math.min(opts.maxHeight, available) : available;
      pop.style.maxHeight = Math.max(opts.minHeight ?? 120, bounded) + 'px';
    }
  }, []);

  useLayoutEffect(() => {
    if (!options.open) return;
    place();
    const target = latest.current.anchor();
    const move = (e: Event) => {
      if (e.target instanceof Node && latest.current.panel.current?.contains(e.target)) return;
      place();
    };
    const hash = () => latest.current.onHashChange?.();
    const size = typeof ResizeObserver !== 'undefined' && target ? new ResizeObserver(place) : null;
    if (size && target) size.observe(target);

    addEventListener('scroll', move, true);
    addEventListener('resize', place);
    window.visualViewport?.addEventListener('resize', place);
    if (latest.current.onHashChange) addEventListener('hashchange', hash);

    return () => {
      size?.disconnect();
      removeEventListener('scroll', move, true);
      removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('resize', place);
      if (latest.current.onHashChange) removeEventListener('hashchange', hash);
    };
  }, [options.open, place]);

  return place;
}
