import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import type { Group } from '@larakit/core';

/** What a section's own component gets: `.props(...)` on the server arrives as `data`. */
export type SectionProps<D = Record<string, unknown>> = {
  heading?: ReactNode;
  description?: ReactNode;
  /** What the server gave with `.props(...)`. */
  data: D;
  /** The section's fields, drawn by Larakit. */
  children: ReactNode;
  /** The section as the server describes it. */
  place: Group;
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

/** Draws the application's component in place of Larakit's, or says plainly that its file is missing. */
export function Own({ name, props }: { name: string; props: Record<string, unknown> }) {
  const Found = component(name);
  if (!Found) {
    return (
      <p data-lk="missing-component" role="alert" className="col-span-full rounded-(--lk-radius) p-3 text-sm ring-1 ring-(--lk-danger) text-(--lk-danger)">
        Larakit: there is no resources/js/larakit/components/{name}.tsx, or app.tsx doesn't pass it to larakit(&#123; components &#125;). Run larakit:doctor.
      </p>
    );
  }
  return <Suspense fallback={null}><Found {...props} /></Suspense>;
}
