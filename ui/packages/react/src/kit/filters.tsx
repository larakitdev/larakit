import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { list, type Choice, type Field, type Resource } from './api';
import { Badge, Btn, Modal } from './button';
import { shown } from './cell';
import { usePopoverPosition } from './hooks';
import { useT } from './i18n';
import { Icon } from './icons';
import { DatePicker } from './picker';
import { Slot, type Parts } from './plugins';
import { FieldSelect, Labels } from './select';

export type Chosen = Record<string, string[]>;

/** What the filters are when the table opens. */
export const start = (filters: Field[] = []): Chosen => Object.fromEntries(filters.filter((f) => f.default !== undefined).map((f) => [f.key, list(f.default)]));

/** Adds the chosen filters to a query. */
export function ask(q: URLSearchParams, chosen: Chosen) {
  for (const [name, values] of Object.entries(chosen)) for (const v of values) q.append('filter.' + name, v);
}

const on = (values?: string[]) => !!values?.some((v) => v !== '');
export const count = (chosen: Chosen) => Object.values(chosen).filter(on).length;

type Props = { resource: Resource; baseUrl?: string; chosen: Chosen; onChange: (chosen: Chosen) => void };

/** Larakit's input of one filter. */
export function Control({ resource, baseUrl, field: f, chosen, onChange }: Props & { field: Field }) {
  const t = useT();
  const id = 'filter-' + f.key, values = chosen[f.key] ?? [];
  const prefix = baseUrl ?? `/${resource.name}`;
  const set = (v: string[]) => { const { [f.key]: _, ...rest } = chosen; onChange(on(v) ? { ...rest, [f.key]: v } : rest); };
  if (f.type === 'toggle') return <label className="flex cursor-pointer items-center gap-2 text-sm font-medium"><input type="checkbox" id={id} className="check" checked={on(values)} onChange={(e) => set(e.target.checked ? ['on'] : [])} />{f.label}</label>;
  if (f.type === 'dates') return <fieldset><legend className="mb-1 text-sm font-medium">{f.label}</legend><div className="grid grid-cols-2 gap-2">
    {[t('filters.from'), t('filters.until')].map((name, i) => <div key={i} className="text-xs"><span className="mb-1 block">{name}</span><DatePicker label={`${f.label}: ${name.toLocaleLowerCase()}`} placeholder={name} className="text-sm" value={values[i] ?? ''} min={i ? values[0] || undefined : undefined} max={i ? undefined : values[1] || undefined}
      onChange={(v) => set(i ? [values[0] ?? '', v] : [v, values[1] ?? ''])} /></div>)}
  </div></fieldset>;
  return <div><label htmlFor={id} className="mb-1 block text-sm font-medium">{f.label}</label>
    <FieldSelect id={id} url={`${prefix}/filters/${f.key}`} options={f.options} settings={{ placeholder: t('form.all'), ...f.select }} value={values} invalid={false} onKnown={() => {}} onChange={set} /></div>;
}

type MenuProps = { name: string; label: ReactNode; children: ReactNode; title?: string; button?: string; width?: number; pad?: string; onOpen?: () => void };

/** A button that opens a panel below itself, or above when there is more room. */
export function Menu({ name, label, children, title, button: look = 'btn', width: wanted = 340, pad = 'p-4', onOpen }: MenuProps) {
  const button = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const place = usePopoverPosition({
    open,
    anchor: () => button.current,
    panel,
    width: wanted,
    margin: 16,
    flipThreshold: 300,
    gap: 6,
    align: 'auto',
    minHeight: 160,
    heightOffset: 22,
    onHashChange: () => panel.current?.hidePopover(),
  });
  return <>
    <button ref={button} type="button" data-lk={name} className={look} title={title} aria-label={title} aria-expanded={open} aria-controls={'menu-' + name} popoverTarget={'menu-' + name}>{label}</button>
    <div ref={panel} id={'menu-' + name} popover="auto" data-lk={name + '-menu'} className={'surface menu border shadow-lg ' + pad} onToggle={(e) => {
      // A popover inside, such as a calendar, says it opened or closed too.
      if (e.target !== e.currentTarget) return;
      setOpen(e.newState === 'open');
      if (e.newState === 'open') onOpen?.();
      // What had the focus is gone with the panel.
      if (e.newState === 'closed' && (document.activeElement === document.body || panel.current?.contains(document.activeElement))) button.current?.focus();
    }} onBeforeToggle={(e) => { if (e.newState === 'open') place(); }}>{open && children}</div>
  </>;
}

