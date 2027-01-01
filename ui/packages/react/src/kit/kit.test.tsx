import { createElement, StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  api,
  changed,
  type Action,
  type Field,
  type Page,
  type Panel,
  type Place,
  type RecordData,
  type RelationResource,
  type Resource,
  setPanelPath,
  underBase,
} from './api';
import { AuthApp, type AuthInfo, type AuthKind } from './auth';
import { ProfilePage } from './profile';
import tr from '../../../../locales/tr.json';
import { buttonAttrs } from './button';
import { Cell } from './cell';
import { Area, Pie, ticks } from './charts';
import { Ask } from './create';
import { Dashboard } from './dashboard';
import { FieldView, holds, shape, toForm, toSend, type Vals } from './field';
import { CodeEditor } from './fields/CodeEditor';
import { KeyValue } from './fields/KeyValue';
import { MarkdownEditor, markdownToHtml } from './fields/MarkdownEditor';
import { OneTimeCode } from './fields/OneTimeCode';
import { Slider } from './fields/Slider';
import { TagsInput } from './fields/TagsInput';
import { Filters, FiltersAbove } from './filters';
import { Entry } from './entry';
import { Form } from './form';
import { filterVisiblePlaces } from './form-shared';
import { I18nProvider, useT } from './i18n';
import { InfolistView } from './infolist';
import { Fields } from './layout';
import { Notices, sure } from './notice';
import { HOOKS, PanelHookContext, replaces, type HookProps } from './plugins';
import { RelationManagers } from './relations';
import { RichEditor, sanitizeHtml } from './rich';
import { RecordPage, Rows, Table } from './table';
import { Shell } from './shell';
import { RecordId, Select } from './select';
import { PageForm } from './pageform';

// The server sends the messages with the panel. Without a panel here, the pieces speak English.
vi.mock('./i18n', async (original) => {
  const i18n = await original<typeof import('./i18n')>();
  const { default: en } = await import('../../../../locales/en.json');
  i18n.setI18n('en', 'ltr', en);
  return {
    ...i18n,
    useT: () => {
      const { messages } = i18n.useI18n();
      return (key: string, vars?: Record<string, string | number>) => i18n.formatMessage(Object.keys(messages).length ? messages : en, key, vars);
    },
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('field value helpers', () => {
  it('converts values with toForm and toSend across field types', () => {
    const toggle: Field = { key: 'active', label: 'Active', type: 'toggle' };
    expect(toForm(toggle, true, () => {})).toBe('true');
    expect(toForm(toggle, 1, () => {})).toBe('true');
    expect(toForm(toggle, false, () => {})).toBe('false');
    expect(toSend(toggle, 'true')).toBe(true);
    expect(toSend(toggle, 'false')).toBe(false);

    const known: Record<string, unknown> = {};
    const status: Field = {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 1, label: 'Open' },
        { value: 2, label: 'Closed' },
      ],
    };
    expect(toForm(status, 2, (s, o) => { known[s] = o; })).toBe('2');
    expect(toSend(status, '2', known)).toBe(2);

    const tags: Field = {
      key: 'tags',
      label: 'Tags',
      type: 'select',
      select: { multiple: true },
    };
    const tagKnown: Record<string, unknown> = {};
    expect(toForm(tags, [10, 20], (s, o) => { tagKnown[s] = o; })).toEqual(['10', '20']);
    expect(toSend(tags, ['10', '20'], tagKnown)).toEqual([10, 20]);

    const num: Field = { key: 'qty', label: 'Qty', type: 'text', look: { input: 'number' } };
    expect(toSend(num, '42')).toBe(42);
    expect(toSend(num, '')).toBeNull();
  });

  it('evaluates holds() conditions including negation and empty values', () => {
    expect(holds(undefined, {})).toBe(true);
    expect(holds([{ field: 'published' }], { published: 'true' })).toBe(true);
    expect(holds([{ field: 'published' }], { published: 'false' })).toBe(false);
    expect(holds([{ field: 'role', values: ['admin', 'editor'] }], { role: 'admin' })).toBe(true);
    expect(holds([{ field: 'role', values: ['admin'], not: true }], { role: 'viewer' })).toBe(true);
    expect(holds([{ field: 'role', values: [''] }], { role: '' })).toBe(true);
  });

  it('formats masked text with shape()', () => {
    expect(shape('(999) 999-9999', '123abc4567890')).toBe('(123) 456-7890');
    expect(shape('aa-99', 'ab12')).toBe('ab-12');
    expect(shape('**-99', 'A123')).toBe('A1-23');
    expect(shape('99/99', '1a2')).toBe('12');
  });
});

describe('underBase()', () => {
  afterEach(() => setPanelPath(''));

  it("underBase gives the path under the panel's api", () => {
    setPanelPath('/admin');
    expect(underBase('/admin/api/orders/options/tags')).toBe('/orders/options/tags');
  });

  it('underBase refuses an address outside it', () => {
    setPanelPath('/admin');
    expect(() => underBase('/other/api/x')).toThrow(/not under/);
    expect(() => underBase('/admin/apix/y')).toThrow(/not under/);
  });
});

describe('ticks()', () => {
  it('produces nice rounded axis ticks enclosing values and zero', () => {
    expect(ticks([12, 87])).toEqual([0, 50, 100]);
    expect(ticks([12, 80])).toEqual([0, 20, 40, 60, 80]);
    expect(ticks([-15, 35])).toEqual([-20, 0, 20, 40]);
    expect(ticks([0, 0])).toEqual([0, 1]);
  });
});

describe('buttonAttrs()', () => {
  it('infers soft variant for colored and danger buttons without overriding explicit props', () => {
    expect(buttonAttrs({})).toEqual({ color: undefined, variant: undefined, size: 'md' });
    expect(buttonAttrs({ danger: true })).toEqual({ color: 'danger', variant: 'soft', size: 'md' });
    expect(buttonAttrs({ color: 'primary', variant: 'solid', size: 'sm', danger: true })).toEqual({
      color: 'primary',
      variant: 'solid',
      size: 'sm',
    });
  });
});

describe('RichEditor & XSS sanitization', () => {
  it('strips dangerous tags and unsafe href protocols', () => {
    const dirty =
      '<p>Hello</p><script>alert(1)</script><iframe src="https://evil.com"></iframe>' +
      '<a href="javascript:alert(1)" onclick="hack()">bad</a>' +
      '<a href="https://example.com">good</a>';
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('javascript:');
    expect(clean).not.toContain('onclick');
    expect(clean).toContain('<p>Hello</p>');
    expect(clean).toContain('<a>bad</a>');
    expect(clean).toContain('href="https://example.com"');
    expect(clean).toContain('rel="noopener noreferrer"');
  });

  it('renders sanitized content, supports minHeight/maxHeight, inline link popover, and external sync', () => {
    const onChange = (v: string) => v;
    const { rerender } = render(
      createElement(
        I18nProvider,
        { locale: 'en', children: createElement(RichEditor, {
          id: 'bio',
          value: '<p>Initial</p><script>xss()</script>',
          set: onChange,
          invalid: false,
          minHeight: 180,
          maxHeight: 420,
        }) },
      ),
    );

    const toolbar = screen.getByRole('toolbar', { name: 'Formatting toolbar' });
    expect(toolbar).toBeTruthy();

    const editor = screen.getByRole('textbox');
    expect(editor.innerHTML).toBe('<p>Initial</p>');
    expect(editor.style.minHeight).toBe('180px');
    expect(editor.style.maxHeight).toBe('420px');

    // Focus the editor, then trigger an external value update (e.g. 409 "Use theirs" or reset)
    fireEvent.focus(editor);
    rerender(
      createElement(
        I18nProvider,
        { locale: 'en', children: createElement(RichEditor, {
          id: 'bio',
          value: '<p>Updated externally</p>',
          set: onChange,
          invalid: false,
          minHeight: 180,
          maxHeight: 420,
        }) },
      ),
    );
    expect(editor.innerHTML).toBe('<p>Updated externally</p>');

    // Open inline link popover without window.prompt
    fireEvent.click(screen.getByRole('button', { name: 'Link' }));
    expect(screen.getByLabelText('Enter URL')).toBeTruthy();
  });
});

describe('filterVisiblePlaces()', () => {
  it('filters hidden fields, respects group visibleWhen, and keeps conflict fields', () => {
    const layout: Place[] = [
      { field: 'title' },
      {
        type: 'section',
        heading: 'Shipping',
        visibleWhen: [{ field: 'physical' }],
        items: [{ field: 'weight' }, { field: 'hidden_field' }],
      },
    ];

    expect(filterVisiblePlaces(layout, ['title', 'weight'], { physical: 'false' })).toEqual([{ field: 'title' }]);

    expect(filterVisiblePlaces(layout, ['title', 'weight'], { physical: 'true' })).toEqual([
      { field: 'title' },
      {
        type: 'section',
        heading: 'Shipping',
        visibleWhen: [{ field: 'physical' }],
        items: [{ field: 'weight' }],
      },
    ]);

    expect(filterVisiblePlaces(layout, ['title', 'weight'], { physical: 'false' }, { weight: '5kg' })).toEqual([
      { field: 'title' },
      {
        type: 'section',
        heading: 'Shipping',
        visibleWhen: [{ field: 'physical' }],
        items: [{ field: 'weight' }],
      },
    ]);
  });
});

describe('I18nProvider StrictMode purity', () => {
  it('updates document attributes in effect and translates via context', () => {
    function Sample() {
      const t = useT();
      return createElement('span', { 'data-testid': 'label' }, t('nav.main'));
    }
    render(
      createElement(
        StrictMode,
        null,
        createElement(I18nProvider, {
          locale: 'ar',
          messages: { 'nav.main': 'الرئيسية' },
          children: createElement(Sample),
        }),
      ),
    );
    expect(screen.getByTestId('label').textContent).toBe('الرئيسية');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });
});

describe('Phase 1 field value conversions', () => {
  it('converts tags, keyvalue, repeater, and slider (single & range) with toForm and toSend', () => {
    const tagsField: Field = { key: 'tags', label: 'Tags', type: 'tags' };
    expect(toForm(tagsField, ['php', 'ts'], () => {})).toEqual(['php', 'ts']);
    expect(toForm(tagsField, null, () => {})).toEqual([]);
    expect(toSend(tagsField, ['php', 'ts'])).toEqual(['php', 'ts']);

    const kvField: Field = { key: 'meta', label: 'Meta', type: 'keyvalue' };
    expect(toForm(kvField, { env: 'prod', port: 8080 }, () => {})).toEqual({ env: 'prod', port: '8080' });
    expect(toForm(kvField, undefined, () => {})).toEqual({});
    expect(toSend(kvField, { env: 'prod', '': 'ignored' })).toEqual({ env: 'prod' });

    const repField: Field = {
      key: 'items',
      label: 'Items',
      type: 'repeater',
      look: {
        fields: [
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'qty', label: 'Qty', type: 'text', look: { input: 'number' } },
          { key: 'done', label: 'Done', type: 'toggle' },
        ],
      },
    };
    const formed = toForm(repField, [{ id: 9, title: 'Desk', qty: 2, done: true }], () => {});
    expect(formed).toEqual([{ id: 9, title: 'Desk', qty: '2', done: 'true' }]);
    expect(toSend(repField, formed)).toEqual([{ id: 9, title: 'Desk', qty: 2, done: true }]);

    const singleSlider: Field = { key: 'volume', label: 'Volume', type: 'slider', look: { min: 0, max: 100 } };
    expect(toForm(singleSlider, 45, () => {})).toBe('45');
    expect(toSend(singleSlider, '45')).toBe(45);

    const rangeSlider: Field = { key: 'price', label: 'Price', type: 'slider', look: { min: 10, max: 200, range: true } };
    expect(toForm(rangeSlider, [20, 150], () => {})).toEqual(['20', '150']);
    expect(toSend(rangeSlider, ['20', '150'])).toEqual([20, 150]);
  });
});

