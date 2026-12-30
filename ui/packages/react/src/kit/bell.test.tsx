import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { setPanelPath, type Notification } from './api';
import { I18nProvider } from './i18n';
import { Notices } from './notice';
import { Bell } from './shell';
import en from '../../../../locales/en.json';

type Sent = { url: string; body: unknown };

const note = (id: string, more: Partial<Notification> = {}): Notification => ({ id, title: 'Note ' + id, body: '', icon: '', color: '', href: '', at: new Date().toISOString(), read: false, ...more });

let list: Notification[] = [], sent: Sent[] = [], broken = false;

beforeEach(() => {
  setPanelPath('/admin');
  sent = [];
  broken = false;
  list = [note('3'), note('2', { href: '/admin/posts' }), note('1', { read: true })];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (init?.method === 'POST') {
      const url = String(input), body = JSON.parse(String(init.body)) as { ids?: string[]; all?: boolean; id?: string };
      sent.push({ url, body });
      const hit = (n: Notification) => !!body.all || !!body.ids?.includes(n.id) || body.id === n.id;
      if (!broken) list = url.endsWith('/delete') ? list.filter((n) => !hit(n)) : list.map((n) => (hit(n) ? { ...n, read: !url.endsWith('/unread') } : n));
    }
    const status = broken ? 500 : 200;
    return { ok: !broken, status, redirected: false, headers: new Headers({ 'content-type': 'application/json' }), json: async () => (broken ? { message: 'Broken' } : { data: list, unread: list.filter((n) => !n.read).length }) } as Response;
  });
});

afterEach(() => { cleanup(); vi.restoreAllMocks(); setPanelPath(''); });

const $ = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-lk="${name}"]`)];

/** jsdom can't open popovers and hides them, so the menu becomes a plain element that is told it opened. */
async function open(can: { unread?: boolean; delete?: boolean; act?: boolean } = {}) {
  render(<I18nProvider messages={en}><Bell poll={0} {...can} /><Notices /></I18nProvider>);
  const menu = document.getElementById('menu-notifications')!;
  menu.removeAttribute('popover');
  fireEvent(menu, Object.assign(new Event('toggle'), { newState: 'open' }));
  await waitFor(() => expect($('notification')).toHaveLength(3));
}

/** Presses a button as a person does, with the focus on it. */
const press = (button: HTMLElement) => { button.focus(); fireEvent.click(button); };

describe('the bell', () => {
  it('offers only what the panel can do', async () => {
    await open();
    expect($('mark-read')).toHaveLength(2);
    expect([$('mark-unread'), $('delete-notification'), $('clear-all')]).toEqual([[], [], []]);
  });

  it('marks as read without opening the link, and as unread again', async () => {
    await open({ unread: true });
    press(screen.getByRole('button', { name: 'Mark as read: Note 2' }));
    await waitFor(() => expect($('mark-unread')).toHaveLength(2));
    const dot = screen.getByRole('button', { name: 'Mark as unread: Note 2' });
    expect(document.activeElement).toBe(dot);
    expect(dot.closest('a')).toBeNull();
    press(dot);
    await waitFor(() => expect($('mark-read')).toHaveLength(2));
    expect(sent).toEqual([{ url: '/admin/api/notifications/read', body: { ids: ['2'] } }, { url: '/admin/api/notifications/unread', body: { ids: ['2'] } }]);
  });

  it('deletes one and leaves the focus on the next line', async () => {
    await open({ delete: true });
    press(screen.getByRole('button', { name: 'Remove Note 3' }));
    await waitFor(() => expect($('notification')).toHaveLength(2));
    expect(sent).toEqual([{ url: '/admin/api/notifications/delete', body: { ids: ['3'] } }]);
    expect(document.activeElement).toBe($('notification')[0]!.querySelector('a'));
  });

  it('clears all and leaves the focus on the heading', async () => {
    await open({ delete: true });
    press($('clear-all')[0]!);
    await screen.findByText('No notifications');
    expect(sent).toEqual([{ url: '/admin/api/notifications/delete', body: { all: true } }]);
    expect($('clear-all')).toEqual([]);
    expect(document.activeElement).toBe($('notifications-title')[0]);
  });

  it('follows a link button and marks as read, unless it keeps it unread', async () => {
    list = [note('3', { actions: [{ label: 'View', href: '/admin/orders/3' }] }), note('2', { actions: [{ label: 'Help', href: 'https://example.com', keepUnread: true }] }), note('1')];
    await open({ act: true });
    const help = screen.getByRole('link', { name: 'Help' });
    // jsdom can't go to another page.
    document.body.addEventListener('click', (e) => e.preventDefault(), { once: true });
    fireEvent.click(help);
    expect(help.getAttribute('target')).toBe('_blank');
    expect(sent).toEqual([]);
    document.body.addEventListener('click', (e) => e.preventDefault(), { once: true });
    fireEvent.click(screen.getByRole('link', { name: 'View' }));
    await waitFor(() => expect(sent).toEqual([{ url: '/admin/api/notifications/read', body: { ids: ['3'] } }]));
  });

  it('runs a button on the server', async () => {
    list = [note('3', { actions: [{ label: 'Ship', name: 'ship' }] }), note('2'), note('1')];
    await open({ act: true });
    press(screen.getByRole('button', { name: 'Ship' }));
    await waitFor(() => expect($('mark-read')).toHaveLength(2));
    expect(sent).toEqual([{ url: '/admin/api/notifications/act', body: { id: '3', action: 'ship' } }]);
  });

  it('asks first when the button has a question, and says what went wrong', async () => {
    list = [note('3', { actions: [{ label: 'Drop', name: 'drop', color: 'danger', confirm: 'Drop it?' }] }), note('2'), note('1')];
    await open({ act: true });
    const drop = $('notification-action-drop')[0]!;
    const answer = async (name: string) => {
      fireEvent.click(drop);
      await screen.findByText('Drop it?');
      fireEvent.click($(name)[0]!);
      await waitFor(() => expect($('confirm')).toEqual([]));
    };
    await answer('confirm-no');
    expect(sent).toEqual([]);
    broken = true;
    await answer('confirm-yes');
    await waitFor(() => expect(document.querySelector('[data-lk="notifications-menu"] [role="alert"]')).not.toBeNull());
    expect(sent).toHaveLength(1);
    expect($('mark-read')).toHaveLength(3);
  });

  it('says what went wrong and keeps the list', async () => {
    await open({ delete: true });
    broken = true;
    press($('clear-all')[0]!);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect($('notification')).toHaveLength(3);
  });
});
