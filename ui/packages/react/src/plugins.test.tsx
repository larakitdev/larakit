// Plugins 2 (LA-322): a plugin's npm package draws its page, columns, fields, widgets, bars, hooks and the parts it
// replaces, after the application passes it to larakit({ plugins }) in app.tsx. The server lists the panel's plugins
// in the larakit prop; a plugin the panel doesn't have draws nothing, and the order of larakit({ plugins }) says
// which one draws a part that several replace.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createInertiaApp } from '@inertiajs/react';
import type { Panel, PanelPageProps, PanelPlugin } from '@larakit/core';
import { larakit, type EmptyProps } from './components';
import { panel, screen } from './fixtures';
import { definePlugin, pluginApi, type PluginPageProps } from './plugins';
import { Page, ResourceIndex } from './pages';

afterEach(() => { cleanup(); larakit({}); vi.unstubAllGlobals(); });

const listed = (id: string, more: Partial<PanelPlugin> = {}): PanelPlugin =>
  ({ id, name: id[0].toUpperCase() + id.slice(1), version: '1.0.0', npm: '@acme/' + id, replaces: [], bars: [], hooks: [], ...more });

function Ratings({ data, path, href }: PluginPageProps) {
  return <div data-test="ratings">{String(data.average)} of {String(data.max)} at [{path}] <a href={href('about')}>About</a></div>;
}

const stars = definePlugin({ id: 'stars', pages: { ratings: Ratings } });

function pluginPage(plugins: PanelPlugin[], rest = ''): { component: string; props: PanelPageProps; url: string; version: string; flash: object } {
  return {
    component: 'larakit/Page', url: '/admin/stars/ratings' + (rest ? '/' + rest : ''), version: '1', flash: {},
    props: {
      path: '/admin', errors: {}, larakit: { ...panel('Shop', [{ name: 'stars/ratings', label: 'Ratings', icon: 'star', group: '', href: '/admin/stars/ratings' }]), plugins },
      page: { type: 'stars/ratings', label: 'Ratings', icon: 'star', group: '' }, at: 'plugins/stars/ratings', data: { average: 3.5, max: 5 }, rest,
    } as PanelPageProps,
  };
}

describe("a plugin's page", () => {
  it('is drawn on the server with its data, and the browser takes it over without a mismatch', async () => {
    larakit({ plugins: [stars] });
    const at = pluginPage([listed('stars', { npm: '@larakit/plugin-stars' })], '42');
    let html = '';
    await createInertiaApp({ page: at as never, resolve: () => Page as never, setup: ({ App, props }) => { html = renderToString(<App {...props} />); } });
    expect(html).toContain('3.5<!-- --> of <!-- -->5<!-- --> at [<!-- -->42<!-- -->]');
    expect(html).toContain('href="/admin/stars/ratings/about"');
    const el = document.body.appendChild(document.createElement('div'));
    el.innerHTML = html;
    const mismatch = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      await createInertiaApp({ page: at as never, resolve: () => Page as never, setup: ({ App, props }) => { root = hydrateRoot(el, <App {...props} />, { onRecoverableError: mismatch }); } });
    });
    expect(mismatch).not.toHaveBeenCalled();
    expect(el.querySelector('[data-test="ratings"]')).not.toBeNull();
    act(() => root?.unmount());
    el.remove();
  });

  it('says which npm package is missing when app.tsx does not pass it', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    await act(async () => {
      await createInertiaApp({ page: pluginPage([listed('stars', { npm: '@larakit/plugin-stars' })]) as never, resolve: () => Page as never, setup: ({ App, props }) => { render(<App {...props} />); } });
    });
    expect(document.querySelector('[data-lk="missing-plugin"]')?.textContent).toContain('@larakit/plugin-stars');
    expect(said.mock.calls.flat().join(' ')).toContain('larakit({ plugins }) in app.tsx');
    said.mockRestore();
  });

  it("asks only the plugin's own routes", async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { asked.push(String(url)); return new Response('{"name":"Stars"}', { status: 200, headers: { 'content-type': 'application/json' } }); }));
    await expect(pluginApi('stars')('/about')).resolves.toEqual({ name: 'Stars' });
    await expect(pluginApi('stars')('/../../posts')).rejects.toThrow('stays below the plugin');
    expect(asked).toEqual([expect.stringMatching(/\/api\/plugins\/stars\/about$/)]);
  });
});