describe('TagsInput', () => {
  it('supports Enter, Tab, Backspace, comma split, suggestions, duplicate prevention, and maxItems', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(TagsInput, {
          id: 'tags',
          value: ['alpha'],
          set: onChange,
          separator: ',',
          suggestions: ['alpha', 'beta', 'gamma'],
          maxItems: 3,
        }),
      }),
    );

    const input = screen.getByRole('textbox');
    // Duplicate is ignored
    fireEvent.change(input, { target: { value: 'alpha' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();

    // Comma separator splits multiple tags
    fireEvent.change(input, { target: { value: 'beta, gamma, delta' } });
    expect(onChange).toHaveBeenLastCalledWith(['alpha', 'beta', 'gamma']);

    // Tab adds pending tag
    fireEvent.change(input, { target: { value: 'beta' } });
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(onChange).toHaveBeenLastCalledWith(['alpha', 'beta']);

    // Backspace on empty input removes last tag
    rerender(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(TagsInput, {
          id: 'tags',
          value: ['alpha', 'beta'],
          set: onChange,
          suggestions: ['gamma'],
        }),
      }),
    );
    const input2 = screen.getByRole('textbox');
    fireEvent.keyDown(input2, { key: 'Backspace' });
    expect(onChange).toHaveBeenLastCalledWith(['alpha']);

    // Remove button works
    fireEvent.click(screen.getByRole('button', { name: 'Remove alpha' }));
    expect(onChange).toHaveBeenLastCalledWith(['beta']);
  });
});

describe('Select chip ordering', () => {
  it('reorders selected values by dragging one chip onto another', () => {
    const onChange = vi.fn();
    const transfer = { effectAllowed: 'none', dropEffect: 'none', setData: vi.fn(), getData: vi.fn(() => 'washed') };
    render(createElement(I18nProvider, { locale: 'en', children: createElement(Select, {
      value: ['single-origin', 'washed', 'micro-lot'], onChange, options: [], settings: { multiple: true }, chosen: (v: string) => v,
    }) }));
    const chips = document.querySelectorAll('[data-lk="chip"]');
    fireEvent.dragStart(chips[0], { dataTransfer: transfer });
    fireEvent.dragOver(chips[2], { dataTransfer: transfer });
    fireEvent.drop(chips[2], { dataTransfer: transfer });
    expect(onChange).toHaveBeenCalledWith(['washed', 'micro-lot', 'single-origin']);
  });
});

describe('KeyValue', () => {
  it('supports adding, editing, reordering, deleting, and respects editableKeys/editableValues', () => {
    const onChange = vi.fn();
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(KeyValue, {
          id: 'kv',
          value: { host: 'localhost', port: '5432' },
          set: onChange,
          keyLabel: 'Header',
          valueLabel: 'Value',
          reorderable: true,
        }),
      }),
    );

    expect(screen.getByText('Header')).toBeTruthy();
    // Move first row down
    const downButtons = screen.getAllByRole('button', { name: 'Move down' });
    fireEvent.click(downButtons[0]);
    expect(Object.keys(onChange.mock.calls.at(-1)![0])).toEqual(['port', 'host']);

    // Add a row and type key
    fireEvent.click(screen.getByRole('button', { name: 'Add row' }));
    const newKey = screen.getByLabelText('Header 3');
    fireEvent.change(newKey, { target: { value: 'ssl' } });
    expect(onChange.mock.calls.at(-1)![0]).toEqual({ port: '5432', host: 'localhost', ssl: '' });

    // Respects editableKeys=false & editableValues=false
    cleanup();
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(KeyValue, {
          id: 'kv2',
          value: { token: 'secret' },
          set: vi.fn(),
          editableKeys: false,
          editableValues: false,
        }),
      }),
    );
    expect((screen.getByLabelText('Key 1') as HTMLInputElement).readOnly).toBe(true);
    expect((screen.getByLabelText('Value 1') as HTMLInputElement).readOnly).toBe(true);
    expect(screen.queryByRole('button', { name: 'Add row' })).toBeNull();
  });
});

describe('Repeater', () => {
  it("shows a repeater row's select by its label in view mode, asking with the record", async () => {
    const seen: string[] = [];
    mockFetchJson((url) => { seen.push(url); return { body: { options: [{ value: '1', label: 'Widget' }] } }; });
    const lines: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [
      { key: 'product_id', label: 'Product', type: 'select', select: { remote: true } },
      { key: 'size', label: 'Size', type: 'select', options: [{ value: 's', label: 'Small' }] },
      { key: 'token', label: 'Token', type: 'hidden' },
      { key: 'note', label: 'Note', type: 'text', visibleWhen: [{ field: 'size', values: ['xl'] }] },
    ] } };
    render(createElement(I18nProvider, { locale: 'en', children: createElement(RecordId.Provider, { value: '7' }, createElement(Entry, {
      resource: { name: 'orders', columns: [] } as never, baseUrl: '/orders', field: lines, value: [{ product_id: '1', size: 's', token: 'abc', note: 'secret' }],
    })) }));
    await waitFor(() => expect(screen.getByText(/Widget/)).toBeTruthy());
    expect(screen.getByText(/Small/)).toBeTruthy();
    expect(screen.queryByText(/Product: 1/)).toBeNull();
    expect(screen.queryByText(/Token|abc|Note|secret/)).toBeNull();
    expect(seen).toEqual(['/api/orders/options/items/product_id?value=1&record=7']);
  });

  it("asks once per row field for the labels of every row's values in view mode", async () => {
    const seen: string[] = [];
    mockFetchJson((url) => { seen.push(url); return { body: { options: [{ value: '1', label: 'Widget' }, { value: '2', label: 'Gadget' }] } }; });
    const lines: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [
      { key: 'product_id', label: 'Product', type: 'select', select: { remote: true } },
    ] } };
    render(createElement(I18nProvider, { locale: 'en', children: createElement(RecordId.Provider, { value: '7' }, createElement(Entry, {
      resource: { name: 'orders', columns: [] } as never, baseUrl: '/orders', field: lines, value: [{ product_id: '1' }, { product_id: '2' }, { product_id: '1' }],
    })) }));
    await waitFor(() => expect(screen.getByText(/Gadget/)).toBeTruthy());
    expect(screen.getAllByText(/Widget/)).toHaveLength(2);
    expect(seen).toEqual(['/api/orders/options/items/product_id?value=1&value=2&record=7']);
  });

  it('asks each of two row selects once when one answers later', async () => {
    const seen: string[] = [];
    let late: (() => void) | undefined;
    mockFetchJson((url) => {
      seen.push(url);
      const answer = { body: { options: [{ value: '1', label: url.includes('/size?') ? 'Small' : 'Widget' }] } };
      return url.includes('/size?') ? new Promise((done) => { late = () => done(answer); }) : answer;
    });
    const lines: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [
      { key: 'product_id', label: 'Product', type: 'select', select: { remote: true } },
      { key: 'size', label: 'Size', type: 'select', select: { remote: true } },
    ] } };
    render(createElement(I18nProvider, { locale: 'en', children: createElement(Entry, {
      resource: { name: 'orders', columns: [] } as never, baseUrl: '/orders', field: lines, value: [{ product_id: '1', size: '1' }],
    }) }));
    await waitFor(() => expect(screen.getByText(/Widget/)).toBeTruthy());
    late!();
    await waitFor(() => expect(screen.getByText(/Small/)).toBeTruthy());
    expect(seen).toEqual(['/api/orders/options/items/product_id?value=1', '/api/orders/options/items/size?value=1']);
  });

  it('asks for the labels of more row values than the server takes at once in parts', async () => {
    const seen: string[] = [];
    mockFetchJson((url) => { seen.push(url); return { body: { options: new URL(url, 'http://x').searchParams.getAll('value').map((v) => ({ value: v, label: `Product ${v}` })) } }; });
    const lines: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [
      { key: 'product_id', label: 'Product', type: 'select', select: { remote: true } },
    ] } };
    render(createElement(I18nProvider, { locale: 'en', children: createElement(Entry, {
      resource: { name: 'orders', columns: [] } as never, baseUrl: '/orders', field: lines, value: Array.from({ length: 201 }, (_, i) => ({ product_id: String(i) })),
    }) }));
    await waitFor(() => expect(screen.getByText(/Product 200/)).toBeTruthy());
    expect(seen.map((u) => new URL(u, 'http://x').searchParams.getAll('value').length)).toEqual([200, 1]);
  });

  it("asks a row's select at {prefix}/options/{repeater}/{field}", async () => {
    const seen: string[] = [];
    mockFetchJson((url) => { seen.push(url); return { body: { options: [{ value: '1', label: 'Widget' }] } }; });
    const lines: Field = { key: 'items', label: 'Items', type: 'repeater', look: { fields: [{ key: 'product_id', label: 'Product', type: 'select', select: { remote: true } }] } };
    render(createElement(I18nProvider, { locale: 'en', children: createElement(FieldView, {
      id: 'f-items', errorId: 'e-items', url: '/orders/options/items', field: lines, value: [{ product_id: '1' }], values: {} as Vals, onKnown: () => {}, set: () => {},
    }) }));
    await waitFor(() => expect(seen.some((u) => u.startsWith('/api/orders/options/items/product_id?'))).toBe(true));
  });

  it('renders card mode (collapse, clone, reorder, add/remove) and table mode', () => {
    const onChange = vi.fn();
    const repeaterField: Field = {
      key: 'contacts',
      label: 'Contacts',
      type: 'repeater',
      look: {
        itemLabel: 'name',
        collapsible: true,
        cloneable: true,
        reorderable: true,
        minItems: 1,
        maxItems: 3,
        addLabel: 'Add contact',
        fields: [
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'email', label: 'Email', type: 'text' },
        ],
      },
    };

    const { rerender } = render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(FieldView, {
          id: 'f-contacts',
          errorId: 'e-contacts',
          url: '',
          field: repeaterField,
          value: [{ name: 'Ada', email: 'ada@example.com' }],
          values: {} as Vals,
          onKnown: () => {},
          set: onChange,
        }),
      }),
    );

    expect(screen.getByText('Ada')).toBeTruthy();
    // Min items = 1 prevents removing the only item
    expect(screen.queryByRole('button', { name: 'Remove Ada' })).toBeNull();

    // Clone item
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }));
    expect(onChange).toHaveBeenLastCalledWith([
      { name: 'Ada', email: 'ada@example.com' },
      { name: 'Ada', email: 'ada@example.com' },
    ]);

    // Collapse item
    fireEvent.click(screen.getByRole('button', { name: 'Ada' }));
    expect(screen.queryByLabelText('Email')).toBeNull();

    // Table mode
    const tableField: Field = {
      ...repeaterField,
      look: { ...repeaterField.look, table: true },
    };
    rerender(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(FieldView, {
          id: 'f-contacts',
          errorId: 'e-contacts',
          url: '',
          field: tableField,
          value: [{ name: 'Grace', email: 'grace@example.com' }],
          values: {} as Vals,
          onKnown: () => {},
          set: onChange,
        }),
      }),
    );
    expect(document.querySelector('[data-lk="repeater"][data-mode="table"]')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Email' })).toBeTruthy();
  });
});

