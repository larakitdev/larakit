import { xsrfToken } from './hooks';
import { t } from './i18n';

export type Look = { format?: 'date' | 'datetime' | 'time' | 'since' | 'number' | 'money'; decimals?: number; currency?: string; cents?: boolean; prefix?: string; suffix?: string; limit?: number; align?: 'center' | 'end'; noWrap?: boolean; copyable?: boolean; description?: boolean; toggleable?: boolean; hidden?: boolean; round?: boolean; size?: number; tooltip?: string; placeholder?: string; colors?: Record<string, string>; labels?: Record<string, string>; icon?: string; iconAfter?: boolean; iconColors?: Record<string, string> };
export type SummarySpec = {
  kind?: 'sum' | 'avg' | 'min' | 'max' | 'count' | string;
  type?: 'sum' | 'avg' | 'min' | 'max' | 'count' | string;
  label?: string;
  hiddenLabel?: boolean;
  look?: Look;
  format?: Look['format'];
  decimals?: number;
  currency?: string;
  cents?: boolean;
  prefix?: string;
  suffix?: string;
};
export type SummaryResult = { kind?: string; type?: string; label?: string; value: unknown; hiddenLabel?: boolean; look?: Look; format?: Look['format']; decimals?: number; currency?: string; cents?: boolean; prefix?: string; suffix?: string };
export type ColumnSummaries = SummaryResult[] | Record<string, unknown>;
export type ColumnEditable = { type: 'toggle' | 'select' | 'text' | 'number'; options?: Choice[]; placeholder?: string; step?: number | string; min?: number | string; max?: number | string };
export type Column = { component?: string; partKey?: string; key: string; label: string; type: string; props?: Record<string, unknown>; look?: Look; sortable: boolean; searchable: boolean; summaries?: SummarySpec[]; editable?: ColumnEditable };
export type TableTab = { name: string; label: string; icon?: string; color?: string; default?: boolean };
export type GroupOption = { key: string; label: string; collapsible?: boolean };
export type ImportColumn = { key: string; label: string; required?: boolean };
export type ImportConfig = { columns?: ImportColumn[]; accept?: string[]; maxSize?: number; sampleUrl?: string };
export type ImportError = { row: number; message: string; column?: string };
export type ImportResult = { imported: number; failed: number; errors?: ImportError[]; message?: string };
export type Choice = { value: string | number | boolean; label: string; group?: string; description?: string; disabled?: boolean; icon?: string };
export type Choosing = { multiple?: boolean; searchable?: boolean; native?: boolean; clearable?: boolean; remote?: boolean; maxItems?: number; placeholder?: string; create?: { fields: Field[] } };
export type FileSettings = { accept?: string[]; maxSize: number; multiple?: boolean; maxFiles?: number; image?: boolean };
export type Field = { component?: string; partKey?: string; key: string; label: string; type: string; file?: FileSettings; props?: Record<string, unknown>; options?: Choice[]; select?: Choosing; default?: unknown; look?: FieldLook; visibleWhen?: Condition[]; requiredWhen?: Condition[]; disabledWhen?: Condition[]; hiddenOn?: string[]; disabledOn?: string[] };
/** Without values: the field has any. Runs here, so changing a field never asks the server. The server still validates. */
export type Condition = { field: string; values?: string[]; not?: boolean };
export type Tone = 'gray' | 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'indigo' | 'purple' | 'rose' | 'orange' | 'teal' | 'cyan';
export type ButtonVariant = 'solid' | 'soft' | 'outline' | 'ghost' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';
export type FieldLook = { helper?: string; hint?: string; placeholder?: string; prefix?: string; suffix?: string; hiddenLabel?: boolean; inlineLabel?: boolean; labelAbove?: boolean; autofocus?: boolean; readOnly?: boolean; required?: boolean; input?: string; inputMode?: string; autocomplete?: string; autocapitalize?: string; mask?: string; datalist?: string[]; revealable?: boolean; copyable?: boolean; step?: unknown; min?: unknown; max?: unknown; minLength?: number; maxLength?: number; rows?: number; autosize?: boolean; seconds?: boolean; inline?: boolean; grouped?: boolean; selectAll?: boolean; confirmChanges?: boolean; columns?: number; colors?: Record<string, string>; variant?: 'solid' | 'soft' | 'outline'; size?: ButtonSize; onColor?: string; offColor?: string; span?: number; toolbar?: string[]; minHeight?: number; maxHeight?: number; color?: string; fullWidth?: boolean; separator?: string; suggestions?: string[]; minItems?: number; maxItems?: number; keyLabel?: string; valueLabel?: string; keyPlaceholder?: string; valuePlaceholder?: string; addLabel?: string; editableKeys?: boolean; editableValues?: boolean; reorderable?: boolean; fields?: Field[]; itemLabel?: string; collapsible?: boolean; collapsed?: boolean; cloneable?: boolean; table?: boolean; range?: boolean; marks?: boolean; language?: string; wrap?: boolean; length?: number; numeric?: boolean; submitOnCompletion?: boolean };
export type Place = { field: string } | Group;
export type Group = { component?: string; partKey?: string; props?: Record<string, unknown>; type: 'section' | 'fieldset' | 'grid' | 'tabs' | 'tab' | 'callout' | 'wizard' | 'step'; heading?: string; description?: string; columns?: number; span?: number; collapsible?: boolean; collapsed?: boolean; aside?: boolean; compact?: boolean; icon?: string; color?: string; badge?: string; badgeColor?: string; skippable?: boolean; visibleWhen?: Condition[]; items: Place[] };
export type ModalWidth = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
export type FormLayout = { columns?: number; width?: ModalWidth; items: Place[] };
export type Action = {
  component?: string;
  partKey?: string;
  name: string;
  label: string;
  confirm: string;
  danger: boolean;
  icon?: string;
  form?: Field[];
  color?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  place?: 'menu' | 'row';
  eyebrow?: string;
  description?: string;
  slideOver?: boolean;
  modalWidth?: ModalWidth;
  submitLabel?: string;
  cancelLabel?: string;
};
export type InfolistLook = {
  format?: Look['format'];
  decimals?: number;
  currency?: string;
  cents?: boolean;
  prefix?: string;
  suffix?: string;
  limit?: number;
  copyable?: boolean;
  placeholder?: string;
  colors?: Record<string, string>;
  labels?: Record<string, string>;
  icon?: string;
  iconAfter?: boolean;
  iconColors?: Record<string, string>;
  iconColor?: string;
  icons?: Record<string, string>;
  color?: string;
  size?: number;
  round?: boolean;
  bulleted?: boolean;
  span?: number;
  hiddenLabel?: boolean;
  inlineLabel?: boolean;
  helper?: string;
  hint?: string;
  tooltip?: string;
  language?: string;
  wrap?: boolean;
  keyLabel?: string;
  valueLabel?: string;
  fields?: InfolistEntry[];
  columns?: number;
};
export type InfolistEntry = {
  key: string;
  label: string;
  type: string;
  look?: InfolistLook;
  props?: Record<string, unknown>;
  visibleWhen?: Condition[];
};
export type InfolistPlace = { field: string } | { entry: string } | InfolistGroup;
export type InfolistGroup = Omit<Group, 'items'> & { items: InfolistPlace[] };
export type Infolist = {
  columns?: number;
  width?: ModalWidth;
  entries: InfolistEntry[];
  items?: InfolistPlace[];
};
/** How a row's View or Edit button looks. */
export type Button = { label?: string; icon?: string; color?: string; variant?: ButtonVariant; size?: ButtonSize; iconOnly?: boolean; noIcon?: boolean; inMenu?: boolean };
export type Link = {
  label: string;
  href: string;
  icon?: string;
  post?: boolean;
  color?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  badge?: string;
  badgeColor?: string;
  iconOnly?: boolean;
};
export type HookName =
  | 'topbar.start'
  | 'topbar.before-search'
  | 'topbar.after-search'
  | 'topbar.end'
  | 'sidebar.header'
  | 'sidebar.nav.start'
  | 'sidebar.nav.end'
  | 'sidebar.footer'
  | 'content.start'
  | 'content.end'
  | 'page.header.actions.before'
  | 'page.header.actions.after'
  | 'table.toolbar.start'
  | 'table.toolbar.end'
  | 'table.before'
  | 'table.after'
  | 'form.before'
  | 'form.after'
  | 'infolist.before'
  | 'infolist.after'
  | 'body.start'
  | 'body.end'
  | 'auth.login.before'
  | 'auth.login.after'
  | (string & {});
