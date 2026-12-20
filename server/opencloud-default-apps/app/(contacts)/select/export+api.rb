# frozen_string_literal: true

# /_apps/contacts/select/export — Export Selected Contacts [api]
#
# Contacts: src/contacts-main-window.vala (export_marked_contacts), src/io/contacts-io-vcard-export-operation.vala
#
# The marked contacts as one vCard file.
#
# AFFORDANCE. `export_button`, labelled "_Export" with tooltip "Export Selected Contacts", at
# the start of the `actions_bar` Revealer, revealed only in UiState.SELECTING. Enabled when the
# marked selection is non-empty (`n_selected > 0`). No shortcut, no menu item.
#
# WHAT IT DOES, in order (`export_marked_contacts`). Copy the marked bitset; unselect `selected`
# and `marked`; UiState.NORMAL; resolve the bitset against `store.individuals`; hand the list to
# the shared `export_individuals`. Nothing is written to the address book — this is a pure read.
#
# WHAT COMES BACK. One vCard file holding every marked contact: `Io.VCardExportOperation`
# writes, per individual, one vCard per persona, each followed by "\r\n\r\n", into the
# operation's `output` stream. Serialization is E.VCard 3.0 (`E.VCardFormat.@30`, or `to_string
# ()` on newer EDS); an Edsf.Persona short-circuits to its own `contact.to_string ()`, anything
# else is built attribute by attribute in `persona_to_vcard`. FN, N, NICKNAME, BDAY (VALUE=DATE,
# %F), EMAIL, TEL, ADR, TITLE, ORG, URL, NOTE, and X-FOLKS-FAVOURITE:true, each with a TYPE
# param upcased from the field's own type parameter. AVATAR IS DELIBERATELY NOT EXPORTED —
# `vcard_set_avatar_details` is an empty FIXME about sandboxes and file size — and alias,
# im-addresses, gender, groups, location and presence are commented out in the same file.
#
# FILENAME AND MIME. Upstream there is no mime type at all: `export_individuals` opens a
# `Gtk.FileDialog` (title "Export to file", accept label "_Export") with `set_initial_name
# (_("contacts.vcf"))` for a multi-contact export, and the user picks the path. Here that picker
# is the browser's download, so the bytes need `content-disposition: attachment;
# filename="contacts.vcf"` and `text/vcard`.
#
# TOAST. `add_toast_for_operation (op)` with no action name and no button: description
# "Exported %d contact(s)", informational only. Nothing to undo, nothing to cancel.
#
# IN THE URL. The marked selection as contact ids, for the same reason as the other two
# selection routes.
