// What a failure that doesn't change the page tells the visitor (LA-313): a request of the kit that fails on the
// server is a toast with the server's failure, and a 419 that a new token doesn't cure is a session that ended, for
// the kit's JSON requests and for Inertia visits alike. The panel's own 403, 404 and 500 are pages (larakit/Error).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen as view } from '@testing-library/react';
import { createInertiaApp, router } from '@inertiajs/react';
import type { IndexProps } from '@larakit/core';
import { panel, screen } from './fixtures';
import { ResourceIndex } from './pages';
import { ApiError, api, setPanelPath } from './kit/api';
import { setI18n } from './kit/i18n';
import { FormAlerts } from './kit/form-shared';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const messages = { 'page.serverError': 'The server failed.', 'page.sessionExpired': 'Your session ended.', 'page.signedOut': 'Sign in again.', 'page.offline': 'No connection.' };
const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe("the kit's JSON requests", () => {
  it('ask for a new token once on a 419, then say the session ended', async () => {
    setI18n('en', 'ltr', messages);
    setPanelPath('/admin');
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { urls.push(String(url)); return json(String(url).endsWith('/api/panel') ? 200 : 419, { message: 'CSRF token mismatch.' }); }));
    const failed = await api('/orders/1/actions/ship', 'POST', {}).catch((e) => e);
    expect(urls).toEqual(['/admin/api/orders/1/actions/ship', '/admin/api/panel', '/admin/api/orders/1/actions/ship']);
    expect(failed).toBeInstanceOf(ApiError);
    expect(failed).toMatchObject({ status: 419, message: 'Your session ended.' });
  });

  it("know Laravel 0.3's stale token, a 403 with X-CSRF-Error, from a refusal", async () => {
    setI18n('en', 'ltr', messages);
    setPanelPath('/admin');
    const urls: string[] = [];
    const stale = () => new Response('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-csrf-error': 'token-mismatch' } });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { urls.push(String(url)); return String(url).endsWith('/api/panel') ? json(200) : stale(); }));
    const failed = await api('/orders/1/actions/ship', 'POST', {}).catch((e) => e);
    expect(urls).toEqual(['/admin/api/orders/1/actions/ship', '/admin/api/panel', '/admin/api/orders/1/actions/ship']);
    expect(failed).toMatchObject({ status: 419, message: 'Your session ended.' });

    urls.length = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { urls.push(String(url)); return json(403, { message: 'This action is unauthorized.' }); }));
    await expect(api('/orders/1/actions/ship', 'POST', {})).rejects.toMatchObject({ status: 403, message: 'This action is unauthorized.' });
    expect(urls).toEqual(['/admin/api/orders/1/actions/ship']);
  });

  it('say there is no connection, not the words of the browser, and leave a stopped request alone', async () => {
    setI18n('en', 'ltr', messages);
    setPanelPath('/admin');
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(api('/orders/1', 'PUT', {})).rejects.toMatchObject({ message: 'No connection.' });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new DOMException('stopped', 'AbortError'); }));
    await expect(api('/orders')).rejects.toMatchObject({ name: 'AbortError' });
  });

  it("say the server failed on a 5xx, with the failure's words only in debug mode", async () => {
    setI18n('en', 'ltr', messages);
    setPanelPath('/admin');
    vi.stubGlobal('fetch', vi.fn(async () => json(500, { message: 'Server Error' })));
    await expect(api('/orders/1/actions/ship', 'POST', {})).rejects.toMatchObject({ status: 500, message: 'The server failed.' });
    vi.stubGlobal('fetch', vi.fn(async () => json(500, { message: 'the note failed', error: '*errors.errorString' })));
    await expect(api('/orders/1/actions/ship', 'POST', {})).rejects.toMatchObject({ message: 'The server failed. (the note failed)' });
    vi.stubGlobal('fetch', vi.fn(async () => json(401, { message: 'Unauthenticated.' })));
    await expect(api('/orders')).rejects.toMatchObject({ status: 401, message: 'Sign in again.' });
  });
});

