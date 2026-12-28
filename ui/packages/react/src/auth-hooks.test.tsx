// #54: the panel's own sign-in page draws the message that the server flashed, and the two render hooks around the
// form: the server's items and the components of the plugins it lists. A guest has no panel, so neither gets one.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import type { Flash } from '@larakit/core';
import { larakit } from './components';
import { panel } from './fixtures';
import type { HookItem, Panel } from './kit/api';
import { AuthApp, type AuthInfo } from './kit/auth';
import { PanelHookContext, RenderHook } from './kit/plugins';
import { definePlugin, type PluginHookProps } from './plugins';

afterEach(() => { cleanup(); larakit({}); vi.restoreAllMocks(); });

const guest = (more: Partial<AuthInfo> = {}): AuthInfo =>
  ({ name: 'Shop', theme: panel('Shop').theme as AuthInfo['theme'], login: '/admin/login', home: '/admin', reset: true, ...more });
const signIn = (more: Partial<AuthInfo> = {}, message?: unknown) => render(<AuthApp info={guest(more)} kind="login" message={message as Flash | undefined} />);
const find = (selector: string) => document.querySelector(selector);
const message = () => find('[data-lk="auth-message"]');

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
  });

  it.each(['forgot', 'reset'] as const)('draws no hooks and no message on the %s page', (kind) => {
    render(<AuthApp info={guest({ hooks: { 'auth.login.after': [example] } })} kind={kind} message={{ type: 'danger', message: 'No.' }} />);
    expect(find('form')).not.toBeNull();
    expect(find('[data-lk="hook"]')).toBeNull();
    expect(message()).toBeNull();
  });
});
