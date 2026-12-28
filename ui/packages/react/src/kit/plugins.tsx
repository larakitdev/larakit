import * as React from 'react';
import { Guard, pluginBars, pluginComponent, pluginHooks, replaced as replacedPart } from '../plugins';
import { type Action, type Button, type ButtonSize, type ButtonVariant, type ColumnEditable, type ColumnSummaries, type Field, type Group, type HookItem, type HookName, type Layout, type Look, type Place, type Panel, type Resource, type Row, type Stat, type SummarySpec, type TenantInfo, type Widget } from './api';
import type { AuthInfo } from './auth';
import { Badge, LinkBtn } from './button';
import { ActionBtn } from './create';
import { TONES } from './hooks';
import { Icon } from './icons';
import { Bridged } from './bridge';

/** The parts of the kit, and what Larakit's drawing of each gets. `Bridged` gives them to the panel's parts. */
export type Parts = {
  nav: { name: string; items: { name: string; label: string; href: string; current: boolean; icon?: string; group?: string; badge?: number }[]; layout: Layout['nav']; mode: 'light' | 'dark'; onMode?: () => void; rail?: boolean; logo?: string; logoDark?: string;
    /** Whether a click on a group's heading folds it away. */
    collapsible?: boolean;
    tenantSwitcher?: React.ReactNode };
  tenantSwitcher: { tenants: TenantInfo[]; active?: TenantInfo; onChange: (tenant: TenantInfo) => void; rail?: boolean };
  /** `start` is the menu or the button that opens it, `Tools` the buttons, the bell and the user menu. */
  topbar: { start: React.ReactNode; Tools: React.ComponentType };
  header: { title: string; description?: string; breadcrumb?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode };
  breadcrumb: { items: { label: string; href?: string; onClick?: () => void; current?: boolean }[] };
  table: { resource: string; columns: { key: string; label: string; type: string; sortable: boolean; align?: 'center' | 'end'; noWrap?: boolean; look?: Look; summaries?: SummarySpec[] }[]; rows: Row[]; loading: boolean; actions: Action[]; sort: string;
    onSort: (key: string) => void; onEdit: (id: string) => void; onView?: (id: string) => void; onAction: (id: string, action: string) => void; Cell: React.ComponentType<{ column: string; row: Row }>;
    /** The pages of each record, in the ⋮ menu: `onPage` opens one. */
    pages?: { name: string; label: string; icon?: string }[]; onPage?: (id: string, page: string) => void;
    /** The chosen ids. `row.can.bulk` says whether a row can be chosen. Without bulk actions nothing can. */
    selected: string[]; onSelect: (ids: string[]) => void; empty: { heading: string; description: string }; striped: boolean; iconActions?: boolean;
    /** How the View and Edit buttons look. */
    viewButton?: Button; editButton?: Button;
    summaries?: Record<string, ColumnSummaries>; sortingColumn?: string;
    group?: { key: string; label: string; dir: 'asc' | 'desc'; collapsible?: boolean } | null;
    reordering?: boolean; onReorder?: (ids: string[]) => void };
  cell: { column: { key: string; label?: string; type: string; props?: Record<string, unknown> | null; look?: Look; editable?: ColumnEditable }; row: Record<string, unknown>; value: unknown; editable?: boolean; onSave?: (value: unknown) => Promise<void> | void };
  badge: { label: string; color?: string; title?: string; value?: string; className?: string; children?: React.ReactNode };
  empty: { heading: string; description: string; resource?: string };
  pagination: { page: number; lastPage: number; perPage: number; perPages: number[]; total: number; from: number; to: number; onPage: (page: number) => void; onPerPage: (perPage: number) => void };
  filters: { resource: Resource; baseUrl?: string; chosen: Record<string, string[]>; words?: boolean; defer?: boolean; layout?: 'popover' | 'above' | 'modal'; aboveOpen?: boolean; onToggleAbove?: () => void; onChange: (chosen: Record<string, string[]>) => void; children?: React.ReactNode };
  form: { resource: string; id: string | null; fields: { key: string; label: string; type: string }[]; Field: React.ComponentType<{ name: string }>;
    /** What the fields hold now, and the errors by field: what the panel's `part("form", ...)` gets. */
    values?: Record<string, unknown>; errors?: Record<string, string>;
    /** Where the fields are: `{field}` or a group with `items`. Only what is shown. `wrong` are the fields with an error. */
    layout: { columns: number; items: Place[]; spans: Record<string, number>; wrong: string[] } };
  field: { field: Field; id: string; errorId: string; value: string | string[] | Record<string, string> | Record<string, unknown>[]; errors?: string[]; disabled?: boolean; required: boolean; children?: React.ReactNode };
  button: { label?: React.ReactNode; icon?: string; color?: string; variant?: ButtonVariant; size?: ButtonSize; danger?: boolean; iconOnly?: boolean; disabled?: boolean; type?: 'button' | 'submit' | 'reset'; className?: string; title?: string; ariaLabel?: string; dataLk?: string; onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; children?: React.ReactNode };
  section: { group: Group; heading?: string; description?: string; collapsible?: boolean; open: boolean; aside?: boolean; compact?: boolean; wrong: boolean; onToggle?: (open: boolean) => void; children: React.ReactNode };
  tabs: { tabs: { heading?: string; icon?: string; badge?: string; badgeColor?: string; wrong: boolean; content: React.ReactNode }[]; active: number; onSelect: (index: number) => void; /** The form's tabs group, whose `.component()` draws them. */ group?: Group };
  modal: { kind: 'form' | 'confirm' | 'ask'; layout?: 'dialog' | 'drawer'; widthClass?: string; titleId?: string; eyebrow?: string; description?: string; dataLk?: string; dataView?: boolean; portal?: boolean; className?: string; onClose: () => void; onCancel?: () => void; onKeyDown?: (e: React.KeyboardEvent) => void; children: React.ReactNode };
  dashboard: { widgets: { name: string; label: string; type: string; wide: boolean }[]; Widget: React.ComponentType<{ name: string }> };
  widget: { widget: Widget; loading: boolean; error: string; stale: boolean; onRetry: () => void; children: React.ReactNode };
  stat: { stat: Stat; href?: string; children?: React.ReactNode };
  toast: { id: number; text: string; bad: boolean; onClose: () => void };
  loading: { kind: 'panel' | 'table' | 'form' | 'widget' | 'page' | 'inline'; widgetType?: string; columns?: number };
};
export type Part = keyof Parts;

