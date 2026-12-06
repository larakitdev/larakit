// The application's own button part is told what Larakit's own button knows: its color, style, size, icon and
// which button it is.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { createInertiaApp } from '@inertiajs/react';
import type { IndexProps } from '@larakit/core';
import { larakit, type ButtonProps } from './components';
import { panel, screen } from './fixtures';
import { ResourceIndex } from './pages';

afterEach(() => { cleanup(); localStorage.clear(); });

const seen: ButtonProps[] = [];

function Button(props: ButtonProps) {
  seen.push(props);
  return <button type={props.type} onClick={props.onClick} data-lk={props['data-lk']} data-tone={props.tone}>{props.children}</button>;
}

describe('the button part', () => {
  it('gets the color, style, size, icon and name of the button', async () => {
    larakit({ components: { './larakit/components/parts/Button.tsx': { default: Button } } });
    const props = {
      path: '/admin', errors: {},
      larakit: { ...panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]), parts: { button: 'parts/Button' } },
      screen: screen({ name: 'orders', label: 'Orders', canCreate: true, columns: [{ key: 'number', label: 'Number', type: 'text', sortable: false, searchable: false }] }),
      table: { data: [], total: 0, page: 1, lastPage: 1 },
      query: { filters: {} },
      modal: null,
    } as unknown as IndexProps;
    await act(async () => {
      await createInertiaApp({
        page: { component: 'larakit/Resource/Index', props, url: '/admin/orders', version: '1', flash: {} } as never,
        resolve: () => ResourceIndex as never, setup: ({ App, props }) => { render(<App {...props} />); },
      });
    });
    const create = seen.find((b) => b['data-lk'] === 'new');
    expect(create, JSON.stringify(seen.map((b) => b['data-lk']))).toBeTruthy();
    expect(create).toMatchObject({ tone: 'primary', variant: 'solid', color: 'primary', size: 'md', icon: 'plus' });
    expect(document.querySelector('[data-lk="new"]')).toBeTruthy();
  });
});
