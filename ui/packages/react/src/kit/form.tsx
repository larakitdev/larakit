import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Breadcrumb, Btn, Modal, modalWidthClass, PageHeader } from './button';
import { api, ApiError, base, currentPanelPath, fail, list, loginOf, type Choice, type Field, type Layout, type Place, type RecordData, type Resource, type Row } from './api';
import { Entry, one, titleOf } from './entry';
import { useT } from './i18n';
import { InfolistView, resolveInfolist } from './infolist';
import { Loading, useDelayed } from './loading';
import { say, sure } from './notice';
import { RenderHook, Slot } from './plugins';
import { RelationManagers } from './relations';
import { FieldView, FormErrors, holds, RecordId, toForm, toSend, type Known, type Val, type Vals } from './field';
import { filterVisiblePlaces, FormAlerts } from './form-shared';
import { Fields } from './layout';
import { Labels } from './select';

const same = (a?: Val, b?: Val) => JSON.stringify(a) === JSON.stringify(b);

/** A record as the JSON endpoint and the page's modal give it. */
type Loaded = RecordData & { cells?: Record<string, unknown>; can?: { update?: boolean; actions?: string[] }; affects?: number };

const FieldContext = createContext<(name: string) => ReactNode>(() => null);
const FormField = ({ name }: { name: string }) => useContext(FieldContext)(name);

