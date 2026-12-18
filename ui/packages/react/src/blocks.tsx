// Larakit's building blocks, for a component that draws one of a resource's own pages (ResourcePageProps). They take
// the page's own `screen`, as the server sent it.
import type { ComponentProps } from 'react';
import type { IndexProps } from '@larakit/core';
import { Table } from './kit/table';
import { Form } from './kit/form';
import { InfolistView as View } from './kit/infolist';

/** The resource as a page of it has it: ResourcePageProps' `screen`. */
type Screen = IndexProps['screen'];
type Infolist = NonNullable<Screen['infolist']>;

/** The resource's table, with its search, filters, actions and forms. `form` is how a record opens: dialog by default. */
export function ResourceTable({ resource, form = 'dialog', ...rest }: Omit<ComponentProps<typeof Table>, 'resource' | 'form'> & { resource: Screen; form?: 'dialog' | 'drawer' | 'page' }) {
  return <Table {...rest} resource={resource as never} form={form} />;
}

/** A record's form, or its view with `view`: a new one when `id` is null. `only` draws just those fields, by key; the others are saved as they were. */
export function RecordForm({ resource, ...rest }: Omit<ComponentProps<typeof Form>, 'resource'> & { resource: Screen }) {
  return <Form {...rest} resource={resource as never} />;
}

/** A record's infolist: the screen's, or one of your own. */
export function InfolistView({ resource, infolist, ...rest }: Omit<ComponentProps<typeof View>, 'resource' | 'infolist'> & { resource: Screen; infolist: Infolist }) {
  return <View {...rest} resource={resource as never} infolist={infolist as never} />;
}
