import { useEffect, useRef, useState } from 'react';
import { text, type ColumnEditable, type Look, type Resource } from './api';
import { Badge } from './button';
import { intlLocale, useT } from './i18n';
import { Icon } from './icons';
import { column, Guard, Slot, type Parts } from './plugins';

const day = /^\d{4}-\d{2}-\d{2}$/;
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31557600], ['month', 2629800], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];

function since(at: number) {
  const s = (at - Date.now()) / 1000, [unit, size] = STEPS.find(([, n]) => Math.abs(s) >= n) ?? ['second', 1];
  return new Intl.RelativeTimeFormat(intlLocale(), { numeric: 'auto' }).format(Math.round(s / size), unit);
}

/** The value as a person reads it. One that does not fit its format is shown as it is. */
/** The class that colors a button's icon and text. */
export const tone = (color?: string, danger?: boolean) => (color ? ' tone-text-' + color : danger ? ' danger' : '');

export function shown(value: unknown, look: Look = {}): string {
  const raw = text(value);
  if (raw === '') return '';
  const wrap = (s: string) => (look.prefix ?? '') + s + (look.suffix ?? '');
  try {
    if (look.format === 'number' || look.format === 'money') {
      let n = Number(raw);
      if (Number.isNaN(n)) return wrap(raw);
      // An amount in cents is divided by what the currency has: 100 for EUR, 1 for JPY, 1000 for KWD.
      if (look.format === 'money' && look.cents) n /= 10 ** (new Intl.NumberFormat('en', { style: 'currency', currency: look.currency }).resolvedOptions().maximumFractionDigits ?? 2);
      return wrap(look.format === 'money' ? n.toLocaleString(intlLocale(), { style: 'currency', currency: look.currency })
        : n.toLocaleString(intlLocale(), { minimumFractionDigits: look.decimals ?? 0, maximumFractionDigits: look.decimals ?? 0 }));
    }
    if (look.format) {
      const at = new Date(raw);
      if (Number.isNaN(at.getTime())) return wrap(raw);
      if (look.format === 'since') return wrap(since(at.getTime()));
      // A day without a time is the same day everywhere.
      const utc = day.test(raw), zone = utc ? { timeZone: 'UTC' } : {};
      // This year's dates leave the year out, as people write them.
      const year = (utc ? at.getUTCFullYear() : at.getFullYear()) === new Date().getFullYear() ? {} : { year: 'numeric' as const };
      return wrap(at.toLocaleString(intlLocale(), { ...zone, ...(look.format !== 'time' ? { ...year, month: 'short' as const, day: 'numeric' as const } : {}),
        ...(look.format !== 'date' ? { hour: 'numeric' as const, minute: '2-digit' as const } : {}) }));
    }
  } catch { return wrap(raw); }
  return wrap(raw);
}

export function Copy({ value, children }: { value: string; children: React.ReactNode }) {
  const t = useT();
  const [done, setDone] = useState('');
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(''), 1500);
    return () => clearTimeout(t);
  }, [done]);
  return <button type="button" data-lk="copy" className="copy" title={t('table.copy')} onClick={() => {
    // The browser may refuse, or have no clipboard outside https.
    Promise.resolve().then(() => navigator.clipboard.writeText(value)).then(() => setDone(t('table.copied')), () => setDone(t('table.copyFailed')));
  }}>{children}<span role="status" className="muted ml-2 text-xs">{done}</span></button>;
}

function Inner({ type, value, look }: { type: string; value: unknown; look: Look }) {
  const t = useT();
  if (type === 'boolean') {
    const on = value === true || value === 1 || value === '1' || value === 'true';
    return <><Icon name={on ? 'check' : 'x'} className={'inline size-5 ' + (on ? 'tone-text-success' : 'tone-text-danger')} /><span className="sr-only">{on ? t('table.yes') : t('table.no')}</span></>;
  }
  if (type === 'image') {
    const size = look.size ?? 40;
    return <img src={text(value)} alt="" loading="lazy" style={{ height: size, width: look.round ? size : undefined }} className={'picture max-w-none object-cover ' + (look.round ? 'rounded-full' : '')} />;
  }
  if (type === 'color') return <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="swatch size-5 border" style={{ backgroundColor: text(value) }} />{text(value)}</span>;
  const whole = look.labels?.[text(value)] ?? shown(value, look), cut = look.limit && [...whole].length > look.limit ? [...whole].slice(0, look.limit).join('') + '…' : whole;
  const tone = look.colors?.[text(value)];
  const title = look.tooltip ?? (cut !== whole ? whole : undefined);
  return type === 'badge' ? <Badge label={cut} value={text(value)} color={tone} title={title} /> : <span title={title}>{cut}</span>;
}

type Shown = { key: string; label?: string; type: string; props?: Record<string, unknown> | null; look?: Look; editable?: ColumnEditable };

