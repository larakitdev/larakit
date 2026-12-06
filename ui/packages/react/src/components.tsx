import { lazy, Suspense, useContext, type ButtonHTMLAttributes, type ComponentType, type ReactNode } from 'react';
import type { Action, Column, Field, FormMode, Group, LayoutPart as PartName, Row, Stat, TenantInfo, Widget } from '@larakit/core';
import { Context } from './context';
import { Guard, partLayers, takePlugins, type AppParts, type LarakitPlugin } from './plugins';

/**
 * What every customizable part gets, besides its own props: `data` is what the server gave with `.props(...)`,
 * `partKey` its key in the page, and `Default` Larakit's own drawing of the part, so that wrapping it is one line:
 * `<props.Default {...props} />`.
 */
export type Customizable<P, D> = P & {
  /** What the server gave with `.props(...)`. */
  data: D;
  /** The part's `data-key`: `.part_key(...)` / `.PartKey(...)`, or its own key or name. */
  partKey: string;
  /** Larakit's own drawing of the part. */
  Default: ComponentType<P & { data?: unknown; partKey?: string }>;
};

type Data = Record<string, unknown>;

/** A section, fieldset, tab, grid or other group of a form: `.component(...)` on the group. */
export type SectionProps<D = Data> = Customizable<{
  heading?: ReactNode;
  description?: ReactNode;
  /** The group's fields, drawn by Larakit. */
  children: ReactNode;
  /** The group as the server describes it. */
  place: Group;
}, D>;

/** The cell of a table column: `.component(...)` on the column. */
export type ColumnCellProps<D = Data, V = unknown> = Customizable<{
  value: V;
  /** The whole row, with the other cells in `row.cells`. */
  row: Row;
  column: Column;
}, D>;

/** The input of a form field: `.component(...)` on the field. Larakit keeps its label, helper and error. */
export type FieldInputProps<D = Data, V = unknown> = Customizable<{
  value: V;
  /** Changes the value that the form sends. */
  set: (value: unknown) => void;
  field: Field;
  /** The input's id, which the label points to. */
  id: string;
  invalid: boolean;
  /** The id of the error text, for `aria-describedby`. */
  describedBy?: string;
  required?: boolean;
  disabled?: boolean;
  /** Where a select that asks the server gets its options. */
  options?: string;
  /**
   * The screen's JSON endpoints, `/admin/api/orders`: options, `uploads/{field}` and `files/{field}`. In an action's
   * form it is the action's address, such as `/admin/api/orders/7/actions/ship`, which takes the same `uploads/{field}`
   * and `files/{field}`.
   */
  api?: string;
  /** The record the form edits, if it edits one. */
  record?: string;
  /** Every error of the form, by its place: `items.0.sku` for a field of a repeater row. */
  errors?: Record<string, string>;
  /** The field's place in the form's errors: its key, or `items.0.sku` inside a repeater. */
  path?: string;
}, D>;

/** The button of a row action: `.component(...)` on the action. */
export type ActionButtonProps<D = Data> = Customizable<{
  action: Action;
  row: Row;
  /** Runs the action, asking first when it has a question or a form. */
  run: () => void;
}, D>;

/** The panel's name or logo at the top of the menu: `part("brand", ...)`. */
export type BrandProps = Customizable<{
  name: string; logo?: string; href: string;
  /** The side menu is narrowed to its icons: there is room for a small picture, not the name. */
  rail?: boolean;
}, Data>;

/** One entry of the menu: a screen, a page or the dashboard. */
export type NavItem = { name: string; label: string; href: string; current: boolean; icon?: string; group?: string };
/** The menu of screens: `part("nav", ...)`. A menu of the application's own has no narrow form. */
export type NavProps = Customizable<{ items: NavItem[] }, Data>;

/** The bar above the page: `part("topbar", ...)`. */
export type TopbarProps = Customizable<{ title: string; user?: { name: string; email?: string } }, Data>;

