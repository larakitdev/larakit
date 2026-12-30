import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import type { Field } from '@larakit/core';
import { kitFor, LarakitProvider } from './context';
import { panel } from './fixtures';
import { Form } from './Form';
import { setPanelPath } from './kit/api';

type Sent = { url: string; method: string; body?: unknown };

let sent: Sent[] = [];

beforeEach(() => {
  setPanelPath('/admin');
  sent = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const method = init?.method ?? 'GET';
    sent.push({ url: String(input), method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const body = method === 'POST' ? { option: { value: 9, label: 'Go' } } : { options: [{ value: 1, label: 'Rust' }] };
    return { ok: true, status: 200, redirected: false, headers: new Headers({ 'content-type': 'application/json' }), json: async () => body } as Response;
  });
});

afterEach(() => { cleanup(); vi.restoreAllMocks(); setPanelPath(''); });

const tag = (select: Field['select'] = {}): Field => ({
  key: 'tag_id', label: 'Tag', type: 'select',
  select: { remote: true, create: { fields: [{ key: 'name', label: 'Name', type: 'text' }] }, ...select },
});

function Post({ fields, start }: { fields: Field[]; start: Record<string, unknown> }) {
  const [values, setValues] = useState(start);
  return (
    <LarakitProvider value={kitFor(panel('Shop'), '/admin')}>
      <Form fields={fields} mode="create" values={values} set={(k, v) => setValues((old) => ({ ...old, [k]: v }))} errors={{}} api="/admin/api/posts" />
      <output data-testid="values">{JSON.stringify(values)}</output>
    </LarakitProvider>
  );
}

const values = () => JSON.parse(screen.getByTestId('values').textContent ?? '{}');
const posted = () => sent.filter((s) => s.method === 'POST');

async function addGo() {
  fireEvent.click(document.querySelector('[data-lk="new-option"]')!);
  fireEvent.change(await screen.findByLabelText(/Name/), { target: { value: 'Go' } });
  fireEvent.click(document.querySelector('[data-lk="create"]')!);
}

describe('a new option', () => {
  it('adds an option and chooses it', async () => {
    render(<Post fields={[tag()]} start={{ tag_id: '' }} />);
    await addGo();
    await waitFor(() => expect(values()).toEqual({ tag_id: '9' }));
    expect(posted()).toEqual([{ url: '/admin/api/posts/options/tag_id', method: 'POST', body: { name: 'Go' } }]);
    expect(screen.getByRole('option', { name: 'Go' })).toBeTruthy();
  });

  it('shows a value that is taken under its field, and one without a field above them', async () => {
    let errors: Record<string, string[]> = { name: ['In use.'] };
    vi.mocked(globalThis.fetch).mockImplementation(async (_, init) => {
      const failed = init?.method === 'POST';
      const body = failed ? { message: 'In use.', errors } : { options: [] };
      return { ok: !failed, status: failed ? 422 : 200, redirected: false, headers: new Headers({ 'content-type': 'application/json' }), json: async () => body } as Response;
    });
    render(<Post fields={[tag()]} start={{ tag_id: '' }} />);
    await addGo();
    await waitFor(() => expect(screen.getByLabelText(/Name/).getAttribute('aria-invalid')).toBe('true'));
    expect(document.querySelector('[data-lk="create-form"] [data-error-for="name"]')?.textContent).toBe('In use.');
    expect(document.querySelector('[data-lk="create-form"] [role="alert"]')).toBeNull();
    errors = { form: ['In use.'] };
    fireEvent.click(document.querySelector('[data-lk="create"]')!);
    await waitFor(() => expect(document.querySelector('[data-lk="create-form"] [role="alert"]')?.textContent).toBe('In use.'));
    expect(screen.getByLabelText(/Name/).getAttribute('aria-invalid')).not.toBe('true');
    expect(values()).toEqual({ tag_id: '' });
  });

  it('adds to what a multiple select holds', async () => {
    render(<Post fields={[tag({ multiple: true })]} start={{ tag_id: ['1'] }} />);
    await addGo();
    await waitFor(() => expect(values()).toEqual({ tag_id: ['1', '9'] }));
  });

  it("adds from a repeater's row at options/{repeater}/{field}", async () => {
    const items: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [tag()] } };
    render(<Post fields={[items]} start={{ items: [{ tag_id: '' }] }} />);
    await addGo();
    await waitFor(() => expect(values()).toEqual({ items: [{ tag_id: '9' }] }));
    expect(posted().map((s) => s.url)).toEqual(['/admin/api/posts/options/items/tag_id']);
  });

  it('shows the new choice chosen before the options have come', async () => {
    vi.mocked(globalThis.fetch).mockImplementation(async (input, init) => {
      if ((init?.method ?? 'GET') === 'GET') return new Promise<Response>(() => {});
      sent.push({ url: String(input), method: 'POST' });
      return { ok: true, status: 200, redirected: false, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ option: { value: 9, label: 'Go' } }) } as Response;
    });
    render(<Post fields={[tag()]} start={{ tag_id: '' }} />);
    await addGo();
    await waitFor(() => expect(values()).toEqual({ tag_id: '9' }));
    expect((screen.getByLabelText(/Tag/) as HTMLSelectElement).value).toBe('9');
  });

  it('cancelling changes nothing', async () => {
    render(<Post fields={[tag()]} start={{ tag_id: '' }} />);
    fireEvent.click(document.querySelector('[data-lk="new-option"]')!);
    fireEvent.click(await waitFor(() => document.querySelector('[data-lk="cancel"]')!));
    await waitFor(() => expect(document.querySelector('[data-lk="create-form"]')).toBeNull());
    expect(values()).toEqual({ tag_id: '' });
    expect(posted()).toEqual([]);
  });

  it("refuses an address outside the panel's api without breaking the form", () => {
    setPanelPath('/elsewhere');
    const thrown = vi.spyOn(console, 'error').mockImplementation(() => {});
    const refused: unknown[] = [];
    const keep = (e: ErrorEvent) => { refused.push(e.error); e.preventDefault(); };
    window.addEventListener('error', keep);
    render(<Post fields={[tag()]} start={{ tag_id: '' }} />);
    fireEvent.click(document.querySelector('[data-lk="new-option"]')!);
    window.removeEventListener('error', keep);
    thrown.mockRestore();
    expect(String(refused[0])).toMatch(/not under the panel's \/elsewhere\/api/);
    expect(document.querySelector('[data-lk="create-form"]')).toBeNull();
    expect(screen.getByLabelText(/Tag/)).toBeTruthy();
    expect(posted()).toEqual([]);
  });

  it('has no button when disabled or without create', () => {
    render(<Post fields={[{ ...tag(), disabledOn: ['create'] }]} start={{ tag_id: '' }} />);
    expect(document.querySelector('[data-lk="new-option"]')).toBeNull();
    cleanup();
    render(<Post fields={[{ key: 'tag_id', label: 'Tag', type: 'select', select: { remote: true } }]} start={{ tag_id: '' }} />);
    expect(document.querySelector('[data-lk="new-option"]')).toBeNull();
  });
});