export type HookButtonItem = {
  type?: 'button';
  label: string;
  href: string;
  icon?: string;
  color?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  badge?: string;
  badgeColor?: string;
  iconOnly?: boolean;
  post?: boolean;
};
export type HookActionItem = { type: 'action'; action: Action };
export type HookBadgeItem = { type: 'badge'; label: string; icon?: string; color?: string; href?: string };
export type HookBannerItem = { type: 'banner'; title: string; description?: string; icon?: string; color?: string };
export type HookTextItem = { type: 'text'; text: string; icon?: string; color?: string };
export type HookItem = HookButtonItem | HookActionItem | HookBadgeItem | HookBannerItem | HookTextItem;
export type Notification = { id: string; title: string; body: string; icon: string; color: string; href: string; at: string; read: boolean; actions?: NotificationAction[] };
/** A button on a notification: a link with `href`, or one that the server runs by its `name`. */
export type NotificationAction = { label: string; icon?: string; color?: string; href?: string; name?: string; confirm?: string; keepUnread?: boolean };
export type Resource = { name: string; label: string; icon?: string; group?: string; badge?: boolean; pages?: MenuPage[]; globalSearch?: boolean; columns: Column[]; fields: Field[]; actions: Action[]; canCreate: boolean; form?: FormLayout; infolist?: Infolist; relations?: RelationResource[]; view?: boolean; headerActions?: Action[];
  filters?: Field[]; bulk?: Action[]; sort?: string; perPage?: number; perPages?: number[]; tabs?: TableTab[]; groups?: GroupOption[];
  table?: { striped?: boolean; iconActions?: boolean; viewButton?: Button; editButton?: Button; textButtons?: boolean; poll?: number; empty?: string; emptyDescription?: string; defaultGroup?: string; defaultGroupDir?: 'asc' | 'desc'; reorderable?: boolean; exportable?: boolean; importable?: boolean | ImportConfig; deferFilters?: boolean; filtersLayout?: 'popover' | 'above' | 'modal' } };
