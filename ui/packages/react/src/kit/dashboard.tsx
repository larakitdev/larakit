import { router } from '@inertiajs/react';
import { createContext, Suspense, useContext, useEffect, useState, type ComponentType } from 'react';
import { component as appComponent, Missing } from '../components';
import type { ComponentWidgetProps } from '../plugins';
import { Btn, PageHeader } from './button';
import { Cell } from './cell';
import { Area, Bars, Columns, DataTable, Doughnut, Key, Line, Pie, full, short, ticks } from './charts';
import { alignClass } from './hooks';
import { useT } from './i18n';
import { Icon } from './icons';
import { Loading, useDelayed } from './loading';
import { href as record } from './search';
import { Guard, Slot, widget as component, type Parts } from './plugins';
import { DateFilter, query, useDates } from './dates';
import { useActions } from './table';
import { PageForm } from './pageform';
import { api, currentPanelPath, text, fail, type Chart, type ListData, type MenuPage, type Panel, type Point, type Stat, type Widget, type WidgetFilter } from './api';

export { ticks };

/** Where a widget links to: a full web address as it is, or an address in the panel. */
export const to = (href: string) => (/^(https?:|mailto:|\/|#)/i.test(href) ? href : currentPanelPath() + '/' + href);
/** A link to another site opens in a new tab, as the menu's do. */
const away = (href: string) => (href.startsWith('https://') ? { target: '_blank', rel: 'noreferrer' } : {});

const PanelContext = createContext<Panel | null>(null);
const QueryContext = createContext('');
/** Where the widgets load from: the dashboard's, or a page's. */
const BaseContext = createContext('/dashboard/');

function WidgetBox({ name }: { name: string }) {
  const panel = useContext(PanelContext), widget = panel?.dashboard.find((w) => w.name === name);
  return panel && widget ? <Box widget={widget} panel={panel} /> : null;
}

function Widgets({ widgets, Widget }: Parts['dashboard']) {
  return <div data-lk="dashboard" className="grid gap-4 lg:grid-cols-2">{widgets.map((w) => <Widget key={w.name} name={w.name} />)}</div>;
}

export function Dashboard({ panel }: { panel: Panel }) {
  const t = useT();
  const [choice, choose] = useDates(panel.dates);
  const widgets = panel.dashboard.map(({ name, label, type, wide }) => ({ name, label, type, wide }));
  return (
    <PanelContext value={panel}><QueryContext value={panel.dates ? query(choice) : ''}>
      <PageHeader title={t('nav.dashboard')} actions={panel.dates > 0 ? <DateFilter days={panel.dates} choice={choice} onChange={choose} /> : undefined} />
      <Slot part="dashboard" own={Widgets} props={{ widgets, Widget: WidgetBox }} />
    </QueryContext></PanelContext>
  );
}

/** A page of the panel, or of a record when `at` is where it is asked, such as `posts/7/pages/history`. */
export function PanelPage({ page, panel, at = page.name ?? '', back }: { page: MenuPage; panel: Panel; at?: string; back?: { href: string; label: string } }) {
  const [round, setRound] = useState(0);
  // After an action, the widgets load again, as they may show what it changed.
  const [run, asked] = useActions({ name: at, headerActions: page.actions }, () => setRound((n) => n + 1));
  return (
    <PanelContext value={panel}><BaseContext value={`/${at}/widgets/`}>
      {back && <a data-lk="back" href={back.href} className="muted mb-3 inline-flex items-center gap-1 text-sm hover:underline"><Icon name="left" className="size-4 rtl:rotate-180" />{back.label}</a>}
      <PageHeader title={page.label} description={page.description} actions={page.actions?.length ? <>{page.actions.map((a) => <Btn key={a.name} dataLk={'header-' + a.name} label={a.label} icon={a.icon} color={a.color} variant={a.variant} size={a.size} danger={a.danger} iconOnly={a.iconOnly} onClick={() => run(null, a.name)} />)}</> : undefined} />
      {page.form && <div className={page.widgets?.length ? 'mb-6' : ''}><PageForm page={page.name ?? ''} fields={page.form.fields} items={page.form.items} columns={page.form.columns} canSave={page.form.canSave} /></div>}
      {page.widgets?.length ? <div key={round} data-lk="page-widgets" className="grid gap-4 lg:grid-cols-2">{page.widgets.map((w) => <Box key={w.name} widget={w} panel={panel} />)}</div> : null}
      {asked}
    </BaseContext></PanelContext>
  );
}

function initialFilters(filters?: WidgetFilter[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of filters ?? []) {
    if (f.default !== undefined && f.default !== null && f.default !== '') out[f.name] = String(f.default);
  }
  return out;
}

/** Combines panel date query parameters with widget-level `filter_<name>=<val>` params. */
export function buildWidgetQuery(dateQuery: string, filters: Record<string, string>): string {
  const params = new URLSearchParams(dateQuery.startsWith('?') ? dateQuery.slice(1) : dateQuery);
  for (const [name, value] of Object.entries(filters)) {
    if (value !== '') params.set('filter_' + name, value);
  }
  const qs = params.toString();
  return qs ? '?' + qs : '';
}

function WidgetFilters({
  widgetName,
  filters,
  defer,
  values,
  hasAny,
  onSelect,
  onApply,
  onReset,
}: {
  widgetName: string;
  filters: WidgetFilter[];
  defer: boolean;
  values: Record<string, string>;
  hasAny: boolean;
  onSelect: (name: string, value: string) => void;
  onApply: () => void;
  onReset: () => void;
}) {
  const t = useT();
  return (
    <div data-lk="widget-filters" className="flex flex-wrap items-center gap-1.5">
      {filters.map((f) => {
        const fid = `wf-${widgetName}-${f.name}`;
        const hasEmpty = f.options.some((o) => String(o.value) === '');
        return (
          <span key={f.name} className="inline-flex items-center">
            <label htmlFor={fid} className="sr-only">{f.label}</label>
            <select
              id={fid}
              data-lk="widget-filter"
              data-name={f.name}
              aria-label={f.label}
              className="input w-auto py-1 text-xs"
              value={values[f.name] ?? ''}
              onChange={(e) => onSelect(f.name, e.target.value)}
            >
              {!hasEmpty && <option value="">{f.placeholder ?? `${f.label}: ${t('form.all')}`}</option>}
              {f.options.map((o) => (
                <option key={String(o.value)} value={String(o.value)} disabled={o.disabled}>
                  {o.label}
                </option>
              ))}
            </select>
          </span>
        );
      })}
      {defer && (
        <>
          <button type="button" data-lk="widget-filters-apply" data-size="xs" data-variant="solid" className="btn primary" onClick={onApply}>
            {t('table.applyFilters')}
          </button>
          <button type="button" data-lk="widget-filters-reset" data-size="xs" className="btn" disabled={!hasAny} onClick={onReset}>
            {t('table.reset')}
          </button>
        </>
      )}
    </div>
  );
}

function Box({ widget, panel }: { widget: Widget; panel: Panel }) {
  const t = useT();
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState('');
  const [again, setAgain] = useState(0);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, string>>(() => initialFilters(widget.filters));
  const [draftFilters, setDraftFilters] = useState<Record<string, string>>(appliedFilters);
  const query = useContext(QueryContext), base = useContext(BaseContext);
  const requestQuery = buildWidgetQuery(query, appliedFilters);
  const [answered, setAnswered] = useState(requestQuery); // the dates & filters that the data is for
  const old = answered !== requestQuery;
  const wait = useDelayed(data === undefined && !error);
  useEffect(() => {
    const stop = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The next request is planned after the last one ends, so slow answers never pile up.
    const load = async () => {
      if (!document.hidden) {
        try {
          const fresh = await api(base + widget.name + requestQuery, 'GET', undefined, stop.signal);
          if (stop.signal.aborted) return;
          setData(fresh); setAnswered(requestQuery); setError('');
        } catch (e) {
          if (stop.signal.aborted) return;
          // Numbers for other dates/filters would be wrong here. After a failed poll, the last ones still help.
          setAnswered((was) => { if (was !== requestQuery) setData(undefined); return requestQuery; });
          setError(fail(e));
        }
      }
      if (widget.poll && !stop.signal.aborted) timer = setTimeout(load, widget.poll * 1000);
    };
    load();
    // A page that was opened in the background loads when it is first seen.
    const seen = () => { if (!document.hidden) { clearTimeout(timer); load(); } };
    const waiting = document.hidden;
    if (waiting) document.addEventListener('visibilitychange', seen, { once: true });
    return () => { stop.abort(); clearTimeout(timer); document.removeEventListener('visibilitychange', seen); };
  }, [widget.name, widget.poll, again, requestQuery, base]);
  const id = 'w-' + widget.name;
  const defer = !!widget.deferFilters;
  const shownFilters = defer ? draftFilters : appliedFilters;
  const hasAnyFilter = Object.values(draftFilters).some(Boolean) || Object.values(appliedFilters).some(Boolean);
  return (
    <Slot part="widget" own={DefaultWidget} props={{ widget, loading: data === undefined && !error, error, stale: old, onRetry: () => { setError(''); setAgain((n) => n + 1); }, children: (
      <section data-lk="widget" data-name={widget.name} data-type={widget.type} aria-labelledby={id} aria-busy={old || (data === undefined && !error)}
        className={'surface min-w-0 border p-5 ' + (widget.wide ? 'lg:col-span-2' : '')}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id={id} data-lk="title" className="text-[0.9375rem] font-semibold tracking-[-0.01em]">{widget.label}</h2>
          {(!!widget.filters?.length || !!widget.links?.length) && (
            <div className="flex flex-wrap items-center gap-2">
              {!!widget.filters?.length && (
                <WidgetFilters
                  widgetName={widget.name}
                  filters={widget.filters}
                  defer={defer}
                  values={shownFilters}
                  hasAny={hasAnyFilter}
                  onSelect={(name, val) => {
                    const next = { ...(defer ? draftFilters : appliedFilters) };
                    if (val === '') delete next[name];
                    else next[name] = val;
                    setDraftFilters(next);
                    if (!defer) setAppliedFilters(next);
                  }}
                  onApply={() => setAppliedFilters(draftFilters)}
                  onReset={() => {
                    setDraftFilters({});
                    setAppliedFilters({});
                  }}
                />
              )}
              {widget.links?.map((l, i) => <a key={i} data-lk="widget-link" href={to(l.href)} {...away(l.href)} className="widget-link inline-flex items-center gap-1 text-sm font-medium">{l.label}<Icon name="right" className="size-4 rtl:rotate-180" /></a>)}
            </div>
          )}
        </div>
        {error && <p role="alert" data-lk="error" className="danger mb-3 text-sm">{error} <button className="underline" onClick={() => { setError(''); setAgain((n) => n + 1); }}>{t('page.tryAgain')}</button></p>}
        {data === undefined ? !error && wait && <Loading kind="widget" widgetType={widget.type} /> : <div className={'transition-opacity duration-150 motion-reduce:transition-none ' + (old ? 'opacity-50' : '')}><Content widget={widget} data={data} panel={panel} reload={() => setAgain((n) => n + 1)} /></div>}
      </section>
    ) }} />
  );
}

const DefaultWidget = ({ children }: Parts['widget']) => <>{children}</>;

function Content({ widget, data, panel, reload }: { widget: Widget; data: unknown; panel: Panel; reload: () => void }) {
  const t = useT();
  if (widget.type === 'component' && widget.component) {
    // The application's own component, that the server's ComponentWidget (Go) or component_widget (Rust) names.
    const Drawn = appComponent(widget.component) as ComponentType<ComponentWidgetProps> | null;
    if (!Drawn) return <Missing name={widget.component} />;
    return (
      <Guard fallback={<p role="alert" className="danger text-sm">{t('page.wentWrong')}</p>}>
        <Suspense fallback={null}><Drawn data={data as Record<string, unknown>} reload={reload} /></Suspense>
      </Guard>
    );
  }
  if (widget.type === 'stats') return <Stats stats={(data as { stats: Stat[] }).stats} panel={panel} empty={widget.empty} assistive={widget.assistive} />;
  if (widget.type === 'list') return <List data={data as ListData} panel={panel} screen={widget.screen} empty={widget.empty} assistive={widget.assistive} />;
  if (widget.type.includes('/')) {
    const Part = component(widget.type);
    const problem = <p className="danger text-sm">{t('page.pluginError')}</p>;
    return Part ? <Guard fallback={problem}><Part data={data as Record<string, unknown>} /></Guard> : problem;
  }
  const points = 'points' in (data as object) ? (data as { points: Point[] }).points : undefined;
  const chart: Chart = points
    ? { labels: points.map((p) => p.label), series: [{ label: widget.label, values: points.map((p) => p.value) }], hrefs: points.map((p) => (p.href ? to(p.href) : '')) }
    : (data as Chart);
  if (chart.labels.length === 0 || chart.series.length === 0) return <p data-lk="empty" className="muted text-sm">{widget.empty || t('dashboard.noData')}</p>;
  if (widget.type === 'doughnut' || widget.type === 'pie') {
    const sum = chart.series[0].values.reduce((a, b) => a + b, 0);
    if (sum <= 0) return <p data-lk="empty" className="muted text-sm">{widget.empty || t('dashboard.noData')}</p>;
    const Shape = widget.type === 'pie' ? Pie : Doughnut;
    return <><Shape {...chart} total={sum} label={widget.label} empty={widget.empty} assistive={widget.assistive} /><DataTable chart={chart} share={sum} /></>;
  }
  return (
    <>
      {chart.series.length > 1 && <ul data-lk="legend" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {chart.series.map((s, i) => <li key={i} className={'flex items-center gap-2 series-' + i}><Key line={widget.type === 'line' || widget.type === 'area'} />{s.label}</li>)}
      </ul>}
      {widget.type === 'bar'
        ? <Bars {...chart} empty={widget.empty} assistive={widget.assistive} />
        : widget.type === 'column'
          ? <Columns {...chart} empty={widget.empty} assistive={widget.assistive} />
          : widget.type === 'area'
            ? <Area {...chart} label={widget.label} empty={widget.empty} assistive={widget.assistive} />
            : <Line {...chart} label={widget.label} empty={widget.empty} assistive={widget.assistive} />}
      {widget.type !== 'bar' && <DataTable chart={chart} />}
    </>
  );
}

function Spark({ values, color }: { values: number[]; color?: string }) {
  const low = Math.min(...values), span = Math.max(...values) - low || 1;
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100} ${95 - ((v - low) / span) * 85}`).join('L');
  return (
    <svg data-lk="spark" className={'mt-3 h-10 w-full tone-text-' + (color || 'primary')} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M${points}L100 100L0 100Z`} fill="currentColor" opacity="0.08" />
      <path d={'M' + points} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function DefaultStat({ stat: s, href }: Parts['stat']) {
  const value = typeof s.value === 'number' ? <span title={full(s.value)}>{short(s.value)}</span> : text(s.value);
  return <div data-lk="stat" className="min-w-0">
    <dt className="muted flex items-center gap-1.5 text-[13px] font-medium">{s.icon && <Icon name={s.icon} className="size-4 shrink-0" />}<span className="truncate">{s.label}</span></dt>
    <dd className="mt-1.5 text-[1.75rem] leading-tight font-semibold tracking-[-0.025em] tabular-nums">{href ? <a className="hover:underline" href={href} {...away(href)}>{value}</a> : value}</dd>
    {s.note && <dd className={'mt-1 text-xs font-medium ' + (s.color ? 'tone-text-' + s.color : 'muted')}>{s.note}</dd>}
    {(s.chart?.length ?? 0) > 1 && <dd><Spark values={s.chart!} color={s.color} /></dd>}
  </div>;
}

function Stats({ stats, panel, empty, assistive }: { stats: Stat[]; panel: Panel; empty?: string; assistive?: string }) {
  const t = useT();
  if (stats.length === 0) return <p data-lk="empty" className="muted text-sm">{empty || t('dashboard.noData')}</p>;
  return (
    <>
      {assistive && <p data-lk="assistive" className="sr-only">{assistive}</p>}
      <dl className="grid grid-cols-2 gap-6 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
        {stats.map((s, i) => {
          const link = s.href ? to(s.href) : panel.resources.some((r) => r.name === s.screen) ? currentPanelPath() + '/' + s.screen : '';
          return <Slot key={i} part="stat" own={DefaultStat} props={{ stat: s, href: link || undefined }} />;
        })}
      </dl>
    </>
  );
}

function List({ data, panel, screen, empty, assistive }: { data: ListData; panel: Panel; screen?: string; empty?: string; assistive?: string }) {
  const t = useT();
  if (data.rows.length === 0) return <p data-lk="empty" className="muted text-sm">{empty || t('table.empty')}</p>;
  // Rows open their records when the screen is one this visitor may see.
  const opens = !!screen && panel.resources.some((r) => r.name === screen);
  const click = (e: React.MouseEvent, id: string) => {
    if (!opens || (e.target as Element).closest('a, button') || getSelection()?.toString()) return;
    router.visit(record(panel, screen, id));
  };
  return (
    // Without a link in its rows, the keyboard reaches a list that scrolls sideways only by its box.
    <div className="-mx-2 overflow-x-auto" tabIndex={opens ? undefined : 0}>
      {assistive && <p data-lk="assistive" className="sr-only">{assistive}</p>}
      <table className="w-full text-left text-sm">
      <thead><tr className="border-b">{data.columns.map((c) => <th key={c.key} scope="col" className={'muted px-2 py-2 font-medium' + alignClass(c.look?.align)}>{c.label}</th>)}{opens && <th scope="col" className="w-8"><span className="sr-only">{t('dashboard.open')}</span></th>}</tr></thead>
      <tbody>{data.rows.map((row) => <tr key={row.id} data-opens={opens ? '' : undefined} className="table-row border-b last:border-0" onClick={(e) => click(e, row.id)}>
        {data.columns.map((c) => <td key={c.key} className={'px-2 py-2.5' + alignClass(c.look?.align)}><Cell column={c} row={row.cells} /></td>)}
        {opens && <td className="px-2 text-right"><a href={record(panel, screen, row.id)} data-lk="open" aria-label={t('dashboard.open')} className="muted inline-flex rounded-md p-1 hover:text-[var(--lk-text)]"><Icon name="right" className="size-4 rtl:rotate-180" /></a></td>}
      </tr>)}</tbody>
    </table></div>
  );
}
