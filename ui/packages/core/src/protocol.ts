// The props of Larakit's Inertia pages and the answers of its JSON endpoints: protocol 2. The types come from
// protocol/*.schema.json (protocol.gen.ts, written by scripts/types.ts); these are the names the packages use.
import type * as Schema from './protocol.gen';

export type {
  Badges, BulkDone, Can, CellSaved, Conflict, CreatedOption, Done, Errors, Flash, FormRecord, HookName, Invalid, LayoutPart, ListQuery,
  MenuItem, NotificationList, Options, Page, PageFlash, Panel, PanelPlugin, Row, Screen, SearchResults, Table, TenantInfo, Uploaded, Widget,
} from './protocol.gen';

/**
 * The props of `larakit/Resource/Index` as the page component gets them. A partial reload or a held once prop
 * leaves some out of the answer, but Inertia keeps the ones it had, so the page always has every one, except data,
 * which comes only when the page being shown has a loader.
 */
export type IndexProps = Required<Omit<Schema.IndexProps, 'data'>> & Pick<Schema.IndexProps, 'data'>;

/** What every page in the panel has: the panel, which the browser keeps across visits, and where it lives. */
type InPanel = { larakit: Schema.Panel; path: string; errors: Schema.Errors };

/** The props of `larakit/Dashboard`, the panel's start. */
export type DashboardPageProps = Schema.DashboardProps & InPanel;
/**
 * The props of `larakit/Page`: a page of the panel, of a record or of a plugin. A partial reload of a plugin's
 * `data` leaves `page` and `at` out of the answer, but Inertia keeps the ones it had.
 */
export type PanelPageProps = Schema.PageProps & Required<Pick<Schema.PageProps, 'page' | 'at'>> & InPanel;
/** The props of `larakit/Profile`. */
export type ProfilePageProps = Schema.ProfileProps & InPanel;
/** The props of `larakit/Error`: a 403, 404 or 500 of a page in the panel. */
export type ErrorPageProps = Schema.ErrorProps & InPanel;
/** The props of the panel's own sign-in pages. */
export type AuthPageProps = Schema.AuthProps;

/** The form open over the list. */
export type Modal = NonNullable<Schema.Modal>;

export type Column = Schema.Screen['columns'][number];
export type Look = NonNullable<Column['look']>;
export type Field = Schema.Field;
export type FieldLook = NonNullable<Field['look']>;
export type Choice = Schema.FieldOptions[number];
export type Condition = NonNullable<Field['visibleWhen']>[number];
/** How a file field takes files: `file` on the field. A file goes to the screen's `uploads/{field}` endpoint first, or to the action's in an action's form. */
export type FileSettings = NonNullable<Field['file']>;
export type Group = Schema.Group;
export type Place = Schema.Place;
export type FormLayout = NonNullable<Schema.Screen['form']>;
export type Action = Schema.Action;
export type TableTab = NonNullable<Schema.Screen['tabs']>[number];
export type Link = Schema.Links[number];

/** How a part names the application's component that draws it: `.component(...)`, `.props(...)`, `.part_key(...)`. */
export type Custom = { component?: Schema.Component; props?: Schema.Data; partKey?: Schema.PartKey };

/** One number of a stats widget, as the dashboard's widget endpoint gives it (Go dashboard.Stat, Rust dashboard::Stat). */
export type Stat = {
  label: string;
  /** A number, which the browser formats, or text. */
  value: unknown;
  /** Small text under the value. */
  note?: string;
  /** The screen the number links to. */
  screen?: string;
  /** Where the number links to instead of the screen. */
  href?: string;
  icon?: string;
  color?: string;
  /** A small line chart under the value. */
  chart?: number[];
};
