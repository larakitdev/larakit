// A file field in an action's form (LA-321): the file goes to the action's own address, `uploads/{field}`, and the
// form sends the stored path as JSON. An application's own field component gets the action's address as `api`.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen as find, waitFor } from '@testing-library/react';
import { larakit } from './components';
import { Ask } from './kit/create';
import { setPanelPath, type Field } from './kit/api';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const proof = { key: 'proof', label: 'Proof', type: 'file', file: { maxSize: 2048, image: true } } as unknown as Field;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe("a file field in an action's form", () => {
  it('uploads to the action, shows the file from there and sends its path', async () => {
    setPanelPath('/admin');
    const sent: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      sent.push({ url: String(url), init });
      return String(url).endsWith('/uploads/proof') ? json({ value: 'actions/attach/x.png', name: 'a.png', size: 3 }, 201) : json({ message: 'Attached' });
    }));
    const close = vi.fn();
    render(<Ask url="/posts/3/actions/attach" fields={[proof]} title="Attach" button="Attach" close={close} />);
    const input = document.querySelector('input[type=file]') as HTMLInputElement;
    await act(async () => { fireEvent.change(input, { target: { files: [new File(['png'], 'a.png', { type: 'image/png' })] } }); });
    await find.findByText('a.png');
    expect(sent[0].url).toBe('/admin/api/posts/3/actions/attach/uploads/proof');
    expect(sent[0].init?.body).toBeInstanceOf(FormData);
    expect(document.querySelector('[data-lk="file"] img')?.getAttribute('src')).toBe('/admin/api/posts/3/actions/attach/files/proof?path=actions%2Fattach%2Fx.png');
    await act(async () => { fireEvent.click(find.getByRole('button', { name: 'Attach' })); });
    await waitFor(() => expect(close).toHaveBeenCalledWith({ message: 'Attached' }));
    expect(sent[1].url).toBe('/admin/api/posts/3/actions/attach');
    expect(JSON.parse(String(sent[1].init?.body))).toEqual({ proof: 'actions/attach/x.png' });
  });

  it("gives an application's own field component the action's address", async () => {
    setPanelPath('/admin');
    let got: unknown;
    larakit({ components: { './larakit/components/Pick.tsx': { default: ({ api }: { api?: string }) => { got = api; return <span data-own-pick="" />; } } } });
    render(<Ask url="/topbar/actions/logo" fields={[{ ...proof, component: 'Pick' } as Field]} title="Logo" button="Logo" close={() => {}} />);
    await waitFor(() => expect(document.querySelector('[data-own-pick]')).not.toBeNull());
    expect(got).toBe('/admin/api/topbar/actions/logo');
  });
});
