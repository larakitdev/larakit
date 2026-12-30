import { list, text, type Field, type Resource } from './api';
import { Cell, shown, withLabels } from './cell';
import { useContext } from 'react';
import { fileUrl, holds, RecordId, type Val } from './field';
import { markdownToHtml } from './fields/MarkdownEditor';
import { useT } from './i18n';
import { Icon } from './icons';
import { RichView } from './rich';
import { Labels, useLabelsOf } from './select';

const choosing = (f: Field) => ['select', 'radio', 'checkboxes', 'buttons'].includes(f.type);

/** A field of a record that is only shown: its label, and its value as a person reads it. */
export function Entry({ resource, field: f, value, cells, baseUrl }: { resource: Resource; field: Field; value: Val; cells?: Record<string, unknown>; baseUrl?: string }) {
  const t = useT(), record = useContext(RecordId);
  const prefix = baseUrl ?? `/${resource.name}`;
  const l = f.look ?? {}, all = list(value), url = `${prefix}/options/${f.key}`;
  // A column of the same name knows how the value looks, such as money or a colored badge.
  const column = cells && resource.columns.find((c) => c.key === f.key && c.type !== 'image' && !c.props);
  let body: React.ReactNode;
  if (f.type === 'checkbox' || f.type === 'toggle') {
    const on = value === 'true';
    body = <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className={'grid size-5 place-items-center rounded-full ' + (on ? 'tone-success' : 'tone-gray')}>
      <Icon name={on ? 'check' : 'x'} className="size-3" strokeWidth={2.5} /></span>{on ? t('table.yes') : t('table.no')}</span>;
  } else if (f.type === 'tags') {
    body = all.length ? <span className="flex flex-wrap gap-1.5">{all.map((v) => <span key={v} className={`badge tone-${l.color ?? 'primary'} px-2 py-0.5 text-xs`}>{v}</span>)}</span>
      : <span data-lk="placeholder" className="muted">—</span>;
  } else if (f.type === 'keyvalue') {
    const entries = value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : [];
    body = entries.length ? <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">{entries.map(([k, v]) => <span key={k} className="contents"><dt className="muted font-medium">{k}</dt><dd className="min-w-0 break-words">{text(v)}</dd></span>)}</dl>
      : <span data-lk="placeholder" className="muted">—</span>;
  } else if (f.type === 'repeater') {
    const rows = Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
    body = rows.length ? <RowsEntry url={url} fields={l.fields ?? []} rows={rows} /> : <span data-lk="placeholder" className="muted">—</span>;
  } else if (f.type === 'slider') {
    const label = Array.isArray(value) ? `${value[0] ?? ''} – ${value[1] ?? ''}` : text(value);
    body = label ? <span className="tabular-nums">{[l.prefix, label, l.suffix].filter(Boolean).join('')}</span> : <span data-lk="placeholder" className="muted">—</span>;
  } else if (f.type === 'code') {
    const src = text(value);
    body = src ? <pre tabIndex={0} className="rich-content overflow-x-auto rounded border p-2 font-mono text-xs"><code>{src}</code></pre> : <span data-lk="placeholder" className="muted">—</span>;
  } else if (f.type === 'markdown') {
    const md = text(value);
    body = md ? <RichView html={markdownToHtml(md)} /> : <span data-lk="placeholder" className="muted">—</span>;
  } else if (!all.length) {
    body = <span data-lk="placeholder" className="muted">—</span>;
  } else if (f.type === 'file') {
    body = <ul className="flex flex-wrap gap-3">{all.map((p) => <li key={p}>{f.file?.image
      ? <a href={fileUrl(resource.name, f.key, p, baseUrl, record)} target="_blank" rel="noopener"><img src={fileUrl(resource.name, f.key, p, baseUrl, record)} alt="" className="picture size-24 border object-cover" /></a>
      : <a href={fileUrl(resource.name, f.key, p, baseUrl, record)} target="_blank" rel="noopener" className="underline">{p.split('/').pop()}</a>}</li>)}</ul>;
  } else if (column) {
    body = <Cell column={withLabels(resource, column)} row={cells!} />;
  } else if (choosing(f)) {
    const colors = l.colors;
    body = colors ? <span className="flex flex-wrap gap-1.5">{all.map((v) => <span key={v} className={'badge px-2 py-1 text-xs ' + (colors[v] ? 'tone-' + colors[v] : '')}><Labels url={url} options={f.options} settings={f.select} value={[v]} /></span>)}</span>
      : <Labels url={url} options={f.options} settings={f.select} value={all} />;
  } else if (f.type === 'date' || f.type === 'datetime' || f.type === 'time') {
    body = shown(f.type === 'time' ? `1970-01-01T${text(value)}` : text(value), { format: f.type });
  } else if (f.type === 'rich') {
    body = <RichView html={text(value)} />;
  } else if (f.type === 'textarea') {
    body = <p className="whitespace-pre-wrap">{text(value)}</p>;
  } else if (l.input === 'color') {
    body = <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="swatch size-5 border" style={{ backgroundColor: text(value) }} /><code>{text(value)}</code></span>;
  } else if (l.input === 'password') {
    body = '••••••••';
  } else {
    body = [l.prefix, text(value), l.suffix].filter(Boolean).join(' ');
  }
  return <div data-lk="entry" data-name={f.key} className="min-w-0">
    <div data-lk="label" className="muted text-sm font-medium">{f.label}</div>
    <div data-lk="value" className="mt-1 break-words">{body}</div>
  </div>;
}

