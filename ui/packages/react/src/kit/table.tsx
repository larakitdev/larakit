import { createContext, Fragment, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { api, ApiError, base, currentPanelPath, fail, setPreviewRole, text, type Action, type Button, type ButtonSize, type ButtonVariant, type Layout, type Page, type RecordData, type Resource, type Row } from './api';
import { Badge, Breadcrumb, Btn, PageHeader } from './button';
import { Cell, tone, withLabels } from './cell';
import { fileUrl } from './field';
import { Ask } from './create';
import { ask, Chips, Filters, FiltersAbove, Menu, start, type Chosen } from './filters';
import { Form } from './form';
import { alignClass, useBrowserState } from './hooks';
import { intlLocale, useT } from './i18n';
import { Icon } from './icons';
import { useDelayed } from './loading';
import { complain, say, sure } from './notice';
import { RenderHook, Slot, useHasHook, type Parts } from './plugins';
import { formatSummaryValue, GroupControls, groupRows, ImportModal, resolveColumnSummaries, TableTabs, type GroupState } from './table-extras';

const ResourceContext = createContext<Resource | null>(null);
const PrefixContext = createContext<string | undefined>(undefined);
const CellEditContext = createContext<((rowId: string, column: string, value: unknown) => Promise<void>) | null>(null);

/** How many people have each of these roles; nothing when nobody has one. */
function affected(rows: Row[]) {
  return rows.some((r) => r.affects) ? <Affected rows={rows} /> : undefined;
}

function Affected({ rows }: { rows: Row[] }) {
  const t = useT();
  if (rows.length === 1) return <p data-lk="confirm-affects" className="muted text-center">{t('roles.affects', { count: rows[0].affects ?? 0 })}</p>;
  // One line a role, not a sum: a person can have more than one of them.
  return <div data-lk="confirm-affects">
    <p className="mb-1 font-semibold">{t('roles.people')}</p>
    <ul className="space-y-0.5">{rows.filter((r) => r.affects).map((r) => <li key={r.id}>{text(r.cells.label)}: {r.affects}</li>)}</ul>
  </div>;
}

/** Runs a record's actions, or the screen's, asking first when they say so. `done` follows each one that ran, and `row` finds a record of the list, unless `run` is given it. */
export function useActions(resource: Pick<Resource, 'name' | 'headerActions'> & { actions?: Action[] }, done: (id: string | null, name: string) => void, baseUrl?: string, row?: (id: string) => Row | undefined) {
  const [asking, setAsking] = useState<{ action: Action; url: string; id: string | null }>(); // an action's form
  const prefix = baseUrl ?? `/${resource.name}`;
  const run = async (id: string | null, name: string, of?: Row) => {
    const a = (id === null ? resource.headerActions : resource.actions)?.find((x) => x.name === name);
    const asked = id === null ? undefined : of ?? row?.(id);
    if (!a || (a.confirm && !(await sure(a.confirm, a.label, a.danger, asked && affected([asked]))))) return;
    const url = prefix + (id === null ? '' : '/' + encodeURIComponent(id)) + `/actions/${a.name}`;
    if (a.form?.length) return setAsking({ action: a, url, id });
    try {
      const r = await api<{ message: string }>(url, 'POST', {});
      say(r.message);
    } catch (e) { complain(fail(e)); }
    done(id, name);
  };
  const form = asking && (
    <Ask
      url={asking.url}
      fields={asking.action.form ?? []}
      title={asking.action.label}
      button={asking.action.label}
      danger={asking.action.danger}
      eyebrow={asking.action.eyebrow}
      description={asking.action.description}
      slideOver={asking.action.slideOver}
      modalWidth={asking.action.modalWidth}
      submitLabel={asking.action.submitLabel}
      cancelLabel={asking.action.cancelLabel}
      close={(answer) => {
        setAsking(undefined);
        if (answer) { say((answer as { message?: string }).message ?? ''); done(asking.id, asking.action.name); }
      }}
    />
  );
  return [run, form] as const;
}

/** A record's own page, when forms have pages: `new`, `{id}` or `{id}/edit`. */
export function RecordPage({ resource, path }: { resource: Resource; path: string[] }) {
  const t = useT();
  const [round, setRound] = useState(0);
  const create = path[0] === 'new', id = create ? null : path[0];
  const view = !create && path[1] !== 'edit' && !!resource.view;
  // `to` follows the list's address: '' for the list, `/7/edit` for a record's form.
  const go = (to: string) => router.visit(`${currentPanelPath()}/${resource.name}${to.replace(/^\/new$/, '/create')}`);
  // After an action the page shows what it changed. A deleted record is gone, so its list is shown.
  const [run, asked] = useActions(resource, (_, name) => (name === 'delete' ? go('') : setRound((n) => n + 1)));
  return <>
    <Form key={path.join('/') + round} resource={resource} layout="page" id={id} view={view} saved={create ? () => {} : undefined}
      edit={id === null ? undefined : () => go(`/${encodeURIComponent(id)}/edit`)}
      show={id === null || !resource.view ? undefined : () => go(`/${encodeURIComponent(id)}`)}
      run={id === null ? undefined : (name, row) => void run(id, name, row)}
      close={(saved, made) => {
        if (!saved) return go('');
        say(create ? t('table.created') : t('form.saved'));
        // A new record opens for editing, as its own page. An edited one stays, with what was saved.
        if (create) go(made ? `/${encodeURIComponent(made)}/edit` : '');
        else setRound((n) => n + 1);
      }} />
    {asked}
  </>;
}

function TableCell({ column, row }: { column: string; row: Row }) {
  const resource = useContext(ResourceContext), prefix = useContext(PrefixContext), onCellEdit = useContext(CellEditContext);
  const found = resource?.columns.find((c) => c.key === column);
  if (!resource || !found) return null;
  // A picture that a file field uploaded is a path on a disk, which the panel serves.
  const v = row.cells[column], stored = found.type === 'image' && typeof v === 'string' && v !== '' && !/^([a-z][a-z\d+.-]*:|\/)/i.test(v);
  const cells = stored && resource.fields.some((f) => f.key === column && f.type === 'file') ? { ...row.cells, [column]: fileUrl(resource.name, column, v, prefix, row.id) } : row.cells;
  const enriched = withLabels(resource, found);
  const canEdit = !!enriched.editable && !!row.can.update && (!row.can.editColumns || row.can.editColumns.includes(column));
  return <Cell column={enriched} row={cells} editable={canEdit} onSave={onCellEdit ? (val) => onCellEdit(row.id, column, val) : undefined} />;
}

/** One button of a row, outside its menu or in it. */
type Item = { name: string; label: string; icon?: string; color?: string; variant?: ButtonVariant; size?: ButtonSize; danger?: boolean; only?: boolean; menu: boolean; run: () => void };

function RowButton({ name, label, icon, color, variant, size, danger, only, run }: Item) {
  if (variant) {
    return <Btn dataLk={name} label={label} icon={icon} color={color} variant={variant} size={size ?? 'sm'} danger={danger} iconOnly={only} onClick={run} />;
  }
  const bare = only && icon;
  return <button type="button" data-lk={name} title={bare ? label : undefined} aria-label={bare ? label : undefined} className={'row-btn' + tone(color, danger)} onClick={run}>{icon && <Icon name={icon} className="size-4.5" />}{!bare && label}</button>;
}

/** A View or Edit button as the screen set it up. */
function builtIn(name: string, label: string, icon: string, b: Button = {}, icons = false, run: () => void): Item {
  return { name, label: b.label || label, icon: b.noIcon ? undefined : b.icon || icon, color: b.color, variant: b.variant, size: b.size, only: b.iconOnly || icons, menu: !!b.inMenu, run };
}

function Empty({ heading, description }: Parts['empty']) {
  return <><span className="tone-gray mx-auto mb-3 grid size-12 place-items-center rounded-full"><Icon name="search" className="size-6" /></span><span className="block font-semibold">{heading}</span>{description && <span className="muted">{description}</span>}</>;
}

export function Rows({ resource, columns, rows, loading, actions, sort, onSort, onEdit, onView, onAction, Cell, selected, onSelect, empty, striped, iconActions, viewButton, editButton, pages = [], onPage, summaries, sortingColumn, group, reordering, onReorder }: Parts['table']) {
  const t = useT();
  const wait = useDelayed(loading && rows.length === 0);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const free = rows.filter((r) => r.can.bulk?.length).map((r) => r.id), chosen = new Set(selected);
  const all = free.length > 0 && free.every((id) => chosen.has(id)), some = free.some((id) => chosen.has(id));
  const bulk = rows.some((r) => r.can.bulk !== undefined) && (free.length > 0 || selected.length > 0);
  const showReorder = !!(reordering && onReorder && rows.length > 0);
  // Two actions or more go in a menu, so the row stays narrow, unless an action says where it goes.
  const folded = actions.filter((a) => !a.place).length > 1;
  const rowItems = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const row of rows) {
      map.set(row.id, [
        ...(onView ? [builtIn('view', t('table.view'), 'eye', viewButton, iconActions, () => onView(row.id))] : []),
        ...(row.can.update ? [builtIn('edit', t('table.edit'), 'edit', editButton, iconActions, () => onEdit(row.id))] : []),
        ...(row.can.preview ? [builtIn('preview', t('roles.preview'), 'eye', { inMenu: true }, iconActions, () => { setPreviewRole(row.can.preview!).catch((e) => complain(fail(e))); })] : []),
        ...(onPage ? pages.map((p) => ({ name: 'page-' + p.name, label: p.label, icon: p.icon, menu: true, run: () => onPage(row.id, p.name) })) : []),
        ...actions.filter((a) => row.can.actions.includes(a.name)).map((a) => ({
          name: 'action-' + a.name, label: a.label, icon: a.icon, color: a.color, variant: a.variant, size: a.size, danger: a.danger,
          only: a.iconOnly || iconActions, menu: a.place ? a.place === 'menu' : folded, run: () => onAction(row.id, a.name),
        })),
      ]);
    }
    return map;
  }, [rows, onView, onEdit, onPage, pages, actions, onAction, viewButton, editButton, iconActions, folded, t]);
  const hasActions = rows.some((r) => (rowItems.get(r.id)?.length ?? 0) > 0);
  // Every row keeps a place for the menu when any row has one, so the columns stay in line.
  const menu = rows.some((r) => rowItems.get(r.id)?.some((i) => i.menu));
  const open = (row: Row) => (onView ? () => onView(row.id) : row.can.update ? () => onEdit(row.id) : undefined);
  // A click on the row opens the record, unless it was on something of its own or chose text.
  const click = (e: React.MouseEvent, row: Row) => {
    const go = open(row);
    if (!go || (e.target as Element).closest('a, button, input, label, select, textarea, [data-lk="copy"], [data-lk="inline-edit"]') || getSelection()?.toString()) return;
    go();
  };
  const moveRow = (from: number, to: number) => {
    if (!onReorder || from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return;
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onReorder(next.map((r) => r.id));
  };
  const colSpan = columns.length + (hasActions ? 1 : 0) + (bulk ? 1 : 0) + (showReorder ? 1 : 0);
  const groupCol = group ? columns.find((c) => c.key === group.key) : undefined;
  const groups = useMemo(() => {
    if (!group || showReorder || rows.length === 0) return null;
    return groupRows(rows, group, groupCol?.look, t('table.groupEmpty'));
  }, [rows, group?.key, group?.dir, showReorder, groupCol?.look, t]);
  const resolvedSummaries = useMemo(
    () => (summaries ? columns.map((c) => resolveColumnSummaries(summaries[c.key], c.summaries)) : []),
    [summaries, columns],
  );
  const summaryRows = Math.max(0, ...resolvedSummaries.map((list) => list.length));

  const renderRow = (row: Row, index: number) => {
    const rowList = rowItems.get(row.id) ?? [];
    return (
      <tr
        data-lk="row"
        key={row.id}
        data-selected={chosen.has(row.id) || undefined}
        data-opens={open(row) ? '' : undefined}
        data-over={showReorder && overIndex === index ? '' : undefined}
        draggable={showReorder}
        className="table-row border-b last:border-0"
        onClick={(e) => click(e, row)}
        onDragStart={showReorder ? (e) => { setDragIndex(index); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', row.id); } : undefined}
        onDragOver={showReorder ? (e) => { if (dragIndex !== null) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOverIndex(index); } } : undefined}
        onDrop={showReorder ? (e) => { e.preventDefault(); if (dragIndex !== null && dragIndex !== index) moveRow(dragIndex, index); setDragIndex(null); setOverIndex(null); } : undefined}
        onDragEnd={showReorder ? () => { setDragIndex(null); setOverIndex(null); } : undefined}
      >
        {showReorder && (
          <td className="w-px py-2 pl-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
            <div className="inline-flex items-center gap-1">
              <span data-lk="drag-handle" aria-hidden="true" className="muted cursor-grab p-1" title={t('table.dragRow', { id: row.id })}><Icon name="grip" className="size-4" /></span>
              <button type="button" data-lk="move-up" className="icon-btn disabled:opacity-30" aria-label={t('table.moveRowUp')} disabled={index === 0} onClick={() => moveRow(index, index - 1)}>
                <Icon name="arrow-up" className="size-3.5" />
              </button>
              <button type="button" data-lk="move-down" className="icon-btn disabled:opacity-30" aria-label={t('table.moveRowDown')} disabled={index === rows.length - 1} onClick={() => moveRow(index, index + 1)}>
                <Icon name="arrow-down" className="size-3.5" />
              </button>
            </div>
          </td>
        )}
        {bulk && <td className="w-px py-3 pl-4"><input type="checkbox" data-lk="select-row" className="check" aria-label={t('table.selectRow', { id: row.id })} disabled={!row.can.bulk?.length} checked={chosen.has(row.id)}
          onChange={() => onSelect(chosen.has(row.id) ? selected.filter((id) => id !== row.id) : [...selected, row.id])} /></td>}
        {columns.map((c) => <td data-lk="cell" data-name={c.key} data-label={c.label} key={c.key} className={'px-4 py-3' + alignClass(c.align) + (c.noWrap ? ' whitespace-nowrap' : '')}><Cell column={c.key} row={row} /></td>)}
        {hasActions && <td className="px-4 py-2 whitespace-nowrap"><div className={'flex items-center justify-end ' + (iconActions ? 'gap-2' : 'gap-4')}>
          {rowList.filter((i) => !i.menu).map((i) => <RowButton key={i.name} {...i} />)}
          {menu && <More id={row.id} items={rowList.filter((i) => i.menu)} />}
        </div></td>}
      </tr>
    );
  };

  return (
      <div className="relative overflow-x-auto">
        <table data-lk="table" className={'w-full text-left text-sm ' + (striped ? 'striped' : '')}>
          <thead className="table-head"><tr className="border-b">
            {showReorder && <th scope="col" className="w-px py-3 pl-4"><span className="sr-only">{t('table.reorder')}</span></th>}
            {bulk && <th scope="col" className="w-px py-3 pl-4"><input type="checkbox" data-lk="select-page" className="check" aria-label={t('table.selectPage')} checked={all} ref={(e) => { if (e) e.indeterminate = some && !all; }}
              onChange={() => onSelect(all ? selected.filter((id) => !free.includes(id)) : [...new Set([...selected, ...free])])} /></th>}
            {columns.map((c) => {
              const dir = sort === c.key ? 'ascending' : sort === '-' + c.key ? 'descending' : 'none';
              const spinning = sortingColumn === c.key || (loading && dir !== 'none');
              return <th data-lk="column" data-name={c.key} key={c.key} scope="col" className={'px-4 py-3 text-xs font-medium tracking-[0.01em] text-[var(--lk-muted)] whitespace-nowrap' + alignClass(c.align)} aria-sort={c.sortable ? dir : undefined}>
                {c.sortable ? <button type="button" className="inline-flex items-center gap-1.5 font-medium" onClick={() => onSort(c.key)}>{c.label}{spinning ? <Icon name="loader" className="size-3.5 animate-spin text-[var(--lk-muted)]" /> : <Icon name={dir === 'ascending' ? 'up' : 'down'} className={'size-3.5 ' + (dir === 'none' ? 'opacity-50' : 'text-[var(--lk-text)]')} />}</button> : c.label}</th>;
            })}
            {hasActions && <th scope="col" className="px-4 py-3"><span className="sr-only">{t('table.actions')}</span></th>}
          </tr></thead>
          <tbody>
            {groups ? groups.map((g) => {
              const isCollapsed = !!collapsed[g.key];
              return (
                <Fragment key={'group-' + g.key}>
                  <tr data-lk="group-header" data-group={g.key} className="table-group border-b">
                    <td colSpan={colSpan} className="px-4 py-2 text-xs font-semibold">
                      {group?.collapsible !== false ? (
                        <button
                          type="button"
                          data-lk="group-toggle"
                          aria-expanded={!isCollapsed}
                          aria-label={isCollapsed ? t('table.groupExpand', { name: g.display }) : t('table.groupCollapse', { name: g.display })}
                          className="inline-flex w-full items-center gap-2 text-start"
                          onClick={() => setCollapsed((prev) => ({ ...prev, [g.key]: !prev[g.key] }))}
                        >
                          <Icon name={isCollapsed ? 'right' : 'down'} className={'size-4 shrink-0' + (isCollapsed ? ' rtl:rotate-180' : '')} />
                          <span>{group!.label}: {g.display}</span>
                          <Badge label={String(g.rows.length)} color="gray" />
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <span>{group!.label}: {g.display}</span>
                          <Badge label={String(g.rows.length)} color="gray" />
                        </div>
                      )}
                    </td>
                  </tr>
                  {!isCollapsed && g.rows.map((row, idx) => renderRow(row, idx))}
                </Fragment>
              );
            }) : rows.map((row, idx) => renderRow(row, idx))}
            {loading && rows.length === 0 && wait && Array.from({ length: 6 }, (_, i) => <tr key={i} aria-hidden="true" data-lk="skeleton" className="border-b last:border-0">
              {showReorder && <td className="w-px py-4 pl-4" />}
              {bulk && <td className="w-px py-4 pl-4" />}
              {columns.map((c, n) => <td key={c.key} className="px-4 py-4"><span className="bone block h-3.5 rounded" style={{ width: 45 + ((i * 3 + n * 5) % 5) * 11 + '%' }} /></td>)}
              {hasActions && <td className="px-4 py-4" />}
            </tr>)}
            {!loading && rows.length === 0 && <tr><td data-lk="empty" className="px-4 py-14 text-center" colSpan={colSpan}><Slot part="empty" own={Empty} props={{ heading: empty.heading, description: empty.description, resource }} /></td></tr>}
          </tbody>
          {summaryRows > 0 && (
            <tfoot data-lk="table-summaries" className="table-summary border-t">
              {Array.from({ length: summaryRows }, (_, rowIndex) => (
                <tr key={rowIndex} className="border-b last:border-0">
                  {showReorder && <td className="w-px py-2.5 pl-4" />}
                  {bulk && <td className="w-px py-2.5 pl-4" />}
                  {columns.map((c, colIndex) => {
                    const entry = resolvedSummaries[colIndex]?.[rowIndex];
                    if (!entry) return <td key={c.key} data-lk="summary-cell" data-name={c.key} className="px-4 py-2.5" />;
                    const { item, spec } = entry;
                    const fallbackKind = item.kind ?? item.type ?? spec?.kind ?? spec?.type ?? '';
                    const label = item.label ?? spec?.label ?? (fallbackKind ? fallbackKind.charAt(0).toUpperCase() + fallbackKind.slice(1) : '');
                    const hiddenLabel = item.hiddenLabel ?? spec?.hiddenLabel ?? false;
                    const formatted = formatSummaryValue(item, c.look, spec);
                    return (
                      <td
                        key={c.key}
                        data-lk="summary-cell"
                        data-name={c.key}
                        className={'px-4 py-2.5 text-xs' + alignClass(c.align) + (c.noWrap ? ' whitespace-nowrap' : '')}
                      >
                        {label && (
                          <span data-lk="summary-label" className={hiddenLabel ? 'sr-only' : 'muted block font-medium'}>
                            {label}
                          </span>
                        )}
                        <span data-lk="summary-value" className="block font-semibold tabular-nums">
                          {formatted}
                        </span>
                      </td>
                    );
                  })}
                  {hasActions && <td className="px-4 py-2.5" />}
                </tr>
              ))}
            </tfoot>
          )}
        </table>
      </div>
  );
}

/** A row's actions behind one button. A row without any keeps the place, so the columns stay in line. */
function More({ id, items }: { id: string; items: Item[] }) {
  const t = useT();
  if (!items.length) return <span aria-hidden="true" className="inline-block size-8" />;
  const name = 'row-' + id.replace(/[^\w-]/g, '_');
  return <Menu name={name} title={t('table.moreActions')} width={220} pad="p-1.5" button="tool" label={<Icon name="dots" className="size-5" />}>
    <ul>{items.map((a) => <li key={a.name}><button type="button" data-lk={a.name} className={'menu-item' + tone(a.color, a.danger)} onClick={() => {
      document.getElementById('menu-' + name)?.hidePopover();
      a.run();
    }}>{a.icon ? <Icon name={a.icon} className="size-4.5" /> : <span className="size-4.5" />}{a.label}</button></li>)}</ul>
  </Menu>;
}

/** The pages to choose from, such as 1 … 4 5 6 … 20. 0 is a gap. */
function near(page: number, last: number) {
  const all = [...new Set([1, page - 1, page, page + 1, last])].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  return all.flatMap((n, i) => (i && n - all[i - 1] === 2 ? [n - 1, n] : i && n - all[i - 1] > 2 ? [0, n] : [n]));
}

function DefaultPagination({ page, lastPage, perPage, perPages, total, from, to, onPage, onPerPage }: Parts['pagination']) {
  const t = useT();
  return <div data-lk="pages" className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
    <span className="muted">{t('table.showing', { from: from.toLocaleString(intlLocale()), to: to.toLocaleString(intlLocale()), total: total.toLocaleString(intlLocale()) })}</span>
    {perPages.length > 1 && <label className="flex items-center gap-2"><span className="muted">{t('table.perPage')}</span><select data-lk="per-page" className="input w-auto py-1.5" value={perPage} onChange={(e) => onPerPage(Number(e.target.value))}>{perPages.map((n) => <option key={n}>{n}</option>)}</select></label>}
    {lastPage > 1 && <nav aria-label={t('table.pages')} className="pager flex">
      <button type="button" data-lk="previous" aria-label={t('table.prevPage')} disabled={page <= 1} onClick={() => onPage(page - 1)}><Icon name="left" className="size-4 rtl:rotate-180" /></button>
      {near(page, lastPage).map((n, i) => n ? <button type="button" key={n} data-lk="page" aria-label={t('table.pageN', { page: n })} aria-current={n === page ? 'page' : undefined} className={Math.abs(n - page) > 0 ? 'max-sm:hidden' : ''} onClick={() => onPage(n)}>{n}</button> : <span key={'gap' + i} aria-hidden="true" className="max-sm:hidden">…</span>)}
      <button type="button" data-lk="next" aria-label={t('table.nextPage')} disabled={page >= lastPage} onClick={() => onPage(page + 1)}><Icon name="right" className="size-4 rtl:rotate-180" /></button>
    </nav>}
  </div>;
}

const hiddenKey = (name: string) => `larakit:${currentPanelPath()}:hidden:${name}`;
const groupStorageKey = (name: string) => `larakit:${currentPanelPath()}:group:${name}`;

/** Which columns this person has hidden. */
function useHidden(resource: Resource, storageId = resource.name) {
  const own = resource.columns.filter((c) => c.look?.hidden).map((c) => c.key);
  const [hidden, setHidden] = useBrowserState<string[]>(own, () => {
    try {
      const kept: unknown = JSON.parse(localStorage.getItem(hiddenKey(storageId)) ?? 'null');
      return Array.isArray(kept) ? kept.map(String) : own;
    } catch { return own; }
  });
  const set = (keys: string[]) => {
    setHidden(keys);
    try { localStorage.setItem(hiddenKey(storageId), JSON.stringify(keys)); } catch { /* It is forgotten, nothing else. */ }
  };
  return [resource.columns.filter((c) => c.look?.toggleable && hidden.includes(c.key)).map((c) => c.key), set] as const;
}

/** Selected grouping column + direction persisted in localStorage. */
function useGroup(resource: Resource, storageId = resource.name) {
  const groups = resource.groups ?? [];
  const look = resource.table ?? {};
  const fallback: GroupState = {
    key: look.defaultGroup && groups.some((g) => g.key === look.defaultGroup) ? look.defaultGroup : '',
    dir: look.defaultGroupDir === 'desc' ? 'desc' : 'asc',
  };
  const none: GroupState = { key: '', dir: 'asc' };
  const [state, setState] = useBrowserState<GroupState>(groups.length ? fallback : none, () => {
    if (!groups.length) return none;
    try {
      const kept = JSON.parse(localStorage.getItem(groupStorageKey(storageId)) ?? 'null') as Partial<GroupState> | null;
      if (kept && typeof kept === 'object' && typeof kept.key === 'string' && (kept.key === '' || groups.some((g) => g.key === kept.key))) {
        return { key: kept.key, dir: kept.dir === 'desc' ? 'desc' : 'asc' };
      }
    } catch { /* ignore storage errors */ }
    return fallback;
  });
  const set = (next: GroupState) => {
    setState(next);
    try { localStorage.setItem(groupStorageKey(storageId), JSON.stringify(next)); } catch { /* ignore storage errors */ }
  };
  return [state, set] as const;
}

type Query = { page: number; search: string; sort: string; perPage: number; filters: Chosen; tab: string };

/** The tab a list opens with when its address names none: the one marked default, or the first. */
const firstTab = (resource: Resource) => (resource.tabs?.find((t) => t.default) ?? resource.tabs?.[0])?.name ?? '';

/** What a table starts with: its defaults, then what its address chose, such as ?search=ada&sort=-total&filter.status=pending. */
function chosen(resource: Resource, given = ''): Query {
  const asked = new URLSearchParams(given), filters = start(resource.filters);
  for (const f of resource.filters ?? []) if (asked.has('filter.' + f.key)) filters[f.key] = asked.getAll('filter.' + f.key);
  const sort = asked.get('sort') ?? '';
  const rawTab = asked.get('tab') ?? '';
  const tab = resource.tabs?.some((t) => t.name === rawTab) ? rawTab : firstTab(resource);
  const page = Number(asked.get('page')), perPage = Number(asked.get('perPage'));
  return {
    page: page > 0 ? page : 1, perPage: perPage > 0 && (resource.perPages ?? []).includes(perPage) ? perPage : resource.perPage ?? 25, filters, tab,
    search: resource.columns.some((c) => c.searchable) ? asked.get('search') ?? '' : '',
    sort: resource.columns.some((c) => c.sortable && c.key === sort.replace(/^-/, '')) ? sort : '',
  };
}

export function Table({
  resource,
  form,
  open,
  given,
  baseUrl,
  embedded,
  flat,
  hideTitle,
  title,
  icon,
  inertia,
}: {
  resource: Resource;
  form: Layout['form'];
  open?: { id: string; edit: boolean };
  given?: string;
  baseUrl?: string;
  embedded?: boolean;
  flat?: boolean;
  hideTitle?: boolean;
  title?: string;
  icon?: string;
  /**
   * On an Inertia page: the rows the page came with, its address's query, and the record open over the list.
   * Changes of the query visit the list's address again for the table only; a record opens at its own address.
   */
  inertia?: { page: Page; query: string; open?: { id: string | null; view: boolean; record?: RecordData } | null; home?: { label: string; href?: string } };
}) {
  const t = useT();
  const prefix = baseUrl ?? `/${resource.name}`;
  const at$ = `${currentPanelPath()}/${resource.name}`;
  const effectiveForm = embedded && form === 'page' ? 'dialog' : form;
  const storageId = baseUrl ? `${resource.name}@${baseUrl}` : resource.name;
  const [page, setPage] = useState<Page | undefined>(inertia?.page);
  useEffect(() => { if (inertia) setPage(inertia.page); }, [inertia?.page]);
  const [query, setQuery] = useState<Query>(() => chosen(resource, inertia?.query ?? given));
  const firstVisit = useRef(!!inertia);
  const [typed, setTyped] = useState(query.search);
  const [version, setVersion] = useState(0);
  // The record open over the list is drawn with the page, on the server too.
  const [editing, openEditing] = useState<string | null | undefined>(() => (inertia?.open && !inertia.open.view ? inertia.open.id : undefined));
  const [viewing, openViewing] = useState<string | undefined>(() => (inertia?.open?.view && inertia.open.id !== null ? inertia.open.id : undefined));
  const [importing, setImporting] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [aboveOpen, setAboveOpen] = useState(true);
  const [sortingCol, setSortingCol] = useState('');
  // With forms on pages of their own, a record has an address: #/posts/new, #/posts/1, #/posts/1/edit.
  const at = (id: string) => `${at$}/${encodeURIComponent(id)}`;
  // On an Inertia page a record opens at its own address: over the list, or as a page of its own.
  const visit = (to: string) => router.get(to + location.search, {}, effectiveForm === 'page' ? {} : { preserveState: true, preserveScroll: true, only: ['modal'] });
  const setEditing = (id: string | null | undefined) => inertia && id !== undefined ? visit(id === null ? `${at$}/create` : at(id) + '/edit') : openEditing(id);
  const setViewing = (id: string | undefined) => inertia && id !== undefined ? visit(at(id)) : openViewing(id);
  useEffect(() => {
    if (!inertia) return;
    const o = inertia.open;
    openEditing(o && !o.view ? o.id : undefined);
    openViewing(o && o.view && o.id !== null ? o.id : undefined);
  }, [inertia?.open?.id, inertia?.open?.view, inertia && !inertia.open]);
  // A record's address, such as #/posts/1 from the search, opens it in the dialog or drawer.
  useEffect(() => { if (open) (open.edit ? openEditing : openViewing)(open.id); }, [open?.id, open?.edit]);
  const back = () => { if (inertia) router.get(at$ + location.search, {}, { preserveState: true, preserveScroll: true, only: ['modal', 'table'] }); };
  const [selected, setSelected] = useState<string[]>([]);
  const seen = useRef(new Map<string, Row>()); // rows of every page shown so far, since a chosen one may be on another page
  useEffect(() => { for (const r of page?.data ?? []) seen.current.set(r.id, r); }, [page]);
  const [every, setEvery] = useState(false); // all records that the search and filters find, on every page
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useHidden(resource, storageId);
  const [group, setGroup] = useGroup(resource, storageId);
  const look = resource.table ?? {}, sizes = resource.perPages ?? [];
  const columns = resource.columns.filter((c) => !hidden.includes(c.key));
  const none = () => { setSelected([]); setEvery(false); };
  // Other records are shown, so what was chosen among the old ones no longer is.
  const narrow = (change: Partial<Query>) => { none(); setQuery((q) => ({ ...q, page: 1, ...change })); };
  useEffect(() => {
    const t = setTimeout(() => { if (query.search !== typed) narrow({ search: typed }); }, 250);
    return () => clearTimeout(t);
  }, [typed]);
  const limits = () => {
    const q = new URLSearchParams();
    if (query.search) q.set('search', query.search);
    if (query.tab) q.set('tab', query.tab);
    ask(q, query.filters);
    return q;
  };
  useEffect(() => {
    const stop = new AbortController();
    const q = limits();
    q.set('page', String(query.page));
    if (sizes.length > 1) q.set('perPage', String(query.perPage));
    if (query.sort) q.set('sort', query.sort);
    if (inertia) {
      // The page came with its rows; later the list's address is visited again, for the table only.
      if (firstVisit.current) { firstVisit.current = false; return; }
      // What the list starts with anyway stays out of its address: the first page, the first tab, the default size.
      if (query.page === 1) q.delete('page');
      if (query.tab === firstTab(resource)) q.delete('tab');
      if (query.perPage === (resource.perPage ?? 25)) q.delete('perPage');
      const search = q.toString();
      router.get(at$ + (search ? '?' + search : ''), {}, { preserveState: true, preserveScroll: true, replace: true, only: ['table', 'query'], onFinish: () => setSortingCol('') });
      return;
    }
    api<Page>(`${prefix}?${q}`, 'GET', undefined, stop.signal).then((p) => {
      setSortingCol('');
      if (p.page > p.lastPage && p.lastPage > 0) setQuery((x) => ({ ...x, page: p.lastPage }));
      else setPage(p);
    }).catch((e) => {
      if (!stop.signal.aborted) {
        setSortingCol('');
        complain(fail(e));
      }
    });
    return () => stop.abort();
  }, [query, version, prefix]);
  useEffect(() => {
    if (!look.poll) return;
    const t = setInterval(() => { if (!document.hidden) setVersion((v) => v + 1); }, look.poll * 1000);
    return () => clearInterval(t);
  }, [look.poll]);

  const sort = (key: string) => {
    setSortingCol(key);
    setQuery((q) => {
      const now = q.sort || resource.sort;
      return { ...q, page: 1, sort: now === key ? '-' + key : now === '-' + key && resource.sort !== now ? '' : key };
    });
  };
  const [run, asked] = useActions(resource, (id) => { setSelected((s) => s.filter((x) => x !== id)); setVersion((v) => v + 1); }, prefix, (id) => seen.current.get(id));
  const runBulk = async (name: string) => {
    const a = resource.bulk?.find((x) => x.name === name);
    const chosen = selected.flatMap((id) => seen.current.get(id) ?? []);
    if (!a || busy || (a.confirm && !(await sure(a.confirm, a.label, a.danger, affected(chosen))))) return;
    setBusy(true);
    try {
      const r = await api<{ message: string; skipped: number }>(`${prefix}/bulk/${a.name}?${every ? limits() : ''}`, 'POST', every ? { all: true } : { ids: selected });
      say(r.message + (r.skipped ? ' ' + t('table.bulkSkipped', { count: r.skipped }) : ''));
      none();
    } catch (e) {
      const why = e instanceof ApiError ? Object.values(e.errors).flat().join(' ') : '';
      complain(why || (e instanceof ApiError && e.status === 403 ? t('form.actionDenied') : fail(e)));
    }
    setBusy(false);
    setVersion((v) => v + 1);
  };
  const exportCsv = (ids?: string[]) => {
    const q = ids?.length ? new URLSearchParams({ ids: ids.join(',') }) : limits();
    if (!ids?.length && query.sort) q.set('sort', query.sort);
    const qs = q.toString();
    const a = document.createElement('a');
    a.href = `${base}${prefix}/export${qs ? '?' + qs : ''}`;
    a.download = `${resource.name}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  const handleReorder = async (ids: string[]) => {
    const prev = page;
    if (prev) {
      const byId = new Map(prev.data.map((r) => [r.id, r]));
      const reordered = ids.map((id) => byId.get(id)).filter((r): r is Row => !!r);
      setPage({ ...prev, data: reordered });
    }
    try {
      await api(`${prefix}/reorder`, 'POST', { ids });
      say(t('table.reorderSaved'));
      setVersion((v) => v + 1);
    } catch (e) {
      if (prev) setPage(prev);
      complain(fail(e));
    }
  };
  const handleCellEdit = async (rowId: string, columnKey: string, value: unknown) => {
    const prevRow = page?.data.find((r) => r.id === rowId);
    const prevValue = prevRow?.cells[columnKey];
    setPage((p) =>
      p
        ? {
            ...p,
            data: p.data.map((r) => (r.id === rowId ? { ...r, cells: { ...r.cells, [columnKey]: value } } : r)),
          }
        : p,
    );
    try {
      await api(`${prefix}/${encodeURIComponent(rowId)}/cell`, 'PATCH', { column: columnKey, value });
    } catch (e) {
      if (prevRow) {
        setPage((p) =>
          p
            ? {
                ...p,
                data: p.data.map((r) => (r.id === rowId ? { ...r, cells: { ...r.cells, [columnKey]: prevValue } } : r)),
              }
            : p,
        );
      }
      complain(fail(e));
      throw e;
    }
  };
  const free = (page?.data ?? []).filter((r) => r.can.bulk?.length);
  // Roles are chosen page by page: the question before a delete names each one that people have, so each must have been shown.
  const whole = !!page && page.lastPage > 1 && free.length > 0 && free.every((r) => selected.includes(r.id) && r.affects === undefined);
  const searchable = resource.columns.some((c) => c.searchable), first = page ? (page.page - 1) * query.perPage + 1 : 0;
  const go = (to: number) => setQuery((q) => ({ ...q, page: to }));
  const togglable = resource.columns.filter((c) => c.look?.toggleable);
  const activeGroupOption = group.key ? resource.groups?.find((g) => g.key === group.key) : undefined;
  const activeGroup = activeGroupOption ? { key: activeGroupOption.key, label: activeGroupOption.label, dir: group.dir, collapsible: activeGroupOption.collapsible } : null;
  const hasToolbarStartHook = useHasHook('table.toolbar.start');
  const hasToolbarEndHook = useHasHook('table.toolbar.end');
  const hasToolbar = searchable || togglable.length > 0 || (resource.filters ?? []).length > 0 || (resource.groups ?? []).length > 0 || !!look.reorderable || !!look.exportable || !!look.importable || hasToolbarStartHook || hasToolbarEndHook;
  const hasHeaderActions = !!(resource.headerActions?.length || resource.canCreate);
  const actionButtons = (
    <>
      {resource.headerActions?.map((a) => <Btn key={a.name} dataLk={'header-' + a.name} label={a.label} icon={a.icon} color={a.color} variant={a.variant} size={a.size} danger={a.danger} iconOnly={a.iconOnly} onClick={() => run(null, a.name)} />)}
      {resource.canCreate && <Btn dataLk="new" variant="solid" color="primary" size={embedded ? 'sm' : undefined} icon="plus" label={t('table.new')} onClick={() => setEditing(null)} />}
    </>
  );
  return (
    <>
      {!embedded ? (
        <PageHeader title={resource.label} actions={actionButtons} breadcrumb={inertia?.home ? <Breadcrumb items={[inertia.home, { label: resource.label, current: true }]} /> : undefined} />
      ) : (!hideTitle || hasHeaderActions) ? (
        <div
          data-lk="relation-header"
          className={flat ? 'flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3' : 'mb-3 flex flex-wrap items-center justify-between gap-3'}
        >
          {!hideTitle && (
            <h2 data-lk="relation-title" className="inline-flex items-center gap-2 text-base font-semibold">
              {icon && <Icon name={icon} className="muted size-4.5 shrink-0" />}
              <span>{title ?? resource.label}</span>
            </h2>
          )}
          {hasHeaderActions && (
            <div data-lk="relation-actions" className="ms-auto flex flex-wrap items-center gap-2">
              {actionButtons}
            </div>
          )}
        </div>
      ) : null}
      {resource.tabs && resource.tabs.length > 0 && (
        <div className={flat ? 'px-4 pt-3 mb-3' : 'mb-3'}>
          <TableTabs tabs={resource.tabs} active={query.tab} counts={page?.tabCounts} onChange={(tab) => narrow({ tab })} />
        </div>
      )}
      <RenderHook name="table.before" className="mb-3 flex flex-col gap-3" />
      <div data-lk="table-card" className={flat ? 'overflow-hidden' : 'surface overflow-hidden border shadow-sm'} aria-busy={!page || !!sortingCol}>
      {hasToolbar && <div data-lk="table-toolbar" className="flex flex-wrap items-center justify-end gap-1 border-b px-4 py-3 sm:gap-2">
        <RenderHook name="table.toolbar.start" className="me-auto inline-flex flex-wrap items-center gap-1.5" />
        {searchable && <div className="relative mr-auto w-full sm:mr-0 sm:max-w-72"><Icon name="search" className="muted pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2" /><input type="search" data-lk="search" aria-label={t('search.label')} placeholder={t('search.label')} className="input pl-10 text-sm" value={typed} onChange={(e) => setTyped(e.target.value)} /></div>}
        {(resource.groups ?? []).length > 0 && <GroupControls groups={resource.groups!} value={group} onChange={setGroup} />}
        <Filters resource={resource} baseUrl={prefix} words={look.textButtons} defer={look.deferFilters} layout={look.filtersLayout} aboveOpen={aboveOpen} onToggleAbove={() => setAboveOpen((o) => !o)} chosen={query.filters} onChange={(filters) => narrow({ filters })} />
        {togglable.length > 0 && <Menu name="columns" title={look.textButtons ? undefined : t('table.columns')} width={260} button={look.textButtons ? 'btn flex items-center gap-2' : 'tool'} label={look.textButtons ? <><Icon name="columns" className="size-4" />{t('table.columns')}</> : <Icon name="columns" />}><fieldset className="space-y-3"><legend className="mb-3 font-semibold">{t('table.columns')}</legend>{togglable.map((c) => <label key={c.key} className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="check" checked={!hidden.includes(c.key)}
          onChange={(e) => setHidden(e.target.checked ? hidden.filter((k) => k !== c.key) : [...hidden, c.key])} />{c.label}</label>)}</fieldset></Menu>}
        {look.reorderable && (
          <Btn
            dataLk="reorder"
            icon="grip"
            variant={reordering ? 'solid' : undefined}
            color={reordering ? 'primary' : undefined}
            label={reordering ? t('table.reorderDone') : t('table.reorder')}
            iconOnly={!look.textButtons && !reordering}
            ariaLabel={reordering ? t('table.reorderDone') : t('table.reorder')}
            onClick={() => setReordering((r) => !r)}
          />
        )}
        {look.exportable && (
          <Btn
            dataLk="export"
            icon="download"
            label={t('table.exportCsv')}
            iconOnly={!look.textButtons}
            ariaLabel={t('table.exportCsv')}
            onClick={() => exportCsv()}
          />
        )}
        {look.importable && (
          <Btn
            dataLk="import"
            icon="upload"
            label={t('table.importCsv')}
            iconOnly={!look.textButtons}
            ariaLabel={t('table.importCsv')}
            onClick={() => setImporting(true)}
          />
        )}
        <RenderHook name="table.toolbar.end" />
      </div>}
      {look.filtersLayout === 'above' && aboveOpen && (
        <FiltersAbove resource={resource} baseUrl={prefix} chosen={query.filters} defer={look.deferFilters} onChange={(filters) => narrow({ filters })} />
      )}
      <Chips resource={resource} baseUrl={prefix} chosen={query.filters} onChange={(filters) => narrow({ filters })} />
      {selected.length > 0 && <div data-lk="bulk" role="region" aria-label={t('table.chosenRegion')} className="bulk flex flex-wrap items-center gap-3 border-b px-4 py-2.5 text-sm">
        <span role="status" className="font-medium">{every ? t('table.selectedAll', { total: page?.total ?? '' }) : t('table.selected', { count: selected.length })}</span>
        {whole && !every && page.total > selected.length && <button data-lk="select-all" className="underline" onClick={() => setEvery(true)}>{t('table.selectAll', { total: page.total })}</button>}
        <button data-lk="select-none" className="mr-auto underline" onClick={none}>{t('table.clear')}</button>
        {look.exportable && (
          <Btn dataLk="bulk-export" icon="download" label={t('table.exportCsv')} onClick={() => exportCsv(every ? undefined : selected)} />
        )}
        {resource.bulk?.map((a) => <Btn key={a.name} dataLk={'bulk-' + a.name} disabled={busy} label={a.label} icon={a.icon} color={a.color} variant={a.variant} size={a.size} danger={a.danger} iconOnly={a.iconOnly} onClick={() => runBulk(a.name)} />)}
      </div>}
      <ResourceContext value={resource}><PrefixContext value={prefix}><CellEditContext value={handleCellEdit}><Slot part="table" own={Rows} props={{ resource: resource.name,
        columns: columns.map(({ key, label, type, sortable, look, summaries }) => ({ key, label, type, sortable, align: look?.align, noWrap: look?.noWrap, look, summaries })), rows: page?.data ?? [], loading: !page, actions: resource.actions,
        sort: query.sort || (resource.sort ?? ''), onSort: sort, onEdit: setEditing, onView: resource.view ? setViewing : undefined, onAction: run, Cell: TableCell,
        selected, onSelect: (ids) => { setEvery(false); setSelected(ids); }, empty: { heading: look.empty ?? t('table.empty'), description: look.emptyDescription ?? '' }, striped: !!look.striped, iconActions: !!look.iconActions, viewButton: look.viewButton, editButton: look.editButton,
        pages: embedded ? undefined : resource.pages?.map((p) => ({ name: p.name ?? '', label: p.label, icon: p.icon })), onPage: embedded ? undefined : (id, p) => router.visit(`${at$}/${encodeURIComponent(id)}/${p}`),
        summaries: page?.summaries, sortingColumn: sortingCol, group: activeGroup, reordering, onReorder: (ids) => void handleReorder(ids) }} /></CellEditContext></PrefixContext></ResourceContext>
      {page && page.total > 0 && <Slot part="pagination" own={DefaultPagination} props={{ page: page.page, lastPage: page.lastPage, perPage: query.perPage, perPages: sizes, total: page.total, from: first, to: first + page.data.length - 1, onPage: go, onPerPage: (perPage) => setQuery((q) => ({ ...q, page: 1, perPage })) }} />}
      </div>
      <RenderHook name="table.after" className="mt-3 flex flex-col gap-3" />
      {editing !== undefined && <Form key={'edit' + editing} resource={resource} baseUrl={prefix} layout={effectiveForm} id={editing} record={inertia?.open?.id === editing ? inertia.open.record as never : undefined} saved={() => setVersion((v) => v + 1)} close={(saved) => {
        setEditing(undefined);
        back();
        // On an Inertia page going back to the list already brings its rows again.
        if (saved) { say(t('form.saved')); if (!inertia) setVersion((v) => v + 1); }
      }} />}
      {asked}
      {viewing !== undefined && <Form key={'view' + viewing} view resource={resource} baseUrl={prefix} layout={effectiveForm} id={viewing} record={inertia?.open?.id === viewing ? inertia.open.record as never : undefined} close={() => { setViewing(undefined); back(); }} edit={() => { setViewing(undefined); setEditing(viewing); }} />}
      {importing && look.importable && (
        <ImportModal
          resource={resource}
          baseUrl={prefix}
          config={look.importable}
          onClose={() => setImporting(false)}
          onImported={() => setVersion((v) => v + 1)}
        />
      )}
    </>
  );
}