describe('Slider', () => {
  it('keeps the active handle mounted as values change in a grouped page form', async () => {
    mockFetchJson(() => ({ body: { values: { price: [20, 70] } } }));
    render(createElement(PageForm, {
      page: 'settings',
      fields: [{ key: 'price', label: 'Price', type: 'slider', look: { min: 10, max: 100, step: 10, range: true } }],
      items: [{ type: 'section', heading: 'Prices', items: [{ field: 'price' }] }],
      canSave: true,
    }));
    const high = await screen.findByRole('slider', { name: 'Price (Maximum)' });
    high.focus();

    for (const value of ['80', '90', '100']) {
      fireEvent.change(high, { target: { value } });
      expect(screen.getByRole('slider', { name: 'Price (Maximum)' })).toBe(high);
      expect(document.activeElement).toBe(high);
      expect(screen.getByText(`20 – ${value}`)).toBeTruthy();
    }
  });

  it('supports single handle and dual-handle range mode with marks', () => {
    const onSingle = vi.fn();
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Slider, {
          id: 'vol',
          label: 'Volume',
          value: '30',
          set: onSingle,
          min: 0,
          max: 100,
          step: 10,
          marks: true,
          suffix: '%',
        }),
      }),
    );
    const singleInput = screen.getByRole('slider') as HTMLInputElement;
    expect(singleInput.value).toBe('30');
    expect(screen.getByText('30%')).toBeTruthy();
    const mark20 = Array.from(document.querySelectorAll('.slider-marks span')).find((el) => el.textContent === '20') as HTMLElement;
    const mark50 = Array.from(document.querySelectorAll('.slider-marks span')).find((el) => el.textContent === '50') as HTMLElement;
    expect(mark20).toBeTruthy();
    expect(mark50).toBeTruthy();
    expect(mark20.style.insetInlineStart).not.toBe('');
    expect(mark50.style.insetInlineStart).toContain('50%');
    fireEvent.change(singleInput, { target: { value: '60' } });
    expect(onSingle).toHaveBeenCalledWith('60');

    cleanup();
    const onRange = vi.fn();
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Slider, {
          id: 'price',
          label: 'Price',
          value: ['20', '80'],
          set: onRange,
          min: 0,
          max: 100,
          range: true,
          prefix: '$',
        }),
      }),
    );
    const lo = screen.getByLabelText('Price (Minimum)') as HTMLInputElement;
    const hi = screen.getByLabelText('Price (Maximum)') as HTMLInputElement;
    expect(screen.getByText('$20 – $80')).toBeTruthy();
    fireEvent.change(lo, { target: { value: '90' } });
    // Clamped to high (80)
    expect(onRange).toHaveBeenLastCalledWith(['80', '80']);
    fireEvent.change(hi, { target: { value: '50' } });
    expect(onRange).toHaveBeenLastCalledWith(['20', '50']);
  });
});

describe('MarkdownEditor & XSS neutralization', () => {
  it('escapes raw HTML, neutralizes unsafe link schemes, and toggles Write/Preview', () => {
    const dirty = [
      '# Title',
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      '[bad](javascript:alert(1))',
      '[break](https://example.com" onclick="alert(1))',
      '[good](https://example.com)',
      '[local](/docs)',
    ].join('\n\n');

    const html = markdownToHtml(dirty);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('onclick=');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('<h2>Title</h2>');
    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">good</a>');
    expect(html).toContain('<a href="/docs">local</a>');

    const onChange = vi.fn();
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(MarkdownEditor, {
          id: 'md',
          value: '**Hello** <script>xss()</script>',
          set: onChange,
          minHeight: 200,
        }),
      }),
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));
    const preview = document.querySelector('[data-lk="markdown-preview"]')!;
    expect(preview.innerHTML).toContain('<strong>Hello</strong>');
    expect(preview.innerHTML).not.toContain('<script>');
  });
});

describe('CodeEditor & OneTimeCode', () => {
  it('CodeEditor indents on Tab and toggles line wrap', () => {
    const onChange = vi.fn();
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(CodeEditor, {
          id: 'code',
          value: 'const x = 1;',
          set: onChange,
          language: 'typescript',
        }),
      }),
    );

    expect(screen.getByText('typescript')).toBeTruthy();
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    textarea.selectionStart = 0;
    textarea.selectionEnd = 0;
    fireEvent.keyDown(textarea, { key: 'Tab' });
    expect(onChange).toHaveBeenCalledWith('  const x = 1;');

    const wrapBtn = screen.getByRole('button', { name: 'Wrap lines' });
    expect(wrapBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(wrapBtn);
    expect(wrapBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('OneTimeCode handles paste, arrow navigation, backspace jump, numeric mode, and submitOnCompletion', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(
          'form',
          { onSubmit },
          createElement(OneTimeCode, {
            id: 'otp',
            value: '',
            set: onChange,
            length: 6,
            numeric: true,
            submitOnCompletion: true,
          }),
        ),
      }),
    );

    const d1 = screen.getByLabelText('Digit 1 of 6') as HTMLInputElement;
    const d2 = screen.getByLabelText('Digit 2 of 6') as HTMLInputElement;
    expect(d1.inputMode).toBe('numeric');

    // Paste full code with non-digits filtered out
    fireEvent.paste(d1, { clipboardData: { getData: () => '12a34b56' } });
    expect(onChange).toHaveBeenLastCalledWith('123456');
    expect(onSubmit).toHaveBeenCalledTimes(1);

    // Arrow navigation and backspace jump back
    d2.focus();
    fireEvent.keyDown(d2, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(d1);
    fireEvent.keyDown(d2, { key: 'Backspace' });
    expect(onChange).toHaveBeenLastCalledWith('13456');
  });
});

describe('Schema layout groups (Callout, Wizard, Section/Tab icons & badges) and ToggleButtons', () => {
  it('renders Callout, Wizard with error auto-jump, Section/Tab badges, and fullWidth ToggleButtons', () => {
    const fields: Record<string, Field> = {
      step1_name: { key: 'step1_name', label: 'Name', type: 'text' },
      step2_code: { key: 'step2_code', label: 'Code', type: 'text' },
      mode: {
        key: 'mode',
        label: 'Mode',
        type: 'buttons',
        look: { fullWidth: true },
        options: [
          { value: 'fast', label: 'Fast', icon: 'check' },
          { value: 'safe', label: 'Safe', icon: 'shield' },
        ],
      },
    };
    const vals: Vals = { step1_name: 'Ada', step2_code: '', mode: 'fast' };

    const layoutItems: Place[] = [
      {
        type: 'callout',
        heading: 'Notice',
        description: 'Check settings carefully.',
        icon: 'info',
        color: 'warning',
        items: [],
      },
      {
        type: 'section',
        heading: 'Options',
        icon: 'gear',
        badge: 'Beta',
        badgeColor: 'info',
        items: [{ field: 'mode' }],
      },
      {
        type: 'wizard',
        skippable: false,
        items: [
          { type: 'step', heading: 'Account', badge: '1', items: [{ field: 'step1_name' }] },
          { type: 'step', heading: 'Security', items: [{ field: 'step2_code' }] },
        ],
      },
    ];

    const Draw = ({ name }: { name: string }) =>
      createElement(FieldView, {
        id: 'f-' + name,
        errorId: 'e-' + name,
        url: '',
        field: fields[name],
        value: vals[name],
        values: vals,
        onKnown: () => {},
        set: () => {},
      });

    const { rerender } = render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Fields, {
          resource: 'users',
          id: null,
          fields: Object.values(fields).map(({ key, label, type }) => ({ key, label, type })),
          Field: Draw,
          layout: { columns: 1, items: layoutItems, spans: {}, wrong: [] },
        }),
      }),
    );

    const callout = document.querySelector('[data-lk="callout"]')!;
    expect(callout.getAttribute('data-color')).toBe('warning');
    expect(screen.getByText('Check settings carefully.')).toBeTruthy();
    expect(screen.getByText('Beta')).toBeTruthy();

    // Full width button has flex-1
    const fastBtn = screen.getByText('Fast').closest('label')!;
    expect(fastBtn.className).toContain('flex-1');

    // Wizard starts on step 1; step 2 is disabled when not skippable
    const stepButtons = document.querySelectorAll('[data-lk="wizard-step"]');
    expect(stepButtons[0].getAttribute('aria-current')).toBe('step');
    expect((stepButtons[1] as HTMLButtonElement).disabled).toBe(true);

    // Validation error on step 2 auto-jumps wizard to step 2
    rerender(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Fields, {
          resource: 'users',
          id: null,
          fields: Object.values(fields).map(({ key, label, type }) => ({ key, label, type })),
          Field: Draw,
          layout: { columns: 1, items: layoutItems, spans: {}, wrong: ['step2_code'] },
        }),
      }),
    );
    expect(document.querySelectorAll('[data-lk="wizard-step"]')[1].getAttribute('aria-current')).toBe('step');
  });
});

function ensureDialogPolyfill() {
  if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }
}

function mockFetchJson(handler: (url: string, init?: RequestInit) => { ok?: boolean; status?: number; body: unknown } | Promise<{ ok?: boolean; status?: number; body: unknown }>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const res = await handler(url, init);
    const status = res.status ?? (res.ok === false ? 500 : 200);
    const ok = res.ok ?? (status >= 200 && status < 300);
    return {
      ok,
      status,
      redirected: false,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => res.body,
    } as Response;
  });
}

