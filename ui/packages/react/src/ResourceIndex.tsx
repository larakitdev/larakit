import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { changed, formBody, listSearch, nextSort, starting, type Action, type Field, type IndexProps, type ListQuery, type Modal, type Row, type Screen } from '@larakit/core';
import { Cell } from './Cell';
import {
  LayoutPart, Part, type ActionButtonProps, type BreadcrumbProps, type EmptyProps, type FiltersProps, type HeaderProps,
  type PaginationProps, type PartOwn, type TableProps,
} from './components';
import { kitFor, useLarakit } from './context';
import { Select } from './Field';
import { Form } from './Form';
import { PanelLayout } from './Layout';
import { Button, Dialog, Loading, Tabs } from './ui';

// Inertia's form wants values it can send, which a screen's fields only know when it runs.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Values = Record<string, any>;

/** Keeps the list and its scroll, and changes only what the server sends again. */
const stay = { preserveState: true, preserveScroll: true } as const;

/** The list of a screen: search, tabs, filters, sorting and pages, with its form as a modal over it. */
export function ResourceIndex(props: IndexProps & { path: string }) {
  const kit = useMemo(() => kitFor(props.larakit, props.path), [props.larakit, props.path]);
  return (
    <PanelLayout kit={kit} current={props.screen.name} title={props.screen.label}>
      <Head title={props.screen.label} />
      <EmptyContext value={props.screen.table?.empty ?? null}>
        <List {...props} />
      </EmptyContext>
    </PanelLayout>
  );
}

function List({ screen, table, query, modal }: IndexProps) {
  const { panel, path, t } = useLarakit();
  const base = `${path}/${screen.name}`;
  const search = listSearch(query);
  const go = (change: Partial<ListQuery>) => router.get(base + listSearch(changed(query, change)), {}, { ...stay, replace: true, only: ['table', 'query'] });
  const open = (to: string) => router.get(to + search, {}, { ...stay, only: ['modal'] });
  const [acting, setActing] = useState<{ action: Action; row: Row } | null>(null);
  const loading = useTableLoading();
  const columns = screen.columns.filter((c) => !c.look?.hidden);
  const perPage = Number(query.perPage ?? screen.perPage ?? 25);
  const actions = (row: Row) => screen.actions.filter((a) => row.can.actions.includes(a.name));
  const run = (action: Action, row: Row) => {
    if (action.form?.length || action.confirm) setActing({ action, row });
    else router.post(`${base}/${row.id}/actions/${action.name}${search}`, {}, stay);
  };
  const home = panel.menu.find((m) => m.name === 'dashboard');
  const tabs = screen.tabs ?? [];
  const filters = screen.filters ?? [];
  const Actions = useMemo(() => function RowActions({ row }: { row: Row }) {
    return (
      <div className="inline-flex gap-1">
        {row.can.update && screen.form && <Button onClick={() => open(`${base}/${row.id}/edit`)}>{t('table.edit', 'Edit')}</Button>}
        {actions(row).map((a) => (
          <Part key={a.name} name={a.component} data={a.props} partKey={a.partKey ?? a.name} props={{ action: a, row, run: () => run(a, row) }} Default={ActionButton} />
        ))}
      </div>
    );
  // The buttons follow the screen and the address; a new function each render would draw every row again.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, base, search]);
  const Filter = useMemo(() => function OneFilter({ filter: f }: { filter: Field }) {
    return <FilterInput field={f} url={`${path}/api/${screen.name}/filters/${f.key}`} value={query.filters[f.key]} set={(v) => go({ filters: { [f.key]: v } })} />;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, path, search]);

  return (
    <div data-lk="list" className="space-y-4">
      <LayoutPart part="breadcrumb" Default={Breadcrumb} props={{ items: [{ label: home?.label ?? panel.name, href: home?.href }, { label: screen.label }] }} />
      <LayoutPart part="header" Default={PageHeader} props={{
        title: screen.label,
        actions: screen.canCreate && screen.form ? <Button tone="primary" onClick={() => open(base + '/create')}>{t('table.new', 'New')}</Button> : null,
      }} />

      {tabs.length > 0 && (
        <LayoutPart part="tabs" Default={Tabs} props={{
          tabs: tabs.map((tab) => ({ name: tab.name, label: tab.label, color: tab.color, badge: table.tabCounts?.[tab.name] })),
          active: query.tab ?? tabs[0].name,
          select: (name: string) => go({ tab: name === tabs[0].name ? undefined : name }),
        }} />
      )}

      <div className="flex flex-wrap items-end gap-3">
        <SearchBox value={query.search ?? ''} onSearch={(s) => go({ search: s })} placeholder={t('search.label', 'Search')} />
        {filters.length > 0 && (
          <LayoutPart part="filters" Default={Filters} props={{ filters, values: query.filters, set: (key: string, v: string | string[]) => go({ filters: { [key]: v } }), Filter }} />
        )}
      </div>

      <div className="relative">
        <LayoutPart part="table" Default={Table} props={{ columns, rows: table.data, sort: query.sort, sortBy: (key: string) => go({ sort: nextSort(query.sort, key) }), Cell, Actions }} />
        {loading && <LayoutPart part="loading" Default={Loading} props={{ kind: 'table' }} />}
      </div>

      <LayoutPart part="pagination" Default={Pages} props={{
        page: table.page, lastPage: table.lastPage, total: table.total,
        from: table.total ? (table.page - 1) * perPage + 1 : 0, to: (table.page - 1) * perPage + table.data.length,
        go: (page: number) => go({ page: String(page) }),
      }} />

      {modal && <RecordModal key={modal.mode === 'edit' ? modal.record.id + modal.record.version : 'create'} screen={screen} modal={modal} base={base} search={search} close={() => open(base)} />}
      {acting && <ActionDialog action={acting.action} row={acting.row} url={`${base}/${acting.row.id}/actions/${acting.action.name}${search}`} close={() => setActing(null)} />}
    </div>
  );
}

/** Whether the table is being reloaded: a search, a sort, a filter or another page. */
function useTableLoading(): boolean {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const off = [
      router.on('start', (e) => { if (e.detail.visit.only.includes('table')) setLoading(true); }),
      router.on('finish', () => setLoading(false)),
    ];
    return () => off.forEach((stop) => stop());
  }, []);
  return loading;
}

