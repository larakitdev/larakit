---
title: The browser part
description: A plugin's ui folder: the columns, fields, widgets, pages and parts it draws.
---

# The browser part

`ui/index.tsx` exports a function that returns `definePlugin({...})` from `@larakit/react`. Its names are those of
`larakit.json`: the column `stars` is `columns.stars`. This is the one of Stars, which draws a column, a field, a
widget, a page, a topbar button and the `empty` part:

```tsx
// The browser part of Larakit's example plugin. The application copies this folder to
// resources/js/larakit/plugins/stars, with the plugin's larakit.json beside it, and passes it to larakit() in
// resources/js/app.tsx:
//
//   import stars from './larakit/plugins/stars';
//   larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });
//
// The names are the ones in larakit.json: a column "stars" is used as stars/stars by the server.
import { useState } from 'react';
import {
  definePlugin, pluginApi, useLarakit,
  type EmptyProps, type PluginBarProps, type PluginColumnProps, type PluginFieldProps, type PluginPageProps,
  type PluginWidgetProps,
} from '@larakit/react';
import './stars.css';

const api = pluginApi('stars');

/** ★★★☆☆ for 3 of 5. */
const shown = (n: number, max: number) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
/** A whole number of stars between 0 and max. */
const count = (value: unknown, max: number) => Math.min(max, Math.max(0, Math.round(Number(value) || 0)));
const most = (props: Record<string, unknown>) => (typeof props.max === 'number' ? props.max : 5);

/** The cell of a stars/stars column: `.props({"max": 5})` on the column sets how many. */
function Column({ value, props }: PluginColumnProps) {
  const max = most(props), n = count(value, max);
  return <span className="stars" role="img" aria-label={`${n} / ${max}`}>{shown(n, max)}</span>;
}

/** The input of a stars/stars field. */
function Field({ id, value, onChange, invalid, describedBy, props }: PluginFieldProps) {
  const max = most(props), n = count(value, max);
  return (
    <div className="stars-field">
      <input id={id} className="stars" type="range" min={0} max={max} step={1} value={n} aria-invalid={invalid}
        aria-describedby={describedBy} aria-valuetext={`${n} / ${max}`} onChange={(e) => onChange(e.target.value)} />
      <output htmlFor={id} aria-hidden><span className="stars">{shown(n, max)}</span> {n} / {max}</output>
    </div>
  );
}

/** The average, as the stars/average widget and the page show it. */
function Average({ data }: PluginWidgetProps) {
  const max = Number(data.max) || 5, average = Number(data.average) || 0;
  return <p className="stars stars-big">{shown(count(average, max), max)} <span>{average.toFixed(1)}</span></p>;
}

/** /{panel}/stars/ratings, and /{panel}/stars/ratings/about below it. */
function Ratings({ data, path, href, reload }: PluginPageProps) {
  const [answer, setAnswer] = useState('');
  if (path === 'about') {
    return (
      <div className="surface stars-page">
        <button type="button" className="btn" onClick={() => api('/about').then((r) => setAnswer(`Plugin: ${(r as { name: string }).name}`), (e: Error) => setAnswer(e.message))}>Who am I?</button>
        <a href={href()}>Back</a>
        <p role="status">{answer}</p>
      </div>
    );
  }
  return (
    <div className="surface stars-page">
      <Average data={data} />
      <button type="button" className="btn" onClick={reload}>Reload</button>
      <button type="button" className="btn" onClick={() => api('/thanks', { method: 'POST', body: { stars: 5 } }).then((r) => setAnswer((r as { message: string }).message), (e: Error) => setAnswer(e.message))}>Say thanks</button>
      <a href={href('about')}>About</a>
      <p role="status">{answer}</p>
    </div>
  );
}

/** A button in the topbar that opens the page. */
function Bar({ place }: PluginBarProps) {
  const { path } = useLarakit();
  return <a className="tool stars-bar" data-place={place} href={`${path}/stars/ratings`} title="Ratings" aria-label="Ratings"><span aria-hidden>★</span></a>;
}

/** A table without rows: Larakit's text, under a star. */
function Empty(props: EmptyProps) {
  return <div className="stars-empty" data-plugin="stars"><span aria-hidden>☆</span><props.Default {...props} /></div>;
}

/** The plugin, for larakit({ plugins: [stars()] }). */
export default function stars() {
  return definePlugin({
    id: 'stars',
    columns: { stars: Column },
    fields: { stars: Field },
    widgets: { average: Average },
    pages: { ratings: Ratings },
    bars: { ratings: Bar },
    parts: { empty: Empty },
  });
}
```

