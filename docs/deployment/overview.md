---
title: Deployment
description: Build the frontend for production, keep versions together, render on the server and compress.
---

# Deployment

Build the frontend with each deploy, and turn on server-side rendering and compression where you need them.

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

The page is in the visitor's light or dark mode from the start. The server knows their choice from its cookie (see
[Dark mode](../styling/themes-and-layout.md#dark-mode)), and a visitor who follows their system gets its mode from the
browser. A theme file that `npx larakit theme publish` wrote before 0.6.0 has only the dark tokens for after the
scripts run, so its pages start light: publish it again, or copy the selectors of a new one.

`larakit()` starts loading your components at once, so a server render draws them, not Larakit's defaults. An SSR
entry of your own can wait for them before the first page with `await larakitReady()` from `@larakit/react`.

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