/** The choice of tenant, under the brand, when the panel has tenancy: `part("tenantSwitcher", ...)`. */
export type TenantSwitcherProps = Customizable<{
  tenants: TenantInfo[];
  /** The tenant the pages show, as the server marks it. */
  active?: TenantInfo;
  /** Switches to a tenant. */
  choose: (tenant: TenantInfo) => void;
  /** The side menu is narrowed to its icons. */
  rail?: boolean;
}, Data>;

/** The heading of a screen with its buttons: `part("header", ...)`. */
export type HeaderProps = Customizable<{ title: string; actions?: ReactNode }, Data>;

/** Where the page is in the panel, above its heading: `part("breadcrumb", ...)`. The last item is the page itself. */
export type BreadcrumbProps = Customizable<{ items: { label: string; href?: string }[] }, Data>;

/** The table of a screen's list: `part("table", ...)`. Its own component can draw the rows any way it likes. */
export type TableProps = Customizable<{
  /** The columns the table shows. */
  columns: Column[];
  rows: Row[];
  /** `total` or `-total`, as in the address. */
  sort?: string;
  /** Sorts by a column, or turns its sorting around. */
  sortBy: (column: string) => void;
  /** Larakit's cell, which draws `.component(...)` and `part("cell", ...)` too. */
  Cell: ComponentType<{ column: Column; row: Row }>;
  /** The row's buttons: edit and its actions. */
  Actions: ComponentType<{ row: Row }>;
}, Data>;

/** Every cell of a table: `part("cell", ...)`. A column's own `.component(...)` comes first. `data` is the column's `.props(...)`. */
export type CellProps<D = Data, V = unknown> = ColumnCellProps<D, V>;

/** A small colored label, such as a status or a count: `part("badge", ...)`. */
export type BadgeProps = Customizable<{ color?: string; children: ReactNode }, Data>;

/** What a table without rows shows: `part("empty", ...)`. */
export type EmptyProps = Customizable<{ text: string }, Data>;

/** The pages under a table: `part("pagination", ...)`. */
export type PaginationProps = Customizable<{ page: number; lastPage: number; total: number; from: number; to: number; go: (page: number) => void }, Data>;

/** The filters above a table: `part("filters", ...)`. */
export type FiltersProps = Customizable<{
  filters: Field[];
  /** What each filter holds now, by its key, as in the address. */
  values: Record<string, string | string[] | undefined>;
  /** Changes a filter, which reloads the table. */
  set: (filter: string, value: string | string[]) => void;
  /** Larakit's input of one filter. */
  Filter: ComponentType<{ filter: Field }>;
}, Data>;

/** A record's form, with every field in its layout: `part("form", ...)`. */
export type FormProps = Customizable<{
  fields: Field[];
  mode: FormMode;
  values: Record<string, unknown>;
  errors: Record<string, string>;
  /** The fields in the screen's layout: sections, grids and tabs. */
  children: ReactNode;
  /** One field, by its key, with its label, input and error. */
  Field: ComponentType<{ name: string }>;
}, Data>;

/** Every field of a form, with its label, helper and error around the input: `part("field", ...)`. `data` is the field's `.props(...)`. */
export type FieldProps<D = Data> = Customizable<{
  field: Field;
  /** The input's id, which the label points to. */
  id: string;
  /** The field's place in the form's errors: its key, or `items.0.sku` inside a repeater. */
  path: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** The input: Larakit's, or the field's own `.component(...)`. */
  children: ReactNode;
}, D>;

/** Every button Larakit draws: `part("button", ...)`. */
export type ButtonProps = Customizable<ButtonHTMLAttributes<HTMLButtonElement> & {
  /** primary for a solid button, danger for one that destroys, plain for the rest. */
  tone?: 'primary' | 'plain' | 'danger';
  /** The color the server or Larakit gave it: gray, primary, info, success, warning, danger, indigo, ... */
  color?: string;
  variant?: 'solid' | 'soft' | 'outline' | 'ghost' | 'link';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  icon?: string;
  /** Only the icon is shown, with the text as its tooltip. */
  iconOnly?: boolean;
  /** Which button it is, such as `save`, `cancel` or `action-publish`, as Larakit's own button has in data-lk. */
  'data-lk'?: string;
}, Data>;

