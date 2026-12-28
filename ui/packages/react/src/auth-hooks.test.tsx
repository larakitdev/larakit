// #54: the panel's own sign-in page draws the message that the server flashed, and the two render hooks around the
// form: the server's items and the components of the plugins it lists. A guest has no panel, so neither gets one.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import type { Flash } from '@larakit/core';
import { larakit } from './components';
import { panel } from './fixtures';
import type { HookItem, Panel } from './kit/api';
import { AuthApp, type AuthInfo } from './kit/auth';
import { PanelHookContext, RenderHook } from './kit/plugins';
import { ProfilePage } from './kit/profile';
import { definePlugin, type PluginHookProps } from './plugins';

afterEach(() => { cleanup(); larakit({}); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const guest = (more: Partial<AuthInfo> = {}): AuthInfo =>
  ({ name: 'Shop', theme: panel('Shop').theme as AuthInfo['theme'], login: '/admin/login', home: '/admin', reset: true, ...more });
const signIn = (more: Partial<AuthInfo> = {}, message?: unknown) => render(<AuthApp info={guest(more)} kind="login" message={message as Flash | undefined} />);
const find = (selector: string) => document.querySelector(selector);
const message = () => find('[data-lk="auth-message"]');
const json = (body: object, status: number) => async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const example: HookItem = { type: 'button', label: 'Sign in with Example', href: 'https://login.example.com/x' };

describe('the message on the sign-in page', () => {
  it('is above the hooks and the form, in the card', () => {
    signIn({ hooks: { 'auth.login.before': [{ type: 'text', text: 'Staff only' }], 'auth.login.after': [example] } }, { type: 'danger', message: 'No.' });
    const parts = [...document.querySelectorAll('.card [data-lk="auth-message"], .card [data-hook], .card form')];
    expect(parts.map((e) => e.getAttribute('data-lk') === 'auth-message' ? 'message' : e.getAttribute('data-hook') ?? e.tagName.toLowerCase()))
      .toEqual(['message', 'auth.login.before', 'form', 'auth.login.after']);
  });

  it("is an alert that looks like the form's errors when it is a danger", () => {
    signIn({}, { type: 'danger', message: 'Only people of Example may sign in.' });
    expect(message()?.getAttribute('role')).toBe('alert');
    expect(message()?.classList.contains('danger')).toBe(true);
    expect(message()?.textContent).toBe('Only people of Example may sign in.');
  });

  it.each([{ type: 'success', message: 'Signed out.' }, { message: 'Signed out.' }, { type: 'odd', message: 'Signed out.' }])('is a status otherwise: %o', (flash) => {
    signIn({}, flash);
    expect(message()?.getAttribute('role')).toBe('status');
    expect(message()?.classList.contains('danger')).toBe(false);
    expect(message()?.textContent).toBe('Signed out.');
  });

  it('wraps a long word, so an address stays in the card', () => {
    signIn({}, { type: 'danger', message: 'a'.repeat(200) + '@example.com' });
    expect(message()?.classList.contains('break-words')).toBe(true);
  });

  it('is text, never HTML', () => {
    signIn({}, { type: 'success', message: '<b>x</b>' });
    expect(message()?.textContent).toBe('<b>x</b>');
    expect(message()?.querySelector('b')).toBeNull();
  });

  it.each([undefined, null, {}, { type: 'danger', message: '' }, { type: 'danger', message: 42 }, { type: 'danger', message: { a: 1 } }])('is not there without a text: %o', (flash) => {
    signIn({}, flash);
    expect(message()).toBeNull();
    expect(find('form')).not.toBeNull();
  });
});

describe("the server's items around the sign-in form", () => {
  it('open a button in the same tab, as wide as the card', () => {
    signIn({ hooks: { 'auth.login.after': [example] } });
    const button = find('[data-hook="auth.login.after"] a[data-lk="hook-button"]')!;
    expect(button.getAttribute('href')).toBe('https://login.example.com/x');
    expect(button.hasAttribute('target')).toBe(false);
    expect(button.classList.contains('w-full')).toBe(true);
  });

  it('leave a button of a panel hook in a new tab, at its own width', () => {
    const at = { ...panel('Shop'), hooks: { 'topbar.end': [example] } } as unknown as Panel;
    render(<PanelHookContext value={{ panel: at, screen: 'orders' }}><RenderHook name="topbar.end" /></PanelHookContext>);
    const button = find('[data-hook="topbar.end"] a[data-lk="hook-button"]')!;
    expect(button.getAttribute('target')).toBe('_blank');
    expect(button.classList.contains('w-full')).toBe(false);
  });

  it("draw the panel's own icons", () => {
    signIn({ hooks: { 'auth.login.after': [{ ...example, icon: 'example' } as HookItem] }, icons: { example: 'M4 4h16v16H4z' } });
    expect(find('[data-lk="hook-button"] svg path')?.getAttribute('d')).toBe('M4 4h16v16H4z');
  });
});

describe('the layout of the items around the sign-in form', () => {
  const items: HookItem[] = [{ type: 'text', text: 'or' }, { type: 'badge', label: 'Beta' }, { type: 'badge', label: 'Status', href: 'https://status.example.com' }, { type: 'banner', title: 'Maintenance' }, example];
  const centered = (selector: string) => find(selector)?.closest('.justify-self-center') ?? null;

  it('centers a text and a badge at their own width, and lets a banner and a button fill the card', () => {
    signIn({ hooks: { 'auth.login.after': items } });
    expect(find('[data-hook="auth.login.after"]')?.classList.contains('grid')).toBe(true);
    expect(centered('[data-lk="hook-text"]')?.classList.contains('text-center')).toBe(true);
    expect(centered('[data-lk="badge"]')).not.toBeNull();
    expect(centered('[data-lk="hook-badge"]')).not.toBeNull();
    // Only a button stays in the tab here.
    expect(find('[data-lk="hook-badge"]')?.getAttribute('target')).toBe('_blank');
    // A child of the grid without a justify-self stretches.
    expect(find('[data-hook="auth.login.after"] > [data-lk="hook-banner"]')?.className).not.toContain('justify-self');
    expect(find('[data-hook="auth.login.after"] > [data-lk="hook-button"]')?.classList.contains('w-full')).toBe(true);
  });

  it('leaves the items of a panel hook as they are', () => {
    const at = { ...panel('Shop'), hooks: { 'topbar.end': items } } as unknown as Panel;
    render(<PanelHookContext value={{ panel: at, screen: 'orders' }}><RenderHook name="topbar.end" /></PanelHookContext>);
    expect(find('[data-hook="topbar.end"]')?.children).toHaveLength(items.length);
    expect(find('.justify-self-center')).toBeNull();
  });
});

describe('a post button around the sign-in form', () => {
  const press = (answer: () => Promise<Response>) => {
    const asked = vi.fn((_url: string, _init?: RequestInit) => answer());
    vi.stubGlobal('fetch', asked);
    signIn({ hooks: { 'auth.login.after': [{ type: 'button', label: 'Send me a link', href: '/auth/link', post: true }] } });
    fireEvent.click(find('[data-lk="hook-button"]')!);
    expect(asked).toHaveBeenCalledWith('/auth/link', expect.objectContaining({ method: 'POST' }));
  };
  it('says why its request failed', async () => {
    press(json({ message: 'Too many tries.' }, 429));
    await waitFor(() => expect(find('[role="alert"] [data-lk="notice"]')?.textContent).toContain('Too many tries.'));
  });

  it('says what its answer says', async () => {
    press(json({ message: 'The link is on its way.' }, 200));
    await waitFor(() => expect(find('[role="status"] [data-lk="notice"]')?.textContent).toContain('The link is on its way.'));
  });
});

describe("a plugin's component around the sign-in form", () => {
  const listed = [{ id: 'badge', hooks: ['auth.login.after' as const] }];

  it('gets the hook and the screen, and no panel', () => {
    const got: PluginHookProps[] = [];
    larakit({ plugins: [definePlugin({ id: 'badge', hooks: { 'auth.login.after': (props) => { got.push(props); return <p data-test="badge">badge</p>; } } })] });
    signIn({ plugins: listed });
    expect(find('[data-hook="auth.login.after"] [data-test="badge"]')).not.toBeNull();
    expect(got[0]).toEqual({ hook: 'auth.login.after', screen: 'login' });
    expect(got[0]).not.toHaveProperty('panel');
  });

  it("comes after the server's items at the same hook", () => {
    larakit({ plugins: [definePlugin({ id: 'badge', hooks: { 'auth.login.after': () => <p data-test="badge">badge</p> } })] });
    signIn({ plugins: listed, hooks: { 'auth.login.after': [example] } });
    const drawn = [...find('[data-hook="auth.login.after"]')!.children];
    expect(drawn.map((e) => e.getAttribute('data-lk') ?? e.getAttribute('data-test'))).toEqual(['hook-button', 'badge']);
  });

  it("is not drawn when the server doesn't list the plugin", () => {
    larakit({ plugins: [definePlugin({ id: 'other', hooks: { 'auth.login.after': () => <p data-test="other" /> } })] });
    signIn({ plugins: listed });
    expect(find('[data-test="other"]')).toBeNull();
  });

  it("draws nothing when the application didn't register the plugin", () => {
    signIn({ plugins: listed });
    expect(find('[data-lk="hook"]')).toBeNull();
    expect(find('form')).not.toBeNull();
  });

  it('leaves the rest of the page when it breaks', () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    larakit({ plugins: [definePlugin({ id: 'badge', hooks: { 'auth.login.after': () => { throw new Error('broken'); } } })] });
    signIn({ plugins: listed, hooks: { 'auth.login.after': [example] } });
    expect(find('form')).not.toBeNull();
    expect(find('[data-hook="auth.login.after"]')?.children).toHaveLength(1);
    expect(find('[data-lk="hook-button"]')).not.toBeNull();
    expect(said.mock.calls.flat().join(' ')).toContain('Larakit plugin component:');
  });
});

describe('a page of a guest without any of it', () => {
  it('has only the form in the card, as before', () => {
    signIn();
    expect(find('[data-lk="hook"]')).toBeNull();
    const form = find('.card form')!;
    expect(form.parentElement?.className).toBe('mt-5');
    expect(form.parentElement?.children).toHaveLength(1);
    expect(find('[data-lk="notice"]')).toBeNull();
  });

  it.each(['forgot', 'reset'] as const)('draws no hooks and no message on the %s page', (kind) => {
    render(<AuthApp info={guest({ hooks: { 'auth.login.after': [example] } })} kind={kind} message={{ type: 'danger', message: 'No.' }} />);
    expect(find('form')).not.toBeNull();
    expect(find('[data-lk="hook"]')).toBeNull();
    expect(message()).toBeNull();
  });
});

// A plugin turned passwords off: the server says so with `passwords: false`, and leaves the key out otherwise.
describe('the sign-in page without passwords', () => {
  const hooks: AuthInfo['hooks'] = { 'auth.login.before': [{ type: 'text', text: 'Staff only' }], 'auth.login.after': [example] };
  const inCard = () => [...document.querySelectorAll('.card h1, .card [data-lk="auth-message"], .card [data-hook], .card form')]
    .map((e) => e.getAttribute('data-lk') === 'auth-message' ? 'message' : e.getAttribute('data-hook') ?? e.tagName.toLowerCase());

  it('has no form and nothing of it, also when a password can be reset', () => {
    signIn({ passwords: false, reset: true, hooks });
    expect(find('form')).toBeNull();
    expect(find('input[type="email"]')).toBeNull();
    expect(find('input[type="password"]')).toBeNull();
    expect(find('input[type="checkbox"]')).toBeNull();
    expect(find('a[href="/admin/forgot-password"]')).toBeNull();
    expect(find('.card button')).toBeNull();
  });

  it('keeps the title, the message and both hooks, in their order', () => {
    signIn({ passwords: false, hooks }, { type: 'danger', message: 'No.' });
    expect(inCard()).toEqual(['h1', 'message', 'auth.login.before', 'auth.login.after']);
    expect(find('.card h1')?.textContent).toBe('auth.signInTo');
  });

  it('leaves no margin above what is first in the card, nor under what is last', () => {
    signIn({ passwords: false, hooks: { 'auth.login.after': [example] } });
    const after = find('[data-hook="auth.login.after"]');
    expect(after?.parentElement?.children).toHaveLength(1);
    expect(after?.parentElement?.className).toBe('mt-5 *:first:mt-0 *:last:mb-0');
  });

  it.each([undefined, true])('has the form as before with passwords: %o', (passwords) => {
    signIn({ passwords });
    expect(find('.card form input[type="password"]')).not.toBeNull();
    expect(find('.card form input[type="checkbox"]')).not.toBeNull();
    expect(find('.card form a[href="/admin/forgot-password"]')).not.toBeNull();
    expect(find('.card form')?.parentElement?.className).toBe('mt-5');
  });
});

describe('the profile page', () => {
  const profile = async (more: { passwords?: boolean }) => {
    vi.stubGlobal('fetch', vi.fn(json({ name: 'Ada', email: 'ada@example.com', ...more }, 200)));
    render(<ProfilePage onSaved={() => {}} />);
    await waitFor(() => expect(find('form')).not.toBeNull());
  };

  it('has only the name and email form without passwords', async () => {
    await profile({ passwords: false });
    expect(document.querySelectorAll('form')).toHaveLength(1);
    expect(find('input[name="name"]')).not.toBeNull();
    expect(find('input[name="email"]')).not.toBeNull();
    expect(find('input[name="current_password"]')).toBeNull();
    expect(find('input[type="password"]')).toBeNull();
  });

  it('has both forms without the setting', async () => {
    await profile({});
    expect(document.querySelectorAll('form')).toHaveLength(2);
    expect(find('input[name="current_password"]')).not.toBeNull();
  });
});
