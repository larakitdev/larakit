// The types of protocol/*.schema.json, written by `bun packages/core/scripts/types.ts` from ui/. Don't change
// this file: change the schema and write it again. A test checks that it is up to date.

/** Protocol 2: the Inertia pages that Larakit's screens answer with at their own addresses, drawn by @larakit/react. The page object is Inertia's; Larakit's part is props. The application's own shared props, such as head or auth, may come along. */
export type Page = ({
  component: "larakit/Resource/Index" | "larakit/Dashboard" | "larakit/Page" | "larakit/Profile" | "larakit/Error" | "larakit/Auth/Login" | "larakit/Auth/ForgotPassword" | "larakit/Auth/ResetPassword";
  url: string;
  version: string;
  /** The props the browser keeps across visits. A key is the prop's name and a fingerprint of its value, the first 16 hex digits of its SHA-256, so a browser that holds another value is sent it again. */
  onceProps?: Record<string, {
    prop: "larakit" | "screen";
    expiresAt?: number | null;
  }>;
  flash?: PageFlash;
  props: Record<string, unknown>;
}) & (unknown & unknown & unknown & unknown & unknown & unknown & unknown & unknown);

/** The props of larakit/Resource/Index: a screen's list, with its form open over it when modal is set. GET {p}/{screen}, {p}/{screen}/create and {p}/{screen}/{id}/edit. A partial reload (X-Inertia-Partial-Data) carries only the props it names; larakit and screen are left out when the browser holds them (onceProps). */
export type IndexProps = {
  larakit?: Panel;
  screen?: Screen;
  table?: Table;
  query?: ListQuery;
  modal?: Modal;
  /** Where the panel lives, such as /admin. */
  path?: string;
  /** For a resource's own page with a loader (Go: the page's Load; Rust: its load): what the loader answered for the page being shown, which the application's component draws. Absent when that page has no loader. A partial reload of data runs only the loader. */
  data?: Record<string, unknown>;
  errors: Errors;
};

/** The panel, as larakit on every page: what draws the layout around a page, who is signed in, the texts and the menu. A screen's own definition is only in screen. */
export type Panel = {
  protocol: 2;
  name: string;
  logo: string;
  logoDark: string;
  /** The application's own icons by name, as SVG. */
  icons: Record<string, string>;
  locale: string;
  dir: "ltr" | "rtl";
  messages: Record<string, string>;
  /** How many days a dashboard's dates go back by default. */
  dates: number;
  theme: {
    preset: unknown;
    mode: unknown;
    tokens: unknown;
    light: unknown;
    dark: unknown;
  };
  layout: {
    topbar: "on" | "off";
    nav: "side" | "top";
    width: "full" | "narrow";
    form: "dialog" | "drawer" | "page";
    groups: "fixed" | "collapsible";
    loadingDelay?: number;
  };
  parts: Partial<Record<LayoutPart, Component>>;
  user: {
    name: string;
    detail: string;
    avatar: string;
  } | null;
  userMenu: Links;
  links: Links;
  notifications?: {
    poll?: number;
    /** The bell can mark a notification as unread: POST {p}/api/notifications/unread. */
    unread?: boolean;
    /** The bell can delete one notification and all of them: POST {p}/api/notifications/delete. */
    delete?: boolean;
    /** The bell can run a notification's button: POST {p}/api/notifications/act. */
    act?: boolean;
  } | null;
  profile?: true;
  topbarActions?: Action[];
  mode?: "light" | "dark";
  preview?: {
    role: string;
    label: string;
  };
  hooks?: Partial<Record<HookName, HookItem[]>>;
  tenancy?: {
    enabled: boolean;
    tenants: TenantInfo[];
    /** The id of the tenant the request is answered for. Left out when the visitor may see no tenant. */
    active?: string;
  };
  /** The panel's plugins, in the order the panel has them. */
  plugins: PanelPlugin[];
  menu: MenuItem[];
};

