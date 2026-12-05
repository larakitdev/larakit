import { useEffect, useState, type ReactNode } from 'react';
import { Link, usePage } from '@inertiajs/react';
import type { Flash } from '@larakit/core';
import { LarakitProvider, type Larakit } from './context';

/** The panel around a page: the menu of screens, the page, and the message of the last save. */
export function PanelLayout({ kit, current, children }: { kit: Larakit; current?: string; children: ReactNode }) {
  const { panel, path } = kit;
  return (
    <LarakitProvider value={kit}>
      <div className="larakit flex min-h-screen" dir={panel.dir} lang={panel.locale}>
        <nav data-lk="nav" className="hidden w-60 shrink-0 border-r border-(--lk-border) bg-(--lk-surface) p-4 md:block">
          <div className="mb-6 flex items-center gap-2 px-2 text-base font-semibold">
            {panel.logo ? <img src={panel.logo} alt={panel.name} className="h-7" /> : panel.name}
          </div>
          <ul className="space-y-0.5">
            {panel.resources.map((r) => (
              <li key={r.name}>
                <Link href={`${path}/${r.name}`} className={'block rounded-(--lk-radius) px-2 py-1.5 text-sm ' + (r.name === current ? 'bg-black/5 font-medium dark:bg-white/10' : 'text-(--lk-muted) hover:bg-black/5 dark:hover:bg-white/5')}>
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
          {panel.user && <p className="mt-6 px-2 text-xs text-(--lk-muted)">{panel.user.name}</p>}
        </nav>
        <main className="min-w-0 flex-1 p-4 sm:p-8">{children}</main>
        <FlashMessage />
      </div>
    </LarakitProvider>
  );
}

/** What the server flashed after a save or an action, for a few seconds. */
function FlashMessage() {
  const flash = (usePage() as unknown as { flash?: { larakit?: Flash } }).flash?.larakit;
  const [shown, setShown] = useState<Flash | null>(null);
  useEffect(() => {
    if (!flash) return;
    setShown(flash);
    const t = setTimeout(() => setShown(null), 4000);
    return () => clearTimeout(t);
  }, [flash]);
  if (!shown) return null;
  return (
    <div role="status" data-lk="notice" className={'fixed right-4 bottom-4 z-50 rounded-(--lk-radius) px-4 py-2.5 text-sm text-white shadow-lg ' + (shown.type === 'danger' ? 'bg-(--lk-danger)' : 'bg-(--lk-success)')}>
      {shown.message}
    </div>
  );
}
