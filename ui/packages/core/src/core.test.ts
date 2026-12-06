import { describe, expect, it } from 'vitest';
import { changed, errorAt, formBody, holds, listSearch, nextSort, shown, starting, translator, type Field } from './index';

describe('the list address', () => {
  it('writes what the JSON endpoint reads', () => {
    expect(listSearch({ search: 'ada', sort: '-total', tab: 'open', filters: { status: 'paid', tags: ['a', 'b'] } }))
      .toBe('?tab=open&search=ada&sort=-total&filter.status=paid&filter.tags=a&filter.tags=b');
    expect(listSearch({ filters: {} })).toBe('');
  });

  it('keeps both days of a range, even an empty one', () => {
    expect(listSearch({ filters: { placed: ['2026-01-01', ''] } })).toBe('?filter.placed=2026-01-01&filter.placed=');
    expect(listSearch({ filters: { placed: ['', ''] } })).toBe('');
  });

  it('starts again at the first page on any change but the page', () => {
    const q = { page: '3', search: 'x', filters: {} };
    expect(changed(q, { search: 'y' }).page).toBeUndefined();
    expect(changed(q, { page: '4' }).page).toBe('4');
    expect(changed({ filters: { status: 'paid' } }, { filters: { status: '' } }).filters).toEqual({});
  });

  it('sorts up, down, then as the screen does', () => {
    expect(nextSort(undefined, 'total')).toBe('total');
    expect(nextSort('total', 'total')).toBe('-total');
    expect(nextSort('-total', 'total')).toBeUndefined();
  });
});

describe('the form', () => {
  const fields: Field[] = [
    { key: 'status', label: 'Status', type: 'select', options: [{ value: 'shipped', label: 'Shipped' }, { value: 'paid', label: 'Paid' }], default: 'paid' },
    { key: 'express', label: 'Express', type: 'toggle' },
    { key: 'total', label: 'Total', type: 'text', look: { input: 'number' } },
    { key: 'tracking', label: 'Tracking', type: 'text', visibleWhen: [{ field: 'status', values: ['shipped'] }] },
    { key: 'number', label: 'Number', type: 'text', hiddenOn: ['create'] },
  ];

  it('starts with the defaults', () => {
    expect(starting(fields)).toEqual({ status: 'paid', express: false, total: '', tracking: '', number: '' });
  });

  it('sends only what shows, as the server reads it', () => {
    expect(formBody(fields, 'create', { status: 'paid', express: true, total: '12.5', tracking: 'x', number: 'N' }))
      .toEqual({ status: 'paid', express: true, total: 12.5 });
    expect(formBody(fields, 'edit', { status: 'shipped', express: false, total: '', tracking: '1Z', number: 'N' }))
      .toEqual({ status: 'shipped', express: false, total: null, tracking: '1Z', number: 'N' });
  });

  it('sends the rows of a repeater with their own fields, and finds their errors by place', () => {
    const items: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [
      { key: 'sku', label: 'SKU', type: 'text' },
      { key: 'quantity', label: 'Quantity', type: 'text', look: { input: 'number' } },
      { key: 'gift', label: 'Gift', type: 'toggle' },
    ] } };
    const receipt: Field = { key: 'receipt', label: 'Receipt', type: 'file', file: { maxSize: 1024 } };
    expect(starting([items, receipt])).toEqual({ items: [], receipt: '' });
    expect(formBody([items, receipt], 'create', { items: [{ sku: 'A', quantity: '2', gift: 'true', stranger: 1 }, { sku: '' }], receipt: 'orders/a.pdf' }))
      .toEqual({ items: [{ sku: 'A', quantity: 2, gift: true }, { sku: '', quantity: null, gift: false }], receipt: 'orders/a.pdf' });
    expect(errorAt({ 'items.1.sku': 'Required.' }, 'items', 1, 'sku')).toBe('Required.');
    expect(errorAt({ 'items.1.sku': 'Required.' }, 'items', 0, 'sku')).toBeUndefined();
  });

  it('reads conditions as the server does', () => {
    expect(holds([{ field: 'status', values: ['shipped'] }], { status: 'shipped' })).toBe(true);
    expect(holds([{ field: 'status', values: ['shipped'], not: true }], { status: 'shipped' })).toBe(false);
    expect(holds([{ field: 'express' }], { express: 'false' })).toBe(false);
  });
});

describe('the words', () => {
  it('formats money in cents and fills messages', () => {
    expect(shown(15000, { format: 'money', currency: 'USD', cents: true }, 'en-US')).toBe('$150.00');
    expect(shown('', { placeholder: '—' })).toBe('—');
    expect(translator({ 'form.createItem': 'Create {label}' })('form.createItem', undefined, { label: 'Orders' })).toBe('Create Orders');
  });
});