export type RelationResource = Resource & { foreignKey?: string; parentResource?: string; relation?: string };
export type Tokens = Record<string, string>;
export type Theme = { preset: string; mode: 'system' | 'light' | 'dark'; tokens: Tokens; light: Tokens; dark: Tokens };
export type Layout = { nav: 'side' | 'top'; topbar?: 'on' | 'off'; width: 'full' | 'narrow'; form: 'dialog' | 'drawer' | 'page'; groups?: 'fixed' | 'collapsible'; loadingDelay?: number };
export type TenantInfo = { id: string; name: string; slug?: string; avatar?: string; color?: string };
export type TenancyMeta = { enabled: boolean; tenants: TenantInfo[]; active?: string };
export type Panel = { profile?: boolean; logo?: string; logoDark?: string; icons?: Record<string, string>; locale?: string; dir?: 'ltr' | 'rtl'; messages?: Record<string, string>; user?: { name: string; detail: string; avatar: string } | null; userMenu?: Link[]; links?: Link[]; topbarActions?: Action[]; hooks?: Partial<Record<HookName, HookItem[]>>; notifications?: { poll: number; unread?: boolean; delete?: boolean; act?: boolean } | null; tenancy?: TenancyMeta; preview?: { role: string; label: string }; mode?: 'light' | 'dark'; protocol: number; name: string; theme: Theme; layout: Layout; dates: number; dashboard: Widget[]; pages: MenuPage[]; plugins: { id: string; name: string; version: string; script: string; style: string; replaces: string[]; bars?: string[]; hooks?: HookName[] }[]; resources: Resource[] };
export type PanelMeta = Panel;
export type PanelInfo = Panel;
/** A page in the menu: a plugin's, with a type, or the panel's own, with a name, widgets and actions. */
export type MenuPage = { type?: string; name?: string; component?: string; label: string; icon?: string; group?: string; description?: string; actions?: Action[]; widgets?: Widget[]; form?: { fields: Field[]; items?: Place[]; columns?: number; canSave: boolean } };
export type WidgetFilter = { name: string; label: string; options: Choice[]; default?: string | number | boolean; placeholder?: string };
export type WidgetType = 'stats' | 'list' | 'bar' | 'column' | 'line' | 'area' | 'doughnut' | 'pie' | 'component' | (string & {});
export type Widget = { name: string; label: string; type: WidgetType; component?: string; wide: boolean; poll: number; screen?: string; links?: { label: string; href: string }[]; empty?: string; filters?: WidgetFilter[]; deferFilters?: boolean; assistive?: string };
export type Stat = { label: string; value: unknown; note: string; screen: string; href?: string; icon?: string; color?: string; chart?: number[] };
export type Point = { label: string; value: number; href?: string };
export type Series = { label: string; values: number[] };
export type Chart = { labels: string[]; series: Series[]; hrefs?: string[] };
export type ListData = { columns: { key: string; label: string; type: string; props?: Record<string, unknown> | null; look?: Look }[]; rows: { id: string; cells: Record<string, unknown> }[] };
export type Row = { id: string; cells: Record<string, unknown>; can: { update: boolean; actions: string[]; bulk?: string[]; editColumns?: string[]; preview?: string }; /** How many people have the role, on the Roles screen. */ affects?: number };
export type Page = { data: Row[]; total: number; page: number; lastPage: number; tabCounts?: Record<string, number>; summaries?: Record<string, ColumnSummaries> };
export type RecordData = { id: string; version: string; values: Record<string, unknown>; infolist?: Record<string, unknown> };

