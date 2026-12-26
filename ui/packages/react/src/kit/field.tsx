import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { api, ApiError, base, fail, list, text, type Choice, type Condition, type Field } from './api';
import { useT } from './i18n';
import { InlineSkeleton, useDelayed } from './loading';
import { field as fieldPart, Guard, Slot, type Parts } from './plugins';
import { DatePicker } from './picker';
import { RichEditor } from './rich';
import { Icon } from './icons';
import { Part as PartOf } from '../components';
import { KitDefault } from './bridge';
import { FieldSelect, RecordId, useLabels } from './select';
import { CodeEditor } from './fields/CodeEditor';
import { KeyValue } from './fields/KeyValue';
import { MarkdownEditor } from './fields/MarkdownEditor';
import { OneTimeCode } from './fields/OneTimeCode';
import { Repeater, type RepeaterItem } from './fields/Repeater';
import { Slider } from './fields/Slider';
import { TagsInput } from './fields/TagsInput';

/** What a field holds in the browser: text, list of texts, key-value map, or repeater rows. */
export type Val = string | string[] | Record<string, string> | Record<string, unknown>[];
export type Vals = Record<string, Val>;
/** The server's own value for a text, such as a number for "1". */
export type Known = Record<string, unknown>;

const check = (f: Field) => f.type === 'checkbox' || f.type === 'toggle';
const options = (f: Field) => ['select', 'radio', 'checkboxes', 'buttons'].includes(f.type);
const picker = (f: Field) => f.type === 'datetime' || f.type === 'time' || f.type === 'date';
const two = (n: number) => String(n).padStart(2, '0');

