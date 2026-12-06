// Every part of the layout that the protocol lists (protocol/conformance/parts.json, panel.schema.json's
// layoutPart) can be drawn by the application's own component: @larakit/react draws it through LayoutPart, exports
// its props type, and gives the component `data`, `partKey` and `Default`. A part added to the protocol and not
// here, or drawn without LayoutPart, fails this test.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { createInertiaApp } from '@inertiajs/react';
import type { IndexProps, LayoutPart as PartName, Panel } from '@larakit/core';
import { larakit, type Customizable } from './components';
import { kitFor, LarakitProvider } from './context';
import { Dashboard } from './Dashboard';
import { panel, screen } from './fixtures';
import { ErrorView } from './PanelPages';
import { ResourceIndex } from './pages';

afterEach(cleanup);

/** React's warnings while the parts draw: a wrapped Default must not put props on an element that it can't take. */
const warned: string[] = [];
const error = console.error;
beforeAll(() => { console.error = (...args: unknown[]) => { warned.push(args.map(String).join(' ')); }; });
afterAll(() => { console.error = error; });

declare global {
  interface ImportMeta {
    glob(pattern: string | string[], options: { query: '?raw'; import: 'default'; eager: true }): Record<string, string>;
  }
}

// Vite reads the files when it loads the test, as text.
const files = import.meta.glob(['./*.ts', './*.tsx', './kit/*.tsx', '!./*.test.*', '../../../../protocol/conformance/parts.json'], { query: '?raw', import: 'default', eager: true });
const text = (end: string) => Object.entries(files).find(([path]) => path.endsWith(end))?.[1] ?? '';
const listed: PartName[] = JSON.parse(text('/parts.json')).parts;
const sources = Object.entries(files).filter(([path]) => !path.endsWith('.json')).map(([, source]) => source).join('\n');
// The kit's parts go through LayoutPart by their names, in kit/bridge.tsx.
const bridged = text('/kit/bridge.tsx');
const index = text('/index.ts');
const pascal = (part: string) => part[0].toUpperCase() + part.slice(1);

/** What each application component saw, by its part: once for every time it was drawn. */
const seen = new Map<string, { data: unknown; partKey: string; hasDefault: boolean }[]>();

/** An application's component for a part: it notes what it got and wraps Larakit's drawing in one line. */
function own(part: string) {
  return function Own(props: Customizable<Record<string, unknown>, Record<string, unknown>>) {
    seen.set(part, [...(seen.get(part) ?? []), { data: props.data, partKey: props.partKey, hasDefault: typeof props.Default === 'function' }]);
    return <span data-own={part} style={{ display: 'contents' }}><props.Default {...props} /></span>;
  };
}

function everyPartOwn(): Panel['parts'] {
  larakit({ components: Object.fromEntries(listed.map((p) => [`./larakit/components/own/${p}.tsx`, { default: own(p) }])) });
  return Object.fromEntries(listed.map((p) => [p, `own/${p}`]));
}

function page(parts: Panel['parts'], rows: number): IndexProps {
  const larakit = { ...panel('Shop', [
    { name: 'dashboard', label: 'Dashboard', icon: '', group: '', href: '/admin' },
    { name: 'orders', label: 'Orders', icon: '', group: 'Sales', href: '/admin/orders' },
  ]), parts, tenancy: { enabled: true, tenants: [{ id: 'a', name: 'Acme', active: true }, { id: 'b', name: 'Beta' }] } };
  return {
    path: '/admin', errors: {}, larakit,
    screen: screen({
      name: 'orders', label: 'Orders', canCreate: true,
      columns: [
        { key: 'number', label: 'Number', type: 'text', sortable: true, searchable: true, props: { icon: 'hash' } },
        { key: 'status', label: 'Status', type: 'badge', sortable: false, searchable: false, look: { colors: { paid: 'success' } } },
      ],
      tabs: [{ name: 'all', label: 'All' }, { name: 'paid', label: 'Paid' }],
      filters: [{ key: 'status', label: 'Status', type: 'select', options: [{ value: 'paid', label: 'Paid' }] }],
      fields: [{ key: 'number', label: 'Number', type: 'text', props: { hint: 'ORD-' } }, { key: 'note', label: 'Note', type: 'text' }],
      form: { items: [
        { type: 'section', heading: 'Order', items: [{ field: 'number' }] },
        { type: 'tabs', items: [{ type: 'tab', heading: 'More', items: [{ field: 'note' }] }] },
      ] },
    }),
    table: { data: Array.from({ length: rows }, (_, i) => ({ id: String(i + 1), cells: { number: 'ORD-' + (i + 1), status: 'paid' }, can: { update: true, actions: [] } })), total: rows, page: 1, lastPage: 1, tabCounts: { all: rows, paid: rows } },
    query: { filters: {} },
    modal: { mode: 'create' },
  } as IndexProps;
}

