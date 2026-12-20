# gnome-contacts → app/(contacts)

Source: https://gitlab.gnome.org/GNOME/gnome-contacts, cloned at ~/usb/gnome-contacts.
Prior art: the fractal conversion in ~/usb/async-matrix.orig/examples/web-client, and
app/(tasks) (docs/parity/planify.md). Ruby GTK port for cross-checking: ~/usb/gnome-contacts-rb.

Deployed as `/_apps/contacts` — `APP=contacts` picks `app/(contacts)` in both server.rb and
vite.config.ts, so the route group name is the deployment name.

## Scope

Full parity with the GTK app's surfaces. Deliberately absent, not missed:

- `src/contacts-esd-setup.vala` / `AccountsList`'s GOA rows — Evolution Data Server and GNOME
  Online Accounts are desktop-local. The address-book list stays (preferences, setup, import
  target), but its entries come from the backend's collections, not from `e-source`.
- `src/contacts-shell-search-provider.vala` — a DBus interface to the GNOME shell. Its one job
  (match a query, return name + avatar) becomes `search+api.rb`.
- `src/cc-crop-area.c` — the crop widget itself is C; `crop.rb` carries the dialog around it and
  the crop is a client-side canvas + a rect posted with the avatar.
- CLI entry points (`--email`, `--individual`, `--search`, `app.show-contact`) are URLs here:
  `search?q=`, `contacts/[contactId]`.
- `src/io/contacts-io-parse-main.vala` — the out-of-process vCard parser subprocess. Parsing is
  in-process here; `import.rb` keeps the two-step (parse, then choose a book) it exists for.

## Backend — baikal, over CardDAV

Baikal (sabre/dav) on kubevirt-01: `machines/kubevirt-01/baikal.nix`, on Postgres rather than
SQLite, loopback on `127.0.0.1:9410`. A public `dav.kremlin.email` for real CardDAV clients waits
on DNS — naming it in the acme cert made every renewal of cloud.kremlin.email fail its order.

The app speaks pure vCard to it. `lib/carddav` is an `async-rest` client built to the
async-rest skill: `Client` derives a Basic-authenticated resource, `AddressBook` is a plain class
holding the connection and its identifier, and two wrappers carry the two response shapes —
`text/vcard` for a card, and a DAV multistatus for a collection. There is no API in between and
nothing of ours in the database: baikal's tables are baikal's.

`Cards.report` issues one `addressbook-query` REPORT asking for `address-data`, so listing N
contacts is one request and every card arrives with the etag the multistatus carried. A card's
accessors are gnome-contacts' chunks over what the `vcard` gem decoded: `full_name`,
`structured_name`, `email_addresses`, `phone_numbers`, `postal_addresses`, `roles`, `urls`,
`birthday`, `note`, `nicknames`, `categories`, `favorite?`, `avatar`. Writes are a PUT of the
card with `if-match` from its etag.

`favorite?` is `CATEGORIES:Favorites`, the category EDS uses, so a favourite set here is a
favourite in GNOME Contacts. A property neither the app nor the gem models is not lost: the
`vcard` gem keeps the line and writes it back.

Established against the running server, which is how the skill's rule 11 says conformance is
established: PROPFIND lists the address books, a create PUTs and reads back, one REPORT returns
the card with every accessor right, a fetch by name preserves an `X-` property another client
wrote, an update preserves it again, a missing card raises `ResponseError` carrying 404, and a
delete leaves the collection empty.

Three things this costs, all recorded rather than assumed:

- **A card has two identifiers.** Its href is not its vCard UID — sabre assigns a UID to a card
  PUT without one, and the two then disagree for ever. `AddressBook#create` gives a card with no
  UID the one its href will use, and `Card` exposes `href`, `name` and `uid` separately.
- **Baikal authenticates DAV against its own `users` table**, with no LDAP or OIDC backend, so
  every user needs a row there carrying `md5(user:realm:password)`. `dav_auth_type` is `Basic`
  rather than baikal's default `Digest`, because a digest challenge has to be answered per
  request. How those rows and passwords get provisioned for an OIDC user is **open**.
- `Vcard::Attachment::Uri#to_s` opens what it points at, so `Card#urls` reads `.uri`.

Still unplaced, because nothing stores them: the sort key and the primary address book (two
GSettings upstream), and linked contacts plus refused link suggestions (folks keeps those in a
local database of its own; CardDAV has no concept of either).

## Route tree

38 routes under `app/(contacts)`, scaffolded first and filled top to bottom. Each file names its
URL, its title, and the gnome-contacts sources it is ported from.

