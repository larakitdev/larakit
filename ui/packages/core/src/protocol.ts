// The props of Larakit's Inertia pages. They are what the JSON protocol sends (protocol/panel.schema.json), so
// the same server code answers both.

export type Look = {
  format?: 'date' | 'datetime' | 'time' | 'since' | 'number' | 'money';
  decimals?: number;
  currency?: string;
  cents?: boolean;
  prefix?: string;
  suffix?: string;
  limit?: number;
  align?: 'center' | 'end';
  noWrap?: boolean;
  copyable?: boolean;
  description?: boolean;
  toggleable?: boolean;
  hidden?: boolean;
  placeholder?: string;
  colors?: Record<string, string>;
  labels?: Record<string, string>;
  color?: string;
  [key: string]: unknown;
};

export type Column = Custom & { key: string; label: string; type: string; look?: Look; sortable: boolean; searchable: boolean };
export type Choice = { value: string | number | boolean; label: string; group?: string; description?: string; disabled?: boolean; icon?: string };
export type Condition = { field: string; values?: string[]; not?: boolean };
export type FieldLook = {
  helper?: string; hint?: string; placeholder?: string; prefix?: string; suffix?: string; required?: boolean; readOnly?: boolean;
  input?: string; rows?: number; span?: number; min?: unknown; max?: unknown; step?: unknown;
  /** The fields of each row of a repeater. */
  fields?: Field[];
  minItems?: number; maxItems?: number; addLabel?: string; itemLabel?: string; columns?: number; table?: boolean;
  [key: string]: unknown;
};
/** How a file field takes files: `file` on the field. A file goes to the screen's `uploads/{field}` endpoint first. */
export type FileSettings = { accept?: string[]; maxSize: number; multiple?: boolean; maxFiles?: number; image?: boolean };
export type Field = Custom & {
  key: string;
  label: string;
  type: string;
  options?: Choice[];
  select?: { multiple?: boolean; searchable?: boolean; clearable?: boolean; remote?: boolean; placeholder?: string };
  default?: unknown;
  look?: FieldLook;
  file?: FileSettings;
  visibleWhen?: Condition[];
  requiredWhen?: Condition[];
  disabledWhen?: Condition[];
  hiddenOn?: string[];
  disabledOn?: string[];
};
export type Group = { type: 'section' | 'fieldset' | 'grid' | 'tabs' | 'tab' | 'callout' | 'wizard' | 'step'; heading?: string; description?: string; columns?: number; span?: number; icon?: string; visibleWhen?: Condition[]; items: Place[] } & Custom;
export type Place = { field: string } | Group;
export type FormLayout = { columns?: number; width?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'; items: Place[] };
export type Action = Custom & { name: string; label: string; confirm: string; danger: boolean; icon?: string; form?: Field[]; color?: string; place?: 'menu' | 'row'; submitLabel?: string; cancelLabel?: string };
export type TableTab = { name: string; label: string; icon?: string; color?: string };

/** A screen, as `screen` on a list page. */
export type Screen = {
  name: string;
  label: string;
  icon?: string;
  group?: string;
  columns: Column[];
  fields: Field[];
  actions: Action[];
  canCreate: boolean;
  form?: FormLayout;
  filters?: Field[];
  sort?: string;
  perPage?: number;
  perPages?: number[];
  tabs?: TableTab[];
  table?: { empty?: string; emptyDescription?: string; striped?: boolean };
};

export type Row = { id: string; cells: Record<string, unknown>; can: { update: boolean; actions: string[] } };
/** A page of rows, as `table` on a list page. */
export type Table = { data: Row[]; total: number; page: number; lastPage: number; tabCounts?: Record<string, number> };
/** A record in its form, as `modal.record`. `version` is sent back, so a change in between is noticed. */
export type FormRecord = { id: string; version: string; values: Record<string, unknown> };
export type Modal = { mode: 'create' } | { mode: 'edit'; record: FormRecord };

export type Link = { label: string; href: string; icon?: string; post?: boolean };
/** The panel, as `larakit` on every page. */
export type Panel = {
  protocol: number;
  name: string;
  locale?: string;
  dir?: 'ltr' | 'rtl';
  logo?: string;
  messages?: Record<string, string>;
  user?: { name: string; detail: string; avatar: string } | null;
  userMenu?: Link[];
  links?: Link[];
  resources: Pick<Screen, 'name' | 'label' | 'icon' | 'group'>[];
  /** The application's components for parts of the layout, such as `{ brand: 'PanelBrand' }`. */
  parts?: Record<string, string>;
};

/** How a part names the application's component that draws it: `.component(...)`, `.props(...)`, `.part_key(...)`. */
export type Custom = { component?: string; props?: Record<string, unknown>; partKey?: string };

/** What the list was asked for, as `query`: the address, read back. */
export type ListQuery = { search?: string; sort?: string; tab?: string; page?: string; perPage?: string; filters: Record<string, string | string[]> };

/** The props of `larakit/Resource/Index`. */
export type IndexProps = { larakit: Panel; screen: Screen; table: Table; query: ListQuery; modal: Modal | null };

/** What the server flashes after a save or an action, as `flash.larakit`. */
export type Flash = { type: 'success' | 'danger'; message: string };
