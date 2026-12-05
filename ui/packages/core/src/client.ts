/** The XSRF token Laravel keeps in a cookie, which it wants back in a header. */
export function xsrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const raw = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.slice(11);
  return raw ? decodeURIComponent(raw) : undefined;
}

/** An endpoint that said no. `errors` are the field errors of a 422, by field. */
export class RequestError extends Error {
  constructor(message: string, readonly status: number, readonly errors: Record<string, string[]> = {}) {
    super(message);
  }
}

/** Asks one of Larakit's JSON endpoints, such as a select's options. Pages come from Inertia, not from here. */
export async function json<T>(url: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
  const token = xsrfToken();
  if (token) headers['X-XSRF-TOKEN'] = token;
  const form = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (init.body !== undefined && !form) headers['Content-Type'] = 'application/json';
  const body = init.body === undefined ? undefined : form ? (init.body as FormData) : JSON.stringify(init.body);
  const res = await fetch(url, { method: init.method ?? 'GET', headers, credentials: 'same-origin', signal: init.signal, body });
  if (!res.ok) {
    const said = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
    throw new RequestError(said.message || `Larakit: ${url} answered ${res.status}`, res.status, said.errors);
  }
  return (await res.json()) as T;
}

/** What the screen's `uploads/{field}` endpoint answers: the stored path, which the form then sends. */
export type Uploaded = { value: string; name: string; size: number };

/**
 * Uploads a file of a file field to the screen's `uploads/{field}` endpoint, before the form is sent. The form
 * sends the path it gets back, as JSON, so the record's own endpoint stays JSON only.
 */
export function upload(url: string, file: Blob, signal?: AbortSignal): Promise<Uploaded> {
  const body = new FormData();
  body.append('file', file);
  return json<Uploaded>(url, { method: 'POST', body, signal });
}