`[modal]` — an `Adw.Dialog`, `Adw.PreferencesDialog` or `Adw.AlertDialog` upstream, so it renders
as a dialog over a background page: `render_modal(background:, background_props:, component:,
props:, url:)`, the TSX is the dialog's contents only, the `<Dialog>`/`<DialogContent>` wrapper
comes from the layout's `ModalHost`, and `url:` is where closing navigates back to.

`[api]` — answers with bytes (vCard, PNG, avatar). No `__END__`, no TSX.

`[action]` — a mutation with no page of its own: `post`/`patch`/`delete` and a redirect, no
`__END__`, no TSX. Most are GAction handlers upstream (`win.*` / `app.*`), reached from a button
or a menu item; `contacts/[contactId]/link` and `.../link/dismiss` are plain `clicked` signals on
LinkSuggestionGrid, not actions. Either way they have no view to port — the comment records the
affordance and the write path instead.

A field update on an existing resource is a verb on that resource's own route file rather than a
new one: `patch` on `contacts/[contactId].rb` carries mark-favorite / unmark-favorite, `delete`
on it is `win.delete-contact`, `patch` on `contacts/[contactId]/edit.rb` is
`win.edit-contact-save`. Only link, unlink, reorder-ish settings writes and the bulk operations
get files of their own.

| route | upstream |
| --- | --- |
| `_layout.rb` | contacts-main-window.blp — `Adw.NavigationSplitView` + `Adw.ToastOverlay` + the two `Adw.HeaderBar`s |
| `index.rb` | the list pane plus `none-selected-page` ("Select a Contact") |
| `+not-found.rb` `error.rb` | no upstream — the shell's two failure pages |
| `search.rb` | `filter_entry`, `QueryFilter`, `--search` |
| `search+api.rb` | contacts-shell-search-provider.vala |
| `select.rb` | `UiState.SELECTING`: `ContactSelectionModel` + the `actions_bar` revealer |
| `select/link.rb` | `win.link-marked-contacts` → LinkOperation [action] |
| `select/delete.rb` | `win.delete-marked-contacts` → DeleteOperation [action] |
| `select/export+api.rb` | `win.export-marked-contacts` [api] |
| `sort.rb` | `win.sort-on` ('firstname' / 'surname') → Settings.sort_on_surname [action] |
| `import.rb` | contacts-import-dialog.blp + contacts-import-operation.vala [modal] |
| `export+api.rb` | `app.export-all` → io/contacts-io-vcard-export-operation.vala [api] |
| `about.rb` | `app.about` [modal] |
| `shortcuts.rb` | contacts-shortcuts-dialog.blp [modal] |
| `help.rb` | `app.help` [action] |
| `preferences.rb` | contacts-preferences-window.blp + contacts-accounts-list.vala [modal] |
| `preferences/primary.rb` | choosing the default address book [action] |
| `setup.rb` | contacts-setup-window.blp — first run, no primary book yet |
| `setup/done.rb` | `setup_done_button` [action] |
| `operations/[operationId]/undo.rb` | `win.undo-operation` + contacts-operation-list.vala [action] |
| `operations/[operationId]/cancel.rb` | `win.cancel-operation` [action] |
| `contacts/new.rb` | `UiState.CREATING`: ContactEditor on a blank contact |
| `contacts/new/avatar.rb` | contacts-avatar-selector.blp [modal] |
| `contacts/new/avatar/crop.rb` | contacts-crop-dialog.blp [modal] |
| `contacts/new/birthday.rb` | BirthdayEditor (contacts-birthday-editor.blp) [modal] |
| `contacts/[contactId].rb` | ContactSheet (`UiState.SHOWING`) + the contact hamburger menu |
| `contacts/[contactId]/edit.rb` | ContactEditor / PersonaEditor (`UiState.UPDATING`) |
| `contacts/[contactId]/edit/avatar.rb` | contacts-avatar-selector.blp [modal] |
| `contacts/[contactId]/edit/avatar/crop.rb` | contacts-crop-dialog.blp [modal] |
| `contacts/[contactId]/edit/birthday.rb` | BirthdayEditor [modal] |
| `contacts/[contactId]/avatar+api.rb` | contacts-avatar.vala — the image bytes [api] |
| `contacts/[contactId]/qr.rb` | contacts-qr-code-dialog.blp [modal] |
| `contacts/[contactId]/qr+api.rb` | the QR bitmap [api] |
| `contacts/[contactId]/export+api.rb` | `win.export-selected-contact` [api] |
| `contacts/[contactId]/unlink.rb` | `win.unlink-contact` → UnlinkOperation [action] |
| `contacts/[contactId]/link.rb` | LinkSuggestionGrid's "Link Contacts" [action] |
| `contacts/[contactId]/link/dismiss.rb` | the suggestion grid's close [action] |

