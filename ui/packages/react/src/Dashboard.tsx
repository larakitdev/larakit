import { useMemo, type ReactNode } from 'react';
import { Link } from '@inertiajs/react';
import { shown, type Stat, type Widget } from '@larakit/core';
import { LayoutPart, type DashboardProps, type PartOwn, type StatProps, type WidgetProps } from './components';
import { useLarakit } from './context';
import { Loading } from './ui';

/**
 * What each widget shows, by its name: a stats widget's numbers as `{ stats: [...] }`. A widget without its data
 * yet shows the `loading` part.
 */
export type WidgetData = Record<string, { stats?: Stat[] } | undefined>;

/**
 * The dashboard: its widgets in a grid, through the `dashboard`, `widget` and `stat` parts. Larakit draws a stats
 * widget's numbers; the charts and lists come with the dashboard page.
 */
export function Dashboard({ widgets, data }: { widgets: Widget[]; data: WidgetData }) {
  const Widget = useMemo(() => function OneWidget({ widget }: { widget: Widget }) {
    return <WidgetBox widget={widget} data={data[widget.name]} />;
  }, [data]);
  return <LayoutPart part="dashboard" Default={DefaultDashboard} props={{ widgets, Widget }} />;
}

/** One widget, with what it shows. */
function WidgetBox({ widget, data }: { widget: Widget; data: WidgetData[string] }) {
  let children: ReactNode;
  if (data === undefined) children = <LayoutPart part="loading" Default={Loading} props={{ kind: 'widget' }} />;
  else if (data.stats) children = <Stats stats={data.stats} />;
  else children = null;
  return <LayoutPart part="widget" Default={DefaultWidget} props={{ widget, children }} />;
}

/** A stats widget's numbers, each through the `stat` part. */
function Stats({ stats }: { stats: Stat[] }) {
  const { path } = useLarakit();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, i) => {
        const href = stat.href ? (/^(https?:)?\/\//.test(stat.href) ? stat.href : `${path}/${stat.href}`) : stat.screen ? `${path}/${stat.screen}` : undefined;
        return <LayoutPart key={i} part="stat" Default={DefaultStat} props={{ stat, href }} />;
      })}
    </div>
  );
}

/** Larakit's dashboard: the widgets in two columns, a wide one across both. */
export function DefaultDashboard({ widgets, Widget }: PartOwn<DashboardProps>) {
  return (
    <div data-lk="dashboard" className="grid gap-6 lg:grid-cols-2">
      {widgets.map((w) => <div key={w.name} className={w.wide ? 'lg:col-span-2' : ''}><Widget widget={w} /></div>)}
    </div>
  );
}

/** Larakit's widget: a card with its label. */
export function DefaultWidget({ widget, children }: PartOwn<WidgetProps>) {
  return (
    <section data-lk="widget" data-key={widget.name} className="rounded-(--lk-radius) bg-(--lk-surface) p-4 ring-1 ring-(--lk-border)">
      <h2 className="mb-3 text-sm font-semibold">{widget.label}</h2>
      {children}
    </section>
  );
}

/** Larakit's number: its label, the value and the note, a link when it has one. */
export function DefaultStat({ stat, href }: PartOwn<StatProps>) {
  const { locale } = useLarakit();
  const value = typeof stat.value === 'number' ? shown(stat.value, {}, locale) : String(stat.value ?? '');
  const body = (
    <>
      <p className="text-xs text-(--lk-muted)">{stat.label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {stat.note && <p className="mt-1 text-xs text-(--lk-muted)">{stat.note}</p>}
    </>
  );
  const look = 'block rounded-(--lk-radius) p-3 ring-1 ring-(--lk-border)';
  return href ? <Link data-lk="stat" href={href} className={look + ' hover:bg-black/2'}>{body}</Link> : <div data-lk="stat" className={look}>{body}</div>;
}
