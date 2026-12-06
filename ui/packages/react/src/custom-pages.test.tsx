// A page of the panel that the application's own component draws (Go Page.Component, Rust Page::component), like a
// Filament page and its view: Larakit draws the menu, the heading and the page's buttons; the component gets the
// page's data, which comes with the page so the server draws it too, and run(), which runs one of the page's actions
// or calls on the server, shows its message as Larakit's toast and loads the data again.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen as view } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createInertiaApp, router } from '@inertiajs/react';
import type { PanelPageProps } from '@larakit/core';
import { larakit } from './components';
import { panel } from './fixtures';
import { definePlugin, type ComponentWidgetProps, type PageProps, type RunResult } from './plugins';
import { Dashboard, Page } from './pages';

afterEach(() => { cleanup(); larakit({}); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'; });

let answered: RunResult | undefined;

function Greeting({ data, run, reload, href }: PageProps<{ message: string }>) {
  return (
    <div data-test="greeting">
      <p>{data.message}</p>
      <a href={href()}>Here</a>
      <button type="button" onClick={async () => { answered = await run('greet', { text: 'Ada' }); }}>Greet</button>
      <button type="button" onClick={reload}>Reload</button>
    </div>
  );
}

const components = { './larakit/components/pages/Greeting.tsx': { default: Greeting } };

function greetingPage(more: Record<string, unknown> = {}): { component: string; props: PanelPageProps; url: string; version: string; flash: object } {
  return {
    component: 'larakit/Page', url: '/admin/greeting', version: '1', flash: {},
    props: {
      path: '/admin', errors: {}, larakit: panel('Shop', [{ name: 'greeting', label: 'Greeting', icon: 'file', group: '', href: '/admin/greeting' }]),
      page: { name: 'greeting', label: 'Greeting', icon: 'file', group: '', description: 'Says hello.', component: 'pages/Greeting', widgets: [],
        actions: [{ name: 'wave', label: 'Wave', icon: '', confirm: '', danger: false }], ...more },
      at: 'greeting', data: { message: 'Hello from the server' },
    } as PanelPageProps,
  };
}

async function open(page = greetingPage()) {
  await act(async () => {
    await createInertiaApp({ page: page as never, resolve: () => Page as never, setup: ({ App, props }) => { render(<App {...props} />); } });
  });
}

const json = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe("a page that the application's component draws", () => {
  it('is drawn on the server with its heading, buttons and data, and the browser takes it over without a mismatch', async () => {
    larakit({ components });
    const at = greetingPage();
    let html = '';
    await createInertiaApp({ page: at as never, resolve: () => Page as never, setup: ({ App, props }) => { html = renderToString(<App {...props} />); } });
    expect(html).toContain('Hello from the server');
    expect(html).toContain('Says hello.');
    expect(html).toContain('data-lk="header-wave"');
    expect(html).toContain('href="/admin/greeting"');
    const el = document.body.appendChild(document.createElement('div'));
    el.innerHTML = html;
    const mismatch = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      await createInertiaApp({ page: at as never, resolve: () => Page as never, setup: ({ App, props }) => { root = hydrateRoot(el, <App {...props} />, { onRecoverableError: mismatch }); } });
    });
    expect(mismatch).not.toHaveBeenCalled();
    expect(el.querySelector('[data-test="greeting"]')).not.toBeNull();
    act(() => root?.unmount());
    el.remove();
  });

  it("runs a call with its payload and the CSRF token, says the message and loads the data again", async () => {
    larakit({ components });
    document.cookie = 'XSRF-TOKEN=tok%3D1';
    const sent: { url: string; init: RequestInit }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => { sent.push({ url: String(url), init }); return json(200, { message: 'Hello, Ada.' }); }));
    const reload = vi.spyOn(router, 'reload').mockImplementation(() => {});
    await open();
    await act(async () => { fireEvent.click(view.getByText('Greet')); });
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe('/admin/api/greeting/actions/greet');
    expect(sent[0].init.method).toBe('POST');
    expect(JSON.parse(String(sent[0].init.body))).toEqual({ text: 'Ada' });
    expect((sent[0].init.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('tok=1');
    expect(answered).toEqual({ ok: true, message: 'Hello, Ada.' });
    expect(reload).toHaveBeenCalledWith({ only: ['data'] });
    expect(document.querySelector('[data-lk="notice"]')?.textContent).toContain('Hello, Ada.');
  });

  it('says why a call did not run, gives its errors and keeps the data', async () => {
    larakit({ components });
    vi.stubGlobal('fetch', vi.fn(async () => json(403, { message: 'This is a preview; nothing is saved.' })));
    const reload = vi.spyOn(router, 'reload').mockImplementation(() => {});
    await open();
    await act(async () => { fireEvent.click(view.getByText('Greet')); });
    expect(answered).toEqual({ ok: false, status: 403, message: 'This is a preview; nothing is saved.', errors: {} });
    expect(reload).not.toHaveBeenCalled();
    expect(document.querySelector('[data-lk="notice"][data-bad]')?.textContent).toContain('This is a preview; nothing is saved.');

    vi.stubGlobal('fetch', vi.fn(async () => json(422, { message: 'The text field is required.', errors: { text: ['The text field is required.'] } })));
    await act(async () => { fireEvent.click(view.getByText('Greet')); });
    expect(answered).toMatchObject({ ok: false, status: 422, errors: { text: ['The text field is required.'] } });
  });

  it("runs a button of the heading at the page's address and loads the data again", async () => {
    larakit({ components });
    const sent: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { sent.push(String(url)); return json(200, { message: 'Waved.' }); }));
    const reload = vi.spyOn(router, 'reload').mockImplementation(() => {});
    await open();
    await act(async () => { fireEvent.click(document.querySelector('[data-lk="header-wave"]')!); });
    expect(sent).toEqual(['/admin/api/greeting/actions/wave']);
    expect(reload).toHaveBeenCalledWith({ only: ['data'] });
  });

  it("reloads only the data", async () => {
    larakit({ components });
    const reload = vi.spyOn(router, 'reload').mockImplementation(() => {});
    await open();
    fireEvent.click(view.getByText('Reload'));
    expect(reload).toHaveBeenCalledWith({ only: ['data'] });
  });

  it('says which file is missing when the application has no such component', async () => {
    await open(greetingPage({ component: 'pages/Nope' }));
    expect(document.querySelector('[data-lk="missing-component"]')?.textContent).toContain('resources/js/larakit/components/pages/Nope.tsx');
  });
});

