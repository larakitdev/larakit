import { errorAt, holds, required, rows, starting, text } from '@larakit/core';
import { useLarakit } from './context';
import { Field, type ControlProps } from './Field';
import { Button } from './ui';

/**
 * Larakit's repeater: a row of fields for each item. The server checks the rows and names an error by its place,
 * `items.0.sku`, which Inertia gives back as it is; each row shows its own errors under its fields.
 */
export function Repeater({ id, field: f, value, set, invalid, describedBy, disabled, api, options, record, errors, path = f.key }: ControlProps) {
  const { t } = useLarakit();
  const look = f.look ?? {};
  const subs = look.fields ?? [];
  const list = rows(value);
  const full = look.maxItems !== undefined && look.maxItems > 0 && list.length >= look.maxItems;
  const change = (i: number, key: string, v: unknown) => set(list.map((row, j) => (j === i ? { ...row, [key]: v } : row)));
  const base = options ?? (api ? `${api}/options` : undefined);
  const rowOptions = base ? `${base}/${f.key}` : undefined;
  const columns = look.columns ?? Math.min(subs.length, 3);
  const grid = columns >= 3 ? 'sm:grid-cols-3' : columns === 2 ? 'sm:grid-cols-2' : '';
  const title = (row: Record<string, unknown>, i: number) => (look.itemLabel && text(row[look.itemLabel]).trim()) || `#${i + 1}`;
  return (
    <div id={id} data-lk="repeater" role="group" aria-invalid={invalid || undefined} aria-describedby={describedBy} className="space-y-3">
      {list.map((row, i) => (
        <fieldset key={i} data-lk="repeater-row" data-row={i} className="rounded-(--lk-radius) p-3 ring-1 ring-(--lk-border)">
          <div className="mb-2 flex items-center justify-between gap-2">
            <legend className="text-xs font-medium text-(--lk-muted)">{title(row, i)}</legend>
            {!disabled && (
              <Button aria-label={t('form.removeItem', 'Remove {label}', { label: title(row, i) })} onClick={() => set(list.filter((_, j) => j !== i))}>
                {t('form.remove', 'Remove')}
              </Button>
            )}
          </div>
          <div className={'grid gap-3 ' + grid}>
            {subs.filter((s) => holds(s.visibleWhen, row)).map((s) => (
              <Field key={s.key} field={s} id={`${id}-${i}-${s.key}`} path={`${path}.${i}.${s.key}`} value={row[s.key]} set={(v) => change(i, s.key, v)}
                error={errorAt(errors, path, i, s.key)} errors={errors} required={required(s, row)} disabled={disabled} api={api} options={rowOptions} record={record} />
            ))}
          </div>
          {errorAt(errors, path, i) && <p data-lk="row-error" className="mt-2 text-xs text-(--lk-danger)">{errorAt(errors, path, i)}</p>}
        </fieldset>
      ))}
      {!disabled && !full && (
        <Button data-lk="repeater-add" onClick={() => set([...list, starting(subs)])}>+ {look.addLabel || t('form.add', 'Add')}</Button>
      )}
    </div>
  );
}