/** A line of the menu, in order: the dashboard first when the panel has one, then the screens, then the pages of the panel and of its plugins. */
export type MenuItem = {
  /** The screen's or the page's name; a plugin's page is plugin/page. */
  name: string;
  label: string;
  icon: string;
  group: string;
  /** Its address, such as /admin/orders. */
  href: string;
  /** The screen has a number next to it, from GET {p}/api/badges. */
  badge?: true;
  /** The screen is searched from the box at the top of the panel. */
  globalSearch?: true;
};

/** A plugin of the panel. Its ui, which the application copies to resources/js/larakit/plugins/{id} and passes to larakit({ plugins }) in app.tsx, draws its columns, fields, widgets, pages, bars and hooks, and the parts in replaces; when several replace one part, the one later in larakit({ plugins }) draws it. */
export type PanelPlugin = {
  id: string;
  name: string;
  version: string;
  /** Whether the plugin has browser code (ui in its larakit.json). One without draws nothing in the browser. */
  ui: boolean;
  replaces: LayoutPart[];
  bars: string[];
  hooks: HookName[];
};

/** A screen's whole definition: its columns, fields, form, filters and actions. */
export type Screen = Resource;

export type Row = {
  id: string;
  /** Each column's value, by its key. */
  cells: Record<string, unknown>;
  can: Can;
  /** How many people have the role, on the Roles screen. A question before a delete or a save says it. */
  affects?: number;
};

/** What the visitor may do with a record. */
export type Can = {
  update: boolean;
  actions: string[];
  bulk?: string[];
  editColumns?: string[];
};

/** A page of rows, as the JSON GET {p}/api/{screen} answers. */
export type Table = {
  data: Row[];
  total: number;
  page: number;
  lastPage: number;
  summaries?: Record<string, unknown>;
  tabCounts?: Record<string, number>;
};

/** What the list was asked for: the address, read back. filter.{name} goes into filters; a filter given more than once is a list. */
export type ListQuery = {
  search?: string;
  sort?: string;
  tab?: string;
  page?: string;
  perPage?: string;
  filters: Record<string, (string | string[])>;
  [key: string]: unknown;
};

/** A record in its form, as the JSON GET {p}/api/{screen}/{id} answers. version goes back with the update, so a change in between is noticed (409). */
export type FormRecord = {
  id: string;
  version: string;
  /** Each field's value, by its key. */
  values: Record<string, unknown>;
  cells: Record<string, unknown>;
  can: Can;
  infolist?: Record<string, unknown>;
  /** How many people have the role, on the Roles screen. A question before a delete or a save says it. */
  affects?: number;
};

/** The record open over the list: null for none, create at {p}/{screen}/create, edit at {p}/{screen}/{id}/edit, view at {p}/{screen}/{id} when the screen has a view (otherwise that address goes to the edit form). */
export type Modal = (null | {
  mode: "create";
} | {
  mode: "edit";
  record: FormRecord;
} | {
  mode: "view";
  record: FormRecord;
});

/** Inertia's field errors, after a store or an update that failed. A nested field's key is its path, such as items.0.sku. */
export type Errors = Record<string, string>;

/** What the server flashes after a save or an action, as flash.larakit on the next page. */
export type PageFlash = {
  larakit?: Flash;
};

export type Flash = {
  type: "success" | "danger";
  message: string;
};

/** The props of larakit/Dashboard, the panel's start at GET {p}: its widgets, as the dashboard of GET {p}/api/panel. A panel without widgets sends the visitor to the first item of its menu instead. */
export type DashboardProps = {
  larakit?: Panel;
  /** Where the panel lives, such as /admin. */
  path?: string;
  errors: Errors;
  /** The widgets, as panel.schema.json's dashboard. */
  dashboard: (Record<string, unknown>)[];
};