async function visit(props: IndexProps) {
  const at = { component: 'larakit/Resource/Index', props, url: '/admin/orders/create', version: '1', flash: { larakit: { type: 'success', message: 'Saved.' } } };
  await act(async () => {
    await createInertiaApp({ page: at as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
  });
}

describe('every part of the layout', () => {
  it('is listed by the protocol', () => {
    expect(listed).toHaveLength(24);
  });

  it('has a props type that @larakit/react exports', () => {
    const missing = listed.filter((p) => !new RegExp(`\\btype ${pascal(p)}Props\\b`).test(index));
    expect(missing).toEqual([]);
  });

  it('has no space around Larakit\'s drawing, so an app component that wraps Default lines up', () => {
    // Margins belong to the place that draws a part. On the part's own outer element they move it away from the
    // application's elements next to <props.Default />, as a breadcrumb with mb-2 beside the app's own text.
    const margin = /(^|\s)-?m[xytbselr]?-/;
    const spaced: string[] = [];
    for (const [path, source] of Object.entries(files)) {
      if (!path.includes('/kit/')) continue;
      for (const found of source.matchAll(/function (Default\w+)\(/g)) {
        const outer = /return\s*\(?\s*<\w+([^>]*)>/.exec(source.slice(found.index, found.index + 3000));
        const cls = outer && /className=["{']([^"'}]*)/.exec(outer[1]);
        if (cls && margin.test(cls[1])) spaced.push(`${found[1]}: ${cls[1]}`);
      }
    }
    expect(spaced).toEqual([]);
  });

  it('is drawn through LayoutPart', () => {
    const missing = listed.filter((p) => !sources.includes(`part="${p}"`) && !bridged.includes(`case '${p}':`));
    expect(missing).toEqual([]);
  });

  it('can be drawn by the application\'s component, which gets data, partKey and Default', async () => {
    seen.clear();
    const parts = everyPartOwn();
    await visit(page(parts, 2));
    cleanup();
    await visit(page(parts, 0));
    cleanup();
    render(
      <LarakitProvider value={kitFor({ ...panel('Shop'), parts }, '/admin')}>
        <Dashboard widgets={[
          { name: 'sales', label: 'Sales', type: 'stats', wide: false, poll: 0 },
          { name: 'later', label: 'Later', type: 'stats', wide: false, poll: 0 },
        ]} data={{ sales: { stats: [{ label: 'Revenue', value: 12, screen: 'orders' }] } }} />
      </LarakitProvider>,
    );
    cleanup();
    await act(async () => {
      await createInertiaApp({
        page: { component: 'larakit/Error', props: { path: '/admin', errors: {}, larakit: { ...panel('Shop'), parts }, status: 500 }, url: '/admin/nope', version: '1' } as never,
        resolve: () => ErrorView as never, setup: ({ App, props }) => { render(<App {...props} />); },
      });
    });
    expect(listed.filter((p) => !seen.has(p))).toEqual([]);
    expect(warned).toEqual([]);
    for (const [part, all] of seen) {
      for (const got of all) {
        expect(got.hasDefault, part).toBe(true);
        expect(typeof got.data, part).toBe('object');
        expect(got.partKey, part).toBeTruthy();
      }
    }
    // A part of the panel gets its own name as its key; a cell, a field and a section get their item's
    // .props(...) and key, as the item's own .component(...) would.
    expect(seen.get('brand')?.[0]).toMatchObject({ partKey: 'brand', data: {} });
    expect(seen.get('cell')).toContainEqual({ partKey: 'number', data: { icon: 'hash' }, hasDefault: true });
    expect(seen.get('field')).toContainEqual({ partKey: 'number', data: { hint: 'ORD-' }, hasDefault: true });
    expect(seen.get('section')).toContainEqual({ partKey: 'Order', data: {}, hasDefault: true });
  });
});
