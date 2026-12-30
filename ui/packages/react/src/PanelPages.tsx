import { useMemo } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { translator } from '@larakit/core';
import type { AuthPageProps as AuthProps, DashboardPageProps, ErrorPageProps, PageFlash, PanelPageProps, ProfilePageProps } from '@larakit/core';
import { LayoutPart, type ErrorProps, type PartOwn } from './components';
import { kitFor, useLarakit } from './context';
import { kitPanel, PanelLayout } from './Layout';
import type { MenuPage } from './kit/api';
import { AuthApp, type AuthInfo } from './kit/auth';
import { PageHeader } from './kit/button';
import { Dashboard as KitDashboard, PanelPage as KitPanelPage } from './kit/dashboard';
import { AppPage, PluginPage } from './kit/page';
import { ProfilePage } from './kit/profile';

/** The panel's start: its widgets, with the dates they cover when the panel has them. `GET {p}`. */
export function DashboardPage({ larakit, path, dashboard }: DashboardPageProps) {
  const kit = useMemo(() => kitFor(larakit, path), [larakit, path]);
  const panel = useMemo(() => ({ ...(kitPanel(larakit) as object), dashboard, dates: larakit.dates }) as never, [larakit, dashboard]);
  return (
    <PanelLayout kit={kit} current="dashboard">
      <Head title={kit.t('nav.dashboard', 'Dashboard')} />
      <KitDashboard panel={panel} />
    </PanelLayout>
  );
}

/**
 * One of the panel's own pages, with its widgets, form and actions, or drawn by the application's component that
 * the page names; a page of a record, with the way back to its list; or a plugin's page. `GET {p}/{page}`,
 * `{p}/{screen}/{id}/{page}` and `{p}/{plugin}/{page}`.
 */
export function PanelPage({ larakit, path, page, at, back, data, rest }: PanelPageProps) {
  const kit = useMemo(() => kitFor(larakit, path), [larakit, path]);
  const shown = page as MenuPage & { type?: string; component?: string };
  const panel = useMemo(() => kitPanel(larakit), [larakit]);
  const plugin = at.startsWith('plugins/');
  // A record's page is in the menu as its screen.
  const current = back ? at.split('/')[0] : plugin ? shown.type : at;
  return (
    <PanelLayout kit={kit} current={current}>
      <Head title={shown.label} />
      {plugin
        ? <PluginPage page={shown as MenuPage & { type: string }} data={data} path={rest ?? ''} base={path} plugins={larakit.plugins} />
        : shown.component && !back
          ? <AppPage key={at} page={shown as MenuPage & { component: string }} data={data} base={path} />
          : <KitPanelPage key={at} page={shown} panel={panel} at={at} back={back} />}
    </PanelLayout>
  );
}

/** The signed-in user's own page: their name, address and password. `GET {p}/profile`. */
export function ProfileView({ larakit, path }: ProfilePageProps) {
  const kit = useMemo(() => kitFor(larakit, path), [larakit, path]);
  return (
    <PanelLayout kit={kit} current="profile">
      <Head title={kit.t('user.profile', 'Profile')} />
      <PageHeader title={kit.t('user.profile', 'Profile')} />
      <ProfilePage onSaved={() => router.reload({ only: ['larakit'] })} />
    </PanelLayout>
  );
}

/** A page of the panel that is forbidden, not found or failed, with the panel's menu around it. */
export function ErrorView({ larakit, path, status }: ErrorPageProps) {
  const kit = useMemo(() => kitFor(larakit, path), [larakit, path]);
  return (
    <PanelLayout kit={kit}>
      <ErrorBody status={status} />
    </PanelLayout>
  );
}

function ErrorBody({ status }: { status: number }) {
  const { t, path } = useLarakit();
  // A forbidden page reads as one that isn't there, so nobody learns what they may not open.
  const failed = status >= 500;
  const title = failed ? t('page.wentWrong', 'Something went wrong.') : t('page.notFound', 'Page not found');
  const message = failed ? '' : t('page.notFoundBody', 'This page does not exist, or you may not open it.');
  return (
    <>
      <Head title={title} />
      <LayoutPart part="error" Default={DefaultError} props={{ status, title, message, home: path, retry: failed ? () => router.reload() : undefined }} />
    </>
  );
}

/** Larakit's own body of an error page: `part("error", ...)` replaces it. */
function DefaultError({ status, title, message, home, retry }: PartOwn<ErrorProps>) {
  const { t } = useLarakit();
  return (
    <div data-lk="error-page" data-status={status} className="mx-auto max-w-md py-16 text-center">
      <p className="muted text-sm font-semibold tabular-nums">{status}</p>
      <h1 className="mt-2 text-2xl font-bold">{title}</h1>
      {message && <p className="muted mt-2">{message}</p>}
      <div className="mt-6 flex justify-center gap-2">
        {retry && <button type="button" className="btn" onClick={retry}>{t('page.tryAgain', 'Try again')}</button>}
        <a className="btn" href={home}>{t('page.goHome', 'Go to the start')}</a>
      </div>
    </div>
  );
}

/** The browser tab's title on a guest's page, in the page's language. */
function GuestTitle({ auth, title }: { auth: AuthProps['auth']; title: string }) {
  return <Head title={translator((auth as unknown as AuthInfo).messages ?? {})(title)} />;
}

/** Larakit's sign-in page: `GET {p}/login`. */
export function LoginPage({ auth }: AuthProps) {
  const { flash } = usePage() as unknown as { flash?: PageFlash };
  return <><GuestTitle auth={auth} title="auth.signIn" /><AuthApp info={auth as unknown as AuthInfo} kind="login" message={flash?.larakit} /></>;
}

/** Asks for a link to choose a new password: `GET {p}/forgot-password`. */
export function ForgotPasswordPage({ auth }: AuthProps) {
  return <><GuestTitle auth={auth} title="auth.forgotTitle" /><AuthApp info={auth as unknown as AuthInfo} kind="forgot" /></>;
}

/** Chooses a new password with the link's token: `GET {p}/reset-password/{token}?email=`. */
export function ResetPasswordPage({ auth, token, email }: AuthProps) {
  return <><GuestTitle auth={auth} title="auth.resetTitle" /><AuthApp info={auth as unknown as AuthInfo} kind="reset" token={token} email={email} /></>;
}
