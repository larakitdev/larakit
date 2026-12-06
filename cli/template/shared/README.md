# @@NAME@@

A [Larakit](https://github.com/larakitdev/larakit) plugin: a Go module and a Rust crate, with its browser part in
`ui/`. It brings the column and field `@@ID@@/color`, the dashboard widget `@@ID@@/hello` and a page.

Add it to an application, which fetches it, copies `ui/` into `resources/js/larakit/plugins/@@ID@@` and registers it:

```bash
npx larakit plugin add <this repository's URL>
```

or by hand:

@@INSTALL@@

and in `resources/js/app.tsx`:

```tsx
import @@CAMEL@@ from './larakit/plugins/@@ID@@';
larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [@@CAMEL@@()] });
```

Test it with `npx larakit plugin test` (`npm install` first, to check the types of `ui/`). Bump `version` in
`larakit.json` with every release: the application's `larakit doctor` compares it with its copy.