describe("a plugin's page", () => {
  it("runs its calls at {p}/api/{plugin}/{page}/actions/{name}", async () => {
    let run: PageProps['run'] | undefined;
    larakit({ plugins: [definePlugin({ id: 'stars', pages: { ratings: (props: PageProps) => { run = props.run; return <p>Ratings</p>; } } })] });
    const sent: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { sent.push(String(url)); return json(200, { message: 'Thank you' }); }));
    vi.spyOn(router, 'reload').mockImplementation(() => {});
    const page = greetingPage();
    page.url = '/admin/stars/ratings';
    page.props = { ...page.props, larakit: { ...page.props.larakit, plugins: [{ id: 'stars', name: 'Stars', version: '1', ui: true, replaces: [], bars: [], hooks: [] }] },
      page: { type: 'stars/ratings', label: 'Ratings', icon: 'star', group: '', actions: [] }, at: 'plugins/stars/ratings', rest: '' } as PanelPageProps;
    await open(page);
    await act(async () => { await expect(run!('thank')).resolves.toEqual({ ok: true, message: 'Thank you' }); });
    expect(sent).toEqual(['/admin/api/stars/ratings/actions/thank']);
  });
});

describe("a widget that the application's component draws", () => {
  it('gets its data and reload, in Larakit\'s card with its title', async () => {
    let reloadWidget: (() => void) | undefined;
    function Visits({ data, reload }: ComponentWidgetProps<{ today: number }>) {
      reloadWidget = reload;
      return <p data-test="visits">{data.today} today</p>;
    }
    larakit({ components: { './larakit/components/widgets/Visits.tsx': { default: Visits } } });
    let n = 12;
    const sent: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { sent.push(String(url)); return json(200, { today: n++ }); }));
    const page = {
      component: 'larakit/Dashboard', url: '/admin', version: '1', flash: {},
      props: { path: '/admin', errors: {}, larakit: panel('Shop', []),
        dashboard: [{ name: 'visits', label: 'Visits', type: 'component', component: 'widgets/Visits', wide: true, poll: 0, screen: '', links: [] }] },
    };
    await act(async () => {
      await createInertiaApp({ page: page as never, resolve: () => Dashboard as never, setup: ({ App, props }) => { render(<App {...props} />); } });
    });
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(document.querySelector('[data-lk="widget"][data-type="component"] [data-lk="title"]')?.textContent).toBe('Visits');
    expect(document.querySelector('[data-test="visits"]')?.textContent).toBe('12 today');
    await act(async () => { reloadWidget!(); await new Promise((r) => setTimeout(r, 0)); });
    expect(document.querySelector('[data-test="visits"]')?.textContent).toBe('13 today');
    expect(sent[0]).toMatch(/\/admin\/api\/dashboard\/visits/);
  });
});
