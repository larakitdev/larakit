import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Btn, Modal } from './button';
import { useT } from './i18n';
import { Icon } from './icons';
import { Slot, type Parts } from './plugins';

type Toast = { id: number; text: string; bad: boolean };
type Question = { id: number; text: string; button: string; danger: boolean; detail?: ReactNode; answer: (yes: boolean) => void };
let next = 1, show: (t: Toast) => void = () => {}, put: (q: Question) => void = () => {};

/** Tells the visitor something for a few seconds. */
export const say = (text: string) => { if (text) show({ id: next++, text, bad: false }); };
export const complain = (text: string) => show({ id: next++, text, bad: true });
/** Asks before something happens. The detail, if any, says more under the question. */
export const sure = (text: string, button: string, danger: boolean, detail?: ReactNode) => new Promise<boolean>((answer) => put({ id: next++, text, button, danger, detail, answer }));

function DefaultToast({ text, bad, onClose }: Parts['toast']) {
  const t = useT();
  const [held, hold] = useState(false);
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(onClose, bad ? 10000 : 5000);
    return () => clearTimeout(timer);
  }, [held]);
  return <div data-lk="notice" data-bad={bad || undefined} className="surface toast flex items-start gap-3 border p-4 text-sm shadow-lg" onMouseEnter={() => hold(true)} onMouseLeave={() => hold(false)} onFocus={() => hold(true)} onBlur={() => hold(false)}>
    <Icon name={bad ? 'warning' : 'check'} className={'size-5 ' + (bad ? 'tone-text-danger' : 'tone-text-success')} />
    <p className="min-w-0 flex-1 font-medium break-words">{text}</p>
    <button type="button" className="icon-btn -m-1" aria-label={t('form.closeMessage')} onClick={onClose}><Icon name="x" className="size-4" /></button>
  </div>;
}

function Line({ toast, close }: { toast: Toast; close: () => void }) {
  return <Slot part="toast" own={DefaultToast} props={{ id: toast.id, text: toast.text, bad: toast.bad, onClose: close }} />;
}

function Ask({ q, done }: { q: Question; done: () => void }) {
  const t = useT();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null), yes = useRef(false), answered = useRef(false);
  const answer = () => { if (answered.current) return; answered.current = true; q.answer(yes.current); done(); };
  // An app's own `modal` part may draw no <dialog>, so the ref can be empty: then answer at once.
  const finish = (ok: boolean) => {
    yes.current = ok;
    const d = dialog.current;
    if (d && typeof d.close === 'function' && d.open) d.close(); else answer();
  };
  return <Modal kind="confirm" dataLk="confirm" titleId={titleId} dialogRef={dialog} portal
    className="surface m-auto w-full max-w-md border p-6 text-center shadow-lg backdrop:bg-black/50"
    onClose={answer}>
    <span className={'mx-auto mb-4 grid size-12 place-items-center rounded-full ' + (q.danger ? 'tone-danger' : 'tone-info')}><Icon name={q.danger ? 'warning' : 'help'} className="size-6" /></span>
    <p id={titleId} className="mb-6 text-lg font-semibold break-words">{q.text}</p>
    {q.detail && <div data-lk="confirm-detail" className="-mt-2 mb-6 max-h-72 overflow-y-auto text-start text-sm">{q.detail}</div>}
    <div className="grid grid-cols-2 gap-3">
      <Btn dataLk="confirm-no" label={t('form.cancel')} onClick={() => finish(false)} />
      <Btn dataLk="confirm-yes" variant="solid" color={q.danger ? 'danger' : 'primary'} label={q.button} onClick={() => finish(true)} />
    </div>
  </Modal>;
}

/** Where messages and questions appear. */
export function Notices() {
  const [toasts, set] = useState<Toast[]>([]), [asked, setAsked] = useState<Question[]>([]);
  useEffect(() => {
    show = (t) => set((all) => [...all, t].slice(-4));
    put = (q) => setAsked((all) => [...all, q]);
  }, []);
  const draw = (bad: boolean) => toasts.filter((t) => t.bad === bad).map((t) => <Line key={t.id} toast={t} close={() => set((all) => all.filter((x) => x.id !== t.id))} />);
  return <>
    <div className="pointer-events-none fixed inset-x-4 top-20 z-50 flex flex-col gap-3 *:space-y-3 sm:left-auto sm:w-96 *:pointer-events-auto"><div role="alert">{draw(true)}</div><div role="status">{draw(false)}</div></div>
    {asked[0] && <Ask key={asked[0].id} q={asked[0]} done={() => setAsked((all) => all.slice(1))} />}
  </>;
}
