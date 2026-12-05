import type { Condition, Field } from './protocol';

/** One value or several, as a list of texts. */
export const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v === undefined || v === null || v === '' ? [] : [String(v)]);

/** Whether every condition holds for the form's values. Without values, a condition asks for any value. */
export function holds(conditions: Condition[] | undefined, values: Record<string, unknown>): boolean {
  return (conditions ?? []).every((c) => {
    const raw = values[c.field];
    const now = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.keys(raw) : list(raw);
    const yes = c.values ? now.some((v) => c.values!.includes(v)) || (!now.length && c.values.includes('')) : now.some((v) => v !== 'false');
    return yes !== !!c.not;
  });
}

export type FormMode = 'create' | 'edit';

/** Whether a field shows on a form: not hidden on this mode, and its conditions hold. */
export const visible = (f: Field, mode: FormMode, values: Record<string, unknown>) =>
  !f.hiddenOn?.includes(mode) && holds(f.visibleWhen, values);

export const required = (f: Field, values: Record<string, unknown>) =>
  Boolean(f.look?.required) || (f.requiredWhen?.length ? holds(f.requiredWhen, values) : false);

export const disabled = (f: Field, mode: FormMode, values: Record<string, unknown>) =>
  Boolean(f.disabledOn?.includes(mode)) || (f.disabledWhen?.length ? holds(f.disabledWhen, values) : false);

/** The values a new record starts with: each field's default. */
export function starting(fields: Field[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.key, f.default ?? (f.select?.multiple ? [] : checks(f) ? false : '')]));
}

const checks = (f: Field) => f.type === 'checkbox' || f.type === 'toggle';
const picks = (f: Field) => f.type === 'date' || f.type === 'datetime' || f.type === 'time';

/** Turns what a form holds into what the server reads: a toggle is true or false, a number a number. */
export function toSend(f: Field, v: unknown): unknown {
  if (checks(f)) return v === true || v === 'true';
  if (f.options?.length) {
    const of = (x: string) => f.options!.find((o) => String(o.value) === x)?.value ?? x;
    return Array.isArray(v) ? v.map((x) => of(String(x))) : v === '' || v === null || v === undefined ? '' : of(String(v));
  }
  if (picks(f)) {
    if (!v) return null;
    if (f.type !== 'datetime') return v;
    const d = new Date(String(v));
    return Number.isNaN(d.getTime()) ? v : d.toISOString().replace('.000Z', 'Z');
  }
  if (f.look?.input === 'number') {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) && (!Number.isInteger(n) || Number.isSafeInteger(n)) ? n : v;
  }
  return v;
}

/** The values of the fields a form shows, as the server reads them. Hidden fields are not sent. */
export function formBody(fields: Field[], mode: FormMode, values: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(fields.filter((f) => visible(f, mode, values) && !disabled(f, mode, values)).map((f) => [f.key, toSend(f, values[f.key])]));
}
