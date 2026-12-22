import { useEffect, useState } from 'react';
import { json, list, text, type Choice, type Field as FieldSpec } from '@larakit/core';
import { LayoutPart, Part, type FieldProps as FieldPartProps, type PartOwn } from './components';
import { FileInput } from './FileInput';
import { underBase } from './kit/api';
import { NewOption } from './kit/create';
import { useLarakit } from './context';
import { Button } from './ui';
import { Repeater } from './Repeater';

const input = 'block w-full rounded-(--lk-radius) border-0 bg-(--lk-surface) px-3 py-1.5 text-sm text-(--lk-text) ring-1 ring-inset ring-(--lk-border) focus:ring-2 focus:ring-(--lk-primary) aria-[invalid=true]:ring-(--lk-danger)';

export type FieldArgs = {
  field: FieldSpec;
  value: unknown;
  set: (value: unknown) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** The screen's JSON endpoints, `/admin/api/orders`: a select's options, a file's uploads and files. In an action's form, the action's address. */
  api?: string;
  /** Where a select asks for its options; defaults to `{api}/options`. A repeater gives its rows `{options}/{repeater key}`. */
  options?: string;
  /** The record the form edits, so a file it already has can be shown. */
  record?: string;
  /** Every error of the form, as Inertia gives them: a repeater finds its rows' errors here, as `items.0.sku`. */
  errors?: Record<string, string>;
  /** The input's id; a repeater gives each row's fields their own. */
  id?: string;
  /** The field's place in the form's errors: `items.0.sku` for a field of a repeater row. */
  path?: string;
};

/**
 * A field of a form: its label, input, helper and error. The field's own `.component(...)` draws the input; the
 * panel's `part("field", ...)` draws everything around it.
 */
export function Field({ field: f, value, set, error, required, disabled, api, options, record, errors, id = 'lk-' + f.key, path = f.key }: FieldArgs) {
  const errorId = id + '-error';
  const look = f.look ?? {};
  const asks = options ?? (api ? api + '/options' : undefined);
  const input = { id, field: f, value, set, invalid: !!error, describedBy: error ? errorId : undefined, required, disabled: disabled || look.readOnly, options: asks, api, record, errors, path };
  const control = <Part name={f.component} data={f.props} partKey={f.partKey ?? f.key} props={input} Default={Control} />;
  if (f.type === 'hidden') return null;
  return (
    <LayoutPart part="field" data={f.props} partKey={f.partKey ?? f.key} Default={FieldFrame}
      props={{ field: f, id, path, error, required, disabled: disabled || look.readOnly, children: control }} />
  );
}

/** Larakit's frame of a field: the label, the input, the helper and the error. */
export function FieldFrame({ field: f, id, path, error, required, children, partKey }: PartOwn<FieldPartProps>) {
  const errorId = id + '-error';
  const look = f.look ?? {};
  const check = f.type === 'toggle' || f.type === 'checkbox';
  const control = children;
  return (
    <div data-lk="field" data-key={partKey ?? f.key} data-path={path} style={look.span === 12 ? { gridColumn: '1 / -1' } : undefined} className={f.type === 'textarea' ? 'sm:col-span-full' : ''}>
      {check ? (
        <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">{control}{f.label}</label>
      ) : (
        <>
          <label htmlFor={id} className="mb-1 block text-sm font-medium">{f.label}{required && <span className="text-(--lk-danger)"> *</span>}</label>
          {control}
        </>
      )}
      {look.helper && <p className="mt-1 text-xs text-(--lk-muted)">{look.helper}</p>}
      {error && <p id={errorId} className="mt-1 text-xs text-(--lk-danger)">{error}</p>}
    </div>
  );
}

export type ControlProps = {
  id: string; field: FieldSpec; value: unknown; set: (value: unknown) => void; invalid: boolean; describedBy?: string; required?: boolean; disabled?: boolean;
  /** Where a select that asks the server gets its options: the screen's `/api/{screen}/options`. */
  options?: string;
  api?: string; record?: string; errors?: Record<string, string>; path?: string;
};

