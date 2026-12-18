// A resource's own pages, list, create, edit and view, drawn by the application's component (Go PageComponent, Rust
// .page_component). The component gets what Larakit's page gets and Default, Larakit's own page, to wrap; a custom
// create, edit or view page is a page of its own, also when the panel's forms are dialogs.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen as view } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { createInertiaApp, router } from '@inertiajs/react';
import type { IndexProps } from '@larakit/core';
import { larakit } from './components';
import { panel, screen } from './fixtures';
import { ResourceIndex } from './pages';
import { RecordForm } from './blocks';
import type { ResourcePageProps } from './ResourceIndex';

afterEach(() => { cleanup(); larakit({}); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

let got: ResourcePageProps | undefined;

function Edit(props: ResourcePageProps) {
  got = props;
  const { record, Default, run } = props;
  return (
    <div data-test="edit">
      <p>Order {record?.id}</p>
      <p>{String((props.data as { words?: number }).words ?? 'no')} words</p>
      <Default />
      <button type="button" onClick={() => void run('ship', record?.id)}>Ship it</button>
    </div>
  );
}

function List(props: ResourcePageProps) {
  got = props;
  return <section data-test="list"><h2>{props.table.total} orders</h2><props.Default /></section>;
}

const components = {
  './larakit/components/orders/Edit.tsx': { default: Edit },
  './larakit/components/orders/List.tsx': { default: List },
};

function props(own: Record<string, string>, modal: IndexProps['modal'] = null): IndexProps {
  return {
    path: '/admin', errors: {},
    larakit: panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]),
    screen: screen({
      name: 'orders', label: 'Orders', canCreate: true, pageComponents: own,
      actions: [{ name: 'ship', label: 'Ship', icon: '', confirm: '', danger: false }],
      columns: [{ key: 'number', label: 'Number', type: 'text', sortable: false, searchable: false }],
      fields: [{ key: 'number', label: 'Number', type: 'text' }],
      form: { items: [{ field: 'number' }] },
    }),
    table: { data: [{ id: '7', cells: { number: 'ORD-7' }, can: { update: true, actions: ['ship'] } }], total: 1, page: 1, lastPage: 1 },
    query: { filters: {} },
    modal,
  } as unknown as IndexProps;
}

const editing: IndexProps['modal'] = { mode: 'edit', record: { id: '7', version: 'v1', values: { number: 'ORD-7' }, cells: {}, can: { update: true, actions: ['ship'] } } } as never;

