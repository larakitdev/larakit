import { Component, type ComponentType, type ReactNode } from 'react';
import type { HookName, PanelPlugin } from '@larakit/core';
import type { LayoutPartProps } from './components';
import { api } from './kit/api';

/**
 * Plugins 2: a plugin is a Go module or Rust crate (its routes, permissions, pages and widgets) with a `ui` folder of
 * React code that draws it. The application copies that folder to `resources/js/larakit/plugins/{id}` and passes it
 * to `larakit({ plugins: [stars()] })` in `app.tsx`; its Vite builds it with the rest, with HMR and TypeScript.
 */

/** A plugin's column type, such as `stars/stars`: the cell of a table or a list widget. */
export type PluginColumnProps = {
  value: unknown;
  /** The whole row, by column key. */
  row: Record<string, unknown>;
  /** What the column's server code gave with `.props(...)`. */
  props: Record<string, unknown>;
};

/** A plugin's field type: the input of a form field. Larakit keeps the label, helper and error. Values are text. */
export type PluginFieldProps = {
  /** The input's id, which the label points to. */
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  /** The id of the error text, for `aria-describedby`. */
  describedBy?: string;
  props: Record<string, unknown>;
};

/** A plugin's widget type: what its server code answered. Larakit draws the card, title, loading and errors. */
export type PluginWidgetProps = { data: Record<string, unknown> };

/** What `run(name, payload)` of a page answers: the action's message, or why it did not run. */
export type RunResult =
  | { ok: true; message: string }
  | {
      ok: false;
      /** The HTTP status: 403 when the visitor may not run it (or the panel is a preview), 422 when the payload is invalid. */
      status: number;
      message: string;
      /** The payload's field errors, by field. */
      errors: Record<string, string[]>;
    };

/**
 * What a page's component gets: a page of the panel that `.component(...)` (Rust) or `Component(...)` (Go) gives to
 * the application's component under `resources/js/larakit/components`, or a plugin's page at `{p}/{plugin}/{page}`.
 * Larakit draws the menu, the heading and the page's buttons around it.
 *
 * ```tsx
 * export default function Report({ data, run }: PageProps<{ total: number }>) {
 *   return <button onClick={() => run('recount')}>{data.total}</button>;
 * }
 * ```
 */
export type PageProps<T = Record<string, unknown>> = {
  /** What the page's `Load` (Go) or `load` (Rust) answered. It comes with the page, so the server draws it too. */
  data: T;
  /** What follows a plugin's page in the address, `42` in `/admin/stars/ratings/42`, still encoded; empty otherwise. */
  path: string;
  /** A link to a path below a plugin's page, or to the page itself without one. */
  href: (path?: string) => string;
  /** Loads `data` again (an Inertia partial reload). */
  reload: () => void;
  /**
   * Runs one of the page's actions or calls on the server, `.actions(...)` and `.calls(...)` (Rust) or `Actions` and
   * `Calls` (Go), with `payload` as its JSON body, which a call or an action with a form validates. It sends the
   * CSRF token, shows the answer's message (or the error) as Larakit's toast, and loads `data` again when it ran. It
   * asks no question first: a button's `confirm` is for Larakit's own buttons. It never throws.
   */
  run: (name: string, payload?: Record<string, unknown>) => Promise<RunResult>;
};

/**
 * What a widget's component gets: the application's component that `ComponentWidget` (Go) or `component_widget`
 * (Rust) names under `resources/js/larakit/components`. Larakit draws the card, the title, the links, the filters,
 * loading and errors around it, and polls it when the widget polls.
 */
export type ComponentWidgetProps<T = Record<string, unknown>> = {
  /** What the widget's load answered, for the dates and filters chosen. */
  data: T;
  /** Loads `data` again. */
  reload: () => void;
};

/** A plugin's page, at `{p}/{plugin}/{page}`: the same props as any page's component. */
export type PluginPageProps<T = Record<string, unknown>> = PageProps<T>;

/** A plugin's bar: a button, or anything small, in the topbar, or below the side menu without a topbar. */
export type PluginBarProps = { place: 'topbar' | 'side' };