/** The props of larakit/Page: one of the panel's own pages at GET {p}/{page}, a page of a record at GET {p}/{screen}/{id}/{page}, or a plugin's page at GET {p}/{plugin}/{page}. page and at come with every visit; a partial reload (X-Inertia-Partial-Data) carries only the props it names, such as data. */
export type PageProps = {
  larakit?: Panel;
  /** Where the panel lives, such as /admin. */
  path?: string;
  errors: Errors;
  /** The page, as an item of pages in GET {p}/api/panel. A page with a component is drawn by the application's component that it names. A plugin's page has only type, label, icon, group and actions (its buttons): the plugin's ui draws it. */
  page?: Record<string, unknown>;
  /** Where the page is: the page's name, {screen}/{id}/pages/{page} for a page of a record, or plugins/{plugin}/{page}. Its own JSON requests go under {p}/api/{at}, or {p}/api/{plugin}/{page} for a plugin's page: its buttons and calls run at POST …/actions/{name}. */
  at?: string;
  /** For a page of a record: the list it belongs to. */
  back?: {
    href: string;
    label: string;
  };
  /** For a page of a record: the record's key. */
  record?: string;
  /** For a page with a component and a plugin's page: what its Load (Go) or load (Rust) answered, {} without one, which the component draws. A page of widgets has none. A partial reload of data loads it again. */
  data?: Record<string, unknown>;
  /** For a plugin's page: what follows the page in the address, 42 in /admin/stars/ratings/42, still encoded; empty without one. */
  rest?: string;
};

/** The props of larakit/Profile, the signed-in user's own page at GET {p}/profile. The form loads from GET {p}/api/profile. */
export type ProfileProps = {
  larakit?: Panel;
  /** Where the panel lives, such as /admin. */
  path?: string;
  errors: Errors;
};

/** The props of larakit/Error: a page in the panel that is forbidden (403), not found (404) or failed (500), drawn with the panel's menu and the layout part error. Every Inertia visit inside the panel, of any method, gets it; a whole page gets the application's own error page when it has one; JSON requests and failures in debug mode answer as before. See README, Error pages, and conformance/errors.json. */
export type ErrorProps = {
  larakit?: Panel;
  /** Where the panel lives, such as /admin. */
  path?: string;
  errors: Errors;
  status: 403 | 404 | 500;
};

/** The props of the panel's own sign-in pages: larakit/Auth/Login at GET {p}/login, larakit/Auth/ForgotPassword at GET {p}/forgot-password and larakit/Auth/ResetPassword at GET {p}/reset-password/{token}?email=. They post to {p}/api/auth/. */
export type AuthProps = {
  /** The panel's name, look and language. */
  auth: {
    login: string;
    home: string;
    reset: boolean;
    mode?: "light" | "dark";
    name: string;
    locale: string;
    dir: "ltr" | "rtl";
    messages: Record<string, unknown>;
    /** The native items around the sign-in form that the guest may see. Only larakit/Auth/Login has them. Absent without any. */
    hooks?: Partial<Record<"auth.login.before" | "auth.login.after", HookItem[]>>;
    /** The plugins whose React draws around the sign-in form, and at which of the two hooks. Only larakit/Auth/Login has them. Absent without any. */
    plugins?: {
      id: string;
      hooks: ("auth.login.before" | "auth.login.after")[];
    }[];
    /** The panel's own icons that the items in hooks name: a name and the path of an SVG line drawing. Only larakit/Auth/Login has them. Absent without any. */
    icons?: Record<string, string>;
    /** False when a plugin turned passwords off, so the page has no form. Left out otherwise. */
    passwords?: boolean;
  };
  /** For the reset page: the token from the link. */
  token?: string;
  /** For the reset page: the address the link was sent to. */
  email?: string;
  errors: Errors;
};

/** POST {p}/api/{screen}/{id}/actions/{action}, POST {p}/api/{screen}/actions/{action}, POST {p}/api/{page}/actions/{action}, POST {p}/api/topbar/actions/{action}, POST {p}/api/hooks/actions/{action}, POST {p}/api/{screen}/reorder: what the action did, for a toast. */
export type Done = {
  message?: string;
};

/** POST {p}/api/{screen}/bulk/{action}: what a bulk action did, and to how many records. */
export type BulkDone = {
  message: string;
  done: number;
  skipped: number;
};

/** POST {p}/api/{screen}/uploads/{field}, and for an action's form POST {action}/uploads/{field} where {action} is the address the action runs at (such as {p}/api/{screen}/{id}/actions/{action}), multipart with file: the stored file. The form then sends value as the field's value. */
export type Uploaded = {
  /** Where the file is stored; only the visitor's own uploads are taken back, and for an action's form only those uploaded for that field at that action's address. */
  value: string;
  name: string;
  size: number;
};