/** What a record is called: the first column that holds text, such as an order's number. */
export function titleOf(resource: Resource, cells: Record<string, unknown> | undefined, id: string) {
  const c = resource.columns.find((x) => (x.type === 'text' || x.type === 'badge') && !x.props && text(cells?.[x.key]) !== '');
  return c ? (withLabels(resource, c).look?.labels?.[text(cells![c.key])] ?? shown(cells![c.key], c.look)) : `#${id}`;
}

/** One of a screen's records, such as Order for Orders. Labels in other languages stay as they are. */
export function one(label: string) {
  if (/ies$/.test(label)) return label.slice(0, -3) + 'y';
  if (/(ss|us|is)$/.test(label) || !/[a-z]s$/.test(label)) return label;
  return label.slice(0, /(ches|shes|xes|sses)$/.test(label) ? -2 : -1);
}

/** The rows of a repeater, each field by its label, and a choice by the label of what was chosen. */
function RowsEntry({ url, fields, rows }: { url: string; fields: Field[]; rows: Record<string, unknown>[] }) {
  const shownIn = (r: Record<string, unknown>) => fields.filter((sub) => sub.type !== 'hidden' && holds(sub.visibleWhen, r));
  const selects = new Map(fields.filter(choosing).map((sub) => [sub.key, {
    url: `${url}/${sub.key}`, options: sub.options, settings: sub.select,
    value: rows.flatMap((r) => shownIn(r).includes(sub) ? list(r[sub.key]) : []),
  }]));
  const labelsOf = useLabelsOf([...selects.values()]);
  const labels = new Map([...selects].map(([k, s]) => [k, labelsOf(s)]));
  return <ul className="space-y-1 text-sm">{rows.map((r, i) => <li key={i} className="surface-fill border px-2.5 py-1.5" style={{ borderRadius: 'var(--lk-radius)' }}>{fields.length ? shownIn(r).map((sub, n) => {
    const held = list(r[sub.key]), known = labels.get(sub.key);
    const shownValue = !held.length ? '—' : known ? held.map((v) => known[v] ?? v).join(', ') : text(r[sub.key]);
    return <span key={sub.key}>{n > 0 && ' · '}{sub.label}: {shownValue}</span>;
  }) : Object.entries(r).map(([k, v]) => `${k}: ${text(v)}`).join(' · ')}</li>)}</ul>;
}
