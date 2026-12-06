import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { text, type Field } from '../api';
import { useT } from '../i18n';
import { Icon } from '../icons';

export type RepeaterItem = Record<string, unknown>;

export type RepeaterProps = {
  id: string;
  fields: Field[];
  value: RepeaterItem[];
  set: (v: RepeaterItem[]) => void;
  makeItem: () => RepeaterItem;
  renderField: (opts: {
    field: Field;
    id: string;
    errorId: string;
    value: unknown;
    item: RepeaterItem;
    /** The item's place in the list, as in the paths of its errors (`items.1.sku`). */
    index: number;
    compact: boolean;
    onChange: (v: unknown) => void;
  }) => ReactNode;
  invalid?: boolean;
  describedBy?: string;
  labelledBy?: string;
  readOnly?: boolean;
  columns?: number;
  itemLabel?: string;
  addLabel?: string;
  collapsible?: boolean;
  collapsed?: boolean;
  cloneable?: boolean;
  reorderable?: boolean;
  table?: boolean;
  minItems?: number;
  maxItems?: number;
};

function resolveItemLabel(
  template: string | undefined,
  item: RepeaterItem,
  index: number,
  fallback: string,
): string {
  if (!template) return fallback;
  if (template.includes('{')) {
    const filled = template.replace(/\{(\w+)\}/g, (_, k) => text(item[k])).trim();
    return filled || fallback;
  }
  if (template in item) {
    const val = text(item[template]).trim();
    return val || fallback;
  }
  return `${template} #${index + 1}`;
}