/** GET {p}/api/{screen}/options/{field}?search&page and GET {p}/api/{screen}/filters/{filter}: a page of a select's options. */
export type Options = {
  options: FieldOptions;
  more: boolean;
};

/** POST {p}/api/{screen}/options/{field}: the option that was made, 201. */
export type CreatedOption = {
  option: {
    value: unknown;
    label: unknown;
  };
};

/** GET {p}/api/search?q=: up to 5 records of each globally searched screen. */
export type SearchResults = {
  groups: {
    screen: string;
    label: string;
    results: {
      id: string;
      title: string;
      details: string[];
    }[];
  }[];
};

/** GET {p}/api/badges: the number next to each screen with a badge; 0 is left out. */
export type Badges = {
  badges: Record<string, number>;
};

export type NotificationAction = {
  label: string;
  icon?: string;
  color?: string;
  href?: string;
  name?: string;
  /** A question to answer before /act. */
  confirm?: string;
  /** The button doesn't mark the notification as read. */
  keepUnread?: boolean;
};

/** GET {p}/api/notifications and POST {p}/api/notifications/read, /unread, /delete and /act. */
export type NotificationList = {
  data: {
    id: string;
    title: string;
    body: string;
    icon: string;
    color: string;
    href: string;
    at: string;
    read: boolean;
    /** The buttons under the text. One has href, a link, or name, which /act runs. */
    actions: NotificationAction[];
  }[];
  unread: number;
};

/** PATCH {p}/api/{screen}/{id}/cell: the row's cells after an inline edit. */
export type CellSaved = {
  cells: Record<string, unknown>;
};

/** 422 of any endpoint: the message and each field's errors. */
export type Invalid = {
  message: string;
  errors: Record<string, string[]>;
};

/** 409 of PUT {p}/api/{screen}/{id}: someone else saved the record; nothing was written. */
export type Conflict = {
  message: string;
  version: string;
  values: Record<string, unknown>;
};

/** POST {p}/tenant {tenant}: the tenant the visitor chose, kept in the session for pages and JSON endpoints alike. 403 {message} for a tenant the visitor may not see. */
export type TenantChosen = {
  tenant: string;
};

/** POST {p}/mode {mode}: the visitor's choice of light, dark or system. light and dark are kept in an encrypted larakit_mode cookie for a year, one for the whole application; system takes the cookie away. 204. Any other mode is refused (422). It asks for no permission, being the visitor's own preference, and is allowed while the panel is seen as a role. */
export type ModeChosen = {
  mode: "light" | "dark" | "system";
};

/** POST {p}/preview {role}: the role the panel is seen as from now on, kept in the session for pages and JSON endpoints alike. 403 when the visitor may not see the panel as that role, 404 for an unknown role. DELETE {p}/preview ends it (204). */
export type PreviewStarted = {
  role: string;
};

/** A part of the panel's layout that the application can draw with its own component: the brand, every part a plugin can replace, and error (the body of larakit/Error, a page of the panel that is forbidden, not found or failed). Go: LayoutParts, Rust: LAYOUT_PARTS. conformance/parts.json checks that both take these and refuse any other. The component's props are drawn in the browser, not sent: @larakit/react types them, one type for each part (LayoutPartProps: BrandProps, NavProps, TableProps, ...), and gives each data, partKey and Default. */
export type LayoutPart = "brand" | "nav" | "topbar" | "tenantSwitcher" | "header" | "breadcrumb" | "table" | "cell" | "badge" | "empty" | "pagination" | "filters" | "form" | "field" | "button" | "section" | "tabs" | "modal" | "dashboard" | "widget" | "stat" | "toast" | "loading" | "error";

/** A rule on another field's value, which the browser follows: the field's value is one of values, or not with not. */
export type Condition = {
  field: string;
  values?: string[];
  not?: boolean;
};

/** The application's React component that draws the part instead of Larakit, by its name under resources/js/larakit/components/. Rust: .component(...), Go: .Component(...). */
export type Component = string;