Notes on the shape:

- `contacts/[contactId]` doubles the word in the URL (`/_apps/contacts/contacts/:contactId`)
  because the deployment name and the resource name are the same. The prefix is deployment
  chrome, the resource dir is the app/(tasks) convention (`items/[itemId]`), and a bare
  `/[contactId]` would race every static route in the group — so the doubling stays.

- The split view is the layout's business, not a route's: `index.rb` is the list with an empty
  content pane, and `contacts/[contactId]` is the same list with the sheet beside it. The
  `Adw.Breakpoint` at 560sp that collapses the split is responsive CSS here, not a route.
- `UiState` (NORMAL / SHOWING / SELECTING / CREATING / UPDATING / UPDATING-on-create) is the URL:
  `/`, `/contacts/:id`, `/select`, `/contacts/new`, `/contacts/:id/edit`. The per-state header-bar
  button visibility in `on_ui_state_changed` becomes the layout's slots, filled per route.
- Both header bars, the search entry, the toast overlay and the selection actions bar are shell,
  so they live in `_layout.rb` as slots rather than being rebuilt by each route. Two more slots
  belong there than the table's `_layout.rb` row implies: the content page holds a NESTED, empty
  `Adw.ToolbarView` (`contact_pane_toolbar`) that routes fill, and that view's BOTTOM BAR is where
  LinkSuggestionGrid parents — `ContactPane.add_suggestion` reaches `get_parent () as
  Adw.ToolbarView` and calls `add_bottom_bar`, so the slot is the layout's even though the link
  routes sit under `contacts/[contactId]/`.
- The list is a SECTIONED list: a `Gtk.ListHeader` factory on the `Gtk.ListView`, driven by
  `IndividualSectionSorter` ("Favorites" / "All Contacts"). Not optional chrome, and the sections
  survive a query. Favourites-first is unconditional in `IndividualSorter` — `sort.rb` chooses
  between first name and surname and nothing else.
- `index.rb` is two renderings, not one: `list_pane_stack` shows an `Adw.Spinner` until the store
  goes quiescent and `show_contact_list ()` swaps the list in.
- `/select` is reachable from a row, not only from `selection_button`: the contact row carries
  right-click and long-press gestures that call `toggle_marked`.
- No destructive operation upstream has a confirm dialog — neither `delete_marked_contacts` nor
  `delete_contact` raises one — which is why there is no delete-confirm modal in the tree. What
  replaces it is NOT one undo pattern but three, and `sonner` has to carry all three:
  - link and unlink run, then offer "_Undo" → `operations/[operationId]/undo`.
  - delete is DEFERRED by the toast's own timeout and offers "_Cancel" →
    `operations/[operationId]/cancel`. `DeleteOperation.reversable` is permanently false and its
    `_undo` is empty, so it is never undoable, only cancellable — and it is the only thing in the
    app that is. Dismissing that toast cancels nothing: the timer expires and the delete lands.
  - import (`reversable = false`, `_undo` throws `NOT_SUPPORTED`), export (an informational toast
    with no button at all) and suggestion-dismiss (writes `dont_suggest_link` permanently;
    upstream carries a `/* TODO: Add undo */`) offer nothing to reverse.
- `TypeCombo` (per-field Home/Work/Other), "Show More", and adding an email/phone/url/address row
  are editor-local state, not routes: the editor is one form, posted once.

## What the widget-tree pass changed

Six passes over the Vala and Blueprint sources, one per area, corrected the plan above. Recorded
here so the doc and the route files do not disagree.

Route gaps found, both of them verbs rather than new files:

- `delete-avatar` ("Remove Avatar"), one of the two actions `EditableAvatar` installs beside
  `edit-avatar`, had nothing: it is a DELETE on `contacts/[contactId]/edit/avatar.rb` and on
  `contacts/new/avatar.rb`.
- "Remove Birthday" is likewise a DELETE on the two birthday routes.

Surfaces that are thinner than the plan assumed:

- `win.unlink-contact` has NO affordance upstream. The action is registered and enabled when an
  individual has more than one persona, but nothing references it — not the hamburger menu, not
  the shortcuts dialog. `contacts/[contactId]/unlink.rb` keeps the write path, and the obvious
  home for the affordance is the hamburger menu beside "Delete Contact".
- The editor builds no alias, structured-name or im-addresses rows: `PersonaEditor
  .SUPPORTED_PROPERTIES` omits them and `create_widget_for_chunk` logs "Unsupported property".
  Structured name and alias are editable nowhere in the app.