describe('Phase 2 table power features', () => {
  it('renders Table Tabs with icons, colors, and live counts (including 0) and resets page on switch', async () => {
    const urls: string[] = [];
    mockFetchJson((url) => {
      urls.push(url);
      const u = new URL(url, 'http://localhost');
      const tab = u.searchParams.get('tab') ?? 'all';
      const pageNum = Number(u.searchParams.get('page') ?? '1');
      const body: Page = {
        data: [{ id: tab === 'pending' ? '2' : '1', cells: { name: tab === 'pending' ? 'Pending Row' : 'All Row' }, can: { update: false, actions: [] } }],
        total: tab === 'pending' ? 0 : 30,
        page: pageNum,
        lastPage: tab === 'pending' ? 1 : 2,
        tabCounts: { all: 30, pending: 0 },
      };
      return { body };
    });

    const resource: Resource = {
      name: 'orders',
      label: 'Orders',
      columns: [{ key: 'name', label: 'Name', type: 'text', sortable: true, searchable: false }],
      fields: [],
      actions: [],
      canCreate: false,
      perPage: 15,
      perPages: [15],
      tabs: [
        { name: 'all', label: 'All', icon: 'list', color: 'primary' },
        { name: 'pending', label: 'Pending', icon: 'clock', color: 'warning' },
      ],
    };

    render(createElement(I18nProvider, { locale: 'en', children: createElement(Table, { resource, form: 'dialog' }) }));

    await waitFor(() => expect(screen.getByText('All Row')).toBeTruthy());
    const tablist = document.querySelector('[data-lk="table-tabs"]')!;
    expect(tablist).toBeTruthy();
    const tabs = document.querySelectorAll('[data-lk="table-tab"]');
    expect(tabs.length).toBe(2);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs[0].getAttribute('data-color')).toBe('primary');
    expect(tabs[0].textContent).toContain('30');
    expect(tabs[1].textContent).toContain('0');

    // Go to page 2 first
    fireEvent.click(document.querySelector('[data-lk="next"]')!);
    await waitFor(() => expect(urls.some((u) => u.includes('page=2'))).toBe(true));

    // Switch tab -> resets page to 1 and queries ?tab=pending
    fireEvent.click(tabs[1]);
    await waitFor(() => expect(screen.getByText('Pending Row')).toBeTruthy());
    const lastUrl = urls[urls.length - 1];
    expect(lastUrl).toContain('tab=pending');
    expect(lastUrl).toContain('page=1');
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(tabs[1].getAttribute('data-color')).toBe('warning');
  });

  it('renders Summaries <tfoot> formatted via shown() and marks hiddenLabel as sr-only', () => {
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Rows, {
          resource: 'orders',
          columns: [
            { key: 'title', label: 'Title', type: 'text', sortable: false },
            {
              key: 'total',
              label: 'Total',
              type: 'text',
              sortable: false,
              align: 'end',
              look: { format: 'money', currency: 'USD', cents: true },
              summaries: [
                { type: 'sum', label: 'Sum' },
                { type: 'avg', label: 'Average', hiddenLabel: true },
              ],
            },
          ],
          rows: [{ id: '1', cells: { title: 'Order #1', total: 12550 }, can: { update: false, actions: [] } }],
          loading: false,
          actions: [],
          sort: '',
          onSort: () => {},
          onEdit: () => {},
          onAction: () => {},
          Cell: ({ column, row }) => createElement('span', null, String(row.cells[column] ?? '')),
          selected: [],
          onSelect: () => {},
          empty: { heading: 'Empty', description: '' },
          striped: false,
          summaries: {
            total: [
              { value: 12550, label: 'Sum' },
              { value: 6275, label: 'Average', hiddenLabel: true },
            ],
          },
        }),
      }),
    );

    const tfoot = document.querySelector('tfoot[data-lk="table-summaries"]')!;
    expect(tfoot).toBeTruthy();
    const rows = tfoot.querySelectorAll('tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Sum');
    expect(rows[0].textContent).toContain('$125.50');
    expect(rows[1].textContent).toContain('$62.75');
    const avgLabel = rows[1].querySelector('[data-lk="summary-label"]')!;
    expect(avgLabel.className).toContain('sr-only');
  });

  it('renders protocol-shape object Summaries ({ column: { kind: value } }) with flat SummarySpec formatting', () => {
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Rows, {
          resource: 'orders',
          columns: [
            {
              key: 'number',
              label: 'Order #',
              type: 'text',
              sortable: false,
              summaries: [{ kind: 'count', label: 'Orders' }],
            },
            {
              key: 'total',
              label: 'Total',
              type: 'text',
              sortable: false,
              align: 'end',
              look: { format: 'money', currency: 'USD' },
              summaries: [
                { kind: 'sum', label: 'Total', format: 'money', currency: 'USD' },
                { kind: 'avg', label: 'Average', format: 'money', currency: 'USD' },
              ],
            },
          ],
          rows: [{ id: '1', cells: { number: 'ORD-1', total: 134.33 }, can: { update: false, actions: [] } }],
          loading: false,
          actions: [],
          sort: '',
          onSort: () => {},
          onEdit: () => {},
          onAction: () => {},
          Cell: ({ column, row }) => createElement('span', null, String(row.cells[column] ?? '')),
          selected: [],
          onSelect: () => {},
          empty: { heading: 'Empty', description: '' },
          striped: false,
          summaries: {
            number: { count: 1578 },
            total: { sum: 211970.3, avg: 134.33 },
          },
        }),
      }),
    );

    const tfoot = document.querySelector('tfoot[data-lk="table-summaries"]')!;
    expect(tfoot).toBeTruthy();
    const rows = tfoot.querySelectorAll('tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Orders');
    expect(rows[0].textContent).toContain('1,578');
    expect(rows[0].textContent).toContain('$211,970.30');
    expect(rows[1].textContent).toContain('Average');
    expect(rows[1].textContent).toContain('$134.33');
  });

  it('supports inline editable Toggle PATCH with optimistic update, propagation stop, editColumns guard, and error rollback', async () => {
    let shouldFail = false;
    const patchCalls: { url: string; body: unknown }[] = [];
    mockFetchJson((url, init) => {
      if (init?.method === 'PATCH') {
        patchCalls.push({ url, body: JSON.parse(String(init.body)) });
        // A refusal shows the server's words (a 5xx only says that the server failed).
        if (shouldFail) return { ok: false, status: 422, body: { message: 'Toggle denied' } };
        return { body: { ok: true } };
      }
      return {
        body: {
          data: [
            { id: '1', cells: { title: 'First', active: true }, can: { update: true, actions: [], editColumns: ['active'] } },
            { id: '2', cells: { title: 'Second', active: false }, can: { update: false, actions: [] } },
          ],
          total: 2,
          page: 1,
          lastPage: 1,
        } satisfies Page,
      };
    });

    const resource: Resource = {
      name: 'users',
      label: 'Users',
      view: true,
      columns: [
        { key: 'title', label: 'Title', type: 'text', sortable: false, searchable: false, editable: { type: 'text' } },
        { key: 'active', label: 'Active', type: 'boolean', sortable: false, searchable: false, editable: { type: 'toggle' } },
      ],
      fields: [],
      actions: [],
      canCreate: false,
    };

    render(
      createElement(
        I18nProvider,
        {
          locale: 'en',
          children: createElement('div', null, createElement(Table, { resource, form: 'dialog' }), createElement(Notices)),
        },
      ),
    );

    await waitFor(() => expect(screen.getByText('First')).toBeTruthy());

    // Row 1 title is NOT in editColumns so it renders read-only (no input)
    expect(document.querySelectorAll('[data-lk="cell-input"]').length).toBe(0);
    // Row 1 active IS editable; Row 2 can.update is false so only 1 switch renders
    const switches = document.querySelectorAll('[data-lk="cell-toggle"]') as NodeListOf<HTMLInputElement>;
    expect(switches.length).toBe(1);
    expect(switches[0].checked).toBe(true);

    // Clicking toggle triggers PATCH and stops row propagation (no view dialog opened)
    fireEvent.click(switches[0]);
    expect(switches[0].checked).toBe(false);
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].url).toContain('/users/1/cell');
    expect(patchCalls[0].body).toEqual({ column: 'active', value: false });
    expect(document.querySelector('dialog[data-lk="form"]')).toBeNull();

    // Failing PATCH rolls back optimistic value and shows complain() toast
    shouldFail = true;
    fireEvent.click(switches[0]);
    await waitFor(() => expect(screen.getByText('Toggle denied')).toBeTruthy());
    expect(switches[0].checked).toBe(false);
  });

  it('groups visible rows under collapsible headers, toggles Asc/Desc, and persists in localStorage', async () => {
    mockFetchJson(() => ({
      body: {
        data: [
          { id: '1', cells: { title: 'Order A', status: 'pending' }, can: { update: false, actions: [] } },
          { id: '2', cells: { title: 'Order B', status: 'active' }, can: { update: false, actions: [] } },
          { id: '3', cells: { title: 'Order C', status: 'active' }, can: { update: false, actions: [] } },
        ],
        total: 3,
        page: 1,
        lastPage: 1,
      } satisfies Page,
    }));

    const resource: Resource = {
      name: 'orders',
      label: 'Orders',
      columns: [
        { key: 'title', label: 'Title', type: 'text', sortable: false, searchable: false },
        { key: 'status', label: 'Status', type: 'text', sortable: false, searchable: false },
      ],
      fields: [],
      actions: [],
      canCreate: false,
      groups: [{ key: 'status', label: 'Status', collapsible: true }],
      table: { defaultGroup: 'status', defaultGroupDir: 'asc' },
    };

    render(createElement(I18nProvider, { locale: 'en', children: createElement(Table, { resource, form: 'dialog' }) }));

    await waitFor(() => expect(screen.getByText('Order A')).toBeTruthy());

    const headers = document.querySelectorAll('[data-lk="group-header"]');
    expect(headers.length).toBe(2);
    expect(headers[0].textContent).toContain('Status: active');
    expect(headers[0].textContent).toContain('2');
    expect(headers[1].textContent).toContain('Status: pending');
    expect(headers[1].textContent).toContain('1');

    // Collapse 'active' group
    const activeToggle = headers[0].querySelector('[data-lk="group-toggle"]')!;
    fireEvent.click(activeToggle);
    expect(activeToggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Order B')).toBeNull();
    expect(screen.queryByText('Order C')).toBeNull();
    expect(screen.getByText('Order A')).toBeTruthy();

    // Flip direction to desc and verify localStorage persistence
    fireEvent.click(document.querySelector('[data-lk="group-dir"]')!);
    const flipped = document.querySelectorAll('[data-lk="group-header"]');
    expect(flipped[0].textContent).toContain('Status: pending');
    expect(localStorage.getItem('larakit::group:orders')).toBe('{"key":"status","dir":"desc"}');
  });

  it('supports deferred filters Apply vs immediate and Reset', () => {
    const resource: Resource = {
      name: 'posts',
      label: 'Posts',
      columns: [],
      fields: [],
      actions: [],
      canCreate: false,
      filters: [{ key: 'published', label: 'Published', type: 'toggle' }],
    };

    const onDeferred = vi.fn();
    const { rerender } = render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(FiltersAbove, { resource, chosen: {}, defer: true, onChange: onDeferred }),
      }),
    );

    const toggle = screen.getByLabelText('Published') as HTMLInputElement;
    fireEvent.click(toggle);
    expect(onDeferred).not.toHaveBeenCalled();

    fireEvent.click(document.querySelector('[data-lk="filters-apply"]')!);
    expect(onDeferred).toHaveBeenCalledWith({ published: ['on'] });

    // Immediate mode calls onChange right away and hides Apply button
    const onImmediate = vi.fn();
    rerender(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(FiltersAbove, { resource, chosen: {}, defer: false, onChange: onImmediate }),
      }),
    );
    expect(document.querySelector('[data-lk="filters-apply"]')).toBeNull();
    fireEvent.click(screen.getByLabelText('Published'));
    expect(onImmediate).toHaveBeenCalledWith({ published: ['on'] });
  });

  it('renders Column Icons before or after value with iconColors tones', () => {
    const { rerender } = render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Cell, {
          column: {
            key: 'tier',
            type: 'text',
            look: { icon: 'star', iconColors: { vip: 'warning' } },
          },
          row: { tier: 'vip' },
        }),
      }),
    );

    const wrap1 = document.querySelector('[data-lk="cell-with-icon"]')!;
    expect(wrap1).toBeTruthy();
    const icon1 = wrap1.querySelector('[data-lk="icon"]')!;
    expect(icon1.getAttribute('class')).toContain('tone-text-warning');
    expect(wrap1.firstElementChild).toBe(icon1);

    rerender(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Cell, {
          column: {
            key: 'state',
            type: 'text',
            look: { icon: 'check-circle', iconAfter: true, iconColors: { done: 'success' } },
          },
          row: { state: 'done' },
        }),
      }),
    );

    const wrap2 = document.querySelector('[data-lk="cell-with-icon"]')!;
    const icon2 = wrap2.querySelector('[data-lk="icon"]')!;
    expect(icon2.getAttribute('class')).toContain('tone-text-success');
    expect(wrap2.lastElementChild).toBe(icon2);
  });

  it('supports reordering, import modal expected columns, and sort loading spinner', async () => {
    ensureDialogPolyfill();
    const calls: { url: string; method?: string; body?: unknown }[] = [];
    mockFetchJson((url, init) => {
      calls.push({ url, method: init?.method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      return {
        body: {
          data: [
            { id: 'a', cells: { name: 'Alpha' }, can: { update: false, actions: [] } },
            { id: 'b', cells: { name: 'Beta' }, can: { update: false, actions: [] } },
          ],
          total: 2,
          page: 1,
          lastPage: 1,
        } satisfies Page,
      };
    });

    const resource: Resource = {
      name: 'items',
      label: 'Items',
      columns: [{ key: 'name', label: 'Name', type: 'text', sortable: true, searchable: false }],
      fields: [],
      actions: [],
      canCreate: false,
      table: {
        reorderable: true,
        exportable: true,
        importable: { columns: [{ key: 'name', label: 'Item Name', required: true }] },
      },
    };

    render(createElement(I18nProvider, { locale: 'en', children: createElement(Table, { resource, form: 'dialog' }) }));
    await waitFor(() => expect(screen.getByText('Alpha')).toBeTruthy());

    // Enter reorder mode and move first row down -> POST /items/reorder { ids: ['b', 'a'] }
    fireEvent.click(document.querySelector('[data-lk="reorder"]')!);
    const downButtons = document.querySelectorAll('[data-lk="move-down"]');
    expect(downButtons.length).toBe(2);
    fireEvent.click(downButtons[0]);
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/items/reorder') && c.method === 'POST')).toBe(true));
    const reorderCall = calls.find((c) => c.url.endsWith('/items/reorder'))!;
    expect(reorderCall.body).toEqual({ ids: ['b', 'a'] });

    // Open Import modal and verify expected column + required badge
    fireEvent.click(document.querySelector('[data-lk="import"]')!);
    const modal = document.querySelector('[data-lk="import-modal"]')!;
    expect(modal).toBeTruthy();
    expect(modal.textContent).toContain('Item Name');
    expect(modal.textContent).toContain('Required');
    fireEvent.click(document.querySelector('[data-lk="import-close"]')!);

    // Sort click shows animate-spin loader icon while request is pending
    let resolveSort!: (v: { ok?: boolean; status?: number; body: unknown }) => void;
    mockFetchJson(() => new Promise<{ ok?: boolean; status?: number; body: unknown }>((resolve) => { resolveSort = resolve; }));
    const sortBtn = document.querySelector('[data-lk="column"][data-name="name"] button')!;
    fireEvent.click(sortBtn);
    expect(sortBtn.querySelector('.animate-spin')).toBeTruthy();
    resolveSort({ body: { data: [], total: 0, page: 1, lastPage: 1 } });
    await waitFor(() => expect(sortBtn.querySelector('.animate-spin')).toBeNull());
  });
});