/** What the server gives the part's component, which reads it as data. Rust: .props(...), Go: .Props(...). */
export type Data = Record<string, unknown>;

/** A fixed name of the part, for CSS (data-key) and for the component to tell parts apart. Rust: .part_key(...), Go: .PartKey(...). */
export type PartKey = string;

export type Resource = {
  name: string;
  label: string;
  icon?: string;
  group?: string;
  canCreate: boolean;
  view?: boolean;
  badge?: boolean;
  globalSearch?: boolean;
  tabs?: {
    name: string;
    label: string;
    icon?: string;
    color?: Tone;
    default?: boolean;
  }[];
  groups?: {
    key: string;
    label: string;
    collapsible?: boolean;
  }[];
  pages?: {
    name: string;
    label: string;
    icon?: string;
    group?: string;
    badge?: boolean;
    description: string;
    actions: Action[];
    widgets: unknown[];
  }[];
  headerActions?: Action[];
  sort: string;
  perPage: number;
  perPages: number[];
  table: {
    striped?: boolean;
    iconActions?: boolean;
    textButtons?: boolean;
    poll?: number;
    empty?: string;
    emptyDescription?: string;
    viewButton?: RowButton;
    editButton?: RowButton;
    defaultGroup?: string;
    defaultGroupDir?: "asc" | "desc";
    reorderable?: string;
    exportable?: boolean;
    importable?: {
      columns: {
        key: string;
        label: string;
        required?: boolean;
      }[];
    };
    deferFilters?: boolean;
    filtersLayout?: "popover" | "above" | "modal";
  };
  form: {
    items: Place[];
    columns?: number;
    width?: "sm" | "md" | "lg" | "xl" | "full";
  };
  infolist?: Infolist;
  /** The resource's own pages that the application's component draws instead of Larakit, by page: list, create, edit or view. The component gets the page's props and Default, Larakit's own page. A custom create, edit or view page is a page of its own, also when the panel's forms are dialogs or drawers. Rust: .page_component(page, component), Go: .PageComponent(page, component). */
  pageComponents?: Partial<Record<"list" | "create" | "edit" | "view", Component>>;
  relations?: Resource[];
  filters: {
    key: string;
    label: string;
    type: "select" | "toggle" | "dates";
    options?: FieldOptions;
    select?: SelectSettings;
    default?: unknown;
  }[];
  bulk: Action[];
  columns: {
    key: string;
    label: string;
    type: string;
    component?: Component;
    props?: Data;
    partKey?: PartKey;
    look?: {
      format?: "date" | "datetime" | "time" | "since" | "number" | "money";
      decimals?: number;
      currency?: string;
      cents?: boolean;
      prefix?: string;
      suffix?: string;
      limit?: number;
      align?: "center" | "end";
      noWrap?: boolean;
      copyable?: boolean;
      description?: boolean;
      toggleable?: boolean;
      hidden?: boolean;
      round?: boolean;
      size?: number;
      tooltip?: string;
      placeholder?: string;
      colors?: Record<string, Tone>;
      labels?: Record<string, string>;
      icon?: string;
      iconAfter?: boolean;
      iconColors?: Record<string, Tone>;
    };
    summaries?: {
      kind: "sum" | "avg" | "min" | "max" | "count";
      label?: string;
      hiddenLabel?: boolean;
      format?: "date" | "datetime" | "time" | "since" | "number" | "money";
      decimals?: number;
      currency?: string;
      cents?: boolean;
      prefix?: string;
      suffix?: string;
    }[];
    editable?: {
      type: "toggle" | "select" | "text" | "number";
      options?: FieldOptions;
      placeholder?: string;
    };
    sortable: boolean;
    searchable: boolean;
  }[];
  fields: Field[];
  actions: Action[];
};

export type Links = {
  label: string;
  href: string;
  icon: string;
  post: boolean;
  color?: Tone;
  variant?: ButtonVariant;
  size?: ButtonSize;
  badge?: string;
  badgeColor?: Tone;
  iconOnly?: boolean;
}[];

