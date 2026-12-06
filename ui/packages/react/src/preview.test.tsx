// The role preview is kept in the server's session (POST/DELETE {p}/preview, LA-312): the bar comes from the page's
// own props, so a page drawn on the server already has it and the browser takes over without a mismatch. The kit
// never names the role in a header.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createInertiaApp } from '@inertiajs/react';
import type { IndexProps } from '@larakit/core';
import { panel, screen } from './fixtures';
import { ResourceIndex } from './pages';
import { setPanelPath, setPreviewRole } from './kit/api';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function page(preview?: { role: string; label: string }): IndexProps {
  return {
    path: '/admin', errors: {},
    larakit: { ...panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]), ...(preview ? { preview } : {}) },
    screen: screen({ name: 'orders', label: 'Orders', columns: [{ key: 'number', label: 'Number', type: 'text', sortable: false, searchable: false }] }),
    table: { data: [], total: 0, page: 1, lastPage: 1 },
    query: { filters: {} },
    modal: null,
  } as never;
}

const at = (preview?: { role: string; label: string }) => ({ component: 'larakit/Resource/Index', props: page(preview), url: '/admin/orders', version: '1', flash: {} });
const manager = { role: 'manager', label: 'Manager' };

describe('the role preview', () => {
  it('draws the bar on the server, and the browser takes over that page without a mismatch', async () => {
    let html = '';
    await createInertiaApp({ page: at(manager) as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { html = renderToString(<App {...props} />); } });
    expect(html).toContain('data-lk="preview-bar"');
    expect(html).toContain('roles.previewing');
    const el = document.body.appendChild(document.createElement('div'));
    el.innerHTML = html;
    const mismatch = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      await createInertiaApp({ page: at(manager) as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { root = hydrateRoot(el, <App {...props} />, { onRecoverableError: mismatch }); } });
    });
    expect(mismatch).not.toHaveBeenCalled();
    expect(el.querySelector('[data-lk="preview-bar"]')).not.toBeNull();
    act(() => root?.unmount());
    el.remove();
  });

  it('has no bar when the server says nothing is previewed', async () => {
    let html = '';
    await createInertiaApp({ page: at() as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { html = renderToString(<App {...props} />); } });
    expect(html).not.toContain('data-lk="preview-bar"');
  });

  it('ends the preview in the session, and never sends the role in a header', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return new Response(String(url).endsWith('/preview') ? null : '{}', { status: String(url).endsWith('/preview') ? 204 : 200, headers: { 'content-type': 'application/json' } });
    }));
    await act(async () => {
      await createInertiaApp({ page: at(manager) as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
    });
    await act(async () => { fireEvent.click(document.querySelector('[data-lk="end-preview"]')!); });
    const ended = calls.find((c) => c.url === '/admin/preview');
    expect(ended?.init?.method).toBe('DELETE');
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(new Headers(c.init?.headers).has('X-Larakit-As')).toBe(false);
  });

  it('says why when the server refuses the role, and changes nothing', async () => {
    setPanelPath('/admin');
    const fetched = vi.fn(async () => new Response(JSON.stringify({ message: 'Forbidden.' }), { status: 403, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetched);
    await expect(setPreviewRole('admin')).rejects.toMatchObject({ status: 403, message: 'Forbidden.' });
    const [url, init] = fetched.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/admin/preview');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).has('X-Larakit-As')).toBe(false);
  });
});
