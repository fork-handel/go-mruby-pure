# frozen_string_literal: true

# /_apps/contacts/export — Export All Contacts [api]
#
# Contacts: src/contacts-app.vala (on_export_all), src/io/contacts-io-export-operation.vala,
# src/io/contacts-io-vcard-export-operation.vala
#
# Every contact as one vCard file.
#
# AFFORDANCE. "_Export All Contacts…" in `primary_menu_popover`'s second section (beside
# "_Import From File…"), on the list pane's `primary_menu_button`. It is an app action, not a
# window one — `{ "export-all", on_export_all }` in App.action_entries — so unlike the selection
# routes it needs no selection and is never disabled. No shortcut.
#
# WHAT IT DOES. `on_export_all` walks `contacts_store.individuals` from 0 to `get_n_items ()`
# into a plain list and calls the window's `export_individuals` — the same path as
# `select/export+api.rb` and `contacts/[contactId]/export+api.rb`, only with the whole store as
# the list. Note it is the STORE's model, which already has the sorter and the query filter and
# `manual_filter` applied, so a live search in the window narrows "all". A read, no writes.
#
# WHAT COMES BACK. One vCard file, same generator: `Io.VCardExportOperation`, one E.VCard 3.0
# record per persona of each individual, records separated by "\r\n\r\n". See
# `select/export+api.rb` for the attribute list and for the avatar omission.
#
# FILENAME AND MIME. `Gtk.FileDialog` with `set_initial_name (_("contacts.vcf"))` — the
# multi-contact branch, since the size is almost never 1 — and no mime type upstream. Here:
# `content-disposition: attachment; filename="contacts.vcf"`, `text/vcard`.
#
# TOAST. `add_toast_for_operation (op)`, no button: "Exported %d contacts".
#
# NOTHING IN THE URL. The input was the whole store.