export type HookName = "topbar.start" | "topbar.before-search" | "topbar.after-search" | "topbar.end" | "sidebar.header" | "sidebar.nav.start" | "sidebar.nav.end" | "sidebar.footer" | "content.start" | "content.end" | "page.header.actions.before" | "page.header.actions.after" | "table.toolbar.start" | "table.toolbar.end" | "table.before" | "table.after" | "form.before" | "form.after" | "infolist.before" | "infolist.after" | "body.start" | "body.end" | "auth.login.before" | "auth.login.after";

export type HookItem = ({
  type?: "button";
  label: string;
  href: string;
  icon?: string;
  color?: Tone;
  variant?: ButtonVariant;
  size?: ButtonSize;
  badge?: string;
  badgeColor?: Tone;
  iconOnly?: boolean;
  post?: boolean;
} | {
  type: "action";
  action: Action;
} | {
  type: "badge";
  label: string;
  icon?: string;
  color?: Tone;
  href?: string;
} | {
  type: "banner";
  title: string;
  description?: string;
  icon?: string;
  color?: Tone;
} | {
  type: "text";
  text: string;
  icon?: string;
  color?: Tone;
});

export type Tone = "gray" | "primary" | "info" | "success" | "warning" | "danger" | "indigo" | "purple" | "rose" | "orange" | "teal" | "cyan";

export type ButtonVariant = "solid" | "soft" | "outline" | "ghost" | "link";

export type ButtonSize = "xs" | "sm" | "md" | "lg";

export type Action = {
  component?: Component;
  props?: Data;
  partKey?: PartKey;
  name: string;
  label: string;
  confirm: string;
  danger: boolean;
  icon?: string;
  color?: Tone;
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  place?: "menu" | "row";
  eyebrow?: string;
  description?: string;
  slideOver?: boolean;
  modalWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
  submitLabel?: string;
  cancelLabel?: string;
  form?: Field[];
};

export type RowButton = {
  label?: string;
  icon?: string;
  color?: Tone;
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  noIcon?: boolean;
  inMenu?: boolean;
};

export type FieldOptions = {
  value: string | number | boolean;
  label: string;
  group?: string;
  description?: string;
  disabled?: boolean;
  icon?: string;
}[];

export type Field = {
  key: string;
  label: string;
  type: string;
  component?: Component;
  props?: Data;
  partKey?: PartKey;
  default?: unknown;
  look?: {
    helper?: string;
    hint?: string;
    placeholder?: string;
    prefix?: string;
    suffix?: string;
    hiddenLabel?: boolean;
    inlineLabel?: boolean;
    labelAbove?: boolean;
    autofocus?: boolean;
    readOnly?: boolean;
    required?: boolean;
    input?: string;
    inputMode?: string;
    autocomplete?: string;
    autocapitalize?: string;
    mask?: string;
    datalist?: string[];
    revealable?: boolean;
    copyable?: boolean;
    step?: number | string;
    min?: number | string;
    max?: number | string;
    minLength?: number;
    maxLength?: number;
    rows?: number;
    autosize?: boolean;
    seconds?: boolean;
    inline?: boolean;
    grouped?: boolean;
    selectAll?: boolean;
    confirmChanges?: boolean;
    columns?: number;
    colors?: Record<string, string>;
    onColor?: string;
    offColor?: string;
    /** How many columns of the form's grid it takes; -1 is the whole row. */
    span?: number;
    toolbar?: string[];
    variant?: "solid" | "soft" | "outline";
    size?: ButtonSize;
    color?: Tone;
    fullWidth?: boolean;
    minHeight?: number;
    maxHeight?: number;
    separator?: string;
    suggestions?: string[];
    minItems?: number;
    maxItems?: number;
    keyLabel?: string;
    valueLabel?: string;
    keyPlaceholder?: string;
    valuePlaceholder?: string;
    addLabel?: string;
    editableKeys?: boolean;
    editableValues?: boolean;
    reorderable?: boolean;
    fields?: Field[];
    itemLabel?: string;
    collapsible?: boolean;
    collapsed?: boolean;
    cloneable?: boolean;
    table?: boolean;
    range?: boolean;
    marks?: (boolean | Record<string, string> | ((number | {
      value: number;
      label?: string;
    }))[]);
    language?: string;
    wrap?: boolean;
    length?: number;
    numeric?: boolean;
    submitOnCompletion?: boolean;
  };
  file?: {
    accept?: string[];
    maxSize: number;
    multiple?: boolean;
    maxFiles?: number;
    image?: boolean;
  };
  hiddenOn?: ("create" | "edit")[];
  disabledOn?: ("create" | "edit")[];
  options?: FieldOptions;
  select?: SelectSettings;
  visibleWhen?: Condition[];
  requiredWhen?: Condition[];
  disabledWhen?: Condition[];
};