/** A row of tabs: the list's tabs, and the tabs of a form, `part("tabs", ...)`. */
export type TabsProps = Customizable<{
  tabs: { name: string; label: string; badge?: number | string; color?: string; wrong?: boolean }[];
  /** The name of the tab that is open. */
  active: string;
  select: (name: string) => void;
  /** What the open tab shows. The list's tabs have none: they filter the table under them. */
  children?: ReactNode;
}, Data>;

/** A dialog over the page: a record's form, an action's question, `part("modal", ...)`. */
export type ModalProps = Customizable<{
  title: ReactNode;
  width: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  close: () => void;
  /** The buttons under it. */
  footer?: ReactNode;
  children: ReactNode;
}, Data>;

/** The dashboard's widgets: `part("dashboard", ...)`. */
export type DashboardProps = Customizable<{
  widgets: Widget[];
  /** Larakit's widget, with what it shows. */
  Widget: ComponentType<{ widget: Widget }>;
}, Data>;

/** One widget of the dashboard, around what it shows: `part("widget", ...)`. */
export type WidgetProps = Customizable<{
  widget: Widget;
  /** What the widget shows, drawn by Larakit: its numbers, chart or list. */
  children: ReactNode;
}, Data>;

/** One number of a stats widget: `part("stat", ...)`. */
export type StatProps = Customizable<{ stat: Stat; href?: string }, Data>;

/** The message after a save or an action: `part("toast", ...)`. */
export type ToastProps = Customizable<{ type: 'success' | 'danger'; message: string; close: () => void }, Data>;

/** What shows while a part waits for the server: `part("loading", ...)`. */
export type LoadingProps = Customizable<{ kind: 'page' | 'table' | 'form' | 'widget' }, Data>;

/**
 * The body of `larakit/Error`, a page of the panel that is forbidden (403), not found (404) or failed (500), inside the
 * panel's menu: `part("error", ...)`. A 403 reads as a 404, so nobody learns what they may not open. `retry` is there
 * only when the page failed.
 */
export type ErrorProps = Customizable<{ status: number; title: string; message: string; home: string; retry?: () => void }, Data>;

/** The props of each part of the layout that `part(...)` can give to the application: one for every `LayoutPart`. */
export type LayoutPartProps = {
  brand: BrandProps; nav: NavProps; topbar: TopbarProps; tenantSwitcher: TenantSwitcherProps; header: HeaderProps;
  breadcrumb: BreadcrumbProps; table: TableProps; cell: CellProps; badge: BadgeProps; empty: EmptyProps;
  pagination: PaginationProps; filters: FiltersProps; form: FormProps; field: FieldProps; button: ButtonProps;
  section: SectionProps; tabs: TabsProps; modal: ModalProps; dashboard: DashboardProps; widget: WidgetProps;
  stat: StatProps; toast: ToastProps; loading: LoadingProps; error: ErrorProps;
};

// Every part of the protocol has its props, and nothing else does.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const everyPart: Same<keyof LayoutPartProps, PartName> = true;
void everyPart;

/** A part's own props, without what `Part` adds: what Larakit's drawing of it takes. */
export type PartOwn<P> = Omit<P, 'data' | 'partKey' | 'Default'> & { partKey?: string };

type Module = { default: ComponentType<any> };
/** What `import.meta.glob` gives for a file: the module, or a function that loads it. */
type Found = unknown;