export const text = (v: unknown) => (v === null || v === undefined ? '' : String(v));
/** One value or several, as a list of texts. */
export const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v === undefined || v === null || v === '' ? [] : [String(v)]);
export const fail = (e: unknown) => (e instanceof Error ? e.message : t('page.wentWrong'));

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors: Record<string, string[]> = {}, public data?: unknown) { super(message); }
}
/** Where the panel lives, such as /admin: the page that draws a part of the panel says it (setPanelPath). */
let panelPath = '';
/** The panel's JSON endpoints, such as /admin/api. */
export let base = '/api';
/** Tells the panel's pieces where the panel lives. Larakit's pages call it when they draw. */
export function setPanelPath(path: string) {
  panelPath = path;
  base = path + '/api';
}

export const currentPanelPath = () => panelPath;

/** The path of a full address under the panel's api, as `api(...)` takes it. Any other address would be asked elsewhere. */
export function underBase(address: string) {
  if (!address.startsWith(base + '/')) throw new Error(`larakit: ${address} is not under the panel's ${base}`);
  return address.slice(base.length);
}

let delayMs = 150;

/** How long (in ms) before a loading placeholder appears. Fast responses show nothing. */
export const loadingDelay = () => delayMs;
export function setLoadingDelay(ms?: number) {
  if (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0) delayMs = ms;
}

/** The role whose eyes the panel is seen through: the server keeps it in the session and says it in the panel. */
export const previewRole = () => '';
/**
 * Starts or ends seeing the panel as a role. The server keeps it in the session, so a new tab, a reload or a plain
 * link sees the panel the same way; the page is visited again. A role the visitor may not see the panel as is refused
 * (403/404): then nothing changes and the server's message is thrown. No `X-Larakit-As` header is ever sent.
 */
export async function setPreviewRole(role: string) {
  const token = xsrfToken();
  const res = await fetch(panelPath + '/preview', {
    method: role ? 'POST' : 'DELETE',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(token ? { 'X-XSRF-TOKEN': token } : {}) },
    body: role ? JSON.stringify({ role }) : undefined,
  });
  if (role && !res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(statusOf(res), failure(statusOf(res), data), data.errors, data);
  }
  location.assign(role ? panelPath : location.href);
}