export type Place = ({
  field: string;
} | Group);

export type Group = {
  component?: Component;
  props?: Data;
  partKey?: PartKey;
  type: "section" | "fieldset" | "grid" | "tabs" | "tab" | "callout" | "wizard" | "step";
  heading?: string;
  description?: string;
  icon?: string;
  color?: Tone;
  badge?: string;
  badgeColor?: Tone;
  columns?: number;
  span?: number;
  collapsible?: boolean;
  collapsed?: boolean;
  aside?: boolean;
  compact?: boolean;
  skippable?: boolean;
  visibleWhen?: Condition[];
  items: Place[];
};

export type InfolistEntry = {
  key: string;
  label: string;
  type: "text" | "badge" | "boolean" | "icon" | "image" | "color" | "keyvalue" | "repeatable" | "rich" | "markdown" | "code";
  look?: {
    format?: "date" | "datetime" | "time" | "since" | "number" | "money";
    decimals?: number;
    currency?: string;
    cents?: boolean;
    prefix?: string;
    suffix?: string;
    limit?: number;
    copyable?: boolean;
    tooltip?: string;
    placeholder?: string;
    empty?: string;
    colors?: Record<string, Tone>;
    labels?: Record<string, string>;
    color?: Tone;
    icon?: string;
    iconAfter?: boolean;
    iconColors?: Record<string, Tone>;
    iconColor?: Tone;
    icons?: Record<string, string>;
    bulleted?: boolean;
    size?: number;
    round?: boolean;
    span?: number;
    columns?: number;
    fields?: InfolistEntry[];
    fullWidth?: boolean;
    hiddenLabel?: boolean;
    inlineLabel?: boolean;
    labelAbove?: boolean;
    language?: string;
    wrap?: boolean;
    minHeight?: number;
    maxHeight?: number;
    keyLabel?: string;
    valueLabel?: string;
    itemLabel?: string;
    collapsible?: boolean;
    collapsed?: boolean;
  };
  visibleWhen?: Condition[];
  items?: InfolistEntry[];
};

export type Infolist = {
  columns?: number;
  entries: InfolistEntry[];
  items?: Place[];
};

export type SelectSettings = {
  multiple?: boolean;
  searchable?: boolean;
  native?: boolean;
  clearable?: boolean;
  remote?: boolean;
  maxItems?: number;
  placeholder?: string;
  create?: {
    fields: {
      key: unknown;
      label: unknown;
      type: unknown;
    }[];
  };
};

export type Widget = {
  name: string;
  label: string;
  type: string;
  /** For a widget of type component (Go: ComponentWidget, Rust: component_widget): the application's component that draws its body, under resources/js/larakit/components/, such as widgets/Revenue. It gets the widget's data and reload; Larakit draws the card, title, links, filters, loading and errors. */
  component?: Component;
  wide: boolean;
  poll: number;
  screen?: string;
  links?: {
    label: string;
    href: string;
  }[];
  empty?: string;
  filters?: (({
    name?: string;
    key?: string;
    label: string;
    type?: "select" | "toggle" | "dates";
    options?: FieldOptions;
    select?: SelectSettings;
    default?: unknown;
  }) & (unknown | unknown))[];
  deferFilters?: boolean;
  assistive?: string;
};

export type TenantInfo = {
  id: string;
  name: string;
  slug?: string;
  avatar?: string;
  color?: string;
  active?: boolean;
};
