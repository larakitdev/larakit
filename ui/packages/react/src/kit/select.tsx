import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { NewOption } from './create';
import { usePopoverPosition } from './hooks';
import { useT } from './i18n';
import { Icon } from './icons';
import { InlineSkeleton, useDelayed } from './loading';
import { api, fail, type Choice, type Choosing } from './api';

/** The record a form shows, so that its files and labels are read through it. */
export const RecordId = createContext('');

type Answer = { options: Choice[]; more: boolean };
type Load = (query: string, signal: AbortSignal) => Promise<Answer>;
type Props = {
  id?: string; label?: string; value: string[]; onChange: (value: string[]) => void;
  options: Choice[]; settings?: Choosing; chosen: (value: string) => string; load?: Load; create?: (typed: string) => void;
  invalid?: boolean; describedBy?: string; className?: string;
};

const key = (c: Choice) => String(c.value);
// The four kinds of i count as one letter, as on the server.
const fold = (s: string) => s.replace(/[Iİı]/g, 'i').toLowerCase().replace(/̇/g, '');
const SHOWN = 200;

const NEW = '\0new';

/** A select with search, groups and several values. */
export function Select({ id, label, value, onChange, options, settings = {}, chosen, load, create, invalid, describedBy, className = '' }: Props) {
  const t = useT();
  const { multiple, searchable, clearable, maxItems, placeholder = t('form.selectPlaceholder') } = settings;
  const own = useId(), list = own + 'list';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState<string>(); // the value that the arrow keys are on
  const [found, setFound] = useState<Answer>();
  const [problem, setProblem] = useState('');
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), input = useRef<HTMLInputElement>(null), popup = useRef<HTMLDivElement>(null);
  const dragging = useRef<string | undefined>(undefined);
  const typed = useRef({ text: '', time: 0 });

  useEffect(() => {
    if (!open || !load) return;
    const stop = new AbortController();
    setFound(undefined); setProblem('');
    const timer = setTimeout(() => load(query.trim(), stop.signal).then(setFound).catch((e) => stop.signal.aborted || setProblem(fail(e))), query ? 250 : 0);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [open, query]);

  const words = fold(query.trim());
  const matches = load ? found?.options ?? [] : words ? options.filter((o) => fold([o.label, o.description, o.group].join(' ')).includes(words)) : options;
  const shown = matches.slice(0, SHOWN);
  const more = load ? !!found?.more : matches.length > SHOWN;
  const full = !!multiple && !!maxItems && value.length >= maxItems;
  const off = (o: Choice) => !!o.disabled || (full && !value.includes(key(o)));
  // The last row adds an option. It is there with the others, so the arrow keys reach it.
  const adding: Choice | undefined = create && !full && (!load || found || problem) ? { value: NEW, label: query.trim() ? t('form.newQuoted', { query: query.trim() }) : t('table.new') } : undefined;
  const usable = [...shown.filter((o) => !off(o)), ...(adding ? [adding] : [])];
  const active = usable.find((o) => key(o) === at) ?? (searchable ? usable[0] : undefined);
  const optionId = (o: Choice) => own + 'o' + (o === adding ? 'new' : shown.indexOf(o));
  const wait = useDelayed(!!(open && load && !found));

  const show = (start = '') => {
    if (open) return;
    setQuery(start); setAt(value[0]); setOpen(true);
  };
  const hide = (focus = true) => { setOpen(false); setQuery(''); if (focus) button.current?.focus(); };
  const pick = (o: Choice) => {
    if (off(o)) return;
    if (o === adding) { const typed = query.trim(); hide(); return create!(typed); }
    const v = key(o);
    if (!multiple) { onChange([v]); return hide(); }
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    setAt(v);
  };
  const reorder = (over: string) => {
    const from = dragging.current;
    if (!from || from === over) return;
    const next = [...value], a = next.indexOf(from), b = next.indexOf(over);
    if (a < 0 || b < 0) return;
    next.splice(a, 1);
    next.splice(b, 0, from);
    onChange(next);
  };

  usePopoverPosition({
    open,
    anchor: () => box.current,
    panel: popup,
    width: (r) => Math.min(Math.max(r.width, 176), innerWidth - 16),
    margin: 8,
    flipThreshold: 232,
    gap: 4,
    align: 'start',
    minHeight: 120,
    maxHeight: 340,
    heightOffset: 12,
  });

  // The popup is in the browser's top layer, so a dialog can't cut it off.
  useLayoutEffect(() => {
    if (!open) return;
    const pop = popup.current!, near = box.current!;
    pop.showPopover();
    if (searchable) input.current?.focus();
    const away = (e: Event) => { const t = e.target as Node; if (!near.contains(t) && !pop.contains(t)) { setOpen(false); setQuery(''); } };
    document.addEventListener('pointerdown', away, true);
    return () => { document.removeEventListener('pointerdown', away, true); };
  }, [open]);
  useEffect(() => { if (open && active) document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' }); }, [open, active && key(active), shown.length]);

  const move = (to: number) => { if (usable.length) setAt(key(usable[Math.max(0, Math.min(usable.length - 1, to))])); };
  const keys = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    const on = active ? usable.indexOf(active) : -1, typing = e.target === input.current;
    const letter = e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (e.key === 'Escape') { if (!open) return; e.preventDefault(); e.stopPropagation(); return hide(); }
    // With several values there are buttons below the list, and Tab goes to them.
    if (e.key === 'Tab') { if (open && !multiple) hide(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as Element).closest('[data-lk=options] button, [data-lk=clear]')) return;
    if (e.key === 'Backspace' && multiple && value.length && (!typing || !query)) { e.preventDefault(); return onChange(value.slice(0, -1)); }
    if (e.key === 'Delete' && clearable && !typing && value.length) return onChange([]);
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); }
      else if (letter && searchable) { e.preventDefault(); show(e.key); }
      else if (letter) { show(); jump(e.key); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(on + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(on < 0 ? usable.length - 1 : on - 1); }
    else if (e.key === 'PageDown') { e.preventDefault(); move(on + 8); }
    else if (e.key === 'PageUp') { e.preventDefault(); move(on - 8); }
    else if (!typing && e.key === 'Home') { e.preventDefault(); move(0); }
    else if (!typing && e.key === 'End') { e.preventDefault(); move(usable.length - 1); }
    else if (e.key === 'Enter' || (!typing && e.key === ' ')) { e.preventDefault(); if (active) pick(active); }
    else if (!typing && letter) jump(e.key);
  };
  // Typing the start of a label goes to it.
  const jump = (letter: string) => {
    const t = typed.current, now = Date.now();
    t.text = now - t.time > 700 ? letter : t.text + letter; t.time = now;
    const hit = usable.find((o) => fold(o.label).startsWith(fold(t.text)));
    if (hit) setAt(key(hit));
  };
  const control = { role: 'combobox', 'aria-haspopup': 'listbox' as const, 'aria-expanded': open, 'aria-controls': open ? list : undefined, 'aria-activedescendant': open && active ? optionId(active) : undefined };
  const empty = value.length === 0;
  const note = problem ? <p role="alert" className="danger px-3 py-2 text-sm">{problem}</p>
    : load && !found ? (wait ? <InlineSkeleton /> : null)
    : shown.length === 0 ? <p role="status" className="muted px-3 py-2 text-sm">{words ? t('table.empty') : t('form.noOptions')}</p> : null;
  const groups = [...new Set(shown.map((o) => o.group ?? ''))];
  const row = (o: Choice) => {
    const on = value.includes(key(o));
    return <div key={key(o)} id={optionId(o)} role="option" aria-selected={on} aria-disabled={off(o) || undefined} data-lk="option" data-active={o === active || undefined}
      className="option flex items-start gap-2 px-3 py-2 text-sm" onPointerMove={() => off(o) || setAt(key(o))} onClick={() => pick(o)}>
      <span className="min-w-0 flex-1"><span className="block break-words">{o.label}</span>{o.description && <span className="block text-xs opacity-70">{o.description}</span>}</span>
      <span className={'mt-0.5 ' + (on ? '' : 'invisible')}><Icon name="check" className="size-4" /></span>
    </div>;
  };
  return (
    <div ref={box} data-lk="select" data-open={open || undefined} aria-invalid={invalid || undefined} className={'input flex items-center gap-1 !p-0 ' + className} onKeyDown={keys}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 self-stretch">
        {multiple && value.map((v) => <span key={v} data-lk="chip" draggable={value.length > 1} onDragStart={(e) => { dragging.current = v; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', v); }} onDragOver={(e) => { if (dragging.current) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } }} onDrop={(e) => { e.preventDefault(); reorder(v); }} onDragEnd={() => { dragging.current = undefined; }} className="badge ml-1 flex max-w-full cursor-grab items-center gap-1 py-0.5 pr-1 pl-2 text-sm first:ml-2 active:cursor-grabbing"><span className="truncate">{chosen(v)}</span>
          <button type="button" tabIndex={-1} aria-label={t('form.removeItem', { label: chosen(v) })} className="chip-remove" onClick={() => { onChange(value.filter((x) => x !== v)); button.current?.focus(); }}><Icon name="x" className="size-4" /></button></span>)}
        <button ref={button} type="button" id={id} {...(searchable ? { role: 'combobox', 'aria-haspopup': 'dialog' as const, 'aria-expanded': open, 'aria-controls': open ? own + 'pop' : undefined } : control)} aria-label={label} aria-invalid={invalid || undefined} aria-describedby={describedBy}
          className={'min-h-10 min-w-12 flex-1 truncate py-2 text-left focus-visible:outline-none ' + (multiple && !empty ? 'pl-1' : 'pl-3')} onClick={() => (open ? hide() : show())}>
          {multiple ? (empty ? <span className="muted">{placeholder}</span> : <span className="sr-only">{value.map(chosen).join(', ')}</span>) : empty ? <span className="muted">{placeholder}</span> : chosen(value[0])}
        </button>
      </div>
      {clearable && !empty && <button type="button" data-lk="clear" aria-label={t('table.clear')} className="icon-btn" onClick={() => { onChange([]); button.current?.focus(); }}><Icon name="x" className="size-4" /></button>}
      <span aria-hidden="true" className={'muted mr-3 transition-transform motion-reduce:transition-none ' + (open ? 'rotate-180' : '')} onClick={() => (open ? hide() : show())}><Icon name="down" className="size-4" /></span>
      {open && <div ref={popup} id={own + 'pop'} role={searchable ? 'dialog' : undefined} aria-label={searchable ? label ?? placeholder : undefined} popover="manual" data-lk="options" className="popup surface border shadow-lg" onBlur={(e) => { const to = e.relatedTarget as Node | null; if (to && !popup.current?.contains(to) && !box.current?.contains(to)) hide(false); }}>
        {searchable && <div className="border-b"><input ref={input} {...control} aria-label={t('search.label')} aria-autocomplete="list" autoComplete="off" className="search w-full px-3 py-2.5 text-sm" placeholder={t('search.label')} value={query} onChange={(e) => { setQuery(e.target.value); setAt(undefined); }} /></div>}
        <div id={list} role="listbox" aria-label={label ?? t('form.options')} aria-multiselectable={multiple || undefined} className="min-h-0 flex-1 overflow-y-auto p-1" onPointerDown={(e) => e.preventDefault()}>
          {groups.map((g) => {
            const rows: ReactNode = shown.filter((o) => (o.group ?? '') === g).map(row);
            return g ? <div key={g} role="group" aria-label={g}><p aria-hidden="true" data-lk="group" className="muted px-3 pt-2 pb-1 text-xs font-semibold">{g}</p>{rows}</div> : <div key="" role="presentation">{rows}</div>;
          })}
          {adding && <div role="presentation" className="sticky -bottom-1 surface-fill"><div id={optionId(adding)} role="option" aria-selected={false} data-lk="new-option" data-active={adding === active || undefined} className="option flex items-center gap-2 px-3 py-2 text-sm"
            onPointerMove={() => setAt(NEW)} onClick={() => pick(adding)}><Icon name="plus" className="size-4" /><span className="min-w-0 break-words">{adding.label}</span></div></div>}
        </div>
        {note}
        {more && <p className="muted border-t px-3 py-2 text-xs">{t('form.moreOptions')}</p>}
        {multiple && <div className="flex items-center gap-3 border-t px-3 py-2 text-xs">
          <span role="status" className="muted mr-auto">{t('form.chosenCount', { count: maxItems ? `${value.length} / ${maxItems}` : value.length })}</span>
          {!load && !maxItems && <button type="button" data-lk="all" className="underline" onClick={() => onChange([...new Set([...value, ...matches.filter((o) => !o.disabled).map(key)])])}>{t('form.all')}</button>}
          {!empty && <button type="button" data-lk="none" className="underline" onClick={() => onChange([])}>{t('form.none')}</button>}
        </div>}
      </div>}
    </div>
  );
}

/** The select of a form field: the options come with the field or from the server. */
export function FieldSelect({ url, options = [], settings = {}, value, onKnown, ...rest }: Omit<Props, 'options' | 'chosen' | 'load'> & { url: string; options?: Choice[]; onKnown: (c: Choice[]) => void }) {
  const t = useT();
  const [known, learn] = useLabels(url, options, settings, value, onKnown);
  const chosen = (v: string) => known[v] ?? v;
  const [typed, setTyped] = useState<string>();
  if (settings.native) return (
    <select id={rest.id} className="input" aria-invalid={rest.invalid} aria-describedby={rest.describedBy} value={value[0] ?? ''} onChange={(e) => rest.onChange(e.target.value ? [e.target.value] : [])}>
      {(settings.clearable || !value.length) && <option value="">{settings.placeholder ?? t('form.selectPlaceholder')}</option>}
      {!!value.length && !options.some((o) => key(o) === value[0]) && <option>{value[0]}</option>}
      {[...new Set(options.map((o) => o.group ?? ''))].map((g) => {
        const rows = options.filter((o) => (o.group ?? '') === g).map((o) => <option key={key(o)} value={key(o)} disabled={o.disabled}>{o.label}</option>);
        return g ? <optgroup key={g} label={g}>{rows}</optgroup> : rows;
      })}
    </select>
  );
  const load: Load | undefined = settings.remote ? async (query, signal) => {
    const answer = await api<Answer>(`${url}?${new URLSearchParams({ search: query })}`, 'GET', undefined, signal);
    learn(answer.options);
    return answer;
  } : undefined;
  return <>
    <Select {...rest} value={value} options={options} settings={settings} chosen={chosen} load={load} create={settings.create && setTyped} />
    {settings.create && typed !== undefined && <NewOption url={url} fields={settings.create.fields} typed={typed} close={(made) => {
      setTyped(undefined);
      if (made) { learn([made]); rest.onChange(settings.multiple ? [...value, key(made)] : [key(made)]); }
    }} />}
  </>;
}

/** Labels for values, also for ones that no search has brought yet. */
export function useLabels(url: string, options: Choice[], settings: Choosing, value: string[], onKnown?: (c: Choice[]) => void) {
  const [extra, setExtra] = useState<Record<string, string>>({});
  // Someone who only looks at a record gets the labels through it.
  const record = useContext(RecordId);
  const known = { ...extra, ...labelsOf(options) };
  const learn = (list: Choice[]) => { onKnown?.(list); setExtra((old) => ({ ...old, ...labelsOf(list) })); };
  const missing = settings.remote ? value.filter((v) => !(v in known)) : [];
  useEffect(() => {
    if (!missing.length) return;
    const stop = new AbortController();
    // Without an answer the value itself is shown.
    askLabels(url, missing, record, stop.signal).then(learn).catch(() => {});
    return () => stop.abort();
  }, [missing.join('\n')]);
  return [known, learn] as const;
}

/** A select whose values are shown by their labels. */
type Shown = { url: string; options?: Choice[]; settings?: Choosing; value: string[] };

/**
 * Labels for the values of several selects, such as one field in every row of a repeater. Each
 * address is asked once for all its values, not once per select that shows them.
 */
export function useLabelsOf(selects: Shown[]) {
  const [extra, setExtra] = useState<Record<string, Record<string, string>>>({});
  const record = useContext(RecordId);
  const known = (s: Shown) => ({ ...extra[s.url], ...labelsOf(s.options ?? []) });
  const asked = selects.filter((s) => s.settings?.remote).map((s) => ({ ...s, value: [...new Set(s.value)] }));
  // Only the addresses and their values ask again: an answer for one select must not cancel another's question.
  useEffect(() => {
    const stop = new AbortController();
    for (const s of asked) {
      const missing = s.value.filter((v) => !(v in known(s)));
      if (!missing.length) continue;
      // Without an answer the value itself is shown.
      askLabels(s.url, missing, record, stop.signal).then((options) => setExtra((old) => ({ ...old, [s.url]: { ...old[s.url], ...labelsOf(options) } }))).catch(() => {});
    }
    return () => stop.abort();
  }, [JSON.stringify(asked.map((s) => [s.url, s.value])), record]);
  return known;
}

const labelsOf = (options: Choice[]) => Object.fromEntries(options.map((o) => [key(o), o.label]));

/** Asks the server for the choices of values, in parts as large as it takes. */
async function askLabels(url: string, values: string[], record: string, signal: AbortSignal) {
  const parts = [];
  for (let i = 0; i < values.length; i += SHOWN) parts.push(values.slice(i, i + SHOWN));
  const answers = await Promise.all(parts.map((part) => {
    const query = new URLSearchParams([...part.map((v) => ['value', v]), ...(record ? [['record', record]] : [])]);
    return api<Answer>(`${url}?${query}`, 'GET', undefined, signal);
  }));
  return answers.flatMap((a) => a.options);
}

export function Labels({ url, options = [], settings = {}, value }: { url: string; options?: Choice[]; settings?: Choosing; value: string[] }) {
  const [known] = useLabels(url, options, settings, value);
  return <>{value.map((v) => known[v] ?? v).join(', ')}</>;
}