function useFilterDraft(chosen: Chosen, defer: boolean | undefined, onChange: (chosen: Chosen) => void) {
  const [draft, setDraft] = useState<Chosen>(chosen);
  useEffect(() => { setDraft(chosen); }, [chosen]);
  const active = defer ? draft : chosen;
  const update = (next: Chosen) => {
    if (defer) setDraft(next);
    else onChange(next);
  };
  const reset = () => {
    setDraft({});
    onChange({});
  };
  const apply = (after?: () => void) => {
    onChange(draft);
    after?.();
  };
  return { active, update, reset, apply, activeCount: count(active), appliedCount: count(chosen) };
}

function FilterTrigger({ words, n, expanded, onClick }: { words?: boolean; n: number; expanded: boolean; onClick: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      data-lk="filters"
      className={words ? 'btn flex items-center gap-2' : 'tool relative'}
      title={words ? undefined : n ? `${t('table.filters')}, ${t('filters.countOn', { count: n })}` : t('table.filters')}
      aria-label={words ? undefined : n ? `${t('table.filters')}, ${t('filters.countOn', { count: n })}` : t('table.filters')}
      aria-expanded={expanded}
      onClick={onClick}
    >
      {words ? <><Icon name="filter" className="size-4" />{t('table.filters')}{n > 0 && <Badge label={String(n)} className="px-1.5" />}</> : <><Icon name="filter" />{n > 0 && <span className="count">{n}</span>}</>}
    </button>
  );
}

/** Inline collapsible filter bar rendered above the table when `filtersLayout === 'above'`. */
export function FiltersAbove({ resource, baseUrl, chosen, defer, onChange }: { resource: Resource; baseUrl?: string; chosen: Chosen; defer?: boolean; onChange: (chosen: Chosen) => void }) {
  const t = useT();
  const filters = resource.filters ?? [];
  const { active, update, reset, apply, activeCount, appliedCount } = useFilterDraft(chosen, defer, onChange);
  if (!filters.length) return null;
  const canReset = activeCount > 0 || appliedCount > 0;
  return (
    <div data-lk="filters-above" className="border-b px-4 py-3">
      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {filters.map((f) => <Control key={f.key} resource={resource} baseUrl={baseUrl} field={f} chosen={active} onChange={update} />)}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button type="button" data-lk="filters-reset" className="danger text-sm font-medium disabled:opacity-40" disabled={!canReset} onClick={reset}>
          {t('table.reset')}
        </button>
        {defer && (
          <Btn dataLk="filters-apply" variant="solid" color="primary" size="sm" label={t('table.applyFilters')} onClick={() => apply()} />
        )}
      </div>
    </div>
  );
}

