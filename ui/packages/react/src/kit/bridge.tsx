import { useContext, useMemo, type ComponentType } from 'react';
import type { Column, Row as CoreRow, Widget as CoreWidget } from '@larakit/core';
import { LayoutPart, type LayoutPartProps } from '../components';
import { Context } from '../context';
import type { Field, Resource } from './api';
import { Control } from './filters';
import type { Part, Parts } from './plugins';

/**
 * Larakit's own drawing of a part, as `LayoutPart` gets it: the kit's component with the kit's props. Both come
 * along as props, so the component stays the same from one drawing to the next and keeps its state.
 */
export function KitDefault({ __own: Own, __kit: kit }: { __own: ComponentType<object>; __kit: object }) {
  return <Own {...kit} />;
}

type Mapped = { props: Record<string, unknown>; name?: string; data?: unknown; partKey?: string };
const words = (v: unknown) => (typeof v === 'string' ? v : '');

/**
 * Draws one of the kit's parts through the panel's parts (LA-306/LA-319): the application's component that
 * `part(...)` or an item's `.component(...)` names gets the part's typed props, `data`, `partKey` and `Default`,
 * which draws Larakit's own part.
 */
export function Bridged<P extends Part>({ part, own, props }: { part: P; own: ComponentType<Parts[P]>; props: Parts[P] }) {
  const kit = useContext(Context);
  const p = props as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  // The components a part gets for its rows, cells, filters and widgets, kept the same while the kit's are.
  const cell = p.Cell as ComponentType<{ column: string; row: CoreRow }> | undefined;
  const Cell = useMemo(() => cell && function BridgedCell({ column, row }: { column: Column; row: CoreRow }) {
    const C = cell;
    return <C column={column.key} row={row} />;
  }, [cell]);
  const onEdit = p.onEdit as ((id: string) => void) | undefined, onAction = p.onAction as ((id: string, a: string) => void) | undefined;
  const actions = p.actions as { name: string; label: string }[] | undefined;
  const Actions = useMemo(() => function BridgedActions({ row }: { row: CoreRow }) {
    return (
      <span className="inline-flex gap-1">
        {row.can.update && onEdit && <button type="button" className="row-btn" onClick={() => onEdit(row.id)}>{kit?.t('table.edit', 'Edit')}</button>}
        {(actions ?? []).filter((a) => row.can.actions.includes(a.name)).map((a) => (
          <button key={a.name} type="button" className="row-btn" onClick={() => onAction?.(row.id, a.name)}>{a.label}</button>
        ))}
      </span>
    );
  }, [onEdit, onAction, actions, kit]);
  const widget = p.Widget as ComponentType<{ name: string }> | undefined;
  const Widget = useMemo(() => widget && function BridgedWidget({ widget: w }: { widget: CoreWidget }) {
    const W = widget;
    return <W name={w.name} />;
  }, [widget]);
  // The filters' part gets Larakit's input of one filter, which changes the table as Larakit's own filters do.
  const resource = p.resource as Resource | undefined, baseUrl = p.baseUrl as string | undefined;
  const chosen = p.chosen as Record<string, string[]> | undefined, change = p.onChange as ((c: Record<string, string[]>) => void) | undefined;
  const Filter = useMemo(() => function BridgedFilter({ filter }: { filter: Field }) {
    return resource && change ? <Control resource={resource} baseUrl={baseUrl} field={filter} chosen={chosen ?? {}} onChange={change} /> : null;
  }, [resource, baseUrl, chosen, change]);
  const m = map(part, p, { Cell, Actions, Widget, Filter, user: kit?.panel.user ?? undefined });
  if (!m) return <KitDefault __own={own as ComponentType<object>} __kit={props as object} />;
  return (
    <LayoutPart part={part as keyof LayoutPartProps} name={m.name} data={m.data} partKey={m.partKey}
      props={{ ...m.props, __own: own, __kit: props } as never} Default={KitDefault} />
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function map(part: Part, p: Record<string, any>, made: { Cell?: unknown; Actions: unknown; Widget?: unknown; Filter: unknown; user?: { name: string; detail?: string } }): Mapped | null {
  switch (part) {
    case 'nav':
      return { props: { items: p.items } };
    case 'tenantSwitcher':
      return { props: { tenants: p.tenants, active: p.active, choose: p.onChange, rail: p.rail } };
    case 'topbar':
      return { props: { title: '', user: made.user ? { name: made.user.name, email: made.user.detail } : undefined } };
    case 'header':
      return { props: { title: p.title, actions: p.actions ?? null } };
    case 'breadcrumb':
      return { props: { items: (p.items ?? []).map((i: { label: string; href?: string }) => ({ label: i.label, href: i.href })) } };
    case 'table':
      return { props: { columns: p.columns, rows: p.rows, sort: p.sort, sortBy: p.onSort, Cell: made.Cell, Actions: made.Actions } };
    case 'cell': {
      const c = p.column ?? {};
      const row = p.row ?? {};
      return {
        props: { value: p.value, row: { id: words(row.id), cells: row, can: { update: !!p.editable, actions: [] } }, column: c },
        name: c.component, data: c.props ?? {}, partKey: c.partKey ?? c.key,
      };
    }
    case 'badge':
      return { props: { color: p.color, children: p.children ?? p.label } };
    case 'empty':
      return { props: { text: p.heading } };
    case 'pagination':
      return { props: { page: p.page, lastPage: p.lastPage, total: p.total, from: p.from, to: p.to, go: p.onPage } };
    case 'filters': {
      const chosen = (p.chosen ?? {}) as Record<string, string[]>;
      return { props: {
        filters: p.resource?.filters ?? [], values: chosen, Filter: made.Filter,
        set: (key: string, v: string | string[]) => p.onChange({ ...chosen, [key]: Array.isArray(v) ? v : v === '' ? [] : [v] }),
      } };
    }
    case 'form':
      return { props: { fields: p.fields, mode: p.id === null ? 'create' : 'edit', values: p.values ?? {}, errors: p.errors ?? {}, children: null, Field: p.Field } };
    case 'field': {
      const f = p.field ?? {};
      return {
        props: { field: f, id: p.id, path: f.key, error: p.errors?.[0], required: p.required, disabled: p.disabled, children: p.children },
        data: f.props ?? {}, partKey: f.partKey ?? f.key,
      };
    }
    case 'button':
      return { props: {
        type: p.type ?? 'button', disabled: p.disabled, onClick: p.onClick, title: p.title, 'aria-label': p.ariaLabel,
        tone: p.danger ? 'danger' : p.variant === 'solid' ? 'primary' : 'plain', children: p.children ?? p.label,
        color: p.danger ? 'danger' : p.color, variant: p.variant, size: p.size ?? 'md', icon: p.icon, iconOnly: p.iconOnly, 'data-lk': p.dataLk ?? 'button',
      } };
    case 'section': {
      const g = p.group ?? {};
      return { props: { heading: p.heading, description: p.description, children: p.children, place: g }, name: g.component, data: g.props ?? {}, partKey: g.partKey ?? (p.heading || g.type) };
    }
    case 'tabs': {
      // A form's tabs: the group's own `.component()` wins over part("tabs"), as for a section.
      const g = p.group ?? {};
      return { props: {
        tabs: (p.tabs ?? []).map((t: { heading?: string; badge?: string; badgeColor?: string; wrong: boolean }, i: number) => ({ name: String(i), label: t.heading ?? '', badge: t.badge, color: t.badgeColor, wrong: t.wrong })),
        active: String(p.active), select: (name: string) => p.onSelect(Number(name)), children: p.tabs?.[p.active]?.content,
      }, name: g.component, data: g.props ?? {}, partKey: g.partKey ?? 'tabs' };
    }
    case 'modal':
      return { props: { title: p.eyebrow ?? '', width: 'md', close: p.onClose, children: p.children } };
    case 'dashboard':
      return { props: { widgets: p.widgets, Widget: made.Widget } };
    case 'widget':
      return { props: { widget: p.widget, children: p.children } };
    case 'stat':
      return { props: { stat: p.stat, href: p.href } };
    case 'toast':
      return { props: { type: p.bad ? 'danger' : 'success', message: p.text, close: p.onClose } };
    case 'loading':
      return { props: { kind: p.kind === 'panel' || p.kind === 'inline' ? 'page' : p.kind } };
  }
  return null;
}
