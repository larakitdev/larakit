import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import type { Field } from '@larakit/core';
import { kitFor, LarakitProvider } from './context';
import { panel } from './fixtures';
import { Form } from './Form';
import { Repeater } from './Repeater';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const items: Field = { key: 'items', label: 'Items', type: 'repeater', look: { addLabel: 'Add line', fields: [
  { key: 'sku', label: 'SKU', type: 'text', look: { required: true } },
  { key: 'quantity', label: 'Quantity', type: 'text', look: { input: 'number' } },
] } };

function Order({ errors, start }: { errors: Record<string, string>; start: Record<string, unknown>[] }) {
  const [values, setValues] = useState<Record<string, unknown>>({ items: start });
  return (
    <LarakitProvider value={kitFor(panel('Shop'), '/admin')}>
      <Form fields={[items]} mode="create" values={values} set={(k, v) => setValues((old) => ({ ...old, [k]: v }))} errors={errors} />
      <output data-testid="values">{JSON.stringify(values)}</output>
    </LarakitProvider>
  );
}

describe('a repeater', () => {
  it('shows an error under the field of its own row, as Inertia names it', () => {
    render(<Order start={[{ sku: 'A-1', quantity: '1' }, { sku: '', quantity: '0' }]}
      errors={{ 'items.1.sku': 'The SKU is required.', 'items.1.quantity': 'At least 1.', 'items.1': 'Row two is wrong.' }} />);
    const [first, second] = screen.getAllByRole('group').filter((g) => g.dataset.lk === 'repeater-row');
    expect(within(first).queryByText('The SKU is required.')).toBeNull();
    const sku = within(second).getByLabelText(/SKU/);
    expect(sku.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(sku.getAttribute('aria-describedby')!)?.textContent).toBe('The SKU is required.');
    expect(within(second).getByText('At least 1.')).toBeTruthy();
    expect(within(second).getByText('Row two is wrong.')).toBeTruthy();
    expect(second.querySelector('[data-path="items.1.sku"]')).not.toBeNull();
  });

  it('adds and removes rows', () => {
    render(<Order start={[{ sku: 'A-1', quantity: '1' }]} errors={{}} />);
    fireEvent.click(screen.getByText('+ Add line'));
    fireEvent.change(screen.getAllByLabelText(/SKU/)[1], { target: { value: 'B-2' } });
    expect(JSON.parse(screen.getByTestId('values').textContent!).items).toEqual([{ sku: 'A-1', quantity: '1' }, { sku: 'B-2', quantity: '' }]);
    fireEvent.click(screen.getAllByText('Remove')[0]);
    expect(JSON.parse(screen.getByTestId('values').textContent!).items).toEqual([{ sku: 'B-2', quantity: '' }]);
  });

  it("asks a row's select at options/{repeater}/{field}", async () => {
    const fetched: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      fetched.push(String(input));
      return { ok: true, status: 200, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ options: [] }) } as Response;
    });
    const lines: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [{ key: 'product_id', label: 'Product', type: 'select', select: { remote: true } }] } };
    render(
      <LarakitProvider value={kitFor(panel('Shop'), '/admin')}>
        <Form fields={[lines]} mode="create" values={{ items: [{ product_id: '' }] }} set={() => {}} errors={{}} api="/admin/api/orders" />
      </LarakitProvider>,
    );
    await waitFor(() => expect(fetched.some((u) => u.startsWith('/admin/api/orders/options/items/product_id'))).toBe(true));
  });

  it('falls back to {api}/options/{repeater}/{field} when only api is given', async () => {
    const fetched: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      fetched.push(String(input));
      return { ok: true, status: 200, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ options: [] }) } as Response;
    });
    const lines: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [{ key: 'product_id', label: 'Product', type: 'select', select: { remote: true } }] } };
    render(
      <LarakitProvider value={kitFor(panel('Shop'), '/admin')}>
        <Repeater id="items" field={lines} value={[{ product_id: '' }]} set={() => {}} invalid={false} api="/admin/api/orders" errors={{}} />
      </LarakitProvider>,
    );
    await waitFor(() => expect(fetched.some((u) => u.startsWith('/admin/api/orders/options/items/product_id'))).toBe(true));
  });
});
