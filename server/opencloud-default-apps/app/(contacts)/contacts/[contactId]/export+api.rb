# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/export — Export [api]
#
# Contacts: src/contacts-main-window.vala (export_selected_contact), src/io/contacts-io-vcard-export-operation.vala
#
# This one contact as a vCard file.
#
# AFFORDANCE. "Export" in `contact_hamburger_menu_popover`'s first section (below "Mark as
# Favorite" / "Unmark as Favorite" / "Share as QR Code", above the "Delete Contact" section), on
# `contact_hamburger_menu_button` ("Contact Menu", view-more-symbolic) in the right header's
# `contact_sheet_buttons` box — which is visible only in UiState.SHOWING. No shortcut.
#
# WHAT IT DOES. `export_selected_contact` puts the one selected Individual into a single-element
# list and calls the shared `export_individuals`. A read, no writes.
#
# WHAT COMES BACK. One vCard file holding this contact: `Io.VCardExportOperation` again, one
# E.VCard 3.0 record per PERSONA, so a linked contact exports as several records separated by
# "\r\n\r\n" rather than one merged card. See `select/export+api.rb` for the attribute list and
# the avatar omission.
#
# FILENAME AND MIME. This is the branch where `export_individuals` names the file after the
# contact: `individuals.size == 1` takes `set_initial_name ("%s.vcf".printf (new Contact
# .for_individual (individuals[0]).fetch_display_name ()))`. So the download here is
# `content-disposition: attachment; filename="<display name>.vcf"` (with whatever the path
# separator forces us to strip) and `text/vcard`.
#
# TOAST. `add_toast_for_operation (op)`, no button: "Exported 1 contact".
#
# IN THE URL. The contact id, which upstream was `get_selected_individual ()` — the
# ContactSelectionModel's `selected` single selection, in memory.
