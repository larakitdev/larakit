import type { Look } from './protocol';

export const text = (v: unknown) => (v === null || v === undefined ? '' : String(v));

const day = /^\d{4}-\d{2}-\d{2}$/;

/** The value as a person reads it, in the panel's language. One that does not fit its format is shown as it is. */
export function shown(value: unknown, look: Look = {}, locale?: string): string {
  const raw = text(value);
  if (raw === '') return look.placeholder ?? '';
  const wrap = (s: string) => (look.prefix ?? '') + s + (look.suffix ?? '');
  try {
    if (look.format === 'number' || look.format === 'money') {
      let n = Number(raw);
      if (Number.isNaN(n)) return wrap(raw);
      // An amount in cents is divided by what the currency has: 100 for EUR, 1 for JPY, 1000 for KWD.
      if (look.format === 'money' && look.cents) {
        n /= 10 ** (new Intl.NumberFormat('en', { style: 'currency', currency: look.currency }).resolvedOptions().maximumFractionDigits ?? 2);
      }
      return wrap(look.format === 'money'
        ? n.toLocaleString(locale, { style: 'currency', currency: look.currency })
        : n.toLocaleString(locale, { minimumFractionDigits: look.decimals ?? 0, maximumFractionDigits: look.decimals ?? 0 }));
    }
    if (look.format && look.format !== 'since') {
      const at = new Date(raw);
      if (Number.isNaN(at.getTime())) return wrap(raw);
      // A day without a time is the same day everywhere.
      const zone = day.test(raw) ? { timeZone: 'UTC' } : {};
      return wrap(at.toLocaleString(locale, {
        ...zone,
        ...(look.format !== 'time' ? { year: 'numeric' as const, month: 'short' as const, day: 'numeric' as const } : {}),
        ...(look.format !== 'date' ? { hour: 'numeric' as const, minute: '2-digit' as const } : {}),
      }));
    }
  } catch {
    return wrap(raw);
  }
  return wrap(raw);
}
