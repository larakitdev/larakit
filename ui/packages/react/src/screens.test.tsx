// LA-311: the list's tabs and filters and a form's tabs group can be the application's own components, the list's
// address keeps only what differs from how the list starts, and an old `#/...` address finds its page.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen as dom } from '@testing-library/react';
import { createInertiaApp, router } from '@inertiajs/react';
import type { IndexProps, Panel } from '@larakit/core';
import { larakit, type FiltersProps, type TabsProps } from './components';
import { panel, screen } from './fixtures';
import { hashAddress } from './Layout';
import { ResourceIndex } from './pages';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function page(parts: Panel['parts'], modal: IndexProps['modal'] = null): IndexProps {
  return {
    path: '/admin', errors: {},
    larakit: { ...panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]), parts },
    screen: screen({
      name: 'orders', label: 'Orders', canCreate: true,
      columns: [{ key: 'number', label: 'Number', type: 'text', sortable: true, searchable: true }],
      // The list opens on "open", the tab marked default, not on the first one.
      tabs: [{ name: 'all', label: 'All' }, { name: 'open', label: 'Open', default: true }],
      filters: [{ key: 'paid', label: 'Paid only', type: 'toggle' }],
      fields: [{ key: 'number', label: 'Number', type: 'text' }, { key: 'note', label: 'Note', type: 'text' }],
      form: { items: [{ type: 'tabs', component: 'own/order-tabs', props: { tone: 'quiet' }, partKey: 'order', items: [
        { type: 'tab', heading: 'Main', items: [{ field: 'number' }] },
        { type: 'tab', heading: 'More', items: [{ field: 'note' }] },
      ] }] },
    }),
    table: { data: [{ id: '1', cells: { number: 'ORD-1' }, can: { update: true, actions: [] } }], total: 1, page: 1, lastPage: 1, tabCounts: { all: 7, open: 1 } },
    query: { filters: {} },
    modal,
  } as IndexProps;
}

async function visit(props: IndexProps, url = '/admin/orders') {
  await act(async () => {
    await createInertiaApp({ page: { component: 'larakit/Resource/Index', props, url, version: '1' } as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
  });
}

describe('the list of a screen', () => {
  it("draws its tabs with the application's tabs part, with each tab's count", async () => {
    const got: TabsProps[] = [];
    larakit({ components: { './larakit/components/own/tabs.tsx': { default: (p: TabsProps) => { got.push(p); return <p.Default {...p} />; } } } });
    await visit(page({ tabs: 'own/tabs' }));
    expect(got.at(-1)).toMatchObject({ active: 'open', partKey: 'tabs', tabs: [{ name: 'all', label: 'All', badge: 7 }, { name: 'open', label: 'Open', badge: 1 }] });
    // Larakit's bar is still there, through Default.
    expect(dom.getAllByRole('tab').map((t) => t.textContent)).toEqual(['All7', 'Open1']);
  });

  it('leaves the tab it opens with out of its address', async () => {
    const get = vi.spyOn(router, 'get').mockImplementation(() => {});
    await visit(page({}));
    fireEvent.click(dom.getByRole('tab', { name: /All/ }));
    expect(get.mock.calls.at(-1)?.[0]).toBe('/admin/orders?tab=all');
    fireEvent.click(dom.getByRole('tab', { name: /Open/ }));
    expect(get.mock.calls.at(-1)?.[0]).toBe('/admin/orders');
  });

  it("gives the application's filters part Larakit's input of a filter", async () => {
    const get = vi.spyOn(router, 'get').mockImplementation(() => {});
    larakit({ components: { './larakit/components/own/filters.tsx': { default: ({ filters, Filter }: FiltersProps) => <div data-own="filters">{filters.map((f) => <Filter key={f.key} filter={f} />)}</div> } } });
    await visit(page({ filters: 'own/filters' }));
    const box = dom.getByLabelText('Paid only');
    expect(box.closest('[data-own="filters"]')).not.toBeNull();
    fireEvent.click(box);
    expect(get.mock.calls.at(-1)?.[0]).toBe('/admin/orders?filter.paid=on');
  });
});

describe("a form's tabs group", () => {
  it("is drawn by its own component, with its props and key, over part('tabs')", async () => {
    const got: TabsProps[] = [];
    larakit({ components: {
      './larakit/components/own/order-tabs.tsx': { default: (p: TabsProps) => { got.push(p); return <div data-own="order-tabs"><p.Default {...p} /></div>; } },
      './larakit/components/own/tabs.tsx': { default: () => <p data-own="any-tabs" /> },
    } });
    await visit(page({ tabs: 'own/tabs' }, { mode: 'create' }), '/admin/orders/create');
    expect(got.at(-1)).toMatchObject({ partKey: 'order', data: { tone: 'quiet' }, active: '0', tabs: [{ label: 'Main' }, { label: 'More' }] });
    expect(document.querySelector('[data-own="order-tabs"] [role="tab"]')?.textContent).toBe('Main');
  });
});

describe('a field inside a list', () => {
  it('shows its error on its row, and saving again clears it', async () => {
    const answers = [
      new Response(JSON.stringify({ message: 'The SKU field is required.', errors: { 'items.1.sku': ['The SKU field is required.'], stock: ['Too few in stock.'] } }), { status: 422, headers: { 'content-type': 'application/json' } }),
      new Promise<Response>(() => {}), // the second save is still on its way
    ];
    vi.stubGlobal('fetch', vi.fn(async () => answers.shift()));
    const props = page({}, { mode: 'create' });
    props.screen = { ...props.screen, form: { items: [{ field: 'items' }] }, fields: [
      { key: 'items', label: 'Items', type: 'repeater', default: [{ sku: 'A-1' }, { sku: '' }], look: { fields: [{ key: 'sku', label: 'SKU', type: 'text' }] } },
    ] };
    await visit(props, '/admin/orders/create');
    await act(async () => { fireEvent.click(document.querySelector('[data-lk="save"]')!); });
    const rows = document.querySelectorAll('[data-lk="repeater-item"]');
    expect(rows[1].querySelector('[data-lk="error"]')?.textContent).toBe('The SKU field is required.');
    expect(rows[0].querySelector('[data-lk="error"]')).toBeNull();
    // It is not said a second time above the form, where only an error that no field shows is.
    expect([...document.querySelectorAll('[role="alert"][data-lk="error"]')].map((e) => e.textContent)).toEqual(['Too few in stock.']);
    await act(async () => { fireEvent.click(document.querySelector('[data-lk="save"]')!); });
    expect(document.querySelector('[data-lk="repeater-item"] [data-lk="error"]')).toBeNull();
    expect(document.querySelector('[role="alert"][data-lk="error"]')).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('an address of the old panel', () => {
  it('names the page it is now at', () => {
    expect(hashAddress('#/', '/admin')).toBe('/admin');
    expect(hashAddress('#/orders?search=ada&tab=open', '/admin')).toBe('/admin/orders?search=ada&tab=open');
    expect(hashAddress('#/orders/new', '/admin')).toBe('/admin/orders/create');
    expect(hashAddress('#/orders/7', '/admin')).toBe('/admin/orders/7');
    expect(hashAddress('#/orders/7/edit', '/admin')).toBe('/admin/orders/7/edit');
    expect(hashAddress('#/orders/7/pages/history', '/cms')).toBe('/cms/orders/7/history');
    expect(hashAddress('#main', '/admin')).toBeUndefined();
    expect(hashAddress('', '/admin')).toBeUndefined();
  });
});