/**
 * A plugin's component at a render hook, with what the place around it knows. At `auth.login.before` and
 * `auth.login.after`, on the sign-in page, it gets no `panel` and must be self-contained: `useLarakit()` and the
 * plugin's guarded routes don't work for a guest.
 */
export type PluginHookProps = { hook: HookName; screen: string; place?: 'topbar' | 'side' } & Record<string, unknown>;

/** The application's own components for parts of the layout, for every panel: `larakit({ parts: { section: MySection } })`. */
export type AppParts = { [P in keyof LayoutPartProps]?: ComponentType<LayoutPartProps[P]> };

/** The parts a plugin may replace: every part of the layout but the brand and the error page, which are the application's. */
export type PluginParts = Omit<AppParts, 'brand' | 'error'>;

/**
 * What a plugin's ui gives to `larakit({ plugins })`. Its names are the ones in its `larakit.json`: a
 * column `stars` there is `columns.stars` here, and a screen names it `stars/stars`. This is public API: only add to it.
 */
export type LarakitPlugin = {
  /** The plugin's id, as its `larakit.json` has it. */
  id: string;
  columns?: Record<string, ComponentType<PluginColumnProps>>;
  fields?: Record<string, ComponentType<PluginFieldProps>>;
  widgets?: Record<string, ComponentType<PluginWidgetProps>>;
  pages?: Record<string, ComponentType<PluginPageProps>>;
  bars?: Record<string, ComponentType<PluginBarProps>>;
  /** Components at render hooks that `hooks` of its `larakit.json` lists. */
  hooks?: Partial<Record<HookName, ComponentType<PluginHookProps>>>;
  /**
   * The parts of the layout it draws, which `replaces` of its `larakit.json` lists. Each gets the part's props, as an
   * application's `part(...)` does, with `Default`: what would be drawn without it.
   */
  parts?: PluginParts;
};

/** Makes a plugin for `larakit({ plugins })`, with its types checked. */
export function definePlugin<T extends LarakitPlugin>(plugin: T): T {
  return plugin;
}

let plugins: LarakitPlugin[] = [];
let ownParts: AppParts = {};

/** What `larakit(...)` was given: the plugins in their order, and the application's own parts. */
export function takePlugins(list: LarakitPlugin[] | undefined, parts: AppParts | undefined): void {
  const seen = new Set<string>();
  plugins = [];
  for (const plugin of list ?? []) {
    if (!plugin || typeof plugin.id !== 'string') { console.error('Larakit: larakit({ plugins }) has something that is not a plugin:', plugin); continue; }
    if (seen.has(plugin.id)) { console.error(`Larakit: the plugin ${plugin.id} is in larakit({ plugins }) twice; the first one is used.`); continue; }
    seen.add(plugin.id);
    plugins.push(plugin);
  }
  ownParts = { ...(parts ?? {}) };
}

/** The plugin that `larakit({ plugins })` has with this id. */
export function registered(id: string): LarakitPlugin | undefined {
  return plugins.find((p) => p.id === id);
}

type Kind = 'columns' | 'fields' | 'widgets' | 'pages';

/** A plugin's component for a type such as `stars/stars`. */
export function pluginComponent<K extends Kind>(kind: K, type: string): NonNullable<LarakitPlugin[K]>[string] | undefined {
  const at = type.indexOf('/');
  if (at < 0) return undefined;
  const map = registered(type.slice(0, at))?.[kind] as Record<string, unknown> | undefined;
  return map?.[type.slice(at + 1)] as NonNullable<LarakitPlugin[K]>[string] | undefined;
}

/** The plugins of this panel that the application registered, in the application's order. */
function installed<P extends Pick<PanelPlugin, 'id'>>(listed: P[] | undefined): [LarakitPlugin, P][] {
  const out: [LarakitPlugin, P][] = [];
  for (const plugin of plugins) {
    const on = listed?.find((p) => p.id === plugin.id);
    if (on) out.push([plugin, on]);
  }
  return out;
}

