import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  api,
  fail,
  text,
  type ColumnSummaries,
  type GroupOption,
  type ImportColumn,
  type ImportConfig,
  type ImportResult,
  type Look,
  type Resource,
  type Row,
  type SummaryResult,
  type SummarySpec,
  type TableTab,
} from './api';
import { LayoutPart } from '../components';
import { KitDefault } from './bridge';
import { Badge, Btn, Modal } from './button';
import { shown } from './cell';
import { intlLocale, useI18n, useT } from './i18n';
import { Icon } from './icons';

type TableTabsArgs = { tabs: TableTab[]; active: string; counts?: Record<string, number>; onChange: (name: string) => void };

/**
 * Pill/tab bar rendered above the table card when `resource.tabs` is configured. It is the `tabs` part: the application's
 * component that `part("tabs", ...)` names gets the tabs (the badge is the tab's count) and `Default`, Larakit's bar.
 */
export function TableTabs(args: TableTabsArgs) {
  const { tabs, active, counts, onChange } = args;
  if (!tabs.length) return null;
  const current = tabs.some((tab) => tab.name === active) ? active : tabs[0].name;
  const props = {
    tabs: tabs.map((tab) => ({ name: tab.name, label: tab.label, badge: counts?.[tab.name], color: tab.color })),
    active: current, select: onChange, __own: DefaultTableTabs, __kit: args,
  };
  return <LayoutPart part="tabs" props={props as never} Default={KitDefault} />;
}

function DefaultTableTabs({ tabs, active, counts, onChange }: TableTabsArgs) {
  const t = useT();
  const { dir } = useI18n();
  const id = useId();
  if (!tabs.length) return null;

  const current = tabs.some((tab) => tab.name === active) ? active : tabs[0].name;

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const nextIndex =
      e.key === forward
        ? (index + 1) % tabs.length
        : e.key === backward
          ? (index - 1 + tabs.length) % tabs.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? tabs.length - 1
              : -1;
    if (nextIndex < 0) return;
    e.preventDefault();
    const target = tabs[nextIndex];
    onChange(target.name);
    document.getElementById(`${id}-tab-${target.name}`)?.focus();
  };

  return (
    <div
      data-lk="table-tabs"
      role="tablist"
      aria-label={t('table.tabs')}
      className="table-tabs mb-3 flex flex-wrap items-center gap-1.5"
    >
      {tabs.map((tab, index) => {
        const selected = tab.name === current;
        const count = counts?.[tab.name];
        return (
          <button
            key={tab.name}
            id={`${id}-tab-${tab.name}`}
            type="button"
            role="tab"
            data-lk="table-tab"
            data-name={tab.name}
            data-color={selected && tab.color ? tab.color : undefined}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="table-tab inline-flex items-center gap-1.5 border px-3 py-1.5 text-sm font-medium whitespace-nowrap"
            onClick={() => onChange(tab.name)}
            onKeyDown={(e) => onKeyDown(e, index)}
          >
            {tab.icon && <Icon name={tab.icon} className="size-4 shrink-0" />}
            <span>{tab.label}</span>
            {typeof count === 'number' && (
              <Badge label={count.toLocaleString(intlLocale())} color={tab.color} />
            )}
          </button>
        );
      })}
    </div>
  );
}

export type GroupState = { key: string; dir: 'asc' | 'desc' };

/** Toolbar dropdown + Asc/Desc toggle for row grouping. */
export function GroupControls({
  groups,
  value,
  onChange,
}: {
  groups: GroupOption[];
  value: GroupState;
  onChange: (next: GroupState) => void;
}) {
  const t = useT();
  if (!groups.length) return null;
  return (
    <div className="inline-flex items-center gap-1">
      <select
        data-lk="group-select"
        aria-label={t('table.groupBy')}
        className="input w-auto py-1.5 text-sm"
        value={value.key}
        onChange={(e) => onChange({ ...value, key: e.target.value })}
      >
        <option value="">{t('table.groupNone')}</option>
        {groups.map((g) => (
          <option key={g.key} value={g.key}>
            {g.label}
          </option>
        ))}
      </select>
      {value.key && (
        <button
          type="button"
          data-lk="group-dir"
          className="tool"
          title={value.dir === 'asc' ? t('table.groupAsc') : t('table.groupDesc')}
          aria-label={value.dir === 'asc' ? t('table.groupAsc') : t('table.groupDesc')}
          onClick={() => onChange({ ...value, dir: value.dir === 'asc' ? 'desc' : 'asc' })}
        >
          <Icon name={value.dir === 'asc' ? 'arrow-up' : 'arrow-down'} className="size-4" />
        </button>
      )}
    </div>
  );
}

