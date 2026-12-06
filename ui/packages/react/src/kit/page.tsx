import { useEffect, useState } from 'react';
import { api, currentPanelPath, fail, type MenuPage } from './api';
import { PageHeader } from './button';
import { useT } from './i18n';
import { Loading, useDelayed } from './loading';
import { Guard, page as component } from './plugins';

/** A page that a plugin brings. Larakit loads its data and shows what goes wrong. */
export function PluginPage({ page: { type, label }, path }: { page: MenuPage & { type: string }; path: string }) {
  const t = useT();
  const [data, setData] = useState<Record<string, unknown>>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [again, setAgain] = useState(0);
  const wait = useDelayed(data === undefined && busy);
  useEffect(() => {
    const stop = new AbortController();
    const [plugin, name] = type.split('/');
    setBusy(true);
    api<Record<string, unknown>>(`/plugins/${plugin}/pages/${name}`, 'GET', undefined, stop.signal)
      .then((d) => { setData(d); setError(''); setBusy(false); })
      .catch((e) => { if (!stop.signal.aborted) { setError(fail(e)); setBusy(false); } });
    return () => stop.abort();
  }, [type, again]);
  const Part = component(type);
  const problem = <p className="danger">{t('page.pluginError')}</p>;
  const reload = () => setAgain((n) => n + 1);
  return (
    <div aria-busy={busy}>
      <PageHeader title={label} />
      {error && <p role="alert" data-lk="error" className="danger mb-3 text-sm">{error} <button className="underline" onClick={reload}>{t('page.tryAgain')}</button></p>}
      {!Part ? problem : data === undefined ? busy && wait && <Loading kind="page" />
        : <Guard key={path} fallback={problem}><Part data={data} path={path} href={(p) => currentPanelPath() + '/' + type + (p ? '/' + p : '')} reload={reload} /></Guard>}
    </div>
  );
}
