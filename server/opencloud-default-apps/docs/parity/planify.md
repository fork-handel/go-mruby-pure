# planify → app/(tasks)

Source: https://github.com/alainm23/planify, cloned at ~/src/planify.
Prior art: the fractal conversion in ~/usb/async-matrix.orig/examples/web-client.
Modal-route pattern: ~/usb/ratalada/examples/todo-mvc.

## Scope

No syncing. Planify's multi-source model (local + Todoist + Nextcloud + CalDAV + Deck) is out;
the backend will be the async-vikunja gem. So these are deliberately absent, not missed:

- /sync, and every per-project Refresh
- preferences/accounts and its Todoist / Nextcloud / CalDAV / source pages
- projects/[projectId]/calendar-sync and preferences/calendar-events (both Evolution Data Server,
  `#if WITH_EVOLUTION` upstream, no server-side analogue)
- the .ics export on a task (CalDAV only)

Today's and Scheduled's event sections come from the same Evolution registry and go with it; their
widget trees still record EventsList/EventRow so the drop is visible rather than silent.

Dead upstream, so dropped rather than ported:

- `migrate_group` / MigrateFromPlanner — never appended to its container
- `Widgets.SectionsOrderPopover` — referenced only by meson.build. It was the only place
  per-section visibility switches existed, so that feature goes with it.
- `Layouts.ProjectContainerRow` — no callers in src/
- `FilterPaneRow`'s overdue `indicator_revealer` — constructed and revealed but never parented,
  so invisible in list mode. Rendered only in FilterPaneChild, which is where the tree records it.

## Route tree

86 routes under `app/(tasks)`, scaffolded first and filled top to bottom. Each file names its URL,
its title, and the Planify sources it is ported from.

`[modal]` — an `Adw.Dialog`, `Adw.PreferencesDialog` or `Adw.AlertDialog` upstream, so it renders as
a dialog over a background page: `render_modal(background:, background_props:, component:, props:,
url:)`, the TSX is the dialog's contents only (`DialogHeader`/`DialogTitle`/`DialogFooter`), the
`<Dialog>`/`<DialogContent>` wrapper comes from the layout's `ModalHost`, and `url:` is where
closing navigates back to.

`[api]` — answers with bytes. No `__END__`, no TSX.

`[action]` — a mutation with no page of its own: `post`/`patch`/`delete` and a redirect, no
`__END__`, no TSX. Planify reaches these from a button handler, which needs no route in GTK, so
they have no view to port — the comment records the affordance and the write path instead.

A field update on an existing resource is a verb on that resource's own route file rather than a
new one: `patch` on `items/[itemId].rb` carries pin, priority, status, note-type and complete;
`patch`/`delete` on `labels/[labelId].rb`, `projects/[projectId].rb`, `sections/[sectionId].rb`.
Only reorder, duplicate, unarchive, bulk and the collection creates get files of their own.

`items/[itemId]` is a page. Upstream it is a sidebar co-existing with the list; here it is its own
route, and a sidebar presentation is the layout's business, not the route's.

The per-view chrome — `Layouts.HeaderBar`, `Widgets.MagicButton`, `Widgets.MultiSelectToolbar` —
is NOT shell. Each content view wraps its own body in
`ToolbarView(headerbar, multiselect, Overlay(body, magic))`. It belongs in the layout as slots, so
the ~11 filter/project routes fill slots rather than each rebuilding the wrapper.

List state that a GTK widget holds in memory has to travel in the URL here: pagination
(filters, backups, completed subtasks, change history by week), show-completed, and
`labels-show-active-only`. Sort and filter are the exception on the three project views:
a Vikunja ProjectView stores `sort_by`, `order_by` and `filter` itself, so changing the sort there
is a PATCH to the view, not a URL change.

## Widget trees

Every route file carries the Planify widget tree it is rebuilding, as a comment between the
`# Planify:` line and the route code. Component names only — properties, bindings, styles and
handlers are dropped. It is the STRUCTURE to rebuild, not a prescription: an `Adw.ActionRow` is a
GTK list row, and what it becomes in shadcn/reui is the next decision, not one the comment records.

