// Pages as the server sends them, for the tests.
import type { Panel, Screen } from '@larakit/core';

/** A panel with nothing but its name and menu. */
export function panel(name: string, menu: Panel['menu'] = []): Panel {
  return {
    protocol: 2, name, logo: '', logoDark: '', icons: {}, locale: 'en', dir: 'ltr', messages: {}, dates: 7,
    theme: { preset: 'ink', mode: 'system', tokens: {}, light: {}, dark: {}, stylesheets: [] },
    layout: { nav: 'side', topbar: 'on', width: 'full', form: 'dialog', groups: 'fixed' },
    parts: {}, user: null, userMenu: [], links: [], plugins: [], menu,
  };
}

/** A screen with the parts a test gives. */
export function screen(given: Pick<Screen, 'name' | 'label'> & Partial<Screen>): Screen {
  return {
    columns: [], fields: [], form: { items: [] }, actions: [], bulk: [], filters: [], canCreate: false, sort: '', perPage: 25,
    perPages: [10, 25, 50], table: {}, ...given,
  };
}