/** A moment in this person's time zone, as a datetime-local input wants it. */
function local(v: string, seconds?: boolean) {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}${seconds ? ':' + two(d.getSeconds()) : ''}`;
}

/** Turns what the server sent into what the form holds, and remembers the server's own value. */
export function toForm(f: Field, v: unknown, know: (shown: string, own: unknown) => void): Val {
  if (f.type === 'file') return f.file?.multiple ? list(v) : text(v);
  if (f.type === 'tags') return list(v);
  if (f.type === 'keyvalue') {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, val]) => [String(k), text(val)]));
    }
    return {};
  }
  if (f.type === 'repeater') {
    const subFields = f.look?.fields ?? [];
    if (!Array.isArray(v)) return [];
    return v.map((row) => {
      const src = row && typeof row === 'object' ? (row as Record<string, unknown>) : {};
      const out: Record<string, unknown> = { ...src };
      for (const cf of subFields) {
        const has = cf.key in src && src[cf.key] !== undefined;
        out[cf.key] = toForm(cf, has ? src[cf.key] : cf.default, () => {});
      }
      return out;
    });
  }
  if (f.type === 'slider') {
    const minVal = f.look?.min !== undefined && f.look?.min !== null ? String(f.look.min) : '0';
    const maxVal = f.look?.max !== undefined && f.look?.max !== null ? String(f.look.max) : '100';
    if (f.look?.range) {
      if (Array.isArray(v)) {
        const a = v[0] !== undefined && v[0] !== null && v[0] !== '' ? String(v[0]) : minVal;
        const b = v[1] !== undefined && v[1] !== null && v[1] !== '' ? String(v[1]) : maxVal;
        return [a, b];
      }
      if (typeof v === 'string' && v.includes(',')) {
        const [a = '', b = ''] = v.split(',');
        return [a.trim() || minVal, b.trim() || maxVal];
      }
      return [minVal, maxVal];
    }
    return v === undefined || v === null || v === '' ? minVal : text(v);
  }
  if (check(f)) return v === true || v === 'true' || v === 1 ? 'true' : 'false';
  if (options(f)) {
    const all = Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v];
    for (const x of all) know(String(x), x);
    return f.select?.multiple ? all.map(String) : text(all[0]);
  }
  const t = text(v);
  if (!picker(f) || !t) return t;
  const shown = f.type === 'datetime' ? local(t, f.look?.seconds) : f.type === 'date' ? t.slice(0, 10) : t.slice(0, f.look?.seconds ? 8 : 5);
  // The form may show less than there is, such as no seconds. Unchanged, it goes back as it came.
  if (shown) know(shown, v);
  return shown;
}

/** Turns what the form holds into what the server gets. */
export function toSend(f: Field, v: Val, known: Known = {}): unknown {
  if (f.type === 'tags') return Array.isArray(v) ? v.map(String) : list(v);
  if (f.type === 'keyvalue') {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '').map(([k, val]) => [k, text(val)]));
    }
    return {};
  }
  if (f.type === 'repeater') {
    const subFields = f.look?.fields ?? [];
    if (!Array.isArray(v)) return [];
    return v.map((row) => {
      const src = row && typeof row === 'object' ? (row as Record<string, unknown>) : {};
      const out: Record<string, unknown> = { ...src };
      for (const cf of subFields) {
        out[cf.key] = toSend(cf, (src[cf.key] ?? '') as Val);
      }
      return out;
    });
  }
  if (f.type === 'slider') {
    const toNum = (raw: unknown) => {
      const s = text(raw);
      if (s === '') return null;
      const n = Number(s);
      return Number.isFinite(n) && (!Number.isInteger(n) || Number.isSafeInteger(n)) ? n : s;
    };
    if (f.look?.range) {
      const pair = Array.isArray(v) ? v : list(v);
      return pair.map((x) => toNum(x));
    }
    return toNum(v);
  }
  if (check(f)) return v === 'true';
  if (options(f)) {
    const of = (x: string) => f.options?.find((o) => String(o.value) === x)?.value ?? known[x] ?? x;
    return Array.isArray(v) ? v.map((x) => of(String(x))) : v ? of(String(v)) : '';
  }
  if (picker(f)) {
    if (!v) return null;
    if (known[String(v)] !== undefined) return known[String(v)];
    if (f.type !== 'datetime') return v;
    const d = new Date(String(v));
    return Number.isNaN(d.getTime()) ? v : d.toISOString().replace('.000Z', 'Z');
  }
  if (f.look?.input === 'number') {
    const n = Number(v);
    return v === '' ? null : Number.isFinite(n) && (!Number.isInteger(n) || Number.isSafeInteger(n)) ? n : v;
  }
  return v;
}

/** Whether all conditions hold. */
export const holds = (when: Condition[] | undefined, values: Record<string, unknown>) => (when ?? []).every((c) => {
  const raw = values[c.field];
  const now = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.keys(raw) : list(raw);
  const yes = c.values ? now.some((v) => c.values!.includes(v)) || (!now.length && c.values.includes('')) : now.some((v) => v !== 'false');
  return yes !== !!c.not;
});

/** Shapes a text: 9 is a digit, a is a letter, * is either. */
export function shape(pattern: string, typed: string) {
  let out = '', i = 0;
  const fits: Record<string, RegExp> = { 9: /\d/, a: /\p{L}/u, '*': /[\p{L}\d]/u };
  for (const p of pattern) {
    if (i >= typed.length) break;
    if (fits[p]) {
      while (i < typed.length && !fits[p].test(typed[i])) i++;
      if (i >= typed.length) break;
      out += typed[i++];
    } else {
      out += p;
      if (typed[i] === p) i++;
    }
  }
  return out;
}

type Props = { id: string; url: string; uploadUrl?: string; fileBaseUrl?: string;
  /** The JSON endpoints an application's field component gets as `api`: the screen's, or the action's for an action's form. */ api?: string; field: Field; value: Val; set: (v: Val) => void; invalid: boolean; describedBy?: string; required: boolean; onKnown: (c: Choice[]) => void; labelledBy?: string };
const columns = (n?: number) => (n ? { className: 'choice-grid', style: { '--cols': n } as React.CSSProperties } : {});

function TextBox({ id, field: f, value, set, invalid, describedBy, required }: Props) {
  const t = useT();
  const l = f.look ?? {}, [shown, show] = useState(false), [copied, setCopied] = useState(false);
  const kind = f.type === 'datetime' ? 'datetime-local' : f.type === 'date' || f.type === 'time' ? f.type : l.input === 'password' && shown ? 'text' : l.input ?? 'text';
  if (kind === 'color') {
    return <div data-lk="color-field" className="flex items-center gap-2">
      <input id={id} type="color" className="h-10 w-14 shrink-0 cursor-pointer rounded border border-[var(--lk-border)] bg-transparent p-1" value={String(value) || '#0e7a4d'} aria-invalid={invalid} aria-describedby={describedBy} aria-required={required || undefined} onChange={(e) => set(e.target.value)} />
      <input type="text" aria-label={f.label} className="input font-mono text-sm" value={String(value)} placeholder={l.placeholder || '#0e7a4d'} readOnly={l.readOnly} onChange={(e) => set(e.target.value)} />
    </div>;
  }
  const framed = !!(l.prefix || l.suffix || l.revealable || l.copyable);
  // A moment is written in UTC, the input is in this person's time.
  const limit = (v: unknown) => (v === undefined ? undefined : f.type === 'datetime' ? local(String(v), l.seconds) : String(v));
  const input = <input id={id} type={kind} className={framed ? 'bare min-w-0 flex-1 px-3 py-2' : 'input'} value={String(value)} aria-invalid={invalid} aria-describedby={describedBy} aria-required={required || undefined}
    placeholder={l.placeholder} readOnly={l.readOnly} inputMode={l.inputMode as 'text'} autoComplete={l.autocomplete} autoCapitalize={l.autocapitalize} min={limit(l.min)} max={limit(l.max)} step={l.step !== undefined ? String(l.step) : picker(f) && l.seconds ? 1 : l.input === 'number' ? 'any' : undefined}
    minLength={l.minLength} maxLength={l.maxLength} list={l.datalist ? id + '-list' : undefined} onChange={(e) => set(l.mask ? shape(l.mask, e.target.value) : e.target.value)} />;
  const copy = () => navigator.clipboard?.writeText(String(value)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }, () => {});
  return <>
    {framed ? <div className="input frame flex items-center !p-0" aria-invalid={invalid}>
      {l.prefix && <span data-lk="prefix" className="muted pl-3 whitespace-nowrap">{l.prefix}</span>}{input}{l.suffix && <span data-lk="suffix" className="muted pr-3 whitespace-nowrap">{l.suffix}</span>}
      {l.revealable && <button type="button" data-lk="reveal" className="icon-btn mr-2" aria-pressed={shown} aria-label={t('form.showPassword')} onClick={() => show(!shown)}><Icon name={shown ? 'eye-off' : 'eye'} className="size-4" /></button>}
      {l.copyable && <button type="button" data-lk="copy" className="icon-btn mr-2" aria-label={copied ? t('table.copied') : t('table.copy')} onClick={copy}><Icon name={copied ? 'check' : 'copy'} className="size-4" /></button>}
      {l.copyable && <span role="status" className="sr-only">{copied ? t('table.copied') : ''}</span>}
    </div> : input}
    {l.datalist && <datalist id={id + '-list'}>{l.datalist.map((t) => <option key={t} value={t} />)}</datalist>}
  </>;
}

/** Options that are all in sight: a radio, a checkbox list or buttons. */
function Choices({ id, url, field: f, value, set, invalid, describedBy, required, onKnown, labelledBy }: Props) {
  const t = useT();
  const l = f.look ?? {}, s = f.select ?? {}, chosen = list(value), many = !!s.multiple;
  const [query, setQuery] = useState(''), [found, setFound] = useState<{ options: Choice[]; more: boolean }>(), [problem, setProblem] = useState(false);
  const [known, learn] = useLabels(url, f.options ?? [], s, chosen, onKnown);
  const wait = useDelayed(!!(s.remote && !found));
  useEffect(() => {
    if (!s.remote) return;
    const stop = new AbortController();
    const timer = setTimeout(() => api<{ options: Choice[]; more: boolean }>(`${url}?${new URLSearchParams({ search: query.trim() })}`, 'GET', undefined, stop.signal)
      .then((a) => { learn(a.options); setFound(a); setProblem(false); }).catch(() => stop.signal.aborted || setProblem(true)), query ? 250 : 0);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [query, url, s.remote]);
  const words = query.trim().toLocaleLowerCase();
  let shown = s.remote ? found?.options ?? [] : (f.options ?? []).filter((o) => !words || `${o.label} ${o.description ?? ''}`.toLocaleLowerCase().includes(words));
  // What is chosen stays in sight, also when the server did not list it.
  if (s.remote && !words) shown = [...shown, ...chosen.filter((v) => !shown.some((o) => String(o.value) === v)).map((v) => ({ value: v, label: known[v] ?? v }))];
  const off = (o: Choice) => !!o.disabled || (many && !!s.maxItems && chosen.length >= s.maxItems && !chosen.includes(String(o.value)));
  const pick = (v: string, on: boolean) => set(many ? (on ? [...chosen, v] : chosen.filter((x) => x !== v)) : v);
  const buttons = f.type === 'buttons', free = shown.filter((o) => !o.disabled).map((o) => String(o.value));
  const name = id + '-choice', grid = columns(l.columns);
  // A checkbox list whose choices have groups shows each group on its own, with a box for the whole group.
  const grouped = many && !buttons && shown.some((o) => o.group);
  const option = (o: Choice, i: number) => {
    const v = String(o.value), on = chosen.includes(v), about = o.description ? `${id}-d${i}` : undefined;
    const input = <input type={many ? 'checkbox' : 'radio'} name={name} value={v} checked={on} disabled={off(o)} aria-describedby={about} className={buttons ? 'sr-only' : 'check mt-0.5' + (many ? '' : ' rounded-full')} onChange={(e) => pick(v, e.target.checked)} />;
    return buttons ? <label key={v} data-lk="choice" data-on={on || undefined} data-variant={on ? (l.variant ?? 'soft') : undefined} data-color={on ? (l.colors?.[v] ?? 'primary') : undefined} data-size={l.size ?? 'md'} className={`btn choice relative inline-flex items-center justify-center ${l.fullWidth ? 'flex-1 ' : ''}${on ? 'tone-' + (l.colors?.[v] ?? 'primary') : ''}`}>{input}{o.icon && <Icon name={o.icon} className="size-4 shrink-0" />}<span>{o.label}</span>{o.description && <span id={about} className="sr-only">{o.description}</span>}</label>
      : <label key={v} data-lk="choice" className={'flex items-start gap-2 text-sm ' + (off(o) ? 'opacity-50' : 'cursor-pointer')}>{input}<span className="min-w-0"><span className="inline-flex items-center gap-1.5 break-words">{o.icon && <Icon name={o.icon} className="size-4 shrink-0" />}<span>{o.label}</span></span>{o.description && <span id={about} className="muted block text-xs">{o.description}</span>}</span></label>;
  };
  return <div id={id} role={many ? 'group' : 'radiogroup'} tabIndex={-1} aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={invalid || undefined} aria-required={!many && required || undefined} data-lk="choices">
    {s.searchable && <input type="search" aria-label={`${t('search.label')} ${f.label}`} placeholder={t('search.label')} className="input mb-2" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />}
    {l.selectAll && <div className="mb-2 flex gap-3 text-xs">
      {!s.maxItems && <button type="button" data-lk="all" className="underline" onClick={() => set([...new Set([...chosen, ...free])])}>{t('form.selectAll')}</button>}
      <button type="button" data-lk="none" className="underline" onClick={() => set([])}>{t('form.selectNone')}</button></div>}
    {problem ? <p role="alert" className="danger text-sm">{t('form.optionsError')}</p> : s.remote && !found ? (wait ? <InlineSkeleton /> : null) : !shown.length ? <p role="status" className="muted text-sm">{t('table.empty')}</p> : null}
    {grouped ? <div {...grid} data-lk="choice-groups" className={grid.className ? grid.className + ' choice-groups' : 'choice-groups'}>
      {[...new Set(shown.map((o) => o.group ?? ''))].map((g) => {
        const these = shown.filter((o) => (o.group ?? '') === g), open = these.filter((o) => !off(o)).map((o) => String(o.value));
        const on = these.filter((o) => chosen.includes(String(o.value))).length, all = !!open.length && open.every((v) => chosen.includes(v));
        return <section key={g} data-lk="choice-group" className="choice-group" aria-label={g || f.label}>
          {g && <div className="choice-group-head">
            <label className="flex min-w-0 items-center gap-2 text-sm font-medium cursor-pointer"><input type="checkbox" className="check" checked={all} disabled={!open.length || !!s.maxItems}
              ref={(e) => { if (e) e.indeterminate = on > 0 && !all; }} onChange={(e) => set(e.target.checked ? [...new Set([...chosen, ...open])] : chosen.filter((v) => !open.includes(v)))} /><span className="truncate">{g}</span></label>
            <span data-lk="choice-count" className="muted ml-auto text-xs tabular-nums">{t('form.chosenOf', { count: on, total: these.length })}</span></div>}
          <div className="space-y-2">{these.map((o) => option(o, shown.indexOf(o)))}</div>
        </section>;
      })}
    </div> : <div {...grid} className={grid.className ?? (buttons ? (l.grouped ? (l.fullWidth ? 'grouped flex w-full flex-wrap' : 'grouped flex flex-wrap') : l.fullWidth ? 'flex w-full flex-wrap gap-2' : 'flex flex-wrap gap-2') : l.inline ? 'flex flex-wrap gap-x-5 gap-y-2' : 'space-y-2')}>
      {shown.map((o, i) => option(o, i))}
    </div>}
    {found?.more && <p className="muted mt-2 text-xs">{s.searchable ? t('form.searchMore') : t('form.moreAvailable')}</p>}
    {!!f.props?.grants && <Abilities props={f.props as Grants} options={f.options ?? []} chosen={chosen} />}
  </div>;
}

type Grants = { grants: Record<string, string[]>; permissions: { name: string; label: string; group: string }[]; supers?: string[] };

/** What someone can do with the roles that are ticked, and which role gives each permission. */
function Abilities({ props: p, options, chosen }: { props: Grants; options: Choice[]; chosen: string[] }) {
  const t = useT();
  const record = useContext(RecordId);
  const labelOf = (role: string) => options.find((o) => String(o.value) === role)?.label ?? role;
  if (record && p.supers?.includes(record)) return <p data-lk="abilities" className="callout tone-info mt-3 border p-3 text-sm">{t('roles.superAll')}</p>;
  const groups = new Map<string, { name: string; label: string; by: string[] }[]>();
  let count = 0;
  for (const perm of p.permissions) {
    const by = chosen.filter((role) => p.grants[role]?.includes(perm.name));
    if (!by.length) continue;
    count++;
    groups.set(perm.group, [...(groups.get(perm.group) ?? []), { name: perm.name, label: perm.label, by: by.map(labelOf) }]);
  }
  return <details data-lk="abilities" className="choice-group mt-3">
    <summary className="cursor-pointer text-sm font-medium">{t('roles.canDo', { count })}</summary>
    {!count ? <p className="muted mt-3 text-sm">{t('roles.nothingHeld')}</p> : <div className="mt-3 space-y-3">
      {[...groups].map(([group, items]) => <div key={group}>
        <p className="muted mb-1 text-xs font-semibold uppercase tracking-wide">{group}</p>
        <ul className="space-y-1">{items.map((item) => <li key={item.name} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span>{item.label}</span>{item.by.map((role) => <span key={role} className="badge px-1.5 py-0.5 text-xs">{role}</span>)}
        </li>)}</ul>
      </div>)}
    </div>}
  </details>;
}

export { RecordId };
/** Where a stored file of a field is read: through its record, or as an upload of this visitor. */
export const fileUrl = (resource: string, key: string, path: string, baseUrl?: string, record = '') => `${base}${baseUrl ?? `/${resource}`}/files/${key}?${new URLSearchParams(record ? { path, record } : { path })}`;
const bytes = (n: number) => (n >= 1048576 ? `${+(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

/** Uploads files at once, so the form only sends their paths. */
function FileBox({ id, uploadUrl, fileBaseUrl, field: f, value, set, invalid, describedBy, required }: Props) {
  const t = useT();
  const s = f.file ?? { maxSize: 10240 }, chosen = list(value), many = !!s.multiple;
  const [busy, setBusy] = useState(0), [problem, setProblem] = useState(''), [names, setNames] = useState<Record<string, string>>({}), [over, setOver] = useState(false);
  const record = useContext(RecordId);
  const fileLink = (p: string) => (fileBaseUrl ? `${fileBaseUrl}?${new URLSearchParams(record ? { path: p, record } : { path: p })}` : undefined);
  const room = many ? (s.maxFiles ? s.maxFiles - chosen.length : Infinity) : 1;
  // A kind such as "pdf" is an extension to the browser.
  const accept = s.accept?.map((k) => (k.includes('/') || k.startsWith('.') ? k : '.' + k)).join(',');
  async function add(files: FileList | null) {
    if (!files?.length || !uploadUrl) return;
    setProblem('');
    const picked = [...files].slice(0, Math.max(0, room));
    if (files.length > picked.length) setProblem(t('form.maxFiles', { count: s.maxFiles ?? 0 }));
    let now = many ? chosen : [];
    for (const file of picked) {
      if (file.size > s.maxSize * 1024) { setProblem(t('form.fileTooLarge', { name: file.name, max: bytes(s.maxSize * 1024) })); continue; }
      const body = new FormData();
      body.append('file', file);
      setBusy((n) => n + 1);
      try {
        const done = await api<{ value: string; name: string }>(uploadUrl, 'POST', body);
        setNames((old) => ({ ...old, [done.value]: done.name }));
        now = many ? [...now, done.value] : [done.value];
        set(many ? now : done.value);
      } catch (e) {
        setProblem(e instanceof ApiError && e.errors.file ? e.errors.file.join(' ') : fail(e));
      } finally {
        setBusy((n) => n - 1);
      }
    }
  }
  const drop = (p: string) => set(many ? chosen.filter((x) => x !== p) : '');
  return <div data-lk="files" className="space-y-2">
    {chosen.length > 0 && <ul className="space-y-2">
      {chosen.map((p) => <li key={p} data-lk="file" className="file-item flex items-center gap-3">
        {s.image && fileBaseUrl && <img src={fileLink(p)} alt="" className="picture size-12 rounded object-cover" />}
        <a href={fileLink(p)} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate text-sm underline">{names[p] ?? p.split('/').pop()}</a>
        <button type="button" data-lk="remove-file" className="row-btn danger" onClick={() => drop(p)}>{t('form.remove')}</button>
      </li>)}
    </ul>}
    {room > 0 && <label data-lk="dropzone" data-over={over || undefined} className="dropzone frame flex cursor-pointer flex-col items-center gap-1 px-4 py-6 text-center text-sm"
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
      <Icon name="upload" className="muted mb-1 size-6" />
      <span><span className="font-semibold underline-offset-2 hover:underline">{t(many ? 'form.chooseFiles' : 'form.chooseFile')}</span> {t(many ? 'form.dragFiles' : 'form.dragFile')}</span>
      <span className="muted text-xs">{many && s.maxFiles ? t('form.maxFilesLimit', { count: s.maxFiles }) + ' · ' : ''}{t('form.maxSizeLimit', { size: bytes(s.maxSize * 1024) })}{chosen.length && !many ? ' · ' + t('form.replaceFileNote') : ''}</span>
      <input id={id} type="file" className="sr-only" accept={accept} multiple={many} aria-invalid={invalid} aria-describedby={describedBy} aria-required={required && !chosen.length || undefined}
        onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
    </label>}
    {!!busy && <p role="status" className="muted text-sm">{t('form.uploading')}</p>}
    {problem && <p role="alert" data-lk="file-error" className="danger text-sm">{problem}</p>}
  </div>;
}

const supportsFieldSizing = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('field-sizing', 'content');

function AutosizeTextarea({ id, field: f, value, set, invalid, describedBy, required }: {
  id: string; field: Field; value: string; set: (v: string) => void; invalid: boolean; describedBy?: string; required: boolean;
}) {
  const l = f.look ?? {};
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !l.autosize || supportsFieldSizing) return;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) el.style.height = `${el.scrollHeight}px`;
  }, [value, l.autosize]);

  return <textarea ref={ref} id={id} className={'input' + (l.autosize ? ' autosize' : '')} rows={l.rows ?? 3} value={value} placeholder={l.placeholder} readOnly={l.readOnly} minLength={l.minLength} maxLength={l.maxLength} autoCapitalize={l.autocapitalize} autoComplete={l.autocomplete}
    aria-invalid={invalid} aria-describedby={describedBy} aria-required={required || undefined} onChange={(e) => set(e.target.value)} />;
}

