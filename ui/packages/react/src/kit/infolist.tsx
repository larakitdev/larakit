import { createContext, useContext, type ReactNode } from 'react';
import {
  text,
  type Group,
  type Infolist,
  type InfolistEntry,
  type InfolistPlace,
  type Look,
  type Place,
  type Resource,
} from './api';
import { Badge } from './button';
import { Copy, shown } from './cell';
import { fileUrl, holds } from './field';
import { markdownToHtml } from './fields/MarkdownEditor';
import { useT } from './i18n';
import { Icon } from './icons';
import { Fields } from './layout';
import { RenderHook, Slot } from './plugins';
import { RichView } from './rich';

const EntryContext = createContext<(name: string) => ReactNode>(() => null);
const InfolistSlot = ({ name }: { name: string }) => useContext(EntryContext)(name);

/** Reads a value by key or dot-notation path from an infolist/record payload. */
export function readInfolistValue(data: Record<string, unknown>, key: string): unknown {
  if (key in data && data[key] !== undefined) return data[key];
  if (!key.includes('.')) return undefined;
  let cur: unknown = data;
  for (const part of key.split('.')) {
    if (!cur || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

/** Normalizes and filters infolist layout places against visible entry keys and group `visibleWhen` rules. */
export function filterInfolistPlaces(
  places: InfolistPlace[],
  shownKeys: Set<string>,
  data: Record<string, unknown>,
): Place[] {
  return places.flatMap((p): Place[] => {
    if ('entry' in p) return shownKeys.has(p.entry) ? [{ field: p.entry }] : [];
    if ('field' in p) return shownKeys.has(p.field) ? [{ field: p.field }] : [];
    if (!holds(p.visibleWhen, data)) return [];
    if (p.type === 'callout' && p.items.length === 0) {
      return [{ ...p, items: [] } as Group];
    }
    const items = filterInfolistPlaces(p.items, shownKeys, data);
    return items.length ? [{ ...p, items } as Group] : [];
  });
}

function resolveImageUrl(resource: Resource, key: string, raw: string, baseUrl?: string): string {
  if (/^([a-z][a-z\d+.-]*:|\/)/i.test(raw)) return raw;
  if (resource.fields.some((f) => f.key === key && f.type === 'file')) {
    return fileUrl(resource.name, key, raw, baseUrl);
  }
  return raw;
}

function formatTextItem(value: unknown, look: InfolistEntry['look'] = {}): { display: string; full: string; raw: string } {
  const raw = text(value);
  const full = look.labels?.[raw] ?? shown(value, look as Look);
  const display = look.limit && [...full].length > look.limit ? [...full].slice(0, look.limit).join('') + '…' : full;
  return { display, full, raw };
}

function withIcon(
  content: ReactNode,
  iconName: string | undefined,
  iconAfter: boolean | undefined,
  iconTone: string | undefined,
): ReactNode {
  if (!iconName) return content;
  const iconEl = <Icon name={iconName} className={'size-4 shrink-0' + (iconTone ? ' tone-text-' + iconTone : '')} />;
  return (
    <span data-lk="entry-with-icon" className="inline-flex items-center gap-1.5">
      {!iconAfter && iconEl}
      {content}
      {iconAfter && iconEl}
    </span>
  );
}

/** Renders a single standalone infolist entry with support for all entry types and look options. */
export function InfolistEntryView({
  resource,
  entry,
  value,
  data,
  baseUrl,
}: {
  resource: Resource;
  entry: InfolistEntry;
  value: unknown;
  data: Record<string, unknown>;
  baseUrl?: string;
}) {
  const t = useT();
  const l = entry.look ?? {};
  const empty = entry.type !== 'boolean' && isEmptyValue(value);

  const placeholder = (
    <span data-lk="placeholder" className="muted">
      {l.placeholder ?? t('infolist.empty')}
    </span>
  );

  let body: ReactNode;
  let canWrapCopy = false;
  let copyText = '';

  if (empty) {
    body = placeholder;
  } else if (entry.type === 'boolean') {
    const on = value === true || value === 1 || value === '1' || value === 'true';
    const key = String(on);
    const boolIcon = l.icons?.[key] ?? l.icon ?? (on ? 'check' : 'x');
    const boolTone = l.colors?.[key] ?? (on ? 'success' : 'gray');
    const boolLabel = l.labels?.[key] ?? (on ? t('table.yes') : t('table.no'));
    body = (
      <span data-lk="entry-boolean" className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className={`grid size-5 place-items-center rounded-full tone-${boolTone}`}>
          <Icon name={boolIcon} className="size-3" strokeWidth={2.5} />
        </span>
        <span>{boolLabel}</span>
      </span>
    );
  } else if (entry.type === 'icon') {
    const raw = text(value);
    const iconName = l.icons?.[raw] ?? (raw || l.icon || '');
    const iconTone = l.colors?.[raw] ?? l.iconColors?.[raw] ?? l.color;
    const iconLabel = l.labels?.[raw];
    const title = l.tooltip ?? iconLabel ?? raw;
    body = (
      <span data-lk="entry-icon" title={title} className="inline-flex items-center gap-1.5">
        {iconName && <Icon name={iconName} className={'size-5 shrink-0' + (iconTone ? ' tone-text-' + iconTone : '')} />}
        {iconLabel ? <span>{iconLabel}</span> : <span className="sr-only">{raw}</span>}
      </span>
    );
  } else if (entry.type === 'image') {
    const items = (Array.isArray(value) ? value : [value]).map(text).filter(Boolean);
    const size = l.size ?? 64;
    const round = !!l.round;
    body = (
      <ul data-lk="entry-images" className="flex flex-wrap gap-3">
        {items.map((src, i) => {
          const resolved = resolveImageUrl(resource, entry.key, src, baseUrl);
          return (
            <li key={`${src}-${i}`}>
              <a href={resolved} target="_blank" rel="noopener noreferrer">
                <img
                  src={resolved}
                  alt={l.tooltip ?? entry.label}
                  loading="lazy"
                  style={{ height: size, width: round ? size : undefined }}
                  className={'picture border object-cover ' + (round ? 'rounded-full' : '')}
                />
              </a>
            </li>
          );
        })}
      </ul>
    );
  } else if (entry.type === 'color') {
    const items = (Array.isArray(value) ? value : [value]).map(text).filter(Boolean);
    copyText = items.join(', ');
    canWrapCopy = items.length === 1;
    body = (
      <span className="flex flex-wrap items-center gap-3">
        {items.map((hex, i) => (
          <span key={`${hex}-${i}`} data-lk="entry-color" className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="swatch size-5 border" style={{ backgroundColor: hex }} />
            <code className="font-mono text-sm">{hex}</code>
          </span>
        ))}
      </span>
    );
  } else if (entry.type === 'badge') {
    const items = Array.isArray(value) ? value : [value];
    copyText = items.map((v) => formatTextItem(v, l).full).join(', ');
    canWrapCopy = !l.bulleted;
    const renderBadge = (v: unknown) => {
      const { display, full, raw } = formatTextItem(v, l);
      const tone = l.colors?.[raw] ?? l.color;
      const iconName = l.icons?.[raw] ?? l.icon;
      const iconTone = l.iconColors?.[raw] ?? l.iconColor;
      const title = l.tooltip ?? (display !== full ? full : undefined);
      const inner = iconName
        ? withIcon(<span>{display}</span>, iconName, l.iconAfter, iconTone)
        : undefined;
      return <Badge label={display} value={raw} color={tone} title={title}>{inner}</Badge>;
    };
    body = l.bulleted ? (
      <ul data-lk="entry-list" className="list-disc space-y-1 ps-5">
        {items.map((v, i) => (
          <li key={i}>{renderBadge(v)}</li>
        ))}
      </ul>
    ) : (
      <span className="flex flex-wrap gap-1.5">
        {items.map((v, i) => (
          <span key={i}>{renderBadge(v)}</span>
        ))}
      </span>
    );
  } else if (entry.type === 'keyvalue') {
    const pairs: [string, unknown][] = Array.isArray(value)
      ? value
          .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
          .map((item) => [text(item.key), item.value])
      : value && typeof value === 'object'
        ? Object.entries(value as Record<string, unknown>)
        : [];
    body = pairs.length ? (
      <dl data-lk="entry-keyvalue" className="kv-box divide-y border text-sm">
        {(l.keyLabel || l.valueLabel) && (
          <div className="kv-head grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-4 px-3 py-1.5 font-medium">
            <span>{l.keyLabel ?? t('form.keyLabel')}</span>
            <span>{l.valueLabel ?? t('form.valueLabel')}</span>
          </div>
        )}
        {pairs.map(([k, v], i) => (
          <div key={`${k}-${i}`} className="grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-4 px-3 py-2">
            <dt className="muted font-medium">{k}</dt>
            <dd className="min-w-0 break-words">{text(v) || t('infolist.empty')}</dd>
          </div>
        ))}
      </dl>
    ) : (
      placeholder
    );
  } else if (entry.type === 'repeatable') {
    const items = Array.isArray(value) ? value : [value];
    if (l.fields?.length) {
      body = (
        <ul data-lk="entry-repeatable" className="space-y-2">
          {items.map((row, idx) => {
            const rowObj = row && typeof row === 'object' && !Array.isArray(row) ? (row as Record<string, unknown>) : { value: row };
            return (
              <li key={idx} className="surface-fill border p-3" style={{ borderRadius: 'var(--lk-radius)' }}>
                <div className="form-grid" style={{ '--cols': l.columns ?? 1 } as React.CSSProperties}>
                  {l.fields!
                    .filter((sub) => holds(sub.visibleWhen, rowObj))
                    .map((sub) => (
                      <InfolistEntryView
                        key={sub.key}
                        resource={resource}
                        entry={sub}
                        value={readInfolistValue(rowObj, sub.key)}
                        data={rowObj}
                        baseUrl={baseUrl}
                      />
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
      );
    } else if (items.every((x) => !x || typeof x !== 'object')) {
      body = l.bulleted ? (
        <ul data-lk="entry-list" className="list-disc space-y-1 ps-5 text-sm">
          {items.map((item, i) => (
            <li key={i}>{formatTextItem(item, l).display}</li>
          ))}
        </ul>
      ) : (
        <span className="text-sm">{items.map((item) => formatTextItem(item, l).display).join(', ')}</span>
      );
    } else {
      body = (
        <ul data-lk="entry-repeatable" className="space-y-1.5 text-sm">
          {items.map((row, i) => {
            const entries = row && typeof row === 'object' ? Object.entries(row as Record<string, unknown>) : [];
            return (
              <li key={i} className="surface-fill border px-3 py-2" style={{ borderRadius: 'var(--lk-radius)' }}>
                {entries.map(([k, v]) => `${k}: ${text(v)}`).join(' · ')}
              </li>
            );
          })}
        </ul>
      );
    }
  } else if (entry.type === 'rich') {
    const html = text(value);
    copyText = html;
    body = <RichView html={html} />;
  } else if (entry.type === 'markdown') {
    const md = text(value);
    copyText = md;
    body = <RichView html={markdownToHtml(md)} />;
  } else if (entry.type === 'code') {
    const src = text(value);
    copyText = src;
    canWrapCopy = true;
    body = (
      <pre
        data-lk="entry-code"
        tabIndex={0}
        data-language={l.language}
        className={'rich-content overflow-x-auto rounded border p-3 font-mono text-xs ' + (l.wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre')}
      >
        <code>{src}</code>
      </pre>
    );
  } else {
    // 'text' and fallback types
    const items = Array.isArray(value) ? value : [value];
    const formatted = items.map((item) => formatTextItem(item, l));
    copyText = formatted.map((x) => x.full).join(', ');
    canWrapCopy = !l.bulleted;
    if (l.bulleted && Array.isArray(value)) {
      body = (
        <ul data-lk="entry-list" className="list-disc space-y-1 ps-5">
          {formatted.map((item, i) => {
            const iconName = l.icons?.[item.raw] ?? l.icon;
            const iconTone = l.iconColors?.[item.raw] ?? l.iconColor;
            const el = <span title={l.tooltip ?? (item.display !== item.full ? item.full : undefined)}>{item.display}</span>;
            return <li key={i}>{withIcon(el, iconName, l.iconAfter, iconTone)}</li>;
          })}
        </ul>
      );
    } else {
      const rendered = formatted.map((item, i) => {
        const iconName = l.icons?.[item.raw] ?? l.icon;
        const iconTone = l.iconColors?.[item.raw] ?? l.iconColor;
        const title = l.tooltip ?? (item.display !== item.full ? item.full : undefined);
        const el = <span title={title}>{item.display}</span>;
        return (
          <span key={i}>
            {i > 0 && ', '}
            {withIcon(el, iconName, l.iconAfter, iconTone)}
          </span>
        );
      });
      body = rendered.length === 1 ? rendered[0] : <span>{rendered}</span>;
    }
  }

  if (l.copyable && !empty && copyText) {
    if (canWrapCopy) {
      body = <Copy value={copyText}>{body}</Copy>;
    } else {
      body = (
        <div className="space-y-1.5">
          {body}
          <div>
            <Copy value={copyText}>
              <span className="muted text-xs">{t('table.copy')}</span>
            </Copy>
          </div>
        </div>
      );
    }
  }

  return (
    <div
      data-lk="entry"
      data-name={entry.key}
      data-type={entry.type}
      className={'min-w-0 ' + (l.inlineLabel ? 'inline-label' : '')}
    >
      <div
        data-lk="label"
        className={l.hiddenLabel ? 'sr-only' : 'muted flex flex-wrap items-baseline gap-x-2 text-sm font-medium'}
      >
        <span>{entry.label}</span>
        {l.hint && <span data-lk="hint" className="muted ms-auto text-xs">{l.hint}</span>}
      </div>
      <div data-lk="value" className={l.inlineLabel || l.hiddenLabel ? 'min-w-0 break-words' : 'mt-1 min-w-0 break-words'}>
        {body}
        {l.helper && <p data-lk="helper" className="muted mt-1 text-xs">{l.helper}</p>}
      </div>
    </div>
  );
}

/** Computes visible entries and normalized layout places for a standalone infolist schema. */
export function resolveInfolist(infolist: Infolist, data: Record<string, unknown>) {
  const shownEntries = infolist.entries.filter((e) => holds(e.visibleWhen, data));
  const shownKeys = new Set(shownEntries.map((e) => e.key));
  const rawPlaces: InfolistPlace[] = infolist.items?.length
    ? infolist.items
    : infolist.entries.map((e) => ({ entry: e.key }));
  const tree = filterInfolistPlaces(rawPlaces, shownKeys, data);
  return { shownEntries, tree };
}

/** Standalone Infolist view reusing Larakit's shared Section, Tabs, Fieldset, Callout, and Grid layout components. */
export function InfolistView({
  resource,
  infolist,
  data,
  baseUrl,
}: {
  resource: Resource;
  infolist: Infolist;
  data: Record<string, unknown>;
  baseUrl?: string;
}) {
  const { shownEntries, tree } = resolveInfolist(infolist, data);
  const byKey = new Map(shownEntries.map((e) => [e.key, e]));

  const draw = (name: string) => {
    const entry = byKey.get(name);
    if (!entry) return null;
    return (
      <InfolistEntryView
        resource={resource}
        entry={entry}
        value={readInfolistValue(data, entry.key)}
        data={data}
        baseUrl={baseUrl}
      />
    );
  };

  return (
    <div data-lk="infolist">
      <RenderHook name="infolist.before" className="mb-4 flex flex-col gap-3" />
      <EntryContext value={draw}>
        <Slot
          part="form"
          own={Fields}
          props={{
            resource: resource.name,
            id: null,
            fields: shownEntries.map(({ key, label, type }) => ({ key, label, type })),
            Field: InfolistSlot,
            layout: {
              columns: infolist.columns ?? 1,
              items: tree,
              spans: Object.fromEntries(shownEntries.map((e) => [e.key, e.look?.span ?? 1])),
              wrong: [],
            },
          }}
        />
      </EntryContext>
      <RenderHook name="infolist.after" className="mt-4 flex flex-col gap-3" />
    </div>
  );
}