function listPage(larakitProp: Panel) {
  return {
    component: 'larakit/Resource/Index', url: '/admin/orders', version: '1', flash: {},
    props: {
      path: '/admin', errors: {}, larakit: larakitProp,
      screen: screen({ name: 'orders', label: 'Orders', columns: [
        { key: 'number', label: 'Number', type: 'text', sortable: false, searchable: false },
        { key: 'rating', label: 'Rating', type: 'stars/stars', sortable: false, searchable: false, props: { max: 3 } },
      ] }),
      table: { data: [{ id: '1', cells: { number: 'ORD-1', rating: 2 }, can: { update: false, actions: [] } }], total: 1, page: 1, lastPage: 1 },
      query: { filters: {} }, modal: null,
    },
  };
}

async function draw(larakitProp: Panel, rows = true) {
  const at = listPage(larakitProp);
  if (!rows) at.props.table = { data: [], total: 0, page: 1, lastPage: 1 };
  await act(async () => {
    await createInertiaApp({ page: at as never, resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); } });
  });
}

const menu = [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }];

describe("a plugin's components", () => {
  it("draw its column, its bar and its hook in a panel that has the plugin", async () => {
    larakit({ plugins: [definePlugin({
      id: 'stars',
      columns: { stars: ({ value, props }) => <span data-test="stars">{'★'.repeat(Number(value))} / {String(props.max)}</span> },
      bars: { ratings: ({ place }) => <a data-test="bar" href="/admin/stars/ratings">{place}</a>, unlisted: () => <b data-test="unlisted" /> },
      hooks: { 'table.before': () => <p data-test="hook">hooked</p> },
    })] });
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    await draw({ ...panel('Shop', menu), plugins: [listed('stars', { bars: ['ratings'], hooks: ['table.before'] })] });
    expect(document.querySelector('[data-test="stars"]')?.textContent).toBe('★★ / 3');
    expect(document.querySelector('[data-test="bar"]')?.textContent).toBe('topbar');
    expect(document.querySelector('[data-test="hook"]')).not.toBeNull();
    expect(document.querySelector('[data-test="unlisted"]')).toBeNull();
    expect(said.mock.calls.flat().join(' ')).toContain('does not list "unlisted" in bars');
    said.mockRestore();
  });

  it("draw nothing in a panel that doesn't have the plugin", async () => {
    larakit({ plugins: [definePlugin({ id: 'stars', bars: { ratings: () => <a data-test="bar" /> }, hooks: { 'table.before': () => <p data-test="hook" /> } })] });
    await draw({ ...panel('Shop', menu), plugins: [] });
    expect(document.querySelector('[data-test="bar"]')).toBeNull();
    expect(document.querySelector('[data-test="hook"]')).toBeNull();
  });
});

/** A part that names who drew it, around what its Default draws. */
const marked = (who: string) => function Marked(props: EmptyProps) {
  return <span data-by={who}><props.Default {...props} /></span>;
};
const order = () => [...document.querySelectorAll('[data-by]')].map((e) => e.getAttribute('data-by'));

describe('a part that several replace', () => {
  it('is drawn by the later plugin, then the application, then the server, each around the one under it', async () => {
    larakit({
      components: { './larakit/components/ServerEmpty.tsx': { default: marked('server') } },
      parts: { empty: marked('app') },
      plugins: [definePlugin({ id: 'a', parts: { empty: marked('a') } }), definePlugin({ id: 'b', parts: { empty: marked('b') } })],
    });
    await draw({ ...panel('Shop', menu), parts: { empty: 'ServerEmpty' }, plugins: [listed('b', { replaces: ['empty'] }), listed('a', { replaces: ['empty'] })] }, false);
    // The order of larakit({ plugins }) counts, not the server's.
    expect(order()).toEqual(['server', 'app', 'b', 'a']);
    expect(document.querySelector('[data-by="a"]')?.textContent).not.toBe('');
  });

  it("leaves out a plugin that doesn't list the part, and one that breaks", async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    larakit({ plugins: [
      definePlugin({ id: 'a', parts: { empty: marked('a') } }),
      definePlugin({ id: 'b', parts: { empty: () => { throw new Error('broken'); } } }),
      definePlugin({ id: 'c', parts: { empty: marked('c') } }),
    ] });
    await draw({ ...panel('Shop', menu), plugins: [listed('a', { replaces: ['empty'] }), listed('b', { replaces: ['empty'] }), listed('c')] }, false);
    expect(order()).toEqual(['a']);
    expect(said.mock.calls.flat().join(' ')).toContain('does not list "empty" in replaces');
    said.mockRestore();
  });
});
