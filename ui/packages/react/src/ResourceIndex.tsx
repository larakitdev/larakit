import { Suspense, createContext, useCallback, useContext, useMemo, type ComponentType, type ReactNode } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { listSearch, type FormRecord, type IndexProps } from '@larakit/core';
import {
  LayoutPart, Missing, component as appComponent, type ActionButtonProps, type BreadcrumbProps, type EmptyProps, type FiltersProps, type HeaderProps,
  type PaginationProps, type PartOwn, type TableProps,
} from './components';
import { kitFor, useLarakit } from './context';
import { PanelLayout } from './Layout';
import { Button } from './ui';
import type { Layout, Resource } from './kit/api';
import { Form } from './kit/form';
import { say } from './kit/notice';
import { Table as KitTable, useActions } from './kit/table';
import { Guard } from './plugins';

/** A resource's own pages, which the server's PageComponent / `.page_component(...)` can give to the application. */
export type ResourcePageName = 'list' | 'create' | 'edit' | 'view';

/**
 * What the application's component for one of a resource's own pages gets: everything Larakit's page gets, and
 * Default, Larakit's own page, to draw where it likes. Saving, validation errors, permissions and tenancy stay with
 * Larakit's routes, so Default's form saves as it always does.
 *
 * ```tsx
 * export default function Edit({ record, data, Default, run }: ResourcePageProps<FormRecord, { words: number }>) {
 *   return <><p>Order {record?.id}, {data.words} words</p><Default /><button onClick={() => run('ship', record?.id)}>Ship</button></>;
 * }
 * ```
 */
export type ResourcePageProps<R = FormRecord, T = Record<string, unknown>> = {
  /** Which page this is. */
  page: ResourcePageName;
  /** The resource's definition: its columns, fields, actions and the rest. */
  screen: IndexProps['screen'];
  /** The list's rows, page and totals, as the list came with them. */
  table: IndexProps['table'];
  /** The list's search, sort, filters and page. */
  query: IndexProps['query'];
  /** The record's id on edit and view; null on list and create. */
  id: string | null;
  /** The record on edit and view, with its values, version and what the visitor may do. */
  record?: R;
  /**
   * What the page's loader answered, `Load` (Go) or `load` (Rust) on the page, `{}` when it has none. It comes with
   * the page, so the server draws it too.
   */
  data: T;
  /** Inertia's field errors after a save that failed. */
  errors: IndexProps['errors'];
  /** Where the panel lives, such as /admin. */
  path: string;
  /** An address of the resource: href() is its list, href('/7/edit') a record's form. */
  href: (to?: string) => string;
  /** Larakit's own page: the list with its table, or the record's form or view with its heading. */
  Default: ComponentType;
  /**
   * Runs one of the resource's actions: a record's when id is given, a header action otherwise. It asks first and
   * fills its form when the action says so, shows its message and loads the page again.
   */
  run: (action: string, id?: string | null) => Promise<void>;
  /** Loads the page's props again, data with them. */
  reload: () => void;
};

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

function Records(props: IndexProps) {
  const { screen, table, query, modal } = props;
  const { panel, path } = useLarakit();
  const resource = screen as unknown as Resource;
  const form = (panel.layout?.form ?? 'dialog') as Layout['form'];
  const open = modal ? { id: modal.mode === 'create' ? null : modal.record.id, view: modal.mode === 'view', record: modal.mode === 'create' ? undefined : modal.record } : null;
  const home = panel.menu.find((m) => m.name === 'dashboard');
  const search = listSearch(query).slice(1);
  const own = screen.pageComponents ?? {};
  // A record's form or view is a page of its own when the panel's forms are pages, and when the application draws it.
  const page: ResourcePageName = modal && (form === 'page' || own[modal.mode]) ? modal.mode : 'list';
  const key = (open?.id ?? '') + ':' + page;
  const larakits = page === 'list'
    ? <KitTable resource={resource} form={form} inertia={{ page: table as never, query: search, open, home: { label: home?.label ?? panel.name, href: home?.href ?? undefined } }} />
    : <RecordPage key={key} resource={resource} id={open?.id ?? null} view={page === 'view'} search={search} record={open?.record} />;
  const name = own[page];
  if (!name) return larakits;
  return (
    <DefaultPage value={larakits}>
      <OwnPage key={key} name={name} page={page} props={props} id={open?.id ?? null} path={path} resource={resource} />
    </DefaultPage>
  );
}

// Larakit's own page, for the application's component to draw as Default. It is the same component on every
// render, so the list keeps its state when the page's props change.
const DefaultPage = createContext<ReactNode>(null);
const Default = () => <>{useContext(DefaultPage)}</>;

/** One of a resource's own pages, drawn by the application's component, which gets Larakit's page as Default. */
function OwnPage({ name, page, props, id, path, resource }: {
  name: string; page: ResourcePageName; props: IndexProps; id: string | null; path: string; resource: Resource;
}) {
  const { t } = useLarakit();
  const Drawn = appComponent(name) as ComponentType<ResourcePageProps> | null;
  const reload = useCallback(() => router.reload(), []);
  // A deleted record is gone: its list is shown.
  const [press, asked] = useActions(resource, (_, action) => (action === 'delete' && page !== 'list' ? router.visit(`${path}/${resource.name}`) : reload()));
  const run = useCallback(async (action: string, of?: string | null) => { await press(of ?? null, action); }, [press]);
  const href = useCallback((to = '') => `${path}/${resource.name}${to}`, [path, resource.name]);
  const problem = Drawn ? <p role="alert" className="danger">{t('page.wentWrong', 'Something went wrong.')}</p> : <Missing name={name} />;
  return (
    <div data-lk="own-page" data-page={page}>
      {!Drawn ? problem : (
        <Guard fallback={problem}>
          <Suspense fallback={null}>
            <Drawn page={page} screen={props.screen} table={props.table} query={props.query} id={id}
              record={props.modal && props.modal.mode !== 'create' ? props.modal.record : undefined} data={props.data ?? {}} errors={props.errors ?? {}}
              path={path} href={href} Default={Default} run={run} reload={reload} />
          </Suspense>
        </Guard>
      )}
      {asked}
    </div>
  );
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
      run={id === null ? undefined : (name, row) => void run(id, name, row)}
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
            <tr key={row.id} data-id={row.id} className="hover:bg-[color-mix(in_srgb,var(--lk-border)_20%,transparent)]">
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

