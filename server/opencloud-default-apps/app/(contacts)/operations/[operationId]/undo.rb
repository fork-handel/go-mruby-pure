# frozen_string_literal: true

# /_apps/contacts/operations/:operationId/undo — Undo [action]
#
# Contacts: src/contacts-main-window.vala (undo_operation_action), src/contacts-operation.vala,
# src/contacts-operation-list.vala
#
# Reverses a link or unlink: the Undo button on the toast the operation raised. NOT delete --
# DeleteOperation.reversable is permanently false and its _undo is empty, so a delete is
# deferred-then-cancellable rather than undoable (operations/[operationId]/cancel).
#
# AFFORDANCE. The "_Undo" button on an Adw.Toast in the window's `toast_overlay`. There is no
# menu item and no shortcut: `{ "undo-operation", undo_operation_action, "s" }` is only ever
# reached through `add_toast_for_operation (operation, "win.undo-operation", _("_Undo"))`, which
# sets `toast.action_name` and `toast.action_target = operation.uuid`. Two places raise such a
# toast: `link_marked_contacts` (`select/link.rb`) and `unlink_contact`
# (`contacts/[contactId]/unlink.rb`), plus `contact_pane_contacts_linked_cb`, the link that
# comes from the sheet's LinkSuggestionGrid (`contacts/[contactId]/link.rb`).
#
# WHAT AN OPERATION ID IS. `Contacts.Operation.uuid`, a `Uuid.string_random ()` generated when
# the Operation object is constructed. It identifies nothing persistent — it is a handle on one
# in-memory OpEntry in the window's `OperationList`, which is a flat GenericArray of {
# operation, cancellable, timeout_src, finished } and is never pruned except by `flush ()` at
# shutdown. So an id is good for the lifetime of the window, not of the data; here it is a row
# in whatever table the operation log becomes, and the toast is the only thing that ever holds
# one.
#
# WHAT IT DOES. `undo_operation_action` reads the string parameter and calls
# `operations.undo_operation (uuid)`, which looks the entry up by uuid and refuses — a warning,
# no error to the user — unless ALL THREE hold: `operation.reversable`, `entry.finished`, and
# the entry is not cancelled. Then `Operation.undo ()` re-checks `reversable` and calls the
# subclass's `_undo ()`.
#
# WHAT IS ACTUALLY UNDOABLE. Only link and unlink, and only once their `execute` has finished —
# both start with `reversable = false` and flip it true at the end of `execute`, and flip it
# back to false at the end of `_undo` (so undo is not itself undoable, and a second press is
# refused). LinkOperation._undo unlinks the resulting individual and then re-links each original
# persona set; UnlinkOperation._undo re-links the personas it saved. DeleteOperation.reversable
# is permanently false, its `_undo` is an empty body, and the delete toast carries "_Cancel"
# instead — see `operations/[operationId]/cancel.rb`. Io.ExportOperation is also not reversable,
# and its toast carries no button at all.
#
# FOR HOW LONG. Upstream, as long as the window lives: no timer takes the undo away, only the
# Adw.Toast's own 5-second default timeout taking the button off screen. There is no expiry in
# OperationList itself.
#
# IN THE URL. The operation id, which GTK carried as the toast's `action_target` GVariant.
