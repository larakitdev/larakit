// @vitest-environment node
// With INERTIA_SSR=true the application's Node server imports @larakit/core and @larakit/react and draws the
// first page to HTML. There is no browser there: a module that touches one of these when it loads, or while it
// draws, breaks every page of the panel. Node has some of them (localStorage, navigator), so the test takes them
// away: `typeof window` still works, as it does on the server, but `window.x` throws.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { IndexProps } from '@larakit/core';
import { panel, screen } from './fixtures';

const browserOnly = ['window', 'document', 'localStorage', 'sessionStorage', 'matchMedia', 'navigator'] as const;
const kept = new Map<string, PropertyDescriptor>();

beforeAll(() => {
  for (const name of browserOnly) {
    const was = Object.getOwnPropertyDescriptor(globalThis, name);
    if (was) kept.set(name, was);
    delete (globalThis as Record<string, unknown>)[name];
  }
});

afterAll(() => {
  for (const [name, was] of kept) Object.defineProperty(globalThis, name, was);
});

const props: IndexProps = {
  path: '/admin',
  errors: {},
  larakit: panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]),
  screen: screen({
    name: 'orders', label: 'Orders', canCreate: true, actions: [],
    columns: [{ key: 'number', label: 'Number', type: 'text', sortable: true, searchable: true }],
    fields: [
      { key: 'number', label: 'Number', type: 'text' },
      { key: 'items', label: 'Items', type: 'repeater', look: { fields: [{ key: 'sku', label: 'SKU', type: 'text' }] } },
      { key: 'receipt', label: 'Receipt', type: 'file', file: { maxSize: 1024, image: true } },
    ],
    form: { items: [{ field: 'number' }, { field: 'items' }, { field: 'receipt' }] },
  }),
  table: { data: [{ id: '7', cells: { number: 'ORD-7' }, can: { update: true, actions: [] } }], total: 1, page: 1, lastPage: 1 },
  query: { filters: {} },
  modal: { mode: 'edit', record: { id: '7', version: 'v1', values: { number: 'ORD-7', items: [{ sku: 'A-1' }], receipt: 'orders/r.png' }, cells: {}, can: { update: true, actions: [] } } },
};

