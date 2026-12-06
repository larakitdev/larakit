---
name: larakit-actions-and-modals
description: Complete guide to Larakit actions and modals in Go and Rust — Row, Bulk, Header, Page, Topbar, and Hook actions; Confirm, Danger, Ask forms, SlideOver drawers, ModalWidth/Eyebrow/Description/Labels, Authorize callbacks, and exact permission string conventions.
---

# Larakit Actions & Modals

## 1. Action Scopes (Where Actions Live)

| Scope | Go Constructor & Attach | Rust Constructor & Attach | Target |
|---|---|---|---|
| **Row action** | `action.New[M](...)` / `larakit.Ask[M, In](...)` -> `Resource.Actions(...)` | `Action::new(...)` / `Action::ask(...)` -> `Resource::actions([...])` | One record `M` |
| **Bulk action** | `action.NewBulk[M](...)` -> `Resource.BulkActions(...)` | `Bulk::new(...)` / `Bulk::new_with_request(...)` -> `Resource::bulk_actions([...])` | Selected records (up to 500 named or 5000 filtered `"all"`) |
| **Resource header** | `larakit.HeaderAction(...)` / `larakit.HeaderAsk(...)` -> `Resource.HeaderActions(...)` | `Action::new(..., \|_: ()\| ...)` / `Action::ask(...)` -> `Resource::header_actions([...])` | `None` / `()` |
| **Page header** | `larakit.HeaderAction(...)` / `larakit.HeaderAsk(...)` -> `Page.Actions(...)` | `Action::new(..., \|_: ()\| ...)` / `Action::ask(...)` -> `Page::actions([...])` | `None` / `()` |
| **Topbar action** | `larakit.HeaderAction(...)` / `larakit.HeaderAsk(...)` -> `Panel.TopbarAction(...)` | `Action::new(..., \|_: ()\| ...)` / `Action::ask(...)` -> `Panel::topbar_action(...)` | `None` / `()` |
| **Render hook action** | `larakit.HookAction(HeaderAction/HeaderAsk)` -> `Panel.RenderHook(slot, ...)` | `HookItem::action(Action::new/ask)` -> `Panel::render_hook(slot, ...)` | `None` / `()` |

---

## 2. Modal Customization, Confirmation & `Ask` Forms

Every `Action` and `Bulk` supports rich modal & button customization:

### Modal & Placement Modifiers
- `.Confirm("Are you sure?")` / `.confirm("Are you sure?")` — opens a confirmation modal before executing.
- `.Danger()` / `.danger()` — marks destructive styling.
- `.SlideOver()` / `.slide_over()` — opens the confirm or `Ask` modal as a right-hand slide-over drawer.
- `.ModalEyebrow("Workflow")` / `.modal_eyebrow("Workflow")` — small uppercase label above modal title.
- `.ModalDescription("This notifies subscribers.")` / `.modal_description(...)` — explanatory copy below modal title.
- `.ModalWidth("lg")` / `.modal_width("lg")` — one of `sm`, `md`, `lg`, `xl`, `2xl`, `full`.
- `.ModalSubmitLabel("Publish now")` / `.modal_submit_label(...)` — overrides submit button text.
- `.ModalCancelLabel("Keep draft")` / `.modal_cancel_label(...)` — overrides cancel button text.
- **Row placement:** `.InMenu()` / `.in_menu()` (force into `⋮` menu) or `.Outside()` / `.outside()` (force inline row button).
- **Authorization:** `.Authorize(fn)` / `.authorize(fn)` — checked per record (and for bulk, skipped records are excluded; returns 403 if none allowed).

### Go Example (`Ask` + `SlideOver` + `Bulk`)
```go
posts.
	Actions(
		larakit.Ask("reject", "Reject",
			func(ctx context.Context, p *models.Post, in RejectInput) (string, error) {
				p.Status = "rejected"
				p.Reason = in.Reason
				return "Post rejected.", model.Save(ctx, p)
			},
			larakit.Textarea("reason", "Reason").Required().Rows(4),
		).
			Icon("x").
			Color("rose").
			Outline().
			SlideOver().
			ModalEyebrow("Moderation").
			ModalDescription("Explain why this post is being returned.").
			ModalWidth("lg").
			ModalSubmitLabel("Reject post").
			ModalCancelLabel("Cancel").
			Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "pending" }).
			Outside(),
	).
	BulkActions(
		action.NewBulk("archive", "Archive Selected",
			func(ctx context.Context, items []*models.Post) (string, error) {
				for _, p := range items {
					p.Status = "archived"
					if err := model.Save(ctx, p); err != nil {
						return "", err
					}
				}
				return fmt.Sprintf("%d archived.", len(items)), nil
			},
		).
			Confirm("Archive the selected posts?").
			Icon("archive").
			Color("warning").
			Soft(),
	)
```