export type Setup = {
  /**
   * The application's components, as `import.meta.glob('./larakit/components/**\/*.tsx')` gives them. The glob
   * has to be in the application's code: Vite finds its files from the file the glob is written in.
   */
  components?: Record<string, Found>;
  /**
   * The panel's plugins, from their ui that the application copies to `resources/js/larakit/plugins/{id}`:
   * `plugins: [stars()]`. A part that several replace is drawn by the one
   * later in the list; its `Default` draws the one before it.
   */
  plugins?: LarakitPlugin[];
  /**
   * The application's own components for parts of the layout, in every panel: `parts: { section: MySection }`. They
   * come after every plugin's, and the server's `part(...)` comes after them.
   */
  parts?: AppParts;
};

const found = new Map<string, Found>();
const drawn = new Map<string, ComponentType<any>>();
const folder = 'larakit/components/';

/** The name that `.component(...)` gives to a file: `./larakit/components/orders/Header.tsx` is `orders/Header`. */
export function componentName(path: string): string {
  const at = path.lastIndexOf(folder);
  return (at < 0 ? path.replace(/^\.\//, '') : path.slice(at + folder.length)).replace(/\.[jt]sx?$/, '');
}

/** Tells Larakit about the application's own components. Call it once, in the application's `app.tsx`. */
export function larakit(setup: Setup): void {
  for (const [path, module] of Object.entries(setup.components ?? {})) found.set(componentName(path), module);
  takePlugins(setup.plugins, setup.parts);
  drawn.clear();
  // Start loading them all now. The server draws a page in one go and can't wait for a component that is still
  // loading ("Switched to client rendering"); the browser would otherwise load one only when it is first drawn, such
  // as a modal on the first click.
  void larakitReady();
}

/**
 * Loads every component that `larakit(...)` was given as a function, as `import.meta.glob` without `eager` gives
 * them. A component that has loaded is drawn at once, also on the server. The server starts this by itself; an SSR
 * entry that awaits it before the first page is drawn never draws a part with Larakit's own drawing instead.
 */
export function larakitReady(): Promise<void> {
  return Promise.all([...found].map(([name, module]) => typeof module !== 'function' ? undefined
    : (module as () => Promise<Module>)().then((loaded) => {
      // A component already drawn stays the same one, so React keeps what it shows.
      if (loaded.default && found.get(name) === module && !drawn.has(name)) drawn.set(name, loaded.default);
    }, () => {}))).then(() => {});
}

/** The component that `.component(name)` names, or null when the application doesn't have it. */
export function component(name: string): ComponentType<any> | null {
  const known = drawn.get(name);
  if (known) return known;
  const module = found.get(name);
  if (!module) return null;
  const made = typeof module === 'function' ? lazy(module as () => Promise<Module>) : (module as Partial<Module>).default;
  if (!made) return null;
  drawn.set(name, made);
  return made;
}

type Layer = { component: ComponentType<any>; plugin?: string };

type PartArgs<P> = {
  /** The application's component, from `.component(...)`; Larakit's drawing without one. */
  name?: string;
  /**
   * Who draws the part between Larakit and `name`, from the bottom: plugins, the application's `parts`, the
   * server's `part(...)`. `name` replaces them all.
   */
  layers?: (Layer | string)[];
  data?: unknown;
  partKey: string;
  props: P;
  Default: ComponentType<P & { data?: unknown; partKey?: string }>;
};

const plain = new WeakMap<ComponentType<any>, ComponentType<any>>();

/**
 * Larakit's drawing as the application's component gets it: `<props.Default {...props} />` passes the component's
 * own `data` and `Default` along, which Larakit's drawing doesn't take and must not put on an element.
 */
function forApp(Default: ComponentType<any>): ComponentType<any> {
  let made = plain.get(Default);
  if (!made) {
    const Inner = Default;
    // A layer under it is someone's component, which takes data too.
    made = stacked.has(Inner)
      ? function LarakitDefault({ Default: _d, ...rest }: Record<string, unknown>) { return <Inner {...rest} />; }
      : function LarakitDefault({ Default: _d, data: _data, ...rest }: Record<string, unknown>) { return <Inner {...rest} />; };
    plain.set(Default, made);
  }
  return made;
}

const stacked = new WeakSet<ComponentType<any>>();
const stacks = new WeakMap<ComponentType<any>, WeakMap<ComponentType<any>, ComponentType<any>>>();

/**
 * `Upper` drawn over `Lower`: its `Default` draws `Lower` with the same props. The same pair is the same component
 * from one drawing to the next, so React keeps what it shows. A plugin's component that breaks shows `Lower`.
 */
function stack(Upper: ComponentType<any>, Lower: ComponentType<any>, plugin: boolean): ComponentType<any> {
  let under = stacks.get(Upper);
  if (!under) stacks.set(Upper, (under = new WeakMap()));
  let made = under.get(Lower);
  if (!made) {
    const Default = forApp(Lower);
    made = function LarakitLayer({ Default: _d, ...props }: Record<string, unknown>) {
      const drawn = <Upper {...props} data={props.data ?? {}} Default={Default} />;
      return plugin ? <Guard fallback={<Default {...props} />}>{drawn}</Guard> : drawn;
    };
    stacked.add(made);
    under.set(Lower, made);
  }
  return made;
}

/** Says that the application has no component by this name. */
export function Missing({ name }: { name: string }) {
  return (
    <span data-lk="missing-component" role="alert" className="block rounded-(--lk-radius) p-2 text-xs ring-1 ring-(--lk-danger) text-(--lk-danger)">
      Larakit: there is no resources/js/larakit/components/{name}.tsx, or app.tsx doesn't pass it to larakit(&#123; components &#125;). Run larakit:doctor.
    </span>
  );
}

/** Draws a part with the application's component when the server names one, and with Larakit's otherwise. */
export function Part<P extends object>({ name, layers, data, partKey, props, Default }: PartArgs<P>) {
  let Drawn: ComponentType<any> = Default;
  if (name) {
    const Found = component(name);
    if (!Found) return <Missing name={name} />;
    Drawn = stack(Found, Default, false);
  } else {
    for (const layer of layers ?? []) {
      const Found = typeof layer === 'string' ? component(layer) : layer.component;
      if (!Found) return <Missing name={layer as string} />;
      Drawn = stack(Found, Drawn, typeof layer !== 'string' && !!layer.plugin);
    }
  }
  if (Drawn === Default) return <Default {...props} partKey={partKey} />;
  return (
    // While the application's component is still loading, draw nothing rather than Larakit's own part: the visitor
    // would see Larakit's drawing turn into the application's (a centered dialog becoming a drawer).
    <Suspense fallback={null}>
      <Drawn {...props} data={data ?? {}} partKey={partKey} />
    </Suspense>
  );
}

/**
 * Draws a part of the layout with the application's component that `part(...)` names, or with Larakit's.
 * `name` is an item's own `.component(...)`, which comes first; `data` and `partKey` are the item's, when it has them.
 * Without it, the part is drawn by, from the top: the server's `part(...)`, the application's `larakit({ parts })`,
 * then the panel's plugins that replace it, the later one in `larakit({ plugins })` first; each one's `Default`
 * draws the one under it, down to Larakit's. Outside a Larakit page there is no panel, and the part is Larakit's.
 */
export function LayoutPart<K extends keyof LayoutPartProps>({ part, props, Default, name, data, partKey }: {
  part: K;
  props: Omit<LayoutPartProps[K], 'data' | 'partKey' | 'Default'>;
  Default: ComponentType<any>;
  name?: string;
  data?: unknown;
  partKey?: string;
}) {
  const kit = useContext(Context);
  const server = kit?.panel.parts?.[part];
  const layers: (Layer | string)[] = kit ? partLayers(part, kit.panel.plugins) : [];
  if (server) layers.push(server);
  return <Part name={name} layers={layers} data={data} partKey={partKey ?? part} props={props} Default={Default} />;
}