/** Draws a part of the UI: the application's or a plugin's (LA-306/LA-319/LA-322), or Larakit's own. */
export function Slot<P extends Part>({ part, own, props }: { part: P; own: React.ComponentType<Parts[P]>; props: Parts[P] }) {
  return <Bridged part={part} own={own} props={props} />;
}

/** All 24 canonical UI render hook names. */
export const HOOKS = [
  'topbar.start',
  'topbar.before-search',
  'topbar.after-search',
  'topbar.end',
  'sidebar.header',
  'sidebar.nav.start',
  'sidebar.nav.end',
  'sidebar.footer',
  'content.start',
  'content.end',
  'page.header.actions.before',
  'page.header.actions.after',
  'table.toolbar.start',
  'table.toolbar.end',
  'table.before',
  'table.after',
  'form.before',
  'form.after',
  'infolist.before',
  'infolist.after',
  'body.start',
  'body.end',
  'auth.login.before',
  'auth.login.after',
] as const;

export type HookProps = { hook: HookName; panel: Panel; screen: string; place?: 'topbar' | 'side' };

export const PanelHookContext = React.createContext<{ panel: Panel; screen: string; reload?: () => void } | null>(null);

type Listed = Panel & { plugins?: import('@larakit/core').PanelPlugin[]; parts?: Record<string, string> };

/** The bars of the panel's plugins, as `stars/ratings`. */
export const bars = (panel: Panel) => pluginBars((panel as Listed).plugins);
/** Whether anything but Larakit draws a part of the layout in this panel. */
export const replaces = (part: Part, panel: Panel) => replacedPart(part, (panel as Listed).plugins, (panel as Listed).parts?.[part]);
export const column = (type: string) => pluginComponent('columns', type);
export const field = (type: string) => pluginComponent('fields', type);
export const widget = (type: string) => pluginComponent('widgets', type);
export const page = (type: string) => pluginComponent('pages', type);
export { Guard };

/** Returns true if a hook has any server-declared items or plugin-registered components. */
export function useHasHook(name: HookName): boolean {
  const ctx = React.useContext(PanelHookContext);
  if (!ctx) return false;
  return (ctx.panel.hooks?.[name]?.length ?? 0) > 0 || pluginHooks(name, (ctx.panel as Listed).plugins).length > 0;
}

