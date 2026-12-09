import { createContext, useContext, useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { api, ApiError, fail, loginOf, type Field, type Place } from './api';
import { Btn } from './button';
import { FieldView, FormErrors, holds, toForm, toSend, type Vals } from './field';
import { filterVisiblePlaces, FormAlerts } from './form-shared';
import { useT } from './i18n';
import { Fields } from './layout';
import { Loading, useDelayed } from './loading';
import { say } from './notice';
import { RenderHook } from './plugins';

const PageFieldContext = createContext<(name: string) => ReactNode>(() => null);
const PageField = ({ name }: { name: string }) => useContext(PageFieldContext)(name);

/** The form of a page of the panel, such as its settings, with a Save button. */
export function PageForm({ page, fields, items, columns = 1, canSave }: { page: string; fields: Field[]; items?: Place[]; columns?: number; canSave: boolean }) {
  const t = useT();
  const own = useId(), url = `/${page}/form`;
  const [values, setValues] = useState<Vals>();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState('');
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  const showSkeleton = useDelayed(!values && !problem);
  const read = () => api<{ values: Record<string, unknown> }>(url)
    .then((d) => setValues(Object.fromEntries(fields.map((f) => [f.key, toForm(f, d.values?.[f.key] ?? f.default, () => {})]))))
    .catch((e) => { setProblem(fail(e)); setLogin(loginOf(e)); });
  useEffect(() => { read(); }, [url]);
  if (!values) return problem ? <p role="alert" data-lk="error" className="danger">{problem}</p> : showSkeleton ? <Loading kind="form" /> : null;
  const shown = fields.filter((f) => f.type !== 'hidden' && !f.hiddenOn?.includes('edit') && holds(f.visibleWhen, values));
  const tree = items?.length ? filterVisiblePlaces(items, shown.map((f) => f.key), values) : undefined;
  const hasGroups = !!tree?.some((p) => 'items' in p);
  const containerClass = hasGroups || columns > 1 ? 'max-w-5xl' : 'max-w-2xl';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !canSave) return;
    setBusy(true); setErrors({}); setProblem(''); setLogin('');
    try {
      const done = await api<{ message?: string }>(url, 'POST', Object.fromEntries(fields.map((f) => [f.key, toSend(f, values[f.key])])));
      say(done.message ?? t('form.saved'));
      await read();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors); else { setProblem(fail(err)); setLogin(loginOf(err)); }
    }
    setBusy(false);
  };
  // An error of a field that is not shown must still be seen.
  // A field inside a list shows its error on its row.
  const rest = Object.keys(errors).filter((k) => !shown.some((f) => f.key === k || f.type === 'repeater' && k.startsWith(f.key + '.')));
  const drawField = (name: string) => {
    const f = shown.find((x) => x.key === name);
    if (!f) return null;
    return <FieldView id={own + f.key} errorId={own + f.key + 'e'} url="" field={f} value={values[f.key]} values={values} errors={errors[f.key]} disabled={!canSave || !!f.disabledOn?.includes('edit')} onKnown={() => {}} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />;
  };
  const alerts = <FormAlerts problem={problem} login={login} errors={errors} hiddenErrorKeys={rest} />;
  if (hasGroups && tree) {
    const loose = tree.some((p) => 'field' in p);
    const body = <PageFieldContext value={drawField}><Fields resource={page} id={null} fields={shown.map(({ key, label, type }) => ({ key, label, type }))} Field={PageField}
      layout={{ columns, items: tree, spans: Object.fromEntries(shown.map((f) => [f.key, f.look?.span ?? 1])), wrong: Object.keys(errors) }} /></PageFieldContext>;
    return <FormErrors value={errors}><form method="post" data-lk="page-form" onSubmit={submit} noValidate className={containerClass + ' space-y-6'}>
      {alerts}
      <RenderHook name="form.before" className="flex flex-col gap-3" />
      {loose ? <div className="surface border p-6">{body}</div> : body}
      <RenderHook name="form.after" className="flex flex-col gap-3" />
      {canSave && <div className="flex justify-end"><Btn type="submit" dataLk="save" variant="solid" color="primary" label={t('form.save')} disabled={busy} /></div>}
    </form></FormErrors>;
  }
  return <FormErrors value={errors}><form method="post" data-lk="page-form" onSubmit={submit} noValidate className={'card ' + containerClass + ' space-y-4 p-6'}>
    {alerts}
    <RenderHook name="form.before" className="flex flex-col gap-3" />
    {shown.map((f) => <FieldView key={f.key} id={own + f.key} errorId={own + f.key + 'e'} url="" field={f} value={values[f.key]} values={values} errors={errors[f.key]} disabled={!canSave || !!f.disabledOn?.includes('edit')} onKnown={() => {}} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />)}
    <RenderHook name="form.after" className="flex flex-col gap-3" />
    {canSave && <div className="flex justify-end"><Btn type="submit" dataLk="save" variant="solid" color="primary" label={t('form.save')} disabled={busy} /></div>}
  </form></FormErrors>;
}
