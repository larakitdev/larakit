import { router } from '@inertiajs/react';
import type { MenuPage } from './api';
import { PageHeader } from './button';
import { useT } from './i18n';
import { Guard, missingPlugins, registered } from '../plugins';
import { page as component } from './plugins';
import type { PanelPlugin } from '@larakit/core';

/**
 * A page that a plugin brings, drawn by the plugin's ui. Its data comes with the page (`data`), so the
 * server draws it too; `reload` asks for `data` again.
 */
export function PluginPage({ page: { type, label }, data, path, base, plugins }: {
  page: MenuPage & { type: string };
  data: Record<string, unknown> | undefined;
  /** What follows the page in the address. */
  path: string;
  /** Where the panel lives. */
  base: string;
  plugins: PanelPlugin[] | undefined;
}) {
  const t = useT();
  const id = type.split('/')[0];
  const Part = component(type);
  const listed = plugins?.find((p) => p.id === id);
  const missing = !registered(id) && listed && missingPlugins(plugins).includes(listed);
  const problem = missing
    ? <p role="alert" data-lk="missing-plugin" className="danger text-sm">
        Larakit: the plugin {listed.name} draws this page with its ui, which larakit(&#123; plugins &#125;) in app.tsx
        doesn't have. Copy it to resources/js/larakit/plugins/{listed.id}, pass it there and run larakit:doctor.
      </p>
    : <p className="danger">{t('page.pluginError')}</p>;
  const href = (p?: string) => base + '/' + type + (p ? '/' + p : '');
  const reload = () => router.reload({ only: ['data'] });
  return (
    <div>
      <PageHeader title={label} />
      {!Part ? problem
        : <Guard key={path} fallback={problem}><Part data={data ?? {}} path={path} href={href} reload={reload} /></Guard>}
    </div>
  );
}
