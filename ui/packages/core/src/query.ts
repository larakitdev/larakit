import type { ListQuery } from './protocol';

/** The address of a list: the same keys the JSON endpoint reads, `filter.status=paid` for a filter. */
export function listSearch(query: ListQuery): string {
  const params = new URLSearchParams();
  const put = (key: string, value: string | undefined) => {
    if (value !== undefined && value !== '') params.append(key, value);
  };
  put('tab', query.tab);
  put('search', query.search);
  put('sort', query.sort);
  put('perPage', query.perPage);
  for (const [name, value] of Object.entries(query.filters ?? {})) {
    if (!Array.isArray(value)) put('filter.' + name, value);
    // A list keeps its empty places, as a range of days has two: from and until.
    else if (value.some((v) => v !== '')) for (const v of value) params.append('filter.' + name, v);
  }
  // A page past the first only; any other change starts again at the first.
  if (query.page && query.page !== '1') put('page', query.page);
  const out = params.toString();
  return out ? '?' + out : '';
}

/** The query with a change, back on the first page unless the page is what changed. */
export function changed(query: ListQuery, change: Partial<ListQuery>): ListQuery {
  const next = { ...query, ...change, filters: { ...query.filters, ...(change.filters ?? {}) } };
  for (const [name, value] of Object.entries(next.filters)) {
    if (value === '' || (Array.isArray(value) && value.every((v) => v === ''))) delete next.filters[name];
  }
  if (!('page' in change)) delete next.page;
  return next;
}

/** The next sort when a column's header is clicked: up, down, then the screen's own. */
export function nextSort(current: string | undefined, key: string): string | undefined {
  if (current === key) return '-' + key;
  if (current === '-' + key) return undefined;
  return key;
}
