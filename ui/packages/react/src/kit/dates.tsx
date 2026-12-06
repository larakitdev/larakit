import { useState } from 'react';
import { currentPanelPath } from './api';
import { useT } from './i18n';
import { DatePicker } from './picker';
import { Select } from './select';

export type Choice = { kind: string; from: string; to: string };
const key = () => 'larakit:dates:' + currentPanelPath();
const day = 86400000;
// Days start at midnight UTC, as on the server.
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

const counts = (days: number) => [...new Set([7, 30, 90, days])].sort((a, b) => a - b);

/** The first and last day of a choice. */
function range({ kind, from, to }: Choice): [string, string] {
  const now = Date.now(), today = iso(now);
  if (kind === 'month') return [today.slice(0, 8) + '01', today];
  if (kind === 'year') return [today.slice(0, 5) + '01-01', today];
  if (kind === 'own') return [from, to];
  return [iso(now - (Number(kind) - 1) * day), today];
}

/** What to send to the server, and whether it makes sense. */
export function query(choice: Choice): string {
  const [from, to] = range(choice);
  return '?' + new URLSearchParams({ from, to });
}

export function useDates(days: number): [Choice, (c: Choice) => void] {
  const [choice, set] = useState<Choice>(() => {
    try { // The setting may have changed since, and other code can write here too.
      const c = JSON.parse(sessionStorage.getItem(key()) ?? '');
      if (['month', 'year', ...counts(days).map(String)].includes(c.kind) || (c.kind === 'own' && c.from && c.to)) return { kind: c.kind, from: String(c.from), to: String(c.to) };
    } catch { /* none yet */ }
    return { kind: String(days), from: '', to: '' };
  });
  return [choice, (c) => { try { sessionStorage.setItem(key(), JSON.stringify(c)); } catch { /* private window */ } set(c); }];
}

export function DateFilter({ days, choice, onChange }: { days: number; choice: Choice; onChange: (c: Choice) => void }) {
  const t = useT();
  const [own, setOwn] = useState(choice.kind === 'own');
  const [first, last] = range(choice);
  const [from, setFrom] = useState(first), [to, setTo] = useState(last);
  const kinds = [...counts(days).map((n) => ({ value: String(n), label: n === 1 ? t('dates.today') : t('dates.lastDays', { days: n }) })),
    { value: 'month', label: t('dates.thisMonth') }, { value: 'year', label: t('dates.thisYear') }, { value: 'own', label: t('dates.custom') }];
  const wrong = !from || !to || from > to;
  return (
    <div data-lk="dates" className="flex flex-wrap items-center gap-2 text-sm">
      <Select label={t('dates.label')} className="!w-auto min-w-40" value={[own ? 'own' : choice.kind]} options={kinds} chosen={(v) => kinds.find((k) => k.value === v)?.label ?? v} onChange={([kind]) => {
        setOwn(kind === 'own');
        if (kind === 'own') { setFrom(first); setTo(last); } else onChange({ kind, from: '', to: '' });
      }} />
      {own && <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (!wrong) onChange({ kind: 'own', from, to }); }}>
        <DatePicker label={t('dates.from')} className="w-44" required value={from} max={to || undefined} onChange={setFrom} />
        <DatePicker label={t('dates.to')} className="w-44" required value={to} min={from || undefined} onChange={setTo} />
        <button data-lk="apply-dates" className="btn" disabled={wrong}>{t('dates.show')}</button>
      </form>}
    </div>
  );
}