describe('a save that failed', () => {
  const form = (problem: string, errors: Record<string, string[]>) => <form>
    <FormAlerts problem={problem} login="" errors={errors} hiddenErrorKeys={[]} />
    <input aria-label="Name" />
    <div aria-invalid={!!errors.notes || undefined}><div role="textbox" aria-label="Notes" tabIndex={0} aria-invalid={!!errors.notes || undefined} /></div>
    <button>Save</button>
  </form>;
  const settle = () => act(() => new Promise<void>((done) => { setTimeout(done, 5); }));

  it('moves to the first field with an error, each time', async () => {
    const { rerender } = render(form('', {}));
    await settle();
    expect(document.activeElement).toBe(document.body);
    rerender(form('', { notes: ['Too long.'] }));
    await settle();
    expect(document.activeElement).toBe(view.getByRole('textbox', { name: 'Notes' }));
    view.getByRole('button').focus();
    rerender(form('', { notes: ['Too long.'] }));
    await settle();
    expect(document.activeElement).toBe(view.getByRole('textbox', { name: 'Notes' }));
  });

  it('moves to the message when no field has an error', async () => {
    const { rerender } = render(form('', {}));
    rerender(form('The server failed.', {}));
    await settle();
    expect(document.activeElement).toBe(view.getByRole('alert'));
  });
});

function page(): IndexProps {
  return {
    path: '/admin', errors: {},
    larakit: { ...panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]), messages },
    screen: screen({ name: 'orders', label: 'Orders', columns: [{ key: 'number', label: 'Number', type: 'text', sortable: false, searchable: false }] }),
    table: { data: [], total: 0, page: 1, lastPage: 1 },
    query: { filters: {} },
    modal: null,
  } as never;
}

async function open() {
  await act(async () => {
    await createInertiaApp({
      page: { component: 'larakit/Resource/Index', props: page(), url: '/admin/orders', version: '1', flash: {} } as never,
      resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); },
    });
  });
}

/** Inertia's events, as its router fires them around a visit. */
const before = (visit: object) => document.dispatchEvent(new CustomEvent('inertia:before', { cancelable: true, detail: { visit } }));
const exception = (status: number, headers: Record<string, string> = {}) => {
  const event = new CustomEvent('inertia:httpException', { cancelable: true, detail: { response: { status, headers, data: '<html>419</html>' } } });
  document.dispatchEvent(event);
  return event.defaultPrevented;
};

describe('an Inertia visit', () => {
  it('is sent once more with a new token after a 419, then the page says the session ended', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { urls.push(String(url)); return json(200); }));
    const visit = vi.spyOn(router, 'visit').mockImplementation(() => {});
    await open();
    before({ url: new URL('http://localhost/admin/orders/1/actions/ship?tab=all'), method: 'post', data: { text: 'hi' }, headers: {} });
    await act(async () => { expect(exception(419)).toBe(true); await new Promise((r) => setTimeout(r, 0)); });
    expect(urls).toEqual(['/admin/api/panel']);
    expect(visit).toHaveBeenCalledWith('/admin/orders/1/actions/ship?tab=all', expect.objectContaining({ method: 'post', data: { text: 'hi' }, headers: { 'X-Larakit-Again': '1' } }));

    before({ url: new URL('http://localhost/admin/orders/1/actions/ship'), method: 'post', data: {}, headers: { 'X-Larakit-Again': '1' } });
    await act(async () => { expect(exception(419)).toBe(true); });
    expect(view.getByRole('alert').textContent).toContain('Your session ended.');
    expect(visit).toHaveBeenCalledTimes(1);
  });

  it("is sent once more after Laravel 0.3's stale token, a 403 with X-CSRF-Error, and not after another 403", async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(200)));
    const visit = vi.spyOn(router, 'visit').mockImplementation(() => {});
    await open();
    before({ url: new URL('http://localhost/admin/orders/1/actions/ship'), method: 'post', data: {}, headers: {} });
    expect(exception(403)).toBe(false);
    await act(async () => { expect(exception(403, { 'x-csrf-error': 'token-mismatch' })).toBe(true); await new Promise((r) => setTimeout(r, 0)); });
    expect(visit).toHaveBeenCalledTimes(1);
  });

  it("leaves every other answer to Inertia: the panel's error pages, and the framework's page in debug mode", async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(200)));
    await open();
    before({ url: new URL('http://localhost/admin/nope'), method: 'get', data: {}, headers: {} });
    expect(exception(500)).toBe(false);
    expect(exception(404, { 'x-inertia': 'true' })).toBe(false);
    expect(exception(419, { 'x-inertia': 'true' })).toBe(false);
  });
});
