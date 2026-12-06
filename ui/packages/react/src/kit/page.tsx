import { Suspense, useCallback, type ComponentType, type ReactNode } from 'react';
import { router } from '@inertiajs/react';
import type { PanelPlugin } from '@larakit/core';
import { ApiError, api, fail, type MenuPage } from './api';
import { Btn, PageHeader } from './button';
import { useT } from './i18n';
import { complain, say } from './notice';
import { useActions } from './table';
import { component as appComponent, Missing } from '../components';
import { Guard, missingPlugins, registered, type PageProps, type RunResult } from '../plugins';
import { page as pluginComponent } from './plugins';

/** Runs a page's action or call at `{p}/api/{at}/actions/{name}`, says how it went, and loads the page's data again. */
export function useRun(at: string): PageProps['run'] {
  return useCallback(async (name: string, payload?: Record<string, unknown>): Promise<RunResult> => {
    try {
      const answer = await api<{ message?: string }>(`/${at}/actions/${encodeURIComponent(name)}`, 'POST', payload ?? {});
      const message = typeof answer?.message === 'string' ? answer.message : '';
      say(message);
      router.reload({ only: ['data'] });
      return { ok: true, message };
    } catch (e) {
      const message = fail(e);
      complain(message);
      return { ok: false, status: e instanceof ApiError ? e.status : 0, message, errors: e instanceof ApiError ? e.errors : {} };
    }
  }, [at]);
}

/**
 * A page whose body a component draws: the application's, that the server's `.component(...)` names, or a plugin's.
 * Larakit draws the heading, the description and the page's buttons; the component gets the page's data, which comes
 * with the page (so the server draws it too), `run` and `reload`.
 */
function DrawnPage({ page, at, data, path, href, Drawn, problem }: {
  page: MenuPage;
  /** Where the page's actions run, below the panel's API. */
  at: string;
  data: Record<string, unknown> | undefined;
  path: string;
  href: (p?: string) => string;
  Drawn: ComponentType<PageProps> | null;
  problem: ReactNode;
}) {
  const run = useRun(at);
  const reload = useCallback(() => router.reload({ only: ['data'] }), []);
  // A button of the heading runs as on any page, and the data shows what it changed.
  const [press, asked] = useActions({ name: at, headerActions: page.actions }, reload);
  const buttons = page.actions?.length
    ? <>{page.actions.map((a) => <Btn key={a.name} dataLk={'header-' + a.name} label={a.label} icon={a.icon} color={a.color} variant={a.variant} size={a.size} danger={a.danger} iconOnly={a.iconOnly} onClick={() => press(null, a.name)} />)}</>
    : undefined;
  return (
    <div data-lk="drawn-page">
      <PageHeader title={page.label} description={page.description} actions={buttons} />
      {!Drawn ? problem : (
        <Guard key={path} fallback={problem}>
          <Suspense fallback={null}>
            <Drawn data={data ?? {}} path={path} href={href} reload={reload} run={run} />
          </Suspense>
        </Guard>
      )}
      {asked}
    </div>
  );
}

/** A page of the panel that the application's own component draws: `GET {p}/{page}`. */
export function AppPage({ page, data, base }: { page: MenuPage & { component: string }; data: Record<string, unknown> | undefined; base: string }) {
  const t = useT();
  const Drawn = appComponent(page.component) as ComponentType<PageProps> | null;
  const name = page.name ?? '';
  const problem = Drawn ? <p role="alert" className="danger">{t('page.wentWrong')}</p> : <Missing name={page.component} />;
  return <DrawnPage page={page} at={name} data={data} path="" href={() => base + '/' + name} Drawn={Drawn} problem={problem} />;
}

/**
 * A page that a plugin brings, drawn by the plugin's ui. Its data comes with the page (`data`), so the
 * server draws it too; `reload` asks for `data` again, and `run` runs its buttons and calls.
 */
export function PluginPage({ page, data, path, base, plugins }: {
  page: MenuPage & { type: string };
  data: Record<string, unknown> | undefined;
  /** What follows the page in the address. */
  path: string;
  /** Where the panel lives. */
  base: string;
  plugins: PanelPlugin[] | undefined;
}) {
  const t = useT();
  const { type } = page;
  const id = type.split('/')[0];
  const Drawn = pluginComponent(type) ?? null;
  const listed = plugins?.find((p) => p.id === id);
  const missing = !registered(id) && listed && missingPlugins(plugins).includes(listed);
  const problem = missing
    ? <p role="alert" data-lk="missing-plugin" className="danger text-sm">
        Larakit: the plugin {listed.name} draws this page with its ui, which larakit(&#123; plugins &#125;) in app.tsx
        doesn't have. Copy it to resources/js/larakit/plugins/{listed.id}, pass it there and run larakit:doctor.
      </p>
    : <p className="danger">{t('page.pluginError')}</p>;
  const href = (p?: string) => base + '/' + type + (p ? '/' + p : '');
  return <DrawnPage page={page} at={type} data={data} path={path} href={href} Drawn={Drawn as ComponentType<PageProps> | null} problem={problem} />;
}
