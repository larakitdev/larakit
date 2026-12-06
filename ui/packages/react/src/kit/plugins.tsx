import * as React from 'react';
import { api as request, type Action, type Button, type ButtonSize, type ButtonVariant, type ColumnEditable, type ColumnSummaries, type Field, type Group, type HookItem, type HookName, type Layout, type Look, type Place, type Panel, type Resource, type Row, type Stat, type SummarySpec, type TenantInfo, type Widget } from './api';
import { Badge, LinkBtn } from './button';
import { ActionBtn } from './create';
import { TONES } from './hooks';
import { t } from './i18n';
import { Icon } from './icons';
import { Bridged } from './bridge';

export type Props = Record<string, unknown>;
export type ColumnProps = { value: unknown; row: Record<string, unknown>; props: Props };
export type FieldProps = { id: string; value: string; onChange: (value: string) => void; invalid: boolean; describedBy?: string; props: Props };
export type WidgetProps = { data: Record<string, unknown> };
/** `path` is what follows the page in the address, `href` makes a link to such a path. */
export type PageProps = { data: Record<string, unknown>; path: string; href: (path?: string) => string; reload: () => void };
export type BarProps = { place: 'topbar' | 'side' };
export type Request = { method?: string; body?: unknown; signal?: AbortSignal };

/** The parts of the UI that a plugin can replace, and what each gets. This is public API: only add to it. */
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
type Replacement<P extends Part> = React.ComponentType<Parts[P] & { Default: React.ComponentType<Parts[P]> }>;
const replaced = new Map<Part, Replacement<never>>();

/** Draws a part of the UI: a plugin's, or Larakit's own when there is none or it breaks. */
export function Slot<P extends Part>({ part, own: Own, props }: { part: P; own: React.ComponentType<Parts[P]>; props: Parts[P] }) {
  const Theirs = replaced.get(part) as React.ComponentType<object> | undefined;
  return Theirs ? <Guard fallback={<Own {...props} />}><Theirs {...{ ...props, Default: Own }} /></Guard> : <Bridged part={part} own={Own} props={props} />;
}

/** All 22 canonical UI render hook names. */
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
] as const;

export type HookProps = { hook: HookName; panel: Panel; screen: string; place?: 'topbar' | 'side' };

export const PanelHookContext = React.createContext<{ panel: Panel; screen: string; reload?: () => void } | null>(null);

/** What a plugin's script gets. This is public API: only add to it. */
export type Api = {
  version: 1;
  React: typeof React;
  column: (name: string, component: React.ComponentType<ColumnProps>) => void;
  field: (name: string, component: React.ComponentType<FieldProps>) => void;
  widget: (name: string, component: React.ComponentType<WidgetProps>) => void;
  page: (name: string, component: React.ComponentType<PageProps>) => void;
  /** A button, or anything small, in the topbar. Without a topbar it is below the side menu. */
  bar: (name: string, component: React.ComponentType<BarProps>) => void;
  hook: (name: HookName, component: React.ComponentType<HookProps>) => void;
  replace: <P extends Part>(part: P, component: Replacement<P>) => void;
  /** Asks one of the plugin's own routes, such as `/hello`. Fails with `status`, `message` and `errors`. */
  api: (path: string, request?: Request) => Promise<unknown>;
};

const parts = {
  column: new Map<string, React.ComponentType<ColumnProps>>(),
  field: new Map<string, React.ComponentType<FieldProps>>(),
  widget: new Map<string, React.ComponentType<WidgetProps>>(),
  page: new Map<string, React.ComponentType<PageProps>>(),
  bar: new Map<string, React.ComponentType<BarProps>>(),
  hook: new Map<HookName, React.ComponentType<HookProps>[]>(),
};
export const bars = () => [...parts.bar];
export const replaces = (part: Part) => replaced.has(part);
export const column = (type: string) => parts.column.get(type);
export const field = (type: string) => parts.field.get(type);
export const widget = (type: string) => parts.widget.get(type);
export const page = (type: string) => parts.page.get(type);

const limit = <T,>(work: Promise<T>) => Promise.race([work, new Promise<never>((_, no) => setTimeout(() => no(new Error(t('page.tooLong'))), 10000))]);

/** Loads every plugin. One that fails is named in the answer, and the panel works without it. */
export async function load(panel: Panel): Promise<string[]> {
  const failed: string[] = [];
  parts.hook.clear();
  await Promise.all(panel.plugins.map(async (p) => {
    if (p.style && !document.querySelector(`link[data-plugin="${p.id}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = p.style; link.dataset.plugin = p.id;
      document.head.appendChild(link);
    }
    if (!p.script) return;
    const own = <T,>(map: Map<string, T>) => (name: string, component: T) => { map.set(p.id + '/' + name, component); };
    const api: Api = { version: 1, React, column: own(parts.column), field: own(parts.field), widget: own(parts.widget), page: own(parts.page), bar: own(parts.bar),
      hook: (name, component) => {
        if (!p.hooks?.includes(name)) throw new Error(`larakit.json does not list "${name}" in hooks.`);
        const list = parts.hook.get(name) ?? [];
        list.push(component);
        parts.hook.set(name, list);
      },
      api: async (path, { method, body, signal } = {}) => {
        // A path such as /../../posts would leave the plugin's own routes.
        if (!path.startsWith('/') || !new URL('http://x/plugins/' + p.id + path).pathname.startsWith('/plugins/' + p.id + '/')) throw new Error('A path starts with / and stays below the plugin.');
        return request('/plugins/' + p.id + path, method, body, signal);
      },
      replace: (part, component) => {
        if (!p.replaces.includes(part)) throw new Error(`larakit.json does not list "${part}" in replaces.`);
        replaced.set(part, component as Replacement<never>);
      } };
    try {
      const start = async () => (await import(/* @vite-ignore */ p.script)).default(api);
      await limit(start());
    } catch (e) { console.error(`Larakit plugin ${p.id}:`, e); failed.push(p.name); }
  }));
  return failed;
}

/** Returns true if a hook has any server-declared items or plugin-registered components. */
export function useHasHook(name: HookName): boolean {
  const ctx = React.useContext(PanelHookContext);
  if (!ctx) return false;
  return (ctx.panel.hooks?.[name]?.length ?? 0) > 0 || (parts.hook.get(name)?.length ?? 0) > 0;
}

function HookItemView({ item, reload }: { item: HookItem; reload?: () => void }) {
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
  return <LinkBtn link={item} styled dataLk="hook-button" />;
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
  const pluginHooks = parts.hook.get(name) ?? [];
  if (serverItems.length === 0 && pluginHooks.length === 0) return null;
  return (
    <div data-lk="hook" data-hook={name} className={className ?? 'inline-flex flex-wrap items-center gap-1.5'}>
      {serverItems.map((item, i) => (
        <HookItemView key={i} item={item} reload={ctx.reload} />
      ))}
      {pluginHooks.map((Component, i) => (
        <Guard key={i} fallback={null}>
          <Component hook={name} panel={ctx.panel} screen={ctx.screen} place={place} />
        </Guard>
      ))}
    </div>
  );
}

/** Shows `fallback` when a plugin's component breaks, so the page around it stays. */
export class Guard extends React.Component<{ fallback: React.ReactNode; children: React.ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(e: unknown) { console.error('Larakit plugin component:', e); }
  render() { return this.state.broken ? this.props.fallback : this.props.children; }
}