async function open(p: IndexProps, url = '/admin/orders') {
  await act(async () => {
    await createInertiaApp({ page: { component: 'larakit/Resource/Index', props: p, url, version: '1', flash: {} } as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
  });
}

const json = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe("a resource's page that the application's component draws", () => {
  it("draws an edit page as a page of its own, with the record and Larakit's form as Default", async () => {
    larakit({ components });
    await open(props({ edit: 'orders/Edit' }, editing), '/admin/orders/7/edit');
    expect(document.querySelector('[data-lk="own-page"][data-page="edit"] [data-test="edit"]')).not.toBeNull();
    expect(view.getByText('Order 7')).toBeTruthy();
    expect(got).toMatchObject({ page: 'edit', id: '7', path: '/admin', record: { id: '7', values: { number: 'ORD-7' } } });
    expect(got!.href('/7')).toBe('/admin/orders/7');
    // Default is Larakit's form, as a page: its field has the record's value and nothing opens over a list.
    expect((document.querySelector('#f-number') as HTMLInputElement | null)?.value).toBe('ORD-7');
    expect(document.querySelector('[data-test="edit"] table')).toBeNull();
  });

  it('is drawn on the server too', async () => {
    larakit({ components });
    let html = '';
    await createInertiaApp({ page: { component: 'larakit/Resource/Index', props: props({ edit: 'orders/Edit' }, editing), url: '/admin/orders/7/edit', version: '1', flash: {} } as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { html = renderToString(<App {...props} />); } });
    expect(html).toContain('data-test="edit"');
    expect(html).toContain('value="ORD-7"');
  });

  it("gets what the page's loader answered as data, and {} without a loader", async () => {
    larakit({ components });
    await open({ ...props({ edit: 'orders/Edit' }, editing), data: { words: 3 } }, '/admin/orders/7/edit');
    expect(got!.data).toEqual({ words: 3 });
    expect(view.getByText('3 words')).toBeTruthy();
    cleanup();
    await open(props({ list: 'orders/List' }));
    expect(got!.data).toEqual({});
  });

  it("draws the loader's data on the server too", async () => {
    larakit({ components });
    let html = '';
    const p = { ...props({ edit: 'orders/Edit' }, editing), data: { words: 3 } };
    await createInertiaApp({ page: { component: 'larakit/Resource/Index', props: p, url: '/admin/orders/7/edit', version: '1', flash: {} } as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { html = renderToString(<App {...props} />); } });
    expect(html).toContain('<p>3<!-- --> words</p>');
  });

  it("runs a record's action at its address and loads the page again", async () => {
    larakit({ components });
    const sent: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { sent.push(String(url)); return json(200, { message: 'Shipped.' }); }));
    const reload = vi.spyOn(router, 'reload').mockImplementation(() => {});
    await open(props({ edit: 'orders/Edit' }, editing), '/admin/orders/7/edit');
    await act(async () => { fireEvent.click(view.getByText('Ship it')); });
    expect(sent).toEqual(['/admin/api/orders/7/actions/ship']);
    expect(reload).toHaveBeenCalled();
    expect(document.querySelector('[data-lk="notice"]')?.textContent).toContain('Shipped.');
  });

  it("draws the list with its rows and Larakit's table as Default", async () => {
    larakit({ components });
    await open(props({ list: 'orders/List' }));
    expect(view.getByText('1 orders')).toBeTruthy();
    expect(got).toMatchObject({ page: 'list', id: null, record: undefined });
    expect(document.querySelector('[data-test="list"]')?.textContent).toContain('ORD-7');
  });

  it("keeps Larakit's pages that the application doesn't draw", async () => {
    larakit({ components });
    await open(props({ edit: 'orders/Edit' }));
    expect(document.querySelector('[data-lk="own-page"]')).toBeNull();
    expect(view.getAllByText('ORD-7').length).toBeGreaterThan(0);
  });

  it('says which file is missing', async () => {
    await open(props({ edit: 'orders/Nope' }, editing), '/admin/orders/7/edit');
    expect(document.querySelector('[data-lk="missing-component"]')?.textContent).toContain('resources/js/larakit/components/orders/Nope.tsx');
  });
});

describe("RecordForm's only", () => {
  function Short(props: ResourcePageProps) {
    return <RecordForm resource={props.screen} layout="page" id={props.id} only={['number']} close={() => {}} record={props.record as never} />;
  }

  it('draws only those fields, and saves the others as they were', async () => {
    larakit({ components: { './larakit/components/orders/Short.tsx': { default: Short } } });
    const p = props({ edit: 'orders/Short' }, { mode: 'edit', record: { id: '7', version: 'v1', values: { number: 'ORD-7', note: 'keep me' }, cells: {}, can: { update: true, actions: [] } } } as never);
    p.screen.fields.push({ key: 'note', label: 'Note', type: 'text' } as never);
    p.screen.form!.items.push({ field: 'note' } as never);
    const sent: unknown[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body ?? '{}'))); return json(200, { id: '7', version: 'v2', values: { number: 'ORD-8', note: 'keep me' } }); }));
    await open(p, '/admin/orders/7/edit');
    const number = document.querySelector('[data-lk="own-page"] #f-number') as HTMLInputElement;
    expect(number.value).toBe('ORD-7');
    expect(document.querySelector('[data-lk="own-page"] #f-note')).toBeNull();
    fireEvent.change(number, { target: { value: 'ORD-8' } });
    await act(async () => { fireEvent.submit(number.closest('form')!); });
    expect(sent.at(-1)).toMatchObject({ number: 'ORD-8', note: 'keep me' });
  });
});