`Adw.*` is libadwaita, which is where the patterns live (`PreferencesPage` -> `PreferencesGroup`
-> `ActionRow` is GNOME's settings idiom). `Gtk.*` is plain GTK. A bare `<Name>` with no prefix is
one of Planify's own widgets, and gets its own tree below if this view is where it is built.

Planify has no Blueprint files: the trees are read out of the Vala `construct` bodies
(`new Gtk.Box (...)`, `.append`, `child =`, `set_child`, `add_top_bar`, factory `setup`/`bind`).

Two upstream oddities the trees record as-built rather than as-written: `ItemBoard`'s
`deadline_revealer` is appended to `footer_box` and then re-appended to `handle_grid`, so it ends
up a sibling of the footer; and `Layouts.ItemBase` is abstract and builds no widgets at all, so
`ItemRow` and `ItemBoard` share a contract, not markup.

## Not yet ported

`section.collapsed`, `expand_all`/`collapse_all` and sidebar/project/label/task order all persist
through the store, so they are server state rather than view state and go through `[action]`
routes. The Todoist OAuth callback is gone with syncing, but note for whatever replaces it that
Planify generates an OAuth `state` and never verifies it — do not port that.

## UI: ReUI

Components come from ReUI (`@reui`, `base-vega` style on `@base-ui/react`), configured as a shadcn
registry in components.json with the key in `.env` (gitignored). The Pro licence is live, so all
1264 components and 654 blocks are installable, not just the 27 free components.

`npx shadcn@latest add @reui/<name>` — the registry resolves `@reui/*` names; plain names
(`button`, `card`) come from shadcn itself.

The ReUI MCP is registered in `.mcp.json` against https://mcp.reui.io with the licence key as the
Bearer token. Prefer its tools over guessing a prop: `search`, then `get_component` for the real
API, `get_examples` for composition, `get_install_command`, then `validate_usage` and
`get_audit_checklist`. The server's own brief says call `get_agent_skill` before writing UI, and
says to reuse ReUI as shipped rather than restyling or retiming it.

Already vendored: 50 shadcn `ui` primitives, 17 `reui` components (gantt, kanban, data-grid,
event-calendar, tree, timeline, stepper, cascader, autocomplete, number-field, rating, ...) and 8
blocks.

Where the heavy ones land:

- Kanban -> projects/[projectId]/board. Planify's board columns ARE sections and its cards are
  ItemBoard, which is exactly kanban's `Record<columnId, T[]>`. Persist in `onValueCommit`, which
  fires once per drop and carries `previousValue` for rollback; `onValueChange` fires mid-drag and
  must not write. `@reui/c-kanban-6` is that exact pattern with optimistic update and Sonner
  rollback, so it is the reference for every `[action]` route here. Drag listeners live on
  KanbanItemHandle/KanbanColumnHandle, and the column handle hides until hover — so a section's
  name, count and menu stay outside it.
- Gantt -> projects/[projectId]/gantt, an addition rather than a port. See that file.
- Sheet blocks -> items/[itemId], which upstream is a pane co-existing with the list.
- Data Grid -> the filter views, whose sort/filter/pagination is the list-state the URL has to
  carry anyway.
- Tree -> the sidebar's project hierarchy (Planify nests subprojects).
- Timeline -> items/[itemId]/history. Stats -> report. Settings -> preferences.
- Empty -> the four distinct StatusPage copy variants in Views.Filter.
- Sortable -> the four reorder `[action]` routes. Color Picker -> ColorPickerRow. Emoji Picker ->
  the project dialog's Gtk.EmojiChooser. Number Field -> the backup retention SpinRow.

## Component choices

Picked against the live registry (llms-full.txt + MCP `list_components`), not from memory. Install
`@reui/<name>` for the 27 ReUI primitives, bare names for stock shadcn.

Needed and NOT yet vendored — install before building:
`@reui/color-picker` `@reui/emoji-picker` `@reui/filters` `@reui/sortable` `@reui/date-selector`
`@reui/time-picker` `@reui/icon-tile`, plus stock shadcn `slider`. (The other four primitives — phone-input, signature-pad,
scrollspy, file-type — this app has no use for.)

### Shared widgets — BINDING

A widget below resolves to the same component in every route that uses it. Do not re-pick.

| Planify | component |
| --- | --- |
| Layouts.Sidebar, the nested split views | shadcn `sidebar` + `resizable`; block app-shell-18 (a to-do shell: task lists, count badges, colour tags) |
| per-view chrome: ToolbarView(headerbar, multiselect, Overlay(body, magic)) | layout slots; block app-shell-14 (List/Kanban/Calendar tab track + Sort/View/Filter toolbar) |
| Layouts.HeaderBar | `breadcrumb` + `button-group` + `input-group` for search |
| Widgets.MagicButton | `button`, floating in the overlay slot |
| Widgets.MultiSelectToolbar | `button-group` + `badge` for the count |
| Layouts.ItemRow (task row, list) | `@reui/data-grid` row — block data-grid-grouping-1 — with `checkbox`, `badge`, `avatar` |
| Layouts.ItemBoard (task card, board) | `@reui/kanban` card with `card`, `badge`, `progress` |
| Layouts.SectionRow | data-grid group row (`collapsible` header) |
| Layouts.SectionBoard | `@reui/kanban` column |
| Layouts.ProjectRow + the sidebar hierarchy | `@reui/tree` + `@reui/sortable` |
| Objects.Label chips, ItemLabels, LabelsSummary | `badge` |
| Widgets.ColorPickerRow | `@reui/color-picker` |
| the project dialog's Gtk.EmojiChooser | `@reui/emoji-picker` |
| core/Widgets.LoadingButton | `button` + `spinner` |
| Adw.PreferencesGroup -> ActionRow/SwitchRow/ComboRow/SpinRow | `@reui/frame` + `item` + `field`, with `switch` / `select` / `@reui/number-field` — block settings-3 |
| Adw.StatusPage | `empty` |
| the view-option / sort / filter popovers | `@reui/filters` + `popover` + `toggle-group` |
| ContextMenu.MenuItem | `dropdown-menu`, or `context-menu` on right-click |
| Adw.AlertDialog | `alert-dialog` |
| Adw.Dialog (a `[modal]` route) | `dialog`, contents only, wrapper from the layout's ModalHost |
| Layouts.ItemSidebarView | `sheet` — block sheet-9, whose fields edit in place via Select/Combobox/Calendar/Switch, which is what this pane does |
| Adw.Toast | `sonner` |
| drag reorder (the four `[action]` routes) | `@reui/sortable`; block data-grid-drag-drop-1 rewrites a rank column on drop |
| "Load more" / page_index | `@reui/data-grid` pagination, else `pagination` |
| DateTimePicker, Calendar, DeadlineButton | `@reui/date-selector` + `@reui/time-picker` + `calendar` |
| ReminderPicker | the same, plus `@reui/number-field` for the RELATIVE mm_offset |
| StatusButton, PriorityButton | `dropdown-menu` + `badge` |
| Widgets.Attachments / AttachmentRow | `attachment` + `item` |
| Widgets.CircularProgressBar | `progress` |
| core/Widgets.IconColorProject (the project glyph: progress ring, emoji, or inbox icon) | `progress` + `avatar`; its three `Gtk.Stack` pages are one component picking a mode |
| EditableTextView / MarkdownEditor | `textarea`, or the Rich Text Editor blocks |

### Per-surface block picks

- labels, labels/new, labels/[labelId]/edit, labels/order -> **data-grid-editing-1**, which is
  already "manage project labels in a sortable list: inline add and edit form with hex colour
  picker Popover, drag-to-reorder". Closest single match in the catalog.
- projects/[projectId]/board -> kanban-board-5 (vendored) or kanban-board-1
- projects/[projectId]/gantt -> gantt-1 (vendored)
- projects/[projectId]/list -> data-grid-grouping-1
- the filter views (inbox, today, completed, ...) -> data-grid-filtering-1 / -2 for the filter bar
  and counted status tabs
- items/[itemId] -> sheet-9 | items/new -> dialog-12 | projects/new -> sheet-1, else dialog-9 / -13
- scheduled -> schedule-1 / schedule-8 (month calendar with per-day dots beside a day agenda)
- pickers/date -> schedule-10, which already has the Today / Tomorrow / Next week quick rows
  Planify's DatePicker shows
- items/[itemId]/history -> timeline-8 / timeline-9
- report -> stats-9 (task-done progress, range select, 3-column split) + stats-1 for the KPI cards;
  `chart` for the HeatMap
- preferences -> settings-7 (tab rail shell), settings-3 (stacked control rows), settings-9
  (collapsible groups)
- preferences/backup/[backupId]/restore -> wizard-1 (Stepper gating locked steps)

### Installing a block

Every Pro block ships seeded demo state and page chrome. CLAUDE.md forbids demo data, so installing
one is always a strip-and-wire job: drop its sample constant (e.g. data-grid-editing-1's
`LABEL_RECORDS`, which seeds `useState` so add/rename/delete/reorder never reach a server), drop the
`page.tsx` wrapper (an sr-only `h1` and a centered `min-h-svh` main), and point its mutations at the
`[action]` routes. Read a block's `agentNotes` before adapting it; they say what is faked.

A block's catalog category is not its dependency list: data-grid-editing-1 sits under "Data Grid"
but does not use `@reui/data-grid` at all. Take `registryDependencies` from `get_block`, whose
argument is `name` (not `item`, which is what `get_install_command` takes).

A vendored block is not a wired block: `blocks/kanban-board-5` drives `onValueChange` into local
state and never calls `onValueCommit`, so it is a layout reference only. `@reui/c-kanban-6` is the
example that actually persists, with optimistic update and Sonner rollback. `blocks/gantt-1`
likewise uses `onEventsChange` as a state sink beside `onEventUpdate`/`canDropEvent`, and composes
`GanttView` and the sub-modules directly rather than one `<Gantt>`.

Two names checked against the registry rather than the catalog: `@reui/frame` IS already vendored
(`frontend/components/reui/frame.tsx`), and `@reui/use-file-upload` resolves (HTTP 200) even though
it appears nowhere in llms-full.txt — it is the hook behind the attachment tray. `@reui/attachment`
does NOT exist (404); `attachment` is stock shadcn and is already vendored. So the catalog is not
exhaustive: resolve an uncertain name against `https://reui.io/r/base-vega/<name>.json`, not by
grepping llms-full.txt.

### Install list

Computed from what the 88 route files actually name, not from a wishlist. 19 ReUI primitives, 42
shadcn components and 27 Pro blocks are referenced across the tree.

    npx shadcn@latest add @reui/color-picker @reui/date-selector @reui/emoji-picker \
      @reui/filters @reui/icon-tile @reui/sortable @reui/time-picker @reui/use-file-upload
    npx shadcn@latest add slider
    # blocks, each a strip-and-wire job (see "Installing a block")
    npx shadcn@latest add @reui/app-shell-14 @reui/app-shell-18 @reui/data-grid-drag-drop-1 \
      @reui/data-grid-editing-1 @reui/data-grid-filtering-1 @reui/data-grid-filtering-2 \
      @reui/data-grid-grouping-1 @reui/dialog-9 @reui/dialog-12 @reui/empty-state-5 \
      @reui/empty-state-11 @reui/form-6 @reui/list-9 @reui/schedule-1 @reui/schedule-10 \
      @reui/settings-3 @reui/settings-7 @reui/settings-8 @reui/settings-9 @reui/sheet-3 \
      @reui/sheet-9 @reui/stats-1 @reui/stats-9 @reui/wizard-1

Already vendored and needing nothing: the other 11 referenced primitives, 40 of the 42 shadcn
components, and blocks gantt-1, kanban-board-5, timeline-9.

One name to resolve when it is reached: several files list `alert` under shadcn (for Planify's
`Adw.Banner`). There is no `alert` in `frontend/components/ui/`, but `@reui/alert` is vendored at
`frontend/components/reui/alert.tsx` — use that rather than installing a second one.

Two surfaces have no block in the catalog and are built from primitives: the command palette for
search.rb (only `c-command-*` examples exist) and the about dialog. The report's HeatMap has no chart component either — recharts has no heatmap
mark — so it is a plain CSS grid with `tooltip`, not a `chart`.

### Installing: three gotchas

Done — the 8 primitives, `slider`, `@reui/use-file-upload` and all 24 blocks are in. If you install
more:

1. **Run it inside the devshell.** shadcn shells out to `pnpm add`, so pnpm has to be on PATH or it
   dies with `spawn pnpm ENOENT`. The devshell now provides node and pnpm (flake.nix uses
   `mkRubyViteShell` from the `mine` input), so `nix develop` — or direnv — is enough.
2. **`-y` does not cover overwrite prompts.** It skips the confirmation but still asks per existing
   file and then blocks forever on a non-interactive run. Pass `--overwrite` (and `--dry-run` first,
   which lists exactly what it would overwrite).
3. **`@reui/*` items ignore the `@/*` alias.** They carry literal `components/...` and `hooks/...`
   targets, so they land in a NEW top-level `./components` and `./hooks` while stock shadcn items
   correctly follow the alias into `frontend/`. After any install, merge `./components` into
   `frontend/components`, `./hooks` into `frontend/hooks`, and delete the strays.

That merge overwrote eight vendored ReUI primitives with newer releases, which was necessary rather
than incidental: `@reui/data-grid` jumped a major version (data-grid.tsx 20KB -> 52KB,
data-grid-table.tsx 72KB -> 113KB) and the grouping/filtering/editing blocks are built against the
new API, so the old copy would have broken them. `cascader`, `frame`, `rating`, `stepper`, `badge`,
`icon-stack` and `sortable` were refreshed the same way. Nothing imported any of them yet, so the
upgrade cost nothing.

Six dependencies came along: `react-hook-form`, `@hookform/resolvers`, `zod`, `react-day-picker`,
`sonner`, and `next-themes` — the last is Next-oriented and nothing here uses it. The `"use client"`
directives the refresh added to 6 `ui/` files are inert under Vite.

## Vikunja: the backend decides the data model

Read from the gem at ~/usb/async-vikunja (lib/async/vikunja/{tasks,views,buckets,projects}.rb),
which is the source of truth, not Planify's SQLite schema. Vikunja ships Gantt and Kanban views of
its own, so the port is Planify's UI over Vikunja's model — every field the heavy views need exists:

| need | Vikunja |
| --- | --- |
| a gantt bar | `start_date` + `end_date`, both distinct from `due_date` |
| progress | `percent_done`, stored and writable |
| dependencies, critical path | task relations: `add_relation(payload)`, `remove_relation(kind, other)`, `relation_kind` |
| row / card order | `position`, committed through `task.reposition(payload)` (PUT) |
| kanban columns | `Bucket` — `title`, `limit`, `position`, `count`, `project_view_id` |
| kanban drop | `view.move_task(bucket, payload)` (PUT buckets/:bucket/tasks) |
| whole board in one call | `view.buckets_with_tasks` |
| repeating tasks | `repeat_after`, `repeat_mode` |

Two structural consequences for the route tree as it stands:

**A view is a server entity.** `ProjectView` has an `id`, a `view_kind` (list, gantt, table,
kanban), a `position`, a `title` and its own stored `filter` / `s` / `sort_by` / `order_by`, reached
by `project.project_views` / `project.view(id)` / `project.create_view`. The routes need no view id
in the URL: `projects/[projectId]/list` looks up the view whose `view_kind` is "list", `/board` the
kanban one, `/gantt` the gantt one. Because the view stores its own sort and filter, changing them
is a PATCH to the view rather than a query param. A kanban view additionally has
`bucket_configuration_mode`, `default_bucket_id`, `done_bucket_id` and `bucket_configuration`.

**A section is a bucket.** Planify's `Objects.Section` is a per-project task grouping: `SectionRow`
draws it as a collapsible header in the list view, `SectionBoard` draws the same object as a column
in the board view. That is exactly a Vikunja `Bucket` — title, position, limit, count — so the
mapping is 1:1 and the ten `sections/*` routes stand as written, against buckets.

The one wrinkle is where a bucket hangs: Vikunja attaches buckets to a *view* (`project_view_id`),
not to the project, and its own list view is flat. So the list view's section headers read the
kanban view's buckets rather than a grouping of their own, and `sections/[sectionId]` resolves
through that view. `view.move_task(bucket, payload)` is the commit for both the board drop and a
list-view move between headers.
