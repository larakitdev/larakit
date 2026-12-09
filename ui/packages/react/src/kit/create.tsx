import { useId, useState, type FormEvent } from 'react';
import { api, ApiError, base, fail, loginOf, type Action, type Choice, type Field, type ModalWidth } from './api';
import { Btn, Modal, modalWidthClass } from './button';
import { FieldView, FormErrors, holds, toForm, toSend, type Vals } from './field';
import { FormAlerts } from './form-shared';
import { useT } from './i18n';
import { complain, say } from './notice';

/** A small form over the form, that adds an option to a select. */
export function NewOption({ url, fields, typed, close }: { url: string; fields: Field[]; typed: string; close: (made?: Choice) => void }) {
  const t = useT();
  // What was searched for is most likely the name of the new option.
  const first = fields.find((f) => f.type === 'text')?.key;
  return <Ask url={url} fields={fields} title={t('form.newOption')} button={t('form.add')} start={first && typed ? { [first]: typed } : {}} close={(answer) => close((answer as { option?: Choice } | undefined)?.option)} />;
}

/** A form in a dialog or slide-over drawer that posts what was typed to `url`, such as an action's. */
export function Ask({
  url,
  fields,
  title,
  button,
  danger,
  eyebrow,
  description,
  slideOver,
  modalWidth,
  submitLabel,
  cancelLabel,
  start = {},
  close,
}: {
  url: string;
  fields: Field[];
  title: string;
  button: string;
  danger?: boolean;
  eyebrow?: string;
  description?: string;
  slideOver?: boolean;
  modalWidth?: ModalWidth;
  submitLabel?: string;
  cancelLabel?: string;
  start?: Vals;
  close: (answer?: unknown) => void;
}) {
  const t = useT();
  const own = useId();
  const [values, setValues] = useState<Vals>(() => Object.fromEntries(fields.map((f) => [f.key, start[f.key] ?? toForm(f, f.default, () => {})])));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState('');
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  const shown = fields.filter((f) => f.type !== 'hidden' && holds(f.visibleWhen, values));
  const layout = slideOver ? 'drawer' : 'dialog';
  const widthClass = modalWidthClass(modalWidth, layout, 'max-w-md');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // this is inside the other form for React
    if (busy) return;
    setBusy(true); setErrors({}); setProblem(''); setLogin('');
    try {
      close(await api<unknown>(url, 'POST', Object.fromEntries(fields.map((f) => [f.key, toSend(f, values[f.key])]))));
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors); else { setProblem(fail(err)); setLogin(loginOf(err)); }
      setBusy(false);
    }
  };
  // An error of a field that is not shown must still be seen.
  // A field inside a list shows its error on its row.
  const rest = Object.keys(errors).filter((k) => !shown.some((f) => f.key === k || f.type === 'repeater' && k.startsWith(f.key + '.')));
  return (
    <Modal kind="ask" dataLk="create-form" layout={layout} titleId={own} eyebrow={eyebrow} description={description} widthClass={widthClass} portal stopCancelPropagation
      onClose={() => close()} onKeyDown={(e) => e.stopPropagation()}>
      <FormErrors value={errors}><form method="post" onSubmit={submit} noValidate className="space-y-4">
        <div className="space-y-1">
          {eyebrow && <p data-lk="eyebrow" className="muted text-xs font-semibold tracking-wider uppercase">{eyebrow}</p>}
          <h2 id={own} data-lk="title" className="text-lg font-bold">{title}</h2>
          {description && <p data-lk="description" className="muted text-sm">{description}</p>}
        </div>
        <FormAlerts problem={problem} login={login} errors={errors} hiddenErrorKeys={rest} />
        {/* A file goes to the action's own address, `uploads/{field}`, and is read back from its `files/{field}`. */}
        {shown.map((f) => <FieldView key={f.key} id={own + f.key} errorId={own + f.key + 'e'} url="" uploadUrl={`${url}/uploads/${f.key}`} fileBaseUrl={`${base}${url}/files/${f.key}`} api={base + url} field={f} value={values[f.key]} values={values} errors={errors[f.key]} onKnown={() => {}} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />)}
        <div className="flex justify-end gap-2">
          <Btn dataLk="cancel" label={cancelLabel || t('form.cancel')} onClick={() => close()} />
          <Btn type="submit" dataLk="create" variant="solid" color={danger ? 'danger' : 'primary'} label={submitLabel || button} disabled={busy} />
        </div>
      </form></FormErrors>
    </Modal>
  );
}

/** Renders a standalone action button (topbar or hook) with optional confirmation/form modal via Ask. */
export function ActionBtn({
  action: a,
  url,
  dataLk,
  onDone,
}: {
  action: Action;
  url: string;
  dataLk?: string;
  onDone?: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const needsAsk = !!(a.confirm || a.form?.length || a.description || a.eyebrow || a.slideOver);

  const run = async () => {
    if (busy) return;
    if (needsAsk) {
      setAsking(true);
      return;
    }
    setBusy(true);
    try {
      const r = await api<{ message?: string }>(url, 'POST', {});
      if (r?.message) say(r.message);
      onDone?.();
    } catch (e) {
      complain(fail(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Btn
        dataLk={dataLk}
        label={a.label}
        icon={a.icon}
        color={a.color}
        variant={a.variant}
        size={a.size}
        danger={a.danger}
        iconOnly={a.iconOnly}
        disabled={busy}
        onClick={() => void run()}
      />
      {asking && (
        <Ask
          url={url}
          fields={a.form ?? []}
          title={a.label}
          button={a.label}
          danger={a.danger}
          eyebrow={a.eyebrow}
          description={a.description || a.confirm || undefined}
          slideOver={a.slideOver}
          modalWidth={a.modalWidth}
          submitLabel={a.submitLabel}
          cancelLabel={a.cancelLabel}
          close={(answer) => {
            setAsking(false);
            if (answer) {
              const msg = (answer as { message?: string }).message;
              if (msg) say(msg);
              onDone?.();
            }
          }}
        />
      )}
    </>
  );
}