/** Every error of the form, by its path, for the fields inside a list: `items.1.sku` is drawn under the second row's SKU. */
export const FormErrors = createContext<Record<string, string[]>>({});

function Control(p: Props) {
  const { id, url, field: f, value, set, invalid, describedBy, required, labelledBy } = p, l = f.look ?? {};
  const formErrors = useContext(FormErrors);
  if (f.type === 'file') return <FileBox {...p} />;
  if (f.type === 'tags') return <TagsInput id={id} value={list(value)} set={(v) => set(v)} invalid={invalid} describedBy={describedBy} required={required} readOnly={l.readOnly} placeholder={l.placeholder} color={l.color} separator={l.separator} suggestions={l.suggestions} maxItems={l.maxItems} />;
  if (f.type === 'keyvalue') {
    const map = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, string>) : {};
    return <KeyValue id={id} value={map} set={(v) => set(v)} invalid={invalid} describedBy={describedBy} labelledBy={labelledBy} readOnly={l.readOnly} keyLabel={l.keyLabel} valueLabel={l.valueLabel} keyPlaceholder={l.keyPlaceholder} valuePlaceholder={l.valuePlaceholder} addLabel={l.addLabel} editableKeys={l.editableKeys} editableValues={l.editableValues} reorderable={l.reorderable} minItems={l.minItems} maxItems={l.maxItems} />;
  }
  if (f.type === 'repeater') {
    const subFields = l.fields ?? [];
    const rows = Array.isArray(value) ? (value as RepeaterItem[]) : [];
    const makeItem = (): RepeaterItem => Object.fromEntries(subFields.map((cf) => [cf.key, toForm(cf, cf.default, () => {})]));
    return <Repeater id={id} fields={subFields} value={rows} set={(v) => set(v)} makeItem={makeItem} invalid={invalid} describedBy={describedBy} labelledBy={labelledBy} readOnly={l.readOnly} columns={l.columns} itemLabel={l.itemLabel} addLabel={l.addLabel} collapsible={l.collapsible} collapsed={l.collapsed} cloneable={l.cloneable} reorderable={l.reorderable} table={l.table} minItems={l.minItems} maxItems={l.maxItems}
      renderField={({ field: cf, id: cfId, errorId: cfErrId, value: cfVal, item, index, compact, onChange }) => {
        if (!holds(cf.visibleWhen, item as Vals)) return null;
        const viewField = compact ? { ...cf, look: { ...cf.look, hiddenLabel: true } } : cf;
        const normalized = cfVal === undefined ? toForm(cf, cf.default, () => {}) : (cfVal as Val);
        const path = `${f.key}.${index}.${cf.key}`;
        return <FieldView id={cfId} errorId={cfErrId} errorFor={path} errors={formErrors[path]} url={url ? `${url}/${cf.key}` : ''} field={viewField} value={normalized} values={item as Vals} disabled={l.readOnly} onKnown={() => {}} set={(next) => onChange(next)} />;
      }} />;
  }
  if (f.type === 'slider') {
    const min = l.min !== undefined ? Number(l.min) : 0;
    const max = l.max !== undefined ? Number(l.max) : 100;
    const step = l.step !== undefined ? Number(l.step) : 1;
    const val: string | [string, string] = l.range
      ? (Array.isArray(value) ? [String(value[0] ?? min), String(value[1] ?? max)] : [String(min), String(max)])
      : text(value);
    return <Slider id={id} label={f.label} value={val} set={(v) => set(v)} min={Number.isFinite(min) ? min : 0} max={Number.isFinite(max) ? max : 100} step={Number.isFinite(step) && step > 0 ? step : 1} range={l.range} marks={l.marks} color={l.color} prefix={l.prefix} suffix={l.suffix} readOnly={l.readOnly} invalid={invalid} describedBy={describedBy} labelledBy={labelledBy} />;
  }
  if (f.type === 'code') return <CodeEditor id={id} value={text(value)} set={(v) => set(v)} invalid={invalid} describedBy={describedBy} required={required} readOnly={l.readOnly} placeholder={l.placeholder} language={l.language} wrap={l.wrap} minHeight={l.minHeight} maxHeight={l.maxHeight} />;
  if (f.type === 'markdown') return <MarkdownEditor id={id} value={text(value)} set={(v) => set(v)} invalid={invalid} describedBy={describedBy} required={required} readOnly={l.readOnly} placeholder={l.placeholder} toolbar={l.toolbar} minHeight={l.minHeight} maxHeight={l.maxHeight} />;
  if (f.type === 'otp') return <OneTimeCode id={id} value={text(value)} set={(v) => set(v)} length={l.length} numeric={l.numeric} submitOnCompletion={l.submitOnCompletion} readOnly={l.readOnly} invalid={invalid} describedBy={describedBy} required={required} />;
  if (f.type === 'rich') return <RichEditor id={id} value={String(value)} set={(v) => set(v)} invalid={invalid} describedBy={describedBy} labelledBy={labelledBy} required={required} readOnly={l.readOnly} placeholder={l.placeholder} toolbar={l.toolbar} minHeight={l.minHeight} maxHeight={l.maxHeight} />;
  if (f.type === 'date' || f.type === 'datetime') {
    // A moment's limits are in UTC, the picker is in this person's time.
    const limit = (v: unknown) => (v === undefined || v === null ? undefined : f.type === 'datetime' ? local(String(v)) : String(v));
    return <DatePicker id={id} value={String(value)} time={f.type === 'datetime'} seconds={l.seconds} min={limit(l.min)} max={limit(l.max)} invalid={invalid} describedBy={describedBy}
      required={required} labelledBy={p.labelledBy} placeholder={l.placeholder} disabled={l.readOnly} onChange={(v) => set(v)} />;
  }
  if (f.type === 'select') return <FieldSelect id={id} url={url} options={f.options} settings={f.select} value={list(value)} invalid={invalid} describedBy={describedBy} onKnown={p.onKnown} onChange={(v) => set(f.select?.multiple ? v : v[0] ?? '')} />;
  if (options(f)) return <Choices {...p} />;
  if (check(f)) return <input id={id} type="checkbox" role={f.type === 'toggle' ? 'switch' : undefined} checked={value === 'true'} aria-invalid={invalid} aria-describedby={describedBy} aria-required={required || undefined} onChange={(e) => set(e.target.checked ? 'true' : 'false')}
    className={f.type === 'toggle' ? `switch on-${l.onColor ?? 'primary'} off-${l.offColor ?? 'gray'}` : 'check'} />;
  if (f.type === 'textarea') return <AutosizeTextarea id={id} field={f} value={String(value)} set={(v) => set(v)} invalid={invalid} describedBy={describedBy} required={required} />;
  const Part = fieldPart(f.type), plain = <TextBox {...p} />;
  return Part ? <Guard fallback={plain}><Part id={id} value={String(value)} invalid={invalid} describedBy={describedBy} props={f.props ?? {}} onChange={(v) => set(String(v))} /></Guard> : plain;
}