/** Creates a record, or edits one. With `view` it only shows it, and offers to edit when the visitor may. */
export function Form({ resource, layout, id, close, saved, view, edit, run, show, baseUrl, record, only }: { resource: Resource; layout: Layout['form']; id: string | null; close: (saved: boolean, id?: string) => void; saved?: () => void; view?: boolean; edit?: () => void;
  /** Draws only these fields, by key. The others keep their values and are saved as they were. */ only?: string[];
  /** Runs one of the record's actions, from the top of its page. */ run?: (name: string, row: Row) => void; /** Opens the record's view page. */ show?: () => void; baseUrl?: string;
  /** The record as the page came with it, so the form shows at once, on the server too, without asking again. */
  record?: Loaded }) {
  const t = useT();
  const prefix = baseUrl ?? `/${resource.name}`;
  // Values are text here. What the server sent goes back as it came, such as a number.
  const raw = useRef<Record<string, Known>>({});
  const know = (field: string, shown: string, own: unknown) => { (raw.current[field] ??= {})[shown] = own; };
  const mode = id === null ? 'create' : 'edit', fields = resource.fields.filter((f) => !f.hiddenOn?.includes(mode));
  const strings = (v: Record<string, unknown>): Vals => Object.fromEntries(fields.map((f) => {
    const sent = v[f.key] !== undefined;
    return [f.key, toForm(f, sent ? v[f.key] : id === null ? f.default : undefined, (shown, own) => { if (sent || !Array.isArray(f.default) && typeof f.default !== 'string') know(f.key, shown, own); })];
  }));
  const [seed] = useState(() => (record && id !== null ? strings(record.values ?? {}) : id === null ? strings({}) : undefined));
  const [values, setValues] = useState<Vals | undefined>(seed);
  const [rawValues, setRawValues] = useState<Record<string, unknown> | undefined>(record?.values);
  const [infolistData, setInfolistData] = useState<Record<string, unknown> | undefined>(record?.infolist);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [version, setVersion] = useState<string | undefined>(record?.version);
  const [was, setWas] = useState<Record<string, Val>>(seed ?? {}); // what the server held when we last looked
  const [theirs, setTheirs] = useState<Record<string, Val>>({}); // fields both people changed
  const [problem, setProblem] = useState('');
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  const [editable, setEditable] = useState(!!record?.can?.update);
  const [cells, setCells] = useState<Record<string, unknown> | undefined>(record?.cells);
  const [affects, setAffects] = useState<number | undefined>(record?.affects);
  const [allowed, setAllowed] = useState<string[]>(record?.can?.actions ?? []);
  const again = useRef(false); // Save and create another
  const url = prefix + (id === null ? '' : '/' + encodeURIComponent(id));
  useEffect(() => {
    const start = (v: Record<string, unknown>) => { const s = strings(v); setValues(s); setWas(s); };
    if (seed) return;
    api<Loaded>(url).then((r) => {
      const rv = r.values ?? {};
      setRawValues(rv);
      setInfolistData(r.infolist);
      start(rv);
      setVersion(r.version);
      setEditable(!!r.can?.update);
      setCells(r.cells);
      setAffects(r.affects);
      setAllowed(r.can?.actions ?? []);
    }).catch((e) => { setProblem(fail(e)); setLogin(loginOf(e)); });
  }, []);
  const body = () => Object.fromEntries(fields.map((f) => [f.key, toSend(f, values![f.key], raw.current[f.key])]));
  // Someone else saved first. Keep what this person changed, take the rest from the server,
  // and show the other value where both changed a field. Nothing is saved until Save is pressed again.
  const merge = (now: RecordData) => {
    const next = strings(now.values), mine = { ...values }, both: Record<string, Val> = {};
    for (const k of Object.keys(next)) {
      if (same(mine[k], was[k])) mine[k] = next[k];
      else if (!same(next[k], was[k]) && !same(next[k], mine[k])) both[k] = next[k];
    }
    // A field that is still in question from an earlier conflict stays so.
    for (const k of Object.keys(theirs)) if (!(k in both) && !same(mine[k], next[k])) both[k] = next[k];
    setValues(mine); setWas(next); setTheirs(both); setVersion(now.version);
    setProblem(Object.keys(both).length ? t('form.conflictCheckFields') : t('form.conflictApplied'));
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (view || busy) return;
    // A list that asks first says what changes before it is saved.
    if (id !== null && values) {
      const changes = fields.filter((f) => f.look?.confirmChanges).map((f) => ({ f, ...difference(f, list(was[f.key]), list(values[f.key])) })).filter((c) => c.added.length || c.removed.length);
      if (changes.length && !await sure(t('form.saveSure'), t('form.save'), false, <Changes changes={changes} affects={affects} />)) return;
    }
    setBusy(true); setErrors({}); setProblem(''); setLogin('');
    try {
      const done = await api<{ id?: string }>(url, id === null ? 'POST' : 'PUT', body(), undefined, version);
      if (id === null && again.current && saved) {
        // The same form, empty again, for the next record.
        again.current = false;
        saved(); say(t('form.savedCreateAnother'));
        raw.current = {}; const s = strings({}); setValues(s); setWas(s); setBusy(false);
        const to = fields.find((f) => f.look?.autofocus)?.key ?? fields.find((f) => f.type !== 'hidden')?.key;
        if (to) setTimeout(() => document.getElementById('f-' + to)?.focus());
        return;
      }
      close(true, done.id === undefined ? undefined : String(done.id));
    }
    catch (err) {
      again.current = false;
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors);
      else if (err instanceof ApiError && err.status === 409) merge(err.data as RecordData);
      else { setProblem(fail(err)); setLogin(loginOf(err)); }
      setBusy(false);
    }
  };
  // Closing by mistake must not lose what was typed.
  const changed = !view && !!values && Object.keys(values).some((k) => !same(values[k], was[k]));
  // On a page of its own the browser may leave it: closing the tab or loading another site asks first.
  useEffect(() => {
    if (layout !== 'page' || !changed) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', stay);
    return () => removeEventListener('beforeunload', stay);
  }, [changed]);
  const leave = async () => {
    if (changed && !(await sure(t('form.discardQuestion'), t('form.discard'), true))) return;
    close(false);
  };
  const wait = useDelayed(!values && !problem);
  const shown = values ? fields.filter((f) => f.type !== 'hidden' && (!only || only.includes(f.key)) && (holds(f.visibleWhen, values) || theirs[f.key] !== undefined)) : [];
  const within = (list: Place[]): string[] => list.flatMap((p) => ('field' in p ? [p.field] : within(p.items)));
  const tree = values ? filterVisiblePlaces(resource.form?.items ?? resource.fields.map((f) => ({ field: f.key })), shown.map((f) => f.key), values, theirs) : [];
  const drawn = within(tree);
  // A replaced form may leave a field out. Its errors must still be seen.
  const [unseen, setUnseen] = useState<string[]>([]);
  useEffect(() => {
    const drawn = new Set([...document.querySelectorAll('[data-error-for]')].map((e) => e.getAttribute('data-error-for')));
    setUnseen(Object.keys(errors).filter((k) => !document.getElementById('e-' + k) && !drawn.has(k)));
  }, [errors]);
  const draw = (name: string) => {
    const f = shown.find((x) => x.key === name);
    if (!values || !f) return null;
    if (view) return <Entry resource={resource} baseUrl={prefix} field={f} value={values[f.key]} cells={cells} />;
    return <FieldView id={'f-' + f.key} errorId={'e-' + f.key} url={`${prefix}/options/${f.key}`} uploadUrl={`${prefix}/uploads/${f.key}`} fileBaseUrl={`${base}${prefix}/files/${f.key}`} api={base + prefix} field={f} value={values[f.key]} values={values} errors={errors[f.key]} disabled={view || f.disabledOn?.includes(mode)}
      set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} onKnown={(c) => c.forEach((o) => know(f.key, String(o.value), o.value))}>
      {theirs[f.key] !== undefined && <p data-lk="conflict" className="danger mt-1 text-sm">{t('form.theySaved')} {list(theirs[f.key]).length ? f.type === 'checkbox' || f.type === 'toggle' ? (theirs[f.key] === 'true' ? t('table.yes') : t('table.no')) : <Labels url={`${prefix}/options/${f.key}`} options={f.options} settings={f.select} value={list(theirs[f.key])} /> : t('form.empty')} <button type="button" className="underline" onClick={() => {
        setValues({ ...values, [f.key]: theirs[f.key] });
        setTheirs(({ [f.key]: _, ...rest }) => rest);
      }}>{t('form.useTheirs')}</button></p>}
    </FieldView>;
  };
  const ready = !!values, first = fields.find((f) => f.look?.autofocus)?.key;
  useEffect(() => { if (ready && first && !view) document.getElementById('f-' + first)?.focus(); }, [ready]);
  const several = (list: Place[]): boolean => list.some((p) => 'items' in p && ((p.columns ?? 1) > 1 || p.aside || several(p.items)));
  const useInfolist = !!(view && resource.infolist);
  const infolistRecord = { ...(cells ?? {}), ...(rawValues ?? {}), ...(infolistData ?? {}) };
  const infolistTree = useInfolist && values ? resolveInfolist(resource.infolist!, infolistRecord).tree : [];
  const wide = useInfolist
    ? resource.infolist!.width ?? ((resource.infolist!.columns ?? 1) > 1 || several(infolistTree) ? 'lg' : 'md')
    : resource.form?.width ?? ((resource.form?.columns ?? 1) > 1 || several(resource.form?.items ?? []) ? 'lg' : 'md');
  const page = layout === 'page';
  const size = modalWidthClass(wide, layout);
  const name = id === null ? '' : (cells || infolistData || rawValues) ? titleOf(resource, cells ?? infolistData ?? rawValues, id) : '';
  const heading = id === null ? t('form.createItem', { label: one(resource.label).toLocaleLowerCase() }) : view ? name || t('form.view') : name ? t('form.editItem', { name }) : t('form.edit');
  // Fields outside any section sit on a card of their own, as sections do.
  const loose = useInfolist ? infolistTree.some((p) => 'field' in p) : tree.some((p) => 'field' in p);
  const actions = id === null ? [] : resource.actions.filter((a) => allowed.includes(a.name));
  const fieldsPart = values && (useInfolist
    ? <InfolistView resource={resource} infolist={resource.infolist!} data={infolistRecord} baseUrl={prefix} />
    : <FormErrors value={errors}><FieldContext value={draw}><Slot part="form" own={Fields} props={{ resource: resource.name, id, fields: shown.filter((f) => drawn.includes(f.key)), Field: FormField, values, errors: Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, v.join(' ')])),
      layout: { columns: resource.form?.columns ?? 1, items: tree, spans: Object.fromEntries(shown.map((f) => [f.key, f.look?.span ?? 1])), wrong: Object.keys(errors) } }} /></FieldContext></FormErrors>);
  const notes = <FormAlerts problem={problem} login={login} errors={errors} hiddenErrorKeys={unseen} />;
  const drawnFields = <RecordId.Provider value={id ?? ''}>{fieldsPart}</RecordId.Provider>;
  if (page) {
    const crumb = id === null ? t('form.create') : view ? null : t('form.edit');
    const crumbs = [
      { label: resource.label, href: `${currentPanelPath()}/${resource.name}` },
      ...(id !== null ? [{ label: name || '…', href: view || !show ? undefined : '', onClick: view || !show ? undefined : show, current: !!view }] : []),
      ...(crumb ? [{ label: crumb, current: true }] : []),
    ];
    return <section data-lk="form" data-view={view || undefined} data-layout="page" aria-labelledby="form-title" className={size + ' mx-auto w-full'}>
      <PageHeader title={heading} breadcrumb={<Breadcrumb items={crumbs} />} actions={values ? <div data-lk="page-actions" className="flex flex-wrap items-center gap-2">
        {!view && show && <Btn dataLk="view" icon="eye" label={t('table.view')} onClick={show} />}
        {run && actions.map((a) => <Btn key={a.name} dataLk={'action-' + a.name} label={a.label} icon={a.icon} color={a.color} variant={a.variant} size={a.size} danger={a.danger} iconOnly={a.iconOnly} onClick={() => run(a.name, { id: id!, cells: cells ?? {}, can: { update: editable, actions: allowed }, affects })} />)}
        {view && editable && edit && <Btn dataLk="edit" variant="solid" color="primary" icon="edit" label={t('table.edit')} onClick={edit} />}
      </div> : undefined} />
      <form method="post" onSubmit={submit} noValidate className="space-y-6">
        {notes}
        {!useInfolist && <RenderHook name="form.before" className="flex flex-col gap-3" />}
        {!values && !problem && wait && <Loading kind="form" />}
        {values && (loose ? <div className="surface border p-6">{drawnFields}</div> : drawnFields)}
        {!useInfolist && <RenderHook name="form.after" className="flex flex-col gap-3" />}
        {!view && <div data-lk="form-buttons" className="flex flex-wrap items-center gap-3">
          <Btn type="submit" dataLk="save" variant="solid" color="primary" label={id === null ? t('form.create') : t('form.saveChanges')} disabled={busy || !values} />
          {id === null && saved && <Btn type="submit" dataLk="save-another" label={t('form.createAnother')} disabled={busy || !values} onClick={() => { again.current = true; }} />}
          <Btn dataLk="cancel" label={t('form.cancel')} onClick={() => void leave()} />
        </div>}
      </form>
      {id !== null && !problem && (resource.relations?.length ?? 0) > 0 && (
        <RelationManagers parentResource={resource} parentId={id} />
      )}
    </section>;
  }
  return (
    <Modal kind="form" layout={layout === 'drawer' ? 'drawer' : 'dialog'} widthClass={size} titleId="form-title" dataLk="form" dataView={view || undefined}
      onClose={() => close(false)} onCancel={() => void leave()}>
      <form method="post" onSubmit={submit} noValidate className="space-y-4">
        <h2 id="form-title" data-lk="title" className="text-lg font-semibold tracking-[-0.02em]">{heading}</h2>
        {notes}
        {!useInfolist && <RenderHook name="form.before" className="flex flex-col gap-3" />}
        {!values && !problem && wait && <Loading kind="form" />}
        {drawnFields}
        {!useInfolist && <RenderHook name="form.after" className="flex flex-col gap-3" />}
        <div className="flex flex-wrap justify-end gap-2">
          <Btn dataLk="cancel" label={view ? t('form.close') : t('form.cancel')} onClick={() => void leave()} />
          {view && editable && edit && <Btn dataLk="edit" variant="solid" color="primary" label={t('table.edit')} onClick={edit} />}
          {!view && id === null && saved && <Btn type="submit" dataLk="save-another" label={t('form.createAnother')} disabled={busy || !values} onClick={() => { again.current = true; }} />}
          {!view && <Btn type="submit" dataLk="save" variant="solid" color="primary" label={id === null ? t('form.create') : t('form.saveChanges')} disabled={busy || !values} />}
        </div>
      </form>
      {id !== null && !problem && values && (resource.relations?.length ?? 0) > 0 && (
        <RelationManagers parentResource={resource} parentId={id} />
      )}
    </Modal>
  );
}

