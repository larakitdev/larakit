import { useEffect, useState } from 'react';
import { loadingDelay } from './api';
import { useT } from './i18n';
import { Slot, type Parts } from './plugins';

/**
 * Delays showing a loading placeholder until `delay` ms have elapsed, so fast
 * navigation or responses never flash skeletons.
 */
export function useDelayed(active: boolean, delay = loadingDelay()): boolean {
  const immediate = delay <= 0;
  const [shown, setShown] = useState(active && immediate);
  useEffect(() => {
    if (!active) { setShown(false); return; }
    if (immediate) { setShown(true); return; }
    setShown(false);
    const id = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(id);
  }, [active, delay, immediate]);
  return active && shown;
}

/** Full app-shell skeleton displayed only if initial /api/panel takes longer than loadingDelay. */
export function PanelSkeleton() {
  const t = useT();
  return (
    <div data-lk="skeleton" role="status" aria-busy="true" aria-label={t('page.loading')} className="min-h-screen md:flex">
      <aside aria-hidden="true" className="surface-fill hidden w-64 shrink-0 flex-col gap-3 border-e p-4 md:flex">
        <span className="bone mb-4 block h-8 w-32 rounded" />
        {[72, 58, 66, 52, 68, 60].map((w, i) => <span key={i} className="bone block h-8 rounded-md" style={{ width: w + '%' }} />)}
      </aside>
      <div aria-hidden="true" className="min-w-0 flex-1">
        <div className="surface-fill flex h-14 items-center justify-end gap-3 border-b px-6">
          <span className="bone h-8 w-44 rounded-md" />
          <span className="bone size-8 rounded-full" />
        </div>
        <div className="space-y-6 p-6 sm:p-8">
          <span className="bone block h-7 w-48 rounded" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="surface space-y-3 border p-5"><span className="bone block h-3.5 w-24 rounded" /><span className="bone block h-7 w-20 rounded" /></div>)}
          </div>
          <div className="surface space-y-4 border p-6">
            {[80, 92, 68, 86, 74].map((w, i) => <span key={i} className="bone block h-4 rounded" style={{ width: w + '%' }} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton() {
  const t = useT();
  return (
    <div data-lk="skeleton" role="status" aria-busy="true" aria-label={t('page.loading')} className="surface space-y-5 border p-6">
      {[55, 78, 42, 65].map((w, i) => (
        <div key={i} aria-hidden="true" className="space-y-2">
          <span className="bone block h-3.5 w-28 rounded" />
          <span className="bone block h-9 rounded" style={{ width: w + '%' }} />
        </div>
      ))}
    </div>
  );
}

export function WidgetSkeleton({ widgetType }: { widgetType?: string }) {
  const t = useT();
  if (widgetType === 'stats') {
    return (
      <div data-lk="skeleton" role="status" aria-busy="true" aria-label={t('page.loading')} className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} aria-hidden="true" className="space-y-2.5"><span className="bone block h-3 w-20 rounded" /><span className="bone block h-7 w-16 rounded" /></div>)}
      </div>
    );
  }
  if (widgetType === 'list') {
    return (
      <div data-lk="skeleton" role="status" aria-busy="true" aria-label={t('page.loading')} className="space-y-3">
        {[82, 68, 90, 74].map((w, i) => <span key={i} aria-hidden="true" className="bone block h-4 rounded" style={{ width: w + '%' }} />)}
      </div>
    );
  }
  return (
    <div data-lk="skeleton" role="status" aria-busy="true" aria-label={t('page.loading')} className="space-y-3">
      <span aria-hidden="true" className="bone block h-40 w-full rounded" />
      <span aria-hidden="true" className="bone block h-3.5 w-36 rounded" />
    </div>
  );
}

export function PageSkeleton() {
  const t = useT();
  return (
    <div data-lk="skeleton" role="status" aria-busy="true" aria-label={t('page.loading')} className="surface space-y-4 border p-6">
      {[65, 85, 50].map((w, i) => <span key={i} aria-hidden="true" className="bone block h-4 rounded" style={{ width: w + '%' }} />)}
    </div>
  );
}

export function InlineSkeleton() {
  const t = useT();
  return (
    <div data-lk="skeleton" role="status" aria-busy="true" aria-label={t('page.loading')} className="space-y-2 px-3 py-2">
      <span aria-hidden="true" className="bone block h-3.5 w-3/4 rounded" />
      <span aria-hidden="true" className="bone block h-3.5 w-1/2 rounded" />
    </div>
  );
}

function BuiltInLoading({ kind, widgetType }: Parts['loading']) {
  if (kind === 'panel') return <PanelSkeleton />;
  if (kind === 'form') return <FormSkeleton />;
  if (kind === 'widget') return <WidgetSkeleton widgetType={widgetType} />;
  if (kind === 'page') return <PageSkeleton />;
  if (kind === 'inline') return <InlineSkeleton />;
  return <PageSkeleton />;
}

/** Renders the panel's loading skeleton or a plugin's custom `loading` replacement. */
export function Loading(props: Parts['loading']) {
  return <Slot part="loading" own={BuiltInLoading} props={props} />;
}
