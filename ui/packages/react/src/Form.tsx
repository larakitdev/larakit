import { useRef, useState, type ReactNode } from 'react';
import { disabled, holds, required, visible, type Field as FieldSpec, type FormMode, type Group, type Place } from '@larakit/core';
import { LayoutPart, Part, type FormProps, type PartOwn, type SectionProps } from './components';
import { Field } from './Field';
import { Tabs } from './ui';

export type FormArgs = {
  fields: FieldSpec[];
  items?: Place[];
  columns?: number;
  mode: FormMode;
  values: Record<string, unknown>;
  set: (key: string, value: unknown) => void;
  errors: Record<string, string>;
  /** The screen's JSON endpoints, `/admin/api/orders`: a select's options, a file's uploads. */
  api?: string;
  /** The record the form edits. */
  record?: string;
};

const grid = (columns = 1) => (columns >= 3 ? 'grid gap-4 sm:grid-cols-3' : columns === 2 ? 'grid gap-4 sm:grid-cols-2' : 'grid gap-4');

/**
 * The fields of a form, in the screen's layout: sections, grids and tabs, each with its columns. The panel's
 * `part("form", ...)` can draw the whole form.
 */
export function Form({ fields, items, columns, ...rest }: FormArgs) {
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const places = items?.length ? items : fields.map((f) => ({ field: f.key }));
  const latest = useRef({ byKey, ...rest });
  latest.current = { byKey, ...rest };
  // One field by its key, for an application's form that lays the fields out itself. It reads the latest values.
  const [OneField] = useState(() => function FormField({ name }: { name: string }) {
    return <PlaceView place={{ field: name }} {...latest.current} />;
  });
  const children = <div className={grid(columns)}>{places.map((p, i) => <PlaceView key={i} place={p} byKey={byKey} {...rest} />)}</div>;
  return <LayoutPart part="form" Default={DefaultForm}
    props={{ fields, mode: rest.mode, values: rest.values, errors: rest.errors, children, Field: OneField }} />;
}

/** Larakit's form: the fields in their layout. */
export function DefaultForm({ children }: PartOwn<FormProps>) {
  return <div data-lk="form">{children}</div>;
}

type PlaceArgs = Omit<FormArgs, 'fields' | 'items' | 'columns'> & { place: Place; byKey: Map<string, FieldSpec> };

function PlaceView({ place, byKey, mode, values, set, errors, api, record }: PlaceArgs): ReactNode {
  if ('field' in place) {
    const f = byKey.get(place.field);
    if (!f || !visible(f, mode, values)) return null;
    return <Field field={f} value={values[f.key]} set={(v) => set(f.key, v)} error={errors[f.key]} errors={errors} required={required(f, values)} disabled={disabled(f, mode, values)} api={api} record={record} />;
  }
  if (!holds(place.visibleWhen, values)) return null;
  const rest = { byKey, mode, values, set, errors, api, record };
  if (place.type === 'tabs' && !place.component) return <TabsGroup group={place} {...rest} />;
  const children = place.items.map((p, i) => <PlaceView key={i} place={p} {...rest} />);
  const props = { heading: place.heading, description: place.description, place, children };
  const partKey = place.partKey ?? place.heading ?? place.type;
  // A card-like group can be drawn by the panel's `part("section", ...)`; the group's own component comes first.
  if (cards.includes(place.type)) return <LayoutPart part="section" name={place.component} data={place.props} partKey={partKey} props={props} Default={GroupView} />;
  return <Part name={place.component} data={place.props} partKey={partKey} props={props} Default={GroupView} />;
}

/** The groups that the `section` part draws: a card with a heading. */
const cards = ['section', 'fieldset', 'step'];

/** The keys of the fields in a group, at any depth. */
function keysIn(places: Place[]): string[] {
  return places.flatMap((p) => ('field' in p ? [p.field] : keysIn(p.items)));
}

/** A group of tabs: one tab open, through the `tabs` part. A tab with an error says so. */
function TabsGroup({ group, ...rest }: Omit<PlaceArgs, 'place'> & { group: Group }) {
  const tabs = group.items.filter((p): p is Group => !('field' in p) && holds(p.visibleWhen, rest.values));
  const names = tabs.map((tab, i) => tab.partKey ?? tab.heading ?? String(i));
  const [active, setActive] = useState(names[0] ?? '');
  const open = tabs[Math.max(names.indexOf(active), 0)];
  return (
    <div data-key={group.partKey} className="col-span-full">
      <LayoutPart part="tabs" Default={Tabs} props={{
        tabs: tabs.map((tab, i) => ({
          name: names[i], label: tab.heading ?? `#${i + 1}`, badge: tab.badge, color: tab.badgeColor,
          wrong: keysIn(tab.items).some((k) => Object.keys(rest.errors).some((e) => e === k || e.startsWith(k + '.'))),
        })),
        active: names[Math.max(names.indexOf(active), 0)] ?? '',
        select: setActive,
        children: open ? <PlaceView place={open.component ? open : { ...open, type: 'grid' }} {...rest} /> : null,
      }} />
    </div>
  );
}

type GroupArgs = Omit<SectionProps<unknown>, 'data' | 'Default' | 'partKey'> & { partKey?: string };

/** Larakit's own drawing of a group: a card with a heading, or the fields in a grid. */
function GroupView(props: GroupArgs) {
  const { place, children, partKey } = props;
  if (place.type === 'section' || place.type === 'fieldset' || place.type === 'tab' || place.type === 'step') return <Section {...props} />;
  return <div data-lk="group" data-key={partKey} className={'col-span-full ' + grid(place.columns)}>{children}</div>;
}

/** Larakit's section: a card with a heading. An application's own component can draw it with a heading of its own. */
export function Section({ heading, description, place, children, partKey }: GroupArgs) {
  return (
    <section data-lk="section" data-key={partKey} className="col-span-full rounded-(--lk-radius) ring-1 ring-(--lk-border)">
      {heading && (
        <header className="border-b border-(--lk-border) px-4 py-2.5">
          <h3 className="text-sm font-semibold">{heading}</h3>
          {description && <p className="text-xs text-(--lk-muted)">{description}</p>}
        </header>
      )}
      <div className={'p-4 ' + grid(place.columns)}>{children}</div>
    </section>
  );
}
