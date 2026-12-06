import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n';
import { Icon } from '../icons';

type RowItem = { uid: number; key: string; val: string };

export type KeyValueProps = {
  id: string;
  value: Record<string, string>;
  set: (v: Record<string, string>) => void;
  invalid?: boolean;
  describedBy?: string;
  labelledBy?: string;
  readOnly?: boolean;
  keyLabel?: string;
  valueLabel?: string;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  addLabel?: string;
  editableKeys?: boolean;
  editableValues?: boolean;
  reorderable?: boolean;
  minItems?: number;
  maxItems?: number;
};

function serializeRows(rows: RowItem[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of rows) {
    if (r.key !== '') out[r.key] = r.val;
  }
  return out;
}

/** Editable key-value pair table with optional reordering and read-only keys/values. */
export function KeyValue({
  id,
  value,
  set,
  invalid,
  describedBy,
  labelledBy,
  readOnly,
  keyLabel,
  valueLabel,
  keyPlaceholder,
  valuePlaceholder,
  addLabel,
  editableKeys = true,
  editableValues = true,
  reorderable = false,
  minItems = 0,
  maxItems,
}: KeyValueProps) {
  const t = useT();
  const uidRef = useRef(1);
  const toRows = (obj: Record<string, string>): RowItem[] =>
    Object.entries(obj ?? {}).map(([k, v]) => ({ uid: uidRef.current++, key: k, val: String(v ?? '') }));

  const [rows, setRows] = useState<RowItem[]>(() => toRows(value));
  const lastJson = useRef(JSON.stringify(value ?? {}));

  useEffect(() => {
    const incoming = JSON.stringify(value ?? {});
    if (incoming !== lastJson.current) {
      lastJson.current = incoming;
      setRows(toRows(value));
    }
  }, [value]);

  const commit = (next: RowItem[]) => {
    setRows(next);
    const map = serializeRows(next);
    const nextJson = JSON.stringify(map);
    if (nextJson !== lastJson.current) {
      lastJson.current = nextJson;
      set(map);
    }
  };

  const kLabel = keyLabel ?? t('form.keyLabel');
  const vLabel = valueLabel ?? t('form.valueLabel');
  const canAdd = !readOnly && editableKeys && (maxItems === undefined || rows.length < maxItems);
  const canDelete = !readOnly && editableKeys && rows.length > minItems;
  const showActions = !readOnly && (reorderable || editableKeys);

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    const [picked] = next.splice(index, 1);
    next.splice(target, 0, picked);
    commit(next);
  };

  return (
    <div
      id={id}
      data-lk="keyvalue"
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      className="kv-box surface border"
    >
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="kv-head border-b">
            <th scope="col" className="px-3 py-2 text-start font-medium">{kLabel}</th>
            <th scope="col" className="px-3 py-2 text-start font-medium">{vLabel}</th>
            {showActions && <th scope="col" className="w-px px-2 py-2"><span className="sr-only">{t('table.actions')}</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={showActions ? 3 : 2} className="muted px-3 py-3 text-center text-xs">
                {t('form.empty')}
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => (
              <tr key={row.uid} data-lk="kv-row" className="border-b last:border-b-0">
                <td className="p-2 align-middle">
                  <input
                    type="text"
                    className="input text-sm"
                    value={row.key}
                    readOnly={readOnly || !editableKeys}
                    placeholder={keyPlaceholder ?? t('form.keyPlaceholder')}
                    aria-label={`${kLabel} ${idx + 1}`}
                    onChange={(e) => {
                      const next = rows.map((r, i) => (i === idx ? { ...r, key: e.target.value } : r));
                      commit(next);
                    }}
                  />
                </td>
                <td className="p-2 align-middle">
                  <input
                    type="text"
                    className="input text-sm"
                    value={row.val}
                    readOnly={readOnly || !editableValues}
                    placeholder={valuePlaceholder ?? t('form.valuePlaceholder')}
                    aria-label={`${vLabel} ${idx + 1}`}
                    onChange={(e) => {
                      const next = rows.map((r, i) => (i === idx ? { ...r, val: e.target.value } : r));
                      commit(next);
                    }}
                  />
                </td>
                {showActions && (
                  <td className="p-2 align-middle whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      {reorderable && (
                        <>
                          <button
                            type="button"
                            data-lk="kv-up"
                            className="icon-btn"
                            disabled={idx === 0}
                            aria-label={t('form.moveUp')}
                            onClick={() => move(idx, -1)}
                          >
                            <Icon name="up" className="size-4" />
                          </button>
                          <button
                            type="button"
                            data-lk="kv-down"
                            className="icon-btn"
                            disabled={idx === rows.length - 1}
                            aria-label={t('form.moveDown')}
                            onClick={() => move(idx, 1)}
                          >
                            <Icon name="down" className="size-4" />
                          </button>
                        </>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          data-lk="kv-remove"
                          className="icon-btn danger"
                          aria-label={t('form.removeItem', { label: row.key || `#${idx + 1}` })}
                          onClick={() => commit(rows.filter((_, i) => i !== idx))}
                        >
                          <Icon name="trash" className="size-4" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
      {!readOnly && editableKeys && (
        <div className="border-t p-2">
          <button
            type="button"
            data-lk="kv-add"
            disabled={!canAdd}
            className="btn inline-flex items-center gap-1.5 text-xs"
            data-size="sm"
            onClick={() => setRows([...rows, { uid: uidRef.current++, key: '', val: '' }])}
          >
            <Icon name="plus" className="size-3.5" />
            <span>{addLabel ?? t('form.addRow')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
