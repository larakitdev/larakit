import { useEffect, useId, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import type { Group, Place } from './api';
import { Badge } from './button';
import { useT } from './i18n';
import { Icon } from './icons';
import { Slot, type Parts } from './plugins';

type All = { columns: number; spans: Record<string, number>; wrong: string[]; Field: Parts['form']['Field'] };
const keys = (list: Place[]): string[] => list.flatMap((p) => ('field' in p ? [p.field] : keys(p.items)));
const cell = (span: number, columns: number): CSSProperties => ({ '--span': span === 1 ? 'auto' : span < 0 ? '1 / -1' : `span ${Math.min(span, columns)}` } as CSSProperties);

function Items({ items, columns, ...all }: All & { items: Place[] }) {
  return <div className="form-grid" style={{ '--cols': columns } as CSSProperties}>
    {items.map((p, i) => 'field' in p ? <div key={p.field} className="min-w-0" style={cell(all.spans[p.field] ?? 1, columns)}><all.Field name={p.field} /></div>
      : <div key={(keys(p.items)[0] ?? p.type) + '-' + i} className="min-w-0" style={cell(p.span ?? -1, columns)}><Box {...all} columns={columns} group={p} /></div>)}
  </div>;
}

function DefaultTabs({ tabs, active, onSelect }: Parts['tabs']) {
  const tr = useT();
  const id = useId();
  const now = Math.min(active, Math.max(0, tabs.length - 1));
  const move = (e: KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault(); onSelect(to);
    document.getElementById(id + 't' + to)?.focus();
  };
  return <div data-lk="tabs">
    <div role="tablist" className="tabs mb-4 flex gap-1 overflow-x-auto border-b">
      {tabs.map((t, i) => <button key={i} type="button" role="tab" id={id + 't' + i} data-lk="tab" aria-selected={i === now} aria-controls={id + 'p' + i} tabIndex={i === now ? 0 : -1}
        className="tab -mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap" onClick={() => onSelect(i)} onKeyDown={(e) => move(e, i)}>
        {t.icon && <Icon name={t.icon} className="size-4 shrink-0" />}
        <span>{t.heading}</span>
        {t.badge && <Badge label={t.badge} color={t.badgeColor} />}
        {t.wrong && <><span className="sr-only">{tr('form.hasErrors')}</span><span aria-hidden="true" className="danger ml-1">●</span></>}</button>)}
    </div>
    {tabs.map((t, i) => <div key={i} role="tabpanel" id={id + 'p' + i} aria-labelledby={id + 't' + i} hidden={i !== now}>{t.content}</div>)}
  </div>;
}

/** One tab at a time. A tab with an error opens, so the error is seen. */
function Tabs({ group: g, ...all }: All & { group: Group }) {
  const rawTabs = g.items.filter((p): p is Group => 'items' in p);
  const [open, setOpen] = useState(0);
  const wrong = rawTabs.findIndex((t) => keys(t.items).some((k) => all.wrong.includes(k)));
  useEffect(() => { if (wrong >= 0 && !keys(rawTabs[open]?.items ?? []).some((k) => all.wrong.includes(k))) setOpen(wrong); }, [all.wrong.join()]);
  const rendered = rawTabs.map((t) => ({
    heading: t.heading,
    icon: t.icon,
    badge: t.badge,
    badgeColor: t.badgeColor,
    wrong: keys(t.items).some((k) => all.wrong.includes(k)),
    content: <Items {...all} columns={t.columns ?? 1} items={t.items} />,
  }));
  return <Slot part="tabs" own={DefaultTabs} props={{ tabs: rendered, active: open, onSelect: setOpen, group: g }} />;
}

function Callout({ group: g, ...all }: All & { group: Group }) {
  const tone = g.color ?? 'info';
  const pad = g.compact ? 'p-3' : 'p-4';
  return (
    <div data-lk="callout" data-color={tone} className={`callout tone-${tone} border ${pad}`}>
      <div className="flex items-start gap-3">
        {g.icon && <Icon name={g.icon} className="callout-icon mt-0.5 size-5 shrink-0" />}
        <div className="min-w-0 flex-1">
          {(g.heading || g.badge) && (
            <div className="flex flex-wrap items-center gap-2">
              {g.heading && <h3 data-lk="heading" className="text-sm font-semibold">{g.heading}</h3>}
              {g.badge && <Badge label={g.badge} color={g.badgeColor ?? tone} />}
            </div>
          )}
          {g.description && <p className={'callout-desc text-sm ' + (g.heading ? 'mt-1' : '')}>{g.description}</p>}
          {g.items.length > 0 && (
            <div className="mt-3">
              <Items {...all} columns={g.columns ?? 1} items={g.items} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Multi-step wizard stepper with error auto-jump and optional skippable navigation. */
function Wizard({ group: g, ...all }: All & { group: Group }) {
  const tr = useT();
  const steps = g.items.filter((p): p is Group => 'items' in p);
  const [active, setActive] = useState(0);
  const now = Math.min(active, Math.max(0, steps.length - 1));
  const stepHasError = (s?: Group) => (s ? keys(s.items).some((k) => all.wrong.includes(k)) : false);
  const firstWrong = steps.findIndex((s) => stepHasError(s));

  useEffect(() => {
    if (firstWrong >= 0 && !stepHasError(steps[now])) setActive(firstWrong);
  }, [all.wrong.join()]);

  if (!steps.length) return null;

  return (
    <div data-lk="wizard" className="wizard surface space-y-4 border p-4">
      {(g.heading || g.description) && (
        <div>
          {g.heading && <h3 data-lk="heading" className="font-semibold">{g.heading}</h3>}
          {g.description && <p className="muted text-sm">{g.description}</p>}
        </div>
      )}
      <nav aria-label={g.heading || tr('form.wizardSteps')}>
        <ol className="wizard-steps flex flex-wrap gap-2 border-b pb-3">
          {steps.map((s, i) => {
            const hasError = stepHasError(s);
            const isCurrent = i === now;
            const isDone = i < now && !hasError;
            const canClick = !!g.skippable || i <= now || hasError;
            return (
              <li key={i} className="min-w-0">
                <button
                  type="button"
                  data-lk="wizard-step"
                  data-state={hasError ? 'error' : isCurrent ? 'current' : isDone ? 'done' : 'upcoming'}
                  aria-current={isCurrent ? 'step' : undefined}
                  disabled={!canClick}
                  className="wizard-step btn inline-flex items-center gap-2 text-sm"
                  data-size="sm"
                  data-variant={isCurrent ? 'soft' : 'ghost'}
                  data-color={hasError ? 'danger' : isCurrent ? 'primary' : undefined}
                  onClick={() => setActive(i)}
                >
                  <span className="wizard-num grid size-5 shrink-0 place-items-center rounded-full text-xs font-semibold">
                    {hasError ? '!' : isDone ? <Icon name="check" className="size-3.5" strokeWidth={2.5} /> : s.icon ? <Icon name={s.icon} className="size-3.5" /> : i + 1}
                  </span>
                  <span className="truncate">{s.heading || String(i + 1)}</span>
                  {s.badge && <Badge label={s.badge} color={s.badgeColor} />}
                  {hasError && (
                    <>
                      <span className="sr-only">{tr('form.hasErrors')}</span>
                      <span aria-hidden="true" className="danger">●</span>
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      {steps.map((s, i) => (
        <div key={i} data-lk="step" hidden={i !== now}>
          {s.description && <p className="muted mb-3 text-sm">{s.description}</p>}
          <Items {...all} columns={s.columns ?? 1} items={s.items} />
        </div>
      ))}
      <div data-lk="wizard-nav" className="flex items-center justify-between gap-2 border-t pt-3">
        <button
          type="button"
          data-lk="wizard-prev"
          disabled={now === 0}
          className="btn inline-flex items-center gap-1.5"
          data-size="sm"
          onClick={() => setActive((x) => Math.max(0, x - 1))}
        >
          <Icon name="left" className="size-4 rtl:rotate-180" />
          <span>{tr('form.previous')}</span>
        </button>
        {now < steps.length - 1 && (
          <button
            type="button"
            data-lk="wizard-next"
            className="btn inline-flex items-center gap-1.5"
            data-size="sm"
            data-variant="soft"
            data-color="primary"
            onClick={() => setActive((x) => Math.min(steps.length - 1, x + 1))}
          >
            <span>{tr('form.next')}</span>
            <Icon name="right" className="size-4 rtl:rotate-180" />
          </button>
        )}
      </div>
    </div>
  );
}

function Box({ group: g, ...all }: All & { group: Group }) {
  if (g.type === 'tabs') return <Tabs group={g} {...all} />;
  if (g.type === 'callout') return <Callout group={g} {...all} />;
  if (g.type === 'wizard') return <Wizard group={g} {...all} />;
  return <Card group={g} {...all} />;
}

function DefaultSection({ group: g, open, onToggle, children }: Parts['section']) {
  const id = useId();
  if (g.type === 'fieldset') {
    return (
      <fieldset data-lk="fieldset" className="surface min-w-0 border p-4">
        <legend className="inline-flex items-center gap-1.5 px-1 text-sm font-medium">
          {g.icon && <Icon name={g.icon} className="muted size-4 shrink-0" />}
          <span>{g.heading}</span>
          {g.badge && <Badge label={g.badge} color={g.badgeColor} />}
        </legend>
        {children}
      </fieldset>
    );
  }
  const head: ReactNode = (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {g.icon && <Icon name={g.icon} className="muted size-5 shrink-0" />}
        <h3 id={id} data-lk="heading" className="font-semibold">{g.heading}</h3>
        {g.badge && <Badge label={g.badge} color={g.badgeColor} />}
      </div>
      {g.description && <p className="muted text-sm">{g.description}</p>}
    </>
  );
  const pad = g.compact ? 'p-3' : 'p-4';
  if (g.collapsible) return <details data-lk="section" className={'section surface border ' + pad} open={open} onToggle={(e) => { if (e.target === e.currentTarget) onToggle?.(e.currentTarget.open); }}>
    <summary className="flex items-center gap-3"><span className="min-w-0 flex-1">{head}</span><Icon name="down" className="arrow muted size-4 transition-[rotate] motion-reduce:transition-none" /></summary>
    <div className={g.compact ? 'mt-3' : 'mt-4'}>{children}</div>
  </details>;
  return <section data-lk="section" aria-labelledby={id} className={(g.aside ? 'aside ' : 'surface border ' + pad)}>
    <div className={g.aside ? '' : g.compact ? 'mb-3' : 'mb-4'}>{head}</div>
    {g.aside ? <div className={'surface min-w-0 border ' + pad}>{children}</div> : children}
  </section>;
}

function Card({ group: g, ...all }: All & { group: Group }) {
  const [open, setOpen] = useState(!g.collapsed);
  const own = keys(g.items), wrong = own.some((k) => all.wrong.includes(k));
  // An error in a closed section would not be seen.
  useEffect(() => { if (wrong) setOpen(true); }, [wrong, all.wrong.join()]);
  const inner = <Items {...all} columns={g.columns ?? 1} items={g.items} />;
  if (g.type === 'grid' || g.type === 'step') return inner;
  return <Slot part="section" own={DefaultSection} props={{ group: g, heading: g.heading, description: g.description, collapsible: g.collapsible, open, aside: g.aside, compact: g.compact, wrong, onToggle: setOpen, children: inner }} />;
}

/** The fields of a form where the server puts them. */
export const Fields = ({ layout, Field }: Parts['form']) => <Items columns={layout.columns} spans={layout.spans} wrong={layout.wrong} items={layout.items} Field={Field} />;
