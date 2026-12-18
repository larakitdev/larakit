import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import type { Flash } from '@larakit/core';
import { type BrandProps, type NavProps, type PartOwn, type TenantSwitcherProps, type ToastProps, type TopbarProps } from './components';
import { LarakitProvider, type Larakit } from './context';
import { api, changed, fail, setLoadingDelay, setPanelPath, setPreviewRole, setTenant, tokenMismatch } from './kit/api';
import { Icon } from './kit/icons';
import { I18nProvider, setI18n, t, useT } from './kit/i18n';
import { complain, Notices, say } from './kit/notice';
import { Shell } from './kit/shell';
import { missingPlugins } from './plugins';
import { useFirstDraw, useSavedChoice, useTheme, wantedMode } from './kit/theme';

/**
 * The panel around a page: the menu with its groups, badges and narrow form, the bar with the search, the bell,
 * the links and the user's menu, the render hooks, and the messages after a save or an action. Every part of it
 * can be the application's own component (LA-319).
 */
export function PanelLayout({ kit, current, title = '', children }: { kit: Larakit; current?: string; title?: string; children: ReactNode }) {
  const { panel, path } = kit;
  // The kit's requests and texts follow the panel the page is in. They are set while drawing, so a page drawn on
  // the server has them too.
  setPanelPath(path);
  setI18n(panel.locale, panel.dir, panel.messages);
  setLoadingDelay(panel.layout?.loadingDelay);
  const theme = useTheme(panel.theme as never, panel.mode);
  const [, , choice] = theme;
  useSavedChoice(panel.mode);
  const firstDraw = useFirstDraw(panel.theme as never, wantedMode(panel.theme as never, choice));
  const badges = useBadges(panel);
  const items = panel.menu.map((m) => ({
    name: m.name, label: m.label, href: m.href, current: m.name === current,
    icon: m.icon || undefined, group: m.group || undefined, badge: badges[m.name],
  }));
  const shell = useMemo(() => kitPanel(panel), [panel]);
  useExpiredVisits(path);
  // A plugin whose ui app.tsx doesn't pass to larakit({ plugins }) is named once in the console.
  useEffect(() => { missingPlugins(panel.plugins); }, [panel.plugins]);
  // A link or bookmark of the old panel opens the page at its real address, also a `#/...` link on this page.
  useEffect(() => {
    const go = () => { const to = hashAddress(location.hash, path); if (to) router.visit(to, { replace: true }); };
    go();
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, [path]);
  void title;
  return (
    <LarakitProvider value={kit}>
      <I18nProvider locale={panel.locale} dir={panel.dir} messages={panel.messages}>
        <div className="larakit" data-lk-theme={wantedMode(panel.theme as never, choice)} {...firstDraw} dir={panel.dir} lang={panel.locale} onClickCapture={follow(path)}>
          <Shell panel={shell} theme={theme} items={items} name={current ?? ''} onTenantChange={chooseTenant}>
            {panel.preview && <PreviewBar label={panel.preview.label} />}
            {children}
          </Shell>
          <Notices />
          <FlashMessage />
        </div>
      </I18nProvider>
    </LarakitProvider>
  );
}

/** A visit sent again after a stale token, with a new one: a second stale token is a session that ended. */
const again = 'X-Larakit-Again';

/**
 * An Inertia visit that a stale token turned away (see tokenMismatch) is sent once more with a new one, as the kit's JSON requests
 * are. When that is turned away too, the session has ended: the page stays and says so, instead of Inertia's modal
 * with the framework's page. Every other answer that isn't a page is left to Inertia: the panel's own 403, 404 and
 * 500 are pages (larakit/Error), and a failure in debug mode is the framework's page, which Inertia shows over this one.
 */
function useExpiredVisits(path: string) {
  useEffect(() => {
    let last: (NonNullable<Parameters<typeof router.visit>[1]> & { url: URL }) | undefined;
    const offBefore = router.on('before', (e) => { last = e.detail.visit as never; });
    const offException = router.on('httpException', (e) => {
      const { status, headers } = e.detail.response;
      if (!tokenMismatch(status, headers['x-csrf-error']) || headers['x-inertia']) return;
      e.preventDefault();
      const visit = last;
      if (!visit || visit.headers?.[again]) { complain(t('page.sessionExpired')); return; }
      // Any answer of the panel brings a new token.
      void fetch(path + '/api/panel', { headers: { Accept: 'application/json' } }).catch(() => undefined).then(() => {
        const { url, ...options } = visit;
        router.visit(url.pathname + url.search + url.hash, { ...options, headers: { ...visit.headers, [again]: '1' } });
      });
    });
    return () => { offBefore(); offException(); };
  }, [path]);
}

/**
 * Switches the tenant: the server keeps it in the session, then the page is visited again without keeping its state,
 * so the list, the widgets and the record that it shows are all the new tenant's.
 */
async function chooseTenant(id: string) {
  try {
    await setTenant(id);
  } catch (e) {
    complain(fail(e));
    throw e;
  }
  router.visit(location.pathname + location.search, { preserveState: false, preserveScroll: true });
}

/**
 * Where an address of the old panel (0.4 and before), which kept the page after `#`, is now: `/admin#/orders/7/edit`
 * is `/admin/orders/7/edit`, `#/orders/new` is `/orders/create` and `#/orders/7/pages/history` is
 * `/orders/7/history`. Anything else after `#`, such as `#main`, is not an old address: undefined. The old panel is gone,
 * but bookmarks, mails and links in other apps that point into it still land on the page they meant.
 */
export function hashAddress(hash: string, path: string): string | undefined {
  if (!hash.startsWith('#/')) return undefined;
  const [where, query] = [hash.slice(1).split('?')[0], hash.includes('?') ? hash.slice(hash.indexOf('?')) : ''];
  const parts = where.split('/').filter(Boolean);
  if (parts.length === 2 && parts[1] === 'new') parts[1] = 'create';
  if (parts.length === 4 && parts[2] === 'pages') parts.splice(2, 1);
  return path + (parts.length ? '/' + parts.join('/') : '') + query;
}

/** Says whose eyes the panel is seen through while a role is previewed, with the way back. */
function PreviewBar({ label }: { label: string }) {
  const t = useT();
  return (
    <div role="status" data-lk="preview-bar" className="callout tone-warning mb-4 flex flex-wrap items-center gap-3 border p-3 text-sm">
      <Icon name="eye" className="size-4 shrink-0" /><span className="min-w-0 flex-1">{t('roles.previewing', { role: label })}</span>
      <button type="button" data-lk="end-preview" className="btn" onClick={() => void setPreviewRole('')}>{t('roles.endPreview')}</button>
    </div>
  );
}

/** The panel as the kit's shell reads it: its screens are the menu's, with their badges and search. */
export function kitPanel(panel: Larakit['panel']) {
  const resources = panel.menu.filter((m) => m.name !== 'dashboard').map((m) => ({
    name: m.name, label: m.label, icon: m.icon, group: m.group,
    globalSearch: (m as { globalSearch?: boolean }).globalSearch, badge: (m as { badge?: boolean }).badge,
    columns: [], fields: [], actions: [], view: true,
  }));
  return { ...panel, resources, pages: [], dashboard: [] } as never;
}

/** The numbers next to the screens of the menu that show one, read again after a change. */
function useBadges(panel: Larakit['panel']): Record<string, number> {
  const [badges, setBadges] = useState<Record<string, number>>({});
  const wanted = panel.menu.some((m) => (m as { badge?: boolean }).badge);
  useEffect(() => {
    if (!wanted) return;
    let ask = 0;
    const read = () => { const n = ++ask; api<{ badges: Record<string, number> }>('/badges').then((b) => { if (n === ask) setBadges(b.badges ?? {}); }).catch(() => {}); };
    read();
    addEventListener(changed, read);
    const off = router.on('success', read);
    return () => { removeEventListener(changed, read); off(); };
  }, [wanted, panel]);
  return badges;
}

/**
 * A link to another page of the panel is an Inertia visit, so the layout stays. Files, exports, new tabs and
 * other sites load as links do.
 */
function follow(path: string) {
  return (e: MouseEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest?.('a');
    if (!a || !a.href || a.target || a.hasAttribute('download') || a.dataset.native !== undefined) return;
    const to = new URL(a.href, location.href);
    if (to.origin !== location.origin || !(to.pathname === path || to.pathname.startsWith(path + '/'))) return;
    if (to.pathname.startsWith(path + '/api/') || to.pathname === path + '/logout') return;
    if (to.pathname === location.pathname && to.search === location.search && to.hash) return;
    e.preventDefault();
    router.visit(to.pathname + to.search + to.hash);
  };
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
                <Link href={item.href} aria-current={item.current ? 'page' : undefined} className={'block rounded-(--lk-radius) px-2 py-1.5 text-sm ' + (item.current ? 'bg-[color-mix(in_srgb,var(--lk-border)_70%,transparent)] font-medium' : 'text-(--lk-muted) hover:bg-[color-mix(in_srgb,var(--lk-border)_42%,transparent)]')}>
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

/** What the server flashed after a save or an action, as the panel's other messages show. */
function FlashMessage() {
  const flash = (usePage() as unknown as { flash?: { larakit?: Flash } }).flash?.larakit;
  useEffect(() => {
    if (!flash?.message) return;
    if (flash.type === 'danger') complain(flash.message);
    else say(flash.message);
  }, [flash]);
  return null;
}