describe('Phase 3 standalone infolists, relation managers, and action modals', () => {
  it('renders standalone infolist schema with all entry types, layout groups, visibleWhen, and form-backed fallback', async () => {
    ensureDialogPolyfill();
    mockFetchJson((url) => {
      if (url.endsWith('/orders/42')) {
        return {
          body: {
            id: '42',
            version: 'v1',
            values: { code: 'ORD-42' },
            infolist: {
              code: 'ORD-42',
              total: 12500,
              status: 'paid',
              paid: true,
              tier_icon: 'shield',
              avatar: '/img/avatar.png',
              accent: '#0e7a4d',
              meta: { Region: 'EU', Channel: 'Web' },
              line_items: [{ sku: 'SKU-1', qty: 2 }],
              tags: ['priority', 'express'],
              notes_rich: '<p>Safe <strong>note</strong></p><script>alert(1)</script>',
              notes_md: '**Markdown** [bad](javascript:alert(1))',
              payload: '{"ok":true}',
              empty_note: '',
              show_shipping: false,
              tracking: 'TRK-999',
            },
          } satisfies RecordData,
        };
      }
      return { body: {} };
    });

    const resourceWithInfolist: Resource = {
      name: 'orders',
      label: 'Orders',
      view: true,
      canCreate: false,
      columns: [{ key: 'code', label: 'Code', type: 'text', sortable: false, searchable: false }],
      fields: [{ key: 'code', label: 'Code', type: 'text' }],
      actions: [],
      infolist: {
        columns: 2,
        width: 'xl',
        entries: [
          { key: 'code', label: 'Order Code', type: 'text', look: { copyable: true, icon: 'tag' } },
          { key: 'total', label: 'Total', type: 'text', look: { format: 'money', currency: 'USD', cents: true } },
          { key: 'status', label: 'Status', type: 'badge', look: { colors: { paid: 'success' }, labels: { paid: 'Paid' } } },
          { key: 'paid', label: 'Is Paid', type: 'boolean' },
          { key: 'tier_icon', label: 'Tier', type: 'icon', look: { labels: { shield: 'Protected' }, colors: { shield: 'info' } } },
          { key: 'avatar', label: 'Avatar', type: 'image', look: { size: 48, round: true } },
          { key: 'accent', label: 'Accent', type: 'color' },
          { key: 'meta', label: 'Metadata', type: 'keyvalue' },
          { key: 'line_items', label: 'Items', type: 'repeatable', look: { fields: [{ key: 'sku', label: 'SKU', type: 'text' }, { key: 'qty', label: 'Qty', type: 'text' }], columns: 2 } },
          { key: 'tags', label: 'Tags', type: 'text', look: { bulleted: true } },
          { key: 'notes_rich', label: 'Rich Notes', type: 'rich' },
          { key: 'notes_md', label: 'Markdown Notes', type: 'markdown' },
          { key: 'payload', label: 'Payload', type: 'code', look: { wrap: true } },
          { key: 'empty_note', label: 'Empty Note', type: 'text', look: { placeholder: 'No notes' } },
          { key: 'tracking', label: 'Tracking', type: 'text', visibleWhen: [{ field: 'show_shipping' }] },
        ],
        items: [
          {
            type: 'section',
            heading: 'Overview',
            columns: 2,
            items: [{ entry: 'code' }, { entry: 'total' }, { entry: 'status' }, { entry: 'paid' }],
          },
          {
            type: 'callout',
            heading: 'Info',
            color: 'info',
            items: [{ entry: 'tier_icon' }, { entry: 'empty_note' }],
          },
          {
            type: 'tabs',
            items: [
              {
                type: 'tab',
                heading: 'Details',
                items: [{ entry: 'avatar' }, { entry: 'accent' }, { entry: 'meta' }, { entry: 'line_items' }, { entry: 'tags' }],
              },
              {
                type: 'tab',
                heading: 'Content',
                items: [{ entry: 'notes_rich' }, { entry: 'notes_md' }, { entry: 'payload' }],
              },
            ],
          },
          {
            type: 'fieldset',
            heading: 'Shipping',
            visibleWhen: [{ field: 'show_shipping' }],
            items: [{ entry: 'tracking' }],
          },
        ],
      },
    };

    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Form, {
          resource: resourceWithInfolist,
          layout: 'page',
          id: '42',
          view: true,
          close: () => {},
        }),
      }),
    );

    await waitFor(() => expect(document.querySelector('[data-lk="infolist"]')).toBeTruthy());

    expect(screen.getByText('Overview')).toBeTruthy();
    expect(document.querySelector('[data-lk="infolist"] [data-name="code"] [data-lk="value"]')?.textContent).toContain('ORD-42');
    expect(document.querySelector('[data-lk="copy"]')).toBeTruthy();
    expect(screen.getByText('$125.00')).toBeTruthy();
    expect(screen.getByText('Paid').getAttribute('data-color')).toBe('success');
    expect(screen.getByText('Yes')).toBeTruthy();
    expect(screen.getByText('Protected')).toBeTruthy();
    expect(document.querySelector('[data-lk="entry-images"] img')?.getAttribute('src')).toBe('/img/avatar.png');
    expect(screen.getByText('#0e7a4d')).toBeTruthy();
    expect(screen.getByText('Region')).toBeTruthy();
    expect(screen.getByText('SKU-1')).toBeTruthy();
    expect(document.querySelector('[data-lk="entry-list"] li')?.textContent).toBe('priority');
    expect(document.querySelector('[data-lk="infolist"] [data-name="notes_rich"] strong')?.textContent).toBe('note');
    expect(document.querySelector('[data-lk="infolist"] [data-name="notes_md"] strong')?.textContent).toBe('Markdown');
    expect(document.querySelector('[data-lk="infolist"] [data-name="notes_md"] a')).toBeNull();
    expect(document.querySelector('[data-lk="entry-code"]')?.textContent).toBe('{"ok":true}');
    expect(document.querySelector('script')).toBeNull();
    expect(screen.getByText('No notes')).toBeTruthy();
    // Hidden by visibleWhen
    expect(screen.queryByText('Shipping')).toBeNull();
    expect(screen.queryByText('TRK-999')).toBeNull();

    // Verify fallback to Entry when resource.infolist is NOT defined
    cleanup();
    const fallbackResource: Resource = {
      name: 'orders',
      label: 'Orders',
      view: true,
      canCreate: false,
      columns: [{ key: 'code', label: 'Code', type: 'text', sortable: false, searchable: false }],
      fields: [{ key: 'code', label: 'Legacy Field Code', type: 'text' }],
      actions: [],
    };
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Form, {
          resource: fallbackResource,
          layout: 'dialog',
          id: '42',
          view: true,
          close: () => {},
        }),
      }),
    );
    await waitFor(() => expect(screen.getByText('Legacy Field Code')).toBeTruthy());
    expect(document.querySelector('[data-lk="infolist"]')).toBeNull();
  });

  it('renders RelationManagers as titled card or tabs, routes API via /parent/id/relations/rel, and preserves parent location.hash', async () => {
    ensureDialogPolyfill();
    location.hash = '#/orders/42';
    const calls: { url: string; method?: string; body?: unknown }[] = [];
    mockFetchJson((url, init) => {
      calls.push({ url, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url.endsWith('/orders/42')) {
        return {
          body: {
            id: '42',
            version: '1',
            values: { title: 'Order 42' },
            cells: { title: 'Order 42' },
            can: { update: true, actions: [] },
          },
        };
      }
      if (url.includes('/orders/42/relations/items') && (init?.method ?? 'GET') === 'GET') {
        return {
          body: {
            data: [{ id: '10', cells: { sku: 'PEN-1' }, can: { update: true, actions: [] } }],
            total: 1,
            page: 1,
            lastPage: 1,
          } satisfies Page,
        };
      }
      if (url.includes('/orders/42/relations/payments') && (init?.method ?? 'GET') === 'GET') {
        return {
          body: {
            data: [{ id: '20', cells: { amount: '50.00' }, can: { update: false, actions: [] } }],
            total: 1,
            page: 1,
            lastPage: 1,
          } satisfies Page,
        };
      }
      if (url.endsWith('/orders/42/relations/items') && init?.method === 'POST') {
        return { body: { id: '11' } };
      }
      return { body: {} };
    });

    const itemsRel: RelationResource = {
      name: 'items',
      label: 'Line Items',
      icon: 'package',
      canCreate: true,
      columns: [{ key: 'sku', label: 'SKU', type: 'text', sortable: false, searchable: false }],
      fields: [{ key: 'sku', label: 'SKU', type: 'text' }],
      actions: [],
    };
    const paymentsRel: RelationResource = {
      name: 'payments',
      label: 'Payments',
      icon: 'credit-card',
      canCreate: false,
      columns: [{ key: 'amount', label: 'Amount', type: 'text', sortable: false, searchable: false }],
      fields: [{ key: 'amount', label: 'Amount', type: 'text' }],
      actions: [],
    };

    // 1. Single relation renders as titled card inside RecordPage and opens dialog without touching hash
    const singleParent: Resource = {
      name: 'orders',
      label: 'Orders',
      view: true,
      canCreate: true,
      columns: [{ key: 'title', label: 'Title', type: 'text', sortable: false, searchable: false }],
      fields: [{ key: 'title', label: 'Title', type: 'text' }],
      actions: [],
      relations: [itemsRel],
    };

    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(RecordPage, { resource: singleParent, path: ['42'] }),
      }),
    );

    await waitFor(() => expect(screen.getByText('PEN-1')).toBeTruthy());
    expect(document.querySelector('[data-lk="relation-panel"][data-name="items"]')).toBeTruthy();
    expect(document.querySelector('[data-lk="relation-title"]')?.textContent).toContain('Line Items');

    // Click "New" inside relation -> opens dialog (not page route!) and preserves #/orders/42
    fireEvent.click(document.querySelector('[data-lk="relation-panel"] [data-lk="new"]')!);
    const modal = document.querySelector('dialog[data-lk="form"][open]')!;
    expect(modal).toBeTruthy();
    expect(location.hash).toBe('#/orders/42');

    const skuInput = modal.querySelector('input')!;
    fireEvent.change(skuInput, { target: { value: 'BOOK-9' } });
    fireEvent.click(modal.querySelector('[data-lk="save"]')!);

    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/orders/42/relations/items') && c.method === 'POST')).toBe(true));
    const postCall = calls.find((c) => c.url.endsWith('/orders/42/relations/items') && c.method === 'POST')!;
    expect(postCall.body).toEqual({ sku: 'BOOK-9' });
    expect(location.hash).toBe('#/orders/42');

    // 2. Multiple relations render tab switcher
    cleanup();
    const multiParent: Resource = { ...singleParent, relations: [itemsRel, paymentsRel] };
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(RelationManagers, { parentResource: multiParent, parentId: '42' }),
      }),
    );
    await waitFor(() => expect(screen.getByText('PEN-1')).toBeTruthy());
    const tabs = document.querySelectorAll('[data-lk="relations-tab"]');
    expect(tabs.length).toBe(2);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.click(tabs[1]);
    await waitFor(() => expect(screen.getByText('50.00')).toBeTruthy());
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');

    // 3. A record opened in a dialog or drawer has its relation managers too, below the form, but a new one doesn't.
    for (const layout of ['dialog', 'drawer'] as const) {
      cleanup();
      render(createElement(I18nProvider, { locale: 'en', children: createElement(Form, { resource: singleParent, layout, id: '42', view: true, close: () => {} }) }));
      await waitFor(() => expect(screen.getByText('PEN-1')).toBeTruthy());
      expect(document.querySelector('[data-lk="form"] [data-lk="relation-panel"][data-name="items"]')).toBeTruthy();
    }
    cleanup();
    render(createElement(I18nProvider, { locale: 'en', children: createElement(Form, { resource: singleParent, layout: 'dialog', id: null, close: () => {} }) }));
    await waitFor(() => expect(document.querySelector('[data-lk="form"] input')).toBeTruthy());
    expect(document.querySelector('[data-lk="relation-panel"]')).toBeNull();
  });

  it('supports Ask modal upgrades (eyebrow, description, slideOver, modalWidth, submitLabel, cancelLabel) and stacked Escape handling', async () => {
    ensureDialogPolyfill();
    const calls: { url: string; body?: unknown }[] = [];
    mockFetchJson((url, init) => {
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url.includes('/items?')) {
        return {
          body: {
            data: [{ id: '7', cells: { name: 'Widget' }, can: { update: true, actions: ['refund'] } }],
            total: 1,
            page: 1,
            lastPage: 1,
          } satisfies Page,
        };
      }
      if (url.endsWith('/items/7')) {
        return { body: { id: '7', version: '1', values: { name: 'Widget' }, can: { update: true, actions: ['refund'] } } };
      }
      return { body: { message: 'Refunded' } };
    });

    const refundAction: Action = {
      name: 'refund',
      label: 'Refund',
      confirm: '',
      danger: true,
      eyebrow: 'Billing Action',
      description: 'Issue a partial or full refund to the customer.',
      slideOver: true,
      modalWidth: 'lg',
      submitLabel: 'Send Refund',
      cancelLabel: 'Keep Order',
      form: [{ key: 'reason', label: 'Reason', type: 'text' }],
    };

    const resource: Resource = {
      name: 'items',
      label: 'Items',
      canCreate: false,
      columns: [{ key: 'name', label: 'Name', type: 'text', sortable: false, searchable: false }],
      fields: [{ key: 'name', label: 'Name', type: 'text' }],
      headerActions: [refundAction],
      actions: [refundAction],
    };

    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement('div', null, createElement(Table, { resource, form: 'dialog' }), createElement(Notices)),
      }),
    );

    await waitFor(() => expect(screen.getByText('Widget')).toBeTruthy());
    // Trigger HeaderAsk
    fireEvent.click(document.querySelector('[data-lk="header-refund"]')!);
    const askDialog = document.querySelector('dialog[data-lk="create-form"][open]')!;
    expect(askDialog).toBeTruthy();
    expect(askDialog.getAttribute('data-layout')).toBe('drawer');
    expect(askDialog.className).toContain('max-w-3xl');
    expect(askDialog.querySelector('[data-lk="eyebrow"]')?.textContent).toBe('Billing Action');
    expect(askDialog.querySelector('[data-lk="description"]')?.textContent).toBe('Issue a partial or full refund to the customer.');
    expect(askDialog.querySelector('[data-lk="create"]')?.textContent).toBe('Send Refund');
    expect(askDialog.querySelector('[data-lk="cancel"]')?.textContent).toBe('Keep Order');
    fireEvent.click(askDialog.querySelector('[data-lk="cancel"]')!);
    await waitFor(() => expect(document.querySelector('dialog[data-lk="create-form"][open]')).toBeNull());

    // Test stacked modals: open parent Form dialog, then stack Ask modal & Notices confirm modal on top;
    // Escape closes ONLY the topmost modal without closing parent modals underneath.
    fireEvent.click(document.querySelector('[data-lk="edit"]')!);
    await waitFor(() => expect(document.querySelector('dialog[data-lk="form"][open] input')).toBeTruthy());
    const parentModal = document.querySelector('dialog[data-lk="form"][open]')!;

    // Stack an Ask drawer modal over the open Form dialog
    const stackHolder = document.createElement('div');
    document.body.appendChild(stackHolder);
    const onAskClose = vi.fn();
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Ask, {
          url: '/items/7/actions/refund',
          fields: refundAction.form!,
          title: 'Stacked Refund',
          button: 'Refund',
          eyebrow: 'Stacked',
          slideOver: true,
          modalWidth: 'xl',
          submitLabel: 'Confirm',
          cancelLabel: 'Back',
          close: onAskClose,
        }),
      }),
      { container: stackHolder },
    );

    const stackedAsk = document.querySelector('dialog[data-lk="create-form"][open]')!;
    expect(stackedAsk).toBeTruthy();
    expect(stackedAsk.className).toContain('max-w-5xl');

    // Open confirm dialog via sure() on top of BOTH modals
    const confirmPromise = sure('Are you really sure?', 'Proceed', true);
    await waitFor(() => expect(document.querySelector('dialog[data-lk="confirm"][open]')).toBeTruthy());
    const confirmDialog = document.querySelector('dialog[data-lk="confirm"][open]')!;

    // Pressing Escape closes ONLY confirmDialog; stackedAsk and parentModal stay open
    fireEvent.keyDown(confirmDialog, { key: 'Escape' });
    await expect(confirmPromise).resolves.toBe(false);
    expect(document.querySelector('dialog[data-lk="confirm"][open]')).toBeNull();
    expect(stackedAsk.hasAttribute('open')).toBe(true);
    expect(parentModal.hasAttribute('open')).toBe(true);

    // Pressing Escape on stackedAsk closes ONLY stackedAsk; parentModal stays open
    fireEvent.keyDown(stackedAsk, { key: 'Escape' });
    expect(onAskClose).toHaveBeenCalledTimes(1);
    expect(parentModal.hasAttribute('open')).toBe(true);
    stackHolder.remove();
  });

  it('draws a confirm inside .larakit, where its styles apply', async () => {
    render(createElement(I18nProvider, { locale: 'en', children: createElement('div', { className: 'larakit' }, createElement(Notices)) }));
    const answer = sure('Save these changes?', 'Save', false);
    await waitFor(() => expect(document.querySelector('dialog[data-lk="confirm"][open]')).toBeTruthy());
    const dialog = document.querySelector('dialog[data-lk="confirm"][open]')!;
    expect(dialog.closest('.larakit')).toBeTruthy();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await expect(answer).resolves.toBe(false);
  });
});