/** Repeatable sub-form list supporting card/accordion mode and compact table mode. */
export function Repeater({
  id,
  fields,
  value,
  set,
  makeItem,
  renderField,
  invalid,
  describedBy,
  labelledBy,
  readOnly,
  columns = 1,
  itemLabel,
  addLabel,
  collapsible = false,
  collapsed = false,
  cloneable = false,
  reorderable = false,
  table = false,
  minItems = 0,
  maxItems,
}: RepeaterProps) {
  const t = useT();
  const nextUid = useRef(1);
  const items = Array.isArray(value) ? value : [];

  const [uids, setUids] = useState<number[]>(() => items.map(() => nextUid.current++));
  const [closed, setClosed] = useState<Record<number, boolean>>(() => {
    if (!collapsible || !collapsed) return {};
    return Object.fromEntries(uids.map((u) => [u, true]));
  });

  // Sync uids if items length changes externally (e.g. reset or 409 merge).
  useEffect(() => {
    setUids((prev) => {
      if (prev.length === items.length) return prev;
      if (items.length < prev.length) return prev.slice(0, items.length);
      const extra = Array.from({ length: items.length - prev.length }, () => nextUid.current++);
      return [...prev, ...extra];
    });
  }, [items.length]);

  const canAdd = !readOnly && (maxItems === undefined || items.length < maxItems);
  const canRemove = !readOnly && items.length > minItems;
  const visibleFields = fields.filter((cf) => cf.type !== 'hidden');

  const addItem = () => {
    if (!canAdd) return;
    const uid = nextUid.current++;
    setUids((prev) => [...prev, uid]);
    setClosed((prev) => ({ ...prev, [uid]: false }));
    set([...items, makeItem()]);
  };

  const cloneItem = (idx: number) => {
    if (!canAdd) return;
    const uid = nextUid.current++;
    const copy = structuredClone ? structuredClone(items[idx]) : { ...items[idx] };
    const next = [...items];
    next.splice(idx + 1, 0, copy);
    setUids((prev) => {
      const nextUids = [...prev];
      nextUids.splice(idx + 1, 0, uid);
      return nextUids;
    });
    setClosed((prev) => ({ ...prev, [uid]: false }));
    set(next);
  };

  const removeItem = (idx: number) => {
    if (!canRemove) return;
    setUids((prev) => prev.filter((_, i) => i !== idx));
    set(items.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, delta: number) => {
    if (readOnly) return;
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const swap = <T,>(arr: T[]) => {
      const out = [...arr];
      const [picked] = out.splice(idx, 1);
      out.splice(target, 0, picked);
      return out;
    };
    setUids((prev) => swap(prev));
    set(swap(items));
  };

  const updateField = (idx: number, key: string, val: unknown) => {
    set(items.map((item, i) => (i === idx ? { ...item, [key]: val } : item)));
  };

  const addButton = !readOnly && (
    <div>
      <button
        type="button"
        data-lk="repeater-add"
        disabled={!canAdd}
        className="btn inline-flex items-center gap-1.5 text-xs"
        data-size="sm"
        onClick={addItem}
      >
        <Icon name="plus" className="size-3.5" />
        <span>{addLabel ?? t('form.addItem')}</span>
      </button>
    </div>
  );

  if (table) {
    const showActions = !readOnly && (reorderable || cloneable || canRemove);
    return (
      <div
        id={id}
        data-lk="repeater"
        data-mode="table"
        role="group"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className="space-y-2"
      >
        <div className="surface overflow-x-auto border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="kv-head border-b">
                {visibleFields.map((cf) => (
                  <th key={cf.key} scope="col" className="px-3 py-2 text-start font-medium whitespace-nowrap">
                    {cf.label}
                    {cf.look?.required && <span aria-hidden="true" className="danger"> *</span>}
                  </th>
                ))}
                {showActions && (
                  <th scope="col" className="w-px px-2 py-2">
                    <span className="sr-only">{t('table.actions')}</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={visibleFields.length + (showActions ? 1 : 0)} className="muted px-3 py-3 text-center text-xs">
                    {t('form.empty')}
                  </td>
                </tr>
              ) : (
                items.map((item, idx) => {
                  const uid = uids[idx] ?? idx;
                  return (
                    <tr key={uid} data-lk="repeater-item" className="border-b last:border-b-0">
                      {visibleFields.map((cf) => (
                        <td key={cf.key} className="min-w-[8rem] p-2 align-top">
                          {renderField({
                            field: cf,
                            id: `${id}-${uid}-${cf.key}`,
                            errorId: `${id}-${uid}-${cf.key}-e`,
                            value: item[cf.key],
                            item,
                            index: idx,
                            compact: true,
                            onChange: (v) => updateField(idx, cf.key, v),
                          })}
                        </td>
                      ))}
                      {showActions && (
                        <td className="p-2 align-top whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1 pt-1">
                            {reorderable && (
                              <>
                                <button type="button" data-lk="repeater-up" className="icon-btn" disabled={idx === 0} aria-label={t('form.moveUp')} onClick={() => moveItem(idx, -1)}>
                                  <Icon name="up" className="size-4" />
                                </button>
                                <button type="button" data-lk="repeater-down" className="icon-btn" disabled={idx === items.length - 1} aria-label={t('form.moveDown')} onClick={() => moveItem(idx, 1)}>
                                  <Icon name="down" className="size-4" />
                                </button>
                              </>
                            )}
                            {cloneable && (
                              <button type="button" data-lk="repeater-clone" className="icon-btn" disabled={!canAdd} aria-label={t('form.cloneItem')} onClick={() => cloneItem(idx)}>
                                <Icon name="copy" className="size-4" />
                              </button>
                            )}
                            {canRemove && (
                              <button type="button" data-lk="repeater-remove" className="icon-btn danger" aria-label={t('form.removeItem', { label: t('form.repeaterItem', { n: idx + 1 }) })} onClick={() => removeItem(idx)}>
                                <Icon name="trash" className="size-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {addButton}
      </div>
    );
  }

  return (
    <div
      id={id}
      data-lk="repeater"
      data-mode="cards"
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      className="space-y-3"
    >
      {items.map((item, idx) => {
        const uid = uids[idx] ?? idx;
        const isClosed = collapsible && !!closed[uid];
        const title = resolveItemLabel(itemLabel, item, idx, t('form.repeaterItem', { n: idx + 1 }));
        return (
          <div key={uid} data-lk="repeater-item" className="surface border">
            <div className="repeater-head flex items-center gap-2 border-b px-3 py-2" data-collapsed={isClosed || undefined}>
              {collapsible ? (
                <button
                  type="button"
                  data-lk="repeater-toggle"
                  aria-expanded={!isClosed}
                  className="flex min-w-0 flex-1 items-center gap-2 text-start text-sm font-medium"
                  onClick={() => setClosed((prev) => ({ ...prev, [uid]: !isClosed }))}
                >
                  <Icon name={isClosed ? 'right' : 'down'} className="muted size-4 shrink-0 rtl:rotate-180" />
                  <span className="truncate">{title}</span>
                </button>
              ) : (
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{title}</span>
              )}
              {!readOnly && (
                <div className="flex shrink-0 items-center gap-1">
                  {reorderable && (
                    <>
                      <button type="button" data-lk="repeater-up" className="icon-btn" disabled={idx === 0} aria-label={t('form.moveUp')} onClick={() => moveItem(idx, -1)}>
                        <Icon name="up" className="size-4" />
                      </button>
                      <button type="button" data-lk="repeater-down" className="icon-btn" disabled={idx === items.length - 1} aria-label={t('form.moveDown')} onClick={() => moveItem(idx, 1)}>
                        <Icon name="down" className="size-4" />
                      </button>
                    </>
                  )}
                  {cloneable && (
                    <button type="button" data-lk="repeater-clone" className="icon-btn" disabled={!canAdd} aria-label={t('form.cloneItem')} onClick={() => cloneItem(idx)}>
                      <Icon name="copy" className="size-4" />
                    </button>
                  )}
                  {canRemove && (
                    <button type="button" data-lk="repeater-remove" className="icon-btn danger" aria-label={t('form.removeItem', { label: title })} onClick={() => removeItem(idx)}>
                      <Icon name="trash" className="size-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {!isClosed && (
              <div className="form-grid p-3" style={{ '--cols': columns } as CSSProperties}>
                {visibleFields.map((cf) => {
                  const span = cf.look?.span ?? 1;
                  const cellStyle: CSSProperties = {
                    '--span': span === 1 ? 'auto' : span < 0 ? '1 / -1' : `span ${Math.min(span, columns)}`,
                  } as CSSProperties;
                  return (
                    <div key={cf.key} className="min-w-0" style={cellStyle}>
                      {renderField({
                        field: cf,
                        id: `${id}-${uid}-${cf.key}`,
                        errorId: `${id}-${uid}-${cf.key}-e`,
                        value: item[cf.key],
                        item,
                        index: idx,
                        compact: false,
                        onChange: (v) => updateField(idx, cf.key, v),
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      {addButton}
    </div>
  );
}