export type RowGroup = { key: string; display: string; rows: Row[] };

/** Groups visible rows by `group.key` and sorts groups according to `group.dir`. */
export function groupRows(
  rows: Row[],
  group: { key: string; dir: 'asc' | 'desc' },
  columnLook: Look | undefined,
  emptyLabel: string,
): RowGroup[] {
  const buckets = new Map<string, { display: string; rows: Row[] }>();
  for (const row of rows) {
    const raw = row.cells[group.key];
    const key = raw === null || raw === undefined || raw === '' ? '' : String(raw);
    let bucket = buckets.get(key);
    if (!bucket) {
      const display =
        key === ''
          ? emptyLabel
          : columnLook?.labels?.[key] ?? (shown(raw, columnLook) || key);
      bucket = { display, rows: [] };
      buckets.set(key, bucket);
    }
    bucket.rows.push(row);
  }
  const factor = group.dir === 'desc' ? -1 : 1;
  return [...buckets.entries()]
    .sort(([aKey, a], [bKey, b]) => {
      if (aKey === '' && bKey !== '') return 1;
      if (bKey === '' && aKey !== '') return -1;
      return a.display.localeCompare(b.display, intlLocale(), { numeric: true, sensitivity: 'base' }) * factor;
    })
    .map(([key, bucket]) => ({ key, display: bucket.display, rows: bucket.rows }));
}

/** Resolves either legacy array summaries or protocol `{ [kind]: value }` summary maps alongside column specs. */
export function resolveColumnSummaries(
  raw?: ColumnSummaries,
  specs?: SummarySpec[],
): { item: SummaryResult; spec?: SummarySpec }[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((item, i) => ({ item, spec: specs?.[i] }));
  }
  if (typeof raw !== 'object') return [];
  const entries = raw as Record<string, unknown>;
  const used = new Set<string>();
  const resolved: { item: SummaryResult; spec?: SummarySpec }[] = [];
  for (const spec of specs ?? []) {
    const key = spec.kind ?? spec.type ?? '';
    if (!key || !Object.prototype.hasOwnProperty.call(entries, key)) continue;
    used.add(key);
    resolved.push({
      item: {
        kind: key,
        type: key,
        label: spec.label,
        hiddenLabel: spec.hiddenLabel,
        value: entries[key],
      },
      spec,
    });
  }
  for (const [key, value] of Object.entries(entries)) {
    if (used.has(key)) continue;
    resolved.push({ item: { kind: key, type: key, value } });
  }
  return resolved;
}

/** Formats a summary result value using `shown()` for money/number/decimals/cents/prefix/suffix. */
export function formatSummaryValue(
  item: SummaryResult,
  columnLook?: Look,
  spec?: SummarySpec,
): string {
  const kind = item.kind ?? item.type ?? spec?.kind ?? spec?.type;
  const hasExplicitFormat = !!(
    item.look?.format ||
    item.format ||
    spec?.look?.format ||
    spec?.format ||
    item.currency ||
    item.look?.currency ||
    spec?.currency ||
    spec?.look?.currency ||
    item.cents !== undefined ||
    spec?.cents !== undefined ||
    item.decimals !== undefined ||
    spec?.decimals !== undefined
  );
  // Count summaries on a money/date column shouldn't inherit the column's currency format unless specified.
  const baseLook: Look = kind === 'count' && !hasExplicitFormat ? { format: 'number' } : (columnLook ?? {});
  const specFlatLook: Look = {
    ...(spec?.format !== undefined ? { format: spec.format } : {}),
    ...(spec?.decimals !== undefined ? { decimals: spec.decimals } : {}),
    ...(spec?.currency !== undefined ? { currency: spec.currency } : {}),
    ...(spec?.cents !== undefined ? { cents: spec.cents } : {}),
    ...(spec?.prefix !== undefined ? { prefix: spec.prefix } : {}),
    ...(spec?.suffix !== undefined ? { suffix: spec.suffix } : {}),
  };
  const merged: Look = {
    ...baseLook,
    ...spec?.look,
    ...specFlatLook,
    ...item.look,
    ...(item.format !== undefined ? { format: item.format } : {}),
    ...(item.decimals !== undefined ? { decimals: item.decimals } : {}),
    ...(item.currency !== undefined ? { currency: item.currency } : {}),
    ...(item.cents !== undefined ? { cents: item.cents } : {}),
    ...(item.prefix !== undefined ? { prefix: item.prefix } : {}),
    ...(item.suffix !== undefined ? { suffix: item.suffix } : {}),
  };
  return shown(item.value, merged);
}

