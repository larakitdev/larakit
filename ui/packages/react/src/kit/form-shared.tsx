import { useEffect, useRef } from 'react';
import type { Place } from './api';
import { holds, type Vals } from './field';
import { useT } from './i18n';

const focusable = 'input:not([type=hidden]),select,textarea,button,[contenteditable=true],[tabindex]';

/**
 * Brings what went wrong into view after a save that failed: the first field with an error, else the message. A long
 * form is saved from its end, where neither can be seen. The focus moves there too, so a screen reader reads it.
 */
function showFailure(form: Element | null | undefined, message: HTMLElement | null) {
  for (const bad of form?.querySelectorAll<HTMLElement>('[aria-invalid=true]') ?? []) {
    const to = bad.matches(focusable) ? bad : bad.querySelector<HTMLElement>(focusable);
    to?.focus();
    if (to && document.activeElement === to) return to.scrollIntoView?.({ block: 'center' });
  }
  message?.focus();
  message?.scrollIntoView?.({ block: 'center' });
}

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
  const at = useRef<HTMLDivElement>(null);
  const failed = !!problem || Object.keys(errors).length > 0;
  useEffect(() => {
    if (!failed) return;
    // A closed section or another tab opens first, when it has the field with the error.
    const timer = setTimeout(() => showFailure(at.current?.closest('form'), at.current?.querySelector<HTMLElement>('[role=alert]') ?? null));
    return () => clearTimeout(timer);
  }, [failed, problem, errors]);
  return (
    <div ref={at} className="contents">
      {problem && login && (
        <p role="alert" tabIndex={-1} data-lk="signed-out" className="sign-in px-3 py-2 text-sm">
          {problem}{' '}
          <a href={login} target="_blank" rel="noopener" className="font-semibold underline">
            {t('page.signIn')}
          </a>
        </p>
      )}
      {problem && !login && (
        <p role="alert" tabIndex={-1} data-lk="error" className="danger">
          {problem}
        </p>
      )}
      {hiddenErrorKeys.some((k) => errors[k]) && (
        <div role="alert" tabIndex={-1} data-lk="error" className="danger text-sm">
          {hiddenErrorKeys.filter((k) => errors[k]).map((k) => (
            <p key={k}>{errors[k].join(' ')}</p>
          ))}
        </div>
      )}
    </div>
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
