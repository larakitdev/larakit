import { Fragment, useContext, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { api, currentPanelPath, fail, type Link, type Notification, type NotificationAction, type Panel, type TenantInfo } from './api';
import { Btn, LinkBtn, postLink } from './button';
import { ActionBtn } from './create';
import { Menu } from './filters';
import { TONES, useBrowserState } from './hooks';
import { useT } from './i18n';
import { Icon } from './icons';
import { complain, sure } from './notice';
import { bars, Guard, PanelHookContext, RenderHook, replaces, Slot, type Parts } from './plugins';
import type { useTheme } from './theme';
import { shown } from './cell';
import { Search, searchable } from './search';
import { LayoutPart } from '../components';

type Theme = ReturnType<typeof useTheme>;
type Place = 'topbar' | 'side';

/** A link to another site opens in a new tab. */
function Anchor({ link: l, className, children, title }: { link: Link; className: string; children: ReactNode; title?: string }) {
  if (l.post) return <button type="button" className={className} title={title} onClick={() => void postLink(l.href)}>{children}</button>;
  const out = l.href.startsWith('https://') ? { target: '_blank', rel: 'noreferrer' } : {};
  return <a href={l.href} className={className} title={title} {...out}>{children}</a>;
}

const initials = (name: string) => name.trim().split(/\s+/).filter(Boolean).map((w) => [...w][0]).filter((_, i, all) => i === 0 || i === all.length - 1).join('').toUpperCase();

function Avatar({ panel }: { panel: Panel }) {
  const { name, avatar } = panel.user!, [bad, setBad] = useState(false);
  return avatar && !bad ? <img src={avatar} alt="" className="size-8 shrink-0 rounded-full object-cover" onError={() => setBad(true)} />
    : <span aria-hidden="true" className="avatar grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold">{initials(name)}</span>;
}

function Modes({ theme: [, choose, choice] }: { theme: Theme }) {
  const t = useT();
  return <div role="group" aria-label={t('theme.label')} data-lk="mode" className="grid grid-cols-3 gap-1">
    {([['light', t('theme.light'), 'sun'], ['dark', t('theme.dark'), 'moon'], ['system', t('theme.system'), 'screen']] as const).map(([m, label, icon]) =>
      <button key={m} type="button" data-name={m} title={label} aria-label={label} aria-pressed={choice === m} className="tool seg mx-0 w-full" onClick={() => choose(m)}><Icon name={icon} /></button>)}
  </div>;
}

function UserMenu({ panel, theme, place, rail }: { panel: Panel; theme: Theme; place: Place; rail: boolean }) {
  const t = useT();
  const user = panel.user!, wide = place === 'side' && !rail;
  return <Menu name="user" title={t('user.menu')} width={240} button={wide ? 'tool w-full justify-start gap-3 px-2' : 'avatar-btn rounded-full'} pad="p-2"
    label={<><Avatar panel={panel} />{wide && <span className="min-w-0 flex-1 text-left"><span className="block truncate text-sm font-semibold">{user.name}</span>{user.detail && <span className="muted block truncate text-xs">{user.detail}</span>}</span>}</>}>
    <div className="border-b px-2 pb-3"><p className="truncate text-sm font-semibold">{user.name}</p>{user.detail && <p className="muted truncate text-xs">{user.detail}</p>}</div>
    {panel.theme.mode === 'system' && <div className="border-b py-2"><Modes theme={theme} /></div>}
    {(panel.userMenu ?? []).length > 0 && <ul className="pt-2">{panel.userMenu!.map((l) => <li key={l.label}><Anchor link={l} className="menu-item">{l.icon && <Icon name={l.icon} className="muted size-5" />}{l.label}</Anchor></li>)}</ul>}
  </Menu>;
}

const ago = (at: string) => shown(at, { format: 'since' });

export function Bell({ poll, unread: canUnread = false, delete: canDelete = false }: NonNullable<Panel['notifications']>) {
  const t = useT();
  const [list, setList] = useState<Notification[]>(), [unread, setUnread] = useState(0), [problem, setProblem] = useState('');
  const take = (a: { data: Notification[]; unread: number }) => { setList(a.data); setUnread(a.unread); setProblem(''); };
  const asked = useRef(0), box = useRef<HTMLDivElement>(null), pressed = useRef<number>(undefined);
  // An older answer must not undo a newer one.
  const ask = (work: Promise<{ data: Notification[]; unread: number }>) => {
    const mine = ++asked.current;
    return work.then((a) => { if (mine === asked.current) take(a); }, (e) => { if (mine === asked.current) setProblem(fail(e)); });
  };
  const load = () => ask(api('/notifications'));
  const change = (what: 'read' | 'unread' | 'delete', body: { ids: string[] } | { all: true }, line?: number) => {
    pressed.current = line;
    return ask(api('/notifications/' + what, 'POST', body));
  };
  const [busy, setBusy] = useState(false);
  /** Runs a button on the server. A question closes the menu, so it opens again afterwards. */
  const act = async (n: Notification, a: NotificationAction, line: number) => {
    if (busy) return;
    const menu = box.current?.closest<HTMLElement>('[popover]');
    const again = () => { if (a.confirm && menu?.isConnected && !menu.matches(':popover-open')) menu.showPopover(); };
    setBusy(true);
    try {
      if (a.confirm && !await sure(a.confirm, a.label, a.color === 'danger')) return again();
      pressed.current = line;
      const mine = ++asked.current, answer = await api<{ data: Notification[]; unread: number }>('/notifications/act', 'POST', { id: n.id, action: a.name });
      if (mine === asked.current) take(answer);
      again();
    } catch (e) {
      // An open menu covers the page's messages, so it shows the problem itself.
      if (box.current) setProblem(fail(e)); else complain(fail(e));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    load();
    if (!poll) return;
    const t = setInterval(() => { if (!document.hidden) load(); }, poll * 1000);
    return () => clearInterval(t);
  }, [poll]);
  // A button that went away with what it did leaves the focus to the line in its place, or to the heading.
  useEffect(() => {
    const line = pressed.current;
    pressed.current = undefined;
    if (line === undefined || !box.current || document.activeElement !== document.body) return;
    const lines = box.current.querySelectorAll('[data-lk="notification"]');
    const next = line < 0 ? null : lines[Math.min(line, lines.length - 1)]?.querySelector<HTMLElement>('a, button');
    (next ?? box.current.querySelector<HTMLElement>('[data-lk="notifications-title"]'))?.focus();
  }, [list]);
  const line = (n: Notification) => <>
    <span className={'grid size-9 shrink-0 place-items-center rounded-full ' + (n.color && TONES.includes(n.color) ? 'tone-' + n.color : 'tone-gray')}><Icon name={n.icon || 'bell'} className="size-5" /></span>
    <span className="min-w-0 flex-1"><span className={'block text-sm break-words ' + (n.read ? '' : 'font-semibold')}>{n.title}{!n.read && <span className="sr-only"> {t('notifications.unreadTag')}</span>}</span>{n.body && <span className="muted block text-sm break-words">{n.body}</span>}<span className="muted block text-xs">{ago(n.at)}</span></span>
  </>;
  return <Menu name="notifications" title={unread ? t('notifications.unread', { count: unread }) : t('notifications.title')} width={380} button="tool relative" pad="p-0" onOpen={load}
    label={<><Icon name="bell" />{unread > 0 && <span data-lk="unread" className="count">{unread > 99 ? '99+' : unread}</span>}</>}>
    <div ref={box}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-3"><p data-lk="notifications-title" tabIndex={-1} className="mr-auto font-semibold outline-none">{t('notifications.title')}</p>
        {unread > 0 && <button type="button" data-lk="read-all" className="text-sm underline" onClick={() => change('read', { all: true }, -1)}>{t('notifications.markAll')}</button>}
        {canDelete && !!list?.length && <button type="button" data-lk="clear-all" className="text-sm underline" onClick={() => change('delete', { all: true }, -1)}>{t('notifications.clearAll')}</button>}</div>
      {problem && <p role="alert" className="danger px-4 py-3 text-sm">{problem}</p>}
      {list?.length === 0 ? <div className="px-4 py-10 text-center"><Icon name="bell" className="muted mx-auto mb-2 size-8" /><p className="text-sm font-semibold">{t('notifications.empty')}</p><p className="muted text-sm">{t('notifications.emptyHint')}</p></div>
        : <ul data-lk="notification-list" className="divide-y">{list?.map((n, i) => {
          const seen = () => { if (!n.read) change('read', { ids: [n.id] }, i); }, look = 'menu-line flex w-full items-start gap-3 py-3 pl-4 text-left';
          const mark = n.read ? t('notifications.markUnread') : t('notifications.markOne');
          return <li key={n.id} data-lk="notification" data-unread={!n.read || undefined} className="notification flex items-stretch"><div className="min-w-0 flex-1">{n.href ? <a href={n.href} className={look} onClick={seen} {...(n.href.startsWith('https://') ? { target: '_blank', rel: 'noreferrer' } : {})}>{line(n)}</a>
            : n.read ? <div className={look}>{line(n)}</div> : <button type="button" className={look} title={t('notifications.markOne')} onClick={seen}>{line(n)}</button>}
            {!!n.actions?.length && <div data-lk="notification-actions" className="flex flex-wrap gap-2 ps-16 pb-3">{n.actions.map((a, k) => a.href
              ? <span key={k} className="contents" onClick={a.keepUnread ? undefined : seen}><LinkBtn styled link={{ label: a.label, href: a.href, icon: a.icon ?? '', color: a.color, size: 'xs', post: false }} dataLk="notification-link" /></span>
              : <Btn key={k} dataLk={'notification-action-' + a.name} label={a.label} icon={a.icon} color={a.color} size="xs" disabled={busy} onClick={() => void act(n, a, i)} />)}</div>}</div>
            <span className="flex shrink-0 items-start py-2 pr-2">
              {(!n.read || canUnread) && <button type="button" data-lk={n.read ? 'mark-unread' : 'mark-read'} className="line-btn" title={mark} aria-label={`${mark}: ${n.title}`} onClick={() => change(n.read ? 'unread' : 'read', { ids: [n.id] }, i)}><span aria-hidden="true" className="line-dot size-2.5 rounded-full" /></button>}
              {canDelete && <button type="button" data-lk="delete-notification" className="line-btn" title={t('form.remove')} aria-label={t('form.removeItem', { label: n.title })} onClick={() => change('delete', { ids: [n.id] }, i)}><Icon name="x" className="size-4" /></button>}
            </span></li>;
        })}</ul>}
    </div>
  </Menu>;
}

/** The buttons of plugins and the panel, the bell and the user menu. */
function Tools({ panel, theme, place, rail = false }: { panel: Panel; theme: Theme; place: Place; rail?: boolean }) {
  const t = useT();
  const [mode, choose] = theme;
  const hookCtx = useContext(PanelHookContext);
  const buttons = <>
    <RenderHook name="topbar.before-search" place={place} />
    {searchable(panel) && <Search panel={panel} wide={place === 'topbar'} />}
    <RenderHook name="topbar.after-search" place={place} />
    {bars(panel).map(([type, Part]) => <div key={type} data-lk="bar" data-name={type}><Guard fallback={null}><Part place={place} /></Guard></div>)}
    {panel.links?.map((l) => {
      const styled = !!(l.color || l.variant || l.size || l.badge) && !l.iconOnly;
      return <LinkBtn key={l.label} link={l} styled={styled} className={styled ? undefined : 'tool'} />;
    })}
    {panel.topbarActions?.map((a) => (
      <ActionBtn
        key={a.name}
        action={a}
        url={`/topbar/actions/${encodeURIComponent(a.name)}`}
        dataLk={'topbar-action-' + a.name}
        onDone={hookCtx?.reload}
      />
    ))}
    {!panel.user && panel.theme.mode === 'system' && <button type="button" data-lk="mode" className="tool" title={mode === 'dark' ? t('theme.toLight') : t('theme.toDark')} aria-label={mode === 'dark' ? t('theme.toLight') : t('theme.toDark')} onClick={() => choose(mode === 'dark' ? 'light' : 'dark')}><Icon name={mode === 'dark' ? 'sun' : 'moon'} /></button>}
    {panel.notifications && <Bell {...panel.notifications} />}
  </>;
  const user = panel.user && <UserMenu panel={panel} theme={theme} place={place} rail={rail} />;
  if (place === 'side') return <div data-lk="tools" className={'mt-auto flex flex-col gap-1 border-t p-3 ' + (rail ? 'items-center' : '')}><div className={'flex flex-wrap gap-1 empty:hidden ' + (rail ? 'flex-col items-center' : 'items-center')}>{buttons}<RenderHook name="topbar.end" place={place} /></div>{user}</div>;
  return <div data-lk="tools" className="flex shrink-0 items-center gap-1 sm:gap-2">{buttons}{user}<RenderHook name="topbar.end" place={place} /></div>;
}

function Brand({ panel, mode, rail }: { panel: Pick<Panel, 'name' | 'logo' | 'logoDark'>; mode: string; rail?: boolean }) {
  const logo = mode === 'dark' ? panel.logoDark || panel.logo : panel.logo;
  return <LayoutPart part="brand" Default={KitBrand} props={{ name: panel.name, logo: logo || undefined, href: currentPanelPath() || '/', rail } as never} />;
}

/** Larakit's brand: the logo, or the name, or its first letter in the narrow menu. */
function KitBrand({ name, logo, href, rail }: { name: string; logo?: string; href: string; rail?: boolean }) {
  return <a href={href} data-lk="brand" title={rail ? name : undefined} className="flex min-w-0 items-center text-lg font-bold">{rail ? <span className="avatar grid size-9 place-items-center rounded-lg text-sm">{[...name][0]}<span className="sr-only">{name}</span></span> : logo ? <img src={logo} alt={name} className="h-8 max-w-full" /> : <span className="truncate">{name}</span>}</a>;
}

function TenantBadge({ tenant }: { tenant: TenantInfo }) {
  const [bad, setBad] = useState(false);
  if (tenant.avatar && !bad) {
    return <img src={tenant.avatar} alt="" className="size-7 shrink-0 rounded-[calc(var(--lk-radius)*0.75)] object-cover" onError={() => setBad(true)} />;
  }
  const isTone = !!tenant.color && TONES.includes(tenant.color);
  const customColor = tenant.color && !isTone ? tenant.color : undefined;
  return (
    <span
      aria-hidden="true"
      className={'grid size-7 shrink-0 place-items-center rounded-[calc(var(--lk-radius)*0.75)] text-xs font-semibold ' + (isTone ? 'tone-' + tenant.color : customColor ? 'text-white' : 'avatar')}
      style={customColor ? { backgroundColor: customColor } : undefined}
    >
      {initials(tenant.name) || '?'}
    </span>
  );
}

function DefaultTenantSwitcher({ tenants, active, onChange, rail = false }: Parts['tenantSwitcher']) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = active ?? tenants[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open]);

  if (!current) return null;

  const moveFocus = (dir: 1 | -1 | 'first' | 'last') => {
    const items = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    if (items.length === 0) return;
    const idx = items.indexOf(document.activeElement as HTMLButtonElement);
    const nextIdx = dir === 'first' ? 0 : dir === 'last' ? items.length - 1 : (idx + dir + items.length) % items.length;
    items[nextIdx]?.focus();
  };

  const onListKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveFocus(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveFocus(-1); }
    else if (e.key === 'Home') { e.preventDefault(); moveFocus('first'); }
    else if (e.key === 'End') { e.preventDefault(); moveFocus('last'); }
  };

  return (
    <div ref={wrapRef} data-lk="tenant-switcher" className="relative">
      <button
        ref={triggerRef}
        type="button"
        data-lk="tenant-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t('tenant.switch')}: ${current.name}`}
        title={rail ? current.name : t('tenant.switch')}
        className={'tenant-btn flex items-center border ' + (rail ? 'size-10 justify-center p-0' : 'w-full gap-2.5 px-2.5 py-1.5 text-start')}
        onClick={() => setOpen((was) => !was)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => moveFocus('first'));
          }
        }}
      >
        <TenantBadge tenant={current} />
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span data-lk="tenant-name" className="block truncate text-sm font-semibold leading-tight">{current.name}</span>
              {current.slug && <span className="muted block truncate text-xs leading-tight">{current.slug}</span>}
            </span>
            <Icon name="chevrons-up-down" className="muted size-4 shrink-0" />
          </>
        )}
      </button>
      {open && (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          data-lk="tenant-menu"
          aria-label={t('tenant.label')}
          className="surface tenant-menu absolute start-0 top-full z-50 mt-1.5 min-w-56 w-full border p-1.5 shadow-lg"
          onKeyDown={onListKeyDown}
        >
          {tenants.map((tenant) => {
            const selected = tenant.id === current.id;
            return (
              <button
                key={tenant.id}
                type="button"
                role="option"
                data-lk="tenant-option"
                data-tenant-id={tenant.id}
                aria-selected={selected}
                className={'menu-item flex w-full items-center gap-2.5 px-2 py-1.5 text-start ' + (selected ? 'bg-[var(--lk-accent)] text-[var(--lk-on-accent)]' : '')}
                onClick={() => {
                  setOpen(false);
                  if (tenant.id !== current.id) onChange(tenant);
                  triggerRef.current?.focus();
                }}
              >
                <TenantBadge tenant={tenant} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium leading-tight">{tenant.name}</span>
                  {tenant.slug && <span className={'block truncate text-xs leading-tight ' + (selected ? 'opacity-80' : 'muted')}>{tenant.slug}</span>}
                </span>
                {selected && <Icon name="check" className="ms-auto size-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Nav({ name, items, layout, mode, rail = false, logo, logoDark, collapsible, tenantSwitcher }: Parts['nav']) {
  const t = useT();
  const top = layout === 'top', groups = [...new Set(items.map((i) => i.group ?? ''))].sort((a, b) => Number(a !== '') - Number(b !== ''));
  const brand = <Brand panel={{ name, logo: logo ?? '', logoDark: logoDark ?? '' }} mode={mode} rail={rail} />;
  // Groups folded away, remembered by the browser. The narrow menu and the top menu show every group.
  const [folded, setFolded] = useBrowserState<string[]>([], () => { try { return JSON.parse(localStorage.getItem(foldedKey()) ?? '[]'); } catch { return []; } });
  const folds = !!collapsible && !top && !rail;
  const fold = (g: string) => {
    const now = folded.includes(g) ? folded.filter((x) => x !== g) : [...folded, g];
    setFolded(now);
    try { localStorage.setItem(foldedKey(), JSON.stringify(now)); } catch { /* It is forgotten, nothing else. */ }
  };
  return <nav data-lk="nav" aria-label={t('nav.main')} className={top ? 'flex min-w-0 flex-1 items-center gap-4' : 'flex min-h-0 flex-col'}>
    <div className={top ? 'max-w-40 shrink-0' : 'flex h-14 shrink-0 items-center ' + (rail ? 'justify-center' : 'px-5')}>{brand}</div>
    {!top && <RenderHook name="sidebar.header" place="side" className={rail ? 'flex flex-col items-center gap-1 px-2 pb-2' : 'flex flex-col gap-2 px-3 pb-2'} />}
    {tenantSwitcher && (top ? <div className="shrink-0">{tenantSwitcher}</div> : <div className={'shrink-0 pb-2 ' + (rail ? 'flex justify-center px-2' : 'px-3')}>{tenantSwitcher}</div>)}
    <div className={top ? 'flex min-w-0 items-center gap-1 overflow-x-auto p-1' : 'min-h-0 flex-1 overflow-y-auto p-3'}>
      {!top && <RenderHook name="sidebar.nav.start" place="side" className="mb-2 flex flex-col gap-1" />}
      {groups.map((g, n) => <Fragment key={g}>
        {g && !top && (rail ? n > 0 && <div className="mx-2 my-3 border-t" /> : folds
          ? <button type="button" data-lk="nav-group" aria-expanded={!folded.includes(g)} className={'nav-group muted flex w-full items-center gap-1 rounded-md px-3 pb-1.5 text-left text-[11px] font-semibold uppercase tracking-[0.06em] ' + (n ? 'pt-5' : 'pt-1')} onClick={() => fold(g)}>
            <span className="flex-1">{g}</span><Icon name="down" className={'size-3.5 transition-transform motion-reduce:transition-none ' + (folded.includes(g) ? '-rotate-90' : '')} /></button>
          : <p data-lk="nav-group" className={'muted px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] ' + (n ? 'pt-5' : 'pt-1')}>{g}</p>)}
        {items.filter((i) => (i.group ?? '') === g && !(folds && g && folded.includes(g))).map((i) => <a data-lk="nav-item" data-name={i.name} key={i.name} href={i.href} title={rail ? i.label : undefined} aria-current={i.current ? 'page' : undefined} className={'navlink flex items-center gap-2.5 text-sm font-medium whitespace-nowrap aria-[current]:font-semibold ' + (rail ? 'mb-0.5 justify-center p-2.5' : top ? 'px-3 py-1.5' : 'mb-0.5 px-3 py-1.5')}>
          {i.icon ? <Icon name={i.icon} className="size-4.5" /> : rail ? <span aria-hidden="true" className="grid size-4.5 place-items-center font-semibold">{[...i.label][0]}</span> : null}<span className={rail ? 'sr-only' : 'truncate'}>{i.label}</span>
          {i.badge ? <span data-lk="nav-badge" className={'badge tone-gray shrink-0 px-1.5 text-xs font-semibold tabular-nums ' + (rail ? 'sr-only' : 'ml-auto')}>{i.badge > 999 ? '999+' : i.badge}</span> : null}</a>)}
      </Fragment>)}
      {!top && <RenderHook name="sidebar.nav.end" place="side" className="mt-2 flex flex-col gap-1" />}
    </div>
  </nav>;
}

const Bar = ({ start, Tools }: Parts['topbar']) => <div data-lk="topbar" className="flex h-14 items-center gap-3 border-b px-4 sm:px-6"><div className="mr-auto flex min-w-0 items-center gap-2">{start}</div><Tools /></div>;

const key = () => `larakit:${currentPanelPath()}:rail`, foldedKey = () => `larakit:${currentPanelPath()}:folded`;
const narrow = typeof matchMedia === 'function' ? matchMedia('(width < 48rem)') : null;

/** Everything around a page. */
export function Shell({ panel, theme, items, name, onTenantChange, children }: { panel: Panel; theme: Theme; items: Parts['nav']['items']; name: string; onTenantChange?: (tenantId: string) => Promise<unknown> | void; children: ReactNode }) {
  const [mode, choose] = theme, top = panel.layout.nav === 'top', bar = panel.layout.topbar !== 'off';
  const t = useT();
  const [small, setSmall] = useBrowserState(false, () => narrow?.matches ?? false), [open, setOpen] = useState(false);
  const [kept, setKept] = useBrowserState(false, () => { try { return localStorage.getItem(key()) === '1'; } catch { return false; } });
  const opener = useRef<HTMLButtonElement>(null), side = useRef<HTMLElement>(null);
  useEffect(() => {
    const change = () => { setSmall(narrow?.matches ?? false); setOpen(false); }, shut = () => setOpen(false);
    narrow?.addEventListener('change', change); addEventListener('hashchange', shut);
    return () => { narrow?.removeEventListener('change', change); removeEventListener('hashchange', shut); };
  }, []);
  const drawer = small && open;
  useEffect(() => {
    if (!drawer) return;
    side.current?.querySelector<HTMLElement>('a, button')?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', esc);
    return () => { removeEventListener('keydown', esc); opener.current?.focus(); };
  }, [drawer]);
  // A plugin's menu does not know about the narrow form.
  const free = !replaces('nav', panel), rail = !small && free && kept;
  const turn = () => { setKept(!kept); try { localStorage.setItem(key(), kept ? '' : '1'); } catch { /* It is forgotten, nothing else. */ } };
  const tenancy = panel.tenancy;
  const tenants = tenancy?.enabled ? tenancy.tenants : [];
  // The server says which tenant the page shows (the session's choice), so a page drawn on the server shows the same
  // one. A choice shows at once while the page is visited again, and is let go when the server refuses it.
  const [chosenTenant, setChosenTenant] = useState<string | null>(null);
  useEffect(() => setChosenTenant(null), [tenancy?.active]);
  const activeTenant = tenants.find((item) => item.id === (chosenTenant ?? tenancy?.active)) ?? tenants[0];
  const switchTenant = (tenant: TenantInfo) => {
    setChosenTenant(tenant.id);
    void Promise.resolve(onTenantChange?.(tenant.id)).catch(() => setChosenTenant(null));
  };
  // A menu that is not Larakit's (a plugin's, or the application's own nav part) doesn't know the switcher, so it
  // goes above that menu.
  const ownNav = !free || !!(panel as { parts?: Record<string, string> }).parts?.nav;
  const tenantSwitcher = tenancy?.enabled && tenants.length > 0
    ? <Slot part="tenantSwitcher" own={DefaultTenantSwitcher} props={{ tenants, active: activeTenant, onChange: switchTenant, rail }} />
    : undefined;
  const nav = (layout: 'side' | 'top') => <Slot part="nav" own={Nav} props={{ name: panel.name, items, layout, mode, onMode: panel.theme.mode === 'system' ? () => choose(mode === 'dark' ? 'light' : 'dark') : undefined, rail, logo: panel.logo, logoDark: panel.logoDark, collapsible: panel.layout.groups === 'collapsible', tenantSwitcher: ownNav ? undefined : tenantSwitcher }} />;
  const toggle = small ? <button ref={opener} type="button" data-lk="menu" className="tool -ms-2" aria-label={t('nav.open')} aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" /></button>
    : free && <button type="button" data-lk="rail" className="tool" title={rail ? t('nav.widen') : t('nav.narrow')} aria-label={rail ? t('nav.widen') : t('nav.narrow')} aria-expanded={!rail} onClick={turn}><Icon name="side" /></button>;
  const outerHookCtx = useContext(PanelHookContext);
  const hookCtx = useMemo(() => outerHookCtx ?? { panel, screen: name }, [outerHookCtx, panel, name]);
  // While a person types in a field, the tools must not start anew.
  const ToolsHere = useStable(() => <Tools panel={panel} theme={theme} place="topbar" />);
  const main = (
    <main data-lk="main" data-name={name} className={'w-full min-w-0 p-4 sm:p-8 ' + (panel.layout.width === 'narrow' ? 'mx-auto max-w-5xl' : '')}>
      <RenderHook name="content.start" className="mb-4 flex flex-col gap-3" />
      {children}
      <RenderHook name="content.end" className="mt-4 flex flex-col gap-3" />
    </main>
  );
  if (top && !small) return (
    <PanelHookContext value={hookCtx}>
      <div data-lk="panel" data-nav="top" data-topbar={panel.layout.topbar} data-width={panel.layout.width} className="flex min-h-screen flex-col">
        <RenderHook name="body.start" className="flex flex-col gap-2" />
        <header className="surface-fill sticky top-0 z-20"><Slot part="topbar" own={Bar} props={{ start: <>{nav('top')}{ownNav && tenantSwitcher}<RenderHook name="topbar.start" place="topbar" /></>, Tools: ToolsHere }} /></header>
        <div className="flex-1">{main}</div>
        <RenderHook name="body.end" className="flex flex-col gap-2" />
      </div>
    </PanelHookContext>
  );
  const start = <>{toggle}{small && <Brand panel={panel} mode={mode} />}<RenderHook name="topbar.start" place="topbar" /></>;
  return (
    <PanelHookContext value={hookCtx}>
      <div data-lk="panel" data-nav={panel.layout.nav} data-topbar={panel.layout.topbar} data-width={panel.layout.width} className="flex min-h-screen flex-col">
        <RenderHook name="body.start" className="flex flex-col gap-2" />
        <div className="min-w-0 flex-1 md:flex">
          {drawer && <div aria-hidden="true" className="fixed inset-0 z-30 bg-black/50" onClick={() => setOpen(false)} />}
          <aside ref={side} data-lk="side" data-rail={rail || undefined} role={drawer ? 'dialog' : undefined} aria-modal={drawer || undefined} aria-label={drawer ? t('nav.main') : undefined} inert={small && !open}
            className={'surface-fill z-40 flex h-dvh shrink-0 flex-col border-e ' + (small ? 'fixed inset-y-0 start-0 w-72 max-w-[85vw] transition-transform motion-reduce:transition-none ' + (open ? '' : '-translate-x-full rtl:translate-x-full') : 'sticky top-0 ' + (rail ? 'w-18' : 'w-64'))}>
            {ownNav && tenantSwitcher && <div className="shrink-0 px-3 pt-3 pb-1">{tenantSwitcher}</div>}
            <div className="flex min-h-0 flex-1 flex-col *:min-h-0">{nav('side')}</div>
            {!bar && !small && free && <div className={'flex px-3 pb-2 ' + (rail ? 'justify-center' : '')}>{toggle}</div>}
            {!bar && <Tools panel={panel} theme={theme} place="side" rail={rail} />}
            <RenderHook name="sidebar.footer" place="side" className={rail ? 'flex flex-col items-center gap-1 border-t p-2' : 'flex flex-col gap-2 border-t p-3'} />
          </aside>
          <div className="min-w-0 flex-1" inert={drawer}>
            {bar ? <header className="surface-fill sticky top-0 z-20"><Slot part="topbar" own={Bar} props={{ start, Tools: ToolsHere }} /></header>
              : small && <header data-lk="topbar" className="surface-fill sticky top-0 z-20 flex h-14 items-center gap-2 border-b px-4">{start}</header>}
            {main}
          </div>
        </div>
        <RenderHook name="body.end" className="flex flex-col gap-2" />
      </div>
    </PanelHookContext>
  );
}

/** A component that always draws the newest content and never starts anew. */
function useStable(draw: () => ReactNode) {
  const now = useRef(draw);
  now.current = draw;
  return useState(() => () => <>{now.current()}</>)[0];
}