describe('on the server', () => {
  it('imports both packages without a browser', async () => {
    const core = await import('@larakit/core');
    const react = await import('./index');
    const pages = await import('./pages');
    expect(typeof core.formBody).toBe('function');
    expect(typeof react.ResourceIndex).toBe('function');
    expect(pages.ResourceIndex).toBe(react.ResourceIndex);
    for (const name of browserOnly) expect(typeof (globalThis as Record<string, unknown>)[name]).toBe('undefined');
  });

  it('draws a list page with its form to HTML, as the SSR server does', async () => {
    const { renderToString } = await import('react-dom/server');
    const { createInertiaApp } = await import('@inertiajs/react');
    const { ResourceIndex } = await import('./pages');
    const page = { component: 'larakit/Resource/Index', props: { ...props, errors: {} }, url: '/admin/orders/7/edit', version: '1', flash: {} };
    // What the app's resources/js/ssr.tsx does, with the page the server sends.
    const { body: html } = await createInertiaApp({
      page: page as never,
      render: renderToString,
      resolve: () => ResourceIndex as never,
      setup: ({ App, props }) => <App {...props} />,
    });
    expect(html).toContain('ORD-7');
    expect(html).toContain('data-lk="repeater-item"');
    expect(html).toContain('value="A-1"');
    expect(html).toContain('/admin/api/orders/files/receipt?path=orders%2Fr.png&amp;record=7');
  });

  // theme.css draws a page in the mode on the root element until the scripts set data-lk-mode on <html>.
  const html = async (component: string, page: object, flash: object = {}) => {
    const { renderToString } = await import('react-dom/server');
    const { createInertiaApp } = await import('@inertiajs/react');
    const pages = await import('./pages');
    const own = component === 'larakit/Auth/Login' ? pages.Login : pages.ResourceIndex;
    const { body } = await createInertiaApp({
      page: { component, props: { errors: {}, ...page }, url: '/admin/orders', version: '1', flash } as never,
      render: renderToString,
      resolve: () => own as never,
      setup: ({ App, props }) => <App {...props} />,
    });
    return body;
  };
  const drawn = async (component: string, page: object) => (await html(component, page)).match(/class="larakit"[^>]*/)?.[0] ?? '';

  it("draws the panel in the visitor's mode", async () => {
    expect(await drawn('larakit/Resource/Index', { ...props, larakit: { ...props.larakit, mode: 'dark' } })).toContain('data-lk-theme="dark"');
  });

  it("draws the panel in the theme's own mode, whatever the visitor chose", async () => {
    const larakit = { ...props.larakit, mode: 'dark', theme: { ...props.larakit.theme, mode: 'light' } };
    expect(await drawn('larakit/Resource/Index', { ...props, larakit })).toContain('data-lk-theme="light"');
  });

  it('leaves the mode to the system when nobody chose one', async () => {
    expect(await drawn('larakit/Resource/Index', props)).not.toContain('data-lk-theme');
  });

  it("draws the sign-in page in the visitor's mode", async () => {
    const auth = { name: 'Shop', theme: props.larakit.theme, login: '/admin/login', home: '/admin', reset: true, mode: 'dark' };
    expect(await drawn('larakit/Auth/Login', { auth })).toContain('data-lk-theme="dark"');
  });

  it('draws the flashed message and the render hooks of the sign-in page', async () => {
    const auth = { name: 'Shop', theme: props.larakit.theme, login: '/admin/login', home: '/admin', reset: true,
      hooks: { 'auth.login.after': [{ type: 'button', label: 'Sign in with Example', href: '/auth/example/redirect' }] } };
    const page = await html('larakit/Auth/Login', { auth }, { larakit: { type: 'danger', message: 'Only people of Example may sign in.' } });
    // The page's props are in the HTML too, as JSON: the closing tags tell what is drawn.
    expect(page).toContain('Only people of Example may sign in.</p>');
    expect(page).toContain('Sign in with Example</span>');
  });

  // #58: theme.css follows the preset on the root element, and the theme's own tokens are its inline style, until the
  // scripts set both on <html>.
  const themed = (theme: object, mode?: 'light' | 'dark') =>
    drawn('larakit/Resource/Index', { ...props, larakit: { ...props.larakit, ...(mode ? { mode } : {}), theme: { ...props.larakit.theme, ...theme } } });

  it("draws the panel in the theme's preset", async () => {
    expect(await themed({ preset: 'petrol' })).toContain('data-lk-preset="petrol"');
  });

  it("draws the panel in the theme's own tokens for the visitor's mode", async () => {
    const root = await themed({ tokens: { radius: '1rem' }, light: { primary: '#0f766e' }, dark: { primary: '#a78bfa', bg: '#0b0a1a' } }, 'dark');
    expect(root).toContain('--lk-primary:#a78bfa');
    expect(root).toContain('--lk-bg:#0b0a1a');
    expect(root).toContain('--lk-radius:1rem');
    // What follows a new primary color: black reads better on this violet, and charts and focus rings take it.
    expect(root).toContain('--lk-on-primary:#000');
    expect(root).toContain('--lk-chart:#a78bfa');
    expect(root).toContain('--lk-ring:color-mix(in srgb, #a78bfa 55%, transparent)');
    expect(root).not.toContain('#0f766e');
  });

  it("draws the sign-in page in the theme's preset and own tokens", async () => {
    const theme = { ...props.larakit.theme, preset: 'cobalt', tokens: { primary: '#123456' } };
    const root = await drawn('larakit/Auth/Login', { auth: { name: 'Shop', theme, login: '/admin/login', home: '/admin', reset: true } });
    expect(root).toContain('data-lk-preset="cobalt"');
    expect(root).toContain('--lk-primary:#123456');
    expect(root).toContain('--lk-on-primary:#fff');
  });

  it('carries no style for a theme without tokens of its own', async () => {
    expect(await themed({ preset: 'petrol' })).not.toContain('style=');
  });

  it("draws the application's components that load later, from the first page on", async () => {
    const { renderToString } = await import('react-dom/server');
    const { larakit, larakitReady, Part } = await import('./index');
    let loads = 0;
    const later = async () => { loads++; await new Promise((done) => setTimeout(done, 5)); return { default: () => <b>own badge</b> }; };
    // As app.tsx gives them, with import.meta.glob and no `eager`: the server starts loading them at once.
    larakit({ components: { './larakit/components/own/badge.tsx': later } });
    expect(loads).toBe(1);
    await larakitReady();
    const html = renderToString(<Part name="own/badge" partKey="badge" props={{}} Default={() => <i>larakit badge</i>} />);
    expect(html).toContain('<b>own badge</b>');
    expect(html).not.toContain('larakit badge');
  });
});
