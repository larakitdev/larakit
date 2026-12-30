import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Chart, Series } from './api';
import { intlLocale, useT } from './i18n';
import { Icon } from './icons';

export type ChartExtra = { label?: string; empty?: string; assistive?: string };

export const full = (n: number) => n.toLocaleString(intlLocale(), { maximumFractionDigits: 2 });
export const short = (n: number) =>
  Math.abs(n) < 10000 ? full(n) : n.toLocaleString(intlLocale(), { notation: 'compact', maximumFractionDigits: 1 });
const percent = (n: number) => n.toLocaleString(intlLocale(), { style: 'percent', maximumFractionDigits: 1 });

// A line's key shows its dashes too, so that color is never the only difference.
export const Key = ({ line }: { line: boolean }) =>
  line ? (
    <svg width="20" height="8" aria-hidden="true">
      <path className="line" d="M0 4H20" />
    </svg>
  ) : (
    <span className="fill inline-block size-3 rounded-[min(var(--lk-radius),0.125rem)]" aria-hidden="true" />
  );

/** Round axis numbers that enclose every value and zero. */
export function ticks(values: number[]): number[] {
  const low = Math.min(0, ...values),
    high = Math.max(0, ...values);
  if (low === high) return [0, 1];
  const rough = (high - low) / 4,
    ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((s) => s * ten >= rough * (1 - 1e-9))! * ten;
  const first = Math.floor(low / step + 1e-9),
    last = Math.ceil(high / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

/** The numbers behind a chart, for reading them exactly or without seeing the chart. */
export function DataTable({ chart, share }: { chart: Chart; share?: number }) {
  const t = useT();
  const many = chart.series.length > 1;
  // When some values have a fraction, all show two digits, so the column lines up.
  const cents = chart.series.some((s) => s.values.some((v) => !Number.isInteger(v)));
  const number = (n: number) =>
    cents ? n.toLocaleString(intlLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : full(n);
  return (
    <details data-lk="chart-table" className="chart-table mt-4 border-t pt-3 text-sm">
      <summary className="muted inline-flex cursor-pointer list-none items-center gap-1 text-xs font-medium select-none [&::-webkit-details-marker]:hidden">
        <Icon name="down" className="size-3.5 transition-transform" />
        {t('dashboard.showTable')}
      </summary>
      <div className="mt-2 max-h-64 overflow-auto" tabIndex={0}>
        <table className="w-full text-left">
          <thead className="surface sticky top-0">
            <tr className="border-b">
              <th scope="col" className="py-2 pr-4">
                <span className="sr-only">{t('dashboard.label')}</span>
              </th>
              {chart.series.map((s, i) => (
                <th key={i} scope="col" className="muted py-2 pl-4 text-right text-xs font-medium">
                  {many ? s.label : t('dashboard.value')}
                </th>
              ))}
              {share !== undefined && (
                <th scope="col" className="muted py-2 pl-4 text-right text-xs font-medium">
                  {t('dashboard.share')}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {chart.labels.map((l, i) => (
              <tr key={i} className="border-b last:border-0">
                <th scope="row" className="py-2 pr-4 font-normal">
                  {chart.hrefs?.[i] ? (
                    <a className="hover:underline" href={chart.hrefs[i]}>
                      {l}
                    </a>
                  ) : (
                    l
                  )}
                </th>
                {chart.series.map((s, k) => (
                  <td key={k} className="py-2 pl-4 text-right font-medium tabular-nums">
                    {number(s.values[i])}
                  </td>
                ))}
                {share !== undefined && (
                  <td className="muted py-2 pl-4 text-right tabular-nums">{percent(chart.series[0].values[i] / share)}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

type Slice = { label: string; value: number; href: string; other: boolean };

function groupSlices(labels: string[], series: Series[], hrefs: string[] | undefined, otherLabel: string): Slice[] {
  const first = series[0]?.values ?? [];
  const slices: Slice[] = labels.map((l, i) => ({ label: l, value: first[i] ?? 0, href: hrefs?.[i] ?? '', other: false }));
  if (slices.length <= 4) return slices;
  const big = [...slices].sort((a, b) => b.value - a.value);
  const kept = new Set(big.slice(0, 3));
  const rest = big.slice(3).reduce((a, s) => a + s.value, 0);
  return [...slices.filter((s) => kept.has(s)), { label: otherLabel, value: rest, href: '', other: true }];
}

function SliceLegend({ slices, total, at, onHover }: { slices: Slice[]; total: number; at?: number; onHover: (index?: number) => void }) {
  return (
    <ul data-lk="legend" className="w-full min-w-0 flex-1 space-y-1 text-sm">
      {slices.map((s, i) => {
        const body = (
          <>
            <span className={'fill inline-block size-3 shrink-0 rounded-[min(var(--lk-radius),0.125rem)] ' + (s.other ? 'slice-other-key' : '')} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="font-semibold tabular-nums">{short(s.value)}</span>
            <span className="muted w-12 text-right text-xs tabular-nums">{percent(s.value / total)}</span>
          </>
        );
        return (
          <li key={i} className={(s.other ? '' : 'series-' + i) + (at !== undefined && at !== i ? ' opacity-60' : '')} onPointerEnter={() => onHover(i)} onPointerLeave={() => onHover(undefined)}>
            {s.href ? (
              <a href={s.href} className="legend-row flex items-center gap-2 rounded-md px-2 py-1.5" onFocus={() => onHover(i)} onBlur={() => onHover(undefined)}>
                {body}
              </a>
            ) : (
              <span className="flex items-center gap-2 px-2 py-1.5">{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A ring split by value. Past 4 slices, the smallest are shown together as "Other". */
export function Doughnut({ labels, series, hrefs, total, label = '', empty, assistive }: Chart & ChartExtra & { total?: number }) {
  const t = useT();
  const [at, setAt] = useState<number>();
  const assistiveId = useId();
  const sum = total ?? (series[0]?.values.reduce((a, b) => a + b, 0) ?? 0);
  if (labels.length === 0 || series.length === 0 || sum <= 0) {
    return <p data-lk="empty" className="muted text-sm">{empty || t('dashboard.noData')}</p>;
  }
  const slices = groupSlices(labels, series, hrefs, t('dashboard.other'));
  let start = 0;
  const arcs = slices.map((s) => {
    const len = (s.value / sum) * 100,
      arc = { start, len };
    start += len;
    return arc;
  });
  const gap = slices.filter((s) => s.value > 0).length > 1 ? 0.8 : 0;
  const shown = at !== undefined ? slices[at] : undefined;
  return (
    <div data-lk="doughnut" className="@container">
      {assistive && <p id={assistiveId} data-lk="assistive" className="sr-only">{assistive}</p>}
      <div className="flex flex-col items-center gap-6 @sm:flex-row">
        <div className="relative size-40 shrink-0">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={`${label}: ` + slices.map((s) => `${s.label} ${full(s.value)}`).join(', ')} aria-describedby={assistive ? assistiveId : undefined}>
            <circle cx="50" cy="50" r="40" className="ring-track" />
            {slices.map((s, i) => {
              if (arcs[i].len <= 0) return null;
              const link = !!s.href;
              return (
                <circle
                  key={i}
                  cx="50"
                  cy="50"
                  r="40"
                  pathLength={100}
                  data-lk="slice"
                  tabIndex={link ? 0 : undefined}
                  role={link ? 'link' : undefined}
                  aria-label={link ? `${s.label} ${full(s.value)}` : undefined}
                  className={
                    'slice ' +
                    (s.other ? 'slice-other' : 'series-' + i) +
                    (at !== undefined && at !== i ? ' faded' : '') +
                    (link ? ' cursor-pointer' : '')
                  }
                  strokeDasharray={`${Math.max(arcs[i].len - gap, 0.01)} ${100 - Math.max(arcs[i].len - gap, 0.01)}`}
                  strokeDashoffset={-arcs[i].start}
                  onPointerEnter={() => setAt(i)}
                  onPointerLeave={() => setAt(undefined)}
                  onFocus={link ? () => setAt(i) : undefined}
                  onBlur={link ? () => setAt(undefined) : undefined}
                  onClick={() => {
                    if (s.href) location.href = s.href;
                  }}
                  onKeyDown={
                    link
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            location.href = s.href;
                          }
                        }
                      : undefined
                  }
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" aria-hidden="true">
            <span className="text-2xl font-semibold tabular-nums">{short(shown ? shown.value : sum)}</span>
            <span className="muted max-w-24 truncate text-xs">{shown ? shown.label : t('dashboard.total')}</span>
          </div>
        </div>
        <SliceLegend slices={slices} total={sum} at={at} onHover={setAt} />
      </div>
    </div>
  );
}

/** Computes an SVG sector path starting at 12 o'clock and sweeping clockwise by `fraction`. */
function pieSectorPath(cx: number, cy: number, r: number, startFrac: number, frac: number): string {
  const a0 = startFrac * 2 * Math.PI - Math.PI / 2;
  const a1 = (startFrac + frac) * 2 * Math.PI - Math.PI / 2;
  const x0 = cx + r * Math.cos(a0);
  const y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy + r * Math.sin(a1);
  const large = frac > 0.5 ? 1 : 0;
  return `M ${cx} ${cy} L ${x0.toFixed(3)} ${y0.toFixed(3)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(3)} ${y1.toFixed(3)} Z`;
}

/** A filled pie split by value. Past 4 slices, the smallest are shown together as "Other". */
export function Pie({ labels, series, hrefs, total, label = '', empty, assistive }: Chart & ChartExtra & { total?: number }) {
  const t = useT();
  const [at, setAt] = useState<number>();
  const assistiveId = useId();
  const sum = total ?? (series[0]?.values.reduce((a, b) => a + b, 0) ?? 0);
  if (labels.length === 0 || series.length === 0 || sum <= 0) {
    return <p data-lk="empty" className="muted text-sm">{empty || t('dashboard.noData')}</p>;
  }
  const slices = groupSlices(labels, series, hrefs, t('dashboard.other'));
  let start = 0;
  const sectors = slices.map((s) => {
    const frac = s.value / sum;
    const item = { start, frac };
    start += frac;
    return item;
  });
  const shown = at !== undefined ? slices[at] : undefined;
  return (
    <div data-lk="pie" className="@container">
      {assistive && <p id={assistiveId} data-lk="assistive" className="sr-only">{assistive}</p>}
      <div className="flex flex-col items-center gap-6 @sm:flex-row">
        <div className="relative size-40 shrink-0">
          <svg
            viewBox="0 0 100 100"
            className="size-full overflow-visible"
            role="img"
            aria-label={`${label}: ` + slices.map((s) => `${s.label} ${full(s.value)}`).join(', ')}
            aria-describedby={assistive ? assistiveId : undefined}
          >
            {slices.map((s, i) => {
              const { start: st, frac } = sectors[i];
              if (frac <= 0) return null;
              const link = !!s.href;
              const ariaLabel = `${s.label}: ${full(s.value)} (${percent(frac)})`;
              const common = {
                'data-lk': 'slice',
                tabIndex: 0,
                role: link ? 'link' : 'button',
                'aria-label': ariaLabel,
                className:
                  'pie-slice ' +
                  (s.other ? 'slice-other-fill' : 'series-' + i) +
                  (at !== undefined && at !== i ? ' faded' : '') +
                  (link ? ' cursor-pointer' : ''),
                onPointerEnter: () => setAt(i),
                onPointerLeave: () => setAt(undefined),
                onFocus: () => setAt(i),
                onBlur: () => setAt(undefined),
                onClick: () => {
                  if (s.href) location.href = s.href;
                },
                onKeyDown: (e: KeyboardEvent<SVGElement>) => {
                  if (link && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    location.href = s.href;
                  }
                },
              };
              return frac >= 0.9999 ? (
                <circle key={i} cx="50" cy="50" r="42" {...common} />
              ) : (
                <path key={i} d={pieSectorPath(50, 50, 42, st, frac)} {...common} />
              );
            })}
          </svg>
          {shown && (
            <div data-lk="tooltip" className="surface pointer-events-none absolute bottom-0 left-1/2 z-10 -translate-x-1/2 border px-2 py-1 text-center text-xs whitespace-nowrap shadow">
              <p className="font-semibold">{shown.label}</p>
              <p className="tabular-nums">{full(shown.value)} ({percent(shown.value / sum)})</p>
            </div>
          )}
        </div>
        <SliceLegend slices={slices} total={sum} at={at} onHover={setAt} />
      </div>
    </div>
  );
}

/** Upright bars, side by side for each label, with a zero line and round axis numbers. */
export function Columns({ labels, series, hrefs, empty, assistive }: Chart & ChartExtra) {
  const t = useT();
  const [at, setAt] = useState<number>();
  const assistiveId = useId();
  if (labels.length === 0 || series.length === 0) {
    return <p data-lk="empty" className="muted text-sm">{empty || t('dashboard.noData')}</p>;
  }
  const axis = ticks(series.flatMap((s) => s.values));
  const low = axis[0],
    high = axis[axis.length - 1];
  const y = (v: number) => 100 - ((v - low) / (high - low)) * 100;
  const every = Math.max(1, Math.ceil(labels.length / 8)),
    many = series.length > 1;
  return (
    <div data-lk="columns" aria-describedby={assistive ? assistiveId : undefined} className="flex gap-2 text-xs">
      {assistive && <p id={assistiveId} data-lk="assistive" className="sr-only">{assistive}</p>}
      <div className="muted relative h-48 w-10 shrink-0 text-right tabular-nums" aria-hidden="true">
        {axis.map((v) => (
          <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: y(v) + '%' }}>
            {short(v)}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-48">
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {axis.map((v) => (
              <path key={v} className={v === 0 ? 'zero-line' : 'grid-line'} d={`M0 ${y(v)}H100`} />
            ))}
          </svg>
          <div className="absolute inset-0 flex">
            {labels.map((l, i) => {
              const text = `${l}: ` + series.map((s) => (many ? s.label + ' ' : '') + full(s.values[i])).join(', ');
              const bars = series.map((s, k) => {
                const v = s.values[i],
                  top = Math.min(y(v), y(0)),
                  height = Math.abs(y(v) - y(0));
                return (
                  <span key={k} className={'relative h-full max-w-10 flex-1 series-' + k}>
                    <span
                      data-lk="column"
                      className={'fill absolute inset-x-0 ' + (v < 0 ? 'rounded-b-[min(var(--lk-radius),0.25rem)]' : 'rounded-t-[min(var(--lk-radius),0.25rem)]')}
                      style={{ top: top + '%', height: height + '%' }}
                    />
                  </span>
                );
              });
              const box = 'column-group relative flex h-full min-w-0 flex-1 justify-center gap-0.5 px-1 sm:px-2';
              const hover = { onPointerEnter: () => setAt(i), onPointerLeave: () => setAt(undefined) };
              return hrefs?.[i] ? (
                <a key={i} href={hrefs[i]} aria-label={text} className={box} {...hover} onFocus={() => setAt(i)} onBlur={() => setAt(undefined)}>
                  {bars}
                </a>
              ) : (
                <div key={i} className={box} aria-hidden="true" {...hover}>
                  {bars}
                </div>
              );
            })}
          </div>
          {at !== undefined && at < labels.length && (
            <div
              data-lk="tooltip"
              className="surface pointer-events-none absolute top-0 z-10 border px-2 py-1 whitespace-nowrap shadow"
              style={
                (at + 0.5) / labels.length > 0.5
                  ? { right: `calc(${100 - ((at + 0.5) / labels.length) * 100}% + 12px)` }
                  : { left: `calc(${((at + 0.5) / labels.length) * 100}% + 12px)` }
              }
            >
              {!many && <p className="text-sm font-semibold">{full(series[0].values[at])}</p>}
              <p className="muted">{labels[at]}</p>
              {many &&
                series.map((s, k) => (
                  <p key={k} className={'flex items-center gap-2 series-' + k}>
                    <Key line={false} />
                    {s.label}
                    <span className="ml-auto pl-2 font-semibold tabular-nums">{full(s.values[at])}</span>
                  </p>
                ))}
            </div>
          )}
        </div>
        <div className="muted mt-2 flex" aria-hidden="true">
          {labels.map((l, i) => (
            <span key={i} className="min-w-0 flex-1 truncate text-center">
              {(labels.length - 1 - i) % every === 0 ? l : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Every bar carries its label and value as text, so nothing is hidden behind hovering. */
export function Bars({ labels, series, hrefs, empty, assistive }: Chart & ChartExtra) {
  const t = useT();
  const assistiveId = useId();
  if (labels.length === 0 || series.length === 0) {
    return <p data-lk="empty" className="muted text-sm">{empty || t('dashboard.noData')}</p>;
  }
  const all = series.flatMap((s) => s.values);
  const low = Math.min(0, ...all),
    high = Math.max(0, ...all);
  const span = high - low || 1,
    zero = (-low / span) * 100,
    many = series.length > 1;
  const bar = (v: number, height: string) => {
    const width = (Math.abs(v) / span) * 100,
      down = v < 0;
    return (
      <span className={'track relative block ' + height}>
        <span data-lk="bar" className="fill absolute inset-y-0 rounded-full" style={{ width: width + '%', left: (down ? zero - width : zero) + '%' }} />
      </span>
    );
  };
  const line = (label: string, v: number) => (
    <span className="mb-1 flex justify-between gap-3">
      <span className="bar-label min-w-0 truncate" title={label}>
        {label}
      </span>
      <span className="font-semibold tabular-nums" title={full(v)}>
        {short(v)}
      </span>
    </span>
  );
  return (
    <div data-lk="bars-wrap" aria-describedby={assistive ? assistiveId : undefined}>
      {assistive && <p id={assistiveId} data-lk="assistive" className="sr-only">{assistive}</p>}
      <ul data-lk="bars" className={(many ? 'space-y-5' : 'space-y-3') + ' text-sm'}>
        {labels.map((label, i) =>
          many ? (
            <li key={i}>
              <p className="mb-1 truncate font-semibold" title={label}>
                {label}
              </p>
              <ul className="space-y-1">
                {series.map((s, k) => (
                  <li key={k} className={'bar-row series-' + k}>
                    {line(s.label, s.values[i])}
                    {bar(s.values[i], 'h-2')}
                  </li>
                ))}
              </ul>
            </li>
          ) : (
            <li key={i} className="bar-row">
              {hrefs?.[i] ? (
                <a href={hrefs[i]} className="bar-link block">
                  {line(label, series[0].values[i])}
                  {bar(series[0].values[i], 'h-2.5')}
                </a>
              ) : (
                <>
                  {line(label, series[0].values[i])}
                  {bar(series[0].values[i], 'h-2.5')}
                </>
              )}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

/** Monotonic horizontal-tangent cubic Bezier path so smooth curves never overshoot data bounds. */
function smoothCurvePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1],
      curr = points[i];
    const dx = (curr.x - prev.x) * 0.4;
    d += ` C${(prev.x + dx).toFixed(3)} ${prev.y.toFixed(3)},${(curr.x - dx).toFixed(3)} ${curr.y.toFixed(3)},${curr.x.toFixed(3)} ${curr.y.toFixed(3)}`;
  }
  return d;
}

/** Shared XY line/area plot with interactive scrubber, keyboard navigation, tooltips, and gridlines. */
function XYPlot({
  labels,
  series,
  label = '',
  empty,
  assistive,
  variant,
}: Chart & ChartExtra & { variant: 'line' | 'area' }) {
  const t = useT();
  const [at, setAt] = useState<number>();
  const plot = useRef<HTMLDivElement>(null);
  const chartId = useId();
  const assistiveId = useId();
  if (labels.length === 0 || series.length === 0 || series.every((s) => s.values.length === 0)) {
    return <p data-lk="empty" className="muted text-sm">{empty || t('dashboard.noData')}</p>;
  }
  const axis = ticks(series.flatMap((s) => s.values));
  const low = axis[0],
    high = axis[axis.length - 1];
  const x = (i: number) => (labels.length === 1 ? 50 : (i / (labels.length - 1)) * 100);
  const y = (v: number) => 100 - ((v - low) / (high - low)) * 100;
  const linePath = (s: Series) => s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
  const curvePath = (s: Series) =>
    variant === 'area'
      ? smoothCurvePath(s.values.map((v, i) => ({ x: x(i), y: y(v) })))
      : linePath(s);
  const many = series.length > 1;
  const move = (e: PointerEvent) => {
    const box = plot.current!.getBoundingClientRect();
    const width = box.width || 1;
    const i = Math.round(((e.clientX - box.left) / width) * (labels.length - 1));
    setAt(Math.min(labels.length - 1, Math.max(0, i)));
  };
  const key = (e: KeyboardEvent) => {
    const last = labels.length - 1,
      now = Math.min(at ?? last, last);
    const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setAt(Math.min(last, Math.max(0, next)));
  };
  const shown = at !== undefined && at < labels.length; // a refresh may bring fewer points
  const dot = shown ? at : labels.length - 1;
  const every = Math.max(1, Math.ceil(labels.length / 6));
  const baseLineY = y(0);
  return (
    <div data-lk={variant} className="flex gap-2 text-xs">
      {assistive && <p id={assistiveId} data-lk="assistive" className="sr-only">{assistive}</p>}
      <div className="muted relative h-48 w-10 shrink-0 text-right tabular-nums" aria-hidden="true">
        {axis.map((v) => (
          <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: y(v) + '%' }}>
            {short(v)}
          </span>
        ))}
      </div>
      <div className="mr-3 min-w-0 flex-1">
        <div
          ref={plot}
          className="relative h-48 touch-pan-y"
          tabIndex={0}
          role="slider"
          aria-label={label}
          aria-describedby={assistive ? assistiveId : undefined}
          aria-valuemin={0}
          aria-valuemax={labels.length - 1}
          aria-valuenow={dot}
          aria-valuetext={`${labels[dot]}: ` + series.map((s) => (many ? s.label + ' ' : '') + full(s.values[dot])).join(', ')}
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setAt(undefined)}
          onKeyDown={key}
          onFocus={() => setAt((i) => i ?? labels.length - 1)}
          onBlur={() => setAt(undefined)}
        >
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {variant === 'area' && (
              <defs>
                {series.map((_, i) => (
                  <linearGradient key={i} id={`${chartId}-grad-${i}`} className={'series-' + i} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" className="area-grad-stop" stopOpacity={many ? 0.26 : 0.35} />
                    <stop offset="100%" className="area-grad-stop" stopOpacity={0.02} />
                  </linearGradient>
                ))}
              </defs>
            )}
            {axis.map((v) => (
              <path key={v} className={v === 0 ? 'zero-line' : 'grid-line'} d={`M0 ${y(v)}H100`} />
            ))}
            {variant === 'line' && !many && labels.length > 1 && <path className="area" d={`${linePath(series[0])}L100 ${baseLineY}L0 ${baseLineY}Z`} />}
            {variant === 'area' && labels.length > 1 && series.map((s, i) => (
              <path
                key={'fill-' + i}
                data-lk="area-fill"
                d={`${curvePath(s)}L${x(labels.length - 1)} ${baseLineY}L${x(0)} ${baseLineY}Z`}
                fill={`url(#${chartId}-grad-${i})`}
              />
            )).reverse()}
            {labels.length > 1 && series.map((s, i) => <path key={'line-' + i} className={'line series-' + i} d={curvePath(s)} />).reverse()}
            {shown && <path className="cross" d={`M${x(dot)} 0V100`} />}
          </svg>
          {series.map((s, i) => <span key={i} className={'dot series-' + i} style={{ left: x(dot) + '%', top: y(s.values[dot]) + '%' }} />).reverse()}
          {shown && (
            <div
              data-lk="tooltip"
              className="surface pointer-events-none absolute top-0 z-10 border px-2 py-1 whitespace-nowrap shadow"
              style={x(dot) > 50 ? { right: `calc(${100 - x(dot)}% + 8px)` } : { left: `calc(${x(dot)}% + 8px)` }}
            >
              {!many && <p className="text-sm font-semibold">{full(series[0].values[dot])}</p>}
              <p className="muted">{labels[dot]}</p>
              {many &&
                series.map((s, i) => (
                  <p key={i} className={'flex items-center gap-2 series-' + i}>
                    <Key line />
                    {s.label}
                    <span className="ml-auto pl-2 font-semibold tabular-nums">{full(s.values[dot])}</span>
                  </p>
                ))}
            </div>
          )}
        </div>
        <div className="muted relative mt-2 h-4" aria-hidden="true">
          {labels.map(
            (l, i) =>
              (labels.length - 1 - i) % every === 0 && (
                <span
                  key={i}
                  className={'absolute -translate-x-1/2 whitespace-nowrap' + (((labels.length - 1 - i) / every) % 2 ? ' max-sm:hidden' : '')}
                  style={{ left: x(i) + '%' }}
                >
                  {l}
                </span>
              ),
          )}
        </div>
      </div>
    </div>
  );
}

/** Line chart with interactive scrubber, keyboard navigation, and optional multi-series legend support. */
export function Line(props: Chart & ChartExtra) {
  return <XYPlot {...props} variant="line" />;
}

/** Smooth area chart with per-series translucent gradients, gridlines, scrubber, and tooltips. */
export function Area(props: Chart & ChartExtra) {
  return <XYPlot {...props} variant="area" />;
}