- The sheet's im-addresses renderer is `#if 0`'d and returns null, so im-addresses renders
  nothing anywhere. Recorded as an explicit "(nothing)" rather than dropped.
- There is no add-row or remove-row control in the editor at all. `BinChunk` guarantees one empty
  child, so filling the last row spawns the next and clearing a row's text deletes the value.
- The avatar selector has no generated-colour grid: `update_thumbnail_grid ()` fills the FlowBox
  from the contact's own avatar chunks plus `Utils.get_stock_avatars ()` (shipped files under
  `pixmaps/faces`). The initials-and-colour avatar is only `Adw.Avatar`'s fallback.
- The camera is not a page: `camera_button` builds `CropDialog.for_portal`, so the live feed is
  inside the crop dialog. The web equivalent — getUserMedia into the crop canvas — is an open
  question, but not a route. The file chooser is a native `Gtk.FileDialog`, i.e. an
  `<input type="file">`, not a route either; its decode-failure `Adw.AlertDialog` ("Failed to set
  avatar.") is the one bit of UI on that path with nowhere to live.
- Done in the crop dialog dismisses BOTH dialogs, so the crop route's `url:` back-target is the
  editor, not the selector. Neither modal persists: `set-avatar` writes the chunk and the
  editor's own save is what stores it.
- The import dialog offers no address book. `ImportOperation.execute` writes to `primary_store`
  unconditionally; a picker would be a new feature, not a port.
- `new.rb` has no address-book picker either — `apply_changes` creates in
  `store.aggregator.primary_store`, whatever `preferences/primary.rb` last set — and its POST
  redirects to `contacts/:contactId`.
- `app.shortcuts` is in no action table: libadwaita picks `shortcuts-dialog.ui` off the resource
  base path and installs the action, which is why it has no accelerator. The dialog also lists
  only four of the five window bindings (`<Control>Delete` is bound but has no row), and F10
  ("Open menu") is bound nowhere because GTK gives it to a `primary` MenuButton for free.
- `preferences/primary.rb` is two writes upstream (`E.SourceRegistry.set_default_address_book`
  plus `primary-store` in the folks GSettings) that collapse to one default-collection write.
  Setup's 5-second "is evolution-data-server running?" watchdog drops with EDS, but the empty-list
  state it watches for still has to render.

Decisions the sources force rather than suggest:

- `search.rb` and `search+api.rb` are two different code paths, not one shared one: the window
  filters the sorted model with `QueryFilter` (favourites, then name), the shell provider runs
  `Folks.SearchView` in another process (best-match-first, token scores 3/2/1 with per-field
  weights). Build neither as the other.
- `export+api.rb` exports the FILTERED store — `on_export_all` walks `contacts_store
  .individuals`, which already has the sorter, the query filter and `manual_filter` applied, so a
  live search narrows "all". Upstream export is a save-file picker, so the filename and mime type
  of all three export routes are a port decision, not something upstream states.
- `contacts/[contactId]/qr+api.rb` has no upstream affordance: the dialog generates the texture
  into its own `Gtk.Picture` as a constructor side effect. The route exists because `<img src>`
  needs a URL. It is also the one export that bypasses `OperationList`, so it has no uuid and
  raises no toast.
- Several `ACTION_ENTRIES` deliberately get no route, because they are UI state: `cancel`,
  `cancel-selection`, `focus-search` (`<Control>f`), `<Control>Return` → `edit-contact-save`,
  `Escape` → `cancel`, and `app.quit`.

One source-internal slip, recorded but not ours to fix: `contacts-contact-pane.vala` calls
`store.suggest_link_to (...)` while `contacts-store.vala` defines `may_suggest_link (...)`.

## Widget trees

Every route file carries the gnome-contacts widget tree it is rebuilding, as a comment between the
`# Contacts:` line and the route code. Component names only — properties, bindings, styles and
handlers are dropped. It is the STRUCTURE to rebuild, not a prescription: an `Adw.ActionRow` is a
GTK list row, and what it becomes in shadcn/reui is the next decision, not one the comment records.

`Adw.*` is libadwaita, `Gtk.*` is plain GTK, and a bare `<Name>` with no prefix is one of
gnome-contacts' own widgets, which gets its own tree below if this view is where it is built.

Unlike Planify, gnome-contacts DOES ship Blueprint: 13 `.blp` files in `data/ui` are the
authoritative trees. The rest is built in Vala `construct` bodies (`new Gtk.Box (...)`, `.append`,
`child =`, `set_child`, `add_top_bar`, `add_row`) — the whole of ContactSheet, ContactEditor,
PersonaEditor, AddressEditor, ContactEditorGroup/Property, AccountsList and TypeCombo.
