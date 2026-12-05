import { shown, text, type Column } from '@larakit/core';
import { useLarakit } from './context';
import { Badge } from './ui';

/** One cell of the table, drawn by the column's type. */
export function Cell({ column, cells }: { column: Column; cells: Record<string, unknown> }) {
  const { locale } = useLarakit();
  const look = column.look ?? {};
  const value = cells[column.key];
  let main;
  if (column.type === 'badge') {
    const raw = text(value);
    main = raw === '' ? <span className="text-(--lk-muted)">{look.placeholder ?? ''}</span> : <Badge color={look.colors?.[raw]}>{look.labels?.[raw] ?? raw}</Badge>;
  } else if (column.type === 'boolean' || column.type === 'bool') {
    main = value === true || value === 'true' ? <span aria-label="yes" className="text-(--lk-success)">✓</span> : <span aria-label="no" className="text-(--lk-muted)">–</span>;
  } else if (column.type === 'image') {
    main = text(value) ? <img src={text(value)} alt="" className="size-8 rounded object-cover" /> : null;
  } else {
    const said = look.labels?.[text(value)] ?? shown(value, look, locale);
    main = <span className={said === look.placeholder ? 'text-(--lk-muted)' : ''}>{said}</span>;
  }
  const below = look.description ? text(cells[column.key + ':description']) : '';
  return below ? <>{main}<span data-lk="description" className="block text-xs text-(--lk-muted)">{below}</span></> : main;
}