/**
 * Keeps the visitor's choice of light, dark or their system's. The server keeps it in a cookie, so it draws the next
 * page in that mode before the scripts run. A choice it could not keep holds for this page only.
 */
export async function setMode(mode: 'light' | 'dark' | 'system') {
  const token = xsrfToken();
  await fetch(panelPath + '/mode', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(token ? { 'X-XSRF-TOKEN': token } : {}) },
    body: JSON.stringify({ mode }),
  }).catch(() => undefined);
}

/**
 * Chooses the tenant the panel shows. The server keeps it in the session, so every page and JSON endpoint after it
 * answers for that tenant; the page is then visited again. Refused (403) for a tenant the visitor may not see.
 */
export async function setTenant(tenant: string) {
  const token = xsrfToken();
  const res = await fetch(panelPath + '/tenant', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(token ? { 'X-XSRF-TOKEN': token } : {}) },
    body: JSON.stringify({ tenant }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(statusOf(res), failure(statusOf(res), data), data.errors, data);
  }
}

/**
 * Whether a stale CSRF token turned the request away: Laravel 0.2 answers 419, Laravel 0.3 a 403 with
 * X-CSRF-Error: token-mismatch. Any other 403 is a refusal.
 */
export const tokenMismatch = (status: number, header: string | null | undefined) => status === 419 || header === 'token-mismatch';

/** The status a failed answer is known by here: a stale token is 419, whichever way the framework said it. */
const statusOf = (res: Response) => (tokenMismatch(res.status, res.headers.get('x-csrf-error')) ? 419 : res.status);

export async function api<T>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal, version?: string): Promise<T> {
  const send = () => {
    const token = xsrfToken();
    const headers: Record<string, string> = { Accept: 'application/json' };
    const form = body instanceof FormData;
    if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
    if (version) headers['X-Larakit-Version'] = version;
    if (token && method !== 'GET') headers['X-XSRF-TOKEN'] = decodeURIComponent(token);
    return fetch(base + path, { method, headers, signal, body: body === undefined ? undefined : form ? body : JSON.stringify(body) })
      // The browser's own words, such as "Failed to fetch", say nothing to a visitor.
      .catch((e) => { throw e instanceof TypeError ? new Error(t('page.offline')) : e; });
  };
  let res = await send();
  // An old token: any answer brings a new one, then it is tried once more.
  if (statusOf(res) === 419) {
    await fetch(base + '/panel', { headers: { Accept: 'application/json' }, signal }).catch(() => {});
    res = await send();
  }
  // A login page that the application sent us to is not an answer.
  if (res.redirected && !(res.headers.get('content-type') ?? '').includes('json')) throw new ApiError(401, t('page.signedOut'));
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) throw new ApiError(401, t('page.signedOut'), {}, data);
  if (!res.ok) throw new ApiError(statusOf(res), failure(statusOf(res), data), data.errors, data);
  // Something changed, so the numbers in the menu may have too.
  if (method !== 'GET') dispatchEvent(new Event(changed));
  return data as T;
}

/**
 * What a failed answer tells the visitor. A stale token (419, see tokenMismatch) that a new one didn't cure is a
 * session that ended; a 5xx says the server failed, with the failure's own words only in debug mode, where the answer
 * names the error. Inertia visits turned away by a stale token say the same (see PanelLayout).
 */
export function failure(status: number, data: { message?: unknown; error?: unknown }): string {
  const message = typeof data.message === 'string' ? data.message : '';
  if (status === 419) return t('page.sessionExpired');
  if (status >= 500) return t('page.serverError') + (typeof data.error === 'string' && message ? ` (${message})` : '');
  return message || t('form.requestFailed', { status });
}

/** The event after a request that changed something. */
export const changed = 'larakit:changed';


/** Where to sign in again, when the server said. */
export const loginOf = (e: unknown) => (e instanceof ApiError && e.status === 401 && typeof (e.data as { login?: unknown })?.login === 'string' ? (e.data as { login: string }).login : '');
