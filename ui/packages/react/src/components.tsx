import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import type { Action, Column, Field, Group, Row } from '@larakit/core';
import { useLarakit } from './context';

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
  /** The screen's JSON endpoints, `/admin/api/orders`: options, `uploads/{field}` and `files/{field}`. */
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
export type BrandProps = Customizable<{ name: string; logo?: string; href: string }, Data>;
/** The menu of screens: `part("nav", ...)`. */
export type NavProps = Customizable<{ items: { name: string; label: string; href: string; current: boolean }[] }, Data>;
/** The bar above the page: `part("topbar", ...)`. */
export type TopbarProps = Customizable<{ title: string; user?: { name: string; email?: string } }, Data>;
/** The heading of a screen with its buttons: `part("header", ...)`. */
export type HeaderProps = Customizable<{ title: string; actions: ReactNode }, Data>;
/** What a table without rows shows: `part("empty", ...)`. */
export type EmptyProps = Customizable<{ text: string }, Data>;
/** The pages under a table: `part("pagination", ...)`. */
export type PaginationProps = Customizable<{ page: number; lastPage: number; total: number; from: number; to: number; go: (page: number) => void }, Data>;
/** The message after a save or an action: `part("toast", ...)`. */
export type ToastProps = Customizable<{ type: 'success' | 'danger'; message: string }, Data>;

/** The props of each part of the layout that `part(...)` can give to the application. */
export type LayoutPartProps = {
  brand: BrandProps; nav: NavProps; topbar: TopbarProps; header: HeaderProps;
  empty: EmptyProps; pagination: PaginationProps; toast: ToastProps;
};

type Module = { default: ComponentType<any> };
/** What `import.meta.glob` gives for a file: the module, or a function that loads it. */
type Found = unknown;

export type Setup = {
  /**
   * The application's components, as `import.meta.glob('./larakit/components/**\/*.tsx')` gives them. The glob
   * has to be in the application's code: Vite finds its files from the file the glob is written in.
   */
  components?: Record<string, Found>;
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
  drawn.clear();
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

type PartArgs<P> = {
  /** The application's component, from `.component(...)`; Larakit's drawing without one. */
  name?: string;
  data?: unknown;
  partKey: string;
  props: P;
  Default: ComponentType<P & { data?: unknown; partKey?: string }>;
};

/** Draws a part with the application's component when the server names one, and with Larakit's otherwise. */
export function Part<P extends object>({ name, data, partKey, props, Default }: PartArgs<P>) {
  if (!name) return <Default {...props} partKey={partKey} />;
  const Found = component(name);
  if (!Found) {
    return (
      <span data-lk="missing-component" role="alert" className="block rounded-(--lk-radius) p-2 text-xs ring-1 ring-(--lk-danger) text-(--lk-danger)">
        Larakit: there is no resources/js/larakit/components/{name}.tsx, or app.tsx doesn't pass it to larakit(&#123; components &#125;). Run larakit:doctor.
      </span>
    );
  }
  return (
    <Suspense fallback={<Default {...props} partKey={partKey} />}>
      <Found {...props} data={data ?? {}} partKey={partKey} Default={Default} />
    </Suspense>
  );
}

/** Draws a part of the layout with the application's component that `part(...)` names, or with Larakit's. */
export function LayoutPart<K extends keyof LayoutPartProps>({ part, props, Default }: {
  part: K;
  props: Omit<LayoutPartProps[K], 'data' | 'partKey' | 'Default'>;
  Default: ComponentType<any>;
}) {
  const { panel } = useLarakit();
  return <Part name={panel.parts?.[part]} partKey={part} props={props} Default={Default} />;
}