/** Larakit's own input of a field, which an application's field component gets as `Default`. */
export function Control(props: ControlProps) {
  const { id, field: f, value, set, invalid, describedBy, required, disabled, options } = props;
  if (f.type === 'repeater') return <Repeater {...props} />;
  if (f.type === 'file') return <FileInput {...props} />;
  const look = f.look ?? {};
  const common = { id, 'aria-invalid': invalid, 'aria-describedby': describedBy, required, disabled };
  if (f.type === 'toggle' || f.type === 'checkbox') {
    return <input type="checkbox" role={f.type === 'toggle' ? 'switch' : undefined} checked={value === true || value === 'true'} onChange={(e) => set(e.target.checked)} {...common} className="size-4 accent-(--lk-primary)" />;
  }
  if (f.type === 'textarea') {
    return <textarea rows={look.rows ?? 3} value={text(value)} placeholder={look.placeholder} onChange={(e) => set(e.target.value)} {...common} className={input} />;
  }
  if (f.type === 'select' || f.type === 'radio') {
    return <Select field={f} value={value} set={set} url={options ? options + '/' + f.key : ''} {...common} />;
  }
  const kind = f.type === 'date' ? 'date' : f.type === 'datetime' ? 'datetime-local' : f.type === 'time' ? 'time' : look.input === 'password' ? 'password' : look.input ?? 'text';
  const shownValue = f.type === 'datetime' ? text(value).slice(0, 16) : f.type === 'date' ? text(value).slice(0, 10) : text(value);
  const field = <input type={kind} value={shownValue} placeholder={look.placeholder} step={look.step as number | undefined} min={look.min as number | undefined} max={look.max as number | undefined} onChange={(e) => set(e.target.value)} {...common} className={input} />;
  if (!look.prefix && !look.suffix) return field;
  return (
    <div className="flex items-center gap-2">
      {look.prefix && <span className="text-sm text-(--lk-muted)">{look.prefix}</span>}
      {field}
      {look.suffix && <span className="text-sm text-(--lk-muted)">{look.suffix}</span>}
    </div>
  );
}

/**
 * A select. One that asks the server loads its options from the JSON endpoint, which stays for this. One that can
 * add an option opens the panel's own dialog for it.
 */
export function Select({ field: f, value, set, url, id, disabled, required, ...aria }: { field: FieldSpec; value: unknown; set: (v: unknown) => void; url: string; id: string; disabled?: boolean; required?: boolean; 'aria-invalid': boolean; 'aria-describedby'?: string }) {
  const [asked, setAsked] = useState<Choice[] | null>(null);
  const remote = Boolean(f.select?.remote) && !f.options?.length && url !== '';
  useEffect(() => {
    if (!remote) return;
    const stop = new AbortController();
    // The chosen values come first, so their labels are known; then the first page of the rest.
    const chosen = list(value).map((v) => 'value=' + encodeURIComponent(v)).join('&');
    Promise.all([
      chosen ? json<{ options: Choice[] }>(`${url}?${chosen}`, { signal: stop.signal }) : Promise.resolve({ options: [] }),
      json<{ options: Choice[] }>(url, { signal: stop.signal }),
    ]).then(([a, b]) => {
      const seen = new Set<string>();
      setAsked([...a.options, ...b.options].filter((o) => !seen.has(String(o.value)) && seen.add(String(o.value))));
    }, () => {});
    return () => stop.abort();
  }, [remote, url]);
  const { t } = useLarakit();
  const [adding, setAdding] = useState<string>();
  const [made, setMade] = useState<Choice[]>([]);
  const given = remote ? asked ?? [] : f.options ?? [];
  const choices = [...given, ...made.filter((m) => !given.some((o) => String(o.value) === String(m.value)))];
  const multiple = Boolean(f.select?.multiple);
  const create = f.select?.create;
  const select = (
    <select id={id} multiple={multiple} disabled={disabled} required={required} {...aria}
      value={multiple ? list(value) : text(value)}
      onChange={(e) => set(multiple ? [...e.target.selectedOptions].map((o) => o.value) : e.target.value)}
      className={input}>
      {!multiple && <option value="">{f.select?.placeholder ?? '—'}</option>}
      {choices.map((o) => <option key={String(o.value)} value={String(o.value)} disabled={o.disabled}>{o.label}</option>)}
    </select>
  );
  if (!create || !url || disabled) return select;
  const added = (option?: Choice) => {
    setAdding(undefined);
    if (!option) return;
    setMade((old) => [...old, option]);
    set(multiple ? [...list(value), String(option.value)] : String(option.value));
  };
  return (
    <div className="flex items-center gap-2">
      {select}
      <Button data-lk="new-option" onClick={() => setAdding(underBase(url))}>{t('form.newOption', 'New option')}</Button>
      {adding !== undefined && <NewOption url={adding} fields={create.fields as never} typed="" close={added} />}
    </div>
  );
}