/** The options a list gains and loses. */
const difference = (f: Field, was: string[], now: string[]) => {
  const of = (v: string): Choice => f.options?.find((o) => String(o.value) === v) ?? { value: v, label: v };
  return { added: now.filter((v) => !was.includes(v)).map(of), removed: was.filter((v) => !now.includes(v)).map(of) };
};

/** What saving changes: for each list, the options it gains and loses by group, and how many people it reaches. */
function Changes({ changes, affects }: { changes: { f: Field; added: Choice[]; removed: Choice[] }[]; affects?: number }) {
  const t = useT();
  const part = (title: string, items: Choice[], tone: string, what: string) => {
    if (!items.length) return null;
    const groups = new Map<string, string[]>();
    for (const o of items) groups.set(o.group ?? '', [...(groups.get(o.group ?? '') ?? []), o.label]);
    return <div data-lk={what} className="mb-3">
      <p className={'mb-1 font-semibold ' + tone}>{title} ({items.length})</p>
      <ul className="space-y-0.5">{[...groups].map(([g, labels]) => <li key={g}>{g && <span className="muted">{g}: </span>}{labels.join(', ')}</li>)}</ul>
    </div>;
  };
  return <>
    {changes.map(({ f, added, removed }) => <div key={f.key}>
      {changes.length > 1 && <p className="mb-1 font-medium">{f.label}</p>}
      {part(t('form.added'), added, 'tone-text-success', 'changes-added')}
      {part(t('form.removed'), removed, 'tone-text-danger', 'changes-removed')}
    </div>)}
    {!!affects && <p data-lk="changes-affects" className="muted">{t('roles.affects', { count: affects })}</p>}
  </>;
}