describe('deleting roles that people have', () => {
  const del: Action = { name: 'delete', label: 'Delete', icon: 'trash', confirm: 'Delete this record?', danger: true };
  const roles: Resource = {
    name: 'roles', label: 'Roles', fields: [], canCreate: false, perPage: 2, perPages: [2], actions: [del], bulk: [del],
    columns: [{ key: 'label', label: 'Name', type: 'text', sortable: false, searchable: false }],
  };
  const role = (id: string, label: string, affects?: number) => ({ id, cells: { name: label.toLowerCase(), label }, can: { update: false, actions: ['delete'], bulk: ['delete'] }, affects });

  /** The roles screen with these pages of rows; gives the addresses that were posted to. */
  async function open(...pages: ReturnType<typeof role>[][]) {
    const posted: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'POST') { posted.push(url); return new Response(JSON.stringify({ message: 'Deleted.' })); }
      const page = Number(new URL(url, 'http://localhost').searchParams.get('page'));
      return new Response(JSON.stringify({ data: pages[page - 1], total: pages.flat().length, page, lastPage: pages.length }));
    }));
    render(createElement(I18nProvider, { locale: 'en', children: createElement('div', null, createElement(Table, { resource: roles, form: 'dialog' }), createElement(Notices)) }));
    await screen.findByText(pages[0][0].cells.label);
    return posted;
  }
  const tick = (label: string) => fireEvent.click(screen.getByText(label).closest('tr')!.querySelector('input[type="checkbox"]')!);
  const question = () => waitFor(() => {
    const dialog = document.querySelector('dialog[data-lk="confirm"][open]');
    expect(dialog).toBeTruthy();
    return dialog!;
  });
  const detail = (dialog: Element) => dialog.querySelector('[data-lk="confirm-detail"]');

  it('says how many people have the role, and deletes it only after a yes', async () => {
    const posted = await open([role('1', 'Viewer', 3)]);
    fireEvent.click(document.querySelector('[data-lk="action-delete"]')!);
    const dialog = await question();
    expect(detail(dialog)?.textContent).toBe('People with this role: 3');
    expect(posted).toEqual([]);
    fireEvent.click(dialog.querySelector('[data-lk="confirm-yes"]')!);
    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toContain('/roles/1/actions/delete');
  });

  it('says it on the page of a role too', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ id: '1', version: '1', values: {}, cells: { label: 'Viewer' }, can: { update: true, actions: ['delete'] }, affects: 3 }))));
    render(createElement(I18nProvider, { locale: 'en', children: createElement('div', null, createElement(RecordPage, { resource: roles, path: ['1', 'edit'] }), createElement(Notices)) }));
    fireEvent.click(await waitFor(() => { const button = document.querySelector('[data-lk="action-delete"]'); expect(button).toBeTruthy(); return button!; }));
    expect(detail(await question())?.textContent).toBe('People with this role: 3');
  });

  it('offers every record of all pages on other screens, but not every role', async () => {
    await open([role('1', 'Editor', 0)], [role('2', 'Viewer', 4)]);
    tick('Editor');
    await waitFor(() => expect(document.querySelector('[data-lk="bulk-delete"]')).toBeTruthy());
    expect(document.querySelector('[data-lk="select-all"]')).toBeNull();
    cleanup();
    await open([role('1', 'Editor')], [role('2', 'Viewer')]);
    tick('Editor');
    await waitFor(() => expect(document.querySelector('[data-lk="select-all"]')).toBeTruthy());
  });

  it('asks without a count when nobody has the role', async () => {
    await open([role('1', 'Viewer', 0)]);
    fireEvent.click(document.querySelector('[data-lk="action-delete"]')!);
    expect(detail(await question())).toBeNull();
  });

  it('counts the people of each chosen role, also of one on another page', async () => {
    await open([role('1', 'Editor', 2), role('2', 'Viewer', 0)], [role('3', 'Manager', 4)]);
    tick('Editor'); tick('Viewer');
    fireEvent.click(document.querySelector('[data-lk="next"]')!);
    await screen.findByText('Manager');
    tick('Manager');
    fireEvent.click(document.querySelector('[data-lk="bulk-delete"]')!);
    const lines = [...detail(await question())!.querySelectorAll('li')].map((li) => li.textContent);
    expect(lines).toEqual(['Editor: 2', 'Manager: 4']);
  });
});