type View = Omit<Props, 'invalid' | 'describedBy' | 'required' | 'labelledBy'> & { errors?: string[]; errorId: string; values: Vals; disabled?: boolean; children?: ReactNode;
  /** The path of the input that the error is for, such as `items.1.sku`; the field's key by default. */ errorFor?: string };

function DefaultField({ field: f, id, errorId, value, errors, disabled, required, children }: Parts['field'] & { body: ReactNode }) {
  return <div data-lk="field" data-name={f.key} data-type={f.type} data-disabled={disabled || undefined} data-invalid={!!errors || undefined} data-required={required || undefined}>{disabled ? <fieldset disabled className="min-w-0">{children}</fieldset> : children}</div>;
}

/** A field with its label, help and error. */
export function FieldView({ errors, errorId, errorFor, values, disabled, children, ...p }: View) {
  const { field: f, id } = p, l = f.look ?? {};
  if (f.type === 'hidden') return null;
  const required = !!l.required || (!!f.requiredWhen?.length && holds(f.requiredWhen, values));
  const group = (options(f) && f.type !== 'select') || f.type === 'keyvalue' || f.type === 'repeater' || (f.type === 'slider' && !!l.range), beside = check(f) && !l.labelAbove, bad = !!errors;
  const about = [l.hint && id + '-hint', l.helper && id + '-help', bad && errorId].filter(Boolean).join(' ') || undefined;
  const star = required && <span data-lk="required" aria-hidden="true" className="danger"> *</span>;
  const name = group ? <span data-lk="label" id={id + '-label'} className="text-sm font-medium">{f.label}{star}</span> : <label data-lk="label" id={id + '-label'} htmlFor={id} className={'text-sm font-medium ' + (beside ? 'cursor-pointer' : '')}>{f.label}{star}</label>;
  const hint = l.hint && <span data-lk="hint" id={id + '-hint'} className="muted ml-auto text-xs">{l.hint}</span>;
  const own = { ...p, invalid: bad, describedBy: about, required, labelledBy: id + '-label' };
  // The field's own `.component(...)` draws the input (LA-306); Larakit keeps the label, helper and error.
  const control = f.component
    ? <PartOf name={f.component} data={f.props ?? {}} partKey={f.partKey ?? f.key} Default={KitDefault}
        props={{ value: p.value, set: (v: unknown) => p.set(v as Val), field: f, id, invalid: bad, describedBy: about, required, disabled: !!l.readOnly,
          options: p.url || undefined, api: p.api, path: f.key, __own: Control, __kit: own } as never} />
    : <Control {...own} />;
  const help = <>{l.helper && <p data-lk="helper" id={id + '-help'} className="muted mt-1 text-xs">{l.helper}</p>}{children}{bad && <p id={errorId} data-lk="error" data-error-for={errorFor ?? f.key} className="danger mt-1 text-sm">{errors.join(' ')}</p>}</>;
  const body = beside ? <><div className="flex items-center gap-2">{control}<span className={l.hiddenLabel ? 'sr-only' : ''}>{name}</span>{hint}</div>{help}</>
    : <div className={l.inlineLabel ? 'inline-label' : ''}><div className={l.hiddenLabel && !hint ? 'sr-only' : 'mb-1 flex flex-wrap items-baseline gap-x-2'}><span className={l.hiddenLabel ? 'sr-only' : ''}>{name}</span>{hint}</div><div className="min-w-0">{control}{help}</div></div>;
  const locked = disabled || (!!f.disabledWhen?.length && holds(f.disabledWhen, values));
  return <Slot part="field" own={DefaultField as React.ComponentType<Parts['field']>} props={{ field: f, id, errorId, value: p.value, errors, disabled: locked, required, children: body }} />;
}
