import { createContext, useContext, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { listSearch, type IndexProps } from '@larakit/core';
import {
  LayoutPart, type ActionButtonProps, type BreadcrumbProps, type EmptyProps, type FiltersProps, type HeaderProps,
  type PaginationProps, type PartOwn, type TableProps,
} from './components';
import { kitFor, useLarakit } from './context';
import { PanelLayout } from './Layout';
import { Button } from './ui';
import type { Layout, Resource } from './kit/api';
import { Form } from './kit/form';
import { say } from './kit/notice';
import { Table as KitTable, useActions } from './kit/table';

/**
 * The list of a screen, with everything the panel's list does: search, tabs, filters, sorting, pages, groups,
 * summaries, columns to hide, bulk and header actions, inline edits, import, export and reordering. A record
 * opens at its own address: over the list as a dialog or a drawer, or as a page of its own when the panel's
 * forms are pages.
 */
export function ResourceIndex(props: IndexProps & { path: string }) {
  const kit = useMemo(() => kitFor(props.larakit, props.path), [props.larakit, props.path]);
  return (
    <PanelLayout kit={kit} current={props.screen.name} title={props.screen.label}>
      <Head title={props.screen.label} />
      <EmptyContext value={props.screen.table?.empty ?? null}>
        <Records {...props} />
      </EmptyContext>
    </PanelLayout>
  );
}

function Records({ screen, table, query, modal }: IndexProps) {
  const { panel } = useLarakit();
  const resource = screen as unknown as Resource;
  const form = (panel.layout?.form ?? 'dialog') as Layout['form'];
  const open = modal ? { id: modal.mode === 'create' ? null : modal.record.id, view: modal.mode === 'view', record: modal.mode === 'create' ? undefined : modal.record } : null;
  const home = panel.menu.find((m) => m.name === 'dashboard');
  const search = listSearch(query).slice(1);
  if (form === 'page' && open) return <RecordPage key={(open.id ?? '') + (open.view ? ':view' : '')} resource={resource} id={open.id} view={open.view} search={search} record={open.record} />;
  return <KitTable resource={resource} form={form} inertia={{ page: table as never, query: search, open, home: { label: home?.label ?? panel.name, href: home?.href ?? undefined } }} />;
}

/** A record's form or view as a page of its own: `/create`, `/{id}` or `/{id}/edit` when the panel's forms are pages. */
function RecordPage({ resource, id, view, search, record }: { resource: Resource; id: string | null; view: boolean; search: string; record?: unknown }) {
  const { path, t } = useLarakit();
  const base = `${path}/${resource.name}`, back = base + (search ? '?' + search : '');
  const at = id === null ? '' : `${base}/${encodeURIComponent(id)}`;
  // After an action the page shows what it changed; a deleted record is gone, so its list is shown.
  const [run, asked] = useActions(resource, (_, name) => (name === 'delete' ? router.visit(back) : router.reload()));
  return <>
    <Form resource={resource} layout="page" id={id} view={view} record={record as never} saved={id === null ? () => {} : undefined}
      edit={id === null ? undefined : () => router.visit(at + '/edit')}
      show={id === null || !resource.view ? undefined : () => router.visit(at)}
      run={id === null ? undefined : (name) => void run(id, name)}
      close={(saved, made) => {
        if (!saved) return router.visit(back);
        say(id === null ? t('table.created', 'Created.') : t('form.saved', 'Saved.'));
        // A new record opens for editing, as its own page. An edited one stays, with what was saved.
        if (id === null) router.visit(made ? `${base}/${encodeURIComponent(made)}/edit` : back);
        else router.reload();
      }} />
    {asked}
  </>;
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

