import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { usePopoverPosition } from './hooks';
import { intlLocale, useT } from './i18n';
import { Icon } from './icons';

const two = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const dayOf = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const good = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(dayOf(s).getTime());
const plus = (s: string, days: number) => { const d = dayOf(s); d.setDate(d.getDate() + days); return ymd(d); };
const months = (s: string, n: number) => { const d = dayOf(s), want = d.getMonth() + n; d.setDate(1); d.setMonth(want); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(dayOf(s).getDate(), last)); return ymd(d); };
// 1 January 2024 was a Monday. Weeks start on Monday.
const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i));

type Props = {
  id?: string; value: string; onChange: (v: string) => void; time?: boolean; seconds?: boolean; min?: string; max?: string;
  invalid?: boolean; describedBy?: string; required?: boolean; labelledBy?: string; label?: string; placeholder?: string; disabled?: boolean; className?: string;
};

/**
 * A date, or a date and time, chosen on a calendar. The value is as a date input's: 2026-12-04, or 2026-12-04T17:30
 * in this person's time.
 */
export function DatePicker({ id, value, onChange, time, seconds, min, max, invalid, describedBy, required, labelledBy, label, placeholder, disabled, className }: Props) {
  const t = useT(), loc = intlLocale();
  const own = useId(), panel = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), grid = useRef<HTMLDivElement>(null);
  const day = value.slice(0, 10), clock = value.slice(11) || (seconds ? '00:00:00' : '00:00');
  const today = ymd(new Date());
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(good(day) ? day : today);
  const [h, m, s] = clock.split(':').map((x) => Number(x) || 0);
  const lo = min?.slice(0, 10), hi = max?.slice(0, 10);
  const off = (d: string) => (!!lo && d < lo) || (!!hi && d > hi);
  const put = (d: string, at = clock) => onChange(time ? `${d}T${at}` : d);
  const place = usePopoverPosition({
    open,
    anchor: () => button.current?.closest('[data-lk=date]'),
    panel,
    width: 300,
    margin: 8,
    flipThreshold: 380,
    gap: 6,
    align: 'start',
    constrainHeight: false,
  });
  // The chosen day has the focus, so the keys move from there.
  useEffect(() => { if (open) grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus(); }, [open, focus]);
  const close = () => { panel.current?.hidePopover(); button.current?.focus(); };
  const choose = (d: string) => {
    if (off(d)) return;
    put(d);
    if (!time) close();
  };
  const keys = (e: KeyboardEvent) => {
    const step: Record<string, () => string> = {
      ArrowLeft: () => plus(focus, -1), ArrowRight: () => plus(focus, 1), ArrowUp: () => plus(focus, -7), ArrowDown: () => plus(focus, 7),
      PageUp: () => months(focus, e.shiftKey ? -12 : -1), PageDown: () => months(focus, e.shiftKey ? 12 : 1),
      Home: () => plus(focus, -((dayOf(focus).getDay() + 6) % 7)), End: () => plus(focus, 6 - ((dayOf(focus).getDay() + 6) % 7)),
    };
    if (step[e.key]) { e.preventDefault(); setFocus(step[e.key]()); }
  };
  const first = dayOf(focus.slice(0, 8) + '01'), start = plus(ymd(first), -((first.getDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => plus(start, i));
  const shown = good(day) ? dayOf(day).toLocaleDateString(loc, { month: 'short', day: 'numeric', ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }) }) + (time ? ' ' + new Date(2000, 0, 1, h, m, s).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}) }) : '') : '';
  const setClock = (part: 0 | 1 | 2, n: number) => {
    const now = [h, m, s];
    now[part] = n;
    put(good(day) ? day : today, now.slice(0, seconds ? 3 : 2).map(two).join(':'));
  };
  const unit = (part: 0 | 1 | 2, name: string, top: number) => <input type="number" aria-label={name} min={0} max={top} className="input w-16 px-2 py-1.5 text-center tabular-nums" value={two([h, m, s][part])}
    onChange={(e) => { const n = Math.round(Number(e.target.value)); if (Number.isFinite(n)) setClock(part, Math.min(top, Math.max(0, n))); }} />;
  // What the button shows is part of its name, so a screen reader says the chosen date.
  const text = shown || placeholder || (time ? t('picker.dateTime') : t('picker.date'));
  return <div data-lk="date" className={'input frame flex items-center !p-0 ' + (disabled ? 'opacity-60 ' : '') + (className ?? '')} aria-invalid={invalid || undefined}>
    <button ref={button} id={id} type="button" disabled={disabled} popoverTarget={own} aria-haspopup="dialog" aria-expanded={open} aria-labelledby={labelledBy ? `${labelledBy} ${own}-value` : undefined} aria-label={labelledBy || !label ? undefined : `${label}, ${text}`}
      aria-describedby={describedBy} aria-required={required || undefined} aria-invalid={invalid || undefined}
      className="bare flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left">
      <Icon name="calendar" className="muted size-4.5" />
      <span id={own + '-value'} className={'truncate ' + (shown ? '' : 'muted')}>{text}</span>
    </button>
    {value && !required && !disabled && <button type="button" data-lk="clear-date" className="icon-btn mr-2" aria-label={t('table.clear')} onClick={() => onChange('')}><Icon name="x" className="size-4" /></button>}
    <div ref={panel} id={own} popover="auto" role="dialog" aria-label={label ?? t('picker.date')} data-lk="calendar" className="surface menu border p-3 shadow-lg"
      onBeforeToggle={(e) => { if (e.target === e.currentTarget && e.newState === 'open') { setFocus(good(day) ? day : today); place(); } }} onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.newState === 'open'); }}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } }}>
      {open && <>
        <div className="mb-2 flex items-center gap-1">
          <button type="button" data-lk="previous-month" className="tool" aria-label={t('picker.prevMonth')} onClick={() => setFocus(months(focus, -1))}><Icon name="left" className="size-4.5 rtl:rotate-180" /></button>
          <span aria-live="polite" className="flex-1 text-center text-sm font-semibold">{first.toLocaleDateString(loc, { month: 'long', year: 'numeric' })}</span>
          <button type="button" data-lk="next-month" className="tool" aria-label={t('picker.nextMonth')} onClick={() => setFocus(months(focus, 1))}><Icon name="right" className="size-4.5 rtl:rotate-180" /></button>
        </div>
        <div role="grid" ref={grid} onKeyDown={keys} className="grid grid-cols-7 gap-0.5 text-center text-sm">
          {weekdays.map((w) => <abbr key={w.getDay()} title={w.toLocaleDateString(loc, { weekday: 'long' })} className="muted py-1 text-xs font-medium no-underline">{w.toLocaleDateString(loc, { weekday: 'narrow' })}</abbr>)}
          {cells.map((c) => {
            const mine = c === day, here = c.slice(0, 7) === focus.slice(0, 7);
            return <button key={c} type="button" data-day={c} tabIndex={c === focus ? 0 : -1} disabled={off(c)} aria-pressed={mine} aria-current={c === today ? 'date' : undefined}
              aria-label={dayOf(c).toLocaleDateString(loc, { dateStyle: 'full' })} className={'day grid aspect-square place-items-center tabular-nums ' + (here ? '' : 'muted opacity-60')}
              onClick={() => { setFocus(c); choose(c); }}>{dayOf(c).getDate()}</button>;
          })}
        </div>
        {time && <div className="mt-3 flex items-center justify-center gap-1.5 border-t pt-3 text-sm" data-lk="time">
          <Icon name="clock" className="muted mr-1 size-4.5" />{unit(0, t('picker.hour'), 23)}<span aria-hidden="true">:</span>{unit(1, t('picker.minute'), 59)}{seconds && <><span aria-hidden="true">:</span>{unit(2, t('picker.second'), 59)}</>}
        </div>}
        <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
          <button type="button" data-lk="today" className="row-btn" disabled={off(today)} onClick={() => { setFocus(today); choose(today); }}>{t('dates.today')}</button>
          {time ? <button type="button" className="btn primary px-3 py-1.5" onClick={close}>{t('form.close')}</button>
            : !required && value && <button type="button" className="row-btn muted" onClick={() => { onChange(''); close(); }}>{t('table.clear')}</button>}
        </div>
      </>}
    </div>
  </div>;
}