describe('Phase 4 multi-tenancy and dashboard widget upgrades', () => {
  it('renders Pie and Area charts with data, hover/keyboard tooltips, custom empty message, and sr-only assistive description', () => {
    const { rerender } = render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Pie, {
          label: 'Revenue Share',
          labels: ['Direct', 'Partner', 'Organic'],
          series: [{ label: 'Revenue', values: [60, 25, 15] }],
          assistive: 'Direct accounts for 60 percent of revenue.',
        }),
      }),
    );

    const pie = document.querySelector('[data-lk="pie"]')!;
    expect(pie).toBeTruthy();
    const sectors = pie.querySelectorAll('[data-lk="slice"]');
    expect(sectors.length).toBe(3);
    const pieAssistive = pie.querySelector('[data-lk="assistive"]')!;
    expect(pieAssistive.className).toContain('sr-only');
    expect(pieAssistive.textContent).toBe('Direct accounts for 60 percent of revenue.');
    expect(pie.querySelector('svg[role="img"]')?.getAttribute('aria-describedby')).toBe(pieAssistive.id);

    // Hovering a sector displays tooltip
    fireEvent.pointerEnter(sectors[1]);
    expect(pie.querySelector('[data-lk="tooltip"]')?.textContent).toContain('Partner');

    // Custom empty message when pie has no data or zero sum
    rerender(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Pie, {
          label: 'Revenue Share',
          labels: ['Direct'],
          series: [{ label: 'Revenue', values: [0] }],
          empty: 'No revenue recorded yet.',
        }),
      }),
    );
    expect(document.querySelector('[data-lk="empty"]')?.textContent).toBe('No revenue recorded yet.');

    // Multi-series Area chart with gradient fills, gridlines, scrubber, assistive, and custom empty
    rerender(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Area, {
          label: 'Traffic',
          labels: ['Mon', 'Tue', 'Wed'],
          series: [
            { label: 'Desktop', values: [120, 180, 150] },
            { label: 'Mobile', values: [80, 110, 140] },
          ],
          assistive: 'Daily visits split across desktop and mobile.',
        }),
      }),
    );

    const area = document.querySelector('[data-lk="area"]')!;
    expect(area).toBeTruthy();
    expect(area.querySelectorAll('[data-lk="area-fill"]').length).toBe(2);
    expect(area.querySelectorAll('linearGradient').length).toBe(2);
    const slider = area.querySelector('[role="slider"]')!;
    const areaAssistive = area.querySelector('[data-lk="assistive"]')!;
    expect(areaAssistive.className).toContain('sr-only');
    expect(slider.getAttribute('aria-describedby')).toBe(areaAssistive.id);

    // Keyboard navigation shows tooltip for selected index
    fireEvent.focus(slider);
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    const tooltip = area.querySelector('[data-lk="tooltip"]')!;
    expect(tooltip.textContent).toContain('Tue');
    expect(tooltip.textContent).toContain('Desktop');
    expect(tooltip.textContent).toContain('180');

    // Custom empty message on Area chart
    rerender(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Area, {
          label: 'Traffic',
          labels: [],
          series: [],
          empty: 'No traffic data for range.',
        }),
      }),
    );
    expect(document.querySelector('[data-lk="empty"]')?.textContent).toBe('No traffic data for range.');
  });

  it('opens a widget\'s and a stat\'s link to another site in a new tab', async () => {
    mockFetchJson(() => ({ body: { stats: [{ label: 'Guide', value: 'Start', href: 'https://larakit.com/docs' }, { label: 'Open', value: 3, href: '/admin/orders' }] } }));
    const panel = {
      protocol: 1, name: 'Admin', dates: 0,
      theme: { preset: 'ink', mode: 'light', tokens: {}, light: {}, dark: {} },
      layout: { nav: 'side', width: 'full', form: 'dialog' },
      pages: [], plugins: [], resources: [],
      dashboard: [{ name: 'docs', label: 'Docs', type: 'stats', wide: false, poll: 0,
        links: [{ label: 'Read the docs', href: 'https://larakit.com/docs' }, { label: 'Orders', href: 'orders' }] }],
    } as unknown as Panel;
    render(createElement(I18nProvider, { locale: 'en', children: createElement(Dashboard, { panel }) }));
    const link = (text: string) => [...document.querySelectorAll('a')].find((a) => a.textContent?.includes(text));
    await waitFor(() => expect(link('Start')).toBeTruthy());
    expect([link('Read the docs')!.target, link('Read the docs')!.rel]).toEqual(['_blank', 'noreferrer']);
    expect(link('Orders')!.target).toBe('');
    expect(link('Start')!.target).toBe('_blank');
    expect(link('3')!.target).toBe('');
  });

  it('supports widget-level filter bar in instant and deferred (Apply/Reset) modes', async () => {
    const requestedUrls: string[] = [];
    mockFetchJson((url) => {
      requestedUrls.push(url);
      if (url.includes('instant_chart')) {
        return {
          body: {
            labels: ['Jan', 'Feb'],
            series: [{ label: 'Orders', values: [10, 20] }],
          },
        };
      }
      return {
        body: {
          labels: ['A', 'B'],
          series: [{ label: 'Share', values: [40, 60] }],
        },
      };
    });

    const panel: Panel = {
      protocol: 1,
      name: 'Admin',
      dates: 0,
      theme: { preset: 'ink', mode: 'light', tokens: {}, light: {}, dark: {} },
      layout: { nav: 'side', width: 'full', form: 'dialog' },
      pages: [],
      plugins: [],
      resources: [],
      dashboard: [
        {
          name: 'instant_chart',
          label: 'Instant Orders',
          type: 'area',
          wide: false,
          poll: 0,
          filters: [
            {
              name: 'status',
              label: 'Status',
              options: [
                { value: 'paid', label: 'Paid' },
                { value: 'pending', label: 'Pending' },
              ],
            },
          ],
        },
        {
          name: 'deferred_pie',
          label: 'Deferred Mix',
          type: 'pie',
          wide: false,
          poll: 0,
          deferFilters: true,
          filters: [
            {
              name: 'region',
              label: 'Region',
              options: [
                { value: 'eu', label: 'Europe' },
                { value: 'us', label: 'North America' },
              ],
            },
          ],
        },
      ],
    };

    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Dashboard, { panel }),
      }),
    );

    await waitFor(() => expect(document.querySelectorAll('[data-lk="widget"]').length).toBe(2));
    await waitFor(() => expect(requestedUrls.length).toBe(2));

    // Instant mode: changing select immediately triggers reload with filter_status=paid
    const instantSelect = document.querySelector('[data-lk="widget"][data-name="instant_chart"] select[data-name="status"]') as HTMLSelectElement;
    fireEvent.change(instantSelect, { target: { value: 'paid' } });
    await waitFor(() => expect(requestedUrls.some((u) => u.includes('/dashboard/instant_chart?filter_status=paid'))).toBe(true));

    // Deferred mode: changing select does NOT trigger fetch until Apply is clicked
    const countBeforeDefer = requestedUrls.length;
    const deferredWidget = document.querySelector('[data-lk="widget"][data-name="deferred_pie"]')!;
    const deferredSelect = deferredWidget.querySelector('select[data-name="region"]') as HTMLSelectElement;
    fireEvent.change(deferredSelect, { target: { value: 'eu' } });
    expect(requestedUrls.length).toBe(countBeforeDefer);

    // Clicking Apply triggers fetch with filter_region=eu
    fireEvent.click(deferredWidget.querySelector('[data-lk="widget-filters-apply"]')!);
    await waitFor(() => expect(requestedUrls.some((u) => u.includes('/dashboard/deferred_pie?filter_region=eu'))).toBe(true));

    // Clicking Reset clears filter and reloads without filter_region
    const countBeforeReset = requestedUrls.length;
    fireEvent.click(deferredWidget.querySelector('[data-lk="widget-filters-reset"]')!);
    await waitFor(() => expect(requestedUrls.length).toBeGreaterThan(countBeforeReset));
    expect(requestedUrls[requestedUrls.length - 1]).toMatch(/\/dashboard\/deferred_pie$/);
  });
});

