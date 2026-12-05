import { Fragment, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthApp } from './auth';
import { ProfilePage } from './profile';
import { api, changed, fail, previewRole, root, setLoadingDelay, setPreviewRole, syncActiveTenant, type Panel } from './api';
import { Dashboard, PanelPage } from './dashboard';
import { formatMessage, I18nProvider, setI18n, useT } from './i18n';
import { Icon, IconContext } from './icons';
import { PanelSkeleton, useDelayed } from './loading';
import { Notices } from './notice';
import { PluginPage } from './page';
import { load, PanelHookContext } from './plugins';
import { Shell } from './shell';
import { RecordPage, Table } from './table';
import { useTheme } from './theme';
import './style.css';

export function App() {
  const [panel, setPanel] = useState<Panel>();
  const [error, setError] = useState('');
  const [broken, setBroken] = useState<string[]>([]);
  const [name, setName] = useState(location.hash.slice(2));
  const [tenantEpoch, setTenantEpoch] = useState(0);
  useEffect(() => {
    let active = true;
    api<Panel>('/panel').then(async (p) => {
      if (!active) return;
      if (p.protocol !== 1) return setError(`This UI can't read protocol ${p.protocol}.`);
      // A preview the server no longer gives, such as of a role that was deleted, ends.
      if (previewRole() && !p.preview) return setPreviewRole('');
      syncActiveTenant(p.tenancy);
      setI18n(p.locale ?? 'en', p.dir, p.messages ?? {});
      setLoadingDelay(p.layout.loadingDelay ?? 150);
      setBroken(await load(p));
      if (active) setPanel(p);
    }).catch((e) => { if (!active) return; if (previewRole()) setPreviewRole(''); else setError(fail(e)); });
    return () => { active = false; };
  }, [tenantEpoch]);
  useEffect(() => {
    const go = () => setName(location.hash.slice(2));
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  // The numbers next to the screens in the menu, read again on every new page and after a change.
  const [badges, setBadges] = useState<Record<string, number>>({});
  const counted = !!panel?.resources.some((r) => r.badge);
  useEffect(() => {
    if (!counted) return;
    let ask = 0;
    const read = () => { const n = ++ask; api<{ badges: Record<string, number> }>('/badges').then((b) => { if (n === ask) setBadges(b.badges ?? {}); }).catch(() => {}); };
    read();
    addEventListener('hashchange', read);
    addEventListener(changed, read);
    return () => { removeEventListener('hashchange', read); removeEventListener(changed, read); };
  }, [counted, tenantEpoch]);
  const theme = useTheme(panel?.theme);
  const wait = useDelayed(!panel && !error);
  if (error) return <p role="alert" className="p-8">{error}</p>;
  if (!panel) return wait ? <PanelSkeleton /> : null;
  const messages = panel.messages ?? {};
  const t = (key: string, vars?: Record<string, string | number>) => formatMessage(messages, key, vars);
  // An address can choose a table's search, sort and filters: #/orders?filter.status=pending
  const q = name.indexOf('?'), path = q < 0 ? name : name.slice(0, q), given = q < 0 ? '' : name.slice(q + 1);
  const asked = panel.pages.find((p) => (p.type ? path === p.type || path.startsWith(p.type + '/') : path === p.name));
  // With forms on pages, a record has an address below its screen: posts/new, posts/1, posts/1/edit.
  const [head, ...rest] = path.split('/').map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const own = asked ? undefined : panel.resources.find((r) => r.name === head);
  const record = !!own && panel.layout.form === 'page' && (rest.length === 1 && rest[0] !== '' && (rest[0] !== 'new' || own.canCreate) || rest.length === 2 && rest[0] !== 'new' && rest[1] === 'edit');
  // In a dialog or a drawer, a record's address opens it above its table.
  const opened = !!own && panel.layout.form !== 'page' && rest[0] !== '' && rest[0] !== 'new' && (rest.length === 1 || rest.length === 2 && rest[1] === 'edit')
    ? { id: rest[0], edit: rest.length === 2 || !own.view } : undefined;
  const resource = asked ? undefined : (own && (rest.length === 0 || record || opened) ? own : undefined) ?? (path === '' && !panel.dashboard.length ? panel.resources[0] : undefined);
  // A page of a record has an address below it: posts/7/history.
  const sub = own && rest.length === 2 && rest[0] !== '' && rest[0] !== 'new' ? own.pages?.find((p) => p.name === rest[1]) : undefined;
  // The profile of who is signed in.
  const profile = !!panel.profile && path === 'profile' && !asked && !own;
  const page = asked ?? (resource || sub || profile || panel.dashboard.length ? undefined : panel.pages[0]);
  // A screen this visitor may not see is not in the panel, so its address finds nothing.
  const missing = path !== '' && !asked && !resource && !sub && !profile;
  const items = [...(panel.dashboard.length ? [{ name: 'dashboard', label: t('nav.dashboard'), href: '#/', current: !resource && !page && !sub && !missing && !profile, icon: 'home', group: '' }] : []),
    ...panel.resources.map((r) => ({ name: r.name, label: r.label, href: '#/' + r.name, current: r === resource || (!!sub && r === own), icon: r.icon, group: r.group, badge: badges[r.name] })),
    ...panel.pages.map((p) => ({ name: p.type ?? p.name ?? '', label: p.label, href: '#/' + (p.type ?? p.name), current: p === page, icon: p.icon, group: p.group }))];
  const title = missing ? t('page.notFound') : profile ? t('auth.profile') : sub ? sub.label : items.find((i) => i.current)?.label;
  const screen = profile ? 'profile' : resource?.name ?? (sub && own?.name) ?? page?.type ?? page?.name ?? 'dashboard';
  return (
    <I18nProvider locale={panel.locale} dir={panel.dir} messages={panel.messages}>
      <IconContext value={panel.icons ?? {}}>
        <PanelHookContext value={{ panel, screen, reload: () => setTenantEpoch((n) => n + 1) }}>
          <title>{title ? `${title} · ${panel.name}` : panel.name}</title>
          <Shell panel={panel} theme={theme} items={items} name={screen} onTenantChange={() => setTenantEpoch((n) => n + 1)}>
            <Fragment key={tenantEpoch}>
              {panel.preview && <div role="status" data-lk="preview-bar" className="callout tone-warning mb-4 flex flex-wrap items-center gap-3 border p-3 text-sm">
                <Icon name="eye" className="size-4 shrink-0" /><span className="min-w-0 flex-1">{t('roles.previewing', { role: panel.preview.label })}</span>
                <button type="button" data-lk="end-preview" className="btn" onClick={() => setPreviewRole('')}>{t('roles.endPreview')}</button></div>}
              {broken.length > 0 && <p role="alert" data-lk="plugin-problem" className="danger mb-4 text-sm">{t('page.couldNotLoad', { names: broken.join(', ') })}</p>}
              {missing ? <Missing /> : profile ? <ProfilePage onSaved={(name, detail) => setPanel({ ...panel, user: panel.user && { ...panel.user, name, detail } })} /> : sub && own ? <PanelPage key={path} page={sub} panel={panel} at={`${own.name}/${encodeURIComponent(rest[0])}/pages/${sub.name}`} back={{ href: '#/' + own.name, label: own.label }} /> : resource ? record ? <RecordPage key={path} resource={resource} path={rest} /> : <Table key={resource.name + '?' + given} resource={resource} form={panel.layout.form} open={opened} given={given} /> : page ? page.type ? <PluginPage key={page.type} page={{ ...page, type: page.type }} path={asked ? name.slice(page.type.length + 1) : ''} /> : <PanelPage key={page.name} page={page} panel={panel} /> : panel.dashboard.length ? <Dashboard panel={panel} /> : panel.resources.length || panel.pages.length ? <p className="muted">{t('page.chooseScreen')}</p>
                : <div data-lk="nothing-yet" className="card mx-auto mt-10 max-w-md p-6 text-center"><h2 className="font-semibold">{t('page.nothingYet')}</h2><p className="muted mt-2 text-sm">{t('page.nothingYetHint')}</p></div>}
            </Fragment>
          </Shell>
          <Notices />
        </PanelHookContext>
      </IconContext>
    </I18nProvider>
  );
}

function Missing() {
  const t = useT();
  return (
    <div role="alert" data-lk="missing" className="surface mx-auto mt-16 max-w-md border p-8 text-center">
      <span className="tone-gray mx-auto mb-3 grid size-12 place-items-center rounded-full"><Icon name="search" className="size-6" /></span>
      <h1 className="text-lg font-semibold">{t('page.notFound')}</h1>
      <p className="muted mt-1 text-sm">{t('page.notFoundBody')}</p>
      <a href="#/" className="btn primary mt-5 inline-flex">{t('page.goHome')}</a>
    </div>
  );
}

if (root) createRoot(root).render(root.dataset.auth ? <AuthApp /> : <App />);
