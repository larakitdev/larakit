/** The XSRF token Laravel keeps in a cookie, which it wants back in a header. */
export function xsrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const raw = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.slice(11);
  return raw ? decodeURIComponent(raw) : undefined;
}

/** Asks one of Larakit's JSON endpoints, such as a select's options. Pages come from Inertia, not from here. */
export async function json<T>(url: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
  const token = xsrfToken();
  if (token) headers['X-XSRF-TOKEN'] = token;
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, { method: init.method ?? 'GET', headers, credentials: 'same-origin', signal: init.signal, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
  if (!res.ok) throw new Error(`Larakit: ${url} answered ${res.status}`);
  return (await res.json()) as T;
}
