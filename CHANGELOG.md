# Changelog

Larakit follows [Semantic Versioning](https://semver.org). Until 1.0, a minor version may change the API.

## 0.6.7 (unreleased)

### Added

- Notifications can be marked as unread again, with `Unread` in Go and `.unread(...)` in Rust, and deleted, one or all of
  them, with `Delete` and `.delete(...)`. Both are optional; the bell shows their buttons only when the panel has them.
  (#62)
- A notification can have up to three buttons: links, and things that the application does, such as "Mark as shipped",
  with an optional question first. In Go, `Actions` on the notification and `Act` on `Notifications`; in Rust,
  `Notifications::with_actions` and `.act(...)`. (#63)
- An application that signs people in itself, such as with Google, can end its callback with
  `larakit.FinishSignIn(r, "/admin", &user, false)` in Go and `larakit::finish_sign_in(request, "/admin", user, false)`
  in Rust. It signs them in, runs the panel's `OnSignIn` (`on_sign_in`), and sends them to the page they first opened,
  also with passwords off. A callback that calls the framework's own login works as before, without the hook. If yours
  repeats the hook's work, take that out when you change it. (#54)

### Changed

- The question before a role is deleted on the Roles screen says how many people have it. For several roles it says so
  for each one. Every role on all pages can no longer be chosen at once, as deleting them that way always failed; choose
  them page by page. (#85)
- An unread notification has a light tint, and its dot is now a button, "Mark as read", that doesn't open the
  notification's link. (#62)

### Fixed

- **Go:** on a panel with tenancy, a visitor without a tenant no longer gets what roles without a tenant give, such as
  roles from before tenancy was turned on. Someone who was taken out of their last tenant could get permissions that way.
  It is now as in Rust; super admins stay as they are. Thanks to @cMoney667. (#89)
- When `OnSignIn` (`on_sign_in`) fails, the person is signed back out also when the users table can't be written to, such
  as when the database is read only. Until now they stayed signed in then. Their "Remember me" on other devices now stays
  as it was. In Rust, a sign-in that fails while it saves "Remember me" no longer leaves the person signed in. (#54)
- The small form that adds an option to a select (`Creating` in Go, `.creating` in Rust) says that a value is already in
  use under its field, in the panel's language, when a unique index of the options' table has it. Until now that was an
  error of the server, unless a rule checked it. This is so for `SelectFrom` and `SelectMany`, also in a repeater's row
  and in a relation manager. `SelectSearch` doesn't know the table of its options, so there the rules of the small form
  must still check it.
- The pages of a guest (signing in, a forgotten and a new password) have a title in the browser's tab.
- A screen reader says the errors of the sign-in and profile forms when they appear, and the chosen date of a date field.
- The keyboard reaches a dashboard list, a chart's table and a code entry that scroll sideways.
- A theme preset other than `ink` was broken in dark mode in a production build: the page, the side menu and
  some text kept the preset's light colors next to dark cards. The minifier of a Tailwind build let the light colors win.
- `savanna`, `ocean` and `forest` have a primary color of their own in dark mode, so links on a card are easy to read.
- The white text of a solid red button, such as the "Delete" of a question, has enough contrast in dark mode.
- The text on a solid button and a solid toggle button has enough contrast (4.5:1) in light and dark mode, also under
  the pointer. Orange, teal and cyan are a little darker in light mode and have dark text in dark mode; indigo, purple
  and rose are a little darker in dark mode. The text on `info` and `success` is now black or white, whichever reads
  better on the theme's color; the theme's tokens are the same.

## 0.6.6 (2026-12-30)

The panel's sign-in page has room for another way to sign in, such as a "Sign in with Google" button, and a plugin can
make it the only one.

A select, a radio, toggle buttons and a checkbox list now save only one of their options. **An application that saves
other values gets a 422 on that field after upgrading**, until the field has `AnyValue()` (Go) or `.any_value()` (Rust).

Thanks to @cMoney667 for the sign-in page's render hooks and signing in without passwords, of #54 in #83 and #84.

### Added

- Two render hooks around the form of the panel's own sign-in page, `auth.login.before` and `auth.login.after`, such as
  for a "Sign in with Google" button. They take buttons, badges, banners and text from the server, and components of a
  plugin. An action there is refused when the panel starts, since nobody is signed in. A panel that uses the
  application's sign-in, or none, doesn't draw them.
- A plugin's server part can bring items for any render hook, with `Hooks` of `larakit.Plugin` (Go) or
  `.render_hook(...)` of `Plugin` (Rust). They come after the panel's own items and need no `ui` folder.
- The panel's sign-in page shows a message flashed under `larakit` as `{type, message}`, once, such as why the
  callback of another way to sign in refused someone.
- A plugin can turn passwords off for the panel, with `NoPassword` of `larakit.Plugin` (Go) or `.no_password()` of
  `Plugin` (Rust), when the application asks for it with an option of the plugin. The sign-in page then has no form, the
  profile page has no password section, and the panel's requests that sign in with, reset or change a password answer 404.
  The panel refuses to start when that plugin brings no button or component of its own at `auth.login.before` or
  `auth.login.after`, or when the panel has no sign-in pages of its own.
- `AnyValue()` (Go) and `.any_value()` (Rust) on a select, radio, toggle buttons or checkbox list: it saves a value
  that is not one of its choices too. The form's rules must then check it.

### Changed

- The server refuses a value that is not one of the choices of a select, radio, toggle buttons or checkbox list, with
  "This is not one of the options." under the field, in the panel's language. A disabled choice is refused too. Until
  now the value was saved unless the form's rules refused it. `SelectFrom` and `SelectMany` accept only a record of
  their query, so a record that the query leaves out, such as another customer's, can't be sent by hand; `SelectSearch`
  accepts what its `find` gives back. This is so in the forms of records, in a repeater's rows, and in the forms of
  actions, of pages and of a new option. The value that a record has already is always accepted, so an old record
  whose choice was removed can still be saved. (#77)

## 0.6.5 (2026-12-26)

A rule about who sees or changes one field of a repeater's row did nothing, and is now refused when the panel starts.
An application on 0.6.4 moves with `npx larakit@latest upgrade`. If the panel then refuses to start with "in a
repeater's row can't have", look at who could see or change that field until now.

### Security

- A field inside a repeater's row can't have `AllowSee`, `AllowChange`, `Hidden`, `HiddenOn`, `VisibleOn`, `Disabled` or
  `DisabledOn` (Go), `allow_see`, `allow_change`, `hidden`, `hidden_on`, `visible_on`, `disabled` or `disabled_on`
  (Rust): the panel refuses to start. Larakit took these rules and did not apply them, so everyone who could open the
  form saw the field and could change it. Rows are read and saved whole, so give the rule to the repeater, where it
  is applied. Actions and new options refused such a rule on their own fields already.
- A password can't be in a repeater's row in the form of a resource or a page: its saved value was sent to the browser
  with the row.

### Fixed

- A form whose save fails shows why. A long form is saved from its end, while the message and the marked fields were
  above the part on screen, so nothing seemed to happen. The first field with an error now gets the focus and comes
  into view, else the message does. This is so in the forms of records, of pages, of actions and of a new option.
- A value that a unique index has already, such as a second product with the same SKU, is an error under its field, in
  the panel's language. Without a rule for it, or when two people saved the same value at once, it was an error of the
  server. A cell edited in the table and a row of a CSV import say the same.
- A row of a CSV import that the database refuses no longer shows the database's message, which can hold the SQL and the
  names of tables. The message is in the application's log.
- A NUL character in a search, a form or the sign-in page is taken out. PostgreSQL refused it, which was an error of the
  server.
- A save, or another request of the panel, that can't reach the server says so in the panel's language, not "Failed to
  fetch".
- The rich editor has its label as its accessible name.
- Go: an entry with `AllowSee` inside a `RepeatableEntry` is left out of the infolist for those who may not see it, as
  in Rust. Its value was left out, but its label was still sent.

### Docs

- The Validation page says what happens with a value that is taken.
- The Repeater and Security pages say that whoever sees a repeater gets everything its items hold, and may send any key
  that the item's type has.

## 0.6.4 (2026-12-24)

Larakit is built on Laravel Go 0.5 and Laravel Rust 0.5. Upgrade the application's Laravel to 0.5 first, then run
`npx larakit@latest upgrade`.

### Changed

- The Go module needs go.laravel.com v0.5 and the Rust crate needs laravel-rust 0.5. `install` and `upgrade` take an
  application on Laravel 0.5, and ask one on another version to upgrade Laravel first. Larakit's own API is the same
  as in 0.6.3.
- The panel's sign-in counts an IPv6 `/64` network as one address, as Laravel 0.5 does: five wrong passwords a minute
  for an email, and five reset emails a minute. Someone with an IPv6 network could take a new address for every try.

### Fixed

- The Rust crate needs ammonia 4.2.7, which it cleans HTML with. Earlier versions let a script through a `set` tag
  (RUSTSEC-2026-0716).
- The README names the laravel-rust version that Larakit needs. It still said 0.2.

## 0.6.3 (2026-12-22)

`npx larakit user reset` gives a panel user a new password, `install` says what to do when the database has another
app's tables, and `Form` of `@larakit/react` can add an option to a select.

Thanks to @cMoney667 for the follow-ups to repeater row selects of #70 in #72 and #73.

### Added

- `npx larakit user reset` gives someone who signs in to the panel a new password, hashed as the application hashes
  passwords, and ends the sessions they had. `--super-admin` also adds them to the super admins in the panel file. In
  the application it is `larakit:user --reset`, for a server.
- `npx larakit make user --super-admin` also adds the new user to the super admins in the panel file.
- `larakit:doctor` warns about users whose password isn't hashed, such as one written to the table by hand: they
  can't sign in. It counted them among those who can.
- A select with `Creating` (Go) or `.creating(...)` (Rust) in `Form` of `@larakit/react` has a "New option" button
  that opens the panel's own dialog for a new option, also in a repeater's row. The new option is chosen when it is
  saved. It could only choose there.

### Changed

- `npx larakit make user` offers to give the account a new password when the email has one already. It only refused
  the email.
- A start-up error about a field in a repeater's row names it with its repeater, as `items.user_id`, in Go and Rust
  alike: the refusal of a remote, creating or hidden field in the rows of an action's or a page's form, and of a
  relationship select in a row. Go named only the row field there, and Rust's page form named no field.

### Fixed

- When the migrations of `npx larakit install` fail because a table is there already, it names the database, says that
  another app may use it and what to do, and says that the first admin was not created. It showed the start of the
  migrations' output as the reason, and nothing about the admin.
- A command group with one command, such as `larakit hooks`, names it in place of "needs one of  or list".
- The view page asks for the labels of a repeater's row select once for all its rows, not once per row. More values
  than the server takes at once are asked in parts.

## 0.6.2 (2026-12-18)

`npx larakit upgrade` moves a project from 0.5 to 0.6 with codemods, and a select in a repeater's row asks the server
for its options.

Thanks to @cMoney667 for the repeater row select of #65 in #68.

### Added

- `npx larakit upgrade` has a step from 0.5 to 0.6. In Go it adds `.Label("")` to `Repeater`, `RepeatableEntry`,
  `SelectFrom`, `SelectMany` and `SelectSearch` called with `""` as their label, which 0.6 reads as a label made from
  the key, and writes `Text` for `Label` in a `larakit.Column{...}`, `larakit.Field{...}` or `larakit.Entry{...}`. A
  theme published before 0.6 gets 0.6's dark selectors, with its own colors, so a page drawn with Inertia SSR is dark
  from the start. It lists, with the file and line, the options spread from a slice that no longer compile
  (`larakit.Select("tags", "Tags", tags...)`), an `AllowCreate` (Go) or `.allow_create(...)` (Rust) that always
  answers `false`, and assignments to `.Label`. Moving from 0.5 to 0.6 only raised the versions, and the build failed
  on the first spread options.
- `SelectFrom::keyed` and `SelectSearch::keyed` in Rust make a select that asks the server in the rows of a repeater.
  `Field` of `@larakit/react` takes an optional `options`, the address where a select asks for its options. It is
  `{api}/options` by default, and a repeater gives its rows `{options}/{repeater key}`.

### Fixed

- A select that asks the server in a repeater's row of a resource's form now gets its options, and can add one with
  `Creating` (Go) or `.creating(...)` (Rust), at `options/{repeater}/{field}`, also under a relation manager. It
  asked at `options/{field}`, which doesn't exist, so it stayed empty. Who may ask follows the repeater field, and
  someone who only views a record sees the labels of the values in its rows. The view page also shows a repeater's
  rows by their labels instead of raw `key: value` pairs.
- Go checks a repeater's rows in the forms of actions and pages as Rust does: a select that asks the server, a select
  that adds options and a hidden field in a row are refused when the panel starts. Both languages also refuse a
  relationship select (`SelectMany`) in a row.
- The doctor summary at the end of `npx larakit upgrade` and `plugin add` lists only what is wrong with a plugin. It
  also showed "The ui of the plugin is copied and imported.", which says all is well, under the problems.

### Docs

- The README, the docs (in English and Turkish) and the resources skill write their columns in 0.6's form: Go
  `larakit.TextColumn("title")` and Rust `TextColumn::make(Post::title)` or `TextColumn::computed(key, read)`, as their
  form fields already did. The Columns page lists these first and says the constructors with the label written out
  keep working.

## 0.6.1 (2026-12-18)

Larakit moves to Laravel Go and Laravel Rust 0.4. Upgrade Laravel first (ask your agent to use Laravel's upgrade
skill, or follow its upgrade guide), then run `npx larakit@latest upgrade`.

### Changed

- The Go module, the Rust crate, the stars plugin and the projects `larakit install` makes need Laravel 0.4
  (`go.laravel.com` v0.4, `laravel-rust` 0.4). `npx larakit install` and `upgrade` take an app on Laravel 0.4 and stop
  on another version with one line: upgrade Laravel first, then run the command again.

### Fixed

- `npx larakit install --local` adds what Vite needs for the linked packages when `vite.config.ts` gives
  `defineConfig` a function, as the Laravel 0.4 starters do (`defineConfig(({ isSsrBuild }) => ({ ... }))`). It
  stopped and asked for the change by hand.

### Docs

- The Rust examples write `#[validate(one_of([...]))]` with an array, as Laravel Rust 0.4 asks.

## 0.6.0 (2026-12-18)

Resources and pages are found by the panel, and `make resource` writes a resource's table and form from its model in
files of its own. Columns, form fields and infolist entries are named once, by their key in Go and by the model's
column in Rust, with a label made from it. The panel is drawn in the right mode and theme before its script runs, with
Inertia SSR too.

Thanks to @cMoney667 for the typed columns and fields of #32 in #47, #52, #61 and #64, and for reporting #48, #53, #55
and #58 and fixing the first three in #51, #57 and #56.

### Breaking changes

- Go: options spread from a slice, `larakit.Select("tags", "Tags", tags...)`, no longer compile on `Select`, `Radio`,
  `ToggleButtons` and `CheckboxList` (#32). Write `larakit.Select("tags").Label("Tags").Choices(choices...)`, where
  `choices` is a `[]larakit.Choice`. Calls with the options written out keep working.

### Added

- The visitor's choice of light or dark is kept by the server (#55), so a page drawn with Inertia SSR is in it from
  the start instead of light until the scripts run. `POST {p}/mode` keeps it in an encrypted `larakit_mode` cookie,
  one for the whole application, and `/api/panel`, the `larakit` prop and the sign-in pages send it as `mode`. A
  choice the browser kept before is sent to the server once. A theme's fixed `light` or `dark` still wins. Until the
  scripts run, `theme.css` follows the mode on the panel's root element (`data-lk-theme`), or the system's.
  `npx larakit theme publish` writes those selectors too: a theme file published before has only the dark tokens for
  after the scripts run, so publish it again or copy them.

- A resource that edits but never creates: Go `Resource.Creatable(false)`, Rust `Resource::creatable(false)`. Its
  table has no New button (`canCreate` is false for everyone), the Roles screen lists no `{screen}.create`, and the
  create page, saving a new record and the import answer 404, as an unknown address of the panel does. Editing works
  as before, also for the resource of a relation manager. The panel doesn't start when such a resource also has
  `AllowCreate` / `allow_create`, a create page or an import. `Creatable(true)` is the default.
- Go: a form's `fill` may be `nil` (#34): `Form[models.PostInput](nil, ...)` copies each field of the input to the
  model's field of the same name, after validation, on create and edit. The two fields have the same type, or one is a
  pointer to the other's (a `nil` pointer copies the zero value). The panel doesn't start when a field of the input
  has no field of the same name and type in the model, or is for a relationship or a password; the error says to write
  `fill`. When `fill` is given, `larakit:doctor` calls it once with every field of the input set and warns about each
  one it leaves out, such as `larakit: posts: fill never copies PostInput.Slug to Post.Slug`.
- The order of the menu's group headings (#48): Go `Panel.MenuGroups`, Rust `Panel::menu_groups`, such as
  `["Dashboards", "User management"]`. A group of pages can now come before a group of screens. The groups it doesn't
  list come after, in the order of their first entry, and entries without a group stay first. The panel check refuses
  an empty heading, one listed twice or one that no screen or page has as its group. Without it the menu is as before.
- Rust: table columns made from a model's column, so each column is named once (#32):
  `TextColumn::make(Post::title).sortable().searchable()`, `IconColumn::make(Post::featured)`,
  `ImageColumn::make(Post::cover)` and `ColorColumn::make(Post::color)`. The label is made from the name
  (`.label(...)` replaces it), `.badge()` shows a text column as a badge, and `TextColumn::computed(key, read)` covers
  values no single column holds. The compiler checks that a column belongs to the resource's model and that an
  `IconColumn` shows a `bool`. Resources and list widgets take them; the current `text`, `badge`, `boolean`, `image`
  and `color` keep working, and `.into()` puts both kinds in one list.
- Go: table columns named by their key, with a label made from it (#32): `larakit.TextColumn("title")`,
  `IconColumn("featured")`, `ImageColumn("cover")` and `ColorColumn("tint")`. `published_at` is labelled
  "Published at" and `user.name` "User name"; `.Label(...)` replaces it, and `.Badge()` shows a text column as a
  badge. The panel check refuses an `IconColumn` on a field that isn't a `bool` or `*bool`, and `.Badge()` on a column
  that isn't text. They are the same `Column` as `Text`, `Badge`, `Bool`, `Image` and `Color`, which keep working.
- A column label made from its key is translated (#32): the panel looks for the text `labels.<key>`, with the key as
  written (`labels.published_at`, `labels.user.name`), in the visitor's language, from a lang file such as
  `lang/vendor/larakit/tr.json`, Go `Translations` / `TranslationsOf` or Rust `.translations(...)` /
  `.translations_by(...)`, and shows the English made label without one. It is used in the table, the header row of a
  CSV export and the heads of a dashboard list. A label written with Go `.Label(...)` / Rust `.label(...)`, or given to
  `Text`, `Badge`, `text`, `badge`..., is shown as written. Larakit's own locales have no `labels.` texts. Rust: a
  computed column's key such as `user.name` is labelled "User name", as in Go.
- Go: form fields and infolist entries named by their key, with a label made from it (#32): `larakit.TextInput("title")`,
  `larakit.Select("status").Choices(...)`, `larakit.TextEntry("user.name")` and all the others. `.Label(...)` replaces the
  label. One made from the key is translated as a column's is, through `labels.<key>`: in the forms of resources, pages
  and actions, in repeaters and the form of a new option, in infolists, and in the validation errors of a repeater's
  rows. `Repeater`, `RepeatableEntry`, `SelectFrom`, `SelectMany` and `SelectSearch` still take a label before their other
  arguments, where `""` means one made from the key.
- Rust: form fields and infolist entries made from a model's column, so each is named once (#32):
  `TextInput::make(Post::title)`, `Select::make(Post::status).choices([...])`, `TextEntry::make(Post::title)` and all the
  others. The key, the value and the label come from the column, and the compiler checks that it belongs to the form's
  model and that a `Toggle`, a `Checkbox` or a `BoolEntry` gets a `bool` or an `Option<bool>`. `keyed("reason")` makes a
  field of a form without a model (a page's, an action's, a repeater's rows or a new option's), and
  `computed(key, read)` one for a value no single column holds. `TextInput::password(User::password)` never reads the
  column, so it takes a `PasswordHash`. The pickers write a `Timestamp` column as the day, moment or time they edit, in
  UTC. `.label(...)` replaces the label, and one made from the key is translated through `labels.<key>` in the same places
  as in Go.
- Rust: `searchable(column)` and `larakit::contains` take a column of `Option<String>` too, not only `String`.
- A resource's own pages, list, create, edit and view, drawn by your component with data from the server (#24):
  Go `Resource.Pages(larakit.ListPage[T](component), CreatePage, EditPage, ViewPage)`, Rust
  `Resource::pages([ResourcePage::list(component), create, edit, view])`. A page's loader, Go
  `.Load(func(ctx, record *T) (map[string]any, error))`, Rust `.load(...)` or `.load_with_request(...)`, runs when
  the page opens. On the edit and view pages it gets the record the page shows, found within the resource's query,
  tenancy and who may see it. The component gets the answer as `data`, typed by the second parameter of
  `ResourcePageProps<R, T>`, and the server draws it too. The panel check refuses a page given twice, and in Rust a
  loader that takes a record on a page without one, or none on a page with one.
- The panel finds its resources, pages and widgets by itself (#22). What is in Go `admin/resources/<name>/`,
  `admin/pages/` and `admin/widgets/`, Rust `src/admin/resources/`, `src/admin/pages/` and `src/admin/widgets/`, is
  listed in one generated file, Go `admin/discovered.go` (`discoveredScreens()`, `discoveredPages()`,
  `discoveredWidgets()`), Rust `src/admin/discovered.rs` with the folders' `mod.rs` (`.discovered()` on the panel),
  which the panel names once. `npx larakit install` writes the panel that way, and `npx larakit discover` writes the
  list again after files are added by hand. On a panel that `install` made before, it adds the list and takes out what
  the list has; for another panel file it prints the lines to add. `npx larakit upgrade` does the same, and
  `npx larakit doctor` warns when the list doesn't match the folders, the panel doesn't use it, or registers by hand
  what it has. Resources, pages and widgets elsewhere stay registered by hand.
- Rust: `Panel::widget(widget)` adds a widget to the end of the dashboard, after those of `Panel::dashboard`.
- `RecordForm` from `@larakit/react` takes `only`, a list of field keys, to draw just those fields of a record's form
  on a page of your own. The other fields keep their values and are saved as they were.

### Changed

- `larakit install` and `larakit upgrade` on a project that is ahead of the CLI (a newer Larakit, or a newer Laravel)
  say the CLI is the old one and how to update it, for the way it runs: "Update it with `bun add -g larakit@latest`,
  then run larakit upgrade again." for one installed with bun (npm and pnpm alike), "Run `bunx larakit@latest
  upgrade`." for one run with `bunx` or `npx`. `install` stops there before it changes anything, where it went on before. An
  upgrade run with `npx` or `bunx` ends with a line when the `larakit` installed globally is older, such as "The
  larakit you installed is 0.5.2. Update it with `bun add -g larakit@latest`."
- `npx larakit make` adds nothing to the panel file any more: it writes into the panel's folders and writes the list
  again (#22). `make page` writes Go `admin/pages/<name>.go` in package `pages`, Rust `src/admin/pages/<name>.rs`;
  `make widget` writes Go `admin/widgets/<name>.go` in package `widgets`, Rust `src/admin/widgets/<name>.rs`, where
  they were one file in `admin/` or `src/admin/` before. Pages and widgets made before keep working, registered by
  hand.
- Go: a column's label is in the field `Column.Text` (still `"label"` in JSON), so that `Column.Label(...)` can set
  it (#32). Code that read or set the `Column.Label` field uses `Text` now; columns made with `Text`, `Badge` and the
  other functions need no change.
- Go: the label of a form field and of an infolist entry is in `Field.Text` and `Entry.Text` (still `"label"` in JSON), so
  that `.Label(...)` can set it (#32). Code that read or set `Field.Label` or `Entry.Label` uses `Text` now.
- Go: `""` as the label of `Repeater`, `RepeatableEntry`, `SelectFrom`, `SelectMany` and `SelectSearch` is a label made
  from the key, where it was no label (#32). `.Label("")` gives none.
- Go: the panel's own texts on an action of the topbar or a render hook, such as "Delete", are in the visitor's
  language, as they are on other actions.
- `npx larakit make resource` writes a resource in a folder of its own (#24): Go `admin/resources/<name>/resource.go`
  and `table.go`, a package named as the folder (`BlogPost` is `blogpost`); Rust `src/admin/resources/<name>/mod.rs`
  and `table.rs`. The panel finds it there (#22). A
  name that can't be a package or module is refused with one that can, such as `FuncItem`. A resource made before in
  one file keeps working, and `make resource` only registers it. `make page --resource` writes the page in the
  resource's `pages/` folder and adds it to `Pages` or `.pages`; for a resource in one file it names the component
  with `PageComponent` or `.page_component` as before.
- `npx larakit make resource` reads the model and writes the table and the form from its fields (#23), with no
  build: the model `--model` names, else the one with the resource's name or its singular, from Go `models/` or Rust
  `src/models.rs` and `src/models/`. In a terminal it asks which model; without one, a model it doesn't find is an
  error naming those it found. The table has a column for each field, in the model's order: text searchable, numbers
  and times sortable, yes or no as an icon, and a belongs-to key as the related row's name (Rust
  `TextColumn::computed`, loaded with `.with(...)`); hidden fields and other relationships are left out. A new
  `form.go` or `form.rs` has a field for each field people fill in (a select of the related model for a belongs-to),
  and the input: the model's `PostInput` when there is one, else an `Input` it writes with the required fields. Go
  copies the input with a `nil` fill when it can (#34), else writes `fill`; Rust writes `create_post` and
  `update_post` with `create!` and `update!`. A model that hides a column a new record needs, such as a user's
  password, gets no form, and the command says so. Its table and form use the columns and fields of #32, named once:
  Go `larakit.TextColumn("title")` and `larakit.TextInput("title")`, Rust `TextColumn::make(Post::title)` and
  `TextInput::make(Post::title)`, with a label only where theirs differs.
- In a terminal, `npx larakit make` asks for what is missing instead of failing: the name (asked again when it
  can't be a package or module), where a page goes (a page of its own, or one of the resources it finds) and which of
  a resource's pages, how a widget is drawn, the language of a project that is both, whether to overwrite a file or
  replace a page's component, and a resource that doesn't exist yet. Without a terminal it takes the flags only, as
  before. Esc now cancels every question, like Ctrl+C.

### Deprecated

- Go `Resource.PageComponent(page, component)` and Rust `Resource::page_component(page, component)` (#24). They keep
  working; write Go `Pages(larakit.EditPage[T](component))` or Rust `.pages([ResourcePage::edit(component)])`
  instead, which also takes a loader.
- Go: the label argument of the form fields and infolist entries, `larakit.TextInput("title", "Headline")`, and the options
  after it on `Select`, `Radio`, `ToggleButtons` and `CheckboxList` (#32). They keep working in 0.6 and go in 0.7.0; write
  `larakit.TextInput("title").Label("Headline")` and `.Choices(...)`.
- Rust: the functions that make form fields and infolist entries, `text_input`, `select`, `text_entry` and the others (#32).
  They keep working in 0.6 and go in 0.7.0; write `TextInput::make(Post::title)`, `TextInput::keyed("reason")` or
  `TextInput::computed(key, read)`, and the same for the others.

### Fixed

- With the system in dark mode and the panel in light mode, badges were drawn in dark colors on a light page and
  barely readable, and the menu, table rows and plain buttons showed dark hover backgrounds (#53). They used
  Tailwind's `dark:` classes, which follow the system. Badges now take their tones from `theme.css`, and the
  backgrounds mix `--lk-border`, so both follow the panel's mode. `theme.css` still leaves the application's own
  `dark:` classes alone.
- With Inertia SSR, a panel whose preset isn't `ink`, or whose theme sets tokens of its own, was drawn in `ink`'s
  colors until the scripts ran (#58). The panel's root element now carries the preset as `data-lk-preset`, which
  `theme.css` follows until the scripts set it on `<html>`, and the theme's own tokens as an inline style for the
  first draw. When the visitor follows the system, a color that differs between light and dark is written with
  `light-dark()`; a token that isn't a color and differs, or that only one mode sets, still waits for the scripts.
  Black or white text on a new `primary` is worked out on the server for hex colors; other colors still wait for the
  browser. The inline style needs `style-src 'unsafe-inline'`, which the documented Content Security Policy has.

## 0.5.5 (2026-12-16)

A dependency update for a security advisory. An application on 0.5.4 moves with `npx larakit@latest upgrade`, which
changes no code.

Thanks to @cMoney667 for the update in #59.

### Security

- Go: `golang.org/x/net` moves to 0.64.0 for GO-2026-7051, in the module and in the example plugin `plugins/stars`.
  An application that requires larakit-go 0.5.5 gets at least that version.

## 0.5.4 (2026-12-10)

A security fix for the panel's forms, and a hook after sign-in. An application on 0.5.3 moves with
`npx larakit@latest upgrade`, which changes no code.

Thanks to @cMoney667 for reporting #43 and #45 and for fixing them in #44 and #46.

### Added

- The panel's own sign-in pages take a hook that runs after a successful sign-in, once the session holds the user:
  Go `larakit.Auth[U]().OnSignIn(func(r *web.Request, user any) error)`, Rust
  `larakit::auth::<U>().on_sign_in(|request, user: U| async move { ... })`. An error from it signs the user back out
  and fails the sign-in's response. Use it to record a user's last sign-in, for example (#45).

### Fixed

- A form sent before the panel's scripts ran put its fields, the password among them, in the URL: the sign-in,
  forgot and reset password, profile, resource, page and action forms had no method, so the browser sent them with
  GET. They post now (#43).
- Such a form, posted to the address of its page, goes back to that page with a `303`, to be filled in again once the
  scripts run. Before, depending on the page, it ended on the panel's not-found page, a `405` or the sign-in page.
  The POST asks for the same permission as the page.
- Go: `npx larakit make widget` put the new widget inside the first widget of the dashboard that `install` writes,
  in its list of stats, so the application didn't build. It goes at the end of the dashboard's list now, on a line of
  its own.
- `npx larakit install` ends with `laravel dev` for a Go application too, as the docs say, in place of
  `go run . serve`, which starts no Vite.
- Rust: when the sign-in hook fails and signing the user back out fails too, the response keeps the hook's error,
  with the other as its context, instead of only the sign-out's.
- The Rust crate's lockfile moves serde past 1.0.229, which was yanked.

### Docs

- "Upgrading from 0.4" is now the Upgrade guide: one command for any new version, why it is `upgrade` and not
  `install`, why `@latest`, and what each step does. The move from 0.4 to 0.5 is a section of it.
- The examples of the CLI's output show its current look, from real runs on the Laravel Go and Rust starters.

## 0.5.3 (2026-12-09)

Larakit moves to Laravel Go and Laravel Rust 0.3. Upgrade Laravel first (ask your agent to use Laravel's upgrade
skill, or follow its upgrade guide), then run `npx larakit@latest upgrade`.

### Changed

- The Go module, the Rust crate, the stars plugin and the projects `larakit install` makes need Laravel 0.3
  (`go.laravel.com` v0.3, `laravel-rust` 0.3). Larakit 0.5.2 doesn't build with Laravel Go 0.3: `go get` of the new
  Laravel moved an app with Larakit to a build error in `larakit-go/auth.go`. The Rust crate asked for
  `laravel-rust` 0.2, so an app on 0.3 couldn't use it.
- Go: the type given to `larakit.Auth[U]()` implements `auth.Authenticatable` (`AuthIdentifier`, `AuthPassword`,
  `AuthRememberToken`), which Laravel Go 0.3 asks of every user type. Laravel's upgrade guide shows the methods to
  add to `models.User`.
- `npx larakit install` and `upgrade` take an app on Laravel 0.3 and stop on another version with one line: upgrade
  Laravel first, then run the command again. `install` refused every app but 0.2, and said to update the framework
  even when it was newer.

- The CLI has a new look: a timeline of steps with spinners, boxes for what to do next, and the same style in every
  command. In a terminal, `make`, `plugin new`, `ui publish`, `theme publish`, `lang publish` and `skills install`
  ask for what you leave out, with arrow-key lists and a check on what you type. Scripts and CI work as before.

### Fixed

- The panel knows Laravel 0.3's answer to a stale CSRF token, a `403` with `X-CSRF-Error: token-mismatch`, as it knew
  the `419` of 0.2: it asks for a new token and sends the request again once, then says the session ended. Without
  this a stale token after a long pause showed as a refusal.
- The CLI answers a missing or wrong argument with one line that says what is wrong and which `larakit help` page to
  read, as it does for an unknown command. `larakit make` said `Unknown make target "undefined"`, `larakit plugin add`
  without a source said it wasn't a plugin command, and `larakit make user` outside a project said it differently from
  `doctor`. A command's unknown command gets the closest one too (`make resorce` → `make resource`), and a word too
  many is named (`larakit doctor doesn't take extra`).
- `larakit help make` says that `make resource` registers a Rust resource in the panel, as it does since 0.5.2.

## 0.5.2 (2026-12-08)

Fixes and new docs for 0.5. An application on 0.5.1 moves with `npx larakit@latest upgrade`. One change can stop a
panel from starting: a form field that its input struct doesn't take is now an error (see Fixed), and the error names
the field to add.

### Changed

- `larakit help` lists the commands, one line each, and `larakit help <command>` (or `--help` after a command) shows
  that command's options. A command or option it doesn't know gets one line back, with the closest command, in place
  of the whole help.

### Fixed

- `npx larakit make resource` registers a Rust resource in the `src/admin.rs` that `larakit install` made, with
  `mod <name>;` and `.screen(<name>::resource())`, as it does for pages and widgets and as Go does. It printed the lines
  to add before.
- The Go module, the stars plugin and the Go project `larakit install` makes need Go 1.27.4, which fixes a crash
  in `net/http` (GO-2026-6859). The docs asked for it already; `go.mod` said 1.27.3.
- `npx larakit roles install` runs the migrations that make the tables of the roles, as `install --roles` does, and
  says what to run when it doesn't. The Roles screen answered with an error (`no such table: larakit_roles`) until you
  ran them yourself. `--no-migrate` leaves them to you; with `APP_ENV=production` it asks, or runs them with `--migrate`.
- The panel doesn't start when a form's input struct has no field for one of the form's fields, and the error names
  the field. What was typed in such a field was dropped without a word: in Go, a field without a `json` tag takes its
  Go name, so `Title string` never got `"title"`. This covers the forms of resources and pages; a field disabled on
  both forms, and the roles field, need no place in the input.
- The `larakit` crate, the stars plugin and the Rust project `larakit install` makes need `serde_json` 1.0.157, which
  fixes RUSTSEC-2026-0649, RUSTSEC-2026-0650 (a stack overflow on untrusted JSON) and RUSTSEC-2026-0659.
- `npx larakit doctor` and `upgrade` say to run `npx larakit@latest upgrade` when `@larakit/*` and the server
  package differ. They said to install the npm packages at the server's version, which could mean going back.
- `npx larakit upgrade` stops when `@larakit/react` is newer than the command, as it did for the server package. It
  said "Upgraded" and left the versions apart, and its doctor line said "no problems" above the problems it listed.
- `npx larakit doctor` and `upgrade` take larakit-go from a `go.work` checkout as local. They reported "larakit-go
  is undefined" and asked to install `@larakit/core@undefined`.

### Docs

- The docs are split into sections with short pages (introduction, guides, resources, tables, forms, infolists,
  actions, widgets, configuration, users, styling, advanced, plugins, command line, deployment), as larakit.com's
  menu shows them.
- The beginner pages are rewritten, and four guides build something step by step: a first resource, a dashboard, a
  page of your own and roles.
- The permissions page says that a screen with a form lists its `{screen}.create` permission even when its create
  rule says no to everyone.

## 0.5.1 (2026-12-06)

Fixes for 0.5.0. An application on 0.5.0 moves with `npx larakit@latest upgrade`, which changes no code.

### Fixed

- Confirmations, the "create an option" dialog of a select, the filters dialog and the import dialog are drawn
  inside the panel again, with its look. 0.5.0 drew them at the end of the page, outside `.larakit`, where the
  panel's styles don't apply.
- An icon entry takes `TrueIcon`/`FalseIcon` (`true_icon`/`false_icon`) again, to draw a true-or-false value as an
  icon. 0.5.0's check refused it and the panel didn't start.
- The `larakit` crate no longer depends on `flate2`, which it didn't use.
- `npx larakit install` with roles makes the first admin's account the super admin when that email has an account
  already. It skipped the admin before, so nobody could see anything in the panel. `larakit:user` names the id of
  the account that has the email.

### Docs

- The docs run the command as `npx larakit@latest`: `npx` and `bunx` may run an older copy they kept, and
  `larakit upgrade` moves a project only to the version of the command that runs.

## 0.5.0 (2026-12-06)

The panel is no longer a React app built into the package. The server answers with Inertia pages, and the
application's own Vite and React frontend draws them with the new npm packages `@larakit/core` and `@larakit/react`,
on the server too (SSR). The panel looks and works as before, and every part of it can now be the application's own
component. An application on 0.4 moves with one command:

```bash
npx larakit upgrade
```

It changes the code where it is certain, shows each change first, adds the frontend Larakit needs, builds, and lists
what is left to do by hand with file and line. When the build breaks, every file is put back. See
[Upgrading from 0.4](docs/introduction/upgrading.md).

### Breaking changes

- The embedded UI is gone, and with it `{path}/embedded`, the `#/...` addresses (old links still land on the page they
  meant) and the files under `/vendor/larakit*`. The application needs Node.js and its frontend build, like any
  Inertia application. `npx larakit install` and `npx larakit upgrade` add `@larakit/core`, `@larakit/react`, the
  panel's pages in `resources/js/pages/larakit/` and `larakit({ components })` in `resources/js/app.tsx`.
- Every screen has an address of its own: `/admin/posts`, `/admin/posts/create`, `/admin/posts/7`,
  `/admin/posts/7/edit`, a custom page at `/admin/<page>`.
- Sign-in is one setting: Go `Auth: larakit.Auth[models.User]()` or `Auth: larakit.AppAuth("/login").Logout("/logout")`,
  Rust `.auth(larakit::auth::<User>())` or `.auth(larakit::app_auth("/login").logout("/logout"))`. Go `Login` and
  `Logout` and Rust `.login()` and `.logout()` are gone. A guest who signs in comes back to the page they asked for.
- There is no default Content Security Policy: Go `DefaultCSP` and Rust `larakit::CSP` are gone, and `CSP` /
  `.csp(...)` is set only when you set it. The panel sends `nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: same-origin` and `X-Robots-Tag: noindex` on every answer, and `larakit:doctor` warns in
  production when no policy is set.
- The tenant and the role preview are kept in the session: `POST {path}/tenant` and `POST`/`DELETE {path}/preview`.
  The `X-Larakit-Tenant` and `X-Larakit-As` headers and Go's `?tenant=` are ignored.
- Plugins are a Go module or Rust crate with a `ui` folder that the application copies to
  `resources/js/larakit/plugins/<id>/` and passes to `larakit({ plugins })`. `script` and `style` in `larakit.json`,
  Go `Plugin.Files` and Rust `.files(...)` are gone, and so are `GET {path}/api/plugins/{id}/pages/{page}` (a plugin
  page gets its data with the page) and `GET {path}/api/auth`.
- Removed settings: Go `Panel.Favicon` / Rust `.favicon()` (put a `<link rel="icon">` in the root view) and Go
  `Theme.Stylesheets` / Rust `stylesheets` (import the file in `resources/css/app.css`).
- `npx larakit hooks publish` is gone: the server fills render hooks with `RenderHook` / `.render_hook(...)`, a
  plugin's ui with `hooks`. `npx larakit ui publish` writes `.tsx` components, and `theme publish` writes
  `resources/css/larakit-theme.css`. `install --super` is gone: the first admin install creates is the super admin.
- Rust `list_roles()` takes no tenant and works in the active tenant, like the other role functions;
  `list_roles_for_tenant(tenant)` names one.
- A count summary counts the values that aren't empty, in Go and Rust alike: Rust resources counted rows. A Rust
  resource's summary must name a model column, and two summaries of one kind on a column are refused, at start.
- Infolist entries are checked the same way in Go and Rust when the app starts: a setting on a kind of entry that
  doesn't draw it, such as a size on an icon, stops the app with a message.
- The user menu's profile is at `{path}/profile`. Links that start with `#/` still work through a redirect.

### Added

- `npx larakit upgrade` (LA-326) moves the Go module or Rust crate and `@larakit/*` to the CLI's version together,
  one version at a time, with codemods, a `--dry-run`, refreshed copies of the pages and plugins' ui (a copy you
  changed gets a `.new` beside it) and a rollback. `npx larakit help` and `npx larakit --version`.
- `npx larakit install` (LA-316) installs the 0.5 panel and its frontend. It asks three questions, each with a
  default (the panel's path, roles, the first admin), and then shows each step: Larakit added, Panel created,
  Frontend ready, Built, Database ready and Admin created. Migrations run without asking except with
  `APP_ENV=production`. A failing step rolls every change back; a database that can't be reached leaves the panel
  installed, and running the command again does only what is missing. New flags: `--admin-email`, `--admin-name`,
  `--admin-password` and `--dry-run`.
- All 24 parts of the layout (`brand`, the 22 parts from the menu to the toast, and `error`) can be the application's
  own React component (LA-306, LA-319): Go `Parts: map[string]string{...}`, Rust `.part(name, component)`, or
  `larakit({ parts })` in `app.tsx`. A column, field or section takes its own `.component(...)` and `.props(...)`.
  Every component gets Larakit's own as `Default`, and `@larakit/react` exports the type of each part's props.
- `npx larakit plugin add <module | crate | git URL | folder>` fetches a plugin with `go get` or `cargo add`, copies
  its `ui` folder, passes it to `larakit({ plugins })` and adds it to the panel. `npx larakit plugin update [id...]`
  updates plugins and copies their `ui` again, keeping copies changed by hand unless `--force`. `plugin new` makes a
  plugin like `plugins/stars`, and `plugin test` checks its `ui` folder.
- `npx larakit doctor` checks that `@larakit/*` are the version of the Go module or Rust crate, and that the panel's
  pages and the `larakit(...)` call are there. The panel's doctor checks plugins' ui copies.
- Errors inside the panel are a page of the panel, with the menu (`larakit/Error`, the `error` part); a 500 shows a
  toast, and an expired session is retried once (LA-313).
- A page, a widget and a resource's own pages can be drawn by the application's own React component. A page takes
  `Component`, `Load` and `Calls` (Rust `.component`, `.load`, `.calls`), and its component runs the calls with
  `run()`. `ComponentWidget` (Rust `component_widget`) makes a widget that the application draws. A resource's list,
  create, edit or view page takes `PageComponent("edit", ...)` (Rust `.page_component(...)`), and its component wraps
  Larakit's page, given as `Default`. `npx larakit make page` and `make widget` write the component too, and
  `make page <Name> --resource <resource> --type <page>` makes the component of a resource's page.
- An action's form can take files (LA-321).
- The starter dashboard shows the Larakit version: Go `larakit.Version()`, Rust `larakit::version()`.
- The documentation is rewritten for larakit.com, which shows every page once for Go and once for Rust, and has a
  Turkish edition in `docs/tr/`. Every Go and Rust example in it is a complete file that the tests compile, and
  `node docs/languages.mjs check` keeps the two editions apart.

### Changed

- `npx larakit make resource` and `make page` add the new resource or page to a Go `admin/admin.go`, as Rust did.
- The agent skills describe 0.5.
- Go data screens group rows, poll, and take part in the global search, and `Data[map[string]any]` shows JSON
  rows; Rust data screens have row and header actions, `icon_actions` and `text_buttons`.
- A Go relation manager gives the child's form the parent's key before it is read, and `larakit.ParentRecord[P](ctx)`
  returns the parent. Relation managers are drawn below a record's form in a dialog or a drawer too.
- Go `GetRole(ctx, name)`, Rust `get_role(name)`.
- Rust uploads take plain text files (`txt`, `json`, `csv`, `tsv`), as Go does.
- The `button` part gets the button's `color`, `variant`, `size`, `icon`, `iconOnly` and `data-lk`.
- `ResourceTable`, `RecordForm` and `InfolistView` take a resource page's own `screen`.
- `npx larakit roles install`, and `install --roles`, turn on the Roles screen too. `plugin add` takes a git
  repository URL with the plugin's folder after it.

## 0.4.5 (2026-12-05)

- A checkbox list whose choices have groups shows each group in its own box, with a box that ticks the whole group and
  how many of it are ticked. The Roles screen's permissions are grouped this way, by screen, page and widget.
- `ConfirmChanges()` (Rust: `.confirm_changes()`) on a checkbox list asks before an edit form saves a change to it, and
  lists what was added and taken away, by group. The Roles screen uses it: saving a role first shows the permissions it
  gets and loses, and how many people have it (`affects` in the role's answer).
- The roles field shows what someone can do and why: under the roles, every permission the ticked roles give, with the
  roles that give each, and whether the person is a super admin by id. Its `props` carry `grants`, `permissions` and
  `supers`.
- "See the panel as this role" on the Roles screen opens the panel as a role sees it, with a bar that ends the preview.
  Nothing can be saved during it, and it works only for a role the visitor fully has. The UI sends `X-Larakit-As`, and
  `/api/panel` answers with `preview`.
- The panel can have its own sign-in page (LA-260): Go `Auth: larakit.Auth[models.User]()`, Rust
  `.auth(larakit::auth::<User>())`. Guests who open the panel go to `{path}/login` instead of getting 403, and sign in
  with their email and password through the application's session guard. "Forgot your password?" emails a reset link,
  and "Profile" in the user menu changes the name, email and password. Each part can be moved or left out with
  `Path`/`.path`, `NoPasswordReset`/`.no_password_reset`, `NoProfile`/`.no_profile` and `Columns`/`.columns`. A
  signed-in user whom `Access` refuses gets 403 rather than the sign-in page again. Tries are limited to five a
  minute. `larakit install` now writes it for the `User` model of a new application, in place of `User` and
  `Logout`. Its texts are in all 64 languages, and `protocol/conformance/auth.json` keeps Go and Rust the same.
- `npx larakit make user` adds someone who signs in to a panel with its own sign-in page. It asks for the name, the
  email and the hidden password, or takes `--name`, `--email` and `--password`, and runs the panel's new
  `larakit:user` command (`go run . larakit:user`, `cargo run -- larakit:user`).
- `npx larakit doctor` and the panel's `larakit:doctor` command (LA-266) check `APP_KEY`, the database and the tables
  the panel needs, whether anyone can sign in, the mailer and the session cookie in production, and whether the panel
  limits what people may do. A problem exits with code 1.
- `larakit install` sets up the whole project: it resolves the Go or Cargo dependency, registers the panel, compiles
  the application and puts back what it wrote if the build fails. It then offers to run the pending migrations, which
  `--migrate` and `--no-migrate` answer ahead; `--scaffold-only` only writes the files. New panels get a welcome and a
  documentation widget, the roles question now defaults to no, and a Rust dependency on the unpublished 0.3.0 is
  repaired. See [Installation](docs/introduction/installation.md#troubleshooting).
- `larakit make page` registers a new Rust page in a standard `src/admin.rs` by itself; running it again registers a
  page that is there already.
- Searches ignore Turkish accents as well as case: "carsi" finds "çarşı", in a table, in global search, in Go and Rust.
- A multiple select's chips can be dragged into another order. A slider's value no longer changes the width of its
  track, and a slider in a grouped page form keeps its drag while the value changes.
- The panel's frame, such as the "Nothing here yet" card, is in the panel's language rather than English.

## 0.4.0 (2026-12-05)

- The server's own messages are in the visitor's language: validation errors, the Roles screen's messages, the
  default Delete action and its confirmation, and the built-in permission names. They come from the same language files,
  under keys that start with `server.` and `roles.`. Every text is now in all 64 languages, and a test keeps it so.
- The Roles screen no longer lets anyone make a role stronger than themselves: a permission the visitor doesn't have
  is left out when they save a role, and a role that has one can't be changed or deleted by them (403; a bulk delete
  skips it). Unknown permissions are refused. Its texts are translated, and Go and Rust now answer the same: roles by
  id, `permissions_count` and `users_count` columns, and `X-Larakit-Version` needed to save. Rust's `RolesScreen` gets
  `.slug(...)` and `.allow(...)`, as Go has.
- Security review (LA-248). `protocol/conformance/attacks.json` tries what someone might do to get more than they were
  given, in both languages. Fixed on the way:
  - A file is sent only through a record the visitor may see that has it, or to the visitor who uploaded it. The UI
    asks with `&record=`.
  - Keys that are no field of the form no longer reach the input struct.
  - A page's form keeps the rules of its fields (`AllowSee`, `AllowChange`). An action's form refuses them, as they
    would mean nothing there.
  - A `List` widget that opens a screen is shown only to visitors who may see that screen.
  - HTML, SVG, XML and JavaScript uploads need their exact kind in `Accept`; `image/*` no longer takes SVG.
  - The options of a remote select are only for those who fill in the form. A visitor who only looks gets the labels
    of what a record they see has, with `&record=`, which the UI sends.
  - Adding an option to a select also asks `AllowCreate`.
  - A table search is at most 100 characters, as the global search.
  - Screens can't be named `page` or `widget`.
  - Rust: the panel's page keeps its security policy at `/admin/` too.
- Rust: `.super_admins([...])` now adds to `.super_admin(...)` instead of replacing it, as `SuperAdmins` and `Super`
  do in Go.
- A roles field for a person's form: `RolesField("Roles")` in Go and `roles_field("Roles")` in Rust. It lists the
  roles as checkboxes and saves them with the record, with the rules of the Roles screen; nobody can change their own
  roles, also with an id that differs only by a space or letter case. See
  [Roles in a person's form](docs/users/roles.md#roles-in-a-persons-form).
- The HTML of a rich editor is now cleaned on the server too, before the input is validated, with the same tags the
  panel allows. Until now only the browser cleaned it, so a request sent around the panel could save a script. Go
  uses [bluemonday](https://github.com/microcosm-cc/bluemonday), Rust uses [ammonia](https://crates.io/crates/ammonia).
- Dependencies are checked for known vulnerabilities on every pull request and once a week: `govulncheck`,
  `cargo audit` and `npm audit`. [SECURITY.md](SECURITY.md) says what to report and what helps.

## 0.3.0 (2026-12-05)

- **Rich button system & ToggleButtons**: Added 12 semantic color tones (`gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal`, `cyan`), 5 style variants (`solid`, `soft`, `outline`, `ghost`, `link`), 4 sizes (`xs`, `sm`, `md`, `lg`), `IconOnly` buttons, and `ToggleButtons` with `Solid`/`Soft`/`Outline`, `FullWidth`, and `Choice.Icon` support.
- **shadcn-style theming & replaceable UI slots**: Added 33 CSS design tokens with `@layer` cascade, `npx larakit theme list|publish`, and 22 replaceable UI slots (`npx larakit ui list|publish`, including `tenantSwitcher`) using `<Slot part="...">` and `Default` wrapper props.
- **Form fields & layout groups**: Added `TagsInput`, `KeyValue`, `Repeater` (card and `Table()` modes), `Slider` (single and `Range()` dual-handle with marks), `CodeEditor`, `MarkdownEditor` (HTML-escaped preview), and `OneTimeCode`, plus `Callout`, `Wizard`, and `Step` layout containers, `RichEditor.MinHeight`/`MaxHeight`, and `Section`/`Tab` icons and badges.
- **Table power features & Data screens**: Added Table `Tabs` with live `tabCounts`, SQL + `<tfoot>` column `Summarize` (`Sum`, `Avg`, `Min`, `Max`, `Count`), inline editable columns (`EditableToggle`, `EditableSelect`, `EditableText`, `EditableNumber` via `PATCH /{resource}/{id}/cell`), row `Groups` / `DefaultGroup`, drag-and-drop `Reorderable`, UTF-8 BOM & formula-safe CSV `Exportable` / `Importable`, `DeferFilters` / `FiltersLayout` (`popover`, `above`, `modal`), column `Icon` / `IconAfter` / `IconColors`, and custom non-model `Data[Row]` (Go) / `DataResource` (Rust) screens.
- **Infolists, Relation Managers & modal upgrades**: Added standalone `Infolist` (`Text`, `Badge`, `Bool`, `Icon`, `Image`, `Color`, `KeyValue`, `Repeatable`, `Rich`, `Markdown`, `Code` entries + shared layout groups + `AllowSee`), scoped `HasMany` / `Relation` managers with parent isolation and child CRUD, and `SlideOver` / `ModalEyebrow` / `ModalDescription` / `ModalWidth` / `SubmitLabel` / `CancelLabel` action modal customization.
- **Multi-tenancy, RolesScreen, widgets & request-aware Rust closures**: Added `Panel.Tenancy` / `Panel::tenancy` with `X-Larakit-Tenant` validation (`403` guard), `CurrentTenant` / `larakit::tenant`, tenant-scoped roles, opt-in `Panel.RolesScreen()` / `Panel::roles_screen()`, `PieChart`, `AreaChart`, `AreaSeries`, widget `Empty`/`Filters`/`DeferFilters`/`Assistive`/`WidgetFilter`, and Rust `*_with_request` builders (`navigation_badge_with_request`, `load_with_request`, `form_with_request`, `*_with_request` widgets and actions).
- **Native topbar styling, TopbarActions & 22 Render Hooks**: Added styled native `Link` options (`Color`, `Variant`, `Size`, `Badge`, `BadgeColor`, `IconOnly`), native `TopbarActions` (`POST {p}/api/topbar/actions/{action}`), and 22 canonical render hooks supporting both zero-JS server items (`HookButton`, `HookAction`, `HookBadge`, `HookBanner`, `HookText`) and plugin components (`api.hook(name, Component)`).
- **CLI DX, AI Skills & Multilingual READMEs**: Added `npx larakit make resource|page|widget`, `npx larakit hooks list|publish`, `npx larakit skills list|install`, 10 bundled AI agent `SKILL.md` guides + `AGENTS.md`, English default README, and 6 translated READMEs (`tr`, `es`, `de`, `fr`, `ja`, `zh-CN`).

## 0.2.0 (2026-12-05)

- The panel speaks the 64 languages of Filament, from `am` to `zh_TW`. Pick one with `Locale` in Go and `.locale(...)`
  in Rust, or one for each visitor with `LocaleOf` and `.locale_by(...)`. Arabic, Central Kurdish, Persian, Hebrew
  and Urdu are shown right to left. See [Localization](docs/configuration/localization.md).
- Change the panel's texts as in Laravel: `npx larakit lang publish tr` copies `tr.json` into `lang/vendor/larakit/`,
  where you edit it, and `npx larakit lang list` lists the languages. A file can change a few texts or add a
  language of its own, with `"_dir": "rtl"` if it is written right to left. Texts can also come from code:
  `Translations` and `TranslationsOf` in Go, `.translations(...)` and `.translations_by(...)` in Rust, and files
  from `LangFS` in Go or `.lang_dir(...)` in Rust.
- A loading placeholder appears only when an answer takes longer than `LoadingDelay`, 150 ms by default, so fast
  pages don't flicker. Plugins can replace the `loading` and `empty` parts too.
- A rich editor: `RichEditor` in Go and `rich_editor` in Rust, with the buttons of its toolbar set by
  `.Toolbar(...)`. Its HTML is cleaned in the browser.
- A color picker: `TextInput(...).Color()` in Go and `.color()` in Rust.
- A page's form can be arranged with `Section`, `Tabs`, `Fieldset` and `Grid`, and `.Columns(...)` in Go or
  `.form_columns(...)` in Rust, as a resource's form can.
- The icons are [Lucide](https://lucide.dev) icons now, and the `ink` theme has clearer contrast, shadows and type.

## 0.1.0 (2026-12-05)

- Pages of a record, such as `#/posts/7/history`: `RecordPages(larakit.NewPage(...))` in Go and
  `.record_pages([Page::new(...)])` in Rust, with widgets and buttons that read the record with `larakit.Record[Post](ctx)`
  (Rust: `larakit::record::<Post>()?`). They are in the ⋮ menu of each row.
- A page of the panel can hold a form with a Save button, such as settings:
  `NewPage("settings", "Settings").Form(larakit.NewPageForm(load, save, fields...))` in Go and
  `Page::new("settings", "Settings").form([fields], load, save)` in Rust. Saving needs `page.{name}.save`.
- A number next to a screen in the menu: `NavigationBadge(func(ctx) (int, error))` in Go and
  `.navigation_badge(|| async { ... })` in Rust. It is read again on every new page and after every change.
- CI no longer runs on every push to main: only on version tags, pull requests, pushes whose message has `[ci]`, and
  by hand.
- A file that a record lets go of, because it was replaced, removed or the record was deleted, is deleted from the
  disk once the change is saved. `KeepFiles()` (Rust: `keep_files()`) keeps them.
- `npx larakit plugin test` works on a plugin inside an application: it finds the application's `go.mod` or
  `Cargo.toml` in a folder above and tests with it, instead of failing.
- `Money("EUR").Cents()` (Rust: `.money("EUR").cents()`) shows an amount kept in cents: `1999` is €19.99.
- Go: `Column(...)` now works on yes/no, empty and date filters too. Before, they kept comparing the filter's name.
- Custom pages without a plugin: `Pages` in Go and `.page(...)` in Rust add a page to the menu with a heading, a
  description, buttons (with a form if you like) and widgets. Its permissions are `page.{name}` and
  `page.{name}.action.{action}`. See [Custom pages](docs/configuration/custom-pages.md).
- Breaking: a plugin's page takes its function with `Load` (Rust: `.load(...)`):
  `NewPage("ratings", "Ratings").Load(load)` and `Page::new("ratings", "Ratings").load(load)`.
- Rust: `.query(|request, query| ...)` limits a screen's records for each visitor, as `Query` does in Go. Records
  left out don't count in totals and can't be opened by address.
- On PostgreSQL, search uses a `pg_trgm` index on the column, also when the text has Turkish letters, in Go and Rust
  alike. On a table of 300,000 rows, a search went from 70 ms to 2 ms.

## 0.1.0-beta.2 (2026-12-04)

- The Go package moved to `github.com/larakitdev/larakit-go`. Change the import path and run `go mod tidy`; the old
  path is marked as moved.
- [larakit-go](https://github.com/larakitdev/larakit-go) and [larakit-rust](https://github.com/larakitdev/larakit-rust)
  are read-only copies of the `go` and `rust` folders, so each language has a repository of its own.

## 0.1.0-beta.1 (2026-12-04)

The first beta, for Laravel Go (go.laravel.com v0.2) and Laravel Rust (laravel-rust 0.2).

- One React UI and one JSON protocol for Go and Rust, checked by shared tests on SQLite, PostgreSQL and MySQL.
- Tables: search, sorting, filters, columns that can be hidden, bulk actions, pages of records.
- Forms: text, select with search and many-to-many, checkbox, toggle, radio, dates, file and image uploads, sections, tabs,
  conditions, and "save and create another". Closing a changed form asks first.
- Forms in a dialog, in a drawer, or on pages of their own: `#/orders/new`, `#/orders/7`, `#/orders/7/edit`.
- View pages, delete for one record or many, actions with a form of their own, and actions above the table.
- A visitor whose session ended gets a link to sign in again; what they typed stays in the form.
- Security headers: Content Security Policy, `nosniff`, `Referrer-Policy` and `X-Frame-Options`, and `no-store` for the API.
- Editing safely: two people changing one record don't overwrite each other.
- Dashboard: stats, bar and line charts, lists, a date filter.
- Themes, layouts, dark mode, custom CSS and icons.
- Plugins: columns, fields, widgets, pages, themes and routes, tested with `larakit plugin test`.
- Permissions: view rules for screens and records, `Can` by name, and roles kept in the database. Roles have no screen yet.
- A demo shop in its own repository, [larakitdev/demo](https://github.com/larakitdev/demo).
- Clicking a row opens the record; a row's actions are in a menu; view pages show values as text, with breadcrumbs.
- A calendar for date and date-time fields and filters, instead of the browser's own; a drop zone for files.
- On a phone, tables show each record as a card. Dates of this year leave the year out.
- `Labels` (Go) and `labels` (Rust) set a badge's text; a badge of a field with options shows their labels.
- Buttons as you want them: `.Color`, `.IconOnly`, `.InMenu` and `.Outside` for actions, and `ViewButton` and `EditButton`
  for a row's View and Edit (Rust: `.color`, `.icon_only`, `.in_menu`, `.outside`, `.view_button`, `.edit_button`).
- Global search: a box at the top, with ⌘K, finds records of screens marked `GloballySearchable()` (Rust: `.globally_searchable()`).
- Menu groups that fold away: `Layout{Groups: "collapsible"}` (Rust: `groups: "collapsible"`).
- More dashboard widgets: `ColumnChart` and `ColumnSeries` for upright bars, and `DoughnutChart` (Rust: `column_chart`,
  `column_series`, `doughnut_chart`). Stats take `Icon`, `Color`, `Chart` for a small line, and `Href`.
- Widgets link onward: a bar or slice with `Href`, a list's rows with `.Screen("orders")`, and `.Link("View all", "orders")`
  at a widget's corner (Rust: `.href`, `.screen`, `.link`).
- An address can open a table searched, sorted and filtered: `#/orders?filter.status=cancelled&sort=-total`.
- "Show as table" under a chart is easier to read: aligned numbers, row lines, and a share column for doughnuts.
- In a dialog or a drawer too, `#/orders/7` opens the record.
- A user menu with "Log out": `Logout: auth.Logout` in Go, `.logout::<User>()` in Rust. `larakit install` sets it up.
- `larakit install`, `larakit roles install` and `larakit roles remove`.

Known limits: roles have no screen yet; searching and sorting by a related column read every row; replaced and deleted files stay
on the disk.
