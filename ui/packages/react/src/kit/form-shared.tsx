import type { Place } from './api';
import { holds, type Vals } from './field';
import { useT } from './i18n';

/** Shared error and session-expiry alert banner used across resource, modal, and page forms. */
export function FormAlerts({
  problem,
  login,
  errors,
  hiddenErrorKeys,
}: {
  problem: string;
  login: string;
  errors: Record<string, string[]>;
  hiddenErrorKeys: string[];
}) {
  const t = useT();
  return (
    <>
      {problem && login && (
        <p role="alert" data-lk="signed-out" className="sign-in px-3 py-2 text-sm">
          {problem}{' '}
          <a href={login} target="_blank" rel="noopener" className="font-semibold underline">
            {t('page.signIn')}
          </a>
        </p>
      )}
      {problem && !login && (
        <p role="alert" data-lk="error" className="danger">
          {problem}
        </p>
      )}
      {hiddenErrorKeys.some((k) => errors[k]) && (
        <div role="alert" data-lk="error" className="danger text-sm">
          {hiddenErrorKeys.filter((k) => errors[k]).map((k) => (
            <p key={k}>{errors[k].join(' ')}</p>
          ))}
        </div>
      )}
    </>
  );
}

/** Filters layout places recursively to visible fields and non-empty visible groups. */
export function filterVisiblePlaces(
  list: Place[],
  shownKeys: Set<string> | string[],
  values: Vals,
  keepKeys?: Record<string, unknown>,
): Place[] {
  const keys = Array.isArray(shownKeys) ? new Set(shownKeys) : shownKeys;
  return list.flatMap((p): Place[] => {
    if ('field' in p) return keys.has(p.field) ? [p] : [];
    if (p.type === 'callout' && p.items.length === 0) {
      return holds(p.visibleWhen, values) ? [p] : [];
    }
    const items = filterVisiblePlaces(p.items, keys, values, keepKeys).filter(
      (x) => holds(p.visibleWhen, values) || 'items' in x || keepKeys?.[x.field] !== undefined,
    );
    return items.length ? [{ ...p, items }] : [];
  });
}
