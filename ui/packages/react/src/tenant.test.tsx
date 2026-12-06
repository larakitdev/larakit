// The tenant is kept in the server's session (POST {p}/tenant, LA-320): the switcher shows the tenant the server
// says the page is for, so a page drawn on the server and the browser agree, and choosing one asks the server first.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createInertiaApp, router } from '@inertiajs/react';
import type { IndexProps } from '@larakit/core';
import { larakit } from './components';
import { panel, screen } from './fixtures';
import { ResourceIndex } from './pages';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

function page(active: string, parts: Record<string, string> = {}): IndexProps {
  return {
    path: '/admin', errors: {},
    larakit: { ...panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]),
      parts, tenancy: { enabled: true, tenants: [{ id: 'a', name: 'Acme' }, { id: 'b', name: 'Beta' }], active } },
    screen: screen({ name: 'orders', label: 'Orders', columns: [{ key: 'number', label: 'Number', type: 'text', sortable: false, searchable: false }] }),
    table: { data: [], total: 0, page: 1, lastPage: 1 },
    query: { filters: {} },
    modal: null,
  } as never;
}

const at = (active: string, parts?: Record<string, string>) => ({ component: 'larakit/Resource/Index', props: page(active, parts), url: '/admin/orders', version: '1', flash: {} });

describe('the tenant switcher', () => {
  it('draws the tenant the server chose, and the browser takes over that page without a mismatch', async () => {
    // An old choice kept in the browser does not win over the session's.
    localStorage.setItem('larakit:/admin:tenant', 'a');
    let html = '';
    await createInertiaApp({ page: at('b') as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { html = renderToString(<App {...props} />); } });
    expect(html).toMatch(/data-lk="tenant-name"[^>]*>Beta</);
    const el = document.body.appendChild(document.createElement('div'));
    el.innerHTML = html;
    const mismatch = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      await createInertiaApp({ page: at('b') as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { root = hydrateRoot(el, <App {...props} />, { onRecoverableError: mismatch }); } });
    });
    expect(mismatch).not.toHaveBeenCalled();
    expect(el.querySelector('[data-lk="tenant-name"]')?.textContent).toBe('Beta');
    act(() => root?.unmount());
    el.remove();
  });

  it('asks the server to keep the choice, and sends no tenant header', async () => {
    const visit = vi.spyOn(router, 'visit').mockImplementation(() => {});
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return new Response(JSON.stringify(String(url).endsWith('/tenant') ? { tenant: 'a' } : {}), { status: 200, headers: { 'content-type': 'application/json' } });
    }));
    await act(async () => {
      await createInertiaApp({ page: at('b') as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
    });
    fireEvent.click(document.querySelector('[data-lk="tenant-trigger"]')!);
    await act(async () => { fireEvent.click(document.querySelector('[data-tenant-id="a"]')!); });
    const chose = calls.find((c) => c.url === '/admin/tenant');
    expect(chose?.init?.method).toBe('POST');
    expect(chose?.init?.body).toBe(JSON.stringify({ tenant: 'a' }));
    expect(document.querySelector('[data-lk="tenant-name"]')?.textContent).toBe('Acme');
    for (const c of calls) expect(new Headers(c.init?.headers).has('X-Larakit-Tenant')).toBe(false);
    // Then the page is visited again from scratch, so its widgets and records are the new tenant's.
    expect(visit).toHaveBeenCalledWith('/admin/orders', expect.objectContaining({ preserveState: false }));
    visit.mockRestore();
  });

  it('goes back to the server\'s tenant when the server refuses the choice', async () => {
    const visit = vi.spyOn(router, 'visit').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(JSON.stringify(String(url).endsWith('/tenant') ? { message: 'You do not have access to this tenant.' } : {}), { status: String(url).endsWith('/tenant') ? 403 : 200, headers: { 'content-type': 'application/json' } })));
    await act(async () => {
      await createInertiaApp({ page: at('b') as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
    });
    fireEvent.click(document.querySelector('[data-lk="tenant-trigger"]')!);
    await act(async () => { fireEvent.click(document.querySelector('[data-tenant-id="a"]')!); });
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(document.querySelector('[data-lk="tenant-name"]')?.textContent).toBe('Beta');
    expect(visit).not.toHaveBeenCalled();
    visit.mockRestore();
  });

  it('stays when the application draws its own menu', async () => {
    larakit({ components: { './larakit/components/OwnNav.tsx': { default: () => <nav data-own-nav="" /> } } });
    await act(async () => {
      await createInertiaApp({ page: at('b', { nav: 'OwnNav' }) as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
    });
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(document.querySelector('[data-own-nav]')).not.toBeNull();
    expect(document.querySelector('[data-lk="tenant-name"]')?.textContent).toBe('Beta');
  });
});