function DefaultFilters(props: Parts['filters']) {
  const t = useT();
  const modalId = useId();
  const [modalOpen, setModalOpen] = useState(false);
  const [localAboveOpen, setLocalAboveOpen] = useState(true);
  const { resource, baseUrl, chosen, onChange, words, defer, layout = 'popover', aboveOpen, onToggleAbove } = props;
  const filters = resource.filters ?? [], n = count(chosen);
  const { active, update, reset, apply, activeCount, appliedCount } = useFilterDraft(chosen, defer, onChange);
  if (!filters.length) return null;
  const canReset = activeCount > 0 || appliedCount > 0;

  if (layout === 'above') {
    const isOpen = aboveOpen ?? localAboveOpen;
    return <FilterTrigger words={words} n={n} expanded={isOpen} onClick={() => (onToggleAbove ? onToggleAbove() : setLocalAboveOpen((o) => !o))} />;
  }

  if (layout === 'modal') {
    return (
      <>
        <FilterTrigger words={words} n={n} expanded={modalOpen} onClick={() => setModalOpen(true)} />
        {modalOpen && (
          <Modal kind="ask" dataLk="filters-modal" titleId={modalId} widthClass="max-w-md" portal onClose={() => setModalOpen(false)}>
            <div className="mb-4 flex items-center gap-2">
              <h2 id={modalId} className="mr-auto text-lg font-semibold">{t('table.filters')}</h2>
              <button type="button" data-lk="filters-reset" className="danger text-sm font-medium disabled:opacity-40" disabled={!canReset} onClick={reset}>
                {t('table.reset')}
              </button>
              <button type="button" className="icon-btn" aria-label={t('form.close')} onClick={() => setModalOpen(false)}>
                <Icon name="x" className="size-4" />
              </button>
            </div>
            <div className="space-y-4">
              {filters.map((f) => <Control key={f.key} resource={resource} baseUrl={baseUrl} field={f} chosen={active} onChange={update} />)}
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t pt-4">
              <Btn dataLk="filters-close" label={t('form.close')} onClick={() => setModalOpen(false)} />
              {defer && (
                <Btn dataLk="filters-apply" variant="solid" color="primary" label={t('table.applyFilters')} onClick={() => apply(() => setModalOpen(false))} />
              )}
            </div>
          </Modal>
        )}
      </>
    );
  }

  return <Menu name="filters" title={words ? undefined : n ? `${t('table.filters')}, ${t('filters.countOn', { count: n })}` : t('table.filters')} button={words ? 'btn flex items-center gap-2' : 'tool relative'}
    label={words ? <><Icon name="filter" className="size-4" />{t('table.filters')}{n > 0 && <Badge label={String(n)} className="px-1.5" />}</> : <><Icon name="filter" />{n > 0 && <span className="count">{n}</span>}</>}>
    <div className="mb-4 flex items-center"><p className="mr-auto font-semibold">{t('table.filters')}</p><button type="button" data-lk="filters-reset" className="danger text-sm font-medium disabled:opacity-40" disabled={!canReset} onClick={reset}>{t('table.reset')}</button></div>
    <div className="space-y-4">{filters.map((f) => <Control key={f.key} resource={resource} baseUrl={baseUrl} field={f} chosen={active} onChange={update} />)}</div>
    {defer && (
      <div className="mt-4 flex justify-end border-t pt-3">
        <Btn dataLk="filters-apply" variant="solid" color="primary" size="sm" label={t('table.applyFilters')} onClick={() => apply(() => (document.getElementById('menu-filters') as HTMLElement & { hidePopover?: () => void })?.hidePopover?.())} />
      </div>
    )}
  </Menu>;
}

export function Filters(props: Props & { words?: boolean; defer?: boolean; layout?: 'popover' | 'above' | 'modal'; aboveOpen?: boolean; onToggleAbove?: () => void }) {
  return <Slot part="filters" own={DefaultFilters} props={props} />;
}

function Text({ resource, baseUrl, field: f, values }: { resource: Resource; baseUrl?: string; field: Field; values: string[] }) {
  const t = useT();
  const prefix = baseUrl ?? `/${resource.name}`;
  if (f.type === 'toggle') return <>{f.label}</>;
  if (f.type === 'dates') return <>{f.label}: {values[0] && t('filters.fromDate', { date: shown(values[0], { format: 'date' }) }) + ' '}{values[1] && t('filters.untilDate', { date: shown(values[1], { format: 'date' }) })}</>;
  return <>{f.label}: <Labels url={`${prefix}/filters/${f.key}`} options={f.options as Choice[]} settings={f.select} value={values} /></>;
}

/** The filters that are on, each with a button that removes it. */
export function Chips({ resource, baseUrl, chosen, onChange }: Props) {
  const t = useT();
  const active = (resource.filters ?? []).filter((f) => on(chosen[f.key]));
  if (!active.length) return null;
  return <ul data-lk="filter-chips" aria-label={t('table.activeFilters')} className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
    {active.map((f) => <li key={f.key} className="badge flex items-center gap-1 px-2 py-1 text-xs"><span><Text resource={resource} baseUrl={baseUrl} field={f} values={chosen[f.key]} /></span>
      <button type="button" className="chip-remove px-1" aria-label={t('table.removeFilter', { label: f.label })} onClick={() => { const { [f.key]: _, ...rest } = chosen; onChange(rest); }}>✕</button></li>)}
    {active.length > 1 && <li><button type="button" className="text-xs underline" onClick={() => onChange({})}>{t('table.removeAll')}</button></li>}
  </ul>;
}