### Rust Example (`Action::ask_with_request` + `Bulk::new`)
```rust
use larakit::action::{Action, Bulk};
use larakit::{nothing, textarea};

posts
    .actions([
        Action::ask_with_request(
            "reject",
            "Reject",
            [textarea("reason", "Reason", nothing).required().rows(4)],
            |_req, mut post: Post, input: RejectInput| async move {
                update!(post { status: "rejected".into(), reason: input.reason }).await?;
                Ok("Post rejected.".to_owned())
            },
        )
        .icon("x")
        .color("rose")
        .outline()
        .slide_over()
        .modal_eyebrow("Moderation")
        .modal_description("Explain why this post is being returned.")
        .modal_width("lg")
        .modal_submit_label("Reject post")
        .modal_cancel_label("Cancel")
        .authorize(|_req, post: &Post| post.status == "pending")
        .outside(),
    ])
    .bulk_actions([
        Bulk::new("archive", "Archive Selected", |items: Vec<Post>| async move {
            let count = items.len();
            for mut post in items {
                update!(post { status: "archived".into() }).await?;
            }
            Ok(format!("{count} archived."))
        })
        .confirm("Archive the selected posts?")
        .icon("archive")
        .color("warning")
        .soft(),
    ])
```

### `Ask` Form Restrictions
Action forms (`Ask` / `HeaderAsk` / `Action::ask`) validate input via your `In` struct rules and support regular fields + repeater subfields, but **cannot** contain `HiddenField`, remote selects (`SelectFrom` / `SelectMany` / `SelectSearch`), or `Creating` fields (`Panel.Check()` rejects them). A `FileUpload` / `file_upload` inside a repeater is refused too.

### Files in `Ask` forms
`FileUpload(k, l)` (Go) / `file_upload(k, l, nothing)` (Rust) works at the top of an action form, with the same options (`Image`, `Accept`, `MaxSize`, `Directory`, `Disk`, `Multiple`, `MaxItems`). The UI uploads each file to the action's own address + `/uploads/{field}` (e.g. `{p}/api/orders/7/actions/attach/uploads/file`; also header, record-page, page, topbar, render-hook and relation-manager actions) and reads it back at `/files/{field}?path=`. The handler's `In` gets the stored path as a `string` (`String`), or `[]string` (`Vec<String>`) with `Multiple`. Default directory: `actions/{name}`.

Security (same checks as running the action, 403/404): visibility, record in the current tenant, permission `{screen}.action.{name}`, `Authorize`, role preview refuses. At run time a file field's value must be a path this session uploaded for that field at that exact action address (session key `larakit.actionUploads`, last 50); anything else → 422 `Upload the file again.`. A form with a file field must be JSON (415 otherwise). Unused files stay on disk; the handler moves/deletes what it keeps.

### Your own button component
An action's button can be drawn by the app's React component (in `resources/js/larakit/components/`): Go `.Component("posts/PublishButton").Props(map[string]any{"pulse": true}).PartKey("publish")`, Rust `.component("posts/PublishButton").props(json!({"pulse": true})).part_key("publish")`. The component gets `ActionButtonProps` from `@larakit/react` with the props as `data`. To change every button or dialog of the panel, replace the `button` or `modal` layout part instead (see `larakit-hooks-and-overrides`). What runs and who may run it stays on the server.

### Delete
Deleting is built in: Go `Deletable()` (deletes with `model.Delete` and removes many-to-many links in the same transaction), Rust `.deletable(Post::delete)` or your own function (runs in a transaction). Rows get a Delete button and the table a bulk Delete, both confirmed ("This can't be undone."), danger, `trash` icon, permission `{screen}.action.delete`; uploaded files of the record go too. `AllowDelete` / `.allow_delete(...)` decides per record (others have no button, bulk skips them). A row or bulk action of your own named `delete` replaces Larakit's.

### Calls of a page's component
A custom page drawn by a component (`Page.Component` / `.component(...)`) runs server code with `run(name, payload)`, not a button: Go `larakit.Call("rename", "Rename", func(ctx context.Context, in Rename) (string, error) {...})` on `Page.Calls(...)`, Rust `Action::call("rename", "Rename", |input: Rename| async move {...})` on `Page::calls([...])`. The payload is validated by the rules of `In`; the message is shown. See `larakit-dashboards-and-widgets`.

---

## 3. Exact Permission String Conventions

`Panel.Permissions()` / `Panel::permissions()` automatically registers every action permission:

| Action Location | Permission String |
|---|---|
| Resource row action | `{screen}.action.{name}` |
| Resource header action | `{screen}.action.{name}` (must not share a name with a row action) |
| Resource bulk action | `{screen}.bulk.{name}` (or `{screen}.action.{name}` if a single action shares the same `{name}`, e.g., `delete`) |
| Standalone page action | `page.{page}.action.{name}` |
| Resource record page action | `{screen}.page.{page}.action.{name}` |
| Topbar action | `topbar.action.{name}` |
| Render hook action | `hook.action.{name}` |
