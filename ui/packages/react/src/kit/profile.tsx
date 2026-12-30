import { useEffect, useId, useState, type FormEvent } from 'react';
import { api, ApiError, fail } from './api';
import { useT } from './i18n';
import { Icon } from './icons';
import { say } from './notice';

export type Errors = Record<string, string[]>;

/** Sends a form, and gives the errors of its fields, or the answer. */
export function useSend() {
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const send = async <T,>(path: string, body: unknown): Promise<T | undefined> => {
    setBusy(true); setErrors({}); setProblem('');
    try { return await api<T>(path, 'POST', body); }
    catch (e) {
      const bad = e instanceof ApiError ? e.errors ?? {} : {};
      setErrors(bad);
      if (!Object.keys(bad).length) setProblem(fail(e));
    } finally { setBusy(false); }
  };
  return { errors, busy, problem, send };
}

/** A labelled input, with its error. */
export function Input({ label, name, errors, type = 'text', value, set, auto, focus }: { label: string; name: string; errors: Errors; type?: string; value: string; set: (v: string) => void; auto?: string; focus?: boolean }) {
  const id = useId(), t = useT(), bad = errors[name];
  const [shown, setShown] = useState(false);
  const secret = type === 'password';
  return (
    <div data-lk="auth-field">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <div className="relative">
        <input id={id} name={name} type={secret && shown ? 'text' : type} className={'input w-full' + (secret ? ' pe-10' : '')} value={value} autoComplete={auto} autoFocus={focus} aria-invalid={!!bad} aria-describedby={bad ? id + '-e' : undefined} onChange={(e) => set(e.target.value)} />
        {secret && <button type="button" className="muted absolute inset-y-0 end-0 grid w-10 place-items-center" aria-label={t(shown ? 'auth.hidePassword' : 'auth.showPassword')} aria-pressed={shown} onClick={() => setShown(!shown)}><Icon name={shown ? 'eye-off' : 'eye'} className="size-4" /></button>}
      </div>
      {bad && <p id={id + '-e'} role="alert" data-lk="error" className="danger mt-1 text-sm">{bad.join(' ')}</p>}
    </div>
  );
}

export function Problem({ text }: { text: string }) {
  return text ? <p role="alert" className="danger text-sm">{text}</p> : null;
}

/** The profile of who is signed in: their name and email, and their password unless passwords are off. */
export function ProfilePage({ onSaved }: { onSaved: (name: string, email: string) => void }) {
  const t = useT();
  const [me, setMe] = useState({ name: '', email: '' });
  const [loaded, setLoaded] = useState(false), [error, setError] = useState('');
  const [passwords, setPasswords] = useState(true);
  const profile = useSend(), password = useSend();
  const [pw, setPw] = useState({ current: '', password: '', confirmation: '' });
  useEffect(() => { api<{ name: string; email: string; passwords?: boolean }>('/profile').then(({ passwords, ...who }) => { setMe(who); setPasswords(passwords !== false); setLoaded(true); }).catch((e) => setError(fail(e))); }, []);
  if (error) return <p role="alert" className="danger">{error}</p>;
  if (!loaded) return null;
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const done = await profile.send<{ message: string; name: string; email: string }>('/profile', me);
    if (done) { say(done.message); onSaved(done.name, done.email); }
  };
  const change = async (e: FormEvent) => {
    e.preventDefault();
    const done = await password.send<{ message: string }>('/profile/password', { current_password: pw.current, password: pw.password, password_confirmation: pw.confirmation });
    if (done) { say(done.message); setPw({ current: '', password: '', confirmation: '' }); }
  };
  return (
    <div data-lk="profile" className="grid max-w-2xl gap-6">
      <form method="post" className="card grid gap-4 p-6" onSubmit={save} noValidate>
        <div><h2 className="font-semibold">{t('auth.profile')}</h2><p className="muted text-sm">{t('auth.profileHint')}</p></div>
        <Problem text={profile.problem} />
        <Input label={t('auth.name')} name="name" value={me.name} set={(name) => setMe({ ...me, name })} errors={profile.errors} auto="name" />
        <Input label={t('auth.email')} name="email" type="email" value={me.email} set={(email) => setMe({ ...me, email })} errors={profile.errors} auto="email" />
        <div><button className="btn primary" disabled={profile.busy}>{t('form.save')}</button></div>
      </form>
      {passwords && (
        <form method="post" className="card grid gap-4 p-6" onSubmit={change} noValidate>
          <div><h2 className="font-semibold">{t('auth.changePassword')}</h2><p className="muted text-sm">{t('auth.changePasswordHint')}</p></div>
          <Problem text={password.problem} />
          <Input label={t('auth.currentPassword')} name="current_password" type="password" value={pw.current} set={(current) => setPw({ ...pw, current })} errors={password.errors} auto="current-password" />
          <Input label={t('auth.newPassword')} name="password" type="password" value={pw.password} set={(p) => setPw({ ...pw, password: p })} errors={password.errors} auto="new-password" />
          <Input label={t('auth.confirmPassword')} name="password_confirmation" type="password" value={pw.confirmation} set={(confirmation) => setPw({ ...pw, confirmation })} errors={password.errors} auto="new-password" />
          <div><button className="btn primary" disabled={password.busy}>{t('auth.changePassword')}</button></div>
        </form>
      )}
    </div>
  );
}
