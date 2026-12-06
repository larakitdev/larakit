---
title: The frontend
description: How the panel is drawn in the browser, the files Larakit adds to your app, development with Vite, server-side rendering and building for production.
---

# The frontend

The panel's screens are described in your server code, and your application's own Vite + React frontend draws them.
This page explains how the two halves meet, which files Larakit adds to your frontend, and what to do in
development and in production.

## How a page reaches the browser

1. The browser opens an address of the panel, such as `/admin/posts`.
2. The server answers with an [Inertia](https://inertiajs.com) page: the name of a page component, such as
   `larakit/Resource/Index`, and its props (the screen's columns, rows, filters and so on).
3. Your app's Inertia frontend finds that component in `resources/js/pages/larakit/` and draws it with the npm
   packages `@larakit/core` and `@larakit/react`.

Moving between pages, sorting a table or saving a form are Inertia visits: the page changes without a full reload.
The panel is part of your app's frontend bundle, built by your app's Vite, like any other Inertia page.

So an app with a panel needs Node and a Vite build, as every Inertia app does. A new Laravel application already
has both.

## What install adds

`npx larakit install` adds the server side and these frontend files. If it can't change a file safely, it stops
before it changes anything and lists what to do by hand.

| File | What changes |
|---|---|
| `package.json` | `@larakit/core` and `@larakit/react`, of the same version as the server side. Inertia, React and Tailwind only if missing |
| `resources/js/pages/larakit/*` | Eight thin pages that the server names |
| `resources/js/app.tsx` | `larakit({ components })`, before `createInertiaApp` |
| `resources/css/app.css` | Larakit's styles and an `@source` line for Tailwind |

### The pages

Each page is one line that re-exports a page of `@larakit/react`. For example,
`resources/js/pages/larakit/Resource/Index.tsx`:

```tsx
export { ResourceIndex as default } from '@larakit/react/pages';
```

| File | Draws |
|---|---|
| `larakit/Dashboard.tsx` | The dashboard |
| `larakit/Resource/Index.tsx` | A screen: its list, and its forms and record pages |
| `larakit/Page.tsx` | A [page of your own](pages.md) or a plugin's page |
| `larakit/Profile.tsx` | The profile page |
| `larakit/Error.tsx` | A page that is forbidden, missing or failed, inside the menu |
| `larakit/Auth/Login.tsx` | The sign-in page |
| `larakit/Auth/ForgotPassword.tsx` | The page that sends a password reset link |
| `larakit/Auth/ResetPassword.tsx` | The page where a new password is chosen |

Leave them as they are. To change how a part of the panel looks, replace that part instead: see
[Layout parts](parts.md).

### app.tsx

Install adds an import and one call to `resources/js/app.tsx`. In a new application the file then reads:

<!-- go -->
```tsx
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';

// The panel's own components, which its screens name with Component("..."): Vite finds them from here.
larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
});
```
<!-- /go -->
<!-- rust -->
```tsx
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';

// The panel's own components, which its screens name with .component("..."): Vite finds them from here.
larakit({ components: import.meta.glob('./larakit/components/**/*.tsx') });

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
});
```
<!-- /rust -->

`larakit()` takes three things, all optional:

| Key | What it is |
|---|---|
| `components` | Your own components in `resources/js/larakit/components/`. A screen names one by its path there, without `.tsx`: `orders/Status` is `resources/js/larakit/components/orders/Status.tsx`. See [Layout parts](parts.md#a-column-field-or-section-of-its-own) |
| `parts` | Your components for [layout parts](parts.md#in-apptsx), in every panel |
| `plugins` | The `ui` of each [plugin](../plugins.md), such as `plugins: [stars()]`. `npx larakit plugin add` adds them |

The glob must stay in `app.tsx` (or another file of your app): Vite finds the files from the file the glob is
written in.

### app.css

Install puts Larakit's styles after Tailwind, and tells Tailwind to read the classes that `@larakit/react` uses,
since Tailwind skips `node_modules` unless told. It adds two lines, one after `@import 'tailwindcss'` and one after
the last `@source`, and leaves the rest of the file as it was. A new application's `resources/css/app.css` then
begins:

```css
@import 'tailwindcss';
@import '@larakit/react/theme.css';

@source '../js';
@source '../../node_modules/@larakit/react/src';
```

Your own panel styles are imported here too, after Larakit's: see
[Themes and layout](themes-and-layout.md#your-own-css).

## Development

Run your app the way you always do, with the Vite dev server next to it. In a new application:

```bash
npm run dev
```

Open the panel at `/admin`. Vite serves the panel's code, so a change to a component in
`resources/js/larakit/components/`, a copied plugin `ui` or your CSS shows up at once (hot module replacement),
without a reload and without losing what a form holds. A change to the server code needs the server to restart, as
any change to it does.

## Server-side rendering

The panel works with Inertia's server-side rendering. Turn it on as for any other page of your app:

```bash
INERTIA_SSR=true
```

in `.env`, and run the SSR server the way your framework's Inertia setup describes. The panel's pages, the
dashboard's widgets and plugin pages are then in the HTML the server sends, and React takes them over in the
browser.

Your own components and plugins must draw the same thing on the server and in the browser. Touch `window`,
`document` or `localStorage` only inside an effect, never while a module loads.

`larakit()` starts loading your components at once, so a server render draws them, not Larakit's defaults. An SSR
entry of your own can wait for them before the first page with `await larakitReady()` from `@larakit/react`.

## Building for production

Build the frontend as part of each deploy:

```bash
npm run build
```

This writes the bundle to `public/build`, with the panel in it. Deploy it together with the server, so both are of
the same version.

### Versions

`@larakit/core` and `@larakit/react` must be the same version as the server side. The server reports its own
version with <!-- go -->`larakit.Version()`<!-- /go --><!-- rust -->`larakit::version()`<!-- /rust -->, which the
starter dashboard of `npx larakit install` shows.

`npx larakit doctor` compares them. When they differ, it says which version of each it found, and to run
`npx larakit@latest upgrade`, which moves both to the same version. It also checks that the eight pages exist and that `app.tsx` calls `larakit(`, then runs your app's
own doctor.

```bash
npx larakit doctor
```

`npx larakit upgrade` moves the server side and the npm packages to a new version together.

## Compression

Compression is not Larakit's job: it doesn't compress what it sends. In production, turn on gzip or brotli in front
of the app, in the reverse proxy, or in the framework if it has compression middleware.
This covers the panel's pages, its JSON and the Vite bundle in `public/build`.

With nginx:

```nginx
gzip on;
gzip_types text/css application/javascript application/json image/svg+xml;
```

With Caddy:

```text
encode zstd gzip
```
