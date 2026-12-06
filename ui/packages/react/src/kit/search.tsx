import { router } from '@inertiajs/react';
import { useEffect, useId, useRef, useState } from 'react';
import { api, currentPanelPath, fail, type Panel } from './api';
import { useT } from './i18n';
import { Icon } from './icons';

type Found = { groups: { screen: string; label: string; results: { id: string; title: string; details: string[] }[] }[] };

// Asked in the browser only: the page drawn on the server can't know, and must match the first draw in the browser.
const onMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * The panel's search: a button that opens a box, with ⌘K or Ctrl+K too. It finds records of every
 * screen that may be searched, a few of each.
 */
export function Search({ panel, wide }: { panel: Panel; wide?: boolean }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null), list = useId();
  const [mac, setMac] = useState(false), [text, setText] = useState(''), [found, setFound] = useState<Found>(), [problem, setProblem] = useState(''), [at, setAt] = useState(0);
  const open = () => { if (!dialog.current?.open) { dialog.current?.showModal(); input.current?.select(); } };
  useEffect(() => {
    const mac = onMac();
    setMac(mac);
    const keys = (e: KeyboardEvent) => { if ((mac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); } };
    const shut = () => dialog.current?.close();
    addEventListener('keydown', keys); addEventListener('hashchange', shut);
    return () => { removeEventListener('keydown', keys); removeEventListener('hashchange', shut); };
  }, []);
  // An older answer must not undo a newer one, and typing waits a moment before it asks.
  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) { setFound(undefined); setProblem(''); return; }
    let live = true;
    const t = setTimeout(() => api<Found>('/search?q=' + encodeURIComponent(q)).then(
      (f) => { if (live) { setFound(f); setProblem(''); setAt(0); } },
      (e) => { if (live) setProblem(fail(e)); }), 250);
    return () => { live = false; clearTimeout(t); };
  }, [text]);
  const links = found?.groups.flatMap((g) => g.results.map((r) => ({ ...r, group: g, href: href(panel, g.screen, r.id) }))) ?? [];
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (links.length) setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length);
    } else if (e.key === 'Enter' && links[at]) {
      e.preventDefault();
      router.visit(links[at].href);
    }
  };
  const hint = mac ? '⌘K' : 'Ctrl K';
  return <>
    <button type="button" data-lk="search" aria-haspopup="dialog" aria-keyshortcuts={mac ? 'Meta+K' : 'Control+K'} title={wide ? undefined : `${t('search.label')} (${hint})`} aria-label={wide ? undefined : t('search.label')}
      className={wide ? 'search-button input flex w-56 items-center gap-2 py-1.5 text-left text-sm max-md:hidden' : 'tool'} onClick={open}>
      <Icon name="search" className={wide ? 'muted size-4' : undefined} />
      {wide && <><span className="muted flex-1">{t('search.label')}</span><kbd className="muted text-xs">{hint}</kbd></>}
    </button>
    {wide && <button type="button" data-lk="search-small" className="tool md:hidden" aria-label={t('search.label')} onClick={open}><Icon name="search" /></button>}
    <dialog ref={dialog} data-lk="search-box" aria-label={t('search.label')} className="search-box surface m-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] border p-0 shadow-xl"
      onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className="flex items-center gap-3 border-b px-4">
        <Icon name="search" className="muted size-5" />
        <input ref={input} type="search" role="combobox" aria-expanded={links.length > 0} aria-controls={list} aria-activedescendant={links[at] ? `${list}-${at}` : undefined} aria-autocomplete="list"
          placeholder={t('search.label')} aria-label={t('search.label')} autoComplete="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent py-4 outline-none" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={keys} />
        <kbd className="muted text-xs">Esc</kbd>
      </div>
      <div className="max-h-[60vh] overflow-y-auto">
        {problem ? <p role="alert" className="danger px-4 py-6 text-sm">{problem}</p>
          : text.trim().length < 2 ? <p className="muted px-4 py-6 text-center text-sm">{t('search.minChars')}</p>
          : found && !links.length ? <p role="status" className="muted px-4 py-6 text-center text-sm">{t('search.empty')}</p>
          : <ul id={list} role="listbox" aria-label={t('search.results')} className="p-2">{found?.groups.map((g) => <li key={g.screen} role="presentation">
            <p data-lk="search-group" className="muted px-2 pt-2 pb-1 text-xs font-semibold">{g.label}</p>
            <ul role="presentation">{g.results.map((r) => {
              const n = links.findIndex((l) => l.group === g && l.id === r.id);
              return <li key={r.id} role="presentation"><a id={`${list}-${n}`} role="option" aria-selected={n === at} data-lk="search-result" href={links[n].href}
                className="search-result flex flex-col rounded-md px-3 py-2" onMouseMove={() => setAt(n)}>
                <span className="truncate text-sm font-medium">{r.title}</span>
                {r.details.length > 0 && <span className="muted truncate text-xs">{r.details.join(' · ')}</span>}
              </a></li>;
            })}</ul>
          </li>)}</ul>}
      </div>
    </dialog>
  </>;
}

/** Where a record opens: its view when the screen has one, its form otherwise. */
export function href(panel: Panel, screen: string, id: string) {
  const r = panel.resources.find((x) => x.name === screen);
  return `${currentPanelPath()}/${screen}/${encodeURIComponent(id)}${r?.view ? '' : '/edit'}`;
}

/** Whether any screen may be searched from the top. */
export const searchable = (panel: Panel) => panel.resources.some((r) => r.globalSearch);