/** CSV import dialog displaying expected columns, upload dropzone, progress, and per-row error results. */
export function ImportModal({
  resource,
  baseUrl,
  config,
  onClose,
  onImported,
}: {
  resource: Resource;
  baseUrl?: string;
  config: boolean | ImportConfig;
  onClose: () => void;
  onImported: () => void;
}) {
  const t = useT();
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);

  const cfg: ImportConfig = typeof config === 'object' && config !== null ? config : {};
  const expectedColumns: ImportColumn[] = cfg.columns?.length
    ? cfg.columns
    : resource.fields
        .filter((f) => f.type !== 'hidden')
        .map((f) => ({ key: f.key, label: f.label, required: !!f.look?.required }));

  const accept = cfg.accept?.length ? cfg.accept.join(',') : '.csv,text/csv';

  const pickFile = (picked: File | null) => {
    setError('');
    setResult(null);
    setFile(picked);
  };

  const upload = async () => {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await api<ImportResult>(`${baseUrl ?? `/${resource.name}`}/import`, 'POST', form);
      setResult(res);
      if (res.imported > 0) onImported();
    } catch (e) {
      setError(fail(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal kind="ask" dataLk="import-modal" titleId={titleId} widthClass="max-w-lg" portal onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 id={titleId} className="mr-auto text-lg font-semibold">
            {t('table.importTitle', { label: resource.label })}
          </h2>
          <button type="button" className="icon-btn" aria-label={t('form.close')} onClick={onClose}>
            <Icon name="x" className="size-4" />
          </button>
        </div>

        {expectedColumns.length > 0 && (
          <div data-lk="import-columns" className="space-y-2">
            <p className="text-xs font-medium text-[var(--lk-muted)]">{t('table.importExpectedColumns')}</p>
            <ul className="flex flex-wrap gap-1.5">
              {expectedColumns.map((col) => (
                <li key={col.key} className="badge inline-flex items-center gap-1.5 px-2 py-1 text-xs">
                  <span>{col.label}</span>
                  <code className="opacity-75">({col.key})</code>
                  {col.required && (
                    <Badge label={t('table.importRequired')} color="warning" />
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div
          data-lk="import-dropzone"
          data-over={over || undefined}
          className="dropzone p-5 text-center"
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pickFile(e.dataTransfer.files?.[0] ?? null);
          }}
        >
          <input
            ref={inputRef}
            data-lk="import-file"
            type="file"
            accept={accept}
            className="sr-only"
            aria-label={t('table.importChooseFile')}
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />
          <Icon name="upload" className="muted mx-auto mb-2 size-6" />
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm">
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => inputRef.current?.click()}
            >
              {t('table.importChooseFile')}
            </button>
            <span className="muted">{t('table.importDropHint')}</span>
          </div>
          {file && (
            <p data-lk="import-filename" className="mt-2 text-xs font-medium">
              {file.name}
            </p>
          )}
        </div>

        {busy && (
          <div role="status" data-lk="import-progress" className="flex items-center gap-2 text-sm">
            <Icon name="loader" className="size-4 animate-spin" />
            <span>{t('table.importUploading')}</span>
          </div>
        )}

        {error && (
          <p role="alert" data-lk="import-error" className="danger text-sm">
            {error}
          </p>
        )}

        {result && (
          <div data-lk="import-result" className="space-y-3 border-t pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge label={t('table.importImported', { count: result.imported })} color="success" />
              <Badge
                label={t('table.importFailed', { count: result.failed })}
                color={result.failed > 0 ? 'danger' : 'gray'}
              />
            </div>
            {result.errors && result.errors.length > 0 && (
              <div className="max-h-48 overflow-auto border">
                <table data-lk="import-errors" className="w-full text-left text-xs">
                  <thead className="table-head border-b">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">{t('table.importRow')}</th>
                      <th scope="col" className="px-3 py-2 font-medium">{t('table.importMessage')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.errors.map((err, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="px-3 py-1.5 font-medium tabular-nums">{err.row}</td>
                        <td className="px-3 py-1.5">
                          {err.column ? <span className="font-medium">{err.column}: </span> : null}
                          {err.message}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t pt-4">
          <Btn dataLk="import-close" label={t('form.close')} onClick={onClose} />
          <Btn
            dataLk="import-submit"
            variant="solid"
            color="primary"
            icon="upload"
            label={t('table.importStart')}
            disabled={!file || busy}
            onClick={() => void upload()}
          />
        </div>
      </div>
    </Modal>
  );
}