The folder may import `react`, `@inertiajs/react`, `@larakit/react`, `@larakit/core` and its own files: an
application has nothing else for it. It may import its own CSS, which the application's Vite builds too. Scope the
rules below `.larakit`, so the application's other pages stay as they are:

```css
.larakit .stars { color: var(--lk-primary); letter-spacing: 0.1em; }
```

| Key of `definePlugin` | Each component gets | Type |
|---|---|---|
| `columns` | `value`, `row` and `props`, the settings the column passes. In tables and list widgets | `PluginColumnProps` |
| `fields` | `id`, `value`, `onChange(value)`, `invalid`, `describedBy` and `props`. Values are text. Larakit draws the label, helper and error | `PluginFieldProps` |
| `widgets` | `data`, what the widget's server part loaded | `PluginWidgetProps` |
| `pages` | `data`, `path`, `href(path)` and `reload()` (see [Pages](server-part.md#pages)) | `PluginPageProps` |
| `bars` | `place`: `topbar`, or `side` when the panel has no topbar. The class `tool` makes it look like the other buttons there | `PluginBarProps` |
| `hooks` | `hook`, `screen` and, in the topbar, `place` (see [Render hooks](../styling/render-hooks.md#components-from-a-plugin)) | `PluginHookProps` |
| `parts` | The part's own props and `Default` | the part's type, such as `EmptyProps` |

`pluginApi(id)` returns a function that asks one of the plugin's own [routes](server-part.md#routes), such as
`api('/thanks', { method: 'POST', body: { stars: 5 } })`, with the CSRF token. It returns the answer's JSON, fails
with `status`, `message` and `errors`, and refuses a path that leaves the plugin's routes.

A bar, hook or part draws only when `larakit.json` lists it. When a plugin's component breaks, the page around it
stays: a part falls back to the drawing under it.

## On the sign-in page

A component at `auth.login.before` or `auth.login.after` is drawn on the panel's own
[sign-in page](../styling/render-hooks.md#the-sign-in-page), for someone who is not signed in. It gets only `hook` and
`screen`, which is `login`, and no `panel`:

```tsx
import { definePlugin, type PluginHookProps } from '@larakit/react';

function Hours({ hook, screen }: PluginHookProps) {
  return <p className="muted text-sm" data-hook={hook} data-screen={screen}>The desk answers from 9 to 5.</p>;
}

export default () => definePlugin({ id: 'hours', hooks: { 'auth.login.after': Hours } });
```

Such a component must be self-contained: `useLarakit()` and the plugin's own [routes](server-part.md#routes) don't work
for a guest. As at every hook, `hooks` in `larakit.json` must list it. If the component fails, nothing is drawn in its
place and the form keeps working. With [passwords off](server-part.md#turning-passwords-off) there is no form, so a
component that fails, or that the application didn't register, leaves no way in.

For a button, a banner, a badge or text, no React is needed: give the hook
[an item from the server part](server-part.md#items-in-the-render-hooks).

## Replace a part

A plugin draws a layout part when `replaces` in `larakit.json` lists it and `parts` in its `ui` gives a component,
as Stars does with `empty`. The component gets the same props as an application's own component for that part,
and `Default`, the drawing it replaces, so it can wrap it.

When several draw one part, the application comes first: an item's own component, then the panel's parts, then
`larakit({ parts })` in `app.tsx`, then the plugins, the later one in `larakit({ plugins })` above the earlier.
[Who draws a part](../styling/layout-parts.md#who-draws-a-part) has the details. `brand` and `error` are the application's alone.
