// The visitor's choice of light or dark is kept by the server (POST {p}/mode, in the larakit_mode cookie), so a page
// drawn on the server is already in it and the browser takes over without a mismatch or a flash.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createInertiaApp } from '@inertiajs/react';
import type { IndexProps } from '@larakit/core';
import { panel, screen } from './fixtures';
import { ResourceIndex } from './pages';

let posted: unknown[] = [];

beforeEach(() => {
  posted = [];
  // The system is light.
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/admin/mode') posted.push(JSON.parse(String(init?.body)));
    return new Response('{}', { status: url === '/admin/mode' ? 204 : 200 });
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.lkMode;
});

function page(mode?: 'light' | 'dark'): IndexProps {
  return {
    path: '/admin', errors: {},
    larakit: { ...panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]), ...(mode ? { mode } : {}) },
    screen: screen({ name: 'orders', label: 'Orders', columns: [{ key: 'number', label: 'Number', type: 'text', sortable: false, searchable: false }] }),
    table: { data: [], total: 0, page: 1, lastPage: 1 },
    query: { filters: {} },
    modal: null,
  } as never;
}

const at = (mode?: 'light' | 'dark') => ({ component: 'larakit/Resource/Index', props: page(mode), url: '/admin/orders', version: '1', flash: {} });

async function open(mode?: 'light' | 'dark') {
  await act(async () => {
    await createInertiaApp({ page: at(mode) as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
  });
}

describe("the visitor's mode", () => {
  it('is drawn on the server, and the browser takes over that page without a mismatch', async () => {
    let html = '';
    await createInertiaApp({ page: at('dark') as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { html = renderToString(<App {...props} />); } });
    expect(html).toContain('data-lk-theme="dark"');
    const el = document.body.appendChild(document.createElement('div'));
    el.innerHTML = html;
    const mismatch = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      await createInertiaApp({ page: at('dark') as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { root = hydrateRoot(el, <App {...props} />, { onRecoverableError: mismatch }); } });
    });
    expect(mismatch).not.toHaveBeenCalled();
    // The server's choice, not the light system.
    expect(document.documentElement.dataset.lkMode).toBe('dark');
    act(() => root?.unmount());
    el.remove();
  });

  it('is sent to the server when the visitor switches it', async () => {
    localStorage.setItem('larakit:mode', 'light');
    await open('light');
    posted = [];
    const toggle = document.querySelector('button[data-lk="mode"]');
    expect(toggle).not.toBeNull();
    await act(async () => { fireEvent.click(toggle!); });
    expect(posted).toEqual([{ mode: 'dark' }]);
    expect(document.documentElement.dataset.lkMode).toBe('dark');
    expect(localStorage.getItem('larakit:mode')).toBeNull();
  });

  it('that only the browser kept goes to the server once', async () => {
    localStorage.setItem('larakit:mode', 'dark');
    await open();
    expect(posted).toEqual([{ mode: 'dark' }]);
    expect(document.documentElement.dataset.lkMode).toBe('dark');
    expect(localStorage.getItem('larakit:mode')).toBeNull();
  });

  it("is the server's when both kept one", async () => {
    localStorage.setItem('larakit:mode', 'light');
    await open('dark');
    expect(posted).toEqual([]);
    expect(document.documentElement.dataset.lkMode).toBe('dark');
    expect(localStorage.getItem('larakit:mode')).toBeNull();
  });
});