/** Larakit's table: the columns' headings, sortable ones as buttons, and a row for each record. */
export function Table({ columns, rows, sort, sortBy, Cell: CellHere, Actions }: PartOwn<TableProps>) {
  return (
    <div data-lk="table" className="overflow-x-auto rounded-(--lk-radius) bg-(--lk-surface) ring-1 ring-(--lk-border)">
      <table className="min-w-full divide-y divide-(--lk-border) text-sm">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={'px-4 py-2.5 text-left font-medium text-(--lk-muted) ' + (c.look?.align === 'end' ? 'text-right' : '')}
                aria-sort={sort === c.key ? 'ascending' : sort === '-' + c.key ? 'descending' : undefined}>
                {c.sortable ? (
                  <button type="button" className="inline-flex items-center gap-1 hover:text-(--lk-text)" onClick={() => sortBy(c.key)}>
                    {c.label}<span aria-hidden>{sort === c.key ? '▲' : sort === '-' + c.key ? '▼' : '↕'}</span>
                  </button>
                ) : c.label}
              </th>
            ))}
            <th className="w-0" />
          </tr>
        </thead>
        <tbody className="divide-y divide-(--lk-border)">
          {rows.length === 0 && (
            <tr><td colSpan={columns.length + 1} className="px-4 py-10 text-center text-(--lk-muted)">
              <EmptyTable />
            </td></tr>
          )}
          {rows.map((row) => (
            <tr key={row.id} data-id={row.id} className="hover:bg-black/2 dark:hover:bg-white/2">
              {columns.map((c) => (
                <td key={c.key} data-key={c.partKey ?? c.key} className={'px-4 py-2.5 align-top ' + (c.look?.align === 'end' ? 'text-right ' : '') + (c.look?.noWrap ? 'whitespace-nowrap' : '')}>
                  <CellHere column={c} row={row} />
                </td>
              ))}
              <td className="px-4 py-2 text-right whitespace-nowrap"><Actions row={row} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** What a table without rows shows: `part("empty", ...)` can draw it. */
function EmptyTable() {
  const { t } = useLarakit();
  const text = useContext(EmptyContext) ?? t('table.empty', 'Nothing here yet.');
  return <LayoutPart part="empty" Default={EmptyText} props={{ text }} />;
}

/** The screen's own text for a table without rows, for whichever component draws the table. */
const EmptyContext = createContext<string | null>(null);

/** Larakit's breadcrumb: links to where the page is, then the page. */
export function Breadcrumb({ items }: PartOwn<BreadcrumbProps>) {
  return (
    <nav data-lk="breadcrumb" aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-(--lk-muted)">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className="flex items-center gap-1.5">
              {item.href && !last ? <Link href={item.href} className="hover:text-(--lk-text)">{item.label}</Link>
                : <span aria-current={last ? 'page' : undefined}>{item.label}</span>}
              {!last && <span aria-hidden>/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Larakit's filters: each one's input, side by side. */
export function Filters({ filters, Filter }: PartOwn<FiltersProps>) {
  return <div data-lk="filters" className="flex flex-wrap items-end gap-3">{filters.map((f) => <Filter key={f.key} filter={f} />)}</div>;
}


/** Larakit's button of a row action. */
export function ActionButton({ action, run, partKey }: Pick<ActionButtonProps, 'action' | 'run'> & { partKey?: string }) {
  return <Button data-key={partKey} tone={action.danger ? 'danger' : 'plain'} onClick={run}>{action.label}</Button>;
}

/** Larakit's heading of a screen, with its buttons. */
export function PageHeader({ title, actions }: PartOwn<HeaderProps>) {
  return (
    <header data-lk="header" className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-semibold">{title}</h1>
      {actions}
    </header>
  );
}

/** Larakit's text for a table without rows. */
export function EmptyText({ text }: PartOwn<EmptyProps>) {
  return <span data-lk="empty">{text}</span>;
}

/** Larakit's pages under a table. */
export function Pages({ page, lastPage, total, from, to, go }: PartOwn<PaginationProps>) {
  const { t } = useLarakit();
  return (
    <footer data-lk="pagination" className="flex items-center justify-between text-sm text-(--lk-muted)">
      <span>{t('table.showing', 'Showing {from} to {to} of {total}', { from, to, total })}</span>
      <div className="flex items-center gap-2">
        <Button aria-label={t('table.prevPage', 'Previous page')} disabled={page <= 1} onClick={() => go(page - 1)}>‹</Button>
        <span>{page} / {Math.max(lastPage, 1)}</span>
        <Button aria-label={t('table.nextPage', 'Next page')} disabled={page >= lastPage} onClick={() => go(page + 1)}>›</Button>
      </div>
    </footer>
  );
}

function SearchBox({ value, onSearch, placeholder }: { value: string; onSearch: (s: string) => void; placeholder: string }) {
  const [typed, setTyped] = useState(value);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => typed !== value && onSearch(typed), 300);
    return () => clearTimeout(t);
  }, [typed]);
  return <input type="search" aria-label={placeholder} placeholder={placeholder} value={typed} onChange={(e) => setTyped(e.target.value)}
    className="w-64 rounded-(--lk-radius) border-0 bg-(--lk-surface) px-3 py-1.5 text-sm ring-1 ring-inset ring-(--lk-border) focus:ring-2 focus:ring-(--lk-primary)" />;
}

const control = 'rounded-(--lk-radius) border-0 bg-(--lk-surface) px-2 py-1.5 text-sm ring-1 ring-inset ring-(--lk-border)';

/** A filter of the list. Its value goes in the address, as the JSON endpoint reads it. */
function FilterInput({ field: f, url, value, set }: { field: Screen['fields'][number]; url: string; value: string | string[] | undefined; set: (v: string | string[]) => void }) {
  const values = value === undefined ? [] : Array.isArray(value) ? value : [value];
  return (
    <label data-lk="filter" data-key={f.key} className="flex flex-col gap-1 text-xs text-(--lk-muted)">
      {f.label}
      {f.type === 'dates' ? (
        <span className="flex gap-1">
          <input type="date" aria-label={f.label + ' from'} value={values[0] ?? ''} onChange={(e) => set([e.target.value, values[1] ?? ''])} className={control} />
          <input type="date" aria-label={f.label + ' until'} value={values[1] ?? ''} onChange={(e) => set([values[0] ?? '', e.target.value])} className={control} />
        </span>
      ) : f.type === 'toggle' ? (
        <input type="checkbox" checked={values[0] === 'on'} onChange={(e) => set(e.target.checked ? 'on' : '')} />
      ) : f.options?.length ? (
        <select value={values[0] ?? ''} onChange={(e) => set(e.target.value)} className={control}>
          <option value="">—</option>
          {f.options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
        </select>
      ) : f.select?.remote ? (
        // The choices come from the screen's filter endpoint, as many as the search asks for.
        <Select id={'filter-' + f.key} field={{ ...f, select: { ...f.select, multiple: false } }} url={url} value={values[0] ?? ''} set={(v) => set(String(v ?? ''))} aria-invalid={false} />
      ) : null}
    </label>
  );
}

/** The form of a record, as a modal at its own address: /admin/orders/create, /admin/orders/7/edit. */
function RecordModal({ screen, modal, base, search, close }: { screen: Screen; modal: Modal; base: string; search: string; close: () => void }) {
  const { path, t } = useLarakit();
  const mode = modal.mode === 'create' ? ('create' as const) : ('edit' as const);
  const form = useForm<Values>(modal.mode !== 'create' ? { ...starting(screen.fields), ...modal.record.values } : starting(screen.fields));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    form.transform((data) => formBody(screen.fields, mode, data));
    if (modal.mode === 'create') form.post(base + search, stay);
    else form.put(`${base}/${modal.record.id}${search}`, { ...stay, headers: { 'X-Larakit-Version': modal.record.version } });
  };
  const title = mode === 'create' ? t('form.createItem', 'Create {label}', { label: screen.label }) : t('form.edit', 'Edit');
  return (
    <Dialog title={title} width={screen.form?.width ?? '2xl'} onClose={close}
      footer={<>
        <Button onClick={close}>{t('form.cancel', 'Cancel')}</Button>
        <Button tone="primary" type="submit" form="lk-record" disabled={form.processing}>{t('form.save', 'Save')}</Button>
      </>}>
      <form id="lk-record" onSubmit={submit} noValidate>
        <Form fields={screen.fields} items={screen.form?.items} columns={screen.form?.columns} mode={mode} values={form.data}
          set={(key, value) => form.setData(key, value)} errors={form.errors as Record<string, string>} api={`${path}/api/${screen.name}`}
          record={modal.mode !== 'create' ? modal.record.id : undefined} />
      </form>
    </Dialog>
  );
}

/** An action that asks first: its fields, or only whether to go on. */
function ActionDialog({ action, row, url, close }: { action: Action; row: Row; url: string; close: () => void }) {
  const { t } = useLarakit();
  const fields = action.form ?? [];
  const form = useForm<Values>(starting(fields));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    form.transform((data) => formBody(fields, 'create', data));
    form.post(url, { ...stay, onSuccess: close });
  };
  return (
    <Dialog title={action.label} width="lg" onClose={close}
      footer={<>
        <Button onClick={close}>{action.cancelLabel || t('form.cancel', 'Cancel')}</Button>
        <Button tone={action.danger ? 'danger' : 'primary'} type="submit" form="lk-action" disabled={form.processing}>{action.submitLabel || action.label}</Button>
      </>}>
      <form id="lk-action" onSubmit={submit} noValidate data-row={row.id}>
        {action.confirm && <p className="mb-3 text-sm">{action.confirm}</p>}
        {fields.length > 0 && <Form fields={fields} mode="create" values={form.data} set={(key, value) => form.setData(key, value)} errors={form.errors as Record<string, string>} />}
      </form>
    </Dialog>
  );
}
