import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Dir = 'ltr' | 'rtl';
export type Messages = Record<string, string>;

type State = { locale: string; bcp47: string; dir: Dir; messages: Messages };

// The server sends every message of the panel's language, English for a key it lacks.
const fallback: Messages = {};
const RTL = new Set(['ar', 'ckb', 'fa', 'he', 'ur']);

export const toBcp47 = (code: string) => (code || 'en').replace(/_/g, '-');

function resolveState(locale = 'en', dir?: Dir, messages: Messages = {}): State {
  const clean = locale || 'en';
  const resolvedDir: Dir = dir === 'rtl' || dir === 'ltr' ? dir : RTL.has(clean.split(/[-_]/)[0]) ? 'rtl' : 'ltr';
  return { locale: clean, bcp47: toBcp47(clean), dir: resolvedDir, messages };
}

export function formatMessage(messages: Messages, key: string, vars?: Record<string, string | number>): string {
  const raw = messages[key] ?? fallback[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

let current: State = resolveState();

export function setI18n(locale = 'en', dir?: Dir, messages: Messages = {}) {
  current = resolveState(locale, dir, messages);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = current.bcp47;
    document.documentElement.dir = current.dir;
  }
}

export function t(key: string, vars?: Record<string, string | number>): string {
  return formatMessage(current.messages, key, vars);
}

export function intlLocale(): string | undefined {
  return current.bcp47 || undefined;
}

const I18nContext = createContext<State>(current);

export function I18nProvider({ locale = 'en', dir, messages = {}, children }: { locale?: string; dir?: Dir; messages?: Messages; children: ReactNode }) {
  const state = useMemo(() => resolveState(locale, dir, messages), [locale, dir, messages]);

  useEffect(() => {
    current = state;
    if (typeof document !== 'undefined') {
      document.documentElement.lang = state.bcp47;
      document.documentElement.dir = state.dir;
    }
  }, [state]);

  return <I18nContext value={state}>{children}</I18nContext>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export function useT() {
  const { messages } = useContext(I18nContext);
  return useCallback((key: string, vars?: Record<string, string | number>) => formatMessage(messages, key, vars), [messages]);
}
