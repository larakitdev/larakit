import { createContext, useContext } from 'react';
import { translator, type Panel } from '@larakit/core';

export type Larakit = { panel: Panel; path: string; t: ReturnType<typeof translator>; locale?: string };

export const Context = createContext<Larakit | null>(null);

export const LarakitProvider = Context.Provider;

/** The panel the page is in, with its translator. */
export function useLarakit(): Larakit {
  const kit = useContext(Context);
  if (!kit) throw new Error('Larakit: a Larakit component is drawn outside a Larakit page.');
  return kit;
}

export function kitFor(panel: Panel, path: string): Larakit {
  return { panel, path, t: translator(panel.messages), locale: panel.locale };
}
