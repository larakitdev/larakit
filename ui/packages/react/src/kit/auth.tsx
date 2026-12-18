import { useState, type FormEvent, type ReactNode } from 'react';
import { setPanelPath, type Theme } from './api';
import { I18nProvider, setI18n, useT } from './i18n';
import { Input, Problem, useSend } from './profile';
import { useFirstDraw, useTheme, wantedMode } from './theme';

/** What the pages of a guest show. */
export type AuthInfo = { protocol?: number; name: string; logo?: string; logoDark?: string; theme: Theme; locale?: string; dir?: 'ltr' | 'rtl'; messages?: Record<string, string>; login: string; home: string; reset: boolean; mode?: 'light' | 'dark' };

/** The card a guest's page is on, with the panel's logo. */
function Card({ info, mode, title, hint, children }: { info: AuthInfo; mode: string; title: string; hint?: string; children: ReactNode }) {
  const logo = mode === 'dark' ? info.logoDark || info.logo : info.logo;
  return (
    <main data-lk="auth" className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center text-xl font-bold">{logo ? <img src={logo} alt={info.name} className="h-10 max-w-full" /> : info.name}</div>
        <div className="card p-6">
          <h1 className="text-lg font-semibold">{title}</h1>
          {hint && <p className="muted mt-1 text-sm">{hint}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </main>
  );
}

function SignIn({ info, mode }: { info: AuthInfo; mode: string }) {
  const t = useT(), { errors, busy, problem, send } = useSend();
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [remember, setRemember] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const done = await send<{ redirect: string }>('/auth/login', { email, password, remember });
    // Back to the page the visitor opened.
    if (done) location.assign(done.redirect);
  };
  return (
    <Card info={info} mode={mode} title={t('auth.signInTo', { name: info.name })}>
      <form method="post" className="grid gap-4" onSubmit={submit} noValidate>
        <Problem text={problem} />
        <Input label={t('auth.email')} name="email" type="email" value={email} set={setEmail} errors={errors} auto="username" focus />
        <Input label={t('auth.password')} name="password" type="password" value={password} set={setPassword} errors={errors} auto="current-password" />
        <div className="flex items-center justify-between gap-2 text-sm">
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />{t('auth.remember')}</label>
          {info.reset && <a className="font-medium underline-offset-2 hover:underline" href={info.home + '/forgot-password'}>{t('auth.forgot')}</a>}
        </div>
        <button className="btn primary w-full justify-center" disabled={busy}>{t('auth.signIn')}</button>
      </form>
    </Card>
  );
}

function Forgot({ info, mode }: { info: AuthInfo; mode: string }) {
  const t = useT(), { errors, busy, problem, send } = useSend();
  const [email, setEmail] = useState(''), [sent, setSent] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const done = await send<{ message: string }>('/auth/forgot', { email });
    if (done) setSent(done.message);
  };
  return (
    <Card info={info} mode={mode} title={t('auth.forgotTitle')} hint={sent ? undefined : t('auth.forgotHint')}>
      {sent ? <p role="status" className="text-sm">{sent}</p> : (
        <form method="post" className="grid gap-4" onSubmit={submit} noValidate>
          <Problem text={problem} />
          <Input label={t('auth.email')} name="email" type="email" value={email} set={setEmail} errors={errors} auto="email" focus />
          <button className="btn primary w-full justify-center" disabled={busy}>{t('auth.sendLink')}</button>
        </form>
      )}
      <a className="mt-4 inline-block text-sm font-medium underline-offset-2 hover:underline" href={info.login}>{t('auth.backToSignIn')}</a>
    </Card>
  );
}

function Reset({ info, mode, token, email }: { info: AuthInfo; mode: string; token: string; email: string }) {
  const t = useT(), { errors, busy, problem, send } = useSend();
  const [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState(''), [saved, setSaved] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const done = await send<{ message: string; redirect: string }>('/auth/reset', { email, token, password, password_confirmation: confirmation });
    if (done) setSaved(done.message);
  };
  return (
    <Card info={info} mode={mode} title={t('auth.resetTitle')} hint={email}>
      {saved ? <p role="status" className="text-sm">{saved}</p> : <form method="post" className="grid gap-4" onSubmit={submit} noValidate>
        <Problem text={problem || (errors.email ?? []).join(' ')} />
        <Input label={t('auth.newPassword')} name="password" type="password" value={password} set={setPassword} errors={errors} auto="new-password" focus />
        <Input label={t('auth.confirmPassword')} name="password_confirmation" type="password" value={confirmation} set={setConfirmation} errors={errors} auto="new-password" />
        <button className="btn primary w-full justify-center" disabled={busy}>{t('auth.resetButton')}</button>
      </form>}
      <a className="mt-4 inline-block text-sm font-medium underline-offset-2 hover:underline" href={info.login}>{t('auth.backToSignIn')}</a>
    </Card>
  );
}

export type AuthKind = 'login' | 'forgot' | 'reset';

/** The pages of a guest: signing in, and the forms of a forgotten password. The server gives what they show. */
export function AuthApp({ info, kind, token = '', email = '' }: { info: AuthInfo; kind: AuthKind; token?: string; email?: string }) {
  setPanelPath(info.home);
  setI18n(info.locale ?? 'en', info.dir, info.messages ?? {});
  const [mode, , choice] = useTheme(info.theme, info.mode);
  const firstDraw = useFirstDraw(info.theme, wantedMode(info.theme, choice));
  return (
    <I18nProvider locale={info.locale} dir={info.dir} messages={info.messages}>
      <div className="larakit" data-lk-theme={wantedMode(info.theme, choice)} {...firstDraw} dir={info.dir} lang={info.locale}>
        {kind === 'forgot' ? <Forgot info={info} mode={mode} /> : kind === 'reset' ? <Reset info={info} mode={mode} token={token} email={email} /> : <SignIn info={info} mode={mode} />}
      </div>
    </I18nProvider>
  );
}
