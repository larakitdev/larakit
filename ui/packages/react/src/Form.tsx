import type { ReactNode } from 'react';
import { disabled, holds, required, visible, type Field as FieldSpec, type FormMode, type Place } from '@larakit/core';
import { Part, type SectionProps } from './components';
import { Field } from './Field';

export type FormProps = {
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

/** The fields of a form, in the screen's layout: sections, grids and tabs, each with its columns. */
export function Form({ fields, items, columns, ...rest }: FormProps) {
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const places = items?.length ? items : fields.map((f) => ({ field: f.key }));
  return <div className={grid(columns)}>{places.map((p, i) => <PlaceView key={i} place={p} byKey={byKey} {...rest} />)}</div>;
}

function PlaceView({ place, byKey, mode, values, set, errors, api, record }: Omit<FormProps, 'fields' | 'items' | 'columns'> & { place: Place; byKey: Map<string, FieldSpec> }): ReactNode {
  if ('field' in place) {
    const f = byKey.get(place.field);
    if (!f || !visible(f, mode, values)) return null;
    return <Field field={f} value={values[f.key]} set={(v) => set(f.key, v)} error={errors[f.key]} errors={errors} required={required(f, values)} disabled={disabled(f, mode, values)} api={api} record={record} />;
  }
  if (!holds(place.visibleWhen, values)) return null;
  const children = place.items.map((p, i) => <PlaceView key={i} place={p} byKey={byKey} mode={mode} values={values} set={set} errors={errors} api={api} record={record} />);
  const props = { heading: place.heading, description: place.description, place, children };
  return <Part name={place.component} data={place.props} partKey={place.partKey ?? place.heading ?? place.type} props={props} Default={GroupView} />;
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