const told = new Set<string>();
const once = (key: string, message: string) => { if (!told.has(key)) { told.add(key); console.error(message); } };

/** The bars of this panel's plugins, as `stars/ratings`, that their `larakit.json` lists. */
export function pluginBars(listed: PanelPlugin[] | undefined): [string, ComponentType<PluginBarProps>][] {
  return installed(listed).flatMap(([plugin, on]) => Object.entries(plugin.bars ?? {})
    .filter(([name]) => on.bars.includes(name) || void once(`${plugin.id} bar ${name}`, `Larakit: larakit.json of the plugin ${plugin.id} does not list "${name}" in bars.`))
    .map(([name, bar]) => [plugin.id + '/' + name, bar] as [string, ComponentType<PluginBarProps>]));
}

/** The components of this panel's plugins at a render hook, that their `larakit.json` lists. */
export function pluginHooks(name: string, listed: Pick<PanelPlugin, 'id' | 'hooks'>[] | undefined): ComponentType<PluginHookProps>[] {
  return installed(listed).flatMap(([plugin, on]) => {
    const hook = plugin.hooks?.[name as HookName];
    if (!hook) return [];
    if (!on.hooks.includes(name as HookName)) { once(`${plugin.id} hook ${name}`, `Larakit: larakit.json of the plugin ${plugin.id} does not list "${name}" in hooks.`); return []; }
    return [hook];
  });
}

/**
 * Who draws a part of the layout under the server's `part(...)`, from the bottom: this panel's plugins that replace
 * it, in the order of `larakit({ plugins })`, then the application's own `larakit({ parts })`. Each one's `Default`
 * draws the one under it, and Larakit's is at the bottom.
 */
export function partLayers(part: keyof LayoutPartProps, listed: PanelPlugin[] | undefined): { component: ComponentType<any>; plugin?: string }[] {
  const layers: { component: ComponentType<any>; plugin?: string }[] = [];
  for (const [plugin, on] of installed(listed)) {
    const drawn = (plugin.parts as AppParts | undefined)?.[part];
    if (!drawn) continue;
    if (!(on.replaces as string[]).includes(part)) { once(`${plugin.id} part ${part}`, `Larakit: larakit.json of the plugin ${plugin.id} does not list "${part}" in replaces.`); continue; }
    layers.push({ component: drawn, plugin: plugin.id });
  }
  const own = ownParts[part];
  if (own) layers.push({ component: own });
  return layers;
}

/** Whether anything but Larakit draws a part of the layout in this panel. */
export function replaced(part: keyof LayoutPartProps, listed: PanelPlugin[] | undefined, named?: string): boolean {
  return !!named || partLayers(part, listed).length > 0;
}

/** Says, once, which of this panel's plugins have a ui that `larakit({ plugins })` doesn't have. */
export function missingPlugins(listed: PanelPlugin[] | undefined): PanelPlugin[] {
  const missing = (listed ?? []).filter((p) => p.ui && !registered(p.id));
  for (const p of missing) {
    once(`${p.id} missing`, `Larakit: the plugin ${p.name} draws with its ui, which larakit({ plugins }) in app.tsx doesn't have. Copy it to resources/js/larakit/plugins/${p.id}, pass it there and run larakit:doctor.`);
  }
  return missing;
}

/** Asks one of the plugin's own routes, such as `/about` below `{p}/api/plugins/{id}`, with the CSRF token. Fails with `status`, `message` and `errors`. */
export function pluginApi(id: string) {
  return (path: string, { method, body, signal }: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<unknown> => {
    // A path such as /../../posts would leave the plugin's own routes.
    if (!path.startsWith('/') || !new URL('http://x/plugins/' + id + path).pathname.startsWith('/plugins/' + id + '/')) {
      return Promise.reject(new Error('A path starts with / and stays below the plugin.'));
    }
    return api('/plugins/' + id + path, method, body, signal);
  };
}

/** Shows `fallback` when a plugin's component breaks, so the page around it stays. */
export class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(e: unknown) { console.error('Larakit plugin component:', e); }
  render() { return this.state.broken ? this.props.fallback : this.props.children; }
}
