import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { changed, formBody, listSearch, nextSort, starting, type Action, type IndexProps, type ListQuery, type Modal, type Row, type Screen } from '@larakit/core';
import { Cell } from './Cell';
import { LayoutPart, Part, type ActionButtonProps, type EmptyProps, type HeaderProps, type PaginationProps } from './components';
import { kitFor, useLarakit } from './context';
import { Select } from './Field';
import { Form } from './Form';
import { PanelLayout } from './Layout';
import { Badge, Button, Dialog } from './ui';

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
      <List {...props} />
    </PanelLayout>
  );
}

function List({ screen, table, query, modal }: IndexProps) {
  const { path, t } = useLarakit();
  const base = `${path}/${screen.name}`;
  const search = listSearch(query);
  const go = (change: Partial<ListQuery>) => router.get(base + listSearch(changed(query, change)), {}, { ...stay, replace: true, only: ['table', 'query'] });
  const open = (to: string) => router.get(to + search, {}, { ...stay, only: ['modal'] });
  const [acting, setActing] = useState<{ action: Action; row: Row } | null>(null);
  const columns = screen.columns.filter((c) => !c.look?.hidden);
  const perPage = Number(query.perPage ?? screen.perPage ?? 25);
  const actions = (row: Row) => screen.actions.filter((a) => row.can.actions.includes(a.name));
  const run = (action: Action, row: Row) => {
    if (action.form?.length || action.confirm) setActing({ action, row });
    else router.post(`${base}/${row.id}/actions/${action.name}${search}`, {}, stay);
  };

  return (
    <div data-lk="table" className="space-y-4">
      <LayoutPart part="header" Default={PageHeader} props={{
        title: screen.label,
        actions: screen.canCreate && screen.form ? <Button tone="primary" onClick={() => open(base + '/create')}>{t('table.new', 'New')}</Button> : null,
      }} />

      {screen.tabs && screen.tabs.length > 0 && (
        <div role="tablist" className="flex flex-wrap gap-1 border-b border-(--lk-border)">
          {screen.tabs.map((tab, i) => {
            const on = (query.tab ?? screen.tabs![0].name) === tab.name || (!query.tab && i === 0);
            return (
              <button key={tab.name} role="tab" aria-selected={on} onClick={() => go({ tab: i === 0 ? undefined : tab.name })}
                className={'-mb-px border-b-2 px-3 py-2 text-sm ' + (on ? 'border-(--lk-primary) font-medium' : 'border-transparent text-(--lk-muted)')}>
                {tab.label} {table.tabCounts?.[tab.name] !== undefined && <Badge color={tab.color}>{table.tabCounts[tab.name]}</Badge>}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <SearchBox value={query.search ?? ''} onSearch={(s) => go({ search: s })} placeholder={t('search.label', 'Search')} />
        {(screen.filters ?? []).map((f) => <Filter key={f.key} field={f} url={`${path}/api/${screen.name}/filters/${f.key}`} value={query.filters[f.key]} set={(v) => go({ filters: { [f.key]: v } })} />)}
      </div>

      <div className="overflow-x-auto rounded-(--lk-radius) bg-(--lk-surface) ring-1 ring-(--lk-border)">
        <table className="min-w-full divide-y divide-(--lk-border) text-sm">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={'px-4 py-2.5 text-left font-medium text-(--lk-muted) ' + (c.look?.align === 'end' ? 'text-right' : '')}
                  aria-sort={query.sort === c.key ? 'ascending' : query.sort === '-' + c.key ? 'descending' : undefined}>
                  {c.sortable ? (
                    <button type="button" className="inline-flex items-center gap-1 hover:text-(--lk-text)" onClick={() => go({ sort: nextSort(query.sort, c.key) })}>
                      {c.label}<span aria-hidden>{query.sort === c.key ? '▲' : query.sort === '-' + c.key ? '▼' : '↕'}</span>
                    </button>
                  ) : c.label}
                </th>
              ))}
              <th className="w-0" />
            </tr>
          </thead>
          <tbody className="divide-y divide-(--lk-border)">
            {table.data.length === 0 && (
              <tr><td colSpan={columns.length + 1} className="px-4 py-10 text-center text-(--lk-muted)">
                <LayoutPart part="empty" Default={EmptyText} props={{ text: screen.table?.empty ?? t('table.empty', 'Nothing here yet.') }} />
              </td></tr>
            )}
            {table.data.map((row) => (
              <tr key={row.id} data-id={row.id} className="hover:bg-black/2 dark:hover:bg-white/2">
                {columns.map((c) => (
                  <td key={c.key} data-key={c.partKey ?? c.key} className={'px-4 py-2.5 align-top ' + (c.look?.align === 'end' ? 'text-right ' : '') + (c.look?.noWrap ? 'whitespace-nowrap' : '')}>
                    <Cell column={c} row={row} />
                  </td>
                ))}
                <td className="px-4 py-2 text-right whitespace-nowrap">
                  <div className="inline-flex gap-1">
                    {row.can.update && screen.form && <Button onClick={() => open(`${base}/${row.id}/edit`)}>{t('table.edit', 'Edit')}</Button>}
                    {actions(row).map((a) => (
                      <Part key={a.name} name={a.component} data={a.props} partKey={a.partKey ?? a.name} props={{ action: a, row, run: () => run(a, row) }} Default={ActionButton} />
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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

/** Larakit's button of a row action. */
export function ActionButton({ action, run, partKey }: Pick<ActionButtonProps, 'action' | 'run'> & { partKey?: string }) {
  return <Button data-key={partKey} tone={action.danger ? 'danger' : 'plain'} onClick={run}>{action.label}</Button>;
}

/** Larakit's heading of a screen, with its buttons. */
export function PageHeader({ title, actions }: Pick<HeaderProps, 'title' | 'actions'>) {
  return (
    <header data-lk="header" className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-semibold">{title}</h1>
      {actions}
    </header>
  );
}

/** Larakit's text for a table without rows. */
export function EmptyText({ text }: Pick<EmptyProps, 'text'>) {
  return <span data-lk="empty">{text}</span>;
}

/** Larakit's pages under a table. */
export function Pages({ page, lastPage, total, from, to, go }: Omit<PaginationProps, 'data' | 'partKey' | 'Default'>) {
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
function Filter({ field: f, url, value, set }: { field: Screen['fields'][number]; url: string; value: string | string[] | undefined; set: (v: string | string[]) => void }) {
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
  const mode = modal.mode;
  const form = useForm<Values>(mode === 'edit' ? { ...starting(screen.fields), ...modal.record.values } : starting(screen.fields));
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
          record={modal.mode === 'edit' ? modal.record.id : undefined} />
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