function InlineEditCell({ column: c, value, onSave }: { column: Shown; value: unknown; onSave: (value: unknown) => Promise<void> | void }) {
  const ed = c.editable!;
  const label = c.label || c.key;
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(() => text(value));
  const skipBlurRef = useRef(false);

  useEffect(() => {
    setDraft(text(value));
  }, [value]);

  const commit = async (next: unknown) => {
    if (saving) return;
    setSaving(true);
    try {
      await onSave(next);
    } catch {
      setDraft(text(value));
    } finally {
      setSaving(false);
    }
  };

  if (ed.type === 'toggle') {
    const on = value === true || value === 1 || value === '1' || value === 'true';
    return (
      <div data-lk="inline-edit" className="inline-flex items-center" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          role="switch"
          data-lk="cell-toggle"
          aria-label={label}
          className="switch on-primary"
          checked={on}
          disabled={saving}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => void commit(e.target.checked)}
        />
      </div>
    );
  }

  if (ed.type === 'select') {
    const options = ed.options ?? [];
    const current = text(value);
    const hasCurrent = options.some((o) => String(o.value) === current);
    return (
      <div data-lk="inline-edit" className="inline-flex items-center" onClick={(e) => e.stopPropagation()}>
        <select
          data-lk="cell-select"
          aria-label={label}
          className="input w-auto max-w-48 py-1 text-sm"
          value={current}
          disabled={saving}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            const raw = e.target.value;
            const match = options.find((o) => String(o.value) === raw);
            void commit(match ? match.value : raw);
          }}
        >
          {(!hasCurrent || ed.placeholder) && (
            <option value="" disabled={hasCurrent && !ed.placeholder}>
              {ed.placeholder ?? '—'}
            </option>
          )}
          {options.map((o) => (
            <option key={String(o.value)} value={String(o.value)} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  const submit = () => {
    if (draft === text(value)) return;
    if (ed.type === 'number') {
      const trimmed = draft.trim();
      if (trimmed === '') {
        void commit(null);
        return;
      }
      const num = Number(trimmed);
      if (Number.isNaN(num)) {
        setDraft(text(value));
        return;
      }
      void commit(num);
      return;
    }
    void commit(draft);
  };

  return (
    <div data-lk="inline-edit" className="inline-flex items-center" onClick={(e) => e.stopPropagation()}>
      <input
        data-lk="cell-input"
        type={ed.type === 'number' ? 'number' : 'text'}
        aria-label={label}
        className="input min-w-24 py-1 text-sm"
        value={draft}
        placeholder={ed.placeholder}
        min={ed.min as number | string | undefined}
        max={ed.max as number | string | undefined}
        step={ed.step as number | string | undefined}
        disabled={saving}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            skipBlurRef.current = true;
            submit();
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            skipBlurRef.current = true;
            setDraft(text(value));
            e.currentTarget.blur();
          }
        }}
        onBlur={() => {
          if (skipBlurRef.current) {
            skipBlurRef.current = false;
            return;
          }
          submit();
        }}
      />
    </div>
  );
}

function DefaultCell({ column: c, row, editable, onSave }: Parts['cell']) {
  const value = row[c.key], look = c.look ?? {}, Part = column(c.type);
  const none = value === null || value === undefined || value === '';
  const canInline = !!c.editable && !!onSave && editable !== false;
  let main: React.ReactNode;
  if (canInline) {
    main = <InlineEditCell column={c} value={value} onSave={onSave!} />;
  } else {
    main = Part ? <Guard fallback={text(value)}><Part value={value} row={row} props={c.props ?? {}} /></Guard>
      : none && c.type !== 'boolean' ? (look.placeholder ? <span data-lk="placeholder" className="muted">{look.placeholder}</span> : <></>)
      : <Inner type={c.type} value={value} look={look} />;
    if (look.icon && (!none || c.type === 'boolean' || !!look.placeholder)) {
      const iconTone = look.iconColors?.[text(value)];
      const iconEl = <Icon name={look.icon} className={'size-4 shrink-0' + (iconTone ? ' tone-text-' + iconTone : '')} />;
      main = (
        <span data-lk="cell-with-icon" className="inline-flex items-center gap-1.5">
          {!look.iconAfter && iconEl}
          {main}
          {look.iconAfter && iconEl}
        </span>
      );
    }
    if (look.copyable && !none) main = <Copy value={text(value)}>{main}</Copy>;
  }
  const below = look.description ? text(row[c.key + ':description']) : '';
  return below ? <>{main}<span data-lk="description" className="muted block text-xs">{below}</span></> : main;
}

export function Cell({ column: c, row, editable, onSave }: { column: Shown; row: Record<string, unknown>; editable?: boolean; onSave?: (value: unknown) => Promise<void> | void }) {
  return <Slot part="cell" own={DefaultCell} props={{ column: c, row, value: row[c.key], editable, onSave }} />;
}

/** A badge shows what the form's options call a value, such as Pending for pending. */
export function withLabels<C extends { key: string; label?: string; type: string; look?: Look; editable?: ColumnEditable }>(resource: Resource, c: C): C {
  const options = [...resource.fields, ...(resource.filters ?? [])].find((f) => f.key === c.key && f.options?.length)?.options;
  let next = c;
  if (c.type === 'badge' && !c.look?.labels && options) {
    next = { ...next, look: { ...c.look, labels: Object.fromEntries(options.map((o) => [String(o.value), o.label])) } };
  }
  if (c.editable?.type === 'select' && !c.editable.options?.length && options) {
    next = { ...next, editable: { ...c.editable, options } };
  }
  return next;
}