/** One of the server's items at a hook. For a `guest`, on the sign-in page, a button is as wide as the card and stays in the tab. */
function HookItemView({ item, reload, guest = false }: { item: HookItem; reload?: () => void; guest?: boolean }) {
  if (item.type === 'action') {
    return (
      <ActionBtn
        action={item.action}
        url={`/hooks/actions/${encodeURIComponent(item.action.name)}`}
        dataLk={'hook-action-' + item.action.name}
        onDone={reload}
      />
    );
  }
  if (item.type === 'badge') {
    const inner = (
      <Badge label={item.label} color={item.color}>
        {item.icon ? (
          <span className="inline-flex items-center gap-1">
            <Icon name={item.icon} className="size-3.5 shrink-0" />
            <span>{item.label}</span>
          </span>
        ) : undefined}
      </Badge>
    );
    if (item.href) {
      const out = item.href.startsWith('https://') ? { target: '_blank', rel: 'noreferrer' } : {};
      return (
        <a href={item.href} data-lk="hook-badge" className="inline-flex items-center hover:opacity-90" {...out}>
          {inner}
        </a>
      );
    }
    return inner;
  }
  if (item.type === 'banner') {
    const tone = item.color ?? 'info';
    const toneClass = TONES.includes(tone) ? `tone-${tone}` : 'tone-info';
    return (
      <div
        role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
        data-lk="hook-banner"
        data-color={tone}
        className={`callout ${toneClass} border p-4`}
      >
        <div className="flex items-start gap-3">
          {item.icon && <Icon name={item.icon} className="callout-icon mt-0.5 size-5 shrink-0" />}
          <div className="min-w-0 flex-1">
            <p data-lk="hook-banner-title" className="text-sm font-semibold">{item.title}</p>
            {item.description && (
              <p data-lk="hook-banner-description" className="callout-desc mt-1 text-sm">{item.description}</p>
            )}
          </div>
        </div>
      </div>
    );
  }
  if (item.type === 'text') {
    const toneClass = item.color && TONES.includes(item.color) ? `tone-text-${item.color}` : 'muted';
    return (
      <span
        data-lk="hook-text"
        data-color={item.color}
        className={`inline-flex items-center gap-1.5 text-sm ${toneClass}`}
      >
        {item.icon && <Icon name={item.icon} className="size-4 shrink-0" />}
        <span>{item.text}</span>
      </span>
    );
  }
  return <LinkBtn link={item} styled dataLk="hook-button" sameTab={guest} className={guest ? 'w-full' : ''} />;
}

/** Renders server-declared hook items and plugin-registered hook components for a named hook location. */
export function RenderHook({
  name,
  place,
  className,
}: {
  name: HookName;
  place?: 'topbar' | 'side';
  className?: string;
}) {
  const ctx = React.useContext(PanelHookContext);
  if (!ctx) return null;
  const serverItems = ctx.panel.hooks?.[name] ?? [];
  const own = pluginHooks(name, (ctx.panel as Listed).plugins);
  if (serverItems.length === 0 && own.length === 0) return null;
  return (
    <div data-lk="hook" data-hook={name} className={className ?? 'inline-flex flex-wrap items-center gap-1.5'}>
      {serverItems.map((item, i) => (
        <HookItemView key={i} item={item} reload={ctx.reload} />
      ))}
      {own.map((Component, i) => (
        <Guard key={i} fallback={null}>
          <Component hook={name as never} panel={ctx.panel} screen={ctx.screen} place={place} />
        </Guard>
      ))}
    </div>
  );
}

/** Renders a hook around the sign-in form: like `RenderHook`, with what the server gives a guest instead of a panel. */
export function GuestHook({ name, info }: { name: 'auth.login.before' | 'auth.login.after'; info: AuthInfo }) {
  const serverItems = info.hooks?.[name] ?? [];
  const own = pluginHooks(name, info.plugins);
  if (serverItems.length === 0 && own.length === 0) return null;
  return (
    <div data-lk="hook" data-hook={name} className={'grid gap-2 ' + (name === 'auth.login.before' ? 'mb-4' : 'mt-4')}>
      {serverItems.map((item, i) => item.type === 'text' || item.type === 'badge' ? (
        <div key={i} className="flex justify-self-center text-center"><HookItemView item={item} guest /></div>
      ) : (
        <HookItemView key={i} item={item} guest />
      ))}
      {own.map((Component, i) => (
        <Guard key={i} fallback={null}>
          <Component hook={name} screen="login" />
        </Guard>
      ))}
    </div>
  );
}
