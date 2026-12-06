// A question asked before an action (`.confirm(...)`) must be answerable when the application draws its own
// `modal` part without a <dialog>, as a drawer of plain elements does.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen as find } from '@testing-library/react';
import { createInertiaApp } from '@inertiajs/react';
import type { IndexProps } from '@larakit/core';
import { larakit, type ModalProps } from './components';
import { panel, screen } from './fixtures';
import { sure } from './kit/notice';
import { ResourceIndex } from './pages';

afterEach(cleanup);

/** A drawer made of plain elements: no <dialog>, so it never takes Larakit's dialog ref. */
function Drawer({ title, close, children }: ModalProps) {
  return <div data-app="drawer"><h2>{title}</h2><button type="button" onClick={close}>Close drawer</button>{children}</div>;
}

async function visit(parts: Record<string, string>) {
  larakit({ components: { './larakit/components/parts/Drawer.tsx': { default: Drawer } } });
  const props = {
    path: '/admin', errors: {},
    larakit: { ...panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]), parts },
    screen: screen({ name: 'orders', label: 'Orders', columns: [{ key: 'number', label: 'Number', type: 'text', sortable: false, searchable: false }] }),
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
}

async function ask(click: string | RegExp, drawer = true) {
  let answer!: Promise<boolean>;
  act(() => { answer = sure('Ship the order?', 'Ship', false); });
  const button = await find.findByRole('button', { name: click });
  expect(document.querySelector('[data-app="drawer"]') !== null).toBe(drawer);
  await act(async () => { fireEvent.click(button); });
  const got = await answer;
  expect(document.querySelector('[data-lk="confirm-yes"]')).toBeNull();
  return got;
}

describe('a question in the application\'s own modal part', () => {
  it('answers yes', async () => {
    await visit({ modal: 'parts/Drawer' });
    expect(await ask('Ship')).toBe(true);
  });

  it('answers no', async () => {
    await visit({ modal: 'parts/Drawer' });
    expect(await ask(/cancel/i)).toBe(false);
  });

  it('answers no when the drawer is closed its own way', async () => {
    await visit({ modal: 'parts/Drawer' });
    expect(await ask('Close drawer')).toBe(false);
  });

  it('still answers in Larakit\'s own dialog', async () => {
    await visit({});
    expect(await ask('Ship', false)).toBe(true);
  });
});