describe('Phase A: Topbar links, topbar actions, and 24 render hooks', () => {
  const basePanel = (overrides: Partial<Panel> = {}): Panel => ({
    protocol: 1,
    name: 'Admin',
    dates: 0,
    theme: { preset: 'ink', mode: 'light', tokens: {}, light: {}, dark: {} },
    layout: { nav: 'side', width: 'full', form: 'dialog' },
    dashboard: [],
    pages: [],
    plugins: [],
    resources: [],
    ...overrides,
  });
  const mockTheme: ['light', (c: 'light' | 'dark' | 'system') => void, 'light'] = ['light', vi.fn(), 'light'];
  const navItems = [{ name: 'dashboard', label: 'Dashboard', href: '#/', current: true, icon: 'home', group: '' }];

  it('renders styled topbar Links with .btn/tone/data-variant/badge vs unstyled .tool Links', async () => {
    const fetchCalls: { url: string; method?: string }[] = [];
    mockFetchJson((url, init) => {
      fetchCalls.push({ url, method: init?.method });
      return { body: { message: 'Cache cleared' } };
    });

    const panel = basePanel({
      links: [
        { label: 'Classic', href: '#/classic', icon: 'home', post: false },
        { label: 'IconOnlyColored', href: '#/icon-only', icon: 'bell', color: 'primary', iconOnly: true },
        {
          label: 'Docs',
          href: 'https://docs.example.com',
          icon: 'book',
          color: 'primary',
          variant: 'soft',
          size: 'sm',
          badge: 'New',
          badgeColor: 'success',
        },
        {
          label: 'Purge',
          href: '/api/purge',
          color: 'danger',
          variant: 'outline',
          post: true,
        },
      ],
    });

    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(
          'div',
          null,
          createElement(Shell, { panel, theme: mockTheme, items: navItems, name: 'dashboard', children: createElement('div', null, 'Body') }),
          createElement(Notices),
        ),
      }),
    );

    const tools = document.querySelector('[data-lk="tools"]')!;
    // Classic link keeps .tool and sr-only label
    const classic = tools.querySelector('a[href="#/classic"]')!;
    expect(classic.className).toContain('tool');
    expect(classic.className).not.toContain('btn');
    expect(classic.querySelector('.sr-only')?.textContent).toBe('Classic');

    // iconOnly link also falls back to .tool
    const iconOnlyLink = tools.querySelector('a[href="#/icon-only"]')!;
    expect(iconOnlyLink.className).toContain('tool');
    expect(iconOnlyLink.className).not.toContain('btn');

    // Rich styled external link renders .btn, tone-primary, data-variant, data-size, target="_blank", and Badge pill
    const docs = tools.querySelector('a[href="https://docs.example.com"]')!;
    expect(docs.className).toContain('btn');
    expect(docs.className).toContain('tone-primary');
    expect(docs.getAttribute('data-variant')).toBe('soft');
    expect(docs.getAttribute('data-size')).toBe('sm');
    expect(docs.getAttribute('target')).toBe('_blank');
    const badge = docs.querySelector('[data-lk="badge"]')!;
    expect(badge.textContent).toBe('New');
    expect(badge.getAttribute('data-color')).toBe('success');

    // Rich styled POST link renders <button type="button"> with .btn + tone-danger and fires POST
    const purgeBtn = screen.getByRole('button', { name: 'Purge' });
    expect(purgeBtn.className).toContain('btn');
    expect(purgeBtn.className).toContain('tone-danger');
    expect(purgeBtn.getAttribute('data-variant')).toBe('outline');
    fireEvent.click(purgeBtn);
    await waitFor(() => expect(fetchCalls.some((c) => c.url === '/api/purge' && c.method === 'POST')).toBe(true));
    await waitFor(() => expect(screen.getByText('Cache cleared')).toBeTruthy());
  });

  it('renders panel.topbarActions with direct POST and Ask modal/confirm calling POST /topbar/actions/{name}', async () => {
    ensureDialogPolyfill();
    const calls: { url: string; method?: string; body?: unknown }[] = [];
    mockFetchJson((url, init) => {
      calls.push({ url, method: init?.method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      return { body: { message: 'Action completed' } };
    });

    const onChanged = vi.fn();
    addEventListener(changed, onChanged);

    const panel = basePanel({
      topbarActions: [
        { name: 'sync', label: 'Sync Now', confirm: '', danger: false, color: 'primary', variant: 'soft' },
        {
          name: 'deploy',
          label: 'Deploy',
          confirm: 'Deploy current release to production?',
          danger: true,
          eyebrow: 'Release',
          submitLabel: 'Ship It',
          form: [{ key: 'env', label: 'Environment', type: 'text', default: 'prod' }],
        },
      ],
    });

    try {
      render(
        createElement(I18nProvider, {
          locale: 'en',
          children: createElement(
            'div',
            null,
            createElement(Shell, { panel, theme: mockTheme, items: navItems, name: 'dashboard', children: createElement('div', null, 'Body') }),
            createElement(Notices),
          ),
        }),
      );

      // Direct topbarAction calls POST /topbar/actions/sync and fires changed + toast
      fireEvent.click(document.querySelector('[data-lk="topbar-action-sync"]')!);
      await waitFor(() => expect(calls.some((c) => c.url.endsWith('/topbar/actions/sync') && c.method === 'POST')).toBe(true));
      expect(onChanged).toHaveBeenCalled();
      await waitFor(() => expect(screen.getByText('Action completed')).toBeTruthy());

      // Action with confirm + form opens Ask modal and submits to POST /topbar/actions/deploy
      fireEvent.click(document.querySelector('[data-lk="topbar-action-deploy"]')!);
      const dialog = document.querySelector('dialog[data-lk="create-form"][open]')!;
      expect(dialog).toBeTruthy();
      expect(dialog.querySelector('[data-lk="eyebrow"]')?.textContent).toBe('Release');
      expect(dialog.querySelector('[data-lk="description"]')?.textContent).toBe('Deploy current release to production?');
      fireEvent.click(dialog.querySelector('[data-lk="create"]')!);
      await waitFor(() =>
        expect(calls.some((c) => c.url.endsWith('/topbar/actions/deploy') && (c.body as Record<string, unknown>)?.env === 'prod')).toBe(true),
      );
      await waitFor(() => expect(document.querySelector('dialog[data-lk="create-form"][open]')).toBeNull());
    } finally {
      removeEventListener(changed, onChanged);
    }

    // Also renders inside sidebar Tools when topbar === 'off'
    cleanup();
    const offTopbarPanel = basePanel({
      layout: { nav: 'side', topbar: 'off', width: 'full', form: 'dialog' },
      topbarActions: [{ name: 'sync', label: 'Side Sync', confirm: '', danger: false }],
    });
    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(Shell, { panel: offTopbarPanel, theme: mockTheme, items: navItems, name: 'dashboard', children: createElement('div', null, 'Body') }),
      }),
    );
    expect(document.querySelector('[data-lk="side"] [data-lk="topbar-action-sync"]')).toBeTruthy();
  });

  it('renders all 5 server-side HookItem types across shell, page header, table, form, and infolist hook locations', async () => {
    ensureDialogPolyfill();
    expect(HOOKS).toHaveLength(24);

    const calls: { url: string; method?: string; body?: unknown }[] = [];
    mockFetchJson((url, init) => {
      calls.push({ url, method: init?.method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url.includes('/posts?')) {
        return { body: { data: [], total: 0, page: 1, lastPage: 1 } satisfies Page };
      }
      if (url.endsWith('/posts/1')) {
        return { body: { id: '1', version: '1', values: { title: 'Hello' }, can: { update: true, actions: [] } } };
      }
      return { body: { message: 'Hook executed' } };
    });

    const panel = basePanel({
      hooks: {
        'body.start': [{ type: 'banner', title: 'Maintenance Notice', description: 'Window at 02:00 UTC', color: 'warning', icon: 'warning' }],
        'topbar.start': [{ type: 'badge', label: 'Staging', color: 'info', href: '#/env' }],
        'topbar.before-search': [{ type: 'text', text: 'v2.0', color: 'success' }],
        'topbar.after-search': [{ type: 'button', label: 'Help', href: 'https://help.example.com', color: 'primary', variant: 'ghost', size: 'sm' }],
        'topbar.end': [{ type: 'action', action: { name: 'refresh-stats', label: 'Refresh', confirm: '', danger: false } }],
        'sidebar.header': [{ type: 'text', text: 'Workspace' }],
        'sidebar.nav.start': [{ type: 'text', text: 'NavStart' }],
        'sidebar.nav.end': [{ type: 'text', text: 'NavEnd' }],
        'sidebar.footer': [{ type: 'text', text: 'FooterNote' }],
        'content.start': [{ type: 'text', text: 'ContentStart' }],
        'content.end': [{ type: 'text', text: 'ContentEnd' }],
        'body.end': [{ type: 'text', text: 'BodyEnd' }],
        'page.header.actions.before': [{ type: 'button', label: 'BeforeHeader', href: '#/before', variant: 'outline' }],
        'page.header.actions.after': [
          {
            type: 'action',
            action: {
              name: 'bulk-notify',
              label: 'Notify',
              confirm: 'Send notification?',
              danger: false,
              slideOver: true,
              description: 'Broadcast to subscribers.',
            },
          },
        ],
        'table.before': [{ type: 'banner', title: 'Table Banner', color: 'info' }],
        'table.toolbar.start': [{ type: 'text', text: 'ToolbarStart' }],
        'table.toolbar.end': [{ type: 'badge', label: 'Live', color: 'success' }],
        'table.after': [{ type: 'text', text: 'TableAfter' }],
        'form.before': [{ type: 'banner', title: 'Form Notice', color: 'primary' }],
        'form.after': [{ type: 'text', text: 'FormAfter' }],
        'infolist.before': [{ type: 'text', text: 'InfoBefore' }],
        'infolist.after': [{ type: 'text', text: 'InfoAfter' }],
      },
    });

    const resource: Resource = {
      name: 'posts',
      label: 'Posts',
      canCreate: false,
      actions: [],
      columns: [{ key: 'title', label: 'Title', type: 'text', sortable: false, searchable: false }],
      fields: [{ key: 'title', label: 'Title', type: 'text' }],
      infolist: { entries: [{ key: 'title', label: 'Title', type: 'text' }] },
    };

    const reload = vi.fn();

    render(
      createElement(I18nProvider, {
        locale: 'en',
        children: createElement(
          PanelHookContext,
          {
            value: { panel, screen: 'posts', reload },
            children: createElement(
              'div',
              null,
              createElement(
                Shell,
                {
                  panel,
                  theme: mockTheme,
                  items: navItems,
                  name: 'posts',
                  children: createElement(
                    'div',
                    null,
                    createElement(Table, { resource, form: 'dialog' }),
                    createElement(Form, { resource, layout: 'page', id: null, close: vi.fn() }),
                    createElement(InfolistView, { resource, infolist: resource.infolist!, data: { title: 'Hello' } }),
                  ),
                },
              ),
              createElement(Notices),
            ),
          },
        ),
      }),
    );

    await waitFor(() => expect(document.querySelector('[data-lk="table"]')).toBeTruthy());

    // All 22 hook wrappers of the signed-in panel rendered with data-hook
    for (const h of HOOKS.filter((name) => !name.startsWith('auth.login.'))) {
      expect(document.querySelector(`[data-lk="hook"][data-hook="${h}"]`)).toBeTruthy();
    }

    // Banner, badge (with href), button, text rendered cleanly
    const maintenanceBanner = document.querySelector('[data-hook="body.start"] [data-lk="hook-banner"]')!;
    expect(maintenanceBanner.getAttribute('role')).toBe('alert');
    expect(maintenanceBanner.textContent).toContain('Maintenance Notice');
    expect(document.querySelector('[data-hook="topbar.start"] a[data-lk="hook-badge"]')?.getAttribute('href')).toBe('#/env');
    expect(document.querySelector('[data-hook="topbar.after-search"] a[data-lk="hook-button"]')?.getAttribute('target')).toBe('_blank');

    // Direct hook action runs POST /hooks/actions/refresh-stats + toast + reload
    fireEvent.click(document.querySelector('[data-lk="hook-action-refresh-stats"]')!);
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/hooks/actions/refresh-stats') && c.method === 'POST')).toBe(true));
    expect(reload).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByText('Hook executed')).toBeTruthy());

    // Hook action with slideOver/description/confirm opens Ask drawer and submits POST /hooks/actions/bulk-notify
    fireEvent.click(document.querySelector('[data-lk="hook-action-bulk-notify"]')!);
    const drawer = document.querySelector('dialog[data-lk="create-form"][open]')!;
    expect(drawer.getAttribute('data-layout')).toBe('drawer');
    expect(drawer.querySelector('[data-lk="description"]')?.textContent).toBe('Broadcast to subscribers.');
    fireEvent.click(drawer.querySelector('[data-lk="create"]')!);
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/hooks/actions/bulk-notify') && c.method === 'POST')).toBe(true));
    expect(reload).toHaveBeenCalledTimes(2);
  });

});

describe('the profile', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('shows who is signed in, saves a change and shows the errors of a password', async () => {
    const sent: { url: string; body: unknown }[] = [];
    mockFetchJson((url, init) => {
      if (init?.method === 'POST') sent.push({ url, body: JSON.parse(String(init.body)) });
      if (url.endsWith('/profile/password')) return { status: 422, body: { message: 'no', errors: { current_password: ['This is not your current password.'] } } };
      if (init?.method === 'POST') return { body: { message: 'Your profile is saved.', name: 'Ada Lovelace', email: 'ada@example.org' } };
      return { body: { name: 'Ada', email: 'ada@example.com' } };
    });
    const saved = vi.fn();
    render(createElement(ProfilePage, { onSaved: saved }));
    const name = await screen.findByLabelText('Name') as HTMLInputElement;
    expect(name.value).toBe('Ada');
    fireEvent.change(name, { target: { value: 'Ada Lovelace' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(saved).toHaveBeenCalledWith('Ada Lovelace', 'ada@example.org'));
    expect(sent[0]).toEqual({ url: '/api/profile', body: { name: 'Ada Lovelace', email: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText('Current password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Change password' })[0]);
    expect(await screen.findByText('This is not your current password.')).toBeTruthy();
    expect(screen.getByLabelText('Current password').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('forms without JavaScript', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  const info: AuthInfo = { name: 'Admin', theme: { preset: 'ink', mode: 'light', tokens: {}, light: {}, dark: {} }, login: '/admin/login', home: '/admin', reset: true };

  // Before scripts run, a form without a method sends its fields, the password among them, in the URL.
  it.each<AuthKind>(['login', 'forgot', 'reset'])('posts the %s form', (kind) => {
    const { container } = render(createElement(AuthApp, { info, kind, token: 't', email: 'ada@example.com' }));
    expect(container.querySelector('form')?.getAttribute('method')).toBe('post');
  });

  it('posts the forms of the profile', async () => {
    mockFetchJson(() => ({ body: { name: 'Ada', email: 'ada@example.com' } }));
    const { container } = render(createElement(ProfilePage, { onSaved: vi.fn() }));
    await screen.findByLabelText('Name');
    const forms = [...container.querySelectorAll('form')];
    expect(forms).toHaveLength(2);
    for (const form of forms) expect(form.getAttribute('method')).toBe('post');
  });
});
