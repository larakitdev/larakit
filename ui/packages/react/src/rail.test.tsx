// When the side menu is narrowed to its icons, the application's own brand and tenant switcher are told so
// (`rail`), so a brand can show only its picture there.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen as find } from '@testing-library/react';
import { createInertiaApp } from '@inertiajs/react';
import type { IndexProps } from '@larakit/core';
import { larakit, type BrandProps, type TenantSwitcherProps } from './components';
import { panel, screen } from './fixtures';
import { ResourceIndex } from './pages';

afterEach(() => { cleanup(); localStorage.clear(); });

function Brand({ name, rail }: BrandProps) {
  return <span data-app="brand">{rail ? 'picture' : name}</span>;
}

function Switcher({ active, rail }: TenantSwitcherProps) {
  return <span data-app="switcher">{rail ? 'badge' : active?.name}</span>;
}

async function visit() {
  larakit({ components: {
    './larakit/components/parts/Brand.tsx': { default: Brand },
    './larakit/components/parts/Switcher.tsx': { default: Switcher },
  } });
  const props = {
    path: '/admin', errors: {},
    larakit: { ...panel('Shop', [{ name: 'orders', label: 'Orders', icon: '', group: '', href: '/admin/orders' }]),
      parts: { brand: 'parts/Brand', tenantSwitcher: 'parts/Switcher' },
      tenancy: { enabled: true, tenants: [{ id: 'a', name: 'Acme', active: true }] } },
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

const text = (app: string) => document.querySelector(`[data-app="${app}"]`)?.textContent;

describe('the narrow side menu', () => {
  it('tells the application\'s brand and tenant switcher', async () => {
    await visit();
    expect([text('brand'), text('switcher')]).toEqual(['Shop', 'Acme']);
    const narrow = document.querySelector<HTMLButtonElement>('[data-lk="rail"]');
    expect(narrow).not.toBeNull();
    await act(async () => { fireEvent.click(narrow!); });
    expect([text('brand'), text('switcher')]).toEqual(['picture', 'badge']);
    expect(find.getByRole('button', { name: /widen|genişlet/i })).toBeTruthy();
  });
});
