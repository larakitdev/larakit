import { useEffect, useState, type ReactNode } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import type { Flash, TenantInfo } from '@larakit/core';
import { LayoutPart, type BrandProps, type NavProps, type PartOwn, type TenantSwitcherProps, type ToastProps, type TopbarProps } from './components';
import { LarakitProvider, type Larakit } from './context';

/** The panel around a page: the brand and the menu of screens, the bar above the page, and the last message. */
export function PanelLayout({ kit, current, title = '', children }: { kit: Larakit; current?: string; title?: string; children: ReactNode }) {
  const { panel, path } = kit;
  const items = panel.menu.map((m) => ({
    name: m.name, label: m.label, href: m.href, current: m.name === current,
    icon: m.icon || undefined, group: m.group || undefined,
  }));
  const tenants = panel.tenancy?.enabled ? panel.tenancy.tenants : [];
  return (
    <LarakitProvider value={kit}>
      <div className="larakit flex min-h-screen" dir={panel.dir} lang={panel.locale}>
        <aside className="hidden w-60 shrink-0 border-r border-(--lk-border) bg-(--lk-surface) p-4 md:block">
          <LayoutPart part="brand" Default={Brand} props={{ name: panel.name, logo: panel.logo, href: path }} />
          {tenants.length > 0 && (
            <LayoutPart part="tenantSwitcher" Default={TenantSwitcher} props={{ tenants, active: tenants.find((x) => x.active) ?? tenants[0], choose: chooseTenant(path) }} />
          )}
          <LayoutPart part="nav" Default={Nav} props={{ items }} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <LayoutPart part="topbar" Default={Topbar} props={{ title, user: panel.user ? { name: panel.user.name, email: panel.user.detail } : undefined }} />
          <main className="min-w-0 flex-1 p-4 sm:p-8">{children}</main>
        </div>
        <FlashMessage />
      </div>
    </LarakitProvider>
  );
}

type Own<P> = PartOwn<P>;

/** Larakit's brand: the panel's logo, or its name. */
export function Brand({ name, logo, href }: Own<BrandProps>) {
  return (
    <Link href={href} data-lk="brand" className="mb-6 flex items-center gap-2 px-2 text-base font-semibold">
      {logo ? <img src={logo} alt={name} className="h-7" /> : name}
    </Link>
  );
}

/** Larakit's menu of screens, under the headings of their groups. */
export function Nav({ items }: Own<NavProps>) {
  const groups: { group: string; items: typeof items }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.group === (item.group ?? '')) last.items.push(item);
    else groups.push({ group: item.group ?? '', items: [item] });
  }
  return (
    <nav data-lk="nav" className="space-y-4">
      {groups.map(({ group, items }, i) => (
        <div key={group + i}>
          {group && <p className="mb-1 px-2 text-xs font-medium text-(--lk-muted)">{group}</p>}
          <ul className="space-y-0.5">
            {items.map((item) => (
              <li key={item.name}>
                <Link href={item.href} aria-current={item.current ? 'page' : undefined} className={'block rounded-(--lk-radius) px-2 py-1.5 text-sm ' + (item.current ? 'bg-black/5 font-medium dark:bg-white/10' : 'text-(--lk-muted) hover:bg-black/5 dark:hover:bg-white/5')}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/**
 * Switches the tenant: the browser keeps the choice for the panel, as the embedded panel did, and sends it as
 * X-Larakit-Tenant, which is how the server's JSON endpoints read it.
 */
function chooseTenant(path: string) {
  return (tenant: TenantInfo) => {
    try { localStorage.setItem(`larakit:${path}:tenant`, tenant.id); } catch { /* storage may be off */ }
    router.reload({ headers: { 'X-Larakit-Tenant': tenant.id } });
  };
}

/** Larakit's choice of tenant: a select of the tenants the user can see. */
export function TenantSwitcher({ tenants, active, choose }: Own<TenantSwitcherProps>) {
  return (
    <select data-lk="tenant-switcher" aria-label="Tenant" value={active?.id ?? ''} onChange={(e) => { const t = tenants.find((x) => x.id === e.target.value); if (t) choose(t); }}
      className="mb-4 block w-full rounded-(--lk-radius) border-0 bg-(--lk-surface) px-2 py-1.5 text-sm ring-1 ring-inset ring-(--lk-border)">
      {tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  );
}

/** Larakit's bar above the page: who is signed in. */
export function Topbar({ user }: Own<TopbarProps>) {
  return (
    <div data-lk="topbar" className="flex h-12 items-center justify-end border-b border-(--lk-border) px-4 text-sm text-(--lk-muted) sm:px-8">
      {user?.name}
    </div>
  );
}

/** Larakit's message after a save or an action. */
export function Toast({ type, message, close }: Own<ToastProps>) {
  return (
    <div role="status" data-lk="toast" className={'fixed right-4 bottom-4 z-50 flex items-center gap-3 rounded-(--lk-radius) px-4 py-2.5 text-sm text-white shadow-lg ' + (type === 'danger' ? 'bg-(--lk-danger)' : 'bg-(--lk-success)')}>
      {message}
      <button type="button" aria-label="Close" className="opacity-70 hover:opacity-100" onClick={close}>✕</button>
    </div>
  );
}

/** What the server flashed after a save or an action, for a few seconds. */
function FlashMessage() {
  const flash = (usePage() as unknown as { flash?: { larakit?: Flash } }).flash?.larakit;
  const [shown, setShown] = useState<Flash | null>(null);
  useEffect(() => {
    if (!flash) return;
    setShown(flash);
    const t = setTimeout(() => setShown(null), 4000);
    return () => clearTimeout(t);
  }, [flash]);
  if (!shown) return null;
  return <LayoutPart part="toast" Default={Toast} props={{ type: shown.type === 'danger' ? 'danger' : 'success', message: shown.message, close: () => setShown(null) }} />;
}
